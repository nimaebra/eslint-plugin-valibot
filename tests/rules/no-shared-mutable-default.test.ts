import { RuleTester } from 'eslint';
import { noSharedMutableDefault } from '../../src/rules';

const tester = new RuleTester({
  languageOptions: { ecmaVersion: 2022, sourceType: 'module' },
});
const ns = "import * as v from 'valibot';\n";
tester.run('no-shared-mutable-default', noSharedMutableDefault as never, {
  valid: [
    `${ns}v.optional(v.unknown(), () => []);`,
    `${ns}v.optional(v.unknown(), 'default');`,
    `${ns}v.optional(v.unknown(), defaults);`,
    `${ns}v.optional(v.array(v.string()), []);`,
    `${ns}v.optional(v.object({}), {});`,
    `${ns}v.optional(v.pipe(v.unknown(), v.transform(copy)), {});`,
    `${ns}v.optional(v.date(), {});`,
    `${ns}v.optional(v.unknown());`,
    `${ns}v.optional(Schema, []);`,
    `${ns}function test(Date) { return v.optional(v.date(), new Date()); }`,
    `${ns}function test(Map) { return v.fallback(v.string(), new Map()); }`,
    `${ns}function test(Set) { return v.fallback(v.string(), new Set()); }`,
    `${ns}v.fallback(v.array(v.string()), () => []);`,
    `${ns}v.fallback(v.string(), 'default');`,
    `${ns}v.fallback(v.string(), defaults);`,
    `${ns}v.optional(v.map(v.string(), v.number()), new Map());`,
    `${ns}v.optional(v.set(v.string()), new Set());`,
    `${ns}function test(v) { return v.optional(v.unknown(), []); }`,
    "import * as v from 'other-library'; v.optional(v.unknown(), []);",
  ],
  invalid: [
    ...[
      'optional',
      'nullable',
      'nullish',
      'undefinedable',
      'exactOptional',
      'optionalAsync',
    ].map((name) => ({
      code: `${ns}v.${name}(v.unknown(), []);`,
      errors: [
        {
          messageId: 'sharedDefault',
          data: { name },
          suggestions: [
            {
              messageId: 'useFactory',
              output: `${ns}v.${name}(v.unknown(), () => ([]));`,
            },
          ],
        },
      ],
    })),
    {
      code: `${ns}v.optional(v.any(), { items: [] });`,
      errors: [
        {
          messageId: 'sharedDefault',
          suggestions: [
            {
              messageId: 'useFactory',
              output: `${ns}v.optional(v.any(), () => ({ items: [] }));`,
            },
          ],
        },
      ],
    },
    {
      code: `${ns}v.optional(v.date(), new Date());`,
      errors: [
        {
          messageId: 'sharedDefault',
          suggestions: [
            {
              messageId: 'useFactory',
              output: `${ns}v.optional(v.date(), () => (new Date()));`,
            },
          ],
        },
      ],
    },
    {
      code: "import { optional, unknown } from 'valibot'; optional(unknown(), {});",
      errors: [
        {
          messageId: 'sharedDefault',
          suggestions: [
            {
              messageId: 'useFactory',
              output:
                "import { optional, unknown } from 'valibot'; optional(unknown(), () => ({}));",
            },
          ],
        },
      ],
    },
    ...[
      `${ns}v.optional(v.unknown(), [await load()]);`,
      `${ns}function* schema() { return v.optional(v.any(), { value: yield item }); }`,
      `${ns}v.optional(v.date(), new Date(await load()));`,
    ].map((code) => ({
      code,
      errors: [{ messageId: 'sharedDefault', suggestions: [] }],
    })),
    {
      code: `${ns}v.optional(v.unknown(), [async () => await load()]);`,
      errors: [
        {
          messageId: 'sharedDefault',
          suggestions: [
            {
              messageId: 'useFactory',
              output: `${ns}v.optional(v.unknown(), () => ([async () => await load()]));`,
            },
          ],
        },
      ],
    },
    {
      code: `${ns}v.optional(v.unknown(), new Map());`,
      errors: [
        {
          messageId: 'sharedDefault',
          data: { name: 'optional' },
          suggestions: [
            {
              messageId: 'useFactory',
              output: `${ns}v.optional(v.unknown(), () => (new Map()));`,
            },
          ],
        },
      ],
    },
    {
      code: `${ns}v.nullable(v.any(), new Set());`,
      errors: [
        {
          messageId: 'sharedDefault',
          data: { name: 'nullable' },
          suggestions: [
            {
              messageId: 'useFactory',
              output: `${ns}v.nullable(v.any(), () => (new Set()));`,
            },
          ],
        },
      ],
    },
    {
      code: `${ns}v.fallback(v.array(v.string()), []);`,
      errors: [
        {
          messageId: 'sharedDefault',
          data: { name: 'fallback' },
          suggestions: [
            {
              messageId: 'useFactory',
              output: `${ns}v.fallback(v.array(v.string()), () => ([]));`,
            },
          ],
        },
      ],
    },
    {
      code: `${ns}v.fallbackAsync(v.object({ a: v.string() }), { a: 'x' });`,
      errors: [
        {
          messageId: 'sharedDefault',
          data: { name: 'fallbackAsync' },
          suggestions: [
            {
              messageId: 'useFactory',
              output: `${ns}v.fallbackAsync(v.object({ a: v.string() }), () => ({ a: 'x' }));`,
            },
          ],
        },
      ],
    },
    {
      code: `${ns}v.fallback(Schema, new Map());`,
      errors: [
        {
          messageId: 'sharedDefault',
          data: { name: 'fallback' },
          suggestions: [
            {
              messageId: 'useFactory',
              output: `${ns}v.fallback(Schema, () => (new Map()));`,
            },
          ],
        },
      ],
    },
    {
      code: `${ns}v.fallback(Schema, new Set());`,
      errors: [
        {
          messageId: 'sharedDefault',
          data: { name: 'fallback' },
          suggestions: [
            {
              messageId: 'useFactory',
              output: `${ns}v.fallback(Schema, () => (new Set()));`,
            },
          ],
        },
      ],
    },
    {
      code: `${ns}v.fallback(Schema, new Date());`,
      errors: [
        {
          messageId: 'sharedDefault',
          data: { name: 'fallback' },
          suggestions: [
            {
              messageId: 'useFactory',
              output: `${ns}v.fallback(Schema, () => (new Date()));`,
            },
          ],
        },
      ],
    },
  ],
});
