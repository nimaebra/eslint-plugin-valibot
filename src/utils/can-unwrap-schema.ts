import type { TSESLint, TSESTree } from '@typescript-eslint/utils';

/** Replacing the whole call must preserve precedence and any source comments. */
export function canUnwrapSchema(
  call: TSESTree.CallExpression,
  schema: TSESTree.Expression,
  sourceCode: Readonly<TSESLint.SourceCode>,
): boolean {
  return (
    !call.optional &&
    !call.typeArguments &&
    (schema.type === 'Identifier' ||
      schema.type === 'CallExpression' ||
      schema.type === 'MemberExpression') &&
    sourceCode.getCommentsInside(call).length === 0
  );
}
