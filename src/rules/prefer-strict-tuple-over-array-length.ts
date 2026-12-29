import {
  collectValibotImports,
  createEmptyValibotImports,
  hasValibotImports,
} from '../utils/collect-valibot-imports';
import { createRule } from '../utils/create-rule';
import {
  getValibotCallName,
  getValibotCallVariant,
  isValibotCall,
  toAsyncApiName,
} from '../utils/is-valibot-call';
import { getNumericLiteral } from '../utils/numeric-literal';
import { SCALAR_SCHEMA_NAMES } from '../utils/scalar-schema-names';
import { unwrapTypeExpression } from '../utils/unwrap-type-expression';

export const preferStrictTupleOverArrayLength = createRule<
  [],
  'preferStrictTuple'
>({
  name: 'prefer-strict-tuple-over-array-length',
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Prefer a strict tuple for short, fixed-length arrays of scalar values.',
    },
    schema: [],
    messages: {
      preferStrictTuple:
        'Consider {{constructor}}() to express this fixed length of {{length}} in the inferred type.',
    },
  },
  defaultOptions: [],
  create(context) {
    let imports = createEmptyValibotImports();

    return {
      Program(node) {
        imports = collectValibotImports(node, context.sourceCode);
      },
      CallExpression(node) {
        if (
          !hasValibotImports(imports) ||
          node.optional ||
          node.arguments.length !== 2
        )
          return;
        const pipe = getValibotCallVariant(node, imports);
        if (pipe?.name !== 'pipe') return;

        const array = unwrapTypeExpression(node.arguments[0]);
        const length = unwrapTypeExpression(node.arguments[1]);
        if (
          array?.type !== 'CallExpression' ||
          array.optional ||
          array.arguments.length > 2 ||
          array.arguments.some(
            (argument) => argument.type === 'SpreadElement',
          ) ||
          length?.type !== 'CallExpression' ||
          length.optional ||
          length.arguments.length > 2 ||
          length.arguments.some(
            (argument) => argument.type === 'SpreadElement',
          ) ||
          !isValibotCall(length, imports, 'length')
        )
          return;

        const arrayVariant = getValibotCallVariant(array, imports);
        if (
          arrayVariant?.name !== 'array' ||
          (arrayVariant.isAsync && !pipe.isAsync)
        )
          return;

        const count = getNumericLiteral(
          unwrapTypeExpression(length.arguments[0]),
        );
        if (
          count === undefined ||
          !Number.isInteger(count) ||
          count < 1 ||
          count > 8
        )
          return;

        const item = unwrapTypeExpression(array.arguments[0]);
        if (
          item?.type !== 'CallExpression' ||
          item.optional ||
          item.arguments.length !== 0
        )
          return;
        const itemName = getValibotCallName(item, imports);
        if (
          !itemName ||
          !SCALAR_SCHEMA_NAMES.has(itemName) ||
          itemName === 'undefined' ||
          itemName === 'void'
        )
          return;

        context.report({
          node,
          messageId: 'preferStrictTuple',
          data: {
            constructor: toAsyncApiName('strictTuple', pipe.isAsync),
            length: String(count),
          },
        });
      },
    };
  },
});
