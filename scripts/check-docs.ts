import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ruleRegistry } from '../src/rules';

import { generateConfigsDoc } from './config-docs';
import { getRuleDocProblems } from './rule-doc-sections';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const docsDir = path.join(rootDir, 'docs', 'rules');
const configsDocPath = path.join(rootDir, 'docs', 'configs.md');
const configsDoc = await readFile(configsDocPath, 'utf8');

const problems: string[] = [];

for (const { name: ruleName } of ruleRegistry) {
  const docPath = path.join(docsDir, `${ruleName}.md`);
  const markdown = await readFile(docPath, 'utf8');

  for (const problem of getRuleDocProblems(markdown)) {
    problems.push(`docs/rules/${ruleName}.md: ${problem}`);
  }
}

if (problems.length > 0) {
  throw new Error(`Incomplete rule pages:\n${problems.join('\n')}`);
}

if (configsDoc !== generateConfigsDoc()) {
  throw new Error('docs/configs.md is out of date. Run pnpm docs:build.');
}
