import {
  ASTUtils,
  type TSESLint,
  type TSESTree,
} from '@typescript-eslint/utils';

import { createRule } from '../utils/create-rule';
import {
  collectValibotImports,
  createEmptyValibotImports,
  hasValibotImports,
} from '../utils/collect-valibot-imports';
import { getReferencedVariable } from '../utils/referenced-variable';
import {
  getParseCallDisplayName,
  getValibotParseCallName,
} from '../utils/valibot-parse-call';

type Options = [];
type MessageIds = 'uncheckedOutput';
type ResultFlag = 'success' | 'issues';
type ResultProperty = ResultFlag | 'output';

interface TrackedResult {
  declaration: TSESTree.VariableDeclarator;
  copiedFrom?: TrackedResult;
  writes: Record<ResultProperty, TSESTree.Node[]>;
}

interface ResultAccess {
  result: TrackedResult;
  at: TSESTree.Node;
}

interface FlowPoint {
  path: TSESLint.CodePath;
  segments: TSESLint.CodePathSegment[];
  order: number;
}

export const noUncheckedSafeParse = createRule<Options, MessageIds>({
  name: 'no-unchecked-safe-parse',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Require checking success before reading the output of a Valibot safe parse.',
    },
    schema: [],
    messages: {
      uncheckedOutput:
        'Check `success` before reading `output` from {{name}}(). When validation fails, `output` holds the unvalidated input.',
    },
  },
  defaultOptions: [],
  create(context) {
    let imports = createEmptyValibotImports();
    const sourceCode = context.sourceCode;
    const calls: { node: TSESTree.CallExpression; name: string }[] = [];
    const flow = new WeakMap<TSESTree.Node, FlowPoint>();
    const codePaths: {
      path: TSESLint.CodePath;
      segments: Set<TSESLint.CodePathSegment>;
    }[] = [];
    let order = 0;

    return {
      onCodePathStart(path: TSESLint.CodePath) {
        codePaths.push({ path, segments: new Set() });
      },
      onCodePathEnd() {
        codePaths.pop();
      },
      onCodePathSegmentStart(segment: TSESLint.CodePathSegment) {
        codePaths.at(-1)?.segments.add(segment);
      },
      onCodePathSegmentEnd(segment: TSESLint.CodePathSegment) {
        codePaths.at(-1)?.segments.delete(segment);
      },
      Program(node) {
        imports = collectValibotImports(node, context.sourceCode);
      },
      'Program:exit'() {
        for (const { node, name } of calls) checkCall(node, name);
      },
      'AssignmentExpression:exit': recordFlowPoint,
      'MemberExpression:exit': recordFlowPoint,
      'UnaryExpression:exit': recordFlowPoint,
      'UpdateExpression:exit': recordFlowPoint,
      'VariableDeclarator:exit': recordFlowPoint,
      CallExpression(node) {
        if (!hasValibotImports(imports)) return;
        const name = getValibotParseCallName(node, imports, sourceCode);
        if (name?.startsWith('safe')) calls.push({ node, name });
      },
    };

    function recordFlowPoint(node: TSESTree.Node): void {
      if (!hasValibotImports(imports)) return;
      const current = codePaths.at(-1);
      if (current?.segments.size) {
        flow.set(node, {
          path: current.path,
          segments: [...current.segments],
          order: order++,
        });
      }
    }

    function checkCall(node: TSESTree.CallExpression, name: string): void {
      // The promise rule owns async calls whose result has not been awaited.
      const call = node.parent.type === 'ChainExpression' ? node.parent : node;
      const value = call.parent.type === 'AwaitExpression' ? call.parent : call;
      if (name.endsWith('Async') && value === call) return;

      const report = (reportNode: TSESTree.Node) =>
        context.report({
          node: reportNode,
          messageId: 'uncheckedOutput',
          data: { name: getParseCallDisplayName(node, name) },
        });

      const parent = value.parent;
      if (isOutputAccess(parent, value)) {
        if (isMemberRead(parent)) report(parent);
        return;
      }

      if (parent?.type !== 'VariableDeclarator' || parent.init !== value)
        return;

      const results = new Map<TSESLint.Scope.Variable, TrackedResult>();
      const flags = new Map<
        TSESLint.Scope.Variable,
        ResultAccess & { flag: ResultFlag }
      >();
      const reads: (ResultAccess & { node: TSESTree.Node })[] = [];
      const pending = [{ declaration: parent, result: trackResult(parent) }];
      const visited = new Set<TSESTree.VariableDeclarator>();

      while (pending.length) {
        const { declaration, result } = pending.pop()!;
        if (visited.has(declaration)) continue;
        visited.add(declaration);
        const variables = sourceCode
          .getDeclaredVariables(declaration)
          .filter(isStable);

        if (declaration.id.type === 'ObjectPattern') {
          const properties = declaration.id.properties;
          const output = properties.find(
            (property) =>
              property.type === 'Property' &&
              ASTUtils.getPropertyName(property) === 'output',
          );
          const success = properties.find(
            (property) =>
              property.type === 'Property' &&
              ASTUtils.getPropertyName(property) === 'success',
          );
          const issues = properties.find(
            (property) =>
              property.type === 'Property' &&
              ASTUtils.getPropertyName(property) === 'issues',
          );
          const rest = properties.find(
            (property) => property.type === 'RestElement',
          );
          if (output && !success && !issues && !rest) {
            reads.push({ node: output, at: declaration, result });
            continue;
          }
          for (const variable of variables) {
            const identifier = variable.identifiers[0];
            if (success?.type === 'Property' && success.value === identifier) {
              flags.set(variable, { flag: 'success', result, at: declaration });
            }
            if (issues?.type === 'Property' && issues.value === identifier) {
              flags.set(variable, { flag: 'issues', result, at: declaration });
            }
            if (rest?.argument === identifier) {
              results.set(variable, trackResult(declaration, result));
            }
            if (output?.type === 'Property' && output.value === identifier) {
              for (const reference of variable.references) {
                if (reference.isRead()) {
                  reads.push({
                    node: reference.identifier,
                    at: declaration,
                    result,
                  });
                }
              }
            }
          }
          continue;
        }

        const [variable] = variables;
        if (declaration.id.type !== 'Identifier' || !variable) continue;
        results.set(variable, result);
        for (const reference of variable.references) {
          const identifier = reference.identifier;
          const member = identifier.parent;
          if (isOutputAccess(member, identifier) && isMemberRead(member)) {
            reads.push({ node: member, at: member, result });
          }
          const flag = getFlagName(member, identifier);
          if (flag) {
            const alias = getConstAlias(member, sourceCode);
            if (alias) flags.set(alias, { flag, result, at: member });
          }
          if (
            member.type === 'VariableDeclarator' &&
            member.init === identifier
          ) {
            pending.push({ declaration: member, result });
          }
        }
      }

      for (const [variable, result] of results) {
        for (const { identifier } of variable.references) {
          const member = identifier.parent;
          if (
            member.type !== 'MemberExpression' ||
            member.object !== identifier
          )
            continue;
          const write = getMemberWrite(member);
          if (!write) continue;
          const property = ASTUtils.getPropertyName(member);
          if (property === null || property === 'success')
            result.writes.success.push(write);
          if (property === null || property === 'issues')
            result.writes.issues.push(write);
          if (property === null || property === 'output')
            result.writes.output.push(write);
        }
      }

      const isFlag: FlagCheck = (expression, flag) => {
        if (expression.type === 'Identifier') {
          const variable = getReferencedVariable(sourceCode, expression);
          const access = variable && flags.get(variable);
          return access?.flag === flag && !hasWriteBefore(access, flag);
        }
        if (
          expression.type !== 'MemberExpression' ||
          ASTUtils.getPropertyName(expression) !== flag ||
          expression.object.type !== 'Identifier'
        ) {
          return false;
        }
        const variable = getReferencedVariable(sourceCode, expression.object);
        const result = variable && results.get(variable);
        return !!result && !hasWriteBefore({ result, at: expression }, flag);
      };

      for (const read of reads) {
        if (
          !isGuardedBySuccessCheck(read.node, isFlag, sourceCode) ||
          hasWriteBefore(read, 'output')
        ) {
          report(read.node);
        }
      }
    }

    function hasWriteBefore(
      access: ResultAccess,
      property: ResultProperty,
    ): boolean {
      let at = access.at;
      for (
        let result: TrackedResult | undefined = access.result;
        result;
        result = result.copiedFrom
      ) {
        const reset = flow.get(result.declaration);
        const target = flow.get(at);
        if (
          result.writes[property].some((write) =>
            canReachBeforeReset(flow.get(write), target, reset),
          )
        ) {
          return true;
        }
        at = result.declaration;
      }
      return false;
    }
  },
});

function isStable(variable: TSESLint.Scope.Variable): boolean {
  return !variable.references.some(
    (reference) => reference.isWrite() && !reference.init,
  );
}

function trackResult(
  declaration: TSESTree.VariableDeclarator,
  copiedFrom?: TrackedResult,
): TrackedResult {
  return {
    declaration,
    copiedFrom,
    writes: { success: [], issues: [], output: [] },
  };
}

function getMemberWrite(member: TSESTree.MemberExpression) {
  const parent = member.parent;
  return (parent.type === 'AssignmentExpression' && parent.left === member) ||
    parent.type === 'UpdateExpression' ||
    (parent.type === 'UnaryExpression' && parent.operator === 'delete')
    ? parent
    : null;
}

function isMemberRead(member: TSESTree.MemberExpression): boolean {
  const write = getMemberWrite(member);
  return (
    !write ||
    write.type === 'UpdateExpression' ||
    (write.type === 'AssignmentExpression' && write.operator !== '=')
  );
}

function canReachBeforeReset(
  from?: FlowPoint,
  to?: FlowPoint,
  reset?: FlowPoint,
): boolean {
  if (!from?.segments.length || !to?.segments.length) return false;
  // Calls can interleave across functions, and a captured result can survive
  // multiple calls to the same function.
  if (from.path !== to.path || reset?.path !== from.path) return true;

  const pending: TSESLint.CodePathSegment[] = [];
  for (const segment of from.segments) {
    const resetsAfterWrite =
      reset.segments.includes(segment) && from.order < reset.order;
    if (
      to.segments.includes(segment) &&
      from.order < to.order &&
      (!resetsAfterWrite || to.order <= reset.order)
    )
      return true;
    if (!resetsAfterWrite) pending.push(...segment.nextSegments);
  }

  const visited = new Set<TSESLint.CodePathSegment>();
  while (pending.length) {
    const segment = pending.pop()!;
    if (visited.has(segment)) continue;
    visited.add(segment);
    const resetsResult = reset.segments.includes(segment);
    if (
      to.segments.includes(segment) &&
      (!resetsResult || to.order <= reset.order)
    ) {
      return true;
    }
    // A loop that evaluates safeParse again starts with a fresh result.
    if (!resetsResult) pending.push(...segment.nextSegments);
  }
  return false;
}

function isOutputAccess(
  node: TSESTree.Node | undefined,
  object: TSESTree.Node,
): node is TSESTree.MemberExpression {
  return (
    node?.type === 'MemberExpression' &&
    node.object === object &&
    ASTUtils.getPropertyName(node) === 'output'
  );
}

function getFlagName(
  node: TSESTree.Node,
  object: TSESTree.Node,
): ResultFlag | null {
  if (node.type !== 'MemberExpression' || node.object !== object) return null;
  const property = ASTUtils.getPropertyName(node);
  return property === 'success' || property === 'issues' ? property : null;
}

/** Returns the variable in `const alias = <value>`. */
function getConstAlias(
  value: TSESTree.Node,
  sourceCode: Readonly<TSESLint.SourceCode>,
): TSESLint.Scope.Variable | undefined {
  const declarator = value.parent;
  return declarator?.type === 'VariableDeclarator' &&
    declarator.init === value &&
    declarator.id.type === 'Identifier' &&
    declarator.parent.kind === 'const'
    ? sourceCode.getDeclaredVariables(declarator)[0]
    : undefined;
}

function isGuardedBySuccessCheck(
  node: TSESTree.Node,
  isFlag: FlagCheck,
  sourceCode: Readonly<TSESLint.SourceCode>,
): boolean {
  const ifTruthy = (test: TSESTree.Node) => truthyImpliesSuccess(test, isFlag);
  const ifFalsy = (test: TSESTree.Node) => falsyImpliesSuccess(test, isFlag);

  let child: TSESTree.Node = node;

  for (let current = node.parent; current; current = current.parent) {
    switch (current.type) {
      case 'IfStatement':
      case 'ConditionalExpression':
        if (
          (child === current.consequent && ifTruthy(current.test)) ||
          (child === current.alternate && ifFalsy(current.test))
        ) {
          return true;
        }
        break;

      case 'LogicalExpression':
        if (
          child === current.right &&
          ((current.operator === '&&' && ifTruthy(current.left)) ||
            (current.operator === '||' && ifFalsy(current.left)))
        ) {
          return true;
        }
        break;

      case 'BlockStatement':
      case 'Program':
      case 'StaticBlock':
        if (
          hasPrecedingExitOnFailure(current.body, child, isFlag, sourceCode)
        ) {
          return true;
        }
        break;

      case 'SwitchCase':
        if (
          isSuccessCase(current, isFlag, sourceCode) ||
          hasPrecedingExitOnFailure(
            current.consequent,
            child,
            isFlag,
            sourceCode,
          )
        ) {
          return true;
        }
        break;
    }

    child = current;
  }

  return false;
}

// Matches `if (!result.success) return;` and `if (result.success) {} else throw`
// before the statement that reads `output`.
function hasPrecedingExitOnFailure(
  statements: TSESTree.Node[],
  child: TSESTree.Node,
  isFlag: FlagCheck,
  sourceCode: Readonly<TSESLint.SourceCode>,
): boolean {
  const index = statements.indexOf(child);

  return statements
    .slice(0, Math.max(index, 0))
    .some(
      (statement) =>
        (statement.type === 'ExpressionStatement' &&
          isSuccessAssertion(statement.expression, isFlag, sourceCode)) ||
        (statement.type === 'IfStatement' &&
          ((alwaysExits(statement.consequent, sourceCode) &&
            falsyImpliesSuccess(statement.test, isFlag)) ||
            (statement.alternate !== null &&
              alwaysExits(statement.alternate, sourceCode) &&
              truthyImpliesSuccess(statement.test, isFlag)))),
    );
}

// Matches `case true` in `switch (result.success)`, and `default` when another
// case handles `false`. Falling through from an earlier case is not a guard.
function isSuccessCase(
  switchCase: TSESTree.SwitchCase,
  isFlag: FlagCheck,
  sourceCode: Readonly<TSESLint.SourceCode>,
): boolean {
  const { cases, discriminant } = switchCase.parent;
  if (!isFlag(discriminant, 'success')) return false;

  const previous = cases[cases.indexOf(switchCase) - 1];
  const last = previous?.consequent.at(-1);
  if (previous && !(last && alwaysExits(last, sourceCode))) return false;

  return switchCase.test
    ? isBooleanLiteral(switchCase.test, true)
    : cases.some(({ test }) => test !== null && isBooleanLiteral(test, false));
}

function isBooleanLiteral(node: TSESTree.Node, value: boolean): boolean {
  return node.type === 'Literal' && node.value === value;
}

const ASSERT_MODULES = new Set([
  'assert',
  'assert/strict',
  'node:assert',
  'node:assert/strict',
]);
const CALLABLE_ASSERT_EXPORTS = new Set(['default', 'ok', 'strict']);

// Matches `assert(result.success)` and `assert.ok(result.success)` for the
// Node.js assert module, which throws when the value is falsy.
function isSuccessAssertion(
  expression: TSESTree.Expression,
  isFlag: FlagCheck,
  sourceCode: Readonly<TSESLint.SourceCode>,
): boolean {
  if (expression.type !== 'CallExpression' || expression.optional) return false;
  const { callee } = expression;
  const [argument] = expression.arguments;
  if (!argument || !truthyImpliesSuccess(argument, isFlag)) return false;

  const isOkMember =
    callee.type === 'MemberExpression' &&
    !callee.optional &&
    ASTUtils.getPropertyName(callee) === 'ok';
  const binding = isOkMember ? callee.object : callee;
  if (binding.type !== 'Identifier') return false;

  const definition = getReferencedVariable(sourceCode, binding)?.defs[0];
  if (
    definition?.type !== 'ImportBinding' ||
    definition.parent.type !== 'ImportDeclaration' ||
    definition.parent.importKind === 'type' ||
    !ASSERT_MODULES.has(definition.parent.source.value)
  ) {
    return false;
  }

  switch (definition.node.type) {
    case 'ImportDefaultSpecifier':
      return true;
    case 'ImportNamespaceSpecifier':
      return isOkMember;
    case 'ImportSpecifier': {
      const { imported } = definition.node;
      return CALLABLE_ASSERT_EXPORTS.has(
        imported.type === 'Identifier' ? imported.name : imported.value,
      );
    }
    default:
      return false;
  }
}

function alwaysExits(
  statement: TSESTree.Statement,
  sourceCode: Readonly<TSESLint.SourceCode>,
): boolean {
  switch (statement.type) {
    case 'BreakStatement':
    case 'ContinueStatement':
    case 'ReturnStatement':
    case 'ThrowStatement':
      return true;
    case 'ExpressionStatement':
      return isNodeProcessExit(statement.expression, sourceCode);
    case 'BlockStatement': {
      const last = statement.body.at(-1);

      return last !== undefined && alwaysExits(last, sourceCode);
    }
    default:
      return false;
  }
}

function isNodeProcessExit(
  expression: TSESTree.Expression,
  sourceCode: Readonly<TSESLint.SourceCode>,
): boolean {
  if (expression.type !== 'CallExpression' || expression.optional) return false;
  const { callee } = expression;
  if (
    callee.type !== 'MemberExpression' ||
    callee.optional ||
    callee.object.type !== 'Identifier' ||
    ASTUtils.getPropertyName(callee) !== 'exit'
  ) {
    return false;
  }

  const variable = getReferencedVariable(sourceCode, callee.object);
  if (variable && !isStable(variable)) return false;
  const definition = variable?.defs[0];
  if (!definition) return callee.object.name === 'process';

  return (
    definition.type === 'ImportBinding' &&
    (definition.node.type === 'ImportDefaultSpecifier' ||
      definition.node.type === 'ImportNamespaceSpecifier') &&
    definition.parent.type === 'ImportDeclaration' &&
    definition.parent.importKind !== 'type' &&
    (definition.parent.source.value === 'node:process' ||
      definition.parent.source.value === 'process')
  );
}

// Whether `test` being truthy guarantees `result.success`.
function truthyImpliesSuccess(test: TSESTree.Node, isFlag: FlagCheck): boolean {
  switch (test.type) {
    case 'Identifier':
    case 'MemberExpression':
      return isFlag(test, 'success');
    case 'UnaryExpression':
      return (
        test.operator === '!' && falsyImpliesSuccess(test.argument, isFlag)
      );
    case 'BinaryExpression':
      return getSuccessComparison(test, isFlag) === true;
    case 'LogicalExpression':
      return test.operator === '&&'
        ? truthyImpliesSuccess(test.left, isFlag) ||
            truthyImpliesSuccess(test.right, isFlag)
        : test.operator === '||' &&
            truthyImpliesSuccess(test.left, isFlag) &&
            truthyImpliesSuccess(test.right, isFlag);
    default:
      return false;
  }
}

// Whether `test` being falsy guarantees `result.success`.
function falsyImpliesSuccess(test: TSESTree.Node, isFlag: FlagCheck): boolean {
  switch (test.type) {
    // `issues` is only undefined when validation succeeded.
    case 'Identifier':
    case 'MemberExpression':
      return isFlag(test, 'issues');
    case 'UnaryExpression':
      return (
        test.operator === '!' && truthyImpliesSuccess(test.argument, isFlag)
      );
    case 'BinaryExpression':
      return getSuccessComparison(test, isFlag) === false;
    case 'LogicalExpression':
      return test.operator === '||'
        ? falsyImpliesSuccess(test.left, isFlag) ||
            falsyImpliesSuccess(test.right, isFlag)
        : test.operator === '&&' &&
            falsyImpliesSuccess(test.left, isFlag) &&
            falsyImpliesSuccess(test.right, isFlag);
    default:
      return false;
  }
}

/**
 * For `result.success === true` and similar comparisons, returns `true` when
 * the comparison holding implies success and `false` when it implies failure.
 * `success` is always a boolean, so `=== false` failing implies success.
 */
function getSuccessComparison(
  test: TSESTree.BinaryExpression,
  isFlag: FlagCheck,
): boolean | null {
  const [access, literal] = isFlag(test.left, 'success')
    ? [test.left, test.right]
    : [test.right, test.left];

  if (
    !isFlag(access, 'success') ||
    literal.type !== 'Literal' ||
    typeof literal.value !== 'boolean'
  ) {
    return null;
  }

  switch (test.operator) {
    case '===':
    case '==':
      return literal.value;
    case '!==':
    case '!=':
      return !literal.value;
    default:
      return null;
  }
}

type FlagCheck = (node: TSESTree.Node, flag: ResultFlag) => boolean;
