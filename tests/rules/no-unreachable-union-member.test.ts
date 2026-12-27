import { RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';

import { noUnreachableUnionMember } from '../../src/rules';

const ns = "import * as v from 'valibot';\n";

new RuleTester().run(
  'no-unreachable-union-member',
  noUnreachableUnionMember as never,
  {
    valid: [
      'other.union([other.any(), other.string()]);',
      `${ns}v.union([v.literal('a'), v.string()]);`,
      `${ns}v.union([v.pipe(v.string(), v.email()), v.string()]);`,
      `${ns}v.union([v.number(), v.nan()]);`,
      `${ns}v.union([v.pipe(v.any(), v.check(fn)), v.string()]);`,
      `${ns}v.union([v.pipe(v.unknown(), v.check(fn)), v.number()]);`,
      `${ns}v.union([v.string(), v.number(), v.boolean(), v.bigint()]);`,
      // Exact duplicate bare scalar calls are left to no-duplicate-schema-options.
      `${ns}v.union([v.string(), v.string()]);`,
      `${ns}v.union([v.string(), ...rest, v.literal('a')]);`,
      `${ns}v.union([v.string(), , v.literal('a')]);`,
      `${ns}v.union([v.number(), v.literal(NaN)]);`,
      `${ns}v.union([v.string(), v.picklist(['a', 1])]);`,
      `${ns}function f(v) { return v.union([v.any(), v.string()]); }`,
      "import { union, any, string } from 'valibot'; function f(any) { return union([any(), string()]); }",
    ],
    invalid: [
      {
        code: `${ns}v.union([v.any(), v.string()]);`,
        errors: [{ messageId: 'unreachableMember', data: { broad: 'any' } }],
      },
      {
        code: `${ns}v.union([v.any(), v.any()]);`,
        errors: [{ messageId: 'unreachableMember', data: { broad: 'any' } }],
      },
      {
        code: `${ns}v.union([v.unknown(), v.object({ a: v.string() }), v.number()]);`,
        errors: [
          { messageId: 'unreachableMember', data: { broad: 'unknown' } },
          { messageId: 'unreachableMember', data: { broad: 'unknown' } },
        ],
      },
      {
        code: `${ns}v.union([v.string(), v.literal('a')]);`,
        errors: [{ messageId: 'unreachableMember', data: { broad: 'string' } }],
      },
      {
        code: `${ns}v.union([v.string(), v.literal(\`a\`)]);`,
        errors: [{ messageId: 'unreachableMember', data: { broad: 'string' } }],
      },
      {
        code: `${ns}v.union([v.string(), v.pipe(v.string(), v.trim())]);`,
        errors: [{ messageId: 'unreachableMember', data: { broad: 'string' } }],
      },
      {
        code: `${ns}v.union([v.string(), v.picklist(['a', 'b'])]);`,
        errors: [{ messageId: 'unreachableMember', data: { broad: 'string' } }],
      },
      {
        code: `${ns}v.union([v.number(), v.literal(0), v.literal(-1)]);`,
        errors: [
          { messageId: 'unreachableMember', data: { broad: 'number' } },
          { messageId: 'unreachableMember', data: { broad: 'number' } },
        ],
      },
      {
        code: `${ns}v.union([v.boolean(), v.literal(true)]);`,
        errors: [
          { messageId: 'unreachableMember', data: { broad: 'boolean' } },
        ],
      },
      {
        code: `${ns}v.union([v.bigint(), v.literal(1n), v.literal(-2n)]);`,
        errors: [
          { messageId: 'unreachableMember', data: { broad: 'bigint' } },
          { messageId: 'unreachableMember', data: { broad: 'bigint' } },
        ],
      },
      {
        code: "import { unionAsync as choose, string, pipeAsync, trim } from '@valibot/valibot'; choose([string(), pipeAsync(string(), trim())]);",
        errors: [{ messageId: 'unreachableMember', data: { broad: 'string' } }],
      },
      {
        code: "const { union, unknown, number } = require('valibot'); union([unknown(), number()]);",
        languageOptions: { sourceType: 'commonjs' },
        errors: [
          { messageId: 'unreachableMember', data: { broad: 'unknown' } },
        ],
      },
      {
        code: `${ns}v.union([v.string() as never, v.literal('a' as const)]);`,
        languageOptions: { parser: tseslint.parser },
        errors: [{ messageId: 'unreachableMember', data: { broad: 'string' } }],
      },
    ],
  },
);
