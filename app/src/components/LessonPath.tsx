import { useEffect, useRef, useState } from 'react';
import { BadgeCheck, Check, CircleHelp } from 'lucide-react';
import { correct, getSkill, type Session } from '../data/learningProgram';
import { advanceLesson, initialLessonProgress, makeLessonCards, type LessonCard } from '../data/lessonPath';
import { completeSession, type Program } from '../data/learningState';
import { card, Experiment, inputStyle, LessonExplanation, primary, secondary } from './LearningActivities';

type Exercise = Extract<LessonCard, { kind: 'exercise' }>;

function ExerciseCard({ exercise, retry, onNext }: {
  exercise: Exercise; retry: boolean; onNext: (passed: boolean) => void;
}) {
  const skill = getSkill(exercise.skill);
  const [answer, setAnswer] = useState('');
  const [checked, setChecked] = useState<boolean | null>(null);
  const [showHint, setShowHint] = useState(false);
  const { question } = exercise;

  function check() {
    if (answer.trim()) setChecked(correct(answer, question));
  }

  return <form className="space-y-4" onSubmit={event => {
    event.preventDefault();
    if (checked === null) check();
    else onNext(checked);
  }}>
    {exercise.choices && <p className="text-slate-400">{skill.case}</p>}
    {exercise.choices
      ? <div role="radiogroup" aria-labelledby="lesson-card-title" className="space-y-2">
          {exercise.choices.map(option => <label key={option} className={
            'flex min-h-14 items-center gap-3 rounded-xl border p-3.5 text-slate-100 ' +
            (answer === option ? 'border-sky-500 bg-sky-500/10' : 'border-slate-700') +
            (checked === null ? ' cursor-pointer hover:border-sky-500/60' : '')
          }>
            <input type="radio" name="forecast" checked={answer === option} disabled={checked !== null}
              onChange={() => setAnswer(option)} className="size-4 shrink-0 accent-sky-500" />
            <span>{option}</span>
          </label>)}
        </div>
      : <label className="block space-y-2">
          <span className="font-semibold text-slate-200">{question.unit ? 'Ответ в ' + question.unit : 'Твой ответ'}</span>
          <input className={inputStyle} value={answer} maxLength={100} readOnly={checked !== null}
            autoComplete="off" onChange={event => setAnswer(event.target.value)} />
        </label>}
    {(showHint || retry) && checked === null && <p className="text-slate-200">{skill.hint}</p>}
    {checked !== null && <div role="status" className={'space-y-1 rounded-xl border-l-4 p-4 ' +
      (checked ? 'border-emerald-500 bg-emerald-500/10' : 'border-rose-500 bg-rose-500/10')}>
      <p className="font-bold text-white">{checked ? 'Верно!' : 'Пока неверно'}</p>
      <p className="text-slate-200">{question.explain}</p>
      {!checked && <p className="text-sm text-slate-400">{retry ? 'Попробуешь ещё раз на повторении.' : 'Это задание вернётся в конце урока.'}</p>}
    </div>}
    <div className="flex flex-wrap gap-2 border-t border-slate-800 pt-4">
      <button className={primary} type="submit" disabled={checked === null && !answer.trim()}>
        {checked === null ? 'Проверить' : 'Продолжить'}
      </button>
      {checked === null && <>
        {!exercise.choices && !retry && <button className={secondary} type="button" onClick={() => setShowHint(!showHint)}>
          <CircleHelp className="mr-1 inline size-4" aria-hidden="true" />{showHint ? 'Скрыть подсказку' : 'Подсказка'}
        </button>}
        <button className={secondary} type="button" onClick={() => setChecked(false)}>Не знаю</button>
      </>}
    </div>
  </form>;
}

export default function LessonPath({ session, program, busy, save }: {
  session: Session; program: Program; busy: boolean; save: (program: Program) => Promise<boolean>;
}) {
  const [progress, setProgress] = useState(initialLessonProgress);
  const heading = useRef<HTMLHeadingElement>(null);
  const cards = makeLessonCards(session, program);
  const retry = progress.position >= cards.length;
  const current = cards[retry ? progress.pending[0] : progress.position];
  const exerciseCount = cards.filter(entry => entry.kind === 'exercise').length;
  const missed = progress.firstMisses.length;
  const completed = progress.position + missed - progress.pending.length;
  const total = cards.length + missed;

  useEffect(() => {
    if (progress.position > 0) heading.current?.focus();
  }, [progress.position, progress.repeats]);

  function goNext(passed = true) {
    setProgress(previous => advanceLesson(previous, cards.length, passed));
  }

  async function finish() {
    const mistakes = [...new Set(progress.firstMisses.map(index => cards[index].skill))];
    const reminders = { ...program.reminders };
    cards.filter(entry => entry.kind === 'exercise').forEach(entry => {
      reminders[entry.skill] = mistakes.includes(entry.skill) ? 0 : 1;
    });
    const record = { score: exerciseCount - missed, total: exerciseCount, mistakes };
    await save(completeSession({
      ...program, reminders,
      priorReviewed: program.priorReviewed || session.id === 'lever',
      record: { ...program.record, [session.id]: record },
    }));
  }

  return <section className={card + ' mx-auto max-w-2xl'} aria-labelledby="lesson-card-title">
    <div className="mb-5">
      <p className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-sm font-semibold text-slate-400">
        <span>{getSkill(session.id).title}</span>
        <span>{!current ? 'Итог урока' : retry ? 'Повторение · осталось ' + progress.pending.length : 'Шаг ' + (progress.position + 1) + ' из ' + cards.length}</span>
      </p>
      <div className="h-2 overflow-hidden rounded-full bg-slate-800" role="progressbar" aria-label="Прогресс урока"
        aria-valuemin={0} aria-valuemax={total} aria-valuenow={completed}>
        <div className="h-full rounded-full bg-sky-500 motion-safe:transition-[width]" style={{ width: (100 * completed / total) + '%' }} />
      </div>
    </div>

    {current?.kind === 'exercise' && !retry && <p className="mb-2 text-sm font-semibold text-sky-300">{current.label}</p>}
    <h2 id="lesson-card-title" ref={heading} tabIndex={-1} className="mb-4 text-xl font-bold text-white focus:outline-none sm:text-2xl">
      {current?.kind === 'exercise' ? current.question.prompt : current ? 'Проверь на модели' : 'Урок пройден'}
    </h2>

    {current?.kind === 'exercise' && <ExerciseCard key={progress.position + ':' + progress.repeats}
      exercise={current} retry={retry} onNext={goNext} />}
    {current?.kind === 'experiment' && <>
      <Experiment id={current.skill} />
      <LessonExplanation id={current.skill} pace={program.pace} />
      <button className={primary + ' mt-5'} type="button" onClick={() => goNext()}>Продолжить</button>
    </>}
    {!current && <>
      <div className="mb-5 grid gap-2 rounded-xl border border-sky-500/40 p-4 text-slate-200">
        <p><BadgeCheck className="mr-2 inline size-5 text-emerald-500" aria-hidden="true" />Верно с первой попытки · {exerciseCount - missed} из {exerciseCount}</p>
        {missed > 0 && <p><Check className="mr-2 inline size-5 text-emerald-500" aria-hidden="true" />Исправлено заданий · {missed}</p>}
      </div>
      <button className={primary} type="button" disabled={busy} onClick={() => { void finish(); }}>Завершить урок</button>
    </>}
  </section>;
}

