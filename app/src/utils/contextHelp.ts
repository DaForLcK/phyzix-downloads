import { ENGINEERING_INTERACTIONS } from '../data/engineeringInteractions';
import { smartGlassPrinciple } from '../data/smartGlass';
import { ENGINEERING_ANIMATION_EFFECTS } from '../data/engineeringAnimationEffects';
import type { PracticeTask } from '../data/practiceTaskBank';
import type { EngineeringEntry } from '../data/engineeringCatalog';
import type { EngineeringModel } from '../data/engineeringModels';
import { engineeringNumber } from './engineeringNumber';
import { evaluateEngineeringModel, type EngineeringResult } from './engineeringPhysics';
import type { PracticeTutorHint } from './practiceTutor';

export function practiceHelp(task: PracticeTask, wrong: boolean, hints?: PracticeTutorHint[]) {
  const start = /закрытую пробирку с воздухом/u.test(task.condition)
    ? 'При нагревании сравните среднюю кинетическую энергию молекул до и после опыта. Затем учтите, что в закрытой жёсткой пробирке число молекул и объём остаются постоянными.'
    : task.type === 'quantitative'
    ? 'Выпишите, что дано и какую величину нужно найти. Приведите исходные данные к согласованным единицам.'
    : 'Определите, что в ситуации меняется, а что остаётся постоянным. Сформулируйте ответ и объясните его через физический закон.';
  const hint = task.hint.trim();
  return [
    { id: 'start', label: 'С чего начать?', content: start },
    ...(hint ? [{ id: 'hint', label: 'Подсказка к задаче', content: hint }] : []),
    ...(wrong ? [{
      id: 'retry', label: 'Почему ответ не принят?',
      content: hints?.length ? hints.map(({ label, hint }) => `${label}. ${hint}`).join('\n\n') : task.type === 'quantitative'
        ? `Проверьте перевод единиц, знак и округление. Введите только число или число с указанной единицей${task.unit ? ` (${task.unit})` : ''}.`
        : 'Проверьте направление изменения и условия опыта. В поле ответа введите краткий вывод без рассуждений.',
    }] : []),
  ];
}

export function deviceHelp(entry: EngineeringEntry) {
  const parts = ENGINEERING_INTERACTIONS[entry.id].parts;
  return [
    {
      id: 'parts',
      label: 'Разобрать по деталям',
      content: parts.map(part => `${part.name}. ${part.description}`).join('\n\n'),
    },
    { id: 'principle', label: 'Как это работает?', content: entry.id === 'g8-4' ? smartGlassPrinciple : entry.essence },
    { id: 'laws', label: 'Какие законы работают?', content: entry.gradeLaws.map(law => `${law.name}. ${law.connection}`).join('\n\n') },
    { id: 'connections', label: 'Где связь с другими темами?', content: entry.connections },
    { id: 'experiment', label: 'Что проверить в модели?', content: `Цель опыта. ${entry.model.condition}\nМеняйте по одному параметру и наблюдайте, какой показатель изменяется.` },
  ];
}

export function modelHelp(model: EngineeringModel, values: number[], result: EngineeringResult) {
  const valueText = (value: number, unit: string) => `${engineeringNumber(value)} ${unit}`.trim();
  const defaults = model.parameters.map(parameter => parameter.value);
  const defaultResult = evaluateEngineeringModel(model, defaults);
  const controls = model.parameters.map((parameter, index) =>
    `${parameter.label} — ${valueText(values[index], parameter.unit)}. ${ENGINEERING_ANIMATION_EFFECTS[model.kind][index]}`,
  );
  const readings = result.readings.map(({ label, value, unit }) => `${label} — ${valueText(value, unit)}`).join('\n');
  const comparisons = result.readings.flatMap(({ label, value, unit }, index) => {
    const initial = defaultResult.readings[index].value;
    if (valueText(initial, unit) === valueText(value, unit)) return [];
    return [`${label} — было ${valueText(initial, unit)}, стало ${valueText(value, unit)}.`];
  });
  return [
    { id: 'controls', label: 'Что меняют ползунки?', content: controls.join('\n\n') },
    {
      id: 'readings', label: 'Что показывают текущие настройки?',
      content: [result.explanation, result.formula, readings, result.meets ? 'Условие опыта выполнено.' : `Условие ещё не выполнено. ${model.condition}`].join('\n\n'),
    },
    {
      id: 'compare', label: 'Что изменилось?',
      content: comparisons.length ? comparisons.join('\n') : 'При текущих настройках показания совпадают с исходными с учётом точности отображения.',
    },
    {
      id: 'next', label: 'Что попробовать дальше?',
      content: result.meets
        ? 'Измените один ползунок на один шаг. Сравните показания с исходными и найдите, в каком направлении условие перестаёт выполняться.'
        : defaultResult.meets
          ? 'Сравните текущие параметры с рабочими исходными значениями. Меняйте по одному параметру и проверяйте результат.\n' +
            model.parameters.flatMap((parameter, i) => values[i] !== defaults[i]
              ? [`${parameter.label} — ${valueText(defaults[i], parameter.unit)}`] : []).join('\n')
          : `Меняйте по одному параметру и проверяйте цель опыта. ${model.condition}`,
    },
  ];
}
