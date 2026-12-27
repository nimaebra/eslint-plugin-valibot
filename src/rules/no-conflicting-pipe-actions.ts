import type { TSESTree } from '@typescript-eslint/utils';

import { createRule } from '../utils/create-rule';
import {
  collectValibotImports,
  createEmptyValibotImports,
  hasValibotImports,
} from '../utils/collect-valibot-imports';
import {
  getPipeActionDescriptors,
  VALUE_PRESERVING_ACTION_NAMES,
} from '../utils/pipe-analysis';
import {
  getValibotCallVariant,
  isValibotCall,
  isValibotCallOrAsync,
} from '../utils/is-valibot-call';
import { getNumericLiteral } from '../utils/numeric-literal';
import { unwrapTypeExpression } from '../utils/unwrap-type-expression';

type Options = [];
type MessageIds = 'conflictingPipeActions' | 'conflictingPipeActionPair';

type Domain =
  | 'length'
  | 'size'
  | 'value'
  | 'entries'
  | 'bytes'
  | 'graphemes'
  | 'codePoints';
type Bound = 'min' | 'max' | 'exact';
type Constraint = [domain: Domain, bound: Bound, exclusive?: boolean];

const constraints = new Map<string, Constraint>([
  ['minLength', ['length', 'min']],
  ['maxLength', ['length', 'max']],
  ['length', ['length', 'exact']],
  ['minSize', ['size', 'min']],
  ['maxSize', ['size', 'max']],
  ['size', ['size', 'exact']],
  ['minValue', ['value', 'min']],
  ['maxValue', ['value', 'max']],
  ['minEntries', ['entries', 'min']],
  ['maxEntries', ['entries', 'max']],
  ['entries', ['entries', 'exact']],
  ['minBytes', ['bytes', 'min']],
  ['maxBytes', ['bytes', 'max']],
  ['bytes', ['bytes', 'exact']],
  ['minGraphemes', ['graphemes', 'min']],
  ['maxGraphemes', ['graphemes', 'max']],
  ['graphemes', ['graphemes', 'exact']],
  ['minCodePoints', ['codePoints', 'min']],
  ['maxCodePoints', ['codePoints', 'max']],
  ['codePoints', ['codePoints', 'exact']],
]);

const numericConstraints = new Map<string, Constraint>([
  ['value', ['value', 'exact']],
  ['gtValue', ['value', 'min', true]],
  ['ltValue', ['value', 'max', true]],
]);

const valuePreservingNumericActions = new Set([
  'finite',
  'integer',
  'multipleOf',
  'safeInteger',
]);

// Local to this rule so shared VALUE_PRESERVING_ACTION_NAMES stays safe for
// no-length-check-before-trim reorder suggestions.
const extraValuePreservingActions = new Set([
  'empty',
  'nonEmpty',
  'notBytes',
  'notCodePoints',
  'notEntries',
  'notGraphemes',
  'notLength',
  'notSize',
  'notWords',
  'trimmed',
  'nonTrimmed',
]);

const LENGTH_BEARING_SCHEMAS = new Set([
  'string',
  'array',
  'tuple',
  'strictTuple',
  'looseTuple',
  'tupleWithRest',
]);

interface ConstraintAction {
  limit: number;
  exclusive: boolean;
  name: string;
  node: TSESTree.CallExpression;
  zeroArg?: boolean;
}

interface Bounds {
  min?: ConstraintAction;
  max?: ConstraintAction;
  reported?: boolean;
}

export const noConflictingPipeActions = createRule<Options, MessageIds>({
  name: 'no-conflicting-pipe-actions',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow contradictory Valibot pipe actions in the same pipe() call.',
    },
    schema: [],
    messages: {
      conflictingPipeActions:
        '{{firstAction}}({{firstValue}}) conflicts with {{secondAction}}({{secondValue}}) in the same pipe().',
      conflictingPipeActionPair:
        '{{firstAction}} conflicts with {{secondAction}} in the same pipe().',
    },
  },
  defaultOptions: [],
  create(context) {
    let imports = createEmptyValibotImports();
    const sourceCode = context.sourceCode;

    return {
      Program(node) {
        imports = collectValibotImports(node, context.sourceCode);
      },
      CallExpression(node) {
        if (
          !hasValibotImports(imports) ||
          !isValibotCallOrAsync(node, imports, 'pipe')
        ) {
          return;
        }

        const head = unwrapTypeExpression(node.arguments[0]);
        let knownNumber =
          head?.type === 'CallExpression' &&
          !head.optional &&
          isValibotCall(head, imports, 'number');
        const headVariant =
          head?.type === 'CallExpression' && !head.optional
            ? getValibotCallVariant(head, imports)
            : null;
        let knownLengthBearing =
          headVariant !== null && LENGTH_BEARING_SCHEMAS.has(headVariant.name);

        const actions = getPipeActionDescriptors(node, imports, sourceCode);
        const byIndex = new Map(
          actions.map((action) => [action.actionIndex, action]),
        );
        const boundsByDomain = new Map<Domain, Bounds>();
        let seenTrimmed: TSESTree.CallExpression | undefined;
        let seenNonTrimmed: TSESTree.CallExpression | undefined;
        let trimConflictReported = false;

        for (let index = 1; index < node.arguments.length; index++) {
          const action = byIndex.get(index);
          const isLengthZeroArg =
            knownLengthBearing &&
            action !== undefined &&
            (action.name === 'empty' || action.name === 'nonEmpty');
          const constraint =
            action &&
            (constraints.get(action.name) ??
              (knownNumber ? numericConstraints.get(action.name) : undefined));

          if (
            !action ||
            action.node.optional ||
            (!constraint &&
              !isLengthZeroArg &&
              !VALUE_PRESERVING_ACTION_NAMES.has(action.name) &&
              !extraValuePreservingActions.has(action.name) &&
              !(knownNumber && valuePreservingNumericActions.has(action.name)))
          ) {
            boundsByDomain.clear();
            knownNumber = false;
            knownLengthBearing = false;
            seenTrimmed = undefined;
            seenNonTrimmed = undefined;
            trimConflictReported = false;
            continue;
          }

          if (action.name === 'trimmed' || action.name === 'nonTrimmed') {
            if (action.name === 'trimmed') {
              seenTrimmed ??= action.node;
            } else {
              seenNonTrimmed ??= action.node;
            }
            if (seenTrimmed && seenNonTrimmed && !trimConflictReported) {
              const firstAction =
                action.name === 'trimmed' ? 'nonTrimmed()' : 'trimmed()';
              const secondAction = `${action.name}()`;
              context.report({
                node: action.node,
                messageId: 'conflictingPipeActionPair',
                data: { firstAction, secondAction },
              });
              trimConflictReported = true;
            }
            continue;
          }

          let domain: Domain;
          let bound: Bound;
          let exclusive = false;
          let limit: number | undefined;
          let zeroArg = false;

          if (isLengthZeroArg) {
            domain = 'length';
            if (action.name === 'empty') {
              bound = 'exact';
              limit = 0;
            } else {
              bound = 'min';
              limit = 1;
            }
            zeroArg = true;
          } else if (constraint) {
            [domain, bound, exclusive = false] = constraint;
            limit = getNumericLiteral(
              unwrapTypeExpression(action.node.arguments[0]),
            );
          } else {
            continue;
          }

          if (limit === undefined) continue;

          const bounds = boundsByDomain.get(domain) ?? {};
          boundsByDomain.set(domain, bounds);
          if (bounds.reported) continue;
          const current: ConstraintAction = {
            name: action.name,
            limit,
            exclusive,
            node: action.node,
            zeroArg,
          };
          if (bound !== 'max' && isTighterBound(current, bounds.min, 'min'))
            bounds.min = current;
          if (bound !== 'min' && isTighterBound(current, bounds.max, 'max'))
            bounds.max = current;
          const { min, max } = bounds;
          if (
            min &&
            max &&
            (min.limit > max.limit ||
              (min.limit === max.limit && (min.exclusive || max.exclusive)))
          ) {
            if (min.zeroArg || max.zeroArg) {
              context.report({
                node: max.node,
                messageId: 'conflictingPipeActionPair',
                data: {
                  firstAction: formatConstraintAction(min),
                  secondAction: formatConstraintAction(max),
                },
              });
            } else {
              context.report({
                node: max.node,
                messageId: 'conflictingPipeActions',
                data: {
                  firstAction: min.name,
                  firstValue: String(min.limit),
                  secondAction: max.name,
                  secondValue: String(max.limit),
                },
              });
            }
            bounds.reported = true;
          }
        }
      },
    };
  },
});

function formatConstraintAction(action: ConstraintAction): string {
  return action.zeroArg
    ? `${action.name}()`
    : `${action.name}(${action.limit})`;
}

function isTighterBound(
  current: ConstraintAction,
  previous: ConstraintAction | undefined,
  bound: 'min' | 'max',
): boolean {
  if (!previous) return true;
  if (current.limit === previous.limit)
    return current.exclusive && !previous.exclusive;
  return bound === 'min'
    ? current.limit > previous.limit
    : current.limit < previous.limit;
}
