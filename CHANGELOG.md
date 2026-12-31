# eslint-plugin-valibot

## 1.9.0

### Minor Changes

- 3e726c9: Add the opt-in `no-piped-entries-spread` rule. It reports object schemas that reuse the `entries` of a piped object, for example `v.object({ ...Piped.entries })`, because the checks and transformations in the pipe are silently dropped. The rule is also enabled in `all`.
- a21cc79: Support preset names in `extends`, for example `extends: ['valibot/recommended']` with ESLint's `defineConfig()`.

  Fix the `Cannot redefine plugin "valibot"` error when a config combines a preset with its own `plugins: { valibot }` entry. Make the exported plugin and preset types assignable to ESLint's types, so TypeScript config files pass type checking, including with `noUncheckedIndexedAccess`.

- a0ee236: Accept more guards in `no-unchecked-safe-parse`: checks on `result.issues`, `switch (result.success)`, `const` aliases of `result.success`, and `assert(result.success)` from Node.js.

  Report more pipes that reject every input in `no-conflicting-pipe-actions`: limits in local `const` variables, bigint and date bounds, word counts with the same locale, and exact constraints combined with their negation, such as `length(2)` with `notLength(2)`. This rule is in `recommended`, so these pipes can produce new errors.

  Report regexes in local `const` variables and `new RegExp()` calls in `no-stateful-regex`.

### Patch Changes

- dce9626: Update `@typescript-eslint/utils` to 8.79.0. If your lockfile still resolves `minimatch` 11.x below 11.0.25 or `@isaacs/nonrecursive-glob-match` below 1.1.11, update those transitive dependencies as well to resolve GHSA-p9q2-3w37-w9wr, GHSA-69rp-mmxg-f33g, and GHSA-x3pc-7mcg-p4r2.

## 1.8.0

### Minor Changes

- bc22697: Check calls through `safeParser()` and `safeParserAsync()` with the existing rules for unchecked results, discarded results, and unawaited promises. In pipes rooted at `number()`, report conflicts involving literal `value()`, `gtValue()`, and `ltValue()` bounds.

  Add the opt-in `prefer-strict-tuple-over-array-length` rule. The rule is also available in `all`.

- bc22697: Add the opt-in `no-invalid-variant-option`, `no-raw-check-without-add-issue`, `no-uncalled-valibot-api`, and `no-unreachable-union-member` rules. Each is also enabled in `all`.

  Extend `no-shared-mutable-default` to check `fallback()` and `fallbackAsync()` for any wrapped schema as well as `new Map()` and `new Set()` defaults.

  Extend `no-conflicting-pipe-actions` to report conflicts in `entries`, `bytes`, `graphemes`, and `codePoints` bounds, `trimmed()` combined with `nonTrimmed()`, and `empty()`/`nonEmpty()` contradictions on length-bearing schemas.

- bc22697: Add `no-duplicate-schema-options`, `no-empty-custom-schema`, and `no-stateful-regex`. Enable them individually or together with the `all` preset.

## 1.7.2

### Patch Changes

- 80b7ca8: Update the TypeScript ESLint utilities to 8.77.0 and refresh development dependencies to fix a high-severity advisory in Commitlint's transitive es-toolkit dependency (GHSA-mc5p-3gj7-h877).

## 1.7.1

### Patch Changes

- e0e8aae: Update `@typescript-eslint/utils` to 8.76.0 and refresh the lockfile to resolve the `semver` range parsing vulnerability (CVE-2026-137201). If your lockfile still resolves `semver` 7.x below 7.8.6, update that transitive dependency as well.

## 1.7.0

### Minor Changes

- 1a7e913: Check invocations of `parser()` and `parserAsync()` in `no-unguarded-parse` using the existing `parse` and `parseAsync` settings. Detect unhandled promises from `parserAsync()` in `no-unawaited-parse-async`.
- fabbe57: Recognize Valibot 1.6's `trimmed()` and `nonTrimmed()` in issue message checks and pipeline analysis. Keep trim suggestions from moving transformations across these validators.

### Patch Changes

- 9c08944: Make `no-empty-pipe`, `no-single-member-union` and `prefer-picklist` preserve async schemas and comments. Skip spread-only pipes and avoid rewrites that can change expression precedence, missing-key validation or custom message behavior.
- 1e92720: Allow Valibot's `InferIssue<typeof Schema>` in `no-schema-as-type`. Stop treating `readonly()` actions as schema declarations in type, naming and recreation checks.
- 217c954: Update the runtime TypeScript ESLint utilities and refresh the lockfile to resolve security advisories in cross-spawn and minimatch.

## 1.6.0

### Minor Changes

- 3148955: Add the opt-in `no-async-callback-in-sync-validation`, `no-object-reshape-after-pipe`, `no-truthy-string-coercion`, and `prefer-exact-pipe-constraint` rules. Each is also enabled in `all`.

  Detect object reshapes after pipes rooted in previously reshaped objects, and detect truthiness coercion after string-only literal picklists and value-preserving checks.

  Extend `no-conflicting-pipe-actions` to detect contradictions involving exact lengths, collection sizes, and numeric value bounds.

### Patch Changes

- 9ceec8f: Update the runtime TypeScript ESLint utilities to a release that uses the patched minimatch major (CVE-2026-118764).

## 1.5.1

### Patch Changes

- 3d6ddb6: Recognize Node.js `process.exit()` as an early exit in `no-unchecked-safe-parse` failure guards.
- 2391b84: Update the TypeScript ESLint utilities and development dependencies while retaining the supported Node.js, ESLint, and Valibot ranges.

## 1.5.0

### Minor Changes

- a90d87e: Add opt-in `no-discarded-safe-parse` and `no-shared-mutable-default` rules. Discarded optional calls are reported, and factory suggestions account for `await` and `yield`. Both rules are included in `all`.

  Resolve Valibot calls through parser references, including in TypeScript type-only shadowing and default parameter scopes. Resolve replacement imports and schema type queries by binding identity. Runtime analysis uses value imports and stable CommonJS bindings from the global `require`.

  Extend `no-unchecked-safe-parse` to computed properties, stable aliases and mutable bindings, and guarded destructured output. Reads of destructured output require a check of the corresponding `success` binding. Guards use binding identity, including captured stable results. Direct mutations invalidate the affected property only where they can reach a check or read.

  Detect conflicting length bounds across known value-preserving validations. Stop constraint and trim-order analysis at transformations, unknown actions, and spreads. Complete root named rule exports with `noEmptyPipe`, `noInstanceofBuiltins`, and `requireIssueMessages`.

  Preserve comments in wrapper and nullish/nullable/optional simplification fixes. Pair each trim-order diagnostic with the following trim when a pipe contains multiple trim actions.

### Patch Changes

- a90d87e: Preserve comments in `prefer-picklist` by reporting commented unions without an autofix. Update the runtime rule utilities to typescript-eslint 8.72.1.

## 1.4.3

### Patch Changes

- 3dcf2cd: Preserve backslashes and control characters in discriminator keys when autofixing `prefer-variant`, preventing changed keys and invalid JavaScript.

  Avoid false positives in `no-transform-in-record-key` when a function parameter shadows an outer schema binding.

## 1.4.2

### Patch Changes

- 6e7ba06: Replace `no-instanceof-builtins` autofixes with explicit editor suggestions where valid. Avoid unbound replacement imports and invalid collection schemas, and ignore locally defined constructors with built-in names.
- 1118e20: Restrict `no-duplicate-pipe-actions` to consecutive known idempotent actions with literal arguments. Preserve repeated transforms, stateful callbacks, and validations separated by transformations, and retain comments during fixes.
- 24781e4: Declare `@typescript-eslint/utils` as a runtime dependency so JavaScript consumers can load both plugin entry points without installing `typescript-eslint`. Exercise a minimal packaged consumer before adding TypeScript tooling.
- 7c65371: Make the Valibot peer dependency optional while retaining its supported version range, so shared ESLint config packages do not need to install Valibot. Verify both packaged entry points can lint source without Valibot available at runtime.

## 1.4.1

### Patch Changes

- 8dcff19: Refresh build, test, and release dependencies to resolve development dependency vulnerabilities, and upgrade the build tool to tsup 9 while preserving the package's ESM, CommonJS, and type declaration exports.

  Use patched Node.js 24.22.1 for development and publishing, and audit all dependencies in CI and before publishing. The package's supported Node.js range is unchanged; consumers must update their own Node.js installation to receive runtime security fixes.

## 1.4.0

### Minor Changes

- 1f90774: Apply rules to Valibot's async APIs. Previously most rules only matched the sync names, so async schemas were silently skipped.

  - `no-empty-pipe`, `no-duplicate-pipe-actions`, `no-conflicting-pipe-actions`, `prefer-flatten-pipe` and `no-redundant-transformation` now check `pipeAsync()`. `prefer-flatten-pipe` flattens sync and async inner pipes into an outer `pipeAsync()`.
  - `no-empty-union`, `no-single-member-union`, `prefer-picklist`, `prefer-variant`, `prefer-nullable-over-union-null` and `prefer-optional-over-union-undefined` now check `unionAsync()`. Autofixes keep the async API, e.g. `unionAsync([schema, null()])` becomes `nullableAsync(schema)`.
  - `no-redundant-schema-wrappers` and `prefer-nullish` now check `optionalAsync()`, `nullableAsync()` and the other async wrappers.
  - `no-loose-object` now checks `looseObjectAsync()`.
  - `no-transform-in-record-key` now checks `recordAsync()`, `pipeAsync()`, `transformAsync()` and `rawTransformAsync()`.
  - `no-recreated-schemas`, `no-schema-as-type` and the schema naming rules now recognize async schema constructors such as `objectAsync()`.

- ced9aa4: Add five correctness rules, enabled as errors in `recommended` and `strict`:

  - `no-throw-in-check`: disallows `throw` inside `check()`, `transform()`, `rawCheck()` and similar callbacks, because Valibot does not catch it and it escapes `safeParse()`.
  - `no-length-check-before-trim`: disallows `nonEmpty()`, `minLength()` and similar lower-bound checks before `trim()` in the same pipe, where whitespace-only input can pass them. Offers a suggestion to move the trim.
  - `no-unchecked-safe-parse`: requires checking `success` before reading `output` from `safeParse()`, since `output` holds the unvalidated input on failure.
  - `no-async-schema-in-sync-parent`: disallows async schemas inside sync schemas or sync parse calls. In that case Valibot skips the async child's validation and reports success.
  - `no-unawaited-parse-async`: disallows reading `.success`, `.output` or other result properties from an un-awaited `parseAsync()` or `safeParseAsync()` promise, and disallows discarding the promise. Offers an `await` suggestion.

- d11dcac: Add an `all` config (`flatConfigs.all` and `plugin:valibot/all`) that enables every rule as an error. New rules join it in minor releases.

  `no-unguarded-parse` changes:

  - Now checks `parseAsync()`. A `.catch(handler)` or `.then(onFulfilled, onRejected)` rejection handler anywhere in its promise chain counts as a guard. Missing handlers and known non-function values such as `undefined` and `null` do not count.
  - A `parseAsync()` promise must be awaited inside `try/catch` to count as guarded. Returning it without `await` still lets its rejection escape. Guards do not cross function boundaries.
  - No longer treats `try/finally` without a `catch` clause as a guard, because the error still escapes.
  - New options:
    - `allowAtModuleScope`: allow fail-fast validation at the top level.
    - `allowInFunctions`: allow calls inside named functions whose errors a framework handles, such as `loader` or `action`.
    - `functions`: choose which of `parse`, `assert` and `parseAsync` to check.
  - The report message now suggests the matching non-throwing alternative: `safeParse()`, `is()` or `safeParseAsync()`.

  Also exports a new `PresetName` type.

## 1.3.1

### Patch Changes

- 33cf0f5: Fix rule documentation links, which pointed to a non-existent GitHub account and returned 404 in editors and ESLint output.

  Recognize Valibot imported from JSR (`@valibot/valibot`) and through Deno `npm:`/`jsr:` specifiers. Previously every rule ignored these files.

  Catch up with Valibot 1.2 to 1.5 APIs:

  - `require-issue-messages` now covers `ksuid()`, `codePoints()`, `minCodePoints()`, `maxCodePoints()` and `notCodePoints()`, and reports `required(schema, [keys])` calls without a message instead of mistaking the keys array for one.
  - `no-async-action-in-sync-pipe` now reports `partialCheckAsync()`.
  - Schema-aware rules such as `no-recreated-schemas` now recognize `cache()`, `config()` and `keyof()`.
  - All rules treat the reserved-word aliases `null_()`, `undefined_()`, `void_()`, `enum_()` and `function_()` like their canonical names.

## 1.3.0

### Minor Changes

- 51127a3: Add `no-async-action-in-sync-pipe`, enabled by default in `recommended` and `strict`.

  Flags async Valibot actions (`checkAsync`, `checkItemsAsync`, `rawCheckAsync`, `rawTransformAsync`, `transformAsync`, `argsAsync`, `returnsAsync`, `awaitAsync`) used inside a synchronous `pipe()` call. Valibot's sync `pipe()` does not await these, so the async validation silently never runs — `parse()`/`safeParse()` read the unresolved `Promise` as if it were the result. TypeScript already blocks this via `pipe()`'s overloads, but plain JavaScript projects previously had no warning.

## 1.2.0

### Minor Changes

- 08f246d: Add recommended-preset rules for union correctness, pipe structure, and pipe conflicts:
  - `no-empty-union` — disallow `union([])`
  - `no-single-member-union` — disallow redundant single-member unions
  - `prefer-flatten-pipe` — flatten nested `pipe()` calls
  - `no-conflicting-pipe-actions` — catch impossible `minLength`/`maxLength` pairs
  - extend `no-redundant-transformation` to remove identity `transform()` actions in pipes and promote the rule to `error` in recommended/strict presets

  Also stop suggesting the nonexistent Valibot `toWellFormed()` action and make new autofixes preserve comments and expression precedence.

## 1.1.0

### Minor Changes

- d758957: feat: adds the `no-redundant-transformation` rule to flag manual transform() wrappers

## 1.0.0

### Major Changes

- 240176b: Initial stable release of eslint-plugin-valibot.

  This release introduces a first complete set of ESLint rules for safer, clearer, and more consistent Valibot usage, along with ready-to-use `recommended`, `strict`, and `stylistic` presets.

  Highlights:
  - add correctness and safety rules for common Valibot mistakes
  - add stylistic rules for consistent imports and schema naming
  - support both flat config and legacy config usage
  - ship generated docs, examples, and integration coverage for the published package
