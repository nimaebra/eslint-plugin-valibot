# valibot/no-empty-custom-schema

📝 Require a validation predicate in Valibot custom schemas.

<!-- end auto-generated rule header -->

## Why

`custom()` and `customAsync()` call a predicate to validate the input. In JavaScript, constructing either schema with zero arguments succeeds, but parsing throws or rejects with a `TypeError` when Valibot tries to call the missing predicate.

Enable this rule by rule ID or with the `all` preset.

## Incorrect

```js
import * as v from 'valibot';

const Id = v.custom();
const VerifiedId = v.customAsync();
```

## Correct

```js
import * as v from 'valibot';

const Id = v.custom((input) => typeof input === 'string');
const VerifiedId = v.customAsync(async (input) => verifyId(input));
```

<!-- end auto-generated rule options -->

## Autofix

No. Only you know what the schema should accept.

## Further Reading

- [Valibot custom() API](https://valibot.dev/api/custom/)
- [Valibot customAsync() API](https://valibot.dev/api/customAsync/)
