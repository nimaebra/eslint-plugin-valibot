import { RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';

import { noStatefulRegex } from '../../src/rules';

new RuleTester().run('no-stateful-regex', noStatefulRegex as never, {
  valid: [
    'other.regex(/a/g);',
    "import * as v from 'valibot'; v.regex(/a/i);",
    "import * as v from 'valibot'; v.regex(new RegExp('a', 'g'));",
    "import * as v from 'valibot'; const pattern = /a/y; v.regex(pattern);",
    "import * as v from 'valibot'; v.custom(/a/g);",
    "import * as v from 'valibot'; function f(v) { return v.regex(/a/y); }",
    "import { regex } from 'valibot'; function f(regex) { return regex(/a/g); }",
  ],
  invalid: [
    {
      code: "import * as v from 'valibot'; v.pipe(v.string(), v.regex(/a/g));",
      errors: [{ messageId: 'statefulRegex' }],
      output: null,
    },
    {
      code: "import { regex as pattern } from '@valibot/valibot'; pattern(/a/iy, 'Invalid');",
      errors: [{ messageId: 'statefulRegex' }],
    },
    {
      code: "const v = require('valibot'); v.regex(/a/gy);",
      languageOptions: { sourceType: 'commonjs' },
      errors: [{ messageId: 'statefulRegex' }],
    },
    {
      code: "import * as v from 'jsr:@valibot/valibot@1.5'; v.regex(/a/y as RegExp);",
      languageOptions: { parser: tseslint.parser },
      errors: [{ messageId: 'statefulRegex' }],
    },
  ],
});
