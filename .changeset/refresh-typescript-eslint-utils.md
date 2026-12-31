---
'eslint-plugin-valibot': patch
---

Update `@typescript-eslint/utils` to 8.79.0. If your lockfile still resolves `minimatch` 11.x below 11.0.25 or `@isaacs/nonrecursive-glob-match` below 1.1.11, update those transitive dependencies as well to resolve GHSA-p9q2-3w37-w9wr, GHSA-69rp-mmxg-f33g, and GHSA-x3pc-7mcg-p4r2.
