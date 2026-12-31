---
'eslint-plugin-valibot': minor
---

Add the opt-in `no-piped-entries-spread` rule. It reports object schemas that reuse the `entries` of a piped object, for example `v.object({ ...Piped.entries })`, because the checks and transformations in the pipe are silently dropped. The rule is also enabled in `all`.
