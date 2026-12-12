import type { TSESLint, TSESTree } from '@typescript-eslint/utils';

import type { ValibotImports } from './collect-valibot-imports';
import { getValibotCallName } from './is-valibot-call';
import { resolveLocalInitializer } from './local-initializer';

export function getValibotParseCallName(
  node: TSESTree.CallExpression,
  imports: ValibotImports,
  sourceCode: Readonly<TSESLint.SourceCode>,
) {
  const name = getValibotCallName(node, imports);
  if (
    name === 'assert' ||
    name === 'parse' ||
    name === 'parseAsync' ||
    name === 'safeParseAsync'
  ) {
    return name;
  }
  if (name !== null) return null;

  const factory = resolveLocalInitializer(node.callee, sourceCode);
  if (factory?.type !== 'CallExpression') return null;
  const factoryName = getValibotCallName(factory, imports);
  return factoryName === 'parser' || factoryName === 'parserAsync'
    ? factoryName
    : null;
}

export function getParseCallDisplayName(
  node: TSESTree.CallExpression,
  name: string,
): string {
  if (name !== 'parser' && name !== 'parserAsync') return name;
  const callee = node.callee;
  return callee.type === 'Identifier' ? callee.name : `${name}(…)`;
}
