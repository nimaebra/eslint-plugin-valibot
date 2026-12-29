import { RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';

import { noRawCheckWithoutAddIssue } from '../../src/rules';

const ns = "import * as v from 'valibot';\n";

new RuleTester().run(
  'no-raw-check-without-add-issue',
  noRawCheckWithoutAddIssue as never,
  {
    valid: [
      'other.rawCheck(({ dataset }) => dataset.value > 0);',
      `${ns}v.rawCheck(({ dataset, addIssue }) => { if (!dataset.value) addIssue({ message: 'Required' }); });`,
      `${ns}v.rawCheck(({ addIssue }) => addIssue({ message: 'Invalid' }));`,
      `${ns}v.rawCheck(({ addIssue: report }) => { report({ message: 'Invalid' }); });`,
      `${ns}v.rawCheck(({ 'addIssue': report }) => { report({ message: 'Invalid' }); });`,
      `${ns}v.rawCheck(({ dataset, ...rest }) => helper(dataset, rest));`,
      `${ns}v.rawCheck((ctx) => { if (!ctx.dataset.value) ctx.addIssue({ message: 'Required' }); });`,
      `${ns}v.rawCheck((ctx) => { ctx['addIssue']({ message: 'Required' }); });`,
      `${ns}v.rawCheck((ctx) => { ctx[key]({ message: 'Required' }); });`,
      `${ns}v.rawCheck((ctx) => helper(ctx));`,
      `${ns}v.rawCheck((ctx) => { const { addIssue } = ctx; addIssue({ message: 'Invalid' }); });`,
      `${ns}v.rawCheck((ctx) => { const { ...rest } = ctx; helper(rest); });`,
      `${ns}v.rawCheck((ctx) => { const alias = ctx; alias.addIssue({ message: 'Invalid' }); });`,
      `${ns}v.rawCheckAsync(async ({ addIssue }) => { addIssue({ message: 'Invalid' }); });`,
      `${ns}v.rawCheck(externalValidator);`,
      `${ns}v.rawCheck(...args);`,
      `${ns}function f(v) { return v.rawCheck(({ dataset }) => dataset.value > 0); }`,
      "import { rawCheck } from 'valibot'; function f(rawCheck) { return rawCheck(({ dataset }) => dataset.value > 0); }",
      `${ns}const fn = ({ addIssue }) => addIssue({ message: 'Invalid' }); v.rawCheck(fn);`,
    ],
    invalid: [
      {
        code: `${ns}v.rawCheck(({ dataset }) => dataset.value.length > 0);`,
        errors: [
          { messageId: 'ignoredReturnValue', data: { name: 'rawCheck' } },
        ],
      },
      {
        code: `${ns}v.rawCheck(({ dataset }) => { if (!dataset.value) return false; });`,
        errors: [{ messageId: 'missingAddIssue', data: { name: 'rawCheck' } }],
      },
      {
        code: `${ns}v.rawCheck(() => false);`,
        errors: [
          { messageId: 'ignoredReturnValue', data: { name: 'rawCheck' } },
        ],
      },
      {
        code: `${ns}v.rawCheck(() => { return true; });`,
        errors: [{ messageId: 'missingAddIssue', data: { name: 'rawCheck' } }],
      },
      {
        code: `${ns}v.rawCheck(({ dataset, addIssue }) => dataset.value > 0);`,
        errors: [
          { messageId: 'ignoredReturnValue', data: { name: 'rawCheck' } },
        ],
      },
      {
        code: `${ns}v.rawCheck(({ dataset, addIssue }) => { return dataset.value > 0; });`,
        errors: [{ messageId: 'missingAddIssue', data: { name: 'rawCheck' } }],
      },
      {
        code: `${ns}v.rawCheck((ctx) => ctx.dataset.value > 0);`,
        errors: [
          { messageId: 'ignoredReturnValue', data: { name: 'rawCheck' } },
        ],
      },
      {
        code: `${ns}v.rawCheck((ctx) => { const { dataset } = ctx; return Boolean(dataset.value); });`,
        errors: [{ messageId: 'missingAddIssue', data: { name: 'rawCheck' } }],
      },
      {
        code: `${ns}v.rawCheck((ctx) => { const alias = ctx; return alias.dataset.value > 0; });`,
        errors: [{ messageId: 'missingAddIssue', data: { name: 'rawCheck' } }],
      },
      {
        code: `${ns}const check = ({ dataset }) => dataset.value > 0; v.rawCheck(check);`,
        errors: [
          { messageId: 'ignoredReturnValue', data: { name: 'rawCheck' } },
        ],
      },
      {
        code: `${ns}function check({ dataset }) { return dataset.value > 0; } v.rawCheck(check);`,
        errors: [{ messageId: 'missingAddIssue', data: { name: 'rawCheck' } }],
      },
      {
        code: "import { rawCheckAsync as rc } from 'jsr:@valibot/valibot@^1'; rc(async ({ dataset }) => !dataset.issues);",
        errors: [
          { messageId: 'ignoredReturnValue', data: { name: 'rawCheckAsync' } },
        ],
      },
      {
        code: "const { rawCheck: rc } = require('valibot'); rc(({ dataset }) => { return dataset.typed; });",
        languageOptions: { sourceType: 'commonjs' },
        errors: [{ messageId: 'missingAddIssue', data: { name: 'rawCheck' } }],
      },
      {
        code: `${ns}v.rawCheck((({ dataset }: { dataset: { value: string } }) => dataset.value.length > 0) as never);`,
        languageOptions: { parser: tseslint.parser },
        errors: [
          { messageId: 'ignoredReturnValue', data: { name: 'rawCheck' } },
        ],
      },
    ],
  },
);
