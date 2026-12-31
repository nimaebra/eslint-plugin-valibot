# valibot/no-uncalled-valibot-api

📝 Disallow passing uncalled Valibot schema or action functions where an instance is expected.

💡 This rule is manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

<!-- end auto-generated rule header -->

## Why

Passing an uncalled Valibot schema constructor or pipe action function (for example `v.object({ name: v.string })` or `v.pipe(v.string(), v.trim)`) compiles in plain JavaScript but throws a `TypeError` at runtime when Valibot tries to invoke `~run`.

Enable this rule by rule ID or with the `all` preset.

## Incorrect

```js
import * as v from 'valibot';

const User = v.object({ name: v.string });
const Tags = v.array(v.number);
const Email = v.pipe(v.string(), v.trim, v.email);
v.parse(v.string, input);
```

## Correct

```js
import * as v from 'valibot';

const User = v.object({ name: v.string() });
const Tags = v.array(v.number());
const Email = v.pipe(v.string(), v.trim(), v.email());
v.parse(v.string(), input);
```

<!-- end auto-generated rule options -->

## Suggestions

For known zero-argument Valibot schemas and pipe actions (such as `string`, `number`, `boolean`, `trim`, `email`, and `trimmed`), the rule offers an editor suggestion to append `()`.

## Further Reading

- [Valibot schemas guide](https://valibot.dev/guides/schemas/)
- [Valibot pipelines guide](https://valibot.dev/guides/pipelines/)
