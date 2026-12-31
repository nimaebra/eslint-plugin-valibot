import { defineConfig } from 'eslint/config';
import { Linter } from 'eslint';
import { describe, expect, it } from 'vitest';

import plugin, { configs, flatConfigs } from '../../src/plugin';

// These calls are also type-checked by `pnpm typecheck`.
const setups = {
  'spread preset': defineConfig(...plugin.flatConfigs.recommended),
  'preset in extends': defineConfig({
    files: ['**/*.js'],
    extends: [plugin.flatConfigs.recommended],
  }),
  'preset name in extends': defineConfig({
    files: ['**/*.js'],
    plugins: { valibot: plugin },
    extends: ['valibot/recommended'],
  }),
  'preset beside an explicit plugin registration': defineConfig(
    ...plugin.flatConfigs.recommended,
    { plugins: { valibot: plugin }, rules: { 'valibot/no-any-schema': 'off' } },
  ),
};

describe('flat config consumers', () => {
  it.each(Object.entries(setups))('lints with %s', (_, config) => {
    const messages = new Linter().verify(
      "import * as v from 'valibot'; v.parse(v.string(), input);",
      config,
      'file.js',
    );

    expect(messages.map(({ ruleId }) => ruleId)).toEqual([
      'valibot/no-unguarded-parse',
    ]);
  });

  it.each(['all', 'recommended', 'strict', 'stylistic'] as const)(
    'exposes %s under every supported key',
    (name) => {
      expect(flatConfigs[name][0]?.plugins?.valibot).toBe(plugin);
      expect(plugin.configs[`flat/${name}`]).toBe(flatConfigs[name]);
      expect(Array.isArray(plugin.configs[name])).toBe(false);
    },
  );

  it('keeps the named and default exports in sync', () => {
    expect(plugin.configs).toBe(configs);
    expect(plugin.flatConfigs).toBe(flatConfigs);
  });
});
