import { RuleTester } from 'eslint';

import { noEmptyPipe } from '../../src/rules';

const ruleTester = new RuleTester({
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
  },
});

ruleTester.run('no-empty-pipe', noEmptyPipe as never, {
  valid: [
    "import * as v from 'valibot'; v.pipe(...steps); v.pipeAsync(...steps);",
    {
      code: "import { pipe, string, minLength } from 'valibot';\nconst Schema = pipe(string(), minLength(5));",
    },
    {
      code: "import * as v from 'valibot';\nconst Schema = v.pipe(v.string(), v.minLength(5));",
    },
    {
      code: "import { pipe } from 'some-other-library';\nconst Schema = pipe();",
    },
  ],
  invalid: [
    ...[
      'v.pipe(/* keep */ v.string())',
      'v.pipe(flag ? left : right).type',
      'v.pipe((prepare(), schema))',
      'v.pipeAsync(schema)',
    ].map((expression) => ({
      code: `import * as v from 'valibot'; const Schema = ${expression};`,
      output: null,
      errors: [{ messageId: 'redundantPipe' }],
    })),
    {
      code: "const { pipe: wrap } = require('valibot'); const Schema = wrap(schemas.id);",
      output:
        "const { pipe: wrap } = require('valibot'); const Schema = schemas.id;",
      errors: [{ messageId: 'redundantPipe' }],
    },
    {
      code: "import * as v from 'valibot';\nconst Schema = v.pipeAsync();",
      errors: [{ messageId: 'emptyPipe' }],
    },
    {
      code: "import * as v from 'valibot';\nconst Schema = v.pipeAsync(v.string());",
      output: null,
      errors: [{ messageId: 'redundantPipe' }],
    },
    {
      code: "import { pipe } from 'valibot';\nconst Schema = pipe();",
      errors: [
        {
          messageId: 'emptyPipe',
        },
      ],
    },
    {
      code: "import * as v from 'valibot';\nconst Schema = v.pipe();",
      errors: [
        {
          messageId: 'emptyPipe',
        },
      ],
    },
    {
      code: "import { pipe, string } from 'valibot';\nconst Schema = pipe(string());",
      output:
        "import { pipe, string } from 'valibot';\nconst Schema = string();",
      errors: [
        {
          messageId: 'redundantPipe',
        },
      ],
    },
    {
      code: "import * as v from 'valibot';\nconst Schema = v.pipe(v.string());",
      output: "import * as v from 'valibot';\nconst Schema = v.string();",
      errors: [
        {
          messageId: 'redundantPipe',
        },
      ],
    },
  ],
});
