# valibot/no-invalid-variant-option

📝 Disallow Valibot variant() options that omit the discriminator key or are not object schemas.

<!-- end auto-generated rule header -->

## Why

Valibot's `variant()` and `variantAsync()` read `schema.entries[key]` directly at runtime. If an option omits the discriminator property or is not an object or nested variant schema, `safeParse()` throws a `TypeError` instead of returning a validation failure.

Enable this rule by rule ID or with the `all` preset.

## Incorrect

```js
import * as v from 'valibot';

const Event = v.variant('type', [
  v.object({ type: v.literal('click'), x: v.number() }),
  v.object({ kind: v.literal('hover'), y: v.number() }),
]);

const BadOption = v.variant('type', [v.string()]);
```

## Correct

```js
import * as v from 'valibot';

const Event = v.variant('type', [
  v.object({ type: v.literal('click'), x: v.number() }),
  v.object({ type: v.literal('hover'), y: v.number() }),
]);

const Nested = v.variant('type', [
  v.object({ type: v.literal('simple') }),
  v.variant('subtype', [
    v.object({ type: v.literal('complex'), subtype: v.literal('a') }),
    v.object({ type: v.literal('complex'), subtype: v.literal('b') }),
  ]),
]);
```

<!-- end auto-generated rule options -->

## Scope

Checks `variant()` and `variantAsync()` calls with a static string discriminator key and array literal options. Resolves local `const` schema aliases, unwraps `pipe()` / `pipeAsync()`, and recurses into nested `variant()` / `variantAsync()` options while tracking all required discriminator keys. Object entries containing spreads or dynamic computed keys, and reshaped schemas such as `pick()`, `omit()`, `partial()`, and `required()`, are skipped to avoid false positives.

## Autofix

No. The missing discriminator and its value depend on your data.

## Further Reading

- [Valibot variant() API](https://valibot.dev/api/variant/)
- [Valibot variantAsync() API](https://valibot.dev/api/variantAsync/)
