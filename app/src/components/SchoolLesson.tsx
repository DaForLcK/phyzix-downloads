import { useEffect, useRef, useState } from 'react';
import { type SchoolLesson, type SchoolQuestion, type SchoolStep, lessonChoice, schoolReview } from '../data/schoolCourse';
import { advanceSchoolStep, withLessonIdea, type SchoolProgram } from '../data/schoolProgress';
import { correct } from '../data/learningProgram';
import { card, Experiment, inputStyle, primary, secondary } from './LearningActivities';
import { LessonConnections } from './StudyConnections';

import { BookmarkButton, type BookmarkActions } from './SchoolNotebook';
import { formulaBookmark, lessonFormulas, questionBookmark, topicBookmark } from '../data/schoolNotebook';

export type SaveSchoolProgress = (program: SchoolProgram) => Promise<boolean>;

function draftFromSession(key: string | undefined, fallback = '') {
  try { return key ? sessionStorage.getItem(key) ?? fallback : fallback; } catch { return fallback; }
}

function keepDraft(key: string | undefined, value: string) {
  try { if (key) sessionStorage.setItem(key, value); } catch { /* Lesson progress is still saved as steps are completed. */ }
}

export function SchoolAnswer({ item, busy, onAnswer, marked = false, number, draftKey }: {
  item: SchoolQuestion; busy: boolean; onAnswer: (answer: string, value: boolean) => Promise<void>;
  marked?: boolean; number?: string; draftKey?: string;
}) {
  const [value, setValue] = useState(() => draftFromSession(draftKey).slice(0, 100));
  const [wrong, setWrong] = useState(false);
  return <form className="space-y-3" onSubmit={event => {
    event.preventDefault();
    if (!value.trim() || busy) return;
    const accepted = correct(value, item.question);
    if (marked) setWrong(!accepted);
    void onAnswer(value.trim(), accepted);
  }}>
    {number && <p className="text-sm text-slate-400">{number}</p>}
    <label className="block space-y-3">
      <span className="block font-semibold text-slate-100">{item.question.prompt}</span>
      <input className={inputStyle} value={value} onChange={event => {
        setValue(event.target.value); keepDraft(draftKey, event.target.value); setWrong(false);
      }}
        maxLength={100} required autoComplete="off" placeholder={item.question.unit ? 'Ответ в ' + item.question.unit : 'Введи ответ'} />
    </label>
    <button className={primary} type="submit" disabled={busy || !value.trim()}>{marked ? 'Проверить ответ' : 'Ответить'}</button>
    {wrong && <p role="status" className="text-rose-300">{item.question.unit
      ? 'Проверь значение и единицу измерения, затем попробуй ещё раз.'
      : 'Ответ пока не совпал. Введи название явления или короткий ответ без лишних пояснений.'}</p>}
  </form>;
}

export function SchoolExplanation({ lesson, bookmarks }: { lesson: SchoolLesson; bookmarks?: BookmarkActions }) {
  return <div className="space-y-4">
    <p className="leading-relaxed text-slate-200">{lesson.theory}</p>
    {bookmarks && lessonFormulas(lesson.id).length > 0 && <div className="flex flex-wrap gap-2" role="group" aria-label="Формулы урока">
      {lessonFormulas(lesson.id).map((formula, index) => <BookmarkButton
        key={index} id={formulaBookmark(lesson.id, index)} label={formula} title={formula} actions={bookmarks} />)}
    </div>}
    {lesson.experiment && <Experiment id={lesson.experiment} showModelLink={false} />}
  </div>;
}

export default function SchoolLessonView({ step, program, save, busy, reader, bookmarks }: {
  step: Extract<SchoolStep, { kind: 'lesson' }>; program: SchoolProgram; save: SaveSchoolProgress; busy: boolean; reader: string; bookmarks: BookmarkActions;
}) {
  const { lesson, theme } = step;
  const progress = program.lesson;
  const storage = 'phyzix-lesson-draft:' + reader + ':' + lesson.id + ':';
  const [draft, setDraft] = useState(() => draftFromSession(storage + 'idea', progress.draft).slice(0, 600));
  const attemptedDraft = useRef<string | null>(null);
  const [showTheory, setShowTheory] = useState(false);
  const known = [...new Set(Object.values(program.records).flatMap(result => result.mistakes))];
  const review = schoolReview(program.grade, theme, lesson, known);
  const practice = lessonChoice(lesson, program.pace, program.goal);
  const stage = progress.stage === 'review' && review.length === 0 ? 'problem' : progress.stage;
  const update = (patch: Partial<SchoolProgram['lesson']>) => save({ ...program, lesson: { ...progress, ...patch } });

  useEffect(() => {
    const idea = draft.trim();
    if (busy || stage !== 'problem' || !idea || idea === progress.draft || idea === attemptedDraft.current) return;
    const timer = window.setTimeout(() => {
      attemptedDraft.current = idea;
      void save(withLessonIdea(program, lesson.id, idea, 'problem'));
    }, 750);
    return () => window.clearTimeout(timer);
  }, [busy, draft, lesson.id, program, progress.draft, save, stage]);

  const level = program.pace === 'step' ? 'easy' : program.goal === 'medium' ? 'medium' : 'hard';
  return <section id="lesson-workspace" className={card + ' mx-auto max-w-3xl scroll-mt-32'}>
    <p className="mb-1 text-sm font-semibold text-sky-300">{theme.title}</p>
    <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
      <h2 className="min-w-0 text-2xl font-bold text-white">{lesson.title}</h2>
      <BookmarkButton id={topicBookmark(lesson.id)} title={lesson.title} label="В тетрадь" actions={bookmarks} />
    </div>
    {stage === 'review' && <div className="space-y-4">
      <h3 className="font-semibold text-sky-300">Вспомни пройденное</h3>
      <SchoolAnswer key={'review-' + progress.task} item={review[progress.task]} busy={busy} draftKey={storage + 'review-' + progress.task}
        number={`${progress.task + 1} из ${review.length}`}
        onAnswer={async (_, accepted) => {
          const misses = accepted ? progress.misses : [...new Set([...progress.misses, review[progress.task].skill])];
          await update(progress.task + 1 >= review.length ? { stage: 'problem', task: 0, misses } : { task: progress.task + 1, misses });
        }} />
    </div>}
    {stage === 'problem' && <div className="space-y-4">
      <p className="text-lg font-semibold text-slate-100">{lesson.problem}</p>
      {progress.misses.length > 0 && <p className="text-sm text-amber-300">В повторении есть ошибки. К этим подтемам можно вернуться по карте программы.</p>}
      <label className="block space-y-2 text-slate-200">
        <span>Как бы ты решил эту проблему?</span>
        <textarea className={inputStyle} value={draft} maxLength={600} rows={4}
          onChange={event => { setDraft(event.target.value); keepDraft(storage + 'idea', event.target.value); }} />
      </label>
      <p className="text-sm text-slate-400">Идея автоматически сохраняется в учебной тетради.</p>
      <div className="flex flex-wrap gap-2">
        <button className={primary} disabled={busy} onClick={() => { void save(withLessonIdea(program, lesson.id, draft, 'compare')); }}>
          {draft.trim() ? 'Сравнить с объяснением' : 'Посмотреть объяснение'}
        </button>
      </div>
    </div>}
    {stage === 'compare' && <div className="space-y-4">
      <div className={progress.draft ? 'grid gap-3 sm:grid-cols-2' : 'grid gap-3'}>
        {progress.draft && <div className="min-w-0 rounded-xl border border-slate-700 p-4">
          <h3 className="mb-2 font-semibold text-white">Твоя идея</h3>
          <p className="whitespace-pre-wrap break-words text-slate-200">{progress.draft}</p>
        </div>}
        <div className="min-w-0 rounded-xl border border-sky-700/60 p-4">
          <h3 className="mb-2 font-semibold text-white">Что объясняет физика</h3>
          <p className="text-slate-200">{lesson.idea}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className={primary} disabled={busy} onClick={() => { void update({ stage: 'study' }); }}>К теории и первому вопросу</button>
      </div>
    </div>}
    {stage === 'study' && <div className="space-y-5">
      <SchoolExplanation lesson={lesson} bookmarks={bookmarks} />
      <div className="border-t border-slate-700 pt-4">
        <h3 className="mb-3 font-semibold text-sky-300">Попробуй применить</h3>
        <div className="mb-3"><BookmarkButton id={questionBookmark(lesson.id, 0)} title="Первый вопрос урока" actions={bookmarks} /></div>
        <SchoolAnswer item={practice[0]} busy={busy} marked draftKey={storage + 'study'} onAnswer={async (_, accepted) => {
          if (accepted) await update({ stage: 'practice', task: 0 });
        }} />
      </div>
      <LessonConnections lessonId={lesson.id} level={level} />
    </div>}
    {stage === 'practice' && <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-sky-300">Практика</h3>
        <BookmarkButton id={questionBookmark(lesson.id, lesson.questions.indexOf(practice[progress.task + 1].question))}
          title="Текущая задача" actions={bookmarks} />
      </div>
      <SchoolAnswer key={'practice-' + progress.task} item={practice[progress.task + 1]} busy={busy} marked draftKey={storage + 'practice-' + progress.task}
        number={`${progress.task + 1} из ${practice.length - 1}`}
        onAnswer={async (_, accepted) => {
          if (!accepted) return;
          if (progress.task + 2 < practice.length) {
            setShowTheory(false);
            await update({ task: progress.task + 1 });
          } else {
            await save(advanceSchoolStep(program));
          }
        }} />
      <button className={secondary} aria-expanded={showTheory} onClick={() => setShowTheory(value => !value)}>
        {showTheory ? 'Свернуть объяснение' : 'Посмотреть объяснение'}
      </button>
      {showTheory && <SchoolExplanation lesson={lesson} bookmarks={bookmarks} />}
      <LessonConnections lessonId={lesson.id} level={level} />
    </div>}
  </section>;
}
