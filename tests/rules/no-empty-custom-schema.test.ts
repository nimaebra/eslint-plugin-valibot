import { RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';

import { noEmptyCustomSchema } from '../../src/rules';

new RuleTester().run('no-empty-custom-schema', noEmptyCustomSchema as never, {
  valid: [
    'other.custom();',
    "import * as v from 'valibot'; v.custom((input) => typeof input === 'string');",
    "import * as v from 'valibot'; v.customAsync(async () => true);",
    "import * as v from 'valibot'; v.custom(...args);",
    "import * as v from 'valibot'; v.string();",
    "import * as v from 'valibot'; function f(v) { return v.custom(); }",
    "import { custom } from 'valibot'; function f(custom) { return custom(); }",
  ],
  invalid: [
    {
      code: "import * as v from 'valibot'; v.custom();",
      errors: [{ messageId: 'missingPredicate', data: { name: 'custom' } }],
      output: null,
    },
    {
      code: "import { customAsync as check } from 'npm:valibot@1'; check();",
      errors: [
        { messageId: 'missingPredicate', data: { name: 'customAsync' } },
      ],
    },
    {
      code: "const { custom: check } = require('valibot'); check();",
      languageOptions: { sourceType: 'commonjs' },
      errors: [{ messageId: 'missingPredicate' }],
    },
    {
      code: "import * as v from 'valibot'; v.custom<string>();",
      languageOptions: { parser: tseslint.parser },
      errors: [{ messageId: 'missingPredicate' }],
    },
  ],
});
