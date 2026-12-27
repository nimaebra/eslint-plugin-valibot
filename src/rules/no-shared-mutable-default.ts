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
import { getValibotCallVariant } from '../utils/is-valibot-call';
import { unwrapTypeExpression } from '../utils/unwrap-type-expression';

const DEFAULT_WRAPPERS = new Set([
  'optional',
  'nullable',
  'nullish',
  'undefinedable',
  'exactOptional',
]);
const FALLBACK_WRAPPERS = new Set(['fallback']);
const IDENTITY_SCHEMAS = new Set(['any', 'unknown', 'date']);
const MUTABLE_BUILT_IN_CONSTRUCTORS = new Set(['Date', 'Map', 'Set']);

export const noSharedMutableDefault = createRule<
  [],
  'sharedDefault' | 'useFactory'
>({
  name: 'no-shared-mutable-default',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow mutable default values that are shared across Valibot parses.',
    },
    hasSuggestions: true,
    schema: [],
    messages: {
      sharedDefault:
        '{{name}}() reuses this mutable value across parses. Use a factory to create a fresh value for each parse.',
      useFactory: 'Create a fresh default value with a factory.',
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
        const wrapper = getValibotCallVariant(node, imports);
        if (!wrapper) return;

        const isFallback = FALLBACK_WRAPPERS.has(wrapper.name);
        if (!isFallback && !DEFAULT_WRAPPERS.has(wrapper.name)) return;

        const [rawSchema, rawValue] = node.arguments;
        if (!rawSchema || !rawValue || rawValue.type === 'SpreadElement')
          return;

        const value = unwrapTypeExpression(rawValue);
        if (!value) return;

        const isContainer =
          value.type === 'ObjectExpression' || value.type === 'ArrayExpression';
        const isDate = isUnshadowedBuiltInNew(value, sourceCode, 'Date');
        const isMutableCollection =
          isUnshadowedBuiltInNew(value, sourceCode, 'Map') ||
          isUnshadowedBuiltInNew(value, sourceCode, 'Set');

        if (!isContainer && !isDate && !isMutableCollection) return;

        if (!isFallback) {
          const schema = unwrapTypeExpression(rawSchema);
          if (schema?.type !== 'CallExpression') return;
          const wrapped = getValibotCallVariant(schema, imports);
          if (!wrapped || !IDENTITY_SCHEMAS.has(wrapped.name)) return;
          if (wrapped.name === 'date' && !isDate) return;
        }

        context.report({
          node: rawValue,
          messageId: 'sharedDefault',
          data: { name: `${wrapper.name}${wrapper.isAsync ? 'Async' : ''}` },
          suggest: containsAwaitOrYield(rawValue, sourceCode.visitorKeys)
            ? []
            : [
                {
                  messageId: 'useFactory',
                  fix: (fixer) =>
                    fixer.replaceText(
                      rawValue,
                      `() => (${sourceCode.getText(rawValue)})`,
                    ),
                },
              ],
        });
      },
    };
  },
});

function isUnshadowedBuiltInNew(
  node: TSESTree.Node,
  sourceCode: Readonly<TSESLint.SourceCode>,
  constructorName: string,
): boolean {
  return (
    MUTABLE_BUILT_IN_CONSTRUCTORS.has(constructorName) &&
    node.type === 'NewExpression' &&
    node.callee.type === 'Identifier' &&
    node.callee.name === constructorName &&
    !ASTUtils.findVariable(sourceCode.getScope(node), constructorName)?.defs
      .length
  );
}

function containsAwaitOrYield(
  node: TSESTree.Node | null | undefined,
  visitorKeys: TSESLint.SourceCode.VisitorKeys,
): boolean {
  // A nested function keeps its own await or yield context inside the factory.
  if (!node || ASTUtils.isFunction(node)) return false;
  if (node.type === 'AwaitExpression' || node.type === 'YieldExpression')
    return true;

  const children = node as unknown as Record<
    string,
    TSESTree.Node | (TSESTree.Node | null)[] | null | undefined
  >;
  return visitorKeys[node.type].some((key) => {
    const child = children[key];
    return Array.isArray(child)
      ? child.some((item) => containsAwaitOrYield(item, visitorKeys))
      : containsAwaitOrYield(child, visitorKeys);
  });
}
