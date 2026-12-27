import { createRule } from '../utils/create-rule';
import {
  collectValibotImports,
  createEmptyValibotImports,
  hasValibotImports,
} from '../utils/collect-valibot-imports';
import {
  getParseCallDisplayName,
  getValibotParseCallName,
} from '../utils/valibot-parse-call';

export const noDiscardedSafeParse = createRule<[], 'discardedResult'>({
  name: 'no-discarded-safe-parse',
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow discarding results from Valibot safe parsing.',
    },
    schema: [],
    messages: {
      discardedResult:
        '{{name}}() returns validation success and issues instead of throwing. Handle its result so validation failures are not lost.',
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
        if (!hasValibotImports(imports)) return;
        const name = getValibotParseCallName(node, imports, sourceCode);
        if (!name?.startsWith('safe')) return;
        const call =
          node.parent.type === 'ChainExpression' ? node.parent : node;
        const result =
          call.parent.type === 'AwaitExpression' ? call.parent : call;
        // Floating async calls belong to no-unawaited-parse-async.
        if (name.endsWith('Async') && result === call) return;
        if (result.parent.type === 'ExpressionStatement') {
          context.report({
            node: result,
            messageId: 'discardedResult',
            data: { name: getParseCallDisplayName(node, name) },
          });
        }
      },
    };
  },
});
