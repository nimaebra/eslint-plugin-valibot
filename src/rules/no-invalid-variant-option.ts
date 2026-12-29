import type { TSESTree } from '@typescript-eslint/utils';

import {
  collectValibotImports,
  createEmptyValibotImports,
  hasValibotImports,
} from '../utils/collect-valibot-imports';
import { createRule } from '../utils/create-rule';
import { SCHEMA_CALL_NAMES } from '../utils/is-schema-expression';
import {
  getValibotCallName,
  getValibotCallVariant,
  isValibotCallOrAsync,
} from '../utils/is-valibot-call';
import { resolveLocalInitializer } from '../utils/local-initializer';
import { unwrapTypeExpression } from '../utils/unwrap-type-expression';

type Options = [];
type MessageIds = 'missingDiscriminatorKey' | 'invalidVariantOption';

const OBJECT_SCHEMA_NAMES = new Set([
  'object',
  'strictObject',
  'looseObject',
  'objectWithRest',
]);

const PASSTHROUGH_OR_OBJECT_PRODUCING = new Set([
  ...OBJECT_SCHEMA_NAMES,
  'variant',
  'pipe',
  'pick',
  'omit',
  'partial',
  'required',
  'lazy',
  'cache',
  'config',
  'message',
  'unwrap',
  'intersect',
]);

export const noInvalidVariantOption = createRule<Options, MessageIds>({
  name: 'no-invalid-variant-option',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow Valibot variant() options that omit the discriminator key or are not object schemas.',
    },
    schema: [],
    messages: {
      missingDiscriminatorKey:
        "{{variant}}() option is missing the '{{key}}' discriminator property, which throws at runtime.",
      invalidVariantOption:
        '{{variant}}() options must be object or nested variant schemas, not {{schema}}().',
    },
  },
  defaultOptions: [],
  create(context) {
    let imports = createEmptyValibotImports();
    const sourceCode = context.sourceCode;
    const reportedKeys = new WeakMap<TSESTree.Node, Set<string>>();

    return {
      Program(node) {
        imports = collectValibotImports(node, sourceCode);
      },
      CallExpression(node) {
        if (!hasValibotImports(imports) || node.optional) return;
        if (!isValibotCallOrAsync(node, imports, 'variant')) return;

        const key = getStaticStringValue(node.arguments[0]);
        if (key === undefined) return;

        const options = unwrapTypeExpression(node.arguments[1]);
        if (options?.type !== 'ArrayExpression') return;

        const variantName = getValibotCallName(node, imports) ?? 'variant';
        const requiredKeys = new Set([key]);

        for (const element of options.elements) {
          if (!element || element.type === 'SpreadElement') continue;
          checkOption(
            element,
            element,
            requiredKeys,
            variantName,
            new Set<TSESTree.Node>(),
          );
        }
      },
    };

    function checkOption(
      reportNode: TSESTree.Node,
      target: TSESTree.Node | undefined,
      requiredKeys: Set<string>,
      variantName: string,
      visited: Set<TSESTree.Node>,
    ): void {
      const resolved = resolveLocalInitializer(target, sourceCode);
      if (!resolved || visited.has(resolved)) return;
      visited.add(resolved);

      if (resolved.type !== 'CallExpression' || resolved.optional) return;

      const variant = getValibotCallVariant(resolved, imports);
      if (!variant) return;

      if (variant.name === 'pipe') {
        checkOption(
          reportNode,
          resolved.arguments[0],
          requiredKeys,
          variantName,
          visited,
        );
        return;
      }

      if (variant.name === 'variant') {
        const nestedKey = getStaticStringValue(resolved.arguments[0]);
        const nestedOptions = unwrapTypeExpression(resolved.arguments[1]);
        if (nestedOptions?.type !== 'ArrayExpression') return;

        const nextKeys = new Set(requiredKeys);
        if (nestedKey !== undefined) {
          nextKeys.add(nestedKey);
        }

        const nestedVariantName =
          getValibotCallName(resolved, imports) ?? variantName;

        for (const element of nestedOptions.elements) {
          if (!element || element.type === 'SpreadElement') continue;
          checkOption(
            element,
            element,
            nextKeys,
            nestedVariantName,
            new Set(visited),
          );
        }
        return;
      }

      if (OBJECT_SCHEMA_NAMES.has(variant.name)) {
        const entries = resolveLocalInitializer(
          resolved.arguments[0],
          sourceCode,
        );
        if (entries?.type !== 'ObjectExpression') return;

        const definedKeys = new Set<string>();
        for (const property of entries.properties) {
          if (property.type !== 'Property') return;
          const propKey = getStaticPropertyKey(property);
          if (propKey === undefined) return;
          definedKeys.add(propKey);
        }

        for (const reqKey of requiredKeys) {
          if (!definedKeys.has(reqKey)) {
            const seen = reportedKeys.get(reportNode) ?? new Set<string>();
            if (seen.has(reqKey)) return;
            seen.add(reqKey);
            reportedKeys.set(reportNode, seen);
            context.report({
              node: reportNode,
              messageId: 'missingDiscriminatorKey',
              data: { variant: variantName, key: reqKey },
            });
            return;
          }
        }
        return;
      }

      if (
        SCHEMA_CALL_NAMES.has(variant.name) &&
        !PASSTHROUGH_OR_OBJECT_PRODUCING.has(variant.name)
      ) {
        context.report({
          node: reportNode,
          messageId: 'invalidVariantOption',
          data: {
            variant: variantName,
            schema: getValibotCallName(resolved, imports) ?? variant.name,
          },
        });
      }
    }
  },
});

function getStaticStringValue(
  node: TSESTree.Node | null | undefined,
): string | undefined {
  const unwrapped = unwrapTypeExpression(node);
  if (unwrapped?.type === 'Literal' && typeof unwrapped.value === 'string') {
    return unwrapped.value;
  }
  if (
    unwrapped?.type === 'TemplateLiteral' &&
    unwrapped.expressions.length === 0
  ) {
    return unwrapped.quasis[0]?.value.cooked ?? undefined;
  }
  return undefined;
}

function getStaticPropertyKey(property: TSESTree.Property): string | undefined {
  if (!property.computed && property.key.type === 'Identifier') {
    return property.key.name;
  }
  const key = unwrapTypeExpression(property.key);
  if (
    key?.type === 'Literal' &&
    (typeof key.value === 'string' || typeof key.value === 'number')
  ) {
    return String(key.value);
  }
  if (key?.type === 'TemplateLiteral' && key.expressions.length === 0) {
    return key.quasis[0]?.value.cooked ?? undefined;
  }
  return undefined;
}
