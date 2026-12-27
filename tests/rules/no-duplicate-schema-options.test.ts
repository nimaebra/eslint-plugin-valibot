import { RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';

import { noDuplicateSchemaOptions } from '../../src/rules';

const ns = "import * as v from 'valibot';\n";
const duplicateOption = { messageId: 'duplicateOption' } as const;

new RuleTester().run(
  'no-duplicate-schema-options',
  noDuplicateSchemaOptions as never,
  {
    valid: [
      'other.picklist(["draft", "draft"]);',
      `${ns}v.union([v.string(), v.number(), v.literal('string')]);`,
      `${ns}v.union([v.string('first'), v.string('second'), v.string()]);`,
      `${ns}v.union([v.literal('draft', 'first'), v.literal('draft', 'second')]);`,
      `${ns}v.union([v.literal(input), v.literal(input), schema, schema]);`,
      `${ns}v.union([v.literal(/a/), v.literal(/a/)]);`,
      `${ns}v.union([v.literal(true), v.literal('true')]);`,
      `${ns}v.picklist(['1', 1, 1n]);`,
      `${ns}v.picklist([true, true]);`,
      `${ns}v.picklist([input, input, +1n, +1n]);`,
      `${ns}v.picklist([fn(), fn(), value + 1, value + 1]);`,
      `${ns}v.picklist([\`\${input}\`, \`\${input}\`]);`,
      `${ns}v.picklist(['draft', ...values, 'draft']);`,
      `${ns}v.picklist(['draft', , 'draft']);`,
      `${ns}const values = ['draft', 'draft']; v.picklist(values);`,
      `${ns}v.variant('kind', [v.object({ kind: v.literal('draft') }), v.object({ kind: v.literal('draft') })]);`,
      `${ns}function f(v) { return v.union([v.string(), v.string()]); }`,
      "import { union, string } from 'valibot'; function f(string) { return union([string(), string()]); }",
    ],
    invalid: [
      {
        code: `${ns}v.union([v.string(), v.number(), v.string(), v.string()]);`,
        errors: [duplicateOption, duplicateOption],
        output: null,
      },
      {
        code: `${ns}v.union([v.literal('draft'), other, v.literal("draft")]);`,
        errors: [duplicateOption],
      },
      {
        code: `${ns}v.union([v.literal(true), v.literal(true), v.literal(0), v.literal(-0)]);`,
        errors: [duplicateOption, duplicateOption],
      },
      {
        code: "import { unionAsync as choose, null as nil, null_ as nullSchema } from '@valibot/valibot'; choose([nil(), nullSchema()]);",
        errors: [{ ...duplicateOption, data: { name: 'unionAsync' } }],
      },
      {
        code: "const { picklist: choose } = require('valibot'); choose(['draft', `draft`, +1, 1, -1n, -0x1n]);",
        languageOptions: { sourceType: 'commonjs' },
        errors: [duplicateOption, duplicateOption, duplicateOption],
        output: null,
      },
      {
        code: "import { picklist as choose } from 'jsr:@valibot/valibot@^1'; choose(['draft', 'draft'] as const);",
        languageOptions: { parser: tseslint.parser },
        errors: [{ ...duplicateOption, data: { name: 'picklist' } }],
      },
    ],
  },
);
