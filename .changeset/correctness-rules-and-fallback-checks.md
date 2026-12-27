---
'eslint-plugin-valibot': minor
---

Add the opt-in `no-invalid-variant-option`, `no-raw-check-without-add-issue`, `no-uncalled-valibot-api`, and `no-unreachable-union-member` rules. Each is also enabled in `all`.

Extend `no-shared-mutable-default` to check `fallback()` and `fallbackAsync()` for any wrapped schema as well as `new Map()` and `new Set()` defaults.

Extend `no-conflicting-pipe-actions` to report conflicts in `entries`, `bytes`, `graphemes`, and `codePoints` bounds, `trimmed()` combined with `nonTrimmed()`, and `empty()`/`nonEmpty()` contradictions on length-bearing schemas.
