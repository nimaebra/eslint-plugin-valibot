# valibot/no-unreachable-union-member

📝 Disallow union options that are shadowed by an earlier broader Valibot schema.

<!-- end auto-generated rule header -->

## Why

Valibot evaluates `union()` and `unionAsync()` options sequentially and returns the first matching result. Any option after a bare `any()` or `unknown()` schema is never reached, and literals, picklists, or piped schemas after a matching bare scalar schema (`string()`, `number()`, `boolean()`, or `bigint()`) are likewise shadowed.

Enable this rule by rule ID or with the `all` preset.

## Incorrect

```js
import * as v from 'valibot';

const AnyFirst = v.union([v.any(), v.string()]);
const StringFirst = v.union([v.string(), v.literal('draft')]);
const PipedAfterScalar = v.union([v.string(), v.pipe(v.string(), v.email())]);
```

## Correct

```js
import * as v from 'valibot';

const LiteralFirst = v.union([v.literal('draft'), v.string()]);
const NumberOrNaN = v.union([v.number(), v.nan()]);
const RefinedBeforeBroad = v.union([v.pipe(v.string(), v.email()), v.string()]);
```

<!-- end auto-generated rule options -->

## Scope

Checks `union()` and `unionAsync()` calls with array literal options containing no holes or spreads. `v.nan()` after `v.number()` is allowed because Valibot's `number()` rejects `NaN`. Exact duplicate bare scalar calls such as `[v.string(), v.string()]` are left to `valibot/no-duplicate-schema-options`.

## Autofix

No. Reordering or removing options can change the output and the reported issues.

## Further Reading

- [Valibot union() API](https://valibot.dev/api/union/)
- [Valibot unionAsync() API](https://valibot.dev/api/unionAsync/)
