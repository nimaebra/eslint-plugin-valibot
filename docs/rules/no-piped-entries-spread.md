# valibot/no-piped-entries-spread

📝 Disallow reusing the entries of a piped Valibot object schema, which drops its pipe actions.

<!-- end auto-generated rule header -->

## Why

An object schema's `entries` contain only its fields. When the schema comes from `pipe()`, spreading its entries into a new object leaves the pipe's checks and transformations behind. The new schema then accepts data that the original rejects, and neither Valibot nor TypeScript reports a problem.

## Incorrect

```ts
import * as v from 'valibot';

const Period = v.pipe(
  v.object({ start: v.number(), end: v.number() }),
  v.check(({ start, end }) => start <= end),
);

// This schema accepts a period that ends before it starts.
const Booking = v.object({ ...Period.entries, room: v.string() });
```

## Correct

Keep the unpiped object in a variable, reuse its entries, and add the actions to each schema that needs them.

```ts
import * as v from 'valibot';

const PeriodObject = v.object({ start: v.number(), end: v.number() });
const isOrdered = ({ start, end }: v.InferOutput<typeof PeriodObject>) =>
  start <= end;

const Period = v.pipe(PeriodObject, v.check(isOrdered));
const Booking = v.pipe(
  v.object({ ...PeriodObject.entries, room: v.string() }),
  v.check(isOrdered),
);
```

<!-- end auto-generated rule options -->

## Scope

The rule checks entries that are spread into an object schema, passed to one directly, or combined with `entriesFromObjects()`. It covers `pipe()`, `pipeAsync()`, and every object schema, including async variants.

It follows local `const` variables. It does not report schemas imported from another file, or pipes that contain only `title()`, `description()`, `metadata()`, `examples()`, `brand()`, `flavor()`, or `readonly()`. Calls to your own helper functions are ignored because they may return such metadata.

To reshape a piped object with `pick()`, `omit()`, `partial()`, or `required()`, see [no-object-reshape-after-pipe](no-object-reshape-after-pipe.md).

## Autofix

No. You need to decide whether the new schema should repeat the original actions.

## Further Reading

- [Valibot object() API](https://valibot.dev/api/object/)
- [Valibot entriesFromObjects() API](https://valibot.dev/api/entriesFromObjects/)
