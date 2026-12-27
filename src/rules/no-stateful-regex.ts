import {
  collectValibotImports,
  createEmptyValibotImports,
  hasValibotImports,
} from '../utils/collect-valibot-imports';
import { createRule } from '../utils/create-rule';
import { isValibotCall } from '../utils/is-valibot-call';
import { unwrapTypeExpression } from '../utils/unwrap-type-expression';

export const noStatefulRegex = createRule<[], 'statefulRegex'>({
  name: 'no-stateful-regex',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow global and sticky regex literals in Valibot regex() actions.',
    },
    schema: [],
    messages: {
      statefulRegex:
        'Global and sticky flags make this regex stateful. Repeated validation can produce different results.',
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
        const pattern = unwrapTypeExpression(node.arguments[0]);
        if (
          pattern?.type === 'Literal' &&
          'regex' in pattern &&
          /[gy]/.test(pattern.regex.flags) &&
          isValibotCall(node, imports, 'regex')
        ) {
          context.report({ node: pattern, messageId: 'statefulRegex' });
        }
      },
    };
  },
});
