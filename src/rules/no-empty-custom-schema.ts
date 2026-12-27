import {
  collectValibotImports,
  createEmptyValibotImports,
  hasValibotImports,
} from '../utils/collect-valibot-imports';
import { createRule } from '../utils/create-rule';
import { getValibotCallName } from '../utils/is-valibot-call';

export const noEmptyCustomSchema = createRule<[], 'missingPredicate'>({
  name: 'no-empty-custom-schema',
  meta: {
    type: 'problem',
    docs: {
      description: 'Require a validation predicate in Valibot custom schemas.',
    },
    schema: [],
    messages: {
      missingPredicate: 'Pass a validation predicate to {{name}}().',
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
        if (node.arguments.length !== 0 || !hasValibotImports(imports)) return;
        const name = getValibotCallName(node, imports);
        if (name === 'custom' || name === 'customAsync') {
          context.report({
            node,
            messageId: 'missingPredicate',
            data: { name },
          });
        }
      },
    };
  },
});
