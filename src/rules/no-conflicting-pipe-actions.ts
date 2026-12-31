import type { TSESLint, TSESTree } from '@typescript-eslint/utils';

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
  isValibotCallOrAsync,
} from '../utils/is-valibot-call';
import { resolveLocalInitializer } from '../utils/local-initializer';
import { getNumericLiteral } from '../utils/numeric-literal';
import { isGlobalReference } from '../utils/referenced-variable';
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
  | 'codePoints'
  | 'words';
type Bound = 'min' | 'max' | 'exact' | 'not';
type Constraint = [domain: Domain, bound: Bound, exclusive?: boolean];

const constraints = new Map<string, Constraint>([
  ['minLength', ['length', 'min']],
  ['maxLength', ['length', 'max']],
  ['length', ['length', 'exact']],
  ['notLength', ['length', 'not']],
  ['minSize', ['size', 'min']],
  ['maxSize', ['size', 'max']],
  ['size', ['size', 'exact']],
  ['notSize', ['size', 'not']],
  ['minValue', ['value', 'min']],
  ['maxValue', ['value', 'max']],
  ['minEntries', ['entries', 'min']],
  ['maxEntries', ['entries', 'max']],
  ['entries', ['entries', 'exact']],
  ['notEntries', ['entries', 'not']],
  ['minBytes', ['bytes', 'min']],
  ['maxBytes', ['bytes', 'max']],
  ['bytes', ['bytes', 'exact']],
  ['notBytes', ['bytes', 'not']],
  ['minGraphemes', ['graphemes', 'min']],
  ['maxGraphemes', ['graphemes', 'max']],
  ['graphemes', ['graphemes', 'exact']],
  ['notGraphemes', ['graphemes', 'not']],
  ['minCodePoints', ['codePoints', 'min']],
  ['maxCodePoints', ['codePoints', 'max']],
  ['codePoints', ['codePoints', 'exact']],
  ['notCodePoints', ['codePoints', 'not']],
  ['minWords', ['words', 'min']],
  ['maxWords', ['words', 'max']],
  ['words', ['words', 'exact']],
  ['notWords', ['words', 'not']],
]);

const ORDERED_VALUE_SCHEMAS = new Set(['bigint', 'date', 'number']);

const orderedValueConstraints = new Map<string, Constraint>([
  ['value', ['value', 'exact']],
  ['notValue', ['value', 'not']],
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

interface Limit {
  /** Limits are only comparable when their kinds match. */
  kind: 'bigint' | 'date' | 'number';
  value: bigint | number;
  text: string;
}

interface ConstraintAction {
  limit: Limit['value'];
  text: string;
  exclusive: boolean;
  name: string;
  node: TSESTree.CallExpression;
  zeroArg?: boolean;
}

interface Bounds {
  min?: ConstraintAction;
  max?: ConstraintAction;
  exact?: ConstraintAction;
  excluded: Map<Limit['value'], ConstraintAction>;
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
        const headVariant =
          head?.type === 'CallExpression' && !head.optional
            ? getValibotCallVariant(head, imports)
            : null;
        let knownOrderedValue =
          headVariant !== null &&
          !headVariant.isAsync &&
          ORDERED_VALUE_SCHEMAS.has(headVariant.name);
        let knownLengthBearing =
          headVariant !== null && LENGTH_BEARING_SCHEMAS.has(headVariant.name);

        const actions = getPipeActionDescriptors(node, imports, sourceCode);
        const byIndex = new Map(
          actions.map((action) => [action.actionIndex, action]),
        );
        const boundsByDomain = new Map<string, Bounds>();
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
              (knownOrderedValue
                ? orderedValueConstraints.get(action.name)
                : undefined));

          if (
            !action ||
            action.node.optional ||
            (!constraint &&
              !isLengthZeroArg &&
              !VALUE_PRESERVING_ACTION_NAMES.has(action.name) &&
              !extraValuePreservingActions.has(action.name) &&
              !(
                knownOrderedValue &&
                valuePreservingNumericActions.has(action.name)
              ))
          ) {
            boundsByDomain.clear();
            knownOrderedValue = false;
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
          let locale = '';
          let bound: Bound;
          let exclusive = false;
          let limit: Limit | undefined;
          let zeroArg = false;

          if (isLengthZeroArg) {
            domain = 'length';
            if (action.name === 'empty') {
              bound = 'exact';
              limit = { kind: 'number', value: 0, text: '' };
            } else {
              bound = 'min';
              limit = { kind: 'number', value: 1, text: '' };
            }
            zeroArg = true;
          } else if (constraint) {
            [domain, bound, exclusive = false] = constraint;
            const [first, second] = action.node.arguments;
            if (domain === 'words') {
              const localeNode = resolveLocalInitializer(first, sourceCode);
              if (
                localeNode?.type !== 'Literal' ||
                typeof localeNode.value !== 'string'
              )
                continue;
              locale = localeNode.value;
            }
            limit = getLimit(domain === 'words' ? second : first, sourceCode);
          } else {
            continue;
          }

          if (limit === undefined) continue;

          const key = [domain, limit.kind, locale].join(':');
          const bounds: Bounds = boundsByDomain.get(key) ?? {
            excluded: new Map(),
          };
          boundsByDomain.set(key, bounds);
          if (bounds.reported) continue;
          const current: ConstraintAction = {
            name: action.name,
            limit: limit.value,
            text: locale ? `'${locale}', ${limit.text}` : limit.text,
            exclusive,
            node: action.node,
            zeroArg,
          };
          if (bound === 'not') bounds.excluded.set(current.limit, current);
          if (bound === 'exact') bounds.exact ??= current;
          if (
            (bound === 'min' || bound === 'exact') &&
            isTighterBound(current, bounds.min, 'min')
          )
            bounds.min = current;
          if (
            (bound === 'max' || bound === 'exact') &&
            isTighterBound(current, bounds.max, 'max')
          )
            bounds.max = current;
          const { min, max, exact } = bounds;
          const excluded = exact && bounds.excluded.get(exact.limit);
          const conflict: [ConstraintAction, ConstraintAction] | undefined =
            min &&
            max &&
            (min.limit > max.limit ||
              (min.limit === max.limit && (min.exclusive || max.exclusive)))
              ? [min, max]
              : exact && excluded
                ? [exact, excluded]
                : undefined;
          if (conflict) {
            const [first, second] = conflict;
            if (first.zeroArg || second.zeroArg) {
              context.report({
                node: second.node,
                messageId: 'conflictingPipeActionPair',
                data: {
                  firstAction: formatConstraintAction(first),
                  secondAction: formatConstraintAction(second),
                },
              });
            } else {
              context.report({
                node: second.node,
                messageId: 'conflictingPipeActions',
                data: {
                  firstAction: first.name,
                  firstValue: first.text,
                  secondAction: second.name,
                  secondValue: second.text,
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

// Date-only strings and strings with an explicit offset denote the same instant
// in every time zone. Other formats depend on the machine that parses them.
const PORTABLE_ISO_DATE =
  /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2}))?$/;

function getLimit(
  node: TSESTree.Node | undefined,
  sourceCode: Readonly<TSESLint.SourceCode>,
): Limit | undefined {
  // Read dates only inline: a date in a variable can be mutated.
  const inline = unwrapTypeExpression(node);
  if (
    inline?.type === 'NewExpression' &&
    inline.arguments.length === 1 &&
    isGlobalReference(sourceCode, inline.callee, 'Date')
  ) {
    const [argument] = inline.arguments;
    if (
      argument.type !== 'Literal' ||
      typeof argument.value !== 'string' ||
      !PORTABLE_ISO_DATE.test(argument.value)
    )
      return undefined;
    const value = Date.parse(argument.value);
    return Number.isNaN(value)
      ? undefined
      : { kind: 'date', value, text: `new Date('${argument.value}')` };
  }

  const resolved = resolveLocalInitializer(node, sourceCode);
  const number = getNumericLiteral(resolved);
  if (number !== undefined)
    return { kind: 'number', value: number, text: String(number) };

  const negative =
    resolved?.type === 'UnaryExpression' && resolved.operator === '-';
  const literal = negative ? resolved.argument : resolved;
  if (literal?.type === 'Literal' && typeof literal.value === 'bigint') {
    const value = negative ? -literal.value : literal.value;
    return { kind: 'bigint', value, text: `${value}n` };
  }
  return undefined;
}

function formatConstraintAction(action: ConstraintAction): string {
  return action.zeroArg ? `${action.name}()` : `${action.name}(${action.text})`;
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
