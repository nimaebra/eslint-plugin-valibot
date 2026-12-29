import type { TSESTree } from '@typescript-eslint/utils';

import {
  collectValibotImports,
  createEmptyValibotImports,
  hasValibotImports,
  type ValibotImports,
} from '../utils/collect-valibot-imports';
import { createRule } from '../utils/create-rule';
import { getValibotCallName } from '../utils/is-valibot-call';
import { SCALAR_SCHEMA_NAMES } from '../utils/scalar-schema-names';
import { unwrapTypeExpression } from '../utils/unwrap-type-expression';

export const noDuplicateSchemaOptions = createRule<[], 'duplicateOption'>({
  name: 'no-duplicate-schema-options',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow duplicate options in Valibot unions and picklists.',
    },
    schema: [],
    messages: {
      duplicateOption: '{{name}}() already contains this option.',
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
        if (!hasValibotImports(imports)) return;
        const name = getValibotCallName(node, imports);
        if (name !== 'union' && name !== 'unionAsync' && name !== 'picklist')
          return;

        const options = unwrapTypeExpression(node.arguments[0]);
        if (
          options?.type !== 'ArrayExpression' ||
          !options.elements.every(
            (option) => option !== null && option.type !== 'SpreadElement',
          )
        )
          return;

        const seen = new Set<string>();
        for (const option of options.elements) {
          const key =
            name === 'picklist'
              ? getLiteralKey(option, false)
              : getUnionOptionKey(option, imports);
          if (key === undefined) continue;
          if (seen.has(key)) {
            context.report({
              node: option,
              messageId: 'duplicateOption',
              data: { name },
            });
          }
          seen.add(key);
        }
      },
    };
  },
});

function getUnionOptionKey(
  option: TSESTree.Node,
  imports: ValibotImports,
): string | undefined {
  const call = unwrapTypeExpression(option);
  if (call?.type !== 'CallExpression' || call.optional) return;
  const name = getValibotCallName(call, imports);
  if (name === 'literal' && call.arguments.length === 1) {
    return getLiteralKey(call.arguments[0], true);
  }
  if (name && SCALAR_SCHEMA_NAMES.has(name) && call.arguments.length === 0) {
    return `schema:${name}`;
  }
}

function getLiteralKey(
  node: TSESTree.Node,
  allowBoolean: boolean,
): string | undefined {
  const value = getLiteralValue(unwrapTypeExpression(node));
  if (value !== undefined && (allowBoolean || typeof value !== 'boolean')) {
    return `${typeof value}:${String(value)}`;
  }
}

function getLiteralValue(
  node: TSESTree.Node | undefined,
): string | number | bigint | boolean | undefined {
  if (node?.type === 'Literal') {
    const { value } = node;
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'bigint' ||
      typeof value === 'boolean'
    )
      return value;
  }
  if (node?.type === 'TemplateLiteral' && node.expressions.length === 0) {
    return node.quasis[0].value.cooked ?? undefined;
  }
  if (
    node?.type === 'UnaryExpression' &&
    (node.operator === '-' || node.operator === '+')
  ) {
    const argument = unwrapTypeExpression(node.argument);
    if (argument?.type === 'Literal') {
      if (typeof argument.value === 'number') {
        return node.operator === '-' ? -argument.value : argument.value;
      }
      if (typeof argument.value === 'bigint' && node.operator === '-') {
        return -argument.value;
      }
    }
  }
}
