import { spawnSync } from 'node:child_process';
import {
  mkdtemp,
  mkdir,
  readFile,
  readdir,
  rm,
  writeFile,
} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const packageJson = JSON.parse(
  await readFile(path.join(rootDir, 'package.json'), 'utf8'),
) as {
  version: string;
  devDependencies: { typescript: string };
  peerDependenciesMeta?: { valibot?: { optional?: boolean } };
};
const eslintVersion = getFlagValue('--eslint-version') ?? '10';
const valibotVersion =
  getFlagValue('--valibot-version') ?? process.env.VALIBOT_VERSION ?? 'latest';
const tempDir = await mkdtemp(
  path.join(os.tmpdir(), 'eslint-plugin-valibot-smoke-pack-'),
);

try {
  runCommand('pnpm', ['build'], rootDir);
  runCommand('pnpm', ['pack', '--pack-destination', tempDir], rootDir);

  const tarballName = (await readdir(tempDir)).find((entry) =>
    entry.endsWith('.tgz'),
  );

  if (!tarballName) {
    throw new Error('pnpm pack did not produce a tarball.');
  }

  const fixtureDir = path.join(tempDir, 'fixture');
  const fixtureSrcDir = path.join(fixtureDir, 'src');

  await mkdir(fixtureSrcDir, { recursive: true });
  await writeFixtureFiles(fixtureDir);

  // Test the declared runtime dependencies before TypeScript tooling can
  // supply an undeclared dependency through the consumer's dependency graph.
  // Install required peers, and leave optional peers absent.
  runCommand(
    'pnpm',
    [
      'add',
      '-D',
      `eslint@${eslintVersion}`,
      ...(packageJson.peerDependenciesMeta?.valibot?.optional
        ? []
        : [`valibot@${valibotVersion}`]),
      path.join(tempDir, tarballName),
    ],
    fixtureDir,
  );
  runCommand('node', ['exports.mjs', '--minimal'], fixtureDir);

  const recommendedResult = runCommand(
    'pnpm',
    [
      'exec',
      'eslint',
      'src/recommended-invalid.js',
      '--config',
      'eslint.recommended.config.mjs',
      '--format',
      'json',
    ],
    fixtureDir,
    true,
  );
  assertLintFailure(recommendedResult, 'valibot/no-unguarded-parse');

  runCommand(
    'pnpm',
    [
      'add',
      '-D',
      `eslint@${eslintVersion}`,
      'typescript-eslint@8',
      `typescript@${packageJson.devDependencies.typescript}`,
      `valibot@${valibotVersion}`,
      path.join(tempDir, tarballName),
    ],
    fixtureDir,
  );

  runCommand('node', ['exports.mjs'], fixtureDir);
  runCommand(
    'pnpm',
    ['exec', 'tsc', '-p', 'tsconfig.consumer.json'],
    fixtureDir,
  );

  const strictResult = runCommand(
    'pnpm',
    [
      'exec',
      'eslint',
      'src/strict-invalid.ts',
      '--config',
      'eslint.strict.config.mjs',
      '--format',
      'json',
    ],
    fixtureDir,
    true,
  );

  assertLintFailure(strictResult, 'valibot/no-schema-as-type');

  runCommand('node', ['pipeline-rules.mjs'], fixtureDir);
} finally {
  await rm(tempDir, { force: true, recursive: true });
}

function getFlagValue(flagName: string): string | null {
  const flagIndex = process.argv.indexOf(flagName);

  if (flagIndex === -1) {
    return null;
  }

  return process.argv[flagIndex + 1] ?? null;
}

function writeFixtureFiles(fixtureDir: string) {
  return Promise.all([
    writeFile(
      path.join(fixtureDir, 'package.json'),
      JSON.stringify(
        {
          name: 'eslint-plugin-valibot-smoke-pack-fixture',
          private: true,
          type: 'module',
        },
        null,
        2,
      ),
      'utf8',
    ),
    writeFile(
      path.join(fixtureDir, 'tsconfig.json'),
      JSON.stringify(
        {
          compilerOptions: {
            target: 'ES2022',
            module: 'ESNext',
            moduleResolution: 'Bundler',
            strict: true,
            noEmit: true,
            skipLibCheck: true,
          },
          include: ['src/**/*.ts'],
        },
        null,
        2,
      ),
      'utf8',
    ),
    writeFile(
      path.join(fixtureDir, 'tsconfig.consumer.json'),
      JSON.stringify(
        {
          extends: './tsconfig.json',
          compilerOptions: { noUncheckedIndexedAccess: true },
          include: ['consumer.ts', 'eslint.config.ts'],
        },
        null,
        2,
      ),
      'utf8',
    ),
    writeFile(
      path.join(fixtureDir, 'consumer.ts'),
      [
        'import plugin, {',
        '  flatConfigs,',
        '  getRulesForConfig,',
        '  noUnguardedParse,',
        '  noDiscardedSafeParse,',
        '  noDuplicateSchemaOptions,',
        '  noEmptyCustomSchema,',
        '  noInvalidVariantOption,',
        '  noPipedEntriesSpread,',
        '  noRawCheckWithoutAddIssue,',
        '  noStatefulRegex,',
        '  noUncalledValibotApi,',
        '  noUnreachableUnionMember,',
        '  preferStrictTupleOverArrayLength,',
        '  noSharedMutableDefault,',
        '  noAsyncCallbackInSyncValidation,',
        '  noObjectReshapeAfterPipe,',
        '  noTruthyStringCoercion,',
        '  preferExactPipeConstraint,',
        '  noEmptyPipe,',
        '  noInstanceofBuiltins,',
        '  requireIssueMessages,',
        '  type ConfigName,',
        '  type FlatConfigArray,',
        '  type RuleModule,',
        '  type ValibotPlugin,',
        "} from 'eslint-plugin-valibot';",
        '',
        'export const typedPlugin: ValibotPlugin = plugin;',
        "export const preset: ConfigName = 'all';",
        'export const config: FlatConfigArray = flatConfigs[preset];',
        'export const rule: RuleModule = noUnguardedParse;',
        'export const additionalRules: RuleModule[] = [noDiscardedSafeParse, noDuplicateSchemaOptions, noEmptyCustomSchema, noInvalidVariantOption, noPipedEntriesSpread, noRawCheckWithoutAddIssue, noStatefulRegex, noUncalledValibotApi, noUnreachableUnionMember, preferStrictTupleOverArrayLength, noSharedMutableDefault, noAsyncCallbackInSyncValidation, noObjectReshapeAfterPipe, noTruthyStringCoercion, preferExactPipeConstraint, noEmptyPipe, noInstanceofBuiltins, requireIssueMessages];',
        "export const rules = getRulesForConfig('recommended');",
      ].join('\n'),
      'utf8',
    ),
    writeFile(
      path.join(fixtureDir, 'eslint.config.ts'),
      [
        "import { defineConfig } from 'eslint/config';",
        "import valibot from 'eslint-plugin-valibot';",
        '',
        'export default defineConfig(',
        '  ...valibot.flatConfigs.recommended,',
        "  { files: ['**/*.ts'], extends: [valibot.flatConfigs.strict] },",
        '  {',
        '    plugins: { valibot },',
        "    extends: ['valibot/stylistic'],",
        "    rules: { 'valibot/no-unguarded-parse': 'warn' },",
        '  },',
        ');',
      ].join('\n'),
      'utf8',
    ),
    writeFile(
      path.join(fixtureDir, 'pipeline-rules.mjs'),
      [
        "import assert from 'node:assert/strict';",
        "import { Linter } from 'eslint';",
        "import { defineConfig } from 'eslint/config';",
        "import valibot from 'eslint-plugin-valibot';",
        'const cases = [',
        "  ['no-async-callback-in-sync-validation', 'v.pipe(v.string(), v.check(async () => false));'],",
        "  ['no-object-reshape-after-pipe', `v.pick(v.pipe(v.object({ name: v.string() })), ['name']);`],",
        "  ['no-truthy-string-coercion', 'v.pipe(v.string(), v.transform(Boolean));'],",
        "  ['prefer-exact-pipe-constraint', 'v.pipe(v.string(), v.minLength(2), v.maxLength(2));'],",
        "  ['no-duplicate-schema-options', `v.picklist(['draft', 'draft']);`, `v.picklist(['draft', 'published']);`],",
        "  ['no-empty-custom-schema', 'v.customAsync();', 'v.customAsync(async () => true);'],",
        "  ['no-invalid-variant-option', `v.variant('type', [v.object({ kind: v.literal('a') })]);`, `v.variant('type', [v.object({ type: v.literal('a') })]);`],",
        "  ['no-piped-entries-spread', 'const A = v.pipe(v.object({ a: v.string() }), v.check(() => false)); v.object({ ...A.entries });', 'const A = v.object({ a: v.string() }); v.object({ ...A.entries });'],",
        "  ['no-raw-check-without-add-issue', 'v.rawCheck(({ dataset }) => dataset.value > 0);', 'v.rawCheck(({ addIssue }) => addIssue({ message: \"bad\" }));'],",
        "  ['no-stateful-regex', 'v.pipe(v.string(), v.regex(/a/g));', 'v.pipe(v.string(), v.regex(/a/));'],",
        "  ['no-uncalled-valibot-api', 'v.object({ a: v.string });', 'v.object({ a: v.string() });'],",
        "  ['no-unreachable-union-member', 'v.union([v.any(), v.string()]);', `v.union([v.literal('a'), v.string()]);`],",
        "  ['no-shared-mutable-default', 'v.fallback(v.array(v.string()), []);', 'v.fallback(v.array(v.string()), () => []);'],",
        "  ['prefer-strict-tuple-over-array-length', 'v.pipeAsync(v.arrayAsync(v.string()), v.length(2));', 'v.strictTupleAsync([v.string(), v.string()]);'],",
        "  ['no-unchecked-safe-parse', 'const read = v.safeParser(v.string()); read(input).output;'],",
        "  ['no-discarded-safe-parse', 'await v.safeParserAsync(v.string())(input);'],",
        "  ['no-unawaited-parse-async', 'const read = v.safeParserAsync(v.string()); read(input);'],",
        "  ['no-unawaited-parse-async', 'v.parserAsync(v.string())(input);', 'await v.parserAsync(v.string())(input);'],",
        "  ['no-unguarded-parse', 'const read = v.parser(v.string()); read(input);', 'try { v.parser(v.string())(input); } catch {}'],",
        "  ['no-conflicting-pipe-actions', 'v.pipe(v.number(), v.value(2), v.ltValue(2));'],",
        '];',
        'const linter = new Linter();',
        'for (const [name, source, valid] of cases) {',
        '  const ruleId = `valibot/${name}`;',
        '  const config = [{',
        '    plugins: { valibot },',
        "    rules: { [ruleId]: 'error' },",
        '  }];',
        "  const lint = (code) => linter.verify(`import * as v from 'valibot';\\n${code}`, config);",
        '  assert.deepEqual(lint(source).map((report) => report.ruleId), [ruleId]);',
        '  if (valid) assert.deepEqual(lint(valid), [], ruleId);',
        '}',
        'const presetConfig = defineConfig(...valibot.flatConfigs.recommended, {',
        '  plugins: { valibot },',
        "  extends: ['valibot/stylistic'],",
        '});',
        "const presetReports = linter.verify(`import * as v from 'valibot'; v.parse(v.string(), input);`, presetConfig);",
        "assert.deepEqual(presetReports.map((report) => report.ruleId), ['valibot/no-unguarded-parse']);",
      ].join('\n'),
      'utf8',
    ),
    writeFile(
      path.join(fixtureDir, 'exports.mjs'),
      [
        "import assert from 'node:assert/strict';",
        "import { createRequire } from 'node:module';",
        "import * as esm from 'eslint-plugin-valibot';",
        "import manifest from 'eslint-plugin-valibot/package.json' with { type: 'json' };",
        '',
        'const require = createRequire(import.meta.url);',
        "const cjs = require('eslint-plugin-valibot');",
        "if (process.argv.includes('--minimal')) {",
        "  assert.throws(() => require.resolve('typescript-eslint'), { code: 'MODULE_NOT_FOUND' });",
        '  if (manifest.peerDependenciesMeta?.valibot?.optional) {',
        "    assert.throws(() => require.resolve('valibot'), { code: 'MODULE_NOT_FOUND' });",
        '  }',
        '}',
        'assert.deepEqual(Object.keys(esm).sort(), Object.keys(cjs).sort());',
        `assert.equal(manifest.version, ${JSON.stringify(packageJson.version)});`,
        'for (const api of [esm, cjs]) {',
        '  assert.equal(api.default.meta.name, manifest.name);',
        '  assert.equal(api.default.meta.version, manifest.version);',
        '  assert.equal(api.default.rules, api.rules);',
        '  assert.equal(api.default.configs, api.configs);',
        '  assert.equal(api.default.flatConfigs, api.flatConfigs);',
        "  assert.ok(api.rules['no-unguarded-parse']);",
        '  assert.ok(api.flatConfigs.all.length > 0);',
        '  for (const { name, rule } of api.ruleRegistry) {',
        '    const exportName = name.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());',
        '    assert.equal(api[exportName], rule, `Missing or mismatched named export: ${exportName}`);',
        '    assert.equal(api.rules[name], rule, name);',
        '  }',
        '}',
        "if (!process.argv.includes('--minimal')) {",
        "  const v = await import('valibot');",
        "  assert.throws(() => v.parser(v.number())('invalid'), v.ValiError);",
        "  await assert.rejects(v.parserAsync(v.number())('invalid'), v.ValiError);",
        "  for (const name of ['optional', 'nullable', 'nullish', 'exactOptional', 'undefinedable', 'optionalAsync']) {",
        "    if (typeof v[name] !== 'function') continue;",
        '    for (const [schema, value] of [[v.unknown(), []], [v.any(), {}], [v.date(), new Date(0)]]) {',
        '      const input = name === "nullable" ? null : undefined;',
        '      const parseDefault = async (factory) => {',
        '        const wrapped = v[name](schema, factory);',
        '        const result = name === "exactOptional"',
        '          ? await v.safeParseAsync(v.object({ key: wrapped }), {})',
        '          : await v.safeParseAsync(wrapped, input);',
        '        assert.equal(result.success, true);',
        '        return name === "exactOptional" ? result.output.key : result.output;',
        '      };',
        '      assert.equal(await parseDefault(value), value);',
        '      assert.equal(await parseDefault(value), value);',
        '      const fresh = () => value instanceof Date ? new Date(0) : Array.isArray(value) ? [] : {};',
        '      assert.notEqual(await parseDefault(fresh), await parseDefault(fresh));',
        '    }',
        '  }',
        '}',
        "assert.deepEqual(Object.keys(manifest.exports).sort(), ['.', './package.json']);",
        "assert.deepEqual(manifest.exports['.'], {",
        "  types: './dist/index.d.ts',",
        "  import: './dist/index.mjs',",
        "  require: './dist/index.cjs',",
        '});',
      ].join('\n'),
      'utf8',
    ),
    writeFile(
      path.join(fixtureDir, 'eslint.recommended.config.mjs'),
      [
        "import valibot from 'eslint-plugin-valibot';",
        '',
        'export default [',
        '  {',
        "    files: ['src/**/*.js'],",
        '    languageOptions: {',
        '      ecmaVersion: 2022,',
        "      sourceType: 'module',",
        '    },',
        '  },',
        '  ...valibot.flatConfigs.recommended,',
        '];',
      ].join('\n'),
      'utf8',
    ),
    writeFile(
      path.join(fixtureDir, 'eslint.strict.config.mjs'),
      [
        "import path from 'node:path';",
        "import { fileURLToPath } from 'node:url';",
        '',
        "import tseslint from 'typescript-eslint';",
        "import valibot from 'eslint-plugin-valibot';",
        '',
        'const fixtureDir = path.dirname(fileURLToPath(import.meta.url));',
        '',
        'export default tseslint.config(',
        '  {',
        "    files: ['src/**/*.ts'],",
        '    languageOptions: {',
        '      parserOptions: {',
        '        projectService: true,',
        '        tsconfigRootDir: fixtureDir,',
        '      },',
        '    },',
        '  },',
        '  ...tseslint.configs.recommended,',
        '  ...valibot.flatConfigs.strict,',
        ');',
      ].join('\n'),
      'utf8',
    ),
    writeFile(
      path.join(fixtureDir, 'src', 'recommended-invalid.js'),
      [
        "import * as v from 'valibot';",
        '',
        "const input = 'value';",
        'const parsedValue = v.parse(v.string(), input);',
        '',
        'export { parsedValue };',
      ].join('\n'),
      'utf8',
    ),
    writeFile(
      path.join(fixtureDir, 'src', 'strict-invalid.ts'),
      [
        "import * as v from 'valibot';",
        '',
        'const UserSchema = v.object({',
        '  id: v.string(),',
        '});',
        '',
        'export type User = typeof UserSchema;',
        '',
        'export { UserSchema };',
      ].join('\n'),
      'utf8',
    ),
  ]);
}

function runCommand(
  command: string,
  args: string[],
  cwd: string,
  allowFailure = false,
) {
  const result = spawnSync(command, args, {
    cwd,
    encoding: 'utf8',
  });

  if (result.error) {
    throw result.error;
  }

  if (!allowFailure && result.status !== 0) {
    throw new Error(
      [
        `Command failed: ${command} ${args.join(' ')}`,
        result.stdout,
        result.stderr,
      ]
        .filter(Boolean)
        .join('\n'),
    );
  }

  return result;
}

function assertLintFailure(
  result: ReturnType<typeof runCommand>,
  expectedRuleId: string,
) {
  if (result.status !== 1) {
    throw new Error(
      `Expected lint command to fail with exit code 1, received ${String(result.status)}.\n${result.stdout}\n${result.stderr}`,
    );
  }

  const parsed = JSON.parse(result.stdout) as Array<{
    messages: Array<{ ruleId: string | null }>;
  }>;

  const ruleIds = new Set(
    parsed.flatMap((report) =>
      report.messages.map((message) => message.ruleId).filter(Boolean),
    ),
  );

  if (!ruleIds.has(expectedRuleId)) {
    throw new Error(
      `Expected lint report to include ${expectedRuleId}. Received: ${[...ruleIds].join(', ')}`,
    );
  }
}
