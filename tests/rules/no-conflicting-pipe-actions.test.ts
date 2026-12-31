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
      ...[
        'v.bigint(), v.minValue(2n), v.maxValue(2n)',
        'v.bigint(), v.minValue(5n), v.maxValue(2)',
        "v.date(), v.minValue(new Date('2024-01-01')), v.maxValue(new Date('2025-01-01'))",
        // The order of a date without an offset depends on the time zone.
        "v.date(), v.minValue(new Date('2025-01-01T00:00')), v.maxValue(new Date('2024-12-31T23:00Z'))",
        "v.date(), v.minValue(new Date('nope')), v.maxValue(new Date('2020-01-01'))",
        "v.date(), v.minValue(new Date('2025-99-01')), v.maxValue(new Date('2020-01-01'))",
        "v.date(), v.minValue(new Date(2025, 0)), v.maxValue(new Date('2020-01-01'))",
        'v.date(), v.minValue(new Date(input)), v.maxValue(new Date(0))',
        "v.string(), v.minWords('en', 5), v.maxWords('ja', 2)",
        "v.string(), v.minWords(locale, 5), v.maxWords('en', 2)",
        "v.string(), v.minWords('en', 2), v.maxWords('en', 5)",
        'v.string(), v.length(2), v.notLength(3)',
        'v.string(), v.minLength(2), v.notLength(2)',
        'v.string(), v.value("a"), v.notValue("a")',
        'v.string(), v.length(2), v.trim(), v.notLength(2)',
        'v.number(), v.value(2), v.notValue(2n)',
      ].map((args) => `${ns}v.pipe(${args});`),
      // A date in a variable can be mutated before the schema runs.
      `${ns}const min = new Date('2025-01-01'); min.setFullYear(2000); v.pipe(v.date(), v.minValue(min), v.maxValue(new Date('2020-01-01')));`,
      `${ns}class Date {} v.pipe(v.date(), v.minValue(new Date('2025-01-01')), v.maxValue(new Date('2020-01-01')));`,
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
        code: "import * as v from 'valibot';\nlet min = 10;\nconst Schema = v.pipe(v.string(), v.minLength(min), v.maxLength(5));",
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
      ...(
        [
          [
            'v.bigint(), v.minValue(5n), v.maxValue(2n)',
            'minValue',
            '5n',
            'maxValue',
            '2n',
          ],
          [
            'v.bigint(), v.gtValue(-2n), v.ltValue(-2n)',
            'gtValue',
            '-2n',
            'ltValue',
            '-2n',
          ],
          [
            'v.bigint(), v.value(5n), v.notValue(5n)',
            'value',
            '5n',
            'notValue',
            '5n',
          ],
          [
            "v.date(), v.minValue(new Date('2025-01-01')), v.maxValue(new Date('2020-01-01T00:00:00Z'))",
            'minValue',
            "new Date('2025-01-01')",
            'maxValue',
            "new Date('2020-01-01T00:00:00Z')",
          ],
          [
            "v.string(), v.minWords('en', 5), v.maxWords('en', 2)",
            'minWords',
            "'en', 5",
            'maxWords',
            "'en', 2",
          ],
          [
            "v.string(), v.words('en', 2), v.notWords('en', 2)",
            'words',
            "'en', 2",
            'notWords',
            "'en', 2",
          ],
          [
            'v.string(), v.length(2), v.notLength(2)',
            'length',
            '2',
            'notLength',
            '2',
          ],
          [
            'v.string(), v.notLength(2), v.minLength(2), v.length(2)',
            'length',
            '2',
            'notLength',
            '2',
          ],
          ['v.file(), v.size(2), v.notSize(2)', 'size', '2', 'notSize', '2'],
          [
            'v.number(), v.value(2), v.notValue(2)',
            'value',
            '2',
            'notValue',
            '2',
          ],
          [
            'v.number(), v.minValue(5), v.notValue(7), v.maxValue(2)',
            'minValue',
            '5',
            'maxValue',
            '2',
          ],
        ] as const
      ).map(([args, firstAction, firstValue, secondAction, secondValue]) => ({
        code: `${ns}v.pipe(${args});`,
        errors: [
          {
            messageId: 'conflictingPipeActions',
            data: { firstAction, firstValue, secondAction, secondValue },
          },
        ],
      })),
      {
        code: `${ns}v.pipe(v.string(), v.empty(), v.notLength(0));`,
        errors: [{ messageId: 'conflictingPipeActionPair' }],
      },
      {
        code: `${ns}const MIN = 10; const LIMIT = MIN; v.pipe(v.string(), v.minLength(LIMIT), v.maxLength(5));`,
        errors: [{ messageId: 'conflictingPipeActions' }],
      },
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
