---
'eslint-plugin-valibot': patch
---

Update `@typescript-eslint/utils` to 8.76.0 and refresh the lockfile to resolve the `semver` range parsing vulnerability (CVE-2026-137201). If your lockfile still resolves `semver` 7.x below 7.8.6, update that transitive dependency as well.
