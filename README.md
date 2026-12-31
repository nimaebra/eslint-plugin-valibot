# eslint-plugin-valibot

[![npm version](https://img.shields.io/npm/v/eslint-plugin-valibot.svg)](https://www.npmjs.com/package/eslint-plugin-valibot)
[![CI](https://github.com/nimaebra/eslint-plugin-valibot/actions/workflows/ci.yml/badge.svg)](https://github.com/nimaebra/eslint-plugin-valibot/actions/workflows/ci.yml)
[![codecov](https://codecov.io/gh/nimaebra/eslint-plugin-valibot/branch/main/graph/badge.svg)](https://codecov.io/gh/nimaebra/eslint-plugin-valibot)
[![license](https://img.shields.io/npm/l/eslint-plugin-valibot.svg)](LICENSE)

[ESLint](https://eslint.org/) rules for safer, more maintainable [Valibot](https://valibot.dev/) usage.

`eslint-plugin-valibot` helps catch common schema mistakes and patterns that make Valibot code harder to maintain.

It includes presets for flat config and legacy config, and every rule can be enabled on its own.

## Installation

```sh
pnpm add -D eslint eslint-plugin-valibot
```

The plugin supports `eslint@^9 || ^10` and `valibot@^1`. Valibot is an optional peer dependency, so shared ESLint config packages do not need to install it. The rules inspect source code without loading Valibot.

## Quick Start

Add the `recommended` preset to `eslint.config.js`:

```js
import { defineConfig } from 'eslint/config';
import valibot from 'eslint-plugin-valibot';

export default defineConfig({
  files: ['**/*.{js,ts}'],
  plugins: { valibot },
  extends: ['valibot/recommended'],
});
```

ESLint then reports mistakes such as this one:

```js
import * as v from 'valibot';

const User = v.object({ name: v.string() });

const result = v.safeParse(User, input);
save(result.output); // valibot/no-unchecked-safe-parse
```

`defineConfig()` requires ESLint 9.22 or later. In earlier versions, spread the preset into the exported array:

```js
import valibot from 'eslint-plugin-valibot';

export default [...valibot.flatConfigs.recommended];
```

Rules recognize Valibot imported from npm (`valibot`), from JSR (`@valibot/valibot`), and through Deno `npm:` and `jsr:` specifiers such as `jsr:@valibot/valibot@^1.5.0`.

## Presets

| Preset        | Use it for                                          | What it includes                                                      |
| :------------ | :-------------------------------------------------- | :-------------------------------------------------------------------- |
| `recommended` | Most projects. Start here.                          | Common correctness and safety problems.                               |
| `strict`      | Teams that want tighter schemas                     | Everything in `recommended`, plus stricter schema usage checks.       |
| `stylistic`   | Consistent naming and imports, beside either preset | Style rules only.                                                     |
| `all`         | Trying every rule, or adopting new rules early      | Every rule as an error. New rules join this preset in minor releases. |

Some rules are not in `recommended`, `strict`, or `stylistic`, including every rule added since 1.5. The rules list below shows them without a preset icon. See [docs/configs.md](docs/configs.md) for the exact contents of each preset.

Combine presets and change individual rules in the same config:

```js
import { defineConfig } from 'eslint/config';
import valibot from 'eslint-plugin-valibot';

export default defineConfig(
  {
    files: ['**/*.{js,ts}'],
    plugins: { valibot },
    extends: ['valibot/strict', 'valibot/stylistic'],
    rules: {
      'valibot/no-piped-entries-spread': 'error',
      'valibot/require-issue-messages': 'off',
    },
  },
  {
    // Tests often parse invalid input on purpose.
    files: ['**/*.test.{js,ts}'],
    rules: {
      'valibot/no-unguarded-parse': 'off',
      'valibot/no-unchecked-safe-parse': 'off',
    },
  },
);
```

## TypeScript

Add [typescript-eslint](https://typescript-eslint.io/) so ESLint can parse TypeScript. JavaScript projects do not need it.

```js
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import valibot from 'eslint-plugin-valibot';

export default defineConfig(
  tseslint.configs.recommended,
  valibot.flatConfigs.strict,
);
```

The `strict` preset includes `valibot/no-schema-as-type`, which only applies to TypeScript syntax. No rule requires type information.

## Legacy Config

ESLint 9 can still read `.eslintrc` files when `ESLINT_USE_FLAT_CONFIG=false` is set:

```js
module.exports = {
  extends: ['plugin:valibot/recommended'],
};
```

`plugin:valibot/strict`, `plugin:valibot/stylistic`, and `plugin:valibot/all` are also available. ESLint 10 supports only flat config.

## Rules

<!-- prettier-ignore-start -->

<!-- begin auto-generated rules list -->

💼 Configurations enabled in.\
⚠️ Configurations set to warn in.\
✅ Set in the `recommended` configuration.\
🔒 Set in the `strict` configuration.\
🎨 Set in the `stylistic` configuration.\
🔧 Automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/user-guide/command-line-interface#--fix).\
💡 Manually fixable by [editor suggestions](https://eslint.org/docs/latest/use/core-concepts#rule-suggestions).

| Name                                                                                         | Description                                                                                                     | 💼   | ⚠️   | 🔧 | 💡 |
| :------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------- | :--- | :--- | :- | :- |
| [consistent-import](docs/rules/consistent-import.md)                                         | Enforce a consistent Valibot import style using either namespace or named imports.                              |      | 🎨   |    |    |
| [consistent-schema-convention](docs/rules/consistent-schema-convention.md)                   | Enforce a consistent Valibot schema naming convention for exported schemas and inferred types.                  |      | 🎨   |    |    |
| [no-any-schema](docs/rules/no-any-schema.md)                                                 | Disallow Valibot any() schemas.                                                                                 |      | 🔒   |    |    |
| [no-async-action-in-sync-pipe](docs/rules/no-async-action-in-sync-pipe.md)                   | Disallow async Valibot actions inside a synchronous pipe() call.                                                | ✅ 🔒 |      |    |    |
| [no-async-callback-in-sync-validation](docs/rules/no-async-callback-in-sync-validation.md)   | Disallow async callbacks in synchronous Valibot validation and transformation APIs.                             |      |      |    |    |
| [no-async-schema-in-sync-parent](docs/rules/no-async-schema-in-sync-parent.md)               | Disallow passing async Valibot schemas to sync schemas and parse functions, which skip their validation.        | ✅ 🔒 |      |    |    |
| [no-conflicting-pipe-actions](docs/rules/no-conflicting-pipe-actions.md)                     | Disallow contradictory Valibot pipe actions in the same pipe() call.                                            | ✅ 🔒 |      |    |    |
| [no-discarded-safe-parse](docs/rules/no-discarded-safe-parse.md)                             | Disallow discarding results from Valibot safe parsing.                                                          |      |      |    |    |
| [no-duplicate-pipe-actions](docs/rules/no-duplicate-pipe-actions.md)                         | Disallow consecutive duplicate idempotent Valibot actions inside pipe() calls.                                  |      | ✅ 🔒 | 🔧 |    |
| [no-duplicate-schema-options](docs/rules/no-duplicate-schema-options.md)                     | Disallow duplicate options in Valibot unions and picklists.                                                     |      |      |    |    |
| [no-empty-custom-schema](docs/rules/no-empty-custom-schema.md)                               | Require a validation predicate in Valibot custom schemas.                                                       |      |      |    |    |
| [no-empty-pipe](docs/rules/no-empty-pipe.md)                                                 | Disallow empty pipe() calls or pipe() calls with a single argument.                                             | ✅ 🔒 |      | 🔧 |    |
| [no-empty-union](docs/rules/no-empty-union.md)                                               | Disallow Valibot union() calls without schema options.                                                          | ✅ 🔒 |      |    |    |
| [no-instanceof-builtins](docs/rules/no-instanceof-builtins.md)                               | Prefer native Valibot schemas over instance(Constructor) for built-in types.                                    | ✅ 🔒 |      |    | 💡 |
| [no-invalid-variant-option](docs/rules/no-invalid-variant-option.md)                         | Disallow Valibot variant() options that omit the discriminator key or are not object schemas.                   |      |      |    |    |
| [no-length-check-before-trim](docs/rules/no-length-check-before-trim.md)                     | Disallow minimum length and emptiness checks before trim() in the same pipe, where whitespace can satisfy them. | ✅ 🔒 |      |    | 💡 |
| [no-loose-object](docs/rules/no-loose-object.md)                                             | Disallow disallowed Valibot object schema constructors such as looseObject().                                   |      | 🔒   |    |    |
| [no-object-reshape-after-pipe](docs/rules/no-object-reshape-after-pipe.md)                   | Disallow reshaping a Valibot object schema after it has been piped.                                             |      |      |    |    |
| [no-piped-entries-spread](docs/rules/no-piped-entries-spread.md)                             | Disallow reusing the entries of a piped Valibot object schema, which drops its pipe actions.                    |      |      |    |    |
| [no-raw-check-without-add-issue](docs/rules/no-raw-check-without-add-issue.md)               | Disallow Valibot rawCheck() callbacks that never access addIssue().                                             |      |      |    |    |
| [no-recreated-schemas](docs/rules/no-recreated-schemas.md)                                   | Disallow recreating static Valibot schemas inside function scope.                                               |      | 🔒   |    |    |
| [no-redundant-schema-wrappers](docs/rules/no-redundant-schema-wrappers.md)                   | Disallow redundant nested Valibot schema wrappers.                                                              | ✅ 🔒 |      | 🔧 |    |
| [no-redundant-transformation](docs/rules/no-redundant-transformation.md)                     | Disallow redundant Valibot transform() actions.                                                                 | ✅ 🔒 |      | 🔧 |    |
| [no-schema-as-type](docs/rules/no-schema-as-type.md)                                         | Disallow using a Valibot schema value itself as a TypeScript type.                                              | 🔒   |      |    |    |
| [no-shared-mutable-default](docs/rules/no-shared-mutable-default.md)                         | Disallow mutable default values that are shared across Valibot parses.                                          |      |      |    | 💡 |
| [no-single-member-union](docs/rules/no-single-member-union.md)                               | Disallow Valibot union() calls with only one schema option.                                                     | ✅ 🔒 |      | 🔧 |    |
| [no-stateful-regex](docs/rules/no-stateful-regex.md)                                         | Disallow global and sticky regexes in Valibot regex() actions.                                                  |      |      |    |    |
| [no-throw-in-check](docs/rules/no-throw-in-check.md)                                         | Disallow throwing inside Valibot check and transform callbacks, which escapes safeParse().                      | ✅ 🔒 |      |    |    |
| [no-transform-in-record-key](docs/rules/no-transform-in-record-key.md)                       | Disallow transforms in record() key schemas, which can silently mutate keys and cause collisions.               | ✅ 🔒 |      |    |    |
| [no-truthy-string-coercion](docs/rules/no-truthy-string-coercion.md)                         | Disallow coercing Valibot string inputs to booleans using JavaScript truthiness.                                |      |      |    |    |
| [no-unawaited-parse-async](docs/rules/no-unawaited-parse-async.md)                           | Disallow using a Valibot async parse result without awaiting it.                                                | ✅ 🔒 |      |    | 💡 |
| [no-uncalled-valibot-api](docs/rules/no-uncalled-valibot-api.md)                             | Disallow passing uncalled Valibot schema or action functions where an instance is expected.                     |      |      |    | 💡 |
| [no-unchecked-safe-parse](docs/rules/no-unchecked-safe-parse.md)                             | Require checking success before reading the output of a Valibot safe parse.                                     | ✅ 🔒 |      |    |    |
| [no-unguarded-parse](docs/rules/no-unguarded-parse.md)                                       | Require guards for throwing Valibot parse calls, assertions and parser invocations.                             | ✅ 🔒 |      |    |    |
| [no-unknown-schema](docs/rules/no-unknown-schema.md)                                         | Disallow Valibot unknown() schemas.                                                                             |      | 🔒   |    |    |
| [no-unreachable-union-member](docs/rules/no-unreachable-union-member.md)                     | Disallow union options that are shadowed by an earlier broader Valibot schema.                                  |      |      |    |    |
| [prefer-exact-pipe-constraint](docs/rules/prefer-exact-pipe-constraint.md)                   | Prefer an exact length or size action over adjacent equal bounds in a Valibot pipe.                             |      |      |    |    |
| [prefer-flatten-pipe](docs/rules/prefer-flatten-pipe.md)                                     | Prefer a single flattened pipe() call over nested pipe() calls.                                                 |      | ✅ 🔒 | 🔧 |    |
| [prefer-nullable-over-union-null](docs/rules/prefer-nullable-over-union-null.md)             | Prefer nullable() over union([schema, null()]) when they are equivalent.                                        |      | ✅ 🔒 | 🔧 |    |
| [prefer-nullish](docs/rules/prefer-nullish.md)                                               | Prefer nullish() over nested optional() and nullable() wrappers.                                                |      | ✅ 🔒 | 🔧 |    |
| [prefer-optional-over-union-undefined](docs/rules/prefer-optional-over-union-undefined.md)   | Prefer optional() over union([schema, undefined()]) when they are equivalent.                                   |      | ✅ 🔒 | 🔧 |    |
| [prefer-picklist](docs/rules/prefer-picklist.md)                                             | Prefer picklist() over union() when the union only contains literal string schemas.                             |      | 🎨   | 🔧 |    |
| [prefer-strict-tuple-over-array-length](docs/rules/prefer-strict-tuple-over-array-length.md) | Prefer a strict tuple for short, fixed-length arrays of scalar values.                                          |      |      |    |    |
| [prefer-variant](docs/rules/prefer-variant.md)                                               | Prefer variant() over union() when object schemas share an obvious discriminant key.                            |      | 🎨   | 🔧 |    |
| [require-issue-messages](docs/rules/require-issue-messages.md)                               | Require explicit custom issue messages on Valibot schemas and issue-producing actions.                          |      | 🔒   |    |    |

<!-- end auto-generated rules list -->

<!-- prettier-ignore-end -->

Every rule has its own documentation page under [docs/rules](docs/rules).

## Examples

Working example setups live in this repository:

- [examples/flat](examples/flat)
- [examples/legacy](examples/legacy)
- [examples/typescript](examples/typescript)

The default flat and legacy examples use the `recommended` preset. The flat example directory also includes dedicated `strict` and `stylistic` config files for stricter or naming-focused setups.

## Contributing

Contributor setup, checks, and rule authoring workflow live in [CONTRIBUTING.md](CONTRIBUTING.md). See [Git conventions](CONTRIBUTING.md#git-conventions) for branch names, Conventional Commit subjects, PR titles, and release operations.
