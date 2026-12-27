import { RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';

import { noInvalidVariantOption } from '../../src/rules';

const ns = "import * as v from 'valibot';\n";

new RuleTester().run(
  'no-invalid-variant-option',
  noInvalidVariantOption as never,
  {
    valid: [
      "other.variant('type', [other.string()]);",
      `${ns}v.variant('type', [v.object({ type: v.literal('a'), x: v.string() }), v.object({ type: v.literal('b'), y: v.number() })]);`,
      `${ns}v.variant('type', [v.pipe(v.object({ type: v.literal('a') }), v.description('a'))]);`,
      `${ns}v.variant('type', [v.object({ type: v.literal('a') }), v.variant('sub', [v.object({ type: v.literal('b'), sub: v.literal('1') }), v.object({ type: v.literal('b'), sub: v.literal('2') })])]);`,
      `${ns}const base = { type: v.literal('a') }; v.variant('type', [v.object({ ...base, x: v.string() })]);`,
      `${ns}v.variant('type', [v.object({ [dynamicKey]: v.literal('a') })]);`,
      `${ns}v.variant(key, [v.string()]);`,
      `${ns}v.variant('type', options);`,
      `${ns}v.variant('type', [v.pick(base, ['type'])]);`,
      `${ns}v.variant('type', [v.omit(base, ['other'])]);`,
      `${ns}v.variant('type', [v.partial(base)]);`,
      `${ns}v.variant('type', [v.required(base)]);`,
      `${ns}v.variant('type', [v.lazy(() => Schema)]);`,
      `${ns}v.variant('type', [v.intersect([base, extra])]);`,
      `${ns}v.variant('type', [unknownSchema()]);`,
      `${ns}const A = v.object({ type: v.literal('a') }); v.variant('type', [A]);`,
      `${ns}v.variant('type', [v.object({ 'type': v.literal('a') })]);`,
      `${ns}function f(v) { return v.variant('type', [v.string()]); }`,
      "import { variant, object } from 'valibot'; function f(object) { return variant('type', [object({ kind: 'a' })]); }",
    ],
    invalid: [
      {
        code: `${ns}v.variant('type', [v.object({ type: v.literal('a') }), v.object({ kind: v.literal('b') })]);`,
        errors: [
          {
            messageId: 'missingDiscriminatorKey',
            data: { variant: 'variant', key: 'type' },
          },
        ],
      },
      {
        code: `${ns}v.variant('type', [v.pipe(v.object({ kind: v.literal('a') }), v.description('x'))]);`,
        errors: [
          {
            messageId: 'missingDiscriminatorKey',
            data: { variant: 'variant', key: 'type' },
          },
        ],
      },
      {
        code: `${ns}const Missing = v.object({ kind: v.literal('a') }); v.variant('type', [Missing]);`,
        errors: [
          {
            messageId: 'missingDiscriminatorKey',
            data: { variant: 'variant', key: 'type' },
          },
        ],
      },
      {
        code: `${ns}v.variant('type', [v.object({ type: v.literal('a') }), v.variant('sub', [v.object({ sub: v.literal('1') })])]);`,
        errors: [
          {
            messageId: 'missingDiscriminatorKey',
            data: { variant: 'variant', key: 'type' },
          },
        ],
      },
      {
        code: `${ns}v.variant('type', [v.object({ type: v.literal('a') }), v.variant('sub', [v.object({ type: v.literal('b') })])]);`,
        errors: [
          {
            messageId: 'missingDiscriminatorKey',
            data: { variant: 'variant', key: 'sub' },
          },
        ],
      },
      {
        code: `${ns}v.variant('type', [v.string()]);`,
        errors: [
          {
            messageId: 'invalidVariantOption',
            data: { variant: 'variant', schema: 'string' },
          },
        ],
      },
      {
        code: `${ns}v.variant('type', [v.union([v.object({ type: v.literal('a') })])]);`,
        errors: [
          {
            messageId: 'invalidVariantOption',
            data: { variant: 'variant', schema: 'union' },
          },
        ],
      },
      {
        code: "import { variantAsync as choice, strictObject } from '@valibot/valibot'; choice(`type`, [strictObject({ kind: 'a' })]);",
        errors: [
          {
            messageId: 'missingDiscriminatorKey',
            data: { variant: 'variantAsync', key: 'type' },
          },
        ],
      },
      {
        code: "const { variant: choice, looseObject } = require('valibot'); choice('type', [looseObject({ other: 1 })]);",
        languageOptions: { sourceType: 'commonjs' },
        errors: [
          {
            messageId: 'missingDiscriminatorKey',
            data: { variant: 'variant', key: 'type' },
          },
        ],
      },
      {
        code: `${ns}v.variant('type' as const, [v.objectWithRest({ kind: v.literal('a') }, v.unknown()) as never]);`,
        languageOptions: { parser: tseslint.parser },
        errors: [
          {
            messageId: 'missingDiscriminatorKey',
            data: { variant: 'variant', key: 'type' },
          },
        ],
      },
    ],
  },
);
