import type { TSESTree } from '@typescript-eslint/utils';

import {
  collectValibotImports,
  createEmptyValibotImports,
  hasValibotImports,
  type ValibotImports,
} from '../utils/collect-valibot-imports';
import { createRule } from '../utils/create-rule';
import {
  getValibotCallName,
  isValibotCallOrAsync,
} from '../utils/is-valibot-call';
import { unwrapTypeExpression } from '../utils/unwrap-type-expression';

type Options = [];
type MessageIds = 'unreachableMember';

const CATCH_ALL_SCHEMAS = new Set(['any', 'unknown']);
const BROAD_SCALAR_SCHEMAS = new Set(['string', 'number', 'boolean', 'bigint']);

export const noUnreachableUnionMember = createRule<Options, MessageIds>({
  name: 'no-unreachable-union-member',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow union options that are shadowed by an earlier broader Valibot schema.',
    },
    schema: [],
    messages: {
      unreachableMember:
        'This union option is unreachable because an earlier {{broad}}() option already matches it.',
    },
  },
  defaultOptions: [],
  create(context) {
    let imports = createEmptyValibotImports();

    return {
      Program(node) {
        imports = collectValibotImports(node, context.sourceCode);
      },
      CallExpression(node) {
        if (!hasValibotImports(imports) || node.optional) return;
        if (!isValibotCallOrAsync(node, imports, 'union')) return;

        const options = unwrapTypeExpression(node.arguments[0]);
        if (
          options?.type !== 'ArrayExpression' ||
          !options.elements.every(
            (element) => element !== null && element.type !== 'SpreadElement',
          )
        ) {
          return;
        }

        let firstCatchAll: string | undefined;
        const seenBareScalars = new Set<string>();

        for (const option of options.elements) {
          if (firstCatchAll) {
            context.report({
              node: option,
              messageId: 'unreachableMember',
              data: { broad: firstCatchAll },
            });
            continue;
          }

          const bareName = getBareSchemaName(option, imports);

          // Exact duplicate bare scalar calls (e.g. [v.string(), v.string()])
          // are handled by no-duplicate-schema-options.
          if (bareName && seenBareScalars.has(bareName)) {
            continue;
          }

          const shadowedBy = getShadowingScalar(
            option,
            seenBareScalars,
            imports,
          );
          if (shadowedBy) {
            context.report({
              node: option,
              messageId: 'unreachableMember',
              data: { broad: shadowedBy },
            });
            continue;
          }

          if (bareName && CATCH_ALL_SCHEMAS.has(bareName)) {
            firstCatchAll = bareName;
          } else if (bareName && BROAD_SCALAR_SCHEMAS.has(bareName)) {
            seenBareScalars.add(bareName);
          }
        }
      },
    };
  },
});

function getBareSchemaName(
  node: TSESTree.Node | undefined,
  imports: ValibotImports,
): string | undefined {
  const call = unwrapTypeExpression(node);
  if (
    call?.type !== 'CallExpression' ||
    call.optional ||
    call.arguments.length > 1 ||
    call.arguments.some((arg) => arg.type === 'SpreadElement')
  ) {
    return undefined;
  }

  const name = getValibotCallName(call, imports);
  if (name && (CATCH_ALL_SCHEMAS.has(name) || BROAD_SCALAR_SCHEMAS.has(name))) {
    return name;
  }
  return undefined;
}

function getShadowingScalar(
  node: TSESTree.Node,
  seenBareScalars: Set<string>,
  imports: ValibotImports,
): string | undefined {
  if (seenBareScalars.size === 0) return undefined;

  const call = unwrapTypeExpression(node);
  if (call?.type !== 'CallExpression' || call.optional) return undefined;

  const name = getValibotCallName(call, imports);
  if (!name) return undefined;

  if (name === 'literal' && call.arguments.length >= 1) {
    const scalar = getLiteralScalarType(call.arguments[0]);
    if (scalar && seenBareScalars.has(scalar)) return scalar;
  }

  if (isValibotCallOrAsync(call, imports, 'pipe')) {
    const headName = getBareSchemaName(call.arguments[0], imports);
    if (headName && seenBareScalars.has(headName)) return headName;
  }

  if (name === 'picklist') {
    const values = unwrapTypeExpression(call.arguments[0]);
    if (values?.type !== 'ArrayExpression' || values.elements.length === 0) {
      return undefined;
    }

    let commonScalar: string | undefined;
    for (const element of values.elements) {
      if (!element || element.type === 'SpreadElement') return undefined;
      const scalar = getLiteralScalarType(element);
      if (!scalar) return undefined;
      if (commonScalar === undefined) {
        commonScalar = scalar;
      } else if (commonScalar !== scalar) {
        return undefined;
      }
    }

    if (commonScalar && seenBareScalars.has(commonScalar)) {
      return commonScalar;
    }
  }

  return undefined;
}

function getLiteralScalarType(
  node: TSESTree.Node | undefined,
): string | undefined {
  const unwrapped = unwrapTypeExpression(node);
  if (!unwrapped) return undefined;

  if (unwrapped.type === 'Literal') {
    const { value } = unwrapped;
    if (typeof value === 'string') return 'string';
    if (typeof value === 'boolean') return 'boolean';
    if (typeof value === 'bigint') return 'bigint';
    if (typeof value === 'number' && !Number.isNaN(value)) return 'number';
    return undefined;
  }

  if (
    unwrapped.type === 'TemplateLiteral' &&
    unwrapped.expressions.length === 0
  ) {
    return 'string';
  }

  if (
    unwrapped.type === 'UnaryExpression' &&
    (unwrapped.operator === '-' || unwrapped.operator === '+')
  ) {
    const argument = unwrapTypeExpression(unwrapped.argument);
    if (argument?.type === 'Literal') {
      if (typeof argument.value === 'number' && !Number.isNaN(argument.value)) {
        return 'number';
      }
      if (typeof argument.value === 'bigint') {
        return 'bigint';
      }
    }
  }

  return undefined;
}
