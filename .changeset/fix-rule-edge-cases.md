---
'eslint-plugin-valibot': minor
---

Accept more guards in `no-unchecked-safe-parse`: checks on `result.issues`, `switch (result.success)`, `const` aliases of `result.success`, and `assert(result.success)` from Node.js.

Report more pipes that reject every input in `no-conflicting-pipe-actions`: limits in local `const` variables, bigint and date bounds, word counts with the same locale, and exact constraints combined with their negation, such as `length(2)` with `notLength(2)`. This rule is in `recommended`, so these pipes can produce new errors.

Report regexes in local `const` variables and `new RegExp()` calls in `no-stateful-regex`.
