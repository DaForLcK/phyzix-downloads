import { memo, useMemo } from 'react';
import type { EngineeringModel } from '../data/engineeringModels';
import { evaluateEngineeringModel, type EngineeringResult, type Reading } from '../utils/engineeringPhysics';
import { engineeringNumber } from '../utils/engineeringNumber';

interface Props {
  model: EngineeringModel;
  values: number[];
  result: EngineeringResult;
  changedIndex: number | null;
}

function visibleReadings(model: EngineeringModel, values: number[], result: EngineeringResult): Reading[] {
  if (model.kind === 'hovercraft') {
    const [pressure, lift, reserve] = result.readings;
    return [lift, { label: 'Вес судна', value: values[0] * 10, unit: lift.unit }, reserve, pressure];
  }
  return result.readings;
}

export const EngineeringIndicators = memo(function EngineeringIndicators({ model, values, result, changedIndex }: Props) {
  const { initial, scales } = useMemo(() => {
    const defaults = model.parameters.map(parameter => parameter.value);
    const initial = visibleReadings(model, defaults, evaluateEngineeringModel(model, defaults));
    const scales = new Map<string, number>();
    // Use a fixed scale per unit, so forces or lengths can be compared directly.
    for (const [a, b, c] of Array.from({ length: 27 }, (_, index) =>
      model.parameters.map((parameter, axis) =>
        [parameter.min, parameter.value, parameter.max][Math.floor(index / 3 ** axis) % 3],
      ),
    )) {
      const sample = [a, b, c];
      for (const reading of visibleReadings(model, sample, evaluateEngineeringModel(model, sample))) {
        scales.set(reading.unit, Math.max(scales.get(reading.unit) ?? 0, Math.abs(reading.value)));
      }
    }
    if (model.kind === 'hydraulic') scales.set('см', Math.max(20, scales.get('см') ?? 0));
    return { initial, scales };
  }, [model]);

  const parameter = changedIndex === null ? undefined : model.parameters[changedIndex];
  const changedValue = changedIndex === null ? undefined : values[changedIndex];

  return (
    <section aria-label="Показатели модели" className="min-w-0 space-y-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
      <h5 className="text-sm font-bold text-white">Показатели модели</h5>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
        {visibleReadings(model, values, result).map(reading => {
          const start = initial.find(item => item.label === reading.label && item.unit === reading.unit)?.value;
          const pistonStroke = model.kind === 'hydraulic' && reading.unit === 'см';
          const scale = Math.max(scales.get(reading.unit) ?? 0, Math.abs(reading.value)) || 1;
          const width = (value: number) => value === 0 ? '0%' : Math.max(1.5, Math.abs(value) / scale * 100) + '%';
          const delta = start === undefined ? 0 : reading.value - start;
          const changed = start !== undefined && Math.abs(delta) > 1e-9 * Math.max(Math.abs(start), Math.abs(reading.value), 1e-12);

          return (
            <div key={reading.label} className="min-w-0 space-y-1.5">
              <p className="text-xs leading-snug text-slate-300">{pistonStroke ? 'Расчётный ход большого поршня' : reading.label}</p>
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-mono text-base font-bold text-white">
                  {engineeringNumber(reading.value)} <span className="text-[11px] font-normal text-slate-400">{reading.unit}</span>
                </span>
                {changed && <span className="text-[11px] font-semibold text-sky-300" title="Разница с исходной настройкой">
                  {delta > 0 ? '↑ +' : '↓ '}{engineeringNumber(delta)} {reading.unit}
                </span>}
              </p>
              <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-slate-800">
                <div className={`h-full rounded-full motion-safe:transition-[width] motion-safe:duration-150 ${reading.value < 0 ? 'bg-amber-400' : 'bg-sky-500'}`} style={{ width: width(reading.value) }} />
              </div>
              {pistonStroke && (
                <div className="space-y-1">
                  <p className="text-[11px] text-slate-400">Ход малого поршня для сравнения · 20 см</p>
                  <div aria-hidden="true" className="h-1.5 rounded-full bg-slate-800">
                    <div className="h-full rounded-full bg-amber-400" style={{ width: width(20) }} />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="text-[11px] leading-relaxed text-slate-400">Стрелки показывают разницу с исходными настройками. Янтарная шкала отмечает отрицательное значение{model.kind === 'hydraulic' ? ' или ход малого поршня' : ''}.</p>
      {parameter && changedValue !== undefined && (
        <p className="border-t border-slate-800 pt-2 text-xs leading-relaxed text-slate-300">
          <span className="block text-[11px] text-slate-400">Последний ползунок</span>
          {parameter.label} · <strong className="text-sky-300">{engineeringNumber(changedValue)} {parameter.unit}</strong>
        </p>
      )}
    </section>
  );
});
