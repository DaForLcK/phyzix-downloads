import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { getSkill, type QuizItem } from '../data/learningProgram';
import { checkQuiz, type Program } from '../data/learningState';

export const card = 'rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-7';
export const primary = 'phyzix-action rounded-xl bg-sky-600 px-4 py-2.5 font-semibold text-white hover:bg-sky-500 disabled:opacity-50';
export const secondary = 'phyzix-action rounded-xl border border-slate-700 px-4 py-2.5 font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-50';
export const inputStyle = 'w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-slate-100 focus:border-sky-400 focus:outline-none';

export function Quiz({ items, submitLabel, busy, onSubmit }: {
  items: QuizItem[];
  submitLabel: string;
  busy?: boolean;
  onSubmit: (results: boolean[]) => void | Promise<void>;
}) {
  const [answers, setAnswers] = useState<string[]>(() => items.map(() => ''));
  return <form className="space-y-4" onSubmit={event => {
    event.preventDefault();
    void onSubmit(checkQuiz(items, answers));
  }}>
    {items.map(({ skill, question }, index) => <label key={question.prompt} className="block space-y-2">
      <span className="block text-slate-200">{items.length > 4 ? getSkill(skill).title + ' · ' : ''}{question.prompt}</span>
      <input className={inputStyle} value={answers[index]} maxLength={100} required autoComplete="off"
        placeholder="Введи ответ" onChange={event => setAnswers(answers.map((value, i) => i === index ? event.target.value : value))} />
    </label>)}
    <button type="submit" className={primary} disabled={busy || answers.some(value => !value.trim())}>{submitLabel}</button>
  </form>;
}


export function Experiment({ id, showModelLink = true }: { id: string; showModelLink?: boolean }) {
  const skill = getSkill(id);
  const [position, setPosition] = useState(1);
  return <>
    <div className="space-y-3 rounded-xl border border-sky-700/50 bg-sky-950/30 p-4">
      <label className="block font-semibold text-sky-200">
        <SlidersHorizontal className="mr-2 inline size-4" aria-hidden="true" />
        {skill.label} · {skill.values[position]}
        <input type="range" min={0} max={2} step={1} value={position} aria-valuetext={String(skill.values[position])}
          onChange={event => setPosition(Number(event.target.value))} className="mt-3 block w-full accent-sky-400" />
      </label>
      <output className="block text-slate-100" aria-live="polite">{skill.observe(skill.values[position])}</output>
    </div>
    {showModelLink && <a className="mt-4 inline-block font-semibold text-sky-300 underline underline-offset-4" href={skill.link}
      target="_blank" rel="noopener noreferrer">{skill.linkLabel}<span className="sr-only"> в новой вкладке</span></a>}
  </>;
}

export function LessonExplanation({ id, pace }: { id: string; pace: Program['pace'] }) {
  const { steps } = getSkill(id);
  const visible = pace === 'step' ? steps.length : pace === 'steady' ? 2 : 1;
  return <div className="mt-4 space-y-2 text-slate-200">
    {steps.slice(0, visible).map(step => <p key={step}>{step}</p>)}
    {visible < steps.length && <details>
      <summary className="cursor-pointer font-semibold text-sky-300">Полное объяснение</summary>
      {steps.slice(visible).map(step => <p key={step} className="mt-2">{step}</p>)}
    </details>}
  </div>;
}

export function LessonReview({ id, program }: { id: string; program: Program }) {
  const skill = getSkill(id);
  return <section className={card}>
    <h2 className="mb-3 text-xl font-bold text-white">{skill.title}</h2>
    <p className="mb-4 text-slate-200">{skill.case}</p>
    <Experiment id={id} />
    <LessonExplanation id={id} pace={program.pace} />
  </section>;
}
