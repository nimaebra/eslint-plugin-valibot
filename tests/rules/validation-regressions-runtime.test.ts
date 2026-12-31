import { runInNewContext } from 'node:vm';

import { Linter } from 'eslint';
import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { evaluateRuleCode, ruleConfig } from '../helpers/rule-runtime';

import {
  noAsyncCallbackInSyncValidation,
  noConflictingPipeActions,
  noDuplicateSchemaOptions,
  noEmptyCustomSchema,
  noInvalidVariantOption,
  noObjectReshapeAfterPipe,
  noPipedEntriesSpread,
  noRawCheckWithoutAddIssue,
  noSharedMutableDefault,
  noStatefulRegex,
  noUncalledValibotApi,
  noUncheckedSafeParse,
  noUnreachableUnionMember,
} from '../../src/rules';

const linter = new Linter();
const config: Linter.Config[] = [
  {
    plugins: {
      valibot: {
        rules: {
          'no-async-callback-in-sync-validation':
            noAsyncCallbackInSyncValidation as never,
          'no-conflicting-pipe-actions': noConflictingPipeActions as never,
          'no-duplicate-schema-options': noDuplicateSchemaOptions as never,
          'no-empty-custom-schema': noEmptyCustomSchema as never,
          'no-invalid-variant-option': noInvalidVariantOption as never,
          'no-object-reshape-after-pipe': noObjectReshapeAfterPipe as never,
          'no-piped-entries-spread': noPipedEntriesSpread as never,
          'no-raw-check-without-add-issue': noRawCheckWithoutAddIssue as never,
          'no-shared-mutable-default': noSharedMutableDefault as never,
          'no-stateful-regex': noStatefulRegex as never,
          'no-uncalled-valibot-api': noUncalledValibotApi as never,
          'no-unchecked-safe-parse': noUncheckedSafeParse as never,
          'no-unreachable-union-member': noUnreachableUnionMember as never,
        },
      },
    },
    rules: {
      'valibot/no-async-callback-in-sync-validation': 'error',
      'valibot/no-conflicting-pipe-actions': 'error',
      'valibot/no-duplicate-schema-options': 'error',
      'valibot/no-empty-custom-schema': 'error',
      'valibot/no-invalid-variant-option': 'error',
      'valibot/no-object-reshape-after-pipe': 'error',
      'valibot/no-piped-entries-spread': 'error',
      'valibot/no-raw-check-without-add-issue': 'error',
      'valibot/no-shared-mutable-default': 'error',
      'valibot/no-stateful-regex': 'error',
      'valibot/no-uncalled-valibot-api': 'error',
      'valibot/no-unchecked-safe-parse': 'error',
      'valibot/no-unreachable-union-member': 'error',
    },
  },
];

function lintAndRun(code: string) {
  const source = `const v = require('valibot');\n${code}`;
  const messages = linter.verify(source, config);
  expect(messages.some((message) => message.fatal)).toBe(false);
  return {
    reports: messages.map(({ messageId }) => messageId),
    result: runInNewContext(source, { require: () => v, Date }) as unknown,
  };
}

describe('runtime behavior behind validation rules', () => {
  it('distinguishes throwing parsers from safe parser results', async () => {
    const sync =
      "const v = require('valibot'); const read = v.parser(v.number()); read('bad');";
    const asyncCode = sync.replace('v.parser(', 'v.parserAsync(');
    const guards = ruleConfig('no-unguarded-parse');
    const promises = ruleConfig('no-unawaited-parse-async');
    expect(linter.verify(sync, guards).map((m) => m.messageId)).toEqual([
      'unguardedParserCall',
    ]);
    expect(() => evaluateRuleCode(sync)).toThrow(v.ValiError);
    expect(linter.verify(asyncCode, guards).map((m) => m.messageId)).toEqual([
      'unguardedParserCall',
    ]);
    expect(linter.verify(asyncCode, promises).map((m) => m.messageId)).toEqual([
      'floatingPromise',
    ]);
    await expect(evaluateRuleCode(asyncCode)).rejects.toThrow(v.ValiError);
  });

  it('catches a false async predicate accepted by a sync check', async () => {
    const unsafe = lintAndRun(`
      const schema = v.pipe(v.string(), v.check(async () => false));
      v.safeParse(schema, 'input').success;
    `);
    expect(unsafe).toEqual({ reports: ['useAsyncApi'], result: true });

    const corrected = lintAndRun(`
      const schema = v.pipeAsync(v.string(), v.checkAsync(async () => false));
      v.safeParseAsync(schema, 'input').then(result => result.success);
    `);
    expect(corrected.reports).toEqual([]);
    expect(await corrected.result).toBe(false);
  });

  it('catches a picked schema still validating a removed field', () => {
    const base =
      'const base = v.object({ name: v.string(), admin: v.boolean() });';
    const unsafe = lintAndRun(`
      ${base}
      const schema = v.pick(v.pipe(base, v.check(data => data.name.length > 0)), ['name']);
      v.safeParse(schema, { name: 'Ada' }).success;
    `);
    expect(unsafe).toEqual({ reports: ['reshapeBeforePipe'], result: false });

    const corrected = lintAndRun(`
      ${base}
      const schema = v.pipe(v.pick(base, ['name']), v.check(data => data.name.length > 0));
      v.safeParse(schema, { name: 'Ada' }).success;
    `);
    expect(corrected).toEqual({ reports: [], result: true });
  });

  it('reports duplicate union options that affect failure details', () => {
    const duplicate = lintAndRun(`
      const schema = v.union([v.literal('draft'), v.literal('published'), v.literal('draft')]);
      v.safeParse(schema, 'other').issues[0].issues.length;
    `);
    const unique = lintAndRun(`
      const schema = v.union([v.literal('draft'), v.literal('published')]);
      v.safeParse(schema, 'other').issues[0].issues.length;
    `);
    expect(duplicate).toEqual({ reports: ['duplicateOption'], result: 3 });
    expect(unique).toEqual({ reports: [], result: 2 });
  });

  it('catches custom schemas with a missing predicate', async () => {
    expect(() => lintAndRun("v.safeParse(v.custom(), 'input');")).toThrow(
      TypeError,
    );

    const result = lintAndRun("v.safeParseAsync(v.customAsync(), 'input');");
    expect(result.reports).toEqual(['missingPredicate']);
    await expect(result.result).rejects.toThrow(TypeError);
  });

  it.each(['g', 'y'])(
    'catches regex validation whose state changes with the %s flag',
    (flag) => {
      const source = (flags: string) => `
      const schema = v.pipe(v.string(), v.regex(/a/${flags}));
      [v.safeParse(schema, 'a').success, v.safeParse(schema, 'a').success];
    `;
      expect(lintAndRun(source(flag))).toEqual({
        reports: ['statefulRegex'],
        result: [true, false],
      });
      expect(lintAndRun(source(''))).toEqual({
        reports: [],
        result: [true, true],
      });
    },
  );

  it('requires handling failed validation from a function created by safeParser()', () => {
    const unsafe = lintAndRun(`
      const read = v.safeParser(v.number());
      read('unvalidated').output;
    `);
    const guarded = lintAndRun(`
      const read = v.safeParser(v.number());
      const result = read('unvalidated');
      result.success ? result.output : 'invalid';
    `);
    expect(unsafe).toEqual({
      reports: ['uncheckedOutput'],
      result: 'unvalidated',
    });
    expect(guarded).toEqual({ reports: [], result: 'invalid' });
  });

  it('compares exclusive bounds within a pipe segment', () => {
    const empty = lintAndRun(`
      const schema = v.pipe(v.number(), v.minValue(2), v.ltValue(2));
      v.safeParse(schema, 2).success;
    `);
    const transformed = lintAndRun(`
      const schema = v.pipe(v.number(), v.minValue(2), v.transform((value) => value - 1), v.ltValue(2));
      v.safeParse(schema, 2).success;
    `);
    expect(empty).toEqual({
      reports: ['conflictingPipeActions'],
      result: false,
    });
    expect(transformed).toEqual({ reports: [], result: true });
  });

  it('catches rawCheck() returning a boolean instead of calling addIssue()', () => {
    const unsafe = lintAndRun(`
      const schema = v.pipe(v.string(), v.rawCheck(({ dataset }) => dataset.value.length > 5));
      v.safeParse(schema, 'a').success;
    `);
    expect(unsafe).toEqual({ reports: ['ignoredReturnValue'], result: true });

    const fixed = lintAndRun(`
      const schema = v.pipe(v.string(), v.rawCheck(({ dataset, addIssue }) => {
        if (dataset.value.length <= 5) addIssue({ message: 'Too short' });
      }));
      v.safeParse(schema, 'a').success;
    `);
    expect(fixed).toEqual({ reports: [], result: false });
  });

  it('catches variant() options missing the discriminator key', () => {
    const messages = linter.verify(
      `const v = require('valibot');\nconst schema = v.variant('type', [v.object({ kind: v.literal('a') })]);`,
      config,
    );
    expect(messages.map((m) => m.messageId)).toEqual([
      'missingDiscriminatorKey',
    ]);
    expect(() =>
      v.safeParse(
        v.variant('type', [v.object({ kind: v.literal('a') }) as never]),
        { kind: 'a' },
      ),
    ).toThrow(TypeError);
  });

  it('catches uncalled Valibot schema and pipe action references', () => {
    const uncalledSchema = linter.verify(
      `const v = require('valibot');\nv.object({ a: v.string });`,
      config,
    );
    const uncalledAction = linter.verify(
      `const v = require('valibot');\nv.pipe(v.string(), v.trim);`,
      config,
    );
    expect(uncalledSchema.map((m) => m.messageId)).toEqual(['uncalledApi']);
    expect(uncalledAction.map((m) => m.messageId)).toEqual(['uncalledApi']);
    expect(() =>
      v.safeParse(v.object({ a: v.string as never }), { a: 'x' }),
    ).toThrow(TypeError);
    expect(() =>
      v.safeParse(v.pipe(v.string(), v.trim as never), ' x '),
    ).toThrow(TypeError);
  });

  it('catches union options shadowed by an earlier any()', () => {
    const shadowed = lintAndRun(`
      const schema = v.union([v.any(), v.pipe(v.string(), v.transform(() => 'changed'))]);
      const result = v.safeParse(schema, 'hi');
      result.success ? result.output : null;
    `);
    expect(shadowed).toEqual({ reports: ['unreachableMember'], result: 'hi' });
  });

  it('catches fallback() returning the same mutable array reference', () => {
    const shared = lintAndRun(`
      const schema = v.fallback(v.array(v.string()), []);
      v.parse(schema, 123) === v.parse(schema, 456);
    `);
    expect(shared).toEqual({ reports: ['sharedDefault'], result: true });

    const fresh = lintAndRun(`
      const schema = v.fallback(v.array(v.string()), () => []);
      v.parse(schema, 123) === v.parse(schema, 456);
    `);
    expect(fresh).toEqual({ reports: [], result: false });
  });

  it('catches contradictory trimmed/nonTrimmed and empty/nonEmpty actions', () => {
    const whitespace = lintAndRun(`
      const schema = v.pipe(v.string(), v.trimmed(), v.nonTrimmed());
      [v.safeParse(schema, 'hi').success, v.safeParse(schema, ' hi ').success];
    `);
    expect(whitespace).toEqual({
      reports: ['conflictingPipeActionPair'],
      result: [false, false],
    });

    const emptiness = lintAndRun(`
      const schema = v.pipe(v.string(), v.empty(), v.nonEmpty());
      [v.safeParse(schema, '').success, v.safeParse(schema, 'a').success];
    `);
    expect(emptiness).toEqual({
      reports: ['conflictingPipeActionPair'],
      result: [false, false],
    });
  });

  it.each([
    ['v.bigint(), v.minValue(5n), v.maxValue(2n)', '[1n, 2n, 3n, 5n, 6n]'],
    ['v.bigint(), v.value(5n), v.notValue(5n)', '[4n, 5n, 6n]'],
    [
      "v.date(), v.minValue(new Date('2025-01-01')), v.maxValue(new Date('2020-01-01'))",
      "['2019-01-01', '2020-01-01', '2022-01-01', '2025-01-01', '2026-01-01'].map((date) => new Date(date))",
    ],
    [
      "v.date(), v.value(new Date('2025-01-01')), v.notValue(new Date('2025-01-01'))",
      "[new Date('2025-01-01'), new Date('2025-01-02')]",
    ],
    [
      "v.string(), v.minWords('en', 3), v.maxWords('en', 1)",
      "['', 'a', 'a b', 'a b c', 'a b c d']",
    ],
    [
      "v.string(), v.words('en', 2), v.notWords('en', 2)",
      "['a', 'a b', 'a b c']",
    ],
    ['v.string(), v.length(2), v.notLength(2)', "['a', 'ab', 'abc']"],
    ['v.number(), v.value(2), v.notValue(2)', '[1, 2, 3]'],
  ])('reports pipes that reject every input: %s', (args, inputs) => {
    expect(
      lintAndRun(`
        const schema = v.pipe(${args});
        ${inputs}.some((input) => v.safeParse(schema, input).success);
      `),
    ).toEqual({ reports: ['conflictingPipeActions'], result: false });
  });

  it.each([
    'v.object({ ...Account.entries })',
    'v.strictObject(Account.entries)',
    'v.object(v.entriesFromObjects([Account, Other]))',
  ])('catches piped checks lost by reusing entries: %s', (schema) => {
    const setup = `
      const Base = v.object({ name: v.string() });
      const Other = v.object({});
      const Account = v.pipe(Base, v.check((data) => data.name !== 'root'));
      const input = { name: 'root' };
    `;
    expect(
      lintAndRun(`${setup}
        [Account, ${schema}].map((s) => v.safeParse(s, input).success).join();
      `),
    ).toEqual({ reports: ['droppedAction'], result: 'false,true' });
    expect(
      lintAndRun(`${setup}
        const schema = v.pipe(v.object({ ...Base.entries }), v.check((data) => data.name !== 'root'));
        v.safeParse(schema, input).success;
      `),
    ).toEqual({ reports: [], result: false });
  });

  it('defines issues exactly when safeParse() fails', () => {
    expect(
      lintAndRun(`
        [1, 'invalid'].map((input) => {
          const result = v.safeParse(v.number(), input);
          return result.issues ? 'failed' : result.output;
        }).join();
      `),
    ).toEqual({ reports: [], result: '1,failed' });
  });
});
