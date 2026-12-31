const REQUIRED_SECTIONS: readonly (readonly string[])[] = [
  ['Why'],
  ['Incorrect'],
  ['Correct'],
  ['Autofix', 'Suggestions'],
  ['Further Reading'],
];

/** Returns the problems with a rule page's section headings. */
export function getRuleDocProblems(markdown: string): string[] {
  const headings = markdown
    .replace(/^(`{3,})[^\n]*\n[\s\S]*?^\1$/gm, '')
    .split('\n')
    .filter((line) => line.startsWith('## '))
    .map((line) => line.slice(3).trim());
  const problems: string[] = [];
  let previous = -1;

  for (const names of REQUIRED_SECTIONS) {
    const label = names.join(' or ');
    const index = headings.findIndex((heading) => names.includes(heading));
    if (index === -1) {
      problems.push(`missing section: ${label}`);
      continue;
    }
    if (index < previous) problems.push(`section out of order: ${label}`);
    previous = Math.max(previous, index);
  }

  if (/\bTODO\b/.test(markdown)) problems.push('contains a TODO');
  return problems;
}
