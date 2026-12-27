import { Linter, RuleTester } from 'eslint';
import { expect, it } from 'vitest';
import { noDiscardedSafeParse, noUnawaitedParseAsync } from '../../src/rules';

const tester = new RuleTester({
  languageOptions: { ecmaVersion: 2022, sourceType: 'module' },
});
const ns = "import * as v from 'valibot';\n";
tester.run('no-discarded-safe-parse', noDiscardedSafeParse as never, {
  valid: [
    `${ns}v.parser(Schema)(input); await v.parserAsync(Schema)(input);`,
    `${ns}v.parse(Schema, input); v.assert(Schema, input);`,
    `${ns}v.safeParser(Schema);`,
    `${ns}const read = v.safeParser(Schema); read(input).success;`,
    `${ns}const read = v.safeParserAsync(Schema); read(input).then(handle);`,
    `${ns}const read = v.safeParserAsync(Schema); read(input);`,
    `${ns}const read = v.safeParser(Schema); function f(read) { read(input); }`,
    `${ns}v.parseAsync(Schema, input);`,
    `${ns}const result = v.safeParse(Schema, input);`,
    `${ns}function test() { return v.safeParse(Schema, input); }`,
    `${ns}handle(v.safeParse(Schema, input));`,
    `${ns}if (v.safeParse(Schema, input).success) use(input);`,
    `${ns}v.safeParse?.(Schema, input).success;`,
    `${ns}void v.safeParse?.(Schema, input);`,
    `${ns}v.safeParseAsync(Schema, input);`,
    `${ns}v.safeParseAsync?.(Schema, input);`,
    `${ns}v.safeParseAsync(Schema, input).then(handle);`,
    `${ns}function test(v) { v.safeParse(Schema, input); }`,
    "import { safeParse } from 'other-library'; safeParse(Schema, input);",
  ],
  invalid: [
    {
      code: `${ns}v.safeParser(Schema)(input);`,
      errors: [
        { messageId: 'discardedResult', data: { name: 'safeParser(…)' } },
      ],
    },
    {
      code: "const { safeParserAsync: factory } = require('valibot'); const read = factory(Schema); const alias = read; async function handle(input) { await alias(input); }",
      languageOptions: { sourceType: 'commonjs' },
      errors: [{ messageId: 'discardedResult', data: { name: 'alias' } }],
    },
    {
      code: `${ns}v.safeParse(Schema, input);`,
      errors: [{ messageId: 'discardedResult', data: { name: 'safeParse' } }],
    },
    {
      code: `${ns}await v.safeParseAsync(Schema, input);`,
      errors: [
        { messageId: 'discardedResult', data: { name: 'safeParseAsync' } },
      ],
    },
    {
      code: `${ns}v.safeParse?.(Schema, input);`,
      errors: [{ messageId: 'discardedResult', data: { name: 'safeParse' } }],
    },
    {
      code: `${ns}await v?.safeParseAsync(Schema, input);`,
      errors: [
        { messageId: 'discardedResult', data: { name: 'safeParseAsync' } },
      ],
    },
    {
      code: "import { safeParse as check } from 'valibot'; check(Schema, input);",
      errors: [{ messageId: 'discardedResult' }],
    },
    {
      code: "const { safeParse: check } = require('valibot'); check(Schema, input);",
      errors: [{ messageId: 'discardedResult' }],
    },
  ],
});

it.each([
  'v.safeParseAsync(Schema, input);',
  'const read = v.safeParserAsync(Schema); read(input);',
])(
  'reports a floating async call only through the promise rule in %s',
  (code) => {
    const messages = new Linter().verify(`${ns}${code}`, [
      {
        plugins: {
          valibot: {
            rules: {
              'no-discarded-safe-parse': noDiscardedSafeParse as never,
              'no-unawaited-parse-async': noUnawaitedParseAsync as never,
            },
          },
        },
        rules: {
          'valibot/no-discarded-safe-parse': 'error',
          'valibot/no-unawaited-parse-async': 'error',
        },
      },
    ]);
    expect(messages.map(({ messageId }) => messageId)).toEqual([
      'floatingPromise',
    ]);
  },
);
