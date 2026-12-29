import { RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';

import { preferStrictTupleOverArrayLength } from '../../src/rules';

const ns = "import * as v from 'valibot';\n";
const preferTuple = (constructor: string, length: string) => ({
  messageId: 'preferStrictTuple' as const,
  data: { constructor, length },
});

new RuleTester().run(
  'prefer-strict-tuple-over-array-length',
  preferStrictTupleOverArrayLength as never,
  {
    valid: [
      'other.pipe(other.array(other.string()), other.length(2));',
      `${ns}v.pipe(v.array(v.string()), v.minLength(2));`,
      `${ns}v.pipe(v.array(v.string()), v.minLength(2), v.maxLength(2));`,
      `${ns}v.pipe(v.array(v.string()), v.length(2), v.mapItems(convert));`,
      `${ns}v.pipe(v.array(v.string()), v.length(0));`,
      `${ns}v.pipe(v.array(v.string()), v.length(9));`,
      `${ns}v.pipe(v.array(v.string()), v.length(2.5));`,
      `${ns}v.pipe(v.array(v.string()), v.length(input));`,
      `${ns}v.pipe(v.array(v.string()), v.length(1e999));`,
      `${ns}v.pipe(v.array(v.optional(v.string())), v.length(2));`,
      `${ns}v.pipe(v.array(v.string('Invalid')), v.length(2));`,
      `${ns}v.pipe(v.array(v.undefined()), v.length(2));`,
      `${ns}v.pipe(v.array(v.void()), v.length(2));`,
      `${ns}v.pipe(v.array(v.any()), v.length(2));`,
      `${ns}v.pipe(v.array(ItemSchema), v.length(2));`,
      `${ns}v.pipe(v.arrayAsync(v.string()), v.length(2));`,
      `${ns}v.pipe(v.array(...args), v.length(2));`,
      `${ns}v.pipe(v.array(v.string()), v.length(...args));`,
      `${ns}function f(v) { return v.pipe(v.array(v.string()), v.length(2)); }`,
      "import { pipe, array, string, length } from 'valibot'; function f(string) { return pipe(array(string()), length(2)); }",
    ],
    invalid: [
      {
        code: `${ns}v.pipe(v.array(v.string()), v.length(2));`,
        errors: [preferTuple('strictTuple', '2')],
        output: null,
      },
      {
        code: "import { pipeAsync, arrayAsync as list, null as nil, length as exact } from 'npm:valibot@1'; pipeAsync(list(nil()), exact(1));",
        errors: [preferTuple('strictTupleAsync', '1')],
      },
      {
        code: "const v = require('valibot'); v.pipeAsync(v.array(v.number()), v.length(8));",
        languageOptions: { sourceType: 'commonjs' },
        errors: [preferTuple('strictTupleAsync', '8')],
      },
      {
        code: `${ns}v.pipe(v.array(v.boolean(), 'Expected an array'), v.length(3 as const, 'Expected three'));`,
        languageOptions: { parser: tseslint.parser },
        errors: [preferTuple('strictTuple', '3')],
      },
    ],
  },
);
