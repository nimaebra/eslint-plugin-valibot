# valibot/no-single-member-union

📝 Disallow Valibot union() calls with only one schema option.

💼 This rule is enabled in the following configs: ✅ `recommended`, 🔒 `strict`.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

Disallow Valibot `union()` calls with only one schema option.

## Why

A union with one option usually adds unnecessary work. Check whether the wrapper affects missing keys before removing it. For example, `v.object({ id: v.union([v.optional(v.string())]) })` requires the key, while `v.object({ id: v.optional(v.string()) })` accepts an empty object.

## Incorrect

```ts
import * as v from 'valibot';

const SingleMemberUnionSchema = v.union([v.string()]);
```

## Correct

```ts
import * as v from 'valibot';

const StringSchema = v.string();
```

<!-- end auto-generated rule options -->

## Async APIs

The rule reports single-member `unionAsync()` calls without fixing them because the inner schema may be synchronous.

## Autofix

The rule unwraps a synchronous union when it contains a recognized non-optional constructor such as `v.string()` and has no comments or extra arguments. It leaves custom messages, schema references and potentially optional members for manual review.

## Further Reading

- [Valibot union() API](https://valibot.dev/api/union/)
