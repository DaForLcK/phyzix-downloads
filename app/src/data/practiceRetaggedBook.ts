import type { PracticeAnswerPart } from './practiceEditions';
import type { SourceSolution } from './practiceMoreBookKeys';
import type { TaskType } from './practiceTaskBank';
import data from './practiceRetaggedBook.json';

type Response = [label: string, value: number, unit?: string | null, tolerance?: number] |
  [label: string, options: string[]];
type Row = [id: number, condition: string, solution: string, responses: Response[], mode: TaskType];

export const retaggedBookSolutions: SourceSolution[] = (data.solutions as Row[]).map(
  ([id, condition, solution, responses, mode]) => {
    const parts = responses.map(([label, value, unit, tolerance], index): PracticeAnswerPart => {
      if (typeof value === 'number') {
        return { label, answers: [String(value)], unit: unit ?? undefined, relativeTolerance: tolerance };
      }
      const offset = (id + index) % value.length;
      return { label, answers: [value[0]], choices: [...value.slice(offset), ...value.slice(0, offset)] };
    });
    return [id, condition, solution, parts, mode];
  },
);

export const retaggedBookLegacyTopics = data.legacy as [number, string][];
