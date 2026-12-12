import type { TSESLint, TSESTree } from '@typescript-eslint/utils';

import type { ValibotImports } from './collect-valibot-imports';
import { getValibotCallName, isValibotCallOrAsync } from './is-valibot-call';

// Built-in validations that preserve the value without invoking user callbacks.
// Unknown actions and all transformations are analysis barriers.
export const VALUE_PRESERVING_ACTION_NAMES = new Set([
  'bytes',
  'codePoints',
  'email',
  'endsWith',
  'excludes',
  'graphemes',
  'includes',
  'length',
  'maxBytes',
  'maxCodePoints',
  'maxGraphemes',
  'maxLength',
  'maxWords',
  'minBytes',
  'minCodePoints',
  'minGraphemes',
  'minLength',
  'minWords',
  'nonEmpty',
  'nonTrimmed',
  'regex',
  'startsWith',
  'trimmed',
  'url',
  'words',
]);

export interface PipeActionDescriptor {
  actionIndex: number;
  fingerprint: string;
  name: string;
  node: TSESTree.CallExpression;
}

export function getPipeActionDescriptors(
  pipeCall: TSESTree.CallExpression,
  imports: ValibotImports,
  sourceCode: Readonly<TSESLint.SourceCode>,
): PipeActionDescriptor[] {
  if (
    !isValibotCallOrAsync(pipeCall, imports, 'pipe') ||
    pipeCall.arguments.length < 2
  ) {
    return [];
  }

  return pipeCall.arguments.flatMap((argument, actionIndex) => {
    if (actionIndex === 0 || argument.type !== 'CallExpression') {
      return [];
    }

    const name = getValibotCallName(argument, imports);

    if (!name) {
      return [];
    }

    return [
      {
        actionIndex,
        fingerprint: sourceCode.getText(argument),
        name,
        node: argument,
      },
    ];
  });
}
