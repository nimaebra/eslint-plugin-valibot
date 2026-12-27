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
  getValibotReferenceName,
} from '../utils/is-valibot-call';
import { unwrapTypeExpression } from '../utils/unwrap-type-expression';

type Options = [];
type MessageIds = 'uncalledApi' | 'callApi';

export const KNOWN_PIPE_ACTIONS = new Set([
  'args',
  'awaitAsync',
  'base64',
  'bic',
  'brand',
  'bytes',
  'check',
  'checkItems',
  'codePoints',
  'creditCard',
  'cuid2',
  'decimal',
  'description',
  'digits',
  'domain',
  'email',
  'emoji',
  'empty',
  'endsWith',
  'entries',
  'everyItem',
  'examples',
  'excludes',
  'filterItems',
  'findItem',
  'finite',
  'flavor',
  'forward',
  'graphemes',
  'gtValue',
  'guard',
  'hash',
  'hexColor',
  'hexadecimal',
  'imei',
  'includes',
  'integer',
  'ip',
  'ipv4',
  'ipv6',
  'isbn',
  'isoDate',
  'isoDateTime',
  'isoDateTimeSecond',
  'isoTime',
  'isoTimeSecond',
  'isoTimestamp',
  'isoWeek',
  'isrc',
  'jwsCompact',
  'ksuid',
  'length',
  'ltValue',
  'mac',
  'mac48',
  'mac64',
  'mapItems',
  'maxBytes',
  'maxCodePoints',
  'maxEntries',
  'maxGraphemes',
  'maxLength',
  'maxSize',
  'maxValue',
  'maxWords',
  'metadata',
  'mimeType',
  'minBytes',
  'minCodePoints',
  'minEntries',
  'minGraphemes',
  'minLength',
  'minSize',
  'minValue',
  'minWords',
  'multipleOf',
  'nanoid',
  'nonEmpty',
  'nonTrimmed',
  'normalize',
  'notBytes',
  'notCodePoints',
  'notEntries',
  'notGraphemes',
  'notLength',
  'notSize',
  'notValue',
  'notValues',
  'notWords',
  'octal',
  'parseBoolean',
  'parseJson',
  'partialCheck',
  'rawCheck',
  'rawTransform',
  'readonly',
  'reduceItems',
  'regex',
  'returns',
  'rfcEmail',
  'safeInteger',
  'size',
  'slug',
  'someItem',
  'sortItems',
  'startsWith',
  'stringifyJson',
  'title',
  'toBigint',
  'toBoolean',
  'toCamelCase',
  'toDate',
  'toKebabCase',
  'toLowerCase',
  'toMaxValue',
  'toMinValue',
  'toNumber',
  'toPascalCase',
  'toSnakeCase',
  'toString',
  'toUpperCase',
  'transform',
  'trim',
  'trimEnd',
  'trimStart',
  'trimmed',
  'ulid',
  'url',
  'uuid',
  'value',
  'values',
  'words',
]);

const ZERO_ARG_VALIBOT_APIS = new Set([
  'any',
  'awaitAsync',
  'base64',
  'bic',
  'bigint',
  'blob',
  'boolean',
  'creditCard',
  'cuid2',
  'date',
  'decimal',
  'digits',
  'domain',
  'email',
  'emoji',
  'empty',
  'file',
  'finite',
  'function',
  'hexColor',
  'hexadecimal',
  'imei',
  'integer',
  'ip',
  'ipv4',
  'ipv6',
  'isbn',
  'isoDate',
  'isoDateTime',
  'isoDateTimeSecond',
  'isoTime',
  'isoTimeSecond',
  'isoTimestamp',
  'isoWeek',
  'isrc',
  'jwsCompact',
  'ksuid',
  'mac',
  'mac48',
  'mac64',
  'nan',
  'nanoid',
  'never',
  'nonEmpty',
  'nonTrimmed',
  'normalize',
  'null',
  'number',
  'octal',
  'parseBoolean',
  'parseJson',
  'promise',
  'readonly',
  'rfcEmail',
  'safeInteger',
  'slug',
  'string',
  'stringifyJson',
  'symbol',
  'toBigint',
  'toBoolean',
  'toCamelCase',
  'toDate',
  'toKebabCase',
  'toLowerCase',
  'toNumber',
  'toPascalCase',
  'toSnakeCase',
  'toString',
  'toUpperCase',
  'trim',
  'trimEnd',
  'trimStart',
  'trimmed',
  'ulid',
  'undefined',
  'unknown',
  'url',
  'uuid',
  'void',
]);

const OBJECT_SCHEMA_CALLS = new Set([
  'object',
  'strictObject',
  'looseObject',
  'objectWithRest',
]);

const SINGLE_SCHEMA_ARG_CALLS = new Set([
  'array',
  'set',
  'optional',
  'nullable',
  'nullish',
  'undefinedable',
  'exactOptional',
  'nonOptional',
  'nonNullable',
  'nonNullish',
  'fallback',
  'cache',
  'config',
  'message',
  'unwrap',
  'keyof',
  'pick',
  'omit',
  'partial',
  'required',
  'parse',
  'safeParse',
  'assert',
  'is',
  'parser',
  'safeParser',
]);

const DUAL_SCHEMA_ARG_CALLS = new Set(['record', 'map']);

const SCHEMA_ARRAY_ARG_CALLS = new Set([
  'union',
  'intersect',
  'tuple',
  'strictTuple',
  'looseTuple',
  'tupleWithRest',
]);

export const noUncalledValibotApi = createRule<Options, MessageIds>({
  name: 'no-uncalled-valibot-api',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow passing uncalled Valibot schema or action functions where an instance is expected.',
    },
    hasSuggestions: true,
    schema: [],
    messages: {
      uncalledApi:
        'Call {{name}}() instead of passing the Valibot function reference.',
      callApi: 'Call {{name}}().',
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
        if (!hasValibotImports(imports) || node.optional) return;

        const exactName = getValibotCallName(node, imports);
        const variant = getValibotCallVariant(node, imports);
        if (!exactName || !variant) return;

        if (OBJECT_SCHEMA_CALLS.has(variant.name)) {
          const entries = unwrapTypeExpression(node.arguments[0]);
          if (entries?.type === 'ObjectExpression') {
            for (const prop of entries.properties) {
              if (prop.type === 'Property') {
                checkExpectedSchemaOrAction(prop.value, false);
              }
            }
          }
          if (variant.name === 'objectWithRest') {
            checkExpectedSchemaOrAction(node.arguments[1], false);
          }
          return;
        }

        if (SINGLE_SCHEMA_ARG_CALLS.has(variant.name)) {
          checkExpectedSchemaOrAction(node.arguments[0], false);
          return;
        }

        if (DUAL_SCHEMA_ARG_CALLS.has(variant.name)) {
          checkExpectedSchemaOrAction(node.arguments[0], false);
          checkExpectedSchemaOrAction(node.arguments[1], false);
          return;
        }

        if (SCHEMA_ARRAY_ARG_CALLS.has(variant.name)) {
          checkSchemaArray(node.arguments[0]);
          if (variant.name === 'tupleWithRest') {
            checkExpectedSchemaOrAction(node.arguments[1], false);
          }
          return;
        }

        if (variant.name === 'variant') {
          checkSchemaArray(node.arguments[1]);
          return;
        }

        if (variant.name === 'pipe') {
          checkExpectedSchemaOrAction(node.arguments[0], false);
          for (let index = 1; index < node.arguments.length; index++) {
            checkExpectedSchemaOrAction(node.arguments[index], true);
          }
          return;
        }

        if (variant.name === 'forward') {
          checkExpectedSchemaOrAction(node.arguments[0], true);
        }
      },
    };

    function checkSchemaArray(node: TSESTree.Node | undefined): void {
      const array = unwrapTypeExpression(node);
      if (array?.type !== 'ArrayExpression') return;
      for (const element of array.elements) {
        if (element && element.type !== 'SpreadElement') {
          checkExpectedSchemaOrAction(element, false);
        }
      }
    }

    function checkExpectedSchemaOrAction(
      node: TSESTree.Node | undefined,
      allowAction: boolean,
    ): void {
      if (!node || node.type === 'SpreadElement') return;

      const refName = getValibotReferenceName(node, imports);
      if (!refName) return;

      const baseName = refName.endsWith('Async')
        ? refName.slice(0, -'Async'.length)
        : refName;

      const isKnown =
        SCHEMA_CALL_NAMES.has(baseName) ||
        (allowAction &&
          (KNOWN_PIPE_ACTIONS.has(refName) ||
            KNOWN_PIPE_ACTIONS.has(baseName)));

      if (!isKnown) return;

      const target = unwrapTypeExpression(node);
      const canSuggest =
        target !== undefined &&
        node.type !== 'TSInstantiationExpression' &&
        (ZERO_ARG_VALIBOT_APIS.has(refName) ||
          ZERO_ARG_VALIBOT_APIS.has(baseName));

      context.report({
        node,
        messageId: 'uncalledApi',
        data: { name: refName },
        suggest: canSuggest
          ? [
              {
                messageId: 'callApi',
                data: { name: refName },
                fix: (fixer) => fixer.insertTextAfter(target, '()'),
              },
            ]
          : [],
      });
    }
  },
});
