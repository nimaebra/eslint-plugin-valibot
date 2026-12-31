import { RuleTester } from 'eslint';
import tseslint from 'typescript-eslint';

import { noPipedEntriesSpread } from '../../src/rules';

const ns = "import * as v from 'valibot';\n";
const base = `${ns}const Base = v.object({ a: v.string() });\n`;
const piped = `${base}const Piped = v.pipe(Base, v.check(isValid));\n`;
const error = (action = 'check', pipe = 'pipe') => ({
  messageId: 'droppedAction',
  data: { action, pipe },
});

new RuleTester().run('no-piped-entries-spread', noPipedEntriesSpread as never, {
  valid: [
    `${base}v.object({ ...Base.entries });`,
    `${base}v.object(Base.entries);`,
    `${base}v.object(v.entriesFromObjects([Base, Base]));`,
    `${piped}v.object({ nested: Piped, b: v.string() });`,
    `${piped}console.log(Piped.entries);`,
    `${piped}const names = { ...Piped.entries };`,
    `${piped}v.object({ ...Piped.other });`,
    `${piped}v.object({ ...Piped[entries] });`,
    `${piped}v.object({ ...Base.entries, a: Piped.entries.a });`,
    `${piped}v.intersect([Piped, v.object({ b: v.string() })]);`,
    // Metadata does not affect validation.
    `${base}const Named = v.pipe(Base, v.title('t'), v.description('d'), v.metadata({}), v.examples([]), v.brand('B'), v.flavor('F'), v.readonly()); v.object({ ...Named.entries });`,
    // The actions or the schema are unknown.
    `${base}const Named = v.pipe(Base, describe('x'), action, ...actions); v.object({ ...Named.entries });`,
    `${ns}import { Piped } from './schemas'; v.object({ ...Piped.entries }); v.entriesFromObjects([Piped, ...others]);`,
    `${ns}const Piped = v.pipe(createObject(), v.check(isValid)); v.object({ ...Piped.entries });`,
    `${ns}let Piped = v.pipe(v.object({}), v.check(isValid)); v.object({ ...Piped.entries });`,
    `${ns}const Piped = v.pipe(v.string(), v.check(isValid)); v.object({ ...Piped.entries });`,
    // Owned by no-object-reshape-after-pipe.
    `${piped}v.object({ ...v.pick(Piped, ['a']).entries });`,
    `${ns}const A = v.pipe(B, v.check(isValid)); const B = v.pipe(A, v.check(isValid)); v.object({ ...A.entries });`,
    `${ns}v.object(); v.entriesFromObjects(); v.entriesFromObjects(schemas);`,
    'const Piped = other.pipe(other.object({}), other.check(f)); other.object({ ...Piped.entries });',
    `${piped}function f(v) { return v.object({ ...Piped.entries }); }`,
  ],
  invalid: [
    { code: `${piped}v.object({ ...Piped.entries });`, errors: [error()] },
    { code: `${piped}v.object(Piped.entries);`, errors: [error()] },
    ...[
      'looseObject',
      'strictObject',
      'objectWithRest',
      'objectAsync',
      'strictObjectAsync',
    ].map((name) => ({
      code: `${piped}v.${name}({ b: v.string(), ...Piped.entries });`,
      errors: [error()],
    })),
    {
      code: `${piped}v.entriesFromObjects([Base, Piped]);`,
      errors: [{ ...error(), line: 4, column: 29 }],
    },
    {
      code: `${piped}v.object({ ...Piped.entries, ...Piped.entries });`,
      errors: [error(), error()],
    },
    {
      // One shared entries object is reported once.
      code: `${piped}const entries = { ...Piped.entries }; v.object(entries); v.strictObject(entries);`,
      errors: [error()],
    },
    {
      code: `${piped}const { a } = Piped.entries; const entries = Piped.entries; v.object(entries);`,
      errors: [error()],
    },
    {
      code: `${piped}const Titled = v.pipe(Piped, v.title('t')); v.object({ ...Titled.entries });`,
      errors: [error()],
    },
    {
      code: `${base}const Piped = v.pipe(v.partial(Base), v.title('t'), v.transform(f)); v.object({ ...Piped.entries });`,
      errors: [error('transform')],
    },
    {
      code: `${base}const isRoot = v.check(f); const Piped = v.pipe(Base, isRoot); v.object({ ...Piped.entries });`,
      errors: [error()],
    },
    {
      code: `${ns}const Piped = v.pipeAsync(v.objectAsync({}), v.checkAsync(f)); v.objectAsync({ ...Piped.entries });`,
      errors: [error('checkAsync', 'pipeAsync')],
    },
    {
      code: "import { check, object, pipe } from 'valibot'; object({ ...pipe(object({}), check(f)).entries });",
      errors: [error()],
    },
    {
      code: `${piped}v.object({ ...(Piped as Schema).entries } satisfies Entries);`,
      languageOptions: { parser: tseslint.parser },
      errors: [error()],
    },
  ],
});
