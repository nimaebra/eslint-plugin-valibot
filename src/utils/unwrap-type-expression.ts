import type { TSESTree } from '@typescript-eslint/utils';

export function unwrapTypeExpression(
  node: TSESTree.Node | null | undefined,
): TSESTree.Node | undefined {
  while (
    node?.type === 'TSAsExpression' ||
    node?.type === 'TSInstantiationExpression' ||
    node?.type === 'TSNonNullExpression' ||
    node?.type === 'TSSatisfiesExpression' ||
    node?.type === 'TSTypeAssertion'
  ) {
    node = node.expression;
  }
  return node ?? undefined;
}
