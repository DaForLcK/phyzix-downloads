import { useScrollReveal } from '../hooks/useScrollReveal';
import { useRef, useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import { pageAddress } from '../utils/pageAddress';
import { THEORY_TOPICS } from '../data/theoryData';
import { CURRICULUM_DATA } from '../data/curriculumData';
import { LeverLab } from './labs/LeverLab';
import { ArchimedesLab } from './labs/ArchimedesLab';
import { OhmCircuitLab } from './labs/OhmCircuitLab';
import { BallisticsLab } from './labs/BallisticsLab';
import { PendulumLab } from './labs/PendulumLab';
import { OpticsLab } from './labs/OpticsLab';
import { DiffusionLab } from './labs/DiffusionLab';
import { GasLawsLab } from './labs/GasLawsLab';
import { CoulombLab } from './labs/CoulombLab';
import { NuclearDecayLab } from './labs/NuclearDecayLab';
import { WaveInterferenceLab } from './labs/WaveInterferenceLab';
import { GlossarySection } from './GlossarySection';
import { FormulaHandbook } from './FormulaHandbook';
import { TheoryTopicPage, type TopicPart } from './TheoryTopicPage';
import { BackButton, SectionMenu } from './SectionMenu';
import { SectionNav } from './SectionNav';
import { EXAM_PROBLEMS } from '../data/examProblemsData';

type TheorySectionProps = {
  onAskAI: (prompt: string) => void;
  initialTopicId?: string;
  initialGrade?: number;
  initialLab?: boolean;
  initialTab?: string | null;
  onBackToMenu: () => void;
  onOpenCatalogDevice: (id: string) => void;
};

const destinations = [
  { id: 'topics', title: 'Темы' },
  { id: 'formulas', title: 'Формулы' },
  { id: 'glossary', title: 'Термины' },
  { id: 'labs', title: 'Лаборатории' },
  { id: 'exams', title: 'ОГЭ и ЕГЭ' },
] as const;

type Destination = 'menu' | (typeof destinations)[number]['id'];
const examTypes = [{ id: 'ОГЭ', title: 'ОГЭ' }, { id: 'ЕГЭ', title: 'ЕГЭ' }] as const;
const exams = Object.values(EXAM_PROBLEMS);
const curriculumTopics = Object.values(CURRICULUM_DATA).flat();
const panel = 'space-y-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-6';
const row = 'phyzix-action flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border border-slate-700 bg-slate-950/40 p-3 text-left hover:border-sky-500 hover:bg-slate-900 focus-visible:outline-sky-400 sm:p-4';

const labLimits: Record<string, string> = {
  archimedes: 'Модель считает жидкость однородной и покоящейся. Силы показаны в ньютонах, объём — в м³.',
  lever: 'Рычаг считается жёстким, трение в опоре не учитывается. Моменты измеряются в Н·м.',
  ohm: 'Модель задаёт постоянное сопротивление. Нагрев проводника не изменяет его в расчёте. Напряжение задано в В, сопротивление — в Ом.',
  ballistics: 'Сопротивление воздуха не учитывается, ускорение тяжести постоянно. Дальность дана в метрах.',
  pendulum: 'Размер груза и растяжение нити не учитываются. Формула периода применима при малых углах. Период показан в секундах.',
  optics: 'Лучевая модель считает среды однородными, границу — плоской. Углы отложены от нормали и измеряются в градусах.',
  diffusion: 'Анимация иллюстрирует случайное движение частиц. Масштаб движения и время на экране условны, температура указана в К.',
  gaslaws: 'Используется модель идеального газа. Температуру для уравнения состояния измеряют в К.',
  coulomb: 'Взаимодействие двух точечных зарядов вычисляется для вакуума. Сила измеряется в ньютонах.',
  nuclear: 'График показывает статистическое уменьшение числа ядер. Момент распада отдельного ядра случаен.',
  interference: 'Наложение волн рассчитывается для когерентных источников. Амплитуда на схеме условная.',
};

export function TheorySection({ onAskAI, initialTopicId, initialGrade, initialLab, initialTab, onBackToMenu, onOpenCatalogDevice }: TheorySectionProps) {
  const reveal = useScrollReveal();
  const openingTopic = curriculumTopics.find(topic => topic.id === initialTopicId)
    ?? THEORY_TOPICS.find(topic => topic.id === initialTopicId);
  const [grade, setGrade] = useState(openingTopic?.grade ?? initialGrade ?? 7);
  const [destination, setDestination] = useState<Destination>(() =>
    destinations.find(item => item.id === initialTab)?.id ??
    (initialTab === 'exam' && THEORY_TOPICS.some(topic => topic.id === initialTopicId) ? 'exams' : openingTopic || initialGrade ? 'topics' : 'menu'));
  const [examType, setExamType] = useState(() => (initialTopicId && EXAM_PROBLEMS[initialTopicId]?.examType) || 'ОГЭ');
  const [topicId, setTopicId] = useState(openingTopic?.id);
  const [part, setPart] = useState(initialLab ? 'lab' : openingTopic ? initialTab ?? 'menu' : 'menu');
  const [query, setQuery] = useState('');
  const topicListScroll = useRef(0);

  const curriculum = curriculumTopics.find(topic => topic.id === topicId);
  const interactive = THEORY_TOPICS.find(topic => topic.id === (curriculum?.interactiveTopicId ?? topicId));
  const gradeTopics = CURRICULUM_DATA[grade] ?? [];
  const labs = THEORY_TOPICS.filter(topic => topic.grade === grade && topic.labId);
  const search = query.trim().toLocaleLowerCase('ru');
  const filteredTopics = gradeTopics.filter(topic => [topic.name, topic.summary, topic.keyFormula, topic.detailedTheory,
    ...topic.laws.flatMap(law => [law.name, law.statement, law.realWorldExample])].some(text => text.toLocaleLowerCase('ru').includes(search)));

  function openDestination(next: Destination, nextGrade = grade) {
    setGrade(nextGrade);
    setDestination(next);
    setTopicId(undefined);
    pageAddress('theory', next === 'menu' ? undefined : nextGrade, undefined, false, next === 'topics' || next === 'menu' ? undefined : next);
    window.scrollTo({ top: 0 });
  }

  function openTopic(id: string, nextGrade: number, next: TopicPart = 'menu') {
    topicListScroll.current = window.scrollY;
    setTopicId(id);
    setGrade(nextGrade);
    openPart(id, nextGrade, next);
  }

  function openPart(id: string, topicGrade: number, next: TopicPart) {
    setPart(next);
    pageAddress('theory', topicGrade, id, next === 'lab', next === 'menu' || next === 'lab' ? undefined : next);
    window.scrollTo({ top: 0 });
  }

  const labContent = (labId: string) => {
    switch (labId) {
      case 'diffusion':
        return <DiffusionLab onAskAI={onAskAI} />;
      case 'gaslaws':
        return <GasLawsLab onAskAI={onAskAI} />;
      case 'coulomb':
        return <CoulombLab onAskAI={onAskAI} />;
      case 'nuclear':
        return <NuclearDecayLab onAskAI={onAskAI} />;
      case 'interference':
        return <WaveInterferenceLab onAskAI={onAskAI} />;
      case 'lever':
        return <LeverLab onAskAI={onAskAI} />;
      case 'archimedes':
        return <ArchimedesLab onAskAI={onAskAI} />;
      case 'ohm':
        return <OhmCircuitLab onAskAI={onAskAI} />;
      case 'ballistics':
        return <BallisticsLab onAskAI={onAskAI} />;
      case 'pendulum':
        return <PendulumLab onAskAI={onAskAI} />;
      case 'optics':
        return <OpticsLab onAskAI={onAskAI} />;
      default:
        return null;
    }
  };
  const renderLab = (labId: string) => {
    const model = labContent(labId);
    return model && <div className="space-y-3">
      {model}
      {labLimits[labId] && <p className="px-3 pb-3 text-sm text-slate-400">{labLimits[labId]}</p>}
    </div>;
  };

  const backDestination = destination === 'glossary' || destination === 'exams'
    ? destination : curriculum ? 'topics' : 'labs';
  const backLabel = { glossary: 'к терминам', exams: 'к разборам ОГЭ и ЕГЭ', topics: 'к темам', labs: 'к лабораториям' }[backDestination];
  if (topicId && (curriculum || interactive)) return <TheoryTopicPage
    key={topicId} curriculum={curriculum} interactive={interactive} part={part}
    onPart={next => openPart(topicId, grade, next)}
    backLabel={backLabel}
    onBack={() => {
      openDestination(backDestination);
      requestAnimationFrame(() => window.scrollTo({ top: topicListScroll.current }));
    }}
    renderLab={renderLab} onAskAI={onAskAI} onOpenCatalogDevice={onOpenCatalogDevice}
  />;

  if (destination === 'formulas') return <FormulaHandbook currentGrade={grade} onAskAI={onAskAI}
    onBack={() => openDestination('menu')} />;

  const showGrades = destination === 'topics' || destination === 'labs';
  return <div className="mx-auto max-w-4xl space-y-4 lg:max-w-none">
    <BackButton onClick={destination === 'menu' ? onBackToMenu : () => openDestination('menu')}>
      {destination === 'menu' ? 'Вернуться в главное меню' : 'Вернуться к разделам теории'}
    </BackButton>
    <section className={panel} aria-labelledby="theory-title">
      <h1 id="theory-title" className="text-2xl font-bold text-white sm:text-3xl">Теория физики</h1>
      {destination !== 'menu' && <p className="text-base text-slate-300">{destinations.find(item => item.id === destination)?.title}</p>}
      {showGrades && <div className="flex flex-wrap gap-2" role="group" aria-label="Выбор класса">
        {[7, 8, 9, 10, 11].map(value => <button key={value} type="button" aria-pressed={grade === value}
          onClick={() => { setQuery(''); openDestination(destination, value); }}
          className={'min-h-11 rounded-xl border px-3 text-sm font-semibold ' +
            (grade === value ? 'border-sky-400 bg-sky-500/20 text-sky-300' : 'border-slate-700 text-slate-300 hover:border-sky-500')}>
          {value} класс
        </button>)}
      </div>}
    </section>

    {destination === 'menu' && <SectionMenu label="Разделы теории" items={destinations} onSelect={openDestination} />}

    {destination === 'topics' && <section key={grade} className="phyzix-panel-enter space-y-3" aria-label="Темы выбранного класса">
      <label className="relative block">
        <Search className="pointer-events-none absolute left-3 top-3.5 size-5 text-slate-400" aria-hidden="true" />
        <input type="search" aria-label="Поиск по темам" placeholder="Поиск по темам и законам" value={query}
          onChange={event => setQuery(event.target.value)} className="min-h-12 w-full rounded-xl border border-slate-700 bg-slate-950 pl-10 pr-3 text-base text-white" />
      </label>
      <ul className="space-y-2">{filteredTopics.map(topic => <li key={topic.id} ref={reveal}>
        <button type="button" onClick={() => openTopic(topic.id, grade)} className={row}>
          <span className="min-w-0 text-base font-semibold leading-relaxed text-white">{topic.name}</span>
          <ChevronRight className="phyzix-action-end size-5 shrink-0 text-sky-300" aria-hidden="true" />
        </button>
      </li>)}</ul>
      {filteredTopics.length === 0 && <p className="text-base text-slate-300">Темы по запросу не найдены.</p>}
    </section>}

    {destination === 'labs' && <section key={grade} className="phyzix-panel-enter space-y-3" aria-label="Доступные лаборатории">
      <ul className="space-y-2">{labs.map(topic => <li key={topic.id} ref={reveal}>
        <button type="button" onClick={() => openTopic(topic.id, grade, 'lab')} className={row}>
          <span className="min-w-0 text-base font-semibold leading-relaxed text-white">{topic.shortName}</span>
          <ChevronRight className="phyzix-action-end size-5 shrink-0 text-sky-300" aria-hidden="true" />
        </button>
      </li>)}</ul>
      {labs.length === 0 && <p className="text-base text-slate-300">Для этого класса лабораторий пока нет.</p>}
    </section>}

    {destination === 'exams' && <section className="space-y-3" aria-labelledby="exam-list-title">
      <h2 id="exam-list-title" className="text-xl font-bold text-white">Разборы задач ОГЭ и ЕГЭ</h2>
      <SectionNav label="Выбор экзамена" items={examTypes} current={examType} onSelect={setExamType} />
      <ul key={examType} className="phyzix-panel-enter space-y-2">{exams.filter(problem => problem.examType === examType).map(problem => <li key={problem.topicId} ref={reveal}>
        <button type="button" onClick={() => openTopic(problem.topicId, problem.grade, 'exam')} className={row}>
          <span className="min-w-0">
            <span className="block text-base font-semibold leading-relaxed text-white">{problem.title}</span>
            <span className="block text-sm text-slate-400">{problem.grade} класс</span>
          </span>
          <ChevronRight className="phyzix-action-end size-5 shrink-0 text-sky-300" aria-hidden="true" />
        </button>
      </li>)}</ul>
    </section>}
    {destination === 'glossary' && <div className="phyzix-panel-enter"><GlossarySection initialGrade={grade} onAskAI={onAskAI}
      onSelectInteractiveTopic={id => { const topic = THEORY_TOPICS.find(item => item.id === id); if (topic) openTopic(id, topic.grade, topic.labId ? 'lab' : 'overview'); }} /></div>}
  </div>;
}
