# valibot/no-unchecked-safe-parse

📝 Require checking success before reading the output of a Valibot safe parse.

💼 This rule is enabled in the following configs: ✅ `recommended`, 🔒 `strict`.

<!-- end auto-generated rule header -->

Require checking `success` before reading `output` from a `safeParse()` or awaited `safeParseAsync()` result.

The same checks apply when you immediately invoke a function returned by `safeParser()` or `safeParserAsync()`, or call it through a local `const` binding.

## Why

When validation fails, `safeParse()` still returns an `output`, and it holds the unvalidated input. Reading it without checking `success` lets invalid data flow on as if it had been validated. TypeScript does not always catch this, because `output` is typed loosely on failure.

The rule recognizes these guards:

- `if (result.success) { … }`, and the `else` branch of `if (!result.success)`
- early exits such as `if (!result.success) return;` or `throw`, `continue` and `break`
- direct calls to `process.exit()` in the failure branch, using the Node.js global or a default or namespace import from `node:process` or `process`
- `result.success ? result.output : fallback`
- `result.success && result.output`
- comparisons such as `result.success === true` or `result.success === false`
- the same checks on `result.issues`, which is only undefined after successful validation, such as `if (result.issues) return;`
- `case true` in `switch (result.success)`, or `default` when another case handles `false`. A case that falls through from an earlier one is not a guard.
- a `const` alias, such as `const ok = result.success`
- `assert(result.success)` and `assert.ok(result.success)`, when `assert` is imported from `node:assert` or `assert`

`result.typed` is not a guard, because typed output can still have failed a check. The rule also does not recognize test assertions such as `expect(result.success).toBe(true)`. Use `assert()` in tests, or [turn the rule off for test files](#test-files).

Results are tracked through bindings that are not reassigned, including stable `let` bindings and aliases. Static bracket properties such as `result['output']` and `result['success']` work like dot properties. Destructuring `output` without `success` is reported; when both are destructured, reads of the output binding must be guarded by the corresponding success binding.

Guards are matched by variable identity, including closures over a stable result. A guard on a shadowing parameter does not validate an outer result. A direct write to `success` can invalidate a later check, and a direct write to `output` can invalidate a later read. The rule follows control flow within a function and treats writes to captured results conservatively. A write through a dynamic key can affect either property.

## Incorrect

```ts
import * as v from 'valibot';

const result = v.safeParse(UserSchema, input);
save(result.output);

const { output } = v.safeParse(UserSchema, input);

const name = v.safeParse(UserSchema, input).output.name;
```

## Correct

```ts
import * as v from 'valibot';

const result = v.safeParse(UserSchema, input);

if (!result.success) {
  return v.flatten(result.issues);
}

save(result.output);
```

## Test Files

```js
export default defineConfig(...valibot.flatConfigs.recommended, {
  files: ['**/*.test.ts'],
  rules: { 'valibot/no-unchecked-safe-parse': 'off' },
});
```

<!-- end auto-generated rule options -->

## Autofix

No. Handling the failure case depends on the surrounding code.

## Further Reading

- [Valibot safeParse() API](https://valibot.dev/api/safeParse/)
- [Valibot safeParser() API](https://valibot.dev/api/safeParser/)
- [Valibot parse data guide](https://valibot.dev/guides/parse-data/)
