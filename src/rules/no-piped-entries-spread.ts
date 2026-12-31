import type { TSESTree } from '@typescript-eslint/utils';

import {
  collectValibotImports,
  createEmptyValibotImports,
  hasValibotImports,
} from '../utils/collect-valibot-imports';
import { createRule } from '../utils/create-rule';
import {
  getValibotCallName,
  getValibotCallVariant,
} from '../utils/is-valibot-call';
import { resolveLocalInitializer } from '../utils/local-initializer';
import {
  OBJECT_RESHAPE_NAMES,
  OBJECT_SCHEMA_NAMES,
} from '../utils/object-schema-names';

// Losing these does not change which values pass or what they become.
const METADATA_ACTIONS = new Set([
  'brand',
  'description',
  'examples',
  'flavor',
  'metadata',
  'readonly',
  'title',
]);

export const noPipedEntriesSpread = createRule<[], 'droppedAction'>({
  name: 'no-piped-entries-spread',
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow reusing the entries of a piped Valibot object schema, which drops its pipe actions.',
    },
    schema: [],
    messages: {
      droppedAction:
        'Reusing only the entries of this schema drops {{action}}() from its {{pipe}}(). Reuse the entries of the unpiped object and add the actions to the new schema.',
    },
  },
  defaultOptions: [],
  create(context) {
    let imports = createEmptyValibotImports();
    const sourceCode = context.sourceCode;
    // Several schemas can share one local entries object.
    const reported = new Set<TSESTree.Node>();

    return {
      Program(node) {
        imports = collectValibotImports(node, sourceCode);
      },
      CallExpression(node) {
        if (!hasValibotImports(imports)) return;
        const name = getValibotCallVariant(node, imports)?.name;
        if (!name) return;

        if (OBJECT_SCHEMA_NAMES.has(name)) {
          const entries = resolveLocalInitializer(
            node.arguments[0],
            sourceCode,
          );
          if (entries?.type !== 'ObjectExpression') {
            checkEntries(entries);
            return;
          }
          for (const property of entries.properties) {
            if (property.type === 'SpreadElement') {
              checkEntries(
                resolveLocalInitializer(property.argument, sourceCode),
              );
            }
          }
        } else if (name === 'entriesFromObjects') {
          const schemas = resolveLocalInitializer(
            node.arguments[0],
            sourceCode,
          );
          if (schemas?.type !== 'ArrayExpression') return;
          for (const schema of schemas.elements) {
            if (schema) checkSchema(schema, schema);
          }
        }
      },
    };

    function checkEntries(node: TSESTree.Node | undefined): void {
      if (
        node?.type === 'MemberExpression' &&
        !node.computed &&
        node.property.type === 'Identifier' &&
        node.property.name === 'entries'
      ) {
        checkSchema(node.object, node);
      }
    }

    function checkSchema(
      schema: TSESTree.Node,
      reportNode: TSESTree.Node,
    ): void {
      if (reported.has(reportNode)) return;
      const dropped = getDroppedAction(schema);
      if (!dropped) return;
      reported.add(reportNode);
      context.report({
        node: reportNode,
        messageId: 'droppedAction',
        data: dropped,
      });
    }

    function getDroppedAction(
      schema: TSESTree.Node,
    ): { action: string; pipe: string } | undefined {
      let dropped: { action: string; pipe: string } | undefined;
      let isPiped = false;
      const visited = new Set<TSESTree.Node>();
      let current = resolveLocalInitializer(schema, sourceCode);

      while (current?.type === 'CallExpression' && !visited.has(current)) {
        visited.add(current);
        const variant = getValibotCallVariant(current, imports);
        if (!variant) return undefined;
        if (OBJECT_SCHEMA_NAMES.has(variant.name)) return dropped;

        if (variant.name === 'pipe') {
          isPiped = true;
          for (const argument of current.arguments.slice(1)) {
            const action = getActionName(argument);
            if (action && !METADATA_ACTIONS.has(action)) {
              dropped ??= {
                action,
                pipe: variant.isAsync ? 'pipeAsync' : 'pipe',
              };
            }
          }
        } else if (!isPiped || !OBJECT_RESHAPE_NAMES.has(variant.name)) {
          // no-object-reshape-after-pipe owns reshapes of a piped object.
          return undefined;
        }
        current = resolveLocalInitializer(current.arguments[0], sourceCode);
      }
      return undefined;
    }

    // Unknown helpers may return metadata, so only Valibot actions count.
    function getActionName(node: TSESTree.Node): string | null {
      const action = resolveLocalInitializer(node, sourceCode);
      return action?.type === 'CallExpression'
        ? getValibotCallName(action, imports)
        : null;
    }
  },
});
