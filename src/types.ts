import type { TSESLint } from '@typescript-eslint/utils';
import type { ESLint, Linter } from 'eslint';

export type RuleModule = TSESLint.RuleModule<string, readonly unknown[]>;
export type RuleMap = Record<string, RuleModule>;
export type RuleSeverity = 'off' | 'warn' | 'error' | 0 | 1 | 2;
export type RuleEntry = RuleSeverity | [RuleSeverity, ...unknown[]];
export type RulesConfig = Record<string, RuleEntry>;
/** Presets that rules opt into through their registry entry. */
export type PresetName = 'recommended' | 'strict' | 'stylistic';
/** All exported configs. `all` is derived and enables every rule. */
export type ConfigName = PresetName | 'all';

export interface RuleRegistryEntry {
  name: string;
  rule: RuleModule;
  configs: Partial<Record<PresetName, RuleEntry>>;
  typeScriptOnly?: boolean;
}

export interface FlatConfig {
  name?: string;
  files?: string[];
  ignores?: string[];
  plugins?: Record<string, ESLint.Plugin>;
  rules?: RulesConfig;
  languageOptions?: Record<string, unknown>;
}

export type FlatConfigArray = FlatConfig[];

export interface LegacyConfig {
  plugins?: string[];
  extends?: string[];
  rules?: RulesConfig;
  overrides?: Linter.LegacyConfig['overrides'];
}

// Known keys stay defined under `noUncheckedIndexedAccess`; the string index
// keeps dynamic lookups working.
export type LegacyConfigMap = Record<ConfigName, LegacyConfig> &
  Record<string, LegacyConfig>;
export type FlatConfigMap = Record<ConfigName, FlatConfigArray> &
  Record<string, FlatConfigArray>;
/** Eslintrc presets, plus the `flat/*` keys ESLint uses to resolve `extends`. */
export type PluginConfigMap = LegacyConfigMap &
  Record<`flat/${ConfigName}`, FlatConfigArray>;

export interface FlatPluginShape {
  meta: {
    name: string;
    version?: string;
  };
  // The typescript-eslint and ESLint rule types differ only in type-level
  // details, so expose both to keep the plugin assignable to ESLint's type.
  rules: RuleMap & NonNullable<ESLint.Plugin['rules']>;
}

export interface ValibotPlugin extends FlatPluginShape {
  configs: PluginConfigMap;
  flatConfigs: FlatConfigMap;
}
