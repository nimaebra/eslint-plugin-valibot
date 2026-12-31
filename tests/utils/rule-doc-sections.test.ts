import { describe, expect, it } from 'vitest';

import { getRuleDocProblems } from '../../scripts/rule-doc-sections';

const page = (...headings: string[]) =>
  headings.map((heading) => `## ${heading}\n\nText.\n`).join('\n');

describe('rule page sections', () => {
  it.each(['Autofix', 'Suggestions'])('accepts a page with %s', (fix) => {
    expect(
      getRuleDocProblems(
        page('Why', 'Options', 'Incorrect', 'Correct', fix, 'Further Reading'),
      ),
    ).toEqual([]);
  });

  it('reports missing sections, ignoring headings in code blocks', () => {
    expect(
      getRuleDocProblems(
        `${page('Why', 'Incorrect', 'Correct')}\n\`\`\`md\n## Autofix\n\`\`\`\n`,
      ),
    ).toEqual([
      'missing section: Autofix or Suggestions',
      'missing section: Further Reading',
    ]);
  });

  it('reports sections in the wrong order and leftover TODOs', () => {
    expect(
      getRuleDocProblems(
        `${page('Why', 'Correct', 'Incorrect', 'Autofix', 'Further Reading')}TODO`,
      ),
    ).toEqual(['section out of order: Correct', 'contains a TODO']);
  });
});
