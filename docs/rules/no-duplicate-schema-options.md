# valibot/no-duplicate-schema-options

📝 Disallow duplicate options in Valibot unions and picklists.

<!-- end auto-generated rule header -->

## Why

Repeated union or picklist options often hide a missing option after a copy and paste. This rule reports each occurrence after the first. Enable it by rule ID or with the `all` preset.

## Incorrect

```ts
import * as v from 'valibot';

const Item = v.union([v.string(), v.number(), v.string()]);
const Status = v.picklist(['draft', 'published', 'draft']);
```

## Correct

```ts
import * as v from 'valibot';

const Item = v.union([v.string(), v.number(), v.boolean()]);
const Status = v.picklist(['draft', 'published', 'archived']);
```

<!-- end auto-generated rule options -->

## Scope

The rule checks inline option arrays without holes or spreads. For `union()` and `unionAsync()`, it recognizes zero-argument scalar schemas and `literal()` schemas with a single static value. For `picklist()`, it compares static strings, numbers, and bigints. String quote style has no effect.

Review the intended options before removing or replacing a duplicate. Deleting a union option can change the validation issues reported for invalid input. Valibot also permits shared discriminators in `variant()`, whose options are outside this rule's scope.

## Autofix

No. A duplicate is often a mistyped option, so removing it could hide the mistake.

## Further Reading

- [Valibot union() API](https://valibot.dev/api/union/)
- [Valibot picklist() API](https://valibot.dev/api/picklist/)
