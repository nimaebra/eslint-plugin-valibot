import { RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';

import { noUnawaitedParseAsync } from '../../src/rules';

const ruleTester = new RuleTester({
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
  },
});

const NS = "import * as v from 'valibot';\n";

ruleTester.run('no-unawaited-parse-async', noUnawaitedParseAsync as never, {
  valid: [
    `${NS}v.parserAsync(Schema); v.parser(Schema)(input);`,
    `${NS}const read = v.parserAsync(Schema); await read(input); read(input).catch(handle);`,
    `${NS}const read = v.parserAsync(Schema); function run(read) { read(input); }`,
    `${NS}let read = v.parserAsync(Schema); read = other; read(input);`,
    `${NS}v.safeParserAsync(Schema);`,
    `${NS}const read = v.safeParserAsync(Schema); read(input).then(save);`,
    `${NS}const read = v.safeParserAsync(Schema); const result = await read(input); result.success;`,
    `${NS}const read = v.safeParser(Schema); read(input);`,
    `${NS}const read = v.safeParserAsync(Schema); function f(read) { read(input); }`,
    `${NS}let read = v.safeParserAsync(Schema); read = other; read(input);`,
    {
      code: `${NS}async function handle(input) {\n  const result = await v.safeParseAsync(Schema, input);\n  return result.success;\n}`,
    },
    {
      code: `${NS}function handle(input) {\n  return v.parseAsync(Schema, input);\n}`,
    },
    {
      code: `${NS}v.parseAsync(Schema, input).then(save).catch(report);`,
    },
    {
      code: `${NS}const results = await Promise.all(items.map((item) => v.safeParseAsync(Schema, item)));`,
    },
    {
      code: `${NS}void v.parseAsync(Schema, input).catch(report);`,
    },
    {
      code: `${NS}const pending = v.safeParseAsync(Schema, input);\nconst result = await pending;\nuse(result.success);`,
    },
    {
      code: "import { parseAsync } from 'other-library';\nparseAsync(Schema, input);",
    },
  ],
  invalid: [
    {
      code: `${NS}v.parserAsync(Schema)(input).name;`,
      errors: [
        {
          messageId: 'propertyOnPromise',
          data: { name: 'parserAsync(…)', property: 'name' },
          suggestions: [
            {
              messageId: 'addAwait',
              output: `${NS}(await v.parserAsync(Schema)(input)).name;`,
            },
          ],
        },
      ],
    },
    {
      code: `${NS}const read = v.parserAsync(Schema); const alias = read; alias(input);`,
      errors: [
        {
          messageId: 'floatingPromise',
          data: { name: 'alias' },
          suggestions: [
            {
              messageId: 'addAwait',
              output: `${NS}const read = v.parserAsync(Schema); const alias = read; await alias(input);`,
            },
          ],
        },
      ],
    },
    {
      code: `${NS}const read = v.safeParserAsync(Schema); read?.(input);`,
      errors: [
        {
          messageId: 'floatingPromise',
          data: { name: 'read' },
          suggestions: [
            {
              messageId: 'addAwait',
              data: { name: 'read' },
              output: `${NS}const read = v.safeParserAsync(Schema); await read?.(input);`,
            },
          ],
        },
      ],
    },
    {
      code: `${NS}v.safeParserAsync(Schema)(input).success;`,
      errors: [
        {
          messageId: 'propertyOnPromise',
          data: { name: 'safeParserAsync(…)', property: 'success' },
          suggestions: [
            {
              messageId: 'addAwait',
              data: { name: 'safeParserAsync(…)' },
              output: `${NS}(await v.safeParserAsync(Schema)(input)).success;`,
            },
          ],
        },
      ],
    },
    {
      code: "import { safeParserAsync } from 'npm:valibot@1'; const read = safeParserAsync(Schema) as Reader; const alias = read; const pending = alias(input); pending.output;",
      languageOptions: { parser: tseslint.parser },
      errors: [
        {
          messageId: 'propertyOnPromise',
          data: { name: 'alias', property: 'output' },
          suggestions: [
            {
              messageId: 'addAwait',
              data: { name: 'alias' },
              output:
                "import { safeParserAsync } from 'npm:valibot@1'; const read = safeParserAsync(Schema) as Reader; const alias = read; const pending = await alias(input); pending.output;",
            },
          ],
        },
      ],
    },
    {
      code: `${NS}const read = v.safeParserAsync(Schema); async function f(value = read(input).output) {}`,
      errors: [{ messageId: 'propertyOnPromise', suggestions: [] }],
    },
    {
      code: `${NS}const read = v.safeParserAsync(Schema); class Example { result = read(input).output; static { read(input); } }`,
      errors: [
        { messageId: 'propertyOnPromise', suggestions: [] },
        { messageId: 'floatingPromise', suggestions: [] },
      ],
    },
    {
      code: `${NS}async function handle(input) {\n  v.parseAsync(Schema, input);\n}`,
      errors: [
        {
          messageId: 'floatingPromise',
          data: { name: 'parseAsync' },
          suggestions: [
            {
              messageId: 'addAwait',
              data: { name: 'parseAsync' },
              output: `${NS}async function handle(input) {\n  await v.parseAsync(Schema, input);\n}`,
            },
          ],
        },
      ],
    },
    {
      code: `${NS}function handle(input) {\n  v.parseAsync(Schema, input);\n}`,
      errors: [
        {
          messageId: 'floatingPromise',
          data: { name: 'parseAsync' },
          suggestions: [],
        },
      ],
    },
    {
      code: `${NS}if (v.safeParseAsync(Schema, input).success) save(input);`,
      errors: [
        {
          messageId: 'propertyOnPromise',
          data: { name: 'safeParseAsync', property: 'success' },
          suggestions: [
            {
              messageId: 'addAwait',
              data: { name: 'safeParseAsync' },
              output: `${NS}if ((await v.safeParseAsync(Schema, input)).success) save(input);`,
            },
          ],
        },
      ],
    },
    {
      code: `${NS}async function handle(input) {\n  const result = v.safeParseAsync(Schema, input);\n  if (!result.success) return result.issues;\n  return result.output;\n}`,
      errors: ['success', 'issues', 'output'].map((property) => ({
        messageId: 'propertyOnPromise',
        data: { name: 'safeParseAsync', property },
        suggestions: [
          {
            messageId: 'addAwait',
            data: { name: 'safeParseAsync' },
            output: `${NS}async function handle(input) {\n  const result = await v.safeParseAsync(Schema, input);\n  if (!result.success) return result.issues;\n  return result.output;\n}`,
          },
        ],
      })),
    },
    {
      code: `${NS}async function handle(input) {\n  const { success, output } = v.safeParseAsync(Schema, input);\n  return success ? output : null;\n}`,
      errors: [
        {
          messageId: 'propertyOnPromise',
          data: { name: 'safeParseAsync', property: 'success' },
          suggestions: [
            {
              messageId: 'addAwait',
              data: { name: 'safeParseAsync' },
              output: `${NS}async function handle(input) {\n  const { success, output } = await v.safeParseAsync(Schema, input);\n  return success ? output : null;\n}`,
            },
          ],
        },
      ],
    },
    {
      code: `${NS}async function handle(input) {\n  const user = v.parseAsync(UserSchema, input);\n  return user.name;\n}`,
      errors: [
        {
          messageId: 'propertyOnPromise',
          data: { name: 'parseAsync', property: 'name' },
          suggestions: [
            {
              messageId: 'addAwait',
              data: { name: 'parseAsync' },
              output: `${NS}async function handle(input) {\n  const user = await v.parseAsync(UserSchema, input);\n  return user.name;\n}`,
            },
          ],
        },
      ],
    },
  ],
});
