import { formulaLines } from '../utils/formulaLines';

export function FormulaBlock({ formula }: { formula: string }) {
  return <div className="min-w-0 max-w-full space-y-2 overflow-x-auto rounded-xl border border-sky-500/25 bg-slate-950/60 p-3 font-mono text-base font-semibold leading-relaxed text-sky-300 sm:text-lg">
    {formulaLines(formula).map((line, index) => <div key={index} className="w-max min-w-full whitespace-nowrap">
      {line.split(/([\p{L}\p{N}]+(?:_[\p{L}\p{N}]+)+)/u).map((text, part) => {
        const [base, ...indexParts] = text.split('_');
        return indexParts.length > 0 && part % 2 === 1
          ? <span key={part}>{base}<sub>{indexParts.join(' ')}</sub></span>
          : text;
      })}
    </div>)}
  </div>;
}
