import { useScrollReveal } from '../hooks/useScrollReveal';
import { useState } from 'react';
import { Bookmark, NotebookPen, X } from 'lucide-react';
import { formulaBookmark, lessonFormulas, questionBookmark, topicBookmark } from '../data/schoolNotebook';
import { type SchoolLesson } from '../data/schoolCourse';
import { type SchoolProgram } from '../data/schoolProgress';
import { linkedLesson } from '../data/studyLinks';
import { studyAddress } from '../utils/pageAddress';
import { card, inputStyle, primary, secondary } from './LearningActivities';
import { lessonAddress } from './StudyConnections';
import type { SaveSchoolProgress } from './SchoolLesson';

export type BookmarkActions = { selected: SchoolProgram['bookmarks']; busy: boolean; toggle: (id: string) => void };

export function BookmarkButton({ id, label, title, actions }: {
  id: string; label?: string; title: string; actions: BookmarkActions;
}) {
  const selected = actions.selected[id] === true;
  return <button type="button" className={secondary + ' inline-flex items-center gap-2' + (selected ? ' !text-sky-300' : '')}
    aria-label={'Закладка: ' + title} title={(selected ? 'Убрать из тетради: ' : 'Сохранить в тетрадь: ') + title}
    aria-pressed={selected} disabled={actions.busy} onClick={() => actions.toggle(id)}>
    <Bookmark className={'size-4 shrink-0' + (selected ? ' fill-current' : '')} aria-hidden="true" />
    {label}
  </button>;
}

const notebookTabs = [
  ['all', 'Всё'], ['ideas', 'Идеи'], ['topics', 'Темы'], ['formulas', 'Формулы'], ['questions', 'Задачи'],
] as const;

function IdeaEntry({ lesson, program, busy, save }: {
  lesson: SchoolLesson; program: SchoolProgram; busy: boolean; save: SaveSchoolProgress;
}) {
  const reveal = useScrollReveal();
  const idea = program.ideas[lesson.id];
  const [text, setText] = useState(idea.text);
  return <details ref={reveal} className="rounded-xl border border-slate-700 p-4">
    <summary className="cursor-pointer font-semibold text-slate-100">{lesson.title}</summary>
    <p className="my-3 text-slate-300">{lesson.problem}</p>
    <label className="block space-y-2 text-slate-200">
      <span>Твоя идея</span>
      <textarea className={inputStyle} value={text} rows={4} maxLength={600} onChange={event => setText(event.target.value)} />
    </label>
    <p className="my-3 text-sm text-slate-300">{lesson.idea}</p>
    <div className="flex flex-wrap gap-2">
      <button className={primary} disabled={busy || !text.trim() || text.trim() === idea.text}
        onClick={() => { void save({ ...program, ideas: { ...program.ideas,
          [lesson.id]: { text: text.trim(), updated: Date.now() } } }); }}>Сохранить изменения</button>
      <button className={secondary} disabled={busy} onClick={() => {
        const { [lesson.id]: removed, ...ideas } = program.ideas;
        if (removed) void save({ ...program, ideas });
      }}>Удалить идею</button>
    </div>
  </details>;
}

export default function SchoolNotebook({ lessons, program, save, actions }: {
  lessons: SchoolLesson[]; program: SchoolProgram; save: SaveSchoolProgress; actions: BookmarkActions;
}) {
  const reveal = useScrollReveal();
  const [filter, setFilter] = useState<(typeof notebookTabs)[number][0]>('all');
  const ideas = filter === 'all' || filter === 'ideas'
    ? lessons.filter(lesson => !!program.ideas[lesson.id]).sort((a, b) => program.ideas[b.id].updated - program.ideas[a.id].updated)
    : [];
  const materials = lessons.flatMap(lesson => {
    const linked = linkedLesson(lesson.id)!;
    const topic = { id: topicBookmark(lesson.id), kind: 'topics', title: lesson.title, context: undefined, href: lessonAddress(linked) };
    const formulas = lessonFormulas(lesson.id).map((title, index) => ({
      id: formulaBookmark(lesson.id, index), kind: 'formulas', title, context: lesson.title, href: topic.href,
    }));
    const questions = lesson.questions.map((question, index) => ({
      id: questionBookmark(lesson.id, index), kind: 'questions', title: question.prompt, context: lesson.title,
      href: studyAddress('practice', { grade: linked.grade, lessonPractice: lesson.id, tab: 'question-' + index }),
    }));
    return [topic, ...formulas, ...questions];
  }).filter(item => actions.selected[item.id] && (filter === 'all' || filter === item.kind));

  return <section className={card + ' phyzix-panel-enter space-y-4'} aria-labelledby="school-notebook-title">
    <h2 className="flex items-center gap-2 text-xl font-bold text-white" id="school-notebook-title">
      <NotebookPen className="size-5 text-sky-300" aria-hidden="true" />Учебная тетрадь
    </h2>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Что показать в тетради">
      {notebookTabs.map(([id, label]) => <button key={id} type="button" aria-pressed={filter === id}
        className={filter === id ? primary : secondary} onClick={() => setFilter(id)}>{label}</button>)}
    </div>
    {!ideas.length && !materials.length && <p className="text-sm text-slate-300">{filter === 'all' || filter === 'ideas'
      ? 'Идеи из уроков сохраняются автоматически. Отмеченные закладками материалы тоже появятся здесь.'
      : 'Пока нет закладок в этом разделе.'}</p>}
    {ideas.map(lesson => <IdeaEntry key={lesson.id + ':' + program.ideas[lesson.id].updated}
      lesson={lesson} program={program} save={save} busy={actions.busy} />)}
    {materials.map(item => <article key={item.id} ref={reveal} className="flex items-start gap-3 rounded-xl border border-slate-700 p-4">
      <div className="min-w-0 flex-1">
        {item.context && <p className="mb-1 text-xs text-slate-400">{item.context}</p>}
        <a className="break-words font-medium text-sky-300 hover:underline" href={item.href}>{item.title}</a>
      </div>
      <button type="button" className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
        aria-label={'Убрать из тетради: ' + item.title} disabled={actions.busy} onClick={() => actions.toggle(item.id)}>
        <X className="size-4" aria-hidden="true" />
      </button>
    </article>)}
  </section>;
}
