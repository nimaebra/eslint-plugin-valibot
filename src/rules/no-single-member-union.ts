import type { TSESTree } from '@typescript-eslint/utils';

import { createRule } from '../utils/create-rule';
import {
  collectValibotImports,
  createEmptyValibotImports,
  hasValibotImports,
} from '../utils/collect-valibot-imports';
import { canUnwrapSchema } from '../utils/can-unwrap-schema';
import { getValibotCallVariant } from '../utils/is-valibot-call';

// Unwrapping an optional, exactOptional or nullish schema can turn a required
// object key into an optional one. Only unwrap known non-optional constructors.
const SAFE_MEMBERS = new Set([
  'array',
  'bigint',
  'boolean',
  'date',
  'literal',
  'looseObject',
  'nan',
  'null',
  'number',
  'object',
  'picklist',
  'strictObject',
  'string',
  'symbol',
  'tuple',
  'undefined',
  'void',
]);

type Options = [];
type MessageIds = 'singleMemberUnion';

export const noSingleMemberUnion = createRule<Options, MessageIds>({
  name: 'no-single-member-union',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow Valibot union() calls with only one schema option.',
    },
    fixable: 'code',
    schema: [],
    messages: {
      singleMemberUnion:
        'Review this single-member union. Use the inner schema directly if it preserves validation behavior.',
    },
  },
  defaultOptions: [],
  create(context) {
    let imports = createEmptyValibotImports();
    const sourceCode = context.sourceCode;

    return {
      Program(node) {
        imports = collectValibotImports(node, context.sourceCode);
      },
      CallExpression(node) {
        if (!hasValibotImports(imports)) return;
        const variant = getValibotCallVariant(node, imports);
        if (variant?.name !== 'union') return;

        const singleMember = getSingleUnionMember(node);

        if (!singleMember) {
          return;
        }

        const member =
          singleMember.type === 'CallExpression'
            ? getValibotCallVariant(singleMember, imports)
            : null;
        context.report({
          node,
          messageId: 'singleMemberUnion',
          fix:
            node.arguments.length === 1 &&
            !variant.isAsync &&
            member &&
            !member.isAsync &&
            SAFE_MEMBERS.has(member.name) &&
            canUnwrapSchema(node, singleMember, sourceCode)
              ? (fixer) =>
                  fixer.replaceText(node, sourceCode.getText(singleMember))
              : null,
        });
      },
    };
  },
});

function getSingleUnionMember(
  call: TSESTree.CallExpression,
): TSESTree.Expression | null {
  if (call.arguments.length === 0) {
    return null;
  }

  const options = call.arguments[0];

  if (options?.type !== 'ArrayExpression' || options.elements.length !== 1) {
    return null;
  }

  const member = options.elements[0];

  if (!member || member.type === 'SpreadElement') {
    return null;
  }

  return member;
}
