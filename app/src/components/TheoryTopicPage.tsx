import { useScrollReveal } from '../hooks/useScrollReveal';
import { useState } from 'react';
import { ArrowRight, BookOpen, Calculator, ChevronRight, FlaskConical, Star } from 'lucide-react';
import type { CurriculumTopicItem } from '../data/curriculumData';
import type { LawTopic } from '../data/theoryData';
import { ENGINEERING_CATALOG } from '../data/engineeringCatalog';
import { ENGINEERING_INTERACTIONS } from '../data/engineeringInteractions';
import { EXAM_PROBLEMS } from '../data/examProblemsData';
import { TASK_BANK } from '../data/trainingTaskBank';
import { useFavorites } from '../context/FavoritesContext';
import { getGlossaryTermsForTopic } from '../utils/glossaryMatcher';
import { ExamProblemCard } from './ExamProblemCard';
import { TopicTraining } from './TopicTraining';
import { FormulaBlock } from './FormulaBlock';
import type { ReactNode } from 'react';
import { BackButton, SectionMenu } from './SectionMenu';

const sections = [
  ['overview', 'Главное'],
  ['laws', 'Законы'],
  ['examples', 'Примеры'],
  ['terms', 'Термины'],
  ['tasks', 'Задачи'],
  ['exam', 'ОГЭ и ЕГЭ'],
  ['lab', 'Лаборатория'],
] as const;
type ContentPart = (typeof sections)[number][0];
export type TopicPart = 'menu' | ContentPart;

const panel = 'space-y-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-6';
const animatedPanel = 'phyzix-panel-enter ' + panel;
const body = 'max-w-[75ch] text-base leading-relaxed text-slate-300';
const option = 'phyzix-action min-h-11 rounded-xl border px-3 py-2 text-left text-sm font-semibold focus-visible:outline-sky-400 ';
const activeOption = 'border-sky-400 bg-sky-500/20 text-sky-300';
const idleOption = 'border-slate-700 bg-slate-950/50 text-slate-200 hover:border-sky-500';

type Props = {
  curriculum?: CurriculumTopicItem;
  interactive?: LawTopic;
  part: string;
  onPart: (part: TopicPart) => void;
  onBack: () => void;
  backLabel: string;
  onAskAI: (prompt: string) => void;
  onOpenCatalogDevice: (id: string) => void;
  renderLab: (id: string) => ReactNode;
};

export function TheoryTopicPage({ curriculum, interactive, part, onPart, onBack, backLabel, onAskAI, onOpenCatalogDevice, renderLab }: Props) {
  const reveal = useScrollReveal();
  const { toggleFavorite, isFavorite } = useFavorites();
  const topic = curriculum ?? interactive!;
  const title = curriculum?.name ?? interactive!.title;
  const laws = curriculum?.laws ?? [];
  const situations = interactive?.problemSituations ?? [];
  const labId = curriculum?.labId ?? interactive?.labId;
  const terms = curriculum ? getGlossaryTermsForTopic(curriculum, topic.grade) : [];
  const training = curriculum && Boolean(TASK_BANK[curriculum.id]?.length);
  const exam = interactive && EXAM_PROBLEMS[interactive.id];
  const devices = curriculum ? ENGINEERING_CATALOG.filter(device => ENGINEERING_INTERACTIONS[device.id]?.topics.includes(curriculum.id)) : [];
  const [lawIndex, setLawIndex] = useState(() => {
    const lawId = window.location.hash.slice(1);
    return Math.max(0, laws.findIndex(law => law.id === lawId));
  });
  const [exampleIndex, setExampleIndex] = useState(0);
  const law = laws[lawIndex];
  const example = situations[exampleIndex];

  const available: Record<ContentPart, boolean> = {
    overview: true,
    laws: Boolean(laws.length || interactive),
    examples: Boolean(situations.length || curriculum?.lifehack || devices.length),
    terms: terms.length > 0,
    tasks: Boolean(training),
    exam: Boolean(exam),
    lab: Boolean(labId),
  };
  const visible = sections.filter(([id]) => available[id]);
  const active = part === 'menu' ? 'menu' : visible.find(([id]) => id === part)?.[0] ?? (part === 'tasks' && exam ? 'exam' : 'overview');
  const overviewFormula = curriculum?.keyFormula ?? interactive?.formula;

  return <div className="mx-auto max-w-4xl space-y-4 lg:max-w-none">
    <BackButton onClick={active === 'menu' ? onBack : () => onPart('menu')}>
      {active === 'menu' ? 'Вернуться ' + backLabel : 'Вернуться к меню темы'}
    </BackButton>
    <div className={panel}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="mb-1 text-sm font-semibold text-sky-300">{topic.grade} класс</p>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">{title}</h1>
        </div>
        <button type="button" onClick={() => toggleFavorite('topics', topic.id)}
          aria-pressed={isFavorite('topics', topic.id)} aria-label="Тема в избранном"
          className="grid size-11 shrink-0 place-items-center rounded-xl border border-slate-700 text-amber-400">
          <Star className={isFavorite('topics', topic.id) ? 'size-5 fill-current' : 'size-5'} aria-hidden="true" />
        </button>
      </div>

    </div>

    {active === 'menu' && <SectionMenu label="Разделы темы" onSelect={onPart}
      items={visible.map(([id, label]) => ({ id, title: id === 'exam' && exam ? 'Разбор ' + exam.examType : label }))} />}

    {active === 'overview' && <section className={animatedPanel} aria-labelledby="theory-part">
      <h2 id="theory-part" className="text-xl font-bold text-white">Главное</h2>
      <p className={body}>{curriculum?.summary ?? interactive?.description}</p>
      {overviewFormula && <FormulaBlock formula={overviewFormula} />}
      {available.laws && <button type="button" onClick={() => onPart('laws')} className="inline-flex min-h-11 items-center gap-2 font-semibold text-sky-300">
        <BookOpen className="size-4" aria-hidden="true" />Разобрать законы <ArrowRight className="size-4" aria-hidden="true" />
      </button>}
    </section>}

    {active === 'laws' && <section className={animatedPanel} aria-labelledby="theory-part">
      <h2 id="theory-part" className="text-xl font-bold text-white">Законы</h2>
      {laws.length > 1 && <div className="flex flex-wrap gap-2" role="group" aria-label="Законы темы">
        {laws.map((item, index) => <button key={item.id} type="button" onClick={() => setLawIndex(index)}
          aria-pressed={index === lawIndex} className={option + (index === lawIndex ? activeOption : idleOption)}>{item.name}</button>)}
      </div>}
      {law ? <article key={law.id} ref={reveal} className="space-y-3">
        <h3 className="text-lg font-bold text-white">{law.name}</h3>
        <p className={body}>{law.statement}</p>
        <FormulaBlock formula={law.formula} />
        <p className={body}>{law.physicalMeaning}</p>
        {law.variablesExplanation && <details className="rounded-xl border border-slate-700 p-3">
          <summary className="cursor-pointer font-semibold text-sky-300">Величины и единицы</summary>
          <p className={body + ' mt-3 whitespace-pre-line'}>{law.variablesExplanation}</p>
        </details>}
        <details data-tone="example" className="theory-callout rounded-xl border p-3">
          <summary className="cursor-pointer font-semibold">Где это применяется</summary>
          <p className="mt-3 text-base leading-relaxed">{law.realWorldExample}</p>
        </details>
      </article> : interactive && <article className="space-y-3">
        <p className={body}>{interactive.description}</p>
        <FormulaBlock formula={interactive.formula} />
        <dl className="space-y-2">{interactive.siUnits.map(unit => <div key={unit.symbol} className="flex flex-wrap gap-x-3">
          <dt className="font-mono font-bold text-sky-300">{unit.symbol}</dt>
          <dd className={body}>{unit.name} · {unit.unit}</dd>
        </div>)}</dl>
      </article>}
      {curriculum?.detailedTheory && <details className="rounded-xl border border-slate-700 p-3">
        <summary className="cursor-pointer font-semibold text-sky-300">Подробнее о теме</summary>
        <p className={body + ' mt-3'}>{curriculum.detailedTheory}</p>
      </details>}
    </section>}

    {active === 'examples' && <section className={animatedPanel} aria-labelledby="theory-part">
      <h2 id="theory-part" className="text-xl font-bold text-white">Примеры</h2>
      {curriculum?.lifehack && <p className={body}>{curriculum.lifehack}</p>}
      {devices.length > 0 && <div className="space-y-2">
        <h3 className="text-lg font-semibold text-white">Применение в технике</h3>
        <ul className="space-y-2">{devices.map(device => <li key={device.id} ref={reveal}>
          <button type="button" onClick={() => onOpenCatalogDevice(device.id)}
            className={option + idleOption + ' flex w-full items-center justify-between gap-2'}>
            {device.title}<ChevronRight aria-hidden="true" className="size-4 shrink-0 text-sky-300" />
          </button>
        </li>)}</ul>
      </div>}
      {situations.length > 1 && <div className="flex flex-wrap gap-2" role="group" aria-label="Ситуации">
        {situations.map((item, index) => <button type="button" key={item.id} aria-pressed={index === exampleIndex}
          onClick={() => setExampleIndex(index)} className={option + (index === exampleIndex ? activeOption : idleOption)}>{item.title}</button>)}
      </div>}
      {example && <article key={example.id} ref={reveal} className="space-y-3">
        <h3 className="text-lg font-semibold text-white">{example.title}</h3>
        <p className={body}>{example.situation}</p>
        <p className="theory-callout rounded-xl border p-3 text-base leading-relaxed" data-tone="question">{example.question}</p>
        <details key={example.id} className="rounded-xl border border-slate-700 p-3">
          <summary className="cursor-pointer font-semibold text-sky-300">Показать объяснение</summary>
          <p className={body + ' mt-3'}>{example.explanation}</p>
          {example.lifehack && <p data-tone="example" className="theory-callout mt-3 rounded-xl border p-3 leading-relaxed">{example.lifehack}</p>}
        </details>
      </article>}
    </section>}

    {active === 'terms' && <section className={animatedPanel} aria-labelledby="theory-part">
      <h2 id="theory-part" className="text-xl font-bold text-white">Термины</h2>
      <div className="divide-y divide-slate-700">{terms.map(term => <article key={term.id} ref={reveal} className="space-y-2 py-3">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-semibold text-white">{term.term}</h3>
          <button type="button" aria-label={'Сохранить определение «' + term.term + '»'} aria-pressed={isFavorite('terms', term.id)}
            onClick={() => toggleFavorite('terms', term.id)} className="grid size-10 shrink-0 place-items-center text-amber-400">
            <Star className={isFavorite('terms', term.id) ? 'size-4 fill-current' : 'size-4'} aria-hidden="true" />
          </button>
        </div>
        <p className={body}>{term.shortDefinition}</p>
        {term.formula && <FormulaBlock formula={term.formula} />}
        {term.unit && <p className={body}>Единица измерения — {term.unit}</p>}
      </article>)}</div>
    </section>}

    {active === 'tasks' && curriculum && <section className={animatedPanel}>
      <h2 className="flex items-center gap-2 text-xl font-bold text-white">
        <Calculator className="size-5 text-sky-300" aria-hidden="true" />Тренировка
      </h2>
      <TopicTraining topicId={curriculum.id} topicTitle={curriculum.name} onAskAI={onAskAI} />
    </section>}

    {active === 'exam' && exam && <ExamProblemCard problem={exam} onAskAI={onAskAI} />}

    {active === 'lab' && labId && <section className="phyzix-panel-enter space-y-3" aria-labelledby="theory-part">
      <h2 id="theory-part" className="flex items-center gap-2 text-xl font-bold text-white">
        <FlaskConical className="size-5 text-sky-300" aria-hidden="true" />Лаборатория
      </h2>
      {renderLab(labId)}
    </section>}
  </div>;
}
