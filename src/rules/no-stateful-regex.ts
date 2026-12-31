import type { TSESLint, TSESTree } from '@typescript-eslint/utils';

import {
  collectValibotImports,
  createEmptyValibotImports,
  hasValibotImports,
} from '../utils/collect-valibot-imports';
import { createRule } from '../utils/create-rule';
import { isValibotCall } from '../utils/is-valibot-call';
import { resolveLocalInitializer } from '../utils/local-initializer';
import { isGlobalReference } from '../utils/referenced-variable';

export const noStatefulRegex = createRule<[], 'statefulRegex'>({
  name: 'no-stateful-regex',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow global and sticky regexes in Valibot regex() actions.',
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
        if (!isValibotCall(node, imports, 'regex')) return;
        const [pattern] = node.arguments;
        const flags = getRegexFlags(pattern, context.sourceCode);
        if (flags && /[gy]/.test(flags)) {
          context.report({ node: pattern, messageId: 'statefulRegex' });
        }
      },
    };
  },
});

function getRegexFlags(
  node: TSESTree.Node | undefined,
  sourceCode: Readonly<TSESLint.SourceCode>,
): string | undefined {
  const pattern = resolveLocalInitializer(node, sourceCode);
  if (pattern?.type === 'Literal' && 'regex' in pattern) {
    return pattern.regex.flags;
  }
  if (
    (pattern?.type !== 'NewExpression' && pattern?.type !== 'CallExpression') ||
    !isGlobalReference(sourceCode, pattern.callee, 'RegExp') ||
    pattern.arguments.some((argument) => argument.type === 'SpreadElement')
  ) {
    return undefined;
  }

  const [source, flagsArgument] = pattern.arguments;
  // `new RegExp(regex)` keeps the flags of the regex it copies.
  if (!flagsArgument) return getRegexFlags(source, sourceCode);
  const flags = resolveLocalInitializer(flagsArgument, sourceCode);
  return flags?.type === 'Literal' && typeof flags.value === 'string'
    ? flags.value
    : undefined;
}
