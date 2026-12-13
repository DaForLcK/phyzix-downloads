import data from './practiceSchoolBook.json';
import type { PracticeAnswerPart, PracticeEdition } from './practiceEditions';

type SchoolAnswer = [label: string, value: string[]] |
  [label: string, value: number, unit: string | null, relativeTolerance: number];
type SchoolProblem = [id: string, condition: string, solution: string, answers: SchoolAnswer[]];

const examples: PracticeEdition['examples'] = {
  sport: 'Найдите спортивный пример, в котором работает тот же физический принцип.',
  tech: 'Объясните, как этот принцип используют в приборе или конструкции.',
  safety: 'Проверьте, при каких допущениях вывод сохраняется.',
  life: 'Придумайте наблюдение, по которому можно проверить объяснение.',
};

export const schoolBookEditions: Record<string, PracticeEdition> = {};
export const schoolBookAnswers: Record<string, PracticeAnswerPart[]> = {};

for (const [id, condition, solution, answers] of data as SchoolProblem[]) {
  schoolBookEditions[id] = { condition, solution, examples };
  const taskNumber = Number(id.slice(-1));
  schoolBookAnswers[id] = answers.map(([label, value, unit, relativeTolerance], index) => {
    if (typeof value === 'number') {
      return { label, answers: [String(value)], unit: unit ?? undefined, relativeTolerance };
    }
    const offset = (taskNumber + index) % value.length;
    const choices = [...value.slice(offset), ...value.slice(0, offset)];
    return { label, answers: [value[0]], choices };
  });
}
