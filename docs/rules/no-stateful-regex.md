# valibot/no-stateful-regex

📝 Disallow global and sticky regexes in Valibot regex() actions.

<!-- end auto-generated rule header -->

## Why

Global (`g`) and sticky (`y`) regexes retain their `lastIndex` between matches. Valibot reuses the regex supplied to a `regex()` action, so the same input can pass on one parse and fail on the next.

The rule reports regex literals and `new RegExp()` calls with static flags, written inline or in a local `const`. Choose flags that preserve the pattern's intended matching behavior. Enable the rule by ID or with the `all` preset.

## Incorrect

```js
import * as v from 'valibot';

const Id = v.pipe(v.string(), v.regex(/^id-\d+$/g));
```

## Correct

```js
import * as v from 'valibot';

const Id = v.pipe(v.string(), v.regex(/^id-\d+$/));
```

<!-- end auto-generated rule options -->

## Autofix

No. Removing `y` can change what the pattern matches, and a shared regex may need its flags elsewhere.

## Further Reading

- [Valibot regex() API](https://valibot.dev/api/regex/)
