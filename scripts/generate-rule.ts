import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const ruleName = process.argv[2];
const reservedBindingNames = new Set(
  (
    'arguments await break case catch class const continue debugger default delete do else ' +
    'enum eval export extends false finally for function if implements import in instanceof ' +
    'interface let new null package private protected public return static super switch ' +
    'this throw true try typeof var void while with yield'
  ).split(' '),
);

if (
  !ruleName ||
  !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(ruleName) ||
  reservedBindingNames.has(toCamelCase(ruleName))
) {
  throw new Error(
    'Provide a kebab-case rule name, for example: pnpm create:rule prefer-schema-name',
  );
}

const variableName = toCamelCase(ruleName);
const sourcePath = path.join(rootDir, 'src', 'rules', `${ruleName}.ts`);
const testPath = path.join(rootDir, 'tests', 'rules', `${ruleName}.test.ts`);
const docPath = path.join(rootDir, 'docs', 'rules', `${ruleName}.md`);

// Check every target before writing so a collision in tests or docs cannot
// leave a newly created source file beside an existing rule.
for (const targetPath of [sourcePath, testPath, docPath]) {
  try {
    await access(targetPath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      continue;
    }
    throw error;
  }

  throw new Error(
    `Refusing to overwrite existing file: ${path.relative(rootDir, targetPath)}`,
  );
}

// Work out every registration before writing, so an unexpected file layout
// cannot leave a half-registered rule behind.
const barrelPath = path.join(rootDir, 'src', 'rules', 'index.ts');
const registryPath = path.join(rootDir, 'src', 'rules', 'registry.ts');
const entryPath = path.join(rootDir, 'src', 'index.ts');
const importLine = `import { ${variableName} } from './${ruleName}';\n`;
const registrations: [filePath: string, content: string][] = [
  [
    barrelPath,
    await insertAfter(barrelPath, [
      ['', importLine],
      ["} from './registry';\n\nexport {\n", `  ${variableName},\n`],
    ]),
  ],
  [
    registryPath,
    await insertAfter(registryPath, [
      ["} from '../types';\n\n", importLine],
      [
        'export const ruleRegistry: RuleRegistryEntry[] = [\n',
        `  {\n    name: '${ruleName}',\n    rule: ${variableName},\n    configs: {},\n  },\n`,
      ],
    ]),
  ],
  [
    entryPath,
    await insertAfter(entryPath, [
      ["from './plugin';\nexport {\n", `  ${variableName},\n`],
    ]),
  ],
];

await mkdir(path.dirname(sourcePath), { recursive: true });
await mkdir(path.dirname(testPath), { recursive: true });
await mkdir(path.dirname(docPath), { recursive: true });

await writeFile(
  sourcePath,
  [
    'import {',
    '  collectValibotImports,',
    '  createEmptyValibotImports,',
    '  hasValibotImports,',
    "} from '../utils/collect-valibot-imports';",
    "import { createRule } from '../utils/create-rule';",
    "import { getValibotCallName } from '../utils/is-valibot-call';",
    '',
    'type Options = [];',
    "type MessageIds = 'unexpected';",
    '',
    `export const ${variableName} = createRule<Options, MessageIds>({`,
    `  name: '${ruleName}',`,
    '  meta: {',
    "    type: 'problem',",
    '    docs: {',
    `      description: 'TODO: describe ${ruleName}.',`,
    '    },',
    '    schema: [],',
    '    messages: {',
    "      unexpected: 'TODO: explain what is wrong with {{name}}().',",
    '    },',
    '  },',
    '  defaultOptions: [],',
    '  create(context) {',
    '    let imports = createEmptyValibotImports();',
    '',
    '    return {',
    '      Program(node) {',
    '        imports = collectValibotImports(node, context.sourceCode);',
    '      },',
    '      CallExpression(node) {',
    '        if (!hasValibotImports(imports)) return;',
    '        const name = getValibotCallName(node, imports);',
    "        if (name !== 'TODO') return;",
    '',
    "        context.report({ node, messageId: 'unexpected', data: { name } });",
    '      },',
    '    };',
    '  },',
    '});',
    '',
  ].join('\n'),
  { encoding: 'utf8', flag: 'wx' },
);

await writeFile(
  testPath,
  [
    "import { RuleTester } from 'eslint';",
    '',
    `import { ${variableName} } from '../../src/rules';`,
    '',
    'const ns = "import * as v from \'valibot\';\\n";',
    '',
    'const ruleTester = new RuleTester({',
    '  languageOptions: {',
    '    ecmaVersion: 2022,',
    "    sourceType: 'module',",
    '  },',
    '});',
    '',
    `ruleTester.run('${ruleName}', ${variableName} as never, {`,
    '  valid: [`${ns}v.string();`],',
    '  invalid: [',
    '    {',
    '      // TODO: replace with code that the rule should report.',
    '      code: `${ns}v.TODO();`,',
    "      errors: [{ messageId: 'unexpected', data: { name: 'TODO' } }],",
    '    },',
    '  ],',
    '});',
    '',
  ].join('\n'),
  { encoding: 'utf8', flag: 'wx' },
);

await writeFile(
  docPath,
  [
    `# valibot/${ruleName}`,
    '',
    '<!-- end auto-generated rule header -->',
    '',
    '## Why',
    '',
    `TODO: explain why ${ruleName} matters.`,
    '',
    '## Incorrect',
    '',
    '```ts',
    '// TODO: add invalid example.',
    '```',
    '',
    '## Correct',
    '',
    '```ts',
    '// TODO: add valid example.',
    '```',
    '',
    '<!-- end auto-generated rule options -->',
    '',
    '## Autofix',
    '',
    'No. TODO: explain why there is no fix.',
    '',
    '## Further Reading',
    '',
    '- [Valibot TODO() API](https://valibot.dev/api/TODO/)',
    '',
  ].join('\n'),
  { encoding: 'utf8', flag: 'wx' },
);

for (const [filePath, content] of registrations) {
  await writeFile(filePath, content, 'utf8');
}

process.stdout.write(
  [
    'Created:',
    `- ${path.relative(rootDir, sourcePath)}`,
    `- ${path.relative(rootDir, testPath)}`,
    `- ${path.relative(rootDir, docPath)}`,
    'Registered as an opt-in rule in:',
    ...registrations.map(
      ([filePath]) => `- ${path.relative(rootDir, filePath)}`,
    ),
    'Next: replace every TODO, choose presets in src/rules/registry.ts, then run pnpm build && pnpm docs:build. pnpm docs:check fails until the rule page is complete.',
  ].join('\n'),
);

async function insertAfter(
  filePath: string,
  insertions: [anchor: string, text: string][],
): Promise<string> {
  let content = await readFile(filePath, 'utf8');
  for (const [anchor, text] of insertions) {
    const index = content.indexOf(anchor);
    if (index === -1) {
      throw new Error(
        `Could not find where to register the rule in ${path.relative(rootDir, filePath)}`,
      );
    }
    const position = index + anchor.length;
    content = content.slice(0, position) + text + content.slice(position);
  }
  return content;
}

function toCamelCase(value: string): string {
  return value.replace(/-([a-z0-9])/g, (_, character: string) =>
    character.toUpperCase(),
  );
}
