# valibot/prefer-exact-pipe-constraint

📝 Prefer an exact length or size action over adjacent equal bounds in a Valibot pipe.

<!-- end auto-generated rule header -->

## Why

Adjacent lower and upper bounds with the same non-negative integer literal describe an exact constraint. Use `length()` for a `minLength()` and `maxLength()` pair, or `size()` for a `minSize()` and `maxSize()` pair. The rule accepts either order in `pipe()` and `pipeAsync()`.

## Incorrect

```js
import * as v from 'valibot';

const Pair = v.pipe(v.array(v.string()), v.minLength(2), v.maxLength(2));
```

## Correct

```js
import * as v from 'valibot';

const Pair = v.pipe(v.array(v.string()), v.length(2));
```

<!-- end auto-generated rule options -->

## Autofix

No. The exact action produces a different issue type and message. Check whether your application depends on the current ones before combining the bounds.

## Further Reading

- [Valibot length() API](https://valibot.dev/api/length/)
- [Valibot size() API](https://valibot.dev/api/size/)
