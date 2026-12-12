# valibot/no-schema-as-type

📝 Disallow using a Valibot schema value itself as a TypeScript type.

💼 This rule is enabled in the 🔒 `strict` config.

<!-- end auto-generated rule header -->

Disallow using a Valibot schema value itself as a TypeScript type.

## Why

`typeof UserSchema` describes the schema object, not the input or output value that the schema validates. In Valibot code, those data types should usually come from `InferInput` or `InferOutput` instead.

## Incorrect

```ts
import * as v from 'valibot';

const UserSchema = v.object({ id: v.string() });
type User = typeof UserSchema;
```

## Correct

```ts
import * as v from 'valibot';

const UserSchema = v.object({ id: v.string() });
type User = v.InferOutput<typeof UserSchema>;
type UserIssue = v.InferIssue<typeof UserSchema>;
```

Use `InferIssue` for the validation issues a schema can produce. The rule recognizes type-only and aliased imports from Valibot. Actions such as `v.readonly()` are outside the rule's scope.

<!-- end auto-generated rule options -->

## Async APIs

Async schema bindings are recognized too. Use `InferInput` or `InferOutput` for their data types:

```ts
import * as v from 'valibot';

const UserSchema = v.objectAsync({ name: v.string() });
type User = v.InferOutput<typeof UserSchema>;
```

## Autofix

No. This rule does not provide autofix because choosing between `InferInput` and `InferOutput` depends on whether the type represents accepted input or parsed output.

## Further Reading

- [Valibot InferInput utility](https://valibot.dev/api/InferInput/)
- [Valibot InferIssue utility](https://valibot.dev/api/InferIssue/)
- [Valibot InferOutput utility](https://valibot.dev/api/InferOutput/)
