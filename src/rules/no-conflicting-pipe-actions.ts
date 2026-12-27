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
import { isValibotCall, isValibotCallOrAsync } from '../utils/is-valibot-call';
import { getNumericLiteral } from '../utils/numeric-literal';
import { unwrapTypeExpression } from '../utils/unwrap-type-expression';

type Options = [];
type MessageIds = 'conflictingPipeActions';

type Domain = 'length' | 'size' | 'value';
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

interface ConstraintAction {
  limit: number;
  exclusive: boolean;
  name: string;
  node: TSESTree.CallExpression;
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
        const actions = getPipeActionDescriptors(node, imports, sourceCode);
        const byIndex = new Map(
          actions.map((action) => [action.actionIndex, action]),
        );
        const boundsByDomain = new Map<Domain, Bounds>();
        for (let index = 1; index < node.arguments.length; index++) {
          const action = byIndex.get(index);
          const constraint =
            action &&
            (constraints.get(action.name) ??
              (knownNumber ? numericConstraints.get(action.name) : undefined));
          if (
            !action ||
            action.node.optional ||
            (!constraint &&
              !VALUE_PRESERVING_ACTION_NAMES.has(action.name) &&
              !(knownNumber && valuePreservingNumericActions.has(action.name)))
          ) {
            boundsByDomain.clear();
            knownNumber = false;
            continue;
          }
          if (!constraint) continue;
          const limit = getNumericLiteral(
            unwrapTypeExpression(action.node.arguments[0]),
          );
          if (limit === undefined) continue;

          const [domain, bound, exclusive = false] = constraint;
          const bounds = boundsByDomain.get(domain) ?? {};
          boundsByDomain.set(domain, bounds);
          if (bounds.reported) continue;
          const current = {
            name: action.name,
            limit,
            exclusive,
            node: action.node,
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
            bounds.reported = true;
          }
        }
      },
    };
  },
});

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
