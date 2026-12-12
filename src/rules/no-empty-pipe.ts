import { createRule } from '../utils/create-rule';
import {
  collectValibotImports,
  createEmptyValibotImports,
  hasValibotImports,
} from '../utils/collect-valibot-imports';
import { canUnwrapSchema } from '../utils/can-unwrap-schema';
import { getValibotCallVariant } from '../utils/is-valibot-call';

type Options = [];
type MessageIds = 'emptyPipe' | 'redundantPipe';

export const noEmptyPipe = createRule<Options, MessageIds>({
  name: 'no-empty-pipe',
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Disallow empty pipe() calls or pipe() calls with a single argument.',
    },
    fixable: 'code',
    schema: [],
    messages: {
      emptyPipe: 'Avoid calling pipe() with no arguments.',
      redundantPipe:
        'This pipe has no actions. Remove the wrapper if you do not need its async behavior.',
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
        if (!hasValibotImports(imports)) {
          return;
        }

        const variant = getValibotCallVariant(node, imports);
        if (variant?.name !== 'pipe') {
          return;
        }

        if (node.arguments.length === 0) {
          context.report({
            node,
            messageId: 'emptyPipe',
          });
          return;
        }

        if (node.arguments.length === 1) {
          const singleArg = node.arguments[0];
          if (singleArg.type === 'SpreadElement') return;
          context.report({
            node,
            messageId: 'redundantPipe',
            fix:
              !variant.isAsync && canUnwrapSchema(node, singleArg, sourceCode)
                ? (fixer) =>
                    fixer.replaceText(node, sourceCode.getText(singleArg))
                : null,
          });
        }
      },
    };
  },
});
