import { RuleTester } from 'eslint';

import { noConflictingPipeActions } from '../../src/rules';

const ns = "import * as v from 'valibot';\n";

const ruleTester = new RuleTester({
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
  },
});

ruleTester.run(
  'no-conflicting-pipe-actions',
  noConflictingPipeActions as never,
  {
    valid: [
      `${ns}v.pipe(v.number(), v.minValue(2), v.value(2), v.maxValue(2));`,
      `${ns}v.pipe(v.number(), v.gtValue(1), v.ltValue(2));`,
      `${ns}v.pipe(v.number(), v.gtValue(limit), v.ltValue(2));`,
      `${ns}v.pipe(v.number(), v.minValue(2), v.ltValue(1e999));`,
      `${ns}v.pipe(v.number(), v.gtValue(2), v.transform((n) => n - 2), v.ltValue(2));`,
      `${ns}v.pipe(v.number(), v.gtValue(2), v.check(() => true), v.ltValue(2));`,
      `${ns}v.pipe(v.number(), v.gtValue(2), ...actions, v.ltValue(2));`,
      `${ns}v.pipe(v.number(), v.gtValue(2), action, v.ltValue(2));`,
      `${ns}v.pipe(v.number(), v.transform(toDate), v.gtValue(2), v.ltValue(2));`,
      `${ns}v.pipe(v.string(), v.value(2), v.minValue(3));`,
      "import { pipe, number, gtValue, ltValue } from 'valibot'; function f(number) { return pipe(number(), gtValue(2), ltValue(2)); }",
      "import * as v from 'valibot'; v.pipe(v.string(), v.minLength(2), v.length(2), v.maxLength(2));",
      "import * as v from 'valibot'; v.pipe(v.set(v.number()), v.minSize(8), v.maxLength(3));",
      "import * as v from 'valibot'; v.pipe(v.set(v.number()), v.minSize(8), v.check(() => true), v.maxSize(3));",
      "import * as v from 'valibot'; v.pipe(v.number(), v.minValue(8), v.transform(() => 2), v.maxValue(3));",
      "import * as v from 'valibot'; v.pipe(v.number(), v.minValue(8), ...actions, v.maxValue(3));",
      {
        code: "import * as v from 'valibot'; v.pipe(v.string(), v.minLength(8), ...actions, v.maxLength(3));",
      },
      {
        code: "import * as v from 'valibot'; v.pipe(v.string(), v.minLength(8), v.trim(), v.maxLength(3));",
      },
      {
        code: "import * as v from 'valibot'; v.pipe(v.string(), v.minLength(8), v.customAction(), v.maxLength(3));",
      },
      {
        code: "import { pipe, string, minLength, maxLength } from 'valibot';\nconst Schema = pipe(string(), minLength(2), maxLength(10));",
      },
      {
        code: "import * as v from 'valibot';\nconst Schema = v.pipe(v.string(), v.minLength(5), v.maxLength(10));",
      },
      {
        code: "import * as v from 'valibot';\nconst Schema = v.pipe(v.string(), v.minLength(5), v.maxLength(5));",
      },
      {
        code: "import * as v from 'valibot';\nconst min = 10;\nconst Schema = v.pipe(v.string(), v.minLength(min), v.maxLength(5));",
      },
      {
        code: "import * as v from 'valibot';\nconst Schema = v.pipe(v.string(), v.minLength(10), v.transform(() => 'x'), v.maxLength(5));",
      },
      {
        code: "import * as v from 'valibot';\nconst Schema = v.pipe(v.string(), v.minLength(10), customAction, v.maxLength(5));",
      },
      `${ns}v.pipe(v.record(v.string(), v.number()), v.minEntries(2), v.maxEntries(5));`,
      `${ns}v.pipe(v.string(), v.minBytes(2), v.maxBytes(10));`,
      `${ns}v.pipe(v.string(), v.minGraphemes(1), v.maxGraphemes(5));`,
      `${ns}v.pipe(v.string(), v.minCodePoints(1), v.maxCodePoints(5));`,
      `${ns}v.pipe(v.string(), v.trimmed(), v.trim(), v.nonTrimmed());`,
      `${ns}v.pipe(v.string(), v.empty(), v.length(0));`,
      `${ns}v.pipe(v.string(), v.empty(), v.maxLength(0));`,
      `${ns}v.pipe(v.string(), v.nonEmpty(), v.minLength(1));`,
      `${ns}v.pipe(v.string(), v.empty(), v.transform(() => 'a'), v.nonEmpty());`,
      `${ns}v.pipe(v.set(v.string()), v.empty(), v.nonEmpty());`,
    ],
    invalid: [
      ...['trimmed', 'nonTrimmed'].map((name) => ({
        code: `${ns}v.pipe(v.string(), v.minLength(4), v.${name}(), v.maxLength(2));`,
        errors: [{ messageId: 'conflictingPipeActions' }],
      })),
      {
        code: `${ns}v.pipe(v.number(), v.minValue(2), v.ltValue(2));`,
        errors: [
          {
            messageId: 'conflictingPipeActions',
            data: {
              firstAction: 'minValue',
              firstValue: '2',
              secondAction: 'ltValue',
              secondValue: '2',
            },
          },
        ],
      },
      {
        code: `${ns}v.pipe(v.number(), v.minValue(2), v.gtValue(2), v.maxValue(2));`,
        errors: [
          {
            messageId: 'conflictingPipeActions',
            data: {
              firstAction: 'gtValue',
              firstValue: '2',
              secondAction: 'maxValue',
              secondValue: '2',
            },
          },
        ],
      },
      {
        code: `${ns}v.pipe(v.number(), v.gtValue(2), v.minValue(2), v.maxValue(2));`,
        errors: [{ messageId: 'conflictingPipeActions' }],
      },
      {
        code: `${ns}v.pipeAsync(v.number(), v.maxValue(2), v.ltValue(2), v.value(2));`,
        errors: [{ messageId: 'conflictingPipeActions' }],
      },
      {
        code: `${ns}v.pipe(v.number(), v.value(-2), v.value(-1));`,
        errors: [{ messageId: 'conflictingPipeActions' }],
      },
      {
        code: "import { number, pipe, gtValue as gt, integer, ltValue as lt } from 'jsr:@valibot/valibot@1'; pipe(number(), gt(2), integer(), lt(2));",
        errors: [{ messageId: 'conflictingPipeActions' }],
      },
      {
        code: "import * as v from 'valibot'; v.pipe(v.string(), v.length(2), v.length(3));",
        errors: [
          {
            messageId: 'conflictingPipeActions',
            data: {
              firstAction: 'length',
              firstValue: '3',
              secondAction: 'length',
              secondValue: '2',
            },
          },
        ],
      },
      {
        code: "import * as v from 'valibot'; v.pipe(v.string(), v.minLength(5), v.length(3));",
        errors: [{ messageId: 'conflictingPipeActions' }],
      },
      {
        code: "import * as v from 'valibot'; v.pipeAsync(v.map(v.string(), v.number()), v.maxSize(3), v.size(8));",
        errors: [
          {
            messageId: 'conflictingPipeActions',
            data: {
              firstAction: 'size',
              firstValue: '8',
              secondAction: 'maxSize',
              secondValue: '3',
            },
          },
        ],
      },
      {
        code: "import * as v from 'valibot'; v.pipe(v.set(v.number()), v.minSize(8), v.maxSize(3), v.maxSize(2));",
        errors: [{ messageId: 'conflictingPipeActions' }],
      },
      {
        code: "import * as v from 'valibot'; v.pipe(v.number(), v.maxValue(-5), v.minValue(-2));",
        errors: [
          {
            messageId: 'conflictingPipeActions',
            data: {
              firstAction: 'minValue',
              firstValue: '-2',
              secondAction: 'maxValue',
              secondValue: '-5',
            },
          },
        ],
      },
      {
        code: "import * as v from 'valibot'; v.pipe(v.string(), v.minLength(8), v.email(), v.maxLength(3));",
        errors: [{ messageId: 'conflictingPipeActions' }],
      },
      {
        code: "import * as v from 'valibot'; v.pipeAsync(v.string(), v.minLength(8), v.regex(/x/), v.maxLength(3), v.maxLength(2));",
        errors: [{ messageId: 'conflictingPipeActions' }],
      },
      {
        code: "import * as v from 'valibot';\nconst Schema = v.pipeAsync(v.string(), v.minLength(10), v.maxLength(5));",
        errors: [{ messageId: 'conflictingPipeActions' }],
      },
      {
        code: "import { pipe, string, minLength, maxLength } from 'valibot';\nconst Schema = pipe(string(), minLength(10), maxLength(5));",
        errors: [
          {
            messageId: 'conflictingPipeActions',
            data: {
              firstAction: 'minLength',
              firstValue: '10',
              secondAction: 'maxLength',
              secondValue: '5',
            },
          },
        ],
      },
      {
        code: "import * as v from 'valibot';\nconst Schema = v.pipe(v.string(), v.minLength(8), v.maxLength(3));",
        errors: [
          {
            messageId: 'conflictingPipeActions',
            data: {
              firstAction: 'minLength',
              firstValue: '8',
              secondAction: 'maxLength',
              secondValue: '3',
            },
          },
        ],
      },
      {
        code: "const v = require('valibot');\nconst Schema = v.pipe(v.string(), v.maxLength(3), v.minLength(8));",
        languageOptions: {
          ecmaVersion: 2022,
          sourceType: 'script',
        },
        errors: [
          {
            messageId: 'conflictingPipeActions',
            data: {
              firstAction: 'minLength',
              firstValue: '8',
              secondAction: 'maxLength',
              secondValue: '3',
            },
          },
        ],
      },
      {
        code: `${ns}v.pipe(v.record(v.string(), v.number()), v.minEntries(5), v.maxEntries(2));`,
        errors: [
          {
            messageId: 'conflictingPipeActions',
            data: {
              firstAction: 'minEntries',
              firstValue: '5',
              secondAction: 'maxEntries',
              secondValue: '2',
            },
          },
        ],
      },
      {
        code: `${ns}v.pipe(v.string(), v.minBytes(8), v.bytes(3));`,
        errors: [{ messageId: 'conflictingPipeActions' }],
      },
      {
        code: `${ns}v.pipe(v.string(), v.minGraphemes(5), v.maxGraphemes(2));`,
        errors: [{ messageId: 'conflictingPipeActions' }],
      },
      {
        code: `${ns}v.pipe(v.string(), v.minCodePoints(5), v.maxCodePoints(2));`,
        errors: [{ messageId: 'conflictingPipeActions' }],
      },
      {
        code: `${ns}v.pipe(v.string(), v.trimmed(), v.nonTrimmed());`,
        errors: [
          {
            messageId: 'conflictingPipeActionPair',
            data: { firstAction: 'trimmed()', secondAction: 'nonTrimmed()' },
          },
        ],
      },
      {
        code: `${ns}v.pipe(v.string(), v.nonTrimmed(), v.trimmed());`,
        errors: [
          {
            messageId: 'conflictingPipeActionPair',
            data: { firstAction: 'nonTrimmed()', secondAction: 'trimmed()' },
          },
        ],
      },
      {
        code: `${ns}v.pipe(v.string(), v.empty(), v.nonEmpty());`,
        errors: [
          {
            messageId: 'conflictingPipeActionPair',
            data: { firstAction: 'nonEmpty()', secondAction: 'empty()' },
          },
        ],
      },
      {
        code: `${ns}v.pipe(v.array(v.string()), v.empty(), v.minLength(1));`,
        errors: [
          {
            messageId: 'conflictingPipeActionPair',
            data: { firstAction: 'minLength(1)', secondAction: 'empty()' },
          },
        ],
      },
      {
        code: `${ns}v.pipe(v.string(), v.nonEmpty(), v.maxLength(0));`,
        errors: [
          {
            messageId: 'conflictingPipeActionPair',
            data: { firstAction: 'nonEmpty()', secondAction: 'maxLength(0)' },
          },
        ],
      },
      {
        code: `${ns}v.pipe(v.string(), v.nonEmpty(), v.length(0));`,
        errors: [
          {
            messageId: 'conflictingPipeActionPair',
            data: { firstAction: 'nonEmpty()', secondAction: 'length(0)' },
          },
        ],
      },
      {
        code: `${ns}v.pipe(v.string(), v.minLength(5), v.notLength(5), v.maxLength(3));`,
        errors: [{ messageId: 'conflictingPipeActions' }],
      },
    ],
  },
);
