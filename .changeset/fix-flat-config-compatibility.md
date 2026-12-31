---
'eslint-plugin-valibot': minor
---

Support preset names in `extends`, for example `extends: ['valibot/recommended']` with ESLint's `defineConfig()`.

Fix the `Cannot redefine plugin "valibot"` error when a config combines a preset with its own `plugins: { valibot }` entry. Make the exported plugin and preset types assignable to ESLint's types, so TypeScript config files pass type checking, including with `noUncheckedIndexedAccess`.
