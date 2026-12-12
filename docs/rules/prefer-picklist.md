# valibot/prefer-picklist

📝 Prefer picklist() over union() when the union only contains literal string schemas.

⚠️ This rule _warns_ in the 🎨 `stylistic` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

Prefer `picklist()` over `union()` when all options are literal string schemas.

Valibot provides `picklist()` specifically for fixed lists of values. This rule detects `union([literal(...), literal(...)])` shapes with string literals and recommends the simpler `picklist([...])` form.

## Why

`picklist()` is purpose-built for value lists, tends to read more clearly, and avoids repetitive `literal()` wrappers for simple string options.

## Incorrect

```ts
import * as v from 'valibot';

const StatusSchema = v.union([
  v.literal('active'),
  v.literal('inactive'),
  v.literal('archived'),
]);
```

## Correct

```ts
import * as v from 'valibot';

const StatusSchema = v.picklist(['active', 'inactive', 'archived']);
```

<!-- end auto-generated rule options -->

## Async APIs

The rule reports `unionAsync()` without fixing it. Switching to `picklist()` changes the schema's `async` flag. If the caller accepts synchronous schemas, you can make the change manually.

```ts
import * as v from 'valibot';

const UnionSchema = v.unionAsync([v.literal('admin'), v.literal('user')]);
const Schema = v.picklist(['admin', 'user']);
```

## Autofix

The rule fixes synchronous string-literal unions when a usable `picklist` binding is available. It preserves literal string messages. Other message expressions may depend on union-specific issue details, so the rule leaves them for manual review.

Unions containing comments are reported without an autofix, so `--fix` preserves those comments. Convert these unions manually while keeping any explanations attached to the options or message.

## Further Reading

- [Valibot picklist() API](https://valibot.dev/api/picklist/)
- [Valibot union() API](https://valibot.dev/api/union/)
