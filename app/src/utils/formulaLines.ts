export function formulaLines(formula: string): string[] {
  const lines: string[] = [];
  let start = 0;
  let depth = 0;

  for (let index = 0; index < formula.length; index += 1) {
    const character = formula[index];
    if ('([{'.includes(character)) depth += 1;
    if (')]}'.includes(character)) depth = Math.max(0, depth - 1);
    const decimalComma = character === ',' && /\d/.test(formula[index - 1] ?? '') &&
      /\d/.test(formula[index + 1] ?? '');
    const columnSeparator = character === '|' && formula.slice(index - 2, index) === '  ' && formula.slice(index + 1, index + 3) === '  ';
    if (character === '\n' || (depth === 0 && (columnSeparator || (!decimalComma && ',;'.includes(character))))) {
      lines.push(formula.slice(start, index).trim());
      start = index + 1;
    }
  }

  lines.push(formula.slice(start).trim());
  return lines.filter(Boolean);
}
