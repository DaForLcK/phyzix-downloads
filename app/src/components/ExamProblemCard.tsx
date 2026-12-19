import { useScrollReveal } from '../hooks/useScrollReveal';
import { copyText } from '../utils/clipboard';
import React, { useEffect, useRef, useState } from 'react';
import { ExamProblem } from '../data/examProblemsData';
import { ExamDiagram } from './diagrams/ExamDiagram';
import { FormulaBlock } from './FormulaBlock';
import {
  FileText,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Scale,
  Copy,
  Check,
} from 'lucide-react';

interface ExamProblemCardProps {
  problem: ExamProblem;
  onAskAI: (prompt: string) => void;
}

export const ExamProblemCard: React.FC<ExamProblemCardProps> = ({ problem, onAskAI }) => {
  const reveal = useScrollReveal();
  const [showFipiCriteria, setShowFipiCriteria] = useState<boolean>(false);
  const [part, setPart] = useState<'condition' | 'solution' | 'answer'>('condition');
  const [copied, setCopied] = useState<boolean>(false);
  const [copyFailed, setCopyFailed] = useState<boolean>(false);
  const copyTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
  }, []);

  const handleCopySolution = async () => {
    const textToCopy = `[Авторская задача · подготовка к ${problem.examType}]\n${problem.title}\n\nУСЛОВИЕ:\n${problem.condition}\n\nОТВЕТ: ${problem.answer}`;
    const ok = await copyText(textToCopy);
    setCopied(ok);
    setCopyFailed(!ok);
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => {
      setCopied(false);
      setCopyFailed(false);
      copyTimer.current = null;
    }, 2000);
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl backdrop-blur-sm space-y-5">
      {/* Header Badge */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold uppercase tracking-wider ${
                problem.examType === 'ЕГЭ'
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              }`}
            >
              Подготовка к {problem.examType} ({problem.grade} класс)
            </span>
            <span className="text-xs font-mono text-slate-400 font-semibold">
              Авторская задача
            </span>
          </div>
          <h3 className="text-base md:text-lg font-extrabold text-white">
            {problem.title}
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopySolution}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium inline-flex items-center gap-1.5 transition-all"
            title="Копировать условие и ответ"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400 text-xs">Скопировано</span>
              </>
            ) : copyFailed ? (
              <>
                <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
                <span className="text-rose-400 text-xs">Не удалось скопировать</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span className="text-xs hidden sm:inline">Копировать</span>
              </>
            )}
          </button>
        </div>
      </div>

      <nav aria-label="Части разбора задачи" className="flex flex-wrap gap-2">
        {([['condition', 'Условие и рисунок'], ['solution', 'Решение'], ['answer', 'Ответ и критерии']] as const).map(([id, label]) =>
          <button type="button" key={id} onClick={() => setPart(id)} aria-current={part === id ? 'step' : undefined}
            className={'phyzix-action min-h-11 rounded-xl border px-3 text-sm font-semibold ' +
              (part === id ? 'border-sky-400 bg-sky-500/20 text-sky-300' : 'border-slate-700 text-slate-300 hover:border-sky-500')}>
            {label}
          </button>)}
      </nav>

      {part === 'condition' && <div className="phyzix-panel-enter space-y-4">
      {/* Problem Condition */}
      <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
        <span className="text-[10px] uppercase font-mono font-bold text-sky-400 tracking-wider">
          Условие задачи
        </span>
        <p className="text-base text-slate-200 leading-relaxed whitespace-pre-line font-medium">
          {problem.condition}
        </p>
      </div>

      {/* Formal Header: ДАНО / СИ / НАЙТИ */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 rounded-xl bg-slate-950/90 border border-sky-500/20 font-mono text-xs">
        {/* Дано */}
        <div className="sm:col-span-5 space-y-1.5 border-b sm:border-b-0 sm:border-r border-slate-800 pb-3 sm:pb-0 sm:pr-3">
          <span className="text-[11px] font-bold text-sky-300 block mb-1">
            ДАНО:
          </span>
          {problem.given.map((item, i) => (
            <div key={i} className="text-slate-300 flex justify-between gap-2">
              <span className="text-sky-400 font-bold">{item.param}</span>
              <span>= {item.value}</span>
            </div>
          ))}
        </div>

        {/* СИ (если есть) */}
        {problem.siConversion && problem.siConversion.length > 0 ? (
          <div className="sm:col-span-4 space-y-1.5 border-b sm:border-b-0 sm:border-r border-slate-800 pb-3 sm:pb-0 sm:pr-3">
            <span className="text-[11px] font-bold text-amber-300 block mb-1">
              СИ:
            </span>
            {problem.siConversion.map((item, i) => (
              <div key={i} className="text-slate-300 flex flex-col gap-0.5">
                <span className="text-[10px] text-slate-500">{item.param} ({item.from})</span>
                <span className="text-amber-300 font-bold">= {item.to}</span>
              </div>
            ))}
          </div>
        ) : null}

        {/* Найти */}
        <div
          className={`${
            problem.siConversion && problem.siConversion.length > 0
              ? 'sm:col-span-3'
              : 'sm:col-span-7'
          } space-y-1.5`}
        >
          <span className="text-[11px] font-bold text-rose-300 block mb-1">
            НАЙТИ:
          </span>
          {problem.toFind.map((item, i) => (
            <div key={i} className="text-slate-300 flex items-center justify-between gap-1">
              <span className="text-rose-400 font-bold">{item.param}</span>
              <span className="text-[11px] text-slate-400">— ?</span>
            </div>
          ))}
        </div>
      </div>

      {/* Vector/Physical Diagram (Рисунок к задаче) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-white flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5 text-sky-400" />
            Чертеж / Схема решения по канонам экзамена
          </span>
          <span className="text-[10px] text-slate-400 font-mono">
            Оси координат • Векторы сил • Направления
          </span>
        </div>
        <ExamDiagram type={problem.diagramType} caption={problem.diagramCaption} />
      </div>

      </div>}

      {part === 'solution' && <div className="phyzix-panel-enter space-y-4">
      {/* Обоснование применимости законов (Обязательно для задач ЕГЭ №26) */}
      {problem.lawsJustification && problem.lawsJustification.length > 0 && (
        <div className="p-4 rounded-xl bg-slate-950/80 border border-indigo-500/30 space-y-2.5">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-indigo-400" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-300">
              Обоснование применимости законов (Критерий 1 ФИПИ)
            </h4>
          </div>
          <p className="text-[11px] text-slate-400">
            Официальное требование критериев ЕГЭ для получения максимального балла (выбор ИСО, модель материальной точки, условия сохранения).
          </p>
          <div className="space-y-1.5 text-base text-slate-300 leading-relaxed">
            {problem.lawsJustification.map((line, i) => (
              <div key={i} className="p-2 rounded bg-indigo-950/20 border border-indigo-900/30">
                {line}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Пошаговое решение по канонам ФИПИ */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          Пошаговое аналитическое решение (вывод в общем виде)
        </h4>

        <div className="space-y-3">
          {problem.solutionSteps.map((step) => (
            <div
              key={step.stepNumber} ref={reveal}
              className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2"
            >
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/40 text-[10px] font-bold flex items-center justify-center shrink-0">
                  {step.stepNumber}
                </span>
                <span className="text-base font-bold text-white">
                  {step.title}
                </span>
              </div>
              <p className="text-base text-slate-300 leading-relaxed">
                {step.explanation}
              </p>
              <FormulaBlock formula={step.formula} />
            </div>
          ))}
        </div>
      </div>

      {/* Числовой расчет с размерностями */}
      <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">
          Числовой расчет (подстановка данных в общем виде)
        </span>
        <FormulaBlock formula={problem.calculation} />
      </div>

      </div>}

      {part === 'answer' && <div className="phyzix-panel-enter space-y-4">
      {/* Итоговый ответ */}
      <div data-tone="answer" className="theory-callout flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center">
        <div>
          <span className="block font-mono text-xs font-bold uppercase">
            Канонический ответ:
          </span>
          <span className="font-mono text-base font-extrabold">
            ОТВЕТ: {problem.answer}
          </span>
        </div>
        <span className="text-xs italic">
          (С обязательным указанием наименования единиц физических величин)
        </span>
      </div>

      {/* Критерии ФИПИ (за что ставится 3 из 3 баллов) */}
      <div className="border-t border-slate-800 pt-3">
        <button
          onClick={() => setShowFipiCriteria(!showFipiCriteria)}
          className="w-full flex items-center justify-between text-left text-xs font-semibold text-slate-400 hover:text-slate-200 transition-all py-1"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400" />
            <span>Критерии самопроверки</span>
          </div>
          {showFipiCriteria ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </button>

        {showFipiCriteria && (
          <div className="mt-3 p-4 rounded-xl bg-amber-950/15 border border-amber-900/30 space-y-3 animate-in fade-in duration-200 text-xs">
            <div>
              <span className="font-bold text-amber-300 block mb-1">
                Критерии выставления баллов:
              </span>
              <ul className="space-y-1 list-disc list-inside text-slate-300">
                {problem.fipiCriteria.criteriaNotes.map((note, i) => (
                  <li key={i}>{note}</li>
                ))}
              </ul>
            </div>

            <div>
              <span className="font-bold text-rose-300 block mb-1">
                Типичные ошибки, ведущие к снижению баллов:
              </span>
              <ul className="space-y-1 list-disc list-inside text-slate-400">
                {problem.fipiCriteria.commonMistakes.map((mistake, i) => (
                  <li key={i}>{mistake}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
      </div>}
    </div>
  );
};
