# valibot/no-raw-check-without-add-issue

📝 Disallow Valibot rawCheck() callbacks that never access addIssue().

<!-- end auto-generated rule header -->

## Why

Valibot's `rawCheck()` and `rawCheckAsync()` ignore the callback's return value and only record validation failures when `addIssue()` is called. Returning a boolean from a `rawCheck()` callback silently accepts invalid inputs.

Enable this rule by rule ID or with the `all` preset.

## Incorrect

```js
import * as v from 'valibot';

const NonEmpty = v.pipe(
  v.string(),
  v.rawCheck(({ dataset }) => dataset.value.length > 0),
);

const AsyncCheck = v.pipeAsync(
  v.string(),
  v.rawCheckAsync(async ({ dataset }) => {
    if (!dataset.value) {
      return false;
    }
  }),
);
```

## Correct

```js
import * as v from 'valibot';

const NonEmpty = v.pipe(
  v.string(),
  v.rawCheck(({ dataset, addIssue }) => {
    if (dataset.value.length === 0) {
      addIssue({ message: 'Value cannot be empty.' });
    }
  }),
);

const Delegated = v.pipe(
  v.string(),
  v.rawCheck((ctx) => validateWithHelper(ctx)),
);
```

<!-- end auto-generated rule options -->

## Scope

Inspects inline function callbacks and locally resolved `const` or function declaration callbacks passed to `rawCheck()` and `rawCheckAsync()`. Callbacks that access `addIssue`, destructure with a rest element, use dynamic property access, or forward the context object to another function are allowed. External unresolved callbacks are ignored.

## Autofix

No. The issue message and the condition for adding it depend on the check.

## Further Reading

- [Valibot rawCheck() API](https://valibot.dev/api/rawCheck/)
- [Valibot rawCheckAsync() API](https://valibot.dev/api/rawCheckAsync/)
