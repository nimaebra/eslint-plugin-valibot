import packageJson from '../package.json';

import { createFlatConfigs } from './configs/flat';
import { legacyConfigs } from './configs/legacy';
import { rules } from './rules';
import type { ValibotPlugin } from './types';

// ESLint compares plugins by identity, so the presets must reference the same
// object that consumers import and may register themselves.
const plugin = {
  meta: {
    name: 'eslint-plugin-valibot',
    version: packageJson.version,
  },
  rules,
} as ValibotPlugin;

export const flatConfigs = createFlatConfigs(plugin);

// `defineConfig()` resolves `extends: ['valibot/recommended']` to the
// `flat/recommended` key when the plain key holds an eslintrc config.
export const configs = {
  ...legacyConfigs,
  'flat/all': flatConfigs.all,
  'flat/recommended': flatConfigs.recommended,
  'flat/strict': flatConfigs.strict,
  'flat/stylistic': flatConfigs.stylistic,
} as ValibotPlugin['configs'];

plugin.configs = configs;
plugin.flatConfigs = flatConfigs;

export default plugin;
