# valibot/prefer-strict-tuple-over-array-length

📝 Prefer a strict tuple for short, fixed-length arrays of scalar values.

<!-- end auto-generated rule header -->

## Why

An array schema with `length(2)` checks the size at runtime and still infers an array type. A strict tuple encodes the element count in the inferred type and rejects extra items. Enable this rule by ID or with the `all` preset.

## Incorrect

```ts
import * as v from 'valibot';

const Pair = v.pipe(v.array(v.string()), v.length(2));
```

## Correct

```ts
import * as v from 'valibot';

const Pair = v.strictTuple([v.string(), v.string()]);
```

<!-- end auto-generated rule options -->

## Scope

The rule checks `pipe()` and `pipeAsync()` calls that contain exactly an array schema and a `length()` action with a literal length from 1 through 8. The array item must be a zero-argument scalar schema that rejects missing values. With `pipeAsync()`, the rule points to `strictTupleAsync()`.

Review custom messages and expected issue paths when switching constructors. An ordinary `tuple()` strips extra items, while `strictTuple()` rejects them. A strict tuple can accept a short array when an item schema permits a missing value.

## Autofix

No. A strict tuple reports different issues and infers a different type.

## Further Reading

- [Valibot strictTuple() API](https://valibot.dev/api/strictTuple/)
- [Valibot arrays guide](https://valibot.dev/guides/arrays/)
