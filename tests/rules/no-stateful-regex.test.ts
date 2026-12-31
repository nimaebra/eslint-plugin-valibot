import { RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';

import { noStatefulRegex } from '../../src/rules';

new RuleTester().run('no-stateful-regex', noStatefulRegex as never, {
  valid: [
    'other.regex(/a/g);',
    "import * as v from 'valibot'; v.regex(/a/i);",
    "import * as v from 'valibot'; v.regex(new RegExp('a', 'i'));",
    "import * as v from 'valibot'; v.regex(new RegExp('a'));",
    "import * as v from 'valibot'; v.regex(new RegExp(/a/g, 'i'));",
    "import * as v from 'valibot'; v.regex(new RegExp('a', flags));",
    "import * as v from 'valibot'; v.regex(new RegExp(...args, 'g'));",
    "import * as v from 'valibot'; let pattern = /a/y; v.regex(pattern);",
    "import * as v from 'valibot'; import { pattern } from './patterns'; v.regex(pattern);",
    "import * as v from 'valibot'; class RegExp {} v.regex(new RegExp('a', 'g'));",
    "import * as v from 'valibot'; const pattern = /a/g; const S = v.regex(/a/); 'a'.replace(pattern, '');",
    "import * as v from 'valibot'; v.regex();",
    "import * as v from 'valibot'; v.custom(/a/g);",
    "import * as v from 'valibot'; function f(v) { return v.regex(/a/y); }",
    "import { regex } from 'valibot'; function f(regex) { return regex(/a/g); }",
  ],
  invalid: [
    ...[
      "v.regex(new RegExp('a', 'g'));",
      "v.regex(RegExp('a', 'iy'));",
      'v.regex(new RegExp(/a/g));',
      "const flags = 'g'; v.regex(new RegExp('a', flags));",
      'const pattern = /a/y; v.regex(pattern);',
      "const source = new RegExp('a', 'g'); const pattern = source; v.regex(pattern);",
    ].map((code) => ({
      code: `import * as v from 'valibot'; ${code}`,
      errors: [{ messageId: 'statefulRegex' }],
    })),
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
