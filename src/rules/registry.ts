import type {
  ConfigName,
  RuleMap,
  RuleRegistryEntry,
  RulesConfig,
} from '../types';

import { requireIssueMessages } from './require-issue-messages';
import { consistentImport } from './consistent-import';
import { consistentSchemaConvention } from './consistent-schema-convention';
import { noRecreatedSchemas } from './no-recreated-schemas';
import { noDuplicatePipeActions } from './no-duplicate-pipe-actions';
import { noSchemaAsType } from './no-schema-as-type';
import { preferPicklist } from './prefer-picklist';
import { preferNullableOverUnionNull } from './prefer-nullable-over-union-null';
import { preferOptionalOverUnionUndefined } from './prefer-optional-over-union-undefined';
import { preferVariant } from './prefer-variant';
import { preferNullish } from './prefer-nullish';
import { noUnguardedParse } from './no-unguarded-parse';
import { noRedundantSchemaWrappers } from './no-redundant-schema-wrappers';
import { noAnySchema } from './no-any-schema';
import { noLooseObject } from './no-loose-object';
import { noUnknownSchema } from './no-unknown-schema';
import { noInstanceofBuiltins } from './no-instanceof-builtins';
import { noEmptyPipe } from './no-empty-pipe';
import { noRedundantTransformation } from './no-redundant-transformation';
import { noTransformInRecordKey } from './no-transform-in-record-key';
import { noEmptyUnion } from './no-empty-union';
import { noSingleMemberUnion } from './no-single-member-union';
import { preferFlattenPipe } from './prefer-flatten-pipe';
import { noConflictingPipeActions } from './no-conflicting-pipe-actions';
import { noAsyncActionInSyncPipe } from './no-async-action-in-sync-pipe';
import { noThrowInCheck } from './no-throw-in-check';
import { noLengthCheckBeforeTrim } from './no-length-check-before-trim';
import { noUncheckedSafeParse } from './no-unchecked-safe-parse';
import { noAsyncSchemaInSyncParent } from './no-async-schema-in-sync-parent';
import { noUnawaitedParseAsync } from './no-unawaited-parse-async';
import { noDiscardedSafeParse } from './no-discarded-safe-parse';
import { noSharedMutableDefault } from './no-shared-mutable-default';
import { noAsyncCallbackInSyncValidation } from './no-async-callback-in-sync-validation';
import { noObjectReshapeAfterPipe } from './no-object-reshape-after-pipe';
import { noTruthyStringCoercion } from './no-truthy-string-coercion';
import { preferExactPipeConstraint } from './prefer-exact-pipe-constraint';
import { noDuplicateSchemaOptions } from './no-duplicate-schema-options';
import { noEmptyCustomSchema } from './no-empty-custom-schema';
import { noInvalidVariantOption } from './no-invalid-variant-option';
import { noPipedEntriesSpread } from './no-piped-entries-spread';
import { noRawCheckWithoutAddIssue } from './no-raw-check-without-add-issue';
import { noStatefulRegex } from './no-stateful-regex';
import { noUncalledValibotApi } from './no-uncalled-valibot-api';
import { noUnreachableUnionMember } from './no-unreachable-union-member';
import { preferStrictTupleOverArrayLength } from './prefer-strict-tuple-over-array-length';

export const ruleRegistry: RuleRegistryEntry[] = [
  {
    name: 'no-duplicate-schema-options',
    rule: noDuplicateSchemaOptions,
    configs: {},
  },
  { name: 'no-empty-custom-schema', rule: noEmptyCustomSchema, configs: {} },
  {
    name: 'no-invalid-variant-option',
    rule: noInvalidVariantOption,
    configs: {},
  },
  { name: 'no-piped-entries-spread', rule: noPipedEntriesSpread, configs: {} },
  {
    name: 'no-raw-check-without-add-issue',
    rule: noRawCheckWithoutAddIssue,
    configs: {},
  },
  { name: 'no-stateful-regex', rule: noStatefulRegex, configs: {} },
  {
    name: 'no-uncalled-valibot-api',
    rule: noUncalledValibotApi,
    configs: {},
  },
  {
    name: 'no-unreachable-union-member',
    rule: noUnreachableUnionMember,
    configs: {},
  },
  {
    name: 'prefer-strict-tuple-over-array-length',
    rule: preferStrictTupleOverArrayLength,
    configs: {},
  },
  {
    name: 'no-async-callback-in-sync-validation',
    rule: noAsyncCallbackInSyncValidation,
    configs: {},
  },
  {
    name: 'no-object-reshape-after-pipe',
    rule: noObjectReshapeAfterPipe,
    configs: {},
  },
  {
    name: 'no-truthy-string-coercion',
    rule: noTruthyStringCoercion,
    configs: {},
  },
  {
    name: 'prefer-exact-pipe-constraint',
    rule: preferExactPipeConstraint,
    configs: {},
  },
  { name: 'no-discarded-safe-parse', rule: noDiscardedSafeParse, configs: {} },
  {
    name: 'no-shared-mutable-default',
    rule: noSharedMutableDefault,
    configs: {},
  },
  {
    name: 'no-any-schema',
    rule: noAnySchema,
    configs: {
      strict: 'warn',
    },
  },
  {
    name: 'no-unknown-schema',
    rule: noUnknownSchema,
    configs: {
      strict: 'warn',
    },
  },
  {
    name: 'no-unguarded-parse',
    rule: noUnguardedParse,
    configs: {
      recommended: 'error',
      strict: 'error',
    },
  },
  {
    name: 'no-redundant-schema-wrappers',
    rule: noRedundantSchemaWrappers,
    configs: {
      recommended: 'error',
      strict: 'error',
    },
  },
  {
    name: 'prefer-nullish',
    rule: preferNullish,
    configs: {
      recommended: 'warn',
      strict: 'warn',
    },
  },
  {
    name: 'prefer-nullable-over-union-null',
    rule: preferNullableOverUnionNull,
    configs: {
      recommended: 'warn',
      strict: 'warn',
    },
  },
  {
    name: 'prefer-optional-over-union-undefined',
    rule: preferOptionalOverUnionUndefined,
    configs: {
      recommended: 'warn',
      strict: 'warn',
    },
  },
  {
    name: 'no-duplicate-pipe-actions',
    rule: noDuplicatePipeActions,
    configs: {
      recommended: 'warn',
      strict: 'warn',
    },
  },
  {
    name: 'require-issue-messages',
    rule: requireIssueMessages,
    configs: {
      strict: 'warn',
    },
  },
  {
    name: 'no-recreated-schemas',
    rule: noRecreatedSchemas,
    configs: {
      strict: 'warn',
    },
  },
  {
    name: 'no-schema-as-type',
    rule: noSchemaAsType,
    configs: {
      strict: 'error',
    },
    typeScriptOnly: true,
  },
  {
    name: 'consistent-import',
    rule: consistentImport,
    configs: {
      stylistic: 'warn',
    },
  },
  {
    name: 'consistent-schema-convention',
    rule: consistentSchemaConvention,
    configs: {
      stylistic: 'warn',
    },
  },
  {
    name: 'prefer-variant',
    rule: preferVariant,
    configs: {
      stylistic: 'warn',
    },
  },
  {
    name: 'prefer-picklist',
    rule: preferPicklist,
    configs: {
      stylistic: 'warn',
    },
  },
  {
    name: 'no-loose-object',
    rule: noLooseObject,
    configs: {
      strict: 'warn',
    },
  },
  {
    name: 'no-instanceof-builtins',
    rule: noInstanceofBuiltins,
    configs: {
      recommended: 'error',
      strict: 'error',
    },
  },
  {
    name: 'no-empty-pipe',
    rule: noEmptyPipe,
    configs: {
      recommended: 'error',
      strict: 'error',
    },
  },
  {
    name: 'no-empty-union',
    rule: noEmptyUnion,
    configs: {
      recommended: 'error',
      strict: 'error',
    },
  },
  {
    name: 'no-single-member-union',
    rule: noSingleMemberUnion,
    configs: {
      recommended: 'error',
      strict: 'error',
    },
  },
  {
    name: 'prefer-flatten-pipe',
    rule: preferFlattenPipe,
    configs: {
      recommended: 'warn',
      strict: 'warn',
    },
  },
  {
    name: 'no-redundant-transformation',
    rule: noRedundantTransformation,
    configs: {
      recommended: 'error',
      strict: 'error',
    },
  },
  {
    name: 'no-conflicting-pipe-actions',
    rule: noConflictingPipeActions,
    configs: {
      recommended: 'error',
      strict: 'error',
    },
  },
  {
    name: 'no-transform-in-record-key',
    rule: noTransformInRecordKey,
    configs: {
      recommended: 'error',
      strict: 'error',
    },
  },
  {
    name: 'no-async-action-in-sync-pipe',
    rule: noAsyncActionInSyncPipe,
    configs: {
      recommended: 'error',
      strict: 'error',
    },
  },
  {
    name: 'no-throw-in-check',
    rule: noThrowInCheck,
    configs: {
      recommended: 'error',
      strict: 'error',
    },
  },
  {
    name: 'no-length-check-before-trim',
    rule: noLengthCheckBeforeTrim,
    configs: {
      recommended: 'error',
      strict: 'error',
    },
  },
  {
    name: 'no-unchecked-safe-parse',
    rule: noUncheckedSafeParse,
    configs: {
      recommended: 'error',
      strict: 'error',
    },
  },
  {
    name: 'no-async-schema-in-sync-parent',
    rule: noAsyncSchemaInSyncParent,
    configs: {
      recommended: 'error',
      strict: 'error',
    },
  },
  {
    name: 'no-unawaited-parse-async',
    rule: noUnawaitedParseAsync,
    configs: {
      recommended: 'error',
      strict: 'error',
    },
  },
];

export const rules = Object.fromEntries(
  ruleRegistry.map(({ name, rule }) => [name, rule]),
) as RuleMap;

export function getRulesForConfig(configName: ConfigName): RulesConfig {
  return Object.fromEntries(
    ruleRegistry.flatMap(({ name, configs }) => {
      const entry = configName === 'all' ? 'error' : configs[configName];

      return entry ? [[`valibot/${name}`, entry]] : [];
    }),
  );
}

export function getRuleNamesForConfig(configName: ConfigName): string[] {
  return ruleRegistry
    .filter(({ configs }) => configName === 'all' || configName in configs)
    .map(({ name }) => name)
    .sort();
}
