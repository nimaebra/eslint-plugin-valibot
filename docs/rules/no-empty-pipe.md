# valibot/no-empty-pipe

📝 Disallow empty pipe() calls or pipe() calls with a single argument.

💼 This rule is enabled in the following configs: ✅ `recommended`, 🔒 `strict`.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

This rule ensures that `pipe()` calls are only used when chaining validation or transformation actions onto a base schema. It flags empty pipes or pipes containing only a single schema argument.

## Why

In Valibot, `pipe()` is used to connect a base schema with validation or transformation actions (e.g. `pipe(string(), nonEmpty(), trim())`).

- Calling `pipe()` with no arguments leaves the pipeline without a base schema.
- Calling `pipe(string())` with only a single schema is redundant. It introduces unnecessary function calls and object allocation at runtime without adding any validation or transformation behavior. It should be simplified directly to `string()`.

## Incorrect

```ts
import * as v from 'valibot';

// Empty pipe call
const EmptySchema = v.pipe();

// Redundant pipe call with a single argument
const RedundantSchema = v.pipe(v.string());
```

## Correct

```ts
import * as v from 'valibot';

// Simplified schema without redundant pipe
const SimplifiedSchema = v.string();

// Correct pipeline usage
const PipedSchema = v.pipe(v.string(), v.email(), v.trim());
```

<!-- end auto-generated rule options -->

## Async APIs

The rule reports single-argument `pipeAsync()` calls without fixing them. Removing the wrapper can change the schema's `async` flag.

## Autofix

The rule unwraps simple synchronous calls such as `pipe(string())`. It leaves comments and complex expressions intact. A spread such as `pipe(...steps)` can supply several arguments, so the rule skips it.

## Further Reading

- [Valibot pipe() API](https://valibot.dev/api/pipe/)
