# valibot/no-conflicting-pipe-actions

📝 Disallow contradictory Valibot pipe actions in the same pipe() call.

💼 This rule is enabled in the following configs: ✅ `recommended`, 🔒 `strict`.

<!-- end auto-generated rule header -->

Disallow contradictory Valibot pipe actions in the same `pipe()` call.

## Why

Some pipe action combinations can never succeed together. For example, `minLength(10)` and `maxLength(5)` in the same pipe reject every possible input.

## Incorrect

```ts
import * as v from 'valibot';

const ConflictingLengthSchema = v.pipe(
  v.string(),
  v.minLength(10),
  v.maxLength(5),
);
```

## Correct

```ts
import * as v from 'valibot';

const LengthSchema = v.pipe(v.string(), v.minLength(2), v.maxLength(10));
```

<!-- end auto-generated rule options -->

## Supported checks

- Length constraints use `minLength()`, `maxLength()`, and `length()`.
- Size constraints use `minSize()`, `maxSize()`, and `size()`.
- Value constraints use `minValue()` and `maxValue()` with number, bigint, or date limits.
- Entry count constraints use `minEntries()`, `maxEntries()`, and `entries()`.
- Byte length constraints use `minBytes()`, `maxBytes()`, and `bytes()`.
- Grapheme count constraints use `minGraphemes()`, `maxGraphemes()`, and `graphemes()`.
- Code point count constraints use `minCodePoints()`, `maxCodePoints()`, and `codePoints()`.
- Word count constraints use `minWords()`, `maxWords()`, and `words()` when their locales are the same string literal.
- An exact constraint conflicts with its negation, such as `length(2)` with `notLength(2)`.
- Whitespace state checks flag `trimmed()` combined with `nonTrimmed()` in the same segment.

Each comparison uses finite numeric or bigint literals in the same group, written inline or in a local `const`. Dates are compared only when written inline as `new Date('…')` with a date-only string or an explicit offset, because a date in a variable can be mutated and other strings depend on the time zone. Limits of different types are not compared. An exact constraint supplies both a lower and an upper bound.

For a pipe starting with `number()`, `bigint()`, or `date()`, the rule also recognizes `value()` as an exact bound, `notValue()` as its negation, and `gtValue()` and `ltValue()` as exclusive bounds before the first analysis boundary. For example, `minValue(2)` and `ltValue(2)` exclude every value.

For a pipe starting with a known length-bearing schema (`string()`, `array()`, or tuple schemas, including async variants), `empty()` acts as an exact length of `0` and `nonEmpty()` acts as a minimum length of `1`, flagging contradictions such as `empty()` with `nonEmpty()`, `minLength(1)`, or `length(1)`, and `nonEmpty()` with `maxLength(0)` or `length(0)`.

## Async APIs

The same conflict checks apply to `pipeAsync()`. These length limits cannot both pass:

```ts
import * as v from 'valibot';

const Schema = v.pipeAsync(v.string(), v.minLength(10), v.maxLength(5));
```

## Analysis boundaries

Bounds are compared across known built-in validations that preserve the value, such as `email()` and `regex()`. Transformations, callback-based checks, unknown calls, action identifiers, and spreads end the comparison. Each uninterrupted group reports one contradiction per constraint type.

## Autofix

No. The rule cannot tell which of the conflicting limits is the intended one.

## Further Reading

- [Valibot pipe() API](https://valibot.dev/api/pipe/)
