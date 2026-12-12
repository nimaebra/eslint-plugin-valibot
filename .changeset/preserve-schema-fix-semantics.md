---
'eslint-plugin-valibot': patch
---

Make `no-empty-pipe`, `no-single-member-union` and `prefer-picklist` preserve async schemas and comments. Skip spread-only pipes and avoid rewrites that can change expression precedence, missing-key validation or custom message behavior.
