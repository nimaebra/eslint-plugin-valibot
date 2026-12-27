import { RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';

import { noUncalledValibotApi } from '../../src/rules';

const ns = "import * as v from 'valibot';\n";

new RuleTester().run('no-uncalled-valibot-api', noUncalledValibotApi as never, {
  valid: [
    'other.object({ name: other.string });',
    `${ns}v.object({ name: v.string(), count: v.number() });`,
    `${ns}v.array(v.number());`,
    `${ns}v.pipe(v.string(), v.trim(), v.email());`,
    `${ns}v.parse(v.string(), input);`,
    `${ns}wrap(v.string);`,
    `${ns}v.lazy(() => Schema);`,
    `${ns}v.custom(fn);`,
    `${ns}v.pipe(v.string(), v.transform(fn));`,
    `${ns}v.object({ name: myCustomSchema });`,
    `${ns}function f(v) { return v.object({ name: v.string }); }`,
    "import { object, string } from 'valibot'; function f(string) { return object({ name: string }); }",
    `${ns}v.object({ ...entries });`,
    `${ns}v.pipe(v.string(), ...actions);`,
  ],
  invalid: [
    {
      code: `${ns}v.object({ name: v.string });`,
      errors: [
        {
          messageId: 'uncalledApi',
          data: { name: 'string' },
          suggestions: [
            {
              messageId: 'callApi',
              data: { name: 'string' },
              output: `${ns}v.object({ name: v.string() });`,
            },
          ],
        },
      ],
    },
    {
      code: `${ns}v.objectWithRest({ a: v.string() }, v.unknown);`,
      errors: [
        {
          messageId: 'uncalledApi',
          data: { name: 'unknown' },
          suggestions: [
            {
              messageId: 'callApi',
              data: { name: 'unknown' },
              output: `${ns}v.objectWithRest({ a: v.string() }, v.unknown());`,
            },
          ],
        },
      ],
    },
    {
      code: `${ns}v.array(v.number);`,
      errors: [
        {
          messageId: 'uncalledApi',
          data: { name: 'number' },
          suggestions: [
            {
              messageId: 'callApi',
              data: { name: 'number' },
              output: `${ns}v.array(v.number());`,
            },
          ],
        },
      ],
    },
    {
      code: `${ns}v.optional(v.boolean);`,
      errors: [
        {
          messageId: 'uncalledApi',
          data: { name: 'boolean' },
          suggestions: [
            {
              messageId: 'callApi',
              data: { name: 'boolean' },
              output: `${ns}v.optional(v.boolean());`,
            },
          ],
        },
      ],
    },
    {
      code: `${ns}v.record(v.string, v.number);`,
      errors: [
        {
          messageId: 'uncalledApi',
          data: { name: 'string' },
          suggestions: [
            {
              messageId: 'callApi',
              data: { name: 'string' },
              output: `${ns}v.record(v.string(), v.number);`,
            },
          ],
        },
        {
          messageId: 'uncalledApi',
          data: { name: 'number' },
          suggestions: [
            {
              messageId: 'callApi',
              data: { name: 'number' },
              output: `${ns}v.record(v.string, v.number());`,
            },
          ],
        },
      ],
    },
    {
      code: `${ns}v.pipe(v.string, v.trim, v.minLength);`,
      errors: [
        {
          messageId: 'uncalledApi',
          data: { name: 'string' },
          suggestions: [
            {
              messageId: 'callApi',
              data: { name: 'string' },
              output: `${ns}v.pipe(v.string(), v.trim, v.minLength);`,
            },
          ],
        },
        {
          messageId: 'uncalledApi',
          data: { name: 'trim' },
          suggestions: [
            {
              messageId: 'callApi',
              data: { name: 'trim' },
              output: `${ns}v.pipe(v.string, v.trim(), v.minLength);`,
            },
          ],
        },
        {
          messageId: 'uncalledApi',
          data: { name: 'minLength' },
          suggestions: [],
        },
      ],
    },
    {
      code: `${ns}v.union([v.string, v.number()]);`,
      errors: [
        {
          messageId: 'uncalledApi',
          data: { name: 'string' },
          suggestions: [
            {
              messageId: 'callApi',
              data: { name: 'string' },
              output: `${ns}v.union([v.string(), v.number()]);`,
            },
          ],
        },
      ],
    },
    {
      code: `${ns}v.variant('type', [v.object]);`,
      errors: [
        {
          messageId: 'uncalledApi',
          data: { name: 'object' },
          suggestions: [],
        },
      ],
    },
    {
      code: `${ns}v.parse(v.string, input);`,
      errors: [
        {
          messageId: 'uncalledApi',
          data: { name: 'string' },
          suggestions: [
            {
              messageId: 'callApi',
              data: { name: 'string' },
              output: `${ns}v.parse(v.string(), input);`,
            },
          ],
        },
      ],
    },
    {
      code: `${ns}v.forward(v.email, ['email']);`,
      errors: [
        {
          messageId: 'uncalledApi',
          data: { name: 'email' },
          suggestions: [
            {
              messageId: 'callApi',
              data: { name: 'email' },
              output: `${ns}v.forward(v.email(), ['email']);`,
            },
          ],
        },
      ],
    },
    {
      code: "import { tupleWithRestAsync, string as str, null_ as nil } from 'jsr:@valibot/valibot@^1'; tupleWithRestAsync([str], nil);",
      errors: [
        {
          messageId: 'uncalledApi',
          data: { name: 'string' },
          suggestions: [
            {
              messageId: 'callApi',
              data: { name: 'string' },
              output:
                "import { tupleWithRestAsync, string as str, null_ as nil } from 'jsr:@valibot/valibot@^1'; tupleWithRestAsync([str()], nil);",
            },
          ],
        },
        {
          messageId: 'uncalledApi',
          data: { name: 'null' },
          suggestions: [
            {
              messageId: 'callApi',
              data: { name: 'null' },
              output:
                "import { tupleWithRestAsync, string as str, null_ as nil } from 'jsr:@valibot/valibot@^1'; tupleWithRestAsync([str], nil());",
            },
          ],
        },
      ],
    },
    {
      code: "const { safeParse, string } = require('valibot'); safeParse(string, input);",
      languageOptions: { sourceType: 'commonjs' },
      errors: [
        {
          messageId: 'uncalledApi',
          data: { name: 'string' },
          suggestions: [
            {
              messageId: 'callApi',
              data: { name: 'string' },
              output:
                "const { safeParse, string } = require('valibot'); safeParse(string(), input);",
            },
          ],
        },
      ],
    },
    {
      code: `${ns}v.array(v.string as never);`,
      languageOptions: { parser: tseslint.parser },
      errors: [
        {
          messageId: 'uncalledApi',
          data: { name: 'string' },
          suggestions: [
            {
              messageId: 'callApi',
              data: { name: 'string' },
              output: `${ns}v.array(v.string() as never);`,
            },
          ],
        },
      ],
    },
  ],
});
