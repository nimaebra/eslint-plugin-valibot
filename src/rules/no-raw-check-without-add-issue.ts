import type { TSESLint, TSESTree } from '@typescript-eslint/utils';

import {
  collectValibotImports,
  createEmptyValibotImports,
  hasValibotImports,
} from '../utils/collect-valibot-imports';
import { createRule } from '../utils/create-rule';
import {
  getValibotCallName,
  isValibotCallOrAsync,
} from '../utils/is-valibot-call';
import { resolveLocalInitializer } from '../utils/local-initializer';

type Options = [];
type MessageIds = 'missingAddIssue' | 'ignoredReturnValue';
type FunctionNode =
  | TSESTree.ArrowFunctionExpression
  | TSESTree.FunctionExpression
  | TSESTree.FunctionDeclaration;

export const noRawCheckWithoutAddIssue = createRule<Options, MessageIds>({
  name: 'no-raw-check-without-add-issue',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow Valibot rawCheck() callbacks that never access addIssue().',
    },
    schema: [],
    messages: {
      missingAddIssue:
        '{{name}}() ignores its return value and only fails validation when addIssue() is called.',
      ignoredReturnValue:
        '{{name}}() ignores its return value. Call addIssue() instead of returning a validation result.',
    },
  },
  defaultOptions: [],
  create(context) {
    let imports = createEmptyValibotImports();
    const sourceCode = context.sourceCode;

    return {
      Program(node) {
        imports = collectValibotImports(node, sourceCode);
      },
      CallExpression(node) {
        if (!hasValibotImports(imports) || node.optional) return;
        if (!isValibotCallOrAsync(node, imports, 'rawCheck')) return;

        const callbackArg = node.arguments[0];
        if (!callbackArg || callbackArg.type === 'SpreadElement') return;

        const resolved = resolveLocalInitializer(callbackArg, sourceCode);
        if (
          resolved?.type !== 'ArrowFunctionExpression' &&
          resolved?.type !== 'FunctionExpression' &&
          resolved?.type !== 'FunctionDeclaration'
        ) {
          return;
        }

        if (usesAddIssue(resolved, sourceCode)) return;

        const isConciseArrow =
          resolved.type === 'ArrowFunctionExpression' &&
          resolved.body.type !== 'BlockStatement';
        const name = getValibotCallName(node, imports) ?? 'rawCheck';

        context.report({
          node: callbackArg,
          messageId: isConciseArrow ? 'ignoredReturnValue' : 'missingAddIssue',
          data: { name },
        });
      },
    };
  },
});

function usesAddIssue(
  fn: FunctionNode,
  sourceCode: Readonly<TSESLint.SourceCode>,
): boolean {
  const firstParam = fn.params[0];
  if (!firstParam) return false;

  const param =
    firstParam.type === 'AssignmentPattern' ? firstParam.left : firstParam;

  if (param.type === 'ObjectPattern') {
    return objectPatternUsesAddIssue(param, fn, sourceCode);
  }

  if (param.type === 'Identifier') {
    const variable = findVariable(sourceCode, fn, param.name);
    if (!variable) return true;

    return variable.references.some((ref) => {
      if (ref.identifier === param) return false;
      return identifierReferenceMayUseAddIssue(ref.identifier, sourceCode);
    });
  }

  return true;
}

function objectPatternUsesAddIssue(
  pattern: TSESTree.ObjectPattern,
  scopeOwner: FunctionNode,
  sourceCode: Readonly<TSESLint.SourceCode>,
): boolean {
  for (const property of pattern.properties) {
    if (property.type === 'RestElement') return true;
    if (getStaticPropertyKey(property) !== 'addIssue') continue;

    const value =
      property.value.type === 'AssignmentPattern'
        ? property.value.left
        : property.value;

    if (value.type !== 'Identifier') return true;
    const variable = findVariable(sourceCode, scopeOwner, value.name);
    if (!variable) return true;

    return variable.references.some((ref) => ref.identifier !== value);
  }

  return false;
}

function identifierReferenceMayUseAddIssue(
  id: TSESTree.Identifier | TSESTree.JSXIdentifier,
  sourceCode: Readonly<TSESLint.SourceCode>,
): boolean {
  if (id.type !== 'Identifier') return true;
  const parent = id.parent;
  if (!parent) return true;

  if (parent.type === 'MemberExpression' && parent.object === id) {
    if (!parent.computed) {
      return (
        parent.property.type === 'Identifier' &&
        parent.property.name === 'addIssue'
      );
    }

    const key = getStaticStringKey(parent.property);
    // Conservative: dynamic computed access might read 'addIssue'.
    return key === undefined || key === 'addIssue';
  }

  if (parent.type === 'VariableDeclarator' && parent.init === id) {
    if (parent.id.type === 'ObjectPattern') {
      return destructuredObjectUsesAddIssue(parent.id, sourceCode);
    }
    if (parent.id.type === 'Identifier') {
      const alias = findVariableFromNode(sourceCode, parent.id);
      if (!alias) return true;
      return alias.references.some(
        (ref) =>
          ref.identifier !== parent.id &&
          identifierReferenceMayUseAddIssue(ref.identifier, sourceCode),
      );
    }
  }

  if (
    parent.type === 'AssignmentExpression' &&
    parent.right === id &&
    parent.left.type === 'ObjectPattern'
  ) {
    return destructuredObjectUsesAddIssue(parent.left, sourceCode);
  }

  // Passed to a helper, spread, returned, or otherwise escaped.
  return true;
}

function destructuredObjectUsesAddIssue(
  pattern: TSESTree.ObjectPattern,
  sourceCode: Readonly<TSESLint.SourceCode>,
): boolean {
  for (const property of pattern.properties) {
    if (property.type === 'RestElement') return true;
    if (getStaticPropertyKey(property) !== 'addIssue') continue;

    const value =
      property.value.type === 'AssignmentPattern'
        ? property.value.left
        : property.value;

    if (value.type !== 'Identifier') return true;
    const variable = findVariableFromNode(sourceCode, value);
    if (!variable) return true;

    return variable.references.some((ref) => ref.identifier !== value);
  }

  return false;
}

function getStaticPropertyKey(property: TSESTree.Property): string | undefined {
  if (!property.computed && property.key.type === 'Identifier') {
    return property.key.name;
  }
  return getStaticStringKey(property.key);
}

function getStaticStringKey(node: TSESTree.Node): string | undefined {
  if (node.type === 'Literal' && typeof node.value === 'string') {
    return node.value;
  }
  if (node.type === 'TemplateLiteral' && node.expressions.length === 0) {
    return node.quasis[0]?.value.cooked ?? undefined;
  }
  return undefined;
}

function findVariable(
  sourceCode: Readonly<TSESLint.SourceCode>,
  fn: FunctionNode,
  name: string,
): TSESLint.Scope.Variable | undefined {
  return sourceCode
    .getDeclaredVariables(fn)
    .find((variable) => variable.name === name);
}

function findVariableFromNode(
  sourceCode: Readonly<TSESLint.SourceCode>,
  node: TSESTree.Identifier,
): TSESLint.Scope.Variable | undefined {
  const scope = sourceCode.getScope(node);
  return scope.set.get(node.name);
}
