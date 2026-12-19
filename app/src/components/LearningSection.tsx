import { useScrollReveal } from '../hooks/useScrollReveal';
import { useEffect, useState } from 'react';
import { CheckCircle2, GraduationCap } from 'lucide-react';
import { correct, goals, paces, type Goal, type Pace } from '../data/learningProgram';
import { schoolCourses, schoolGrades, schoolSteps, type SchoolGrade, type SchoolLesson } from '../data/schoolCourse';
import { advanceSchoolStep, assessmentFor, canOpenStep, moscowDay, newSchoolProgram, quizScore, type SchoolProgram } from '../data/schoolProgress';
import { card, inputStyle, primary, secondary } from './LearningActivities';
import SchoolLessonView, { SchoolAnswer, SchoolExplanation, type SaveSchoolProgress } from './SchoolLesson';
import { useLearningProgress } from './useLearningProgress';
import { linkedLesson } from '../data/studyLinks';
import { pageAddress, readPageAddress, studyAddress } from '../utils/pageAddress';
import { LessonConnections } from './StudyConnections';
import SchoolNotebook, { BookmarkButton, type BookmarkActions } from './SchoolNotebook';
import { topicBookmark } from '../data/schoolNotebook';
import { BackButton, SectionMenu } from './SectionMenu';

const programSections = [
  { id: 'lesson', title: 'Шаг дня' },
  { id: 'route', title: 'Маршрут' },
  { id: 'notebook', title: 'Учебная тетрадь' },
] as const;
type ProgramView = 'menu' | (typeof programSections)[number]['id'];

const paceLabels: Record<Pace, string> = { step: 'Пошаговый', steady: 'Ровный', fast: 'Ускоренный' };
const goalLabels: Record<Goal, string> = { medium: 'Средний', high: 'Высокий', olympiad: 'Олимпиадный' };
const moscowHour = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Moscow', hour: '2-digit', hourCycle: 'h23' });

function Choice<T extends string | number>({ values, selected, title, pick }: {
  values: T[]; selected: T; title: (value: T) => string; pick: (value: T) => void;
}) {
  return <div className="space-y-2" role="radiogroup" aria-labelledby="school-setup-title">
    {values.map(value => <label key={value} className={'flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border p-3 ' +
      (selected === value ? 'border-sky-500 bg-sky-500/10' : 'border-slate-700 hover:border-sky-500/60')}>
      <input type="radio" name="school-option" checked={selected === value} onChange={() => pick(value)}
        className="size-4 shrink-0 accent-sky-500" />
      <span className="text-slate-100">{title(value)}</span>
    </label>)}
  </div>;
}

function Setup({ save, busy }: { save: SaveSchoolProgress; busy: boolean }) {
  const [step, setStep] = useState(0);
  const [grade, setGrade] = useState<SchoolGrade>(7);
  const [pace, setPace] = useState<Pace>('steady');
  const [goal, setGoal] = useState<Goal>('medium');
  const title = ['Программа какого класса тебе нужна?', 'В каком темпе тебе удобно учиться?', 'Какого уровня хочешь достичь?', 'Твой маршрут готов'][step];
  return <section className={card + ' mx-auto max-w-2xl'}>
    <h2 id="school-setup-title" className="mb-4 text-xl font-bold text-white">{title}</h2>
    <form className="space-y-4" onSubmit={event => {
      event.preventDefault();
      if (step < 3) setStep(step + 1);
      else void save(newSchoolProgram(grade, pace, goal));
    }}>
      {step === 0 && <Choice values={schoolGrades} selected={grade} title={value => value + ' класс'} pick={setGrade} />}
      {step === 1 && <Choice values={[...paces]} selected={pace} title={value => paceLabels[value]} pick={setPace} />}
      {step === 1 && <p className="text-sm text-slate-400">Темп меняет подбор заданий. Новый учебный шаг открывается раз в сутки при любом темпе.</p>}
      {step === 2 && <Choice values={[...goals]} selected={goal} title={value => goalLabels[value]} pick={setGoal} />}
      {step === 3 && <div className="space-y-2 text-slate-200">
        <p>{grade} класс · {paceLabels[pace]} темп · {goalLabels[goal]} уровень</p>
        <p>Первый урок — {schoolCourses[grade][0].lessons[0].title.toLowerCase()}.</p>
      </div>}
      <div className="flex flex-wrap justify-between gap-2">
        {step > 0 ? <button className={secondary} type="button" onClick={() => setStep(step - 1)}>Вернуться</button> : <span />}
        <button className={primary} type="submit" disabled={busy}>{step === 3 ? 'Начать первый урок' : 'Продолжить'}</button>
      </div>
    </form>
  </section>;
}

function ReviewNotes({ ids, lessons }: { ids: string[]; lessons: SchoolLesson[] }) {
  return <div className="space-y-2">{lessons.filter(lesson => ids.includes(lesson.id)).map(lesson =>
    <details key={lesson.id} className="rounded-xl border border-slate-700 p-3">
      <summary className="cursor-pointer font-semibold text-sky-300">{lesson.title}</summary>
      <div className="mt-3"><SchoolExplanation lesson={lesson} /></div>
    </details>)}</div>;
}

function Assessment({ program, busy, save, lessons }: {
  program: SchoolProgram; busy: boolean; save: SaveSchoolProgress; lessons: SchoolLesson[];
}) {
  const [showReview, setShowReview] = useState(false);
  const step = schoolSteps(program.grade)[program.index];
  const title = step ? 'Контрольная · ' + step.theme.title : 'Итоговая работа';
  const items = assessmentFor(program);
  const result = step ? program.result : program.final;
  const [rating, setRating] = useState('');
  const waitingForFinal = !step && !result && !canOpenStep(program);
  return <section className={card + ' mx-auto max-w-3xl space-y-4'}>
    <h2 className="text-xl font-bold text-white">{title}</h2>
    {waitingForFinal && <p className="text-slate-300">Итоговая работа откроется в 00:00 по Москве.</p>}
    {!result && !waitingForFinal && items[program.answers.length] && <>
      {step && <p className="text-sm text-slate-400">Для перехода дальше нужно минимум 90% верных ответов.</p>}
      <SchoolAnswer key={program.attempt + '-' + program.answers.length} item={items[program.answers.length]} busy={busy}
        number={`${program.answers.length + 1} из ${items.length}`}
        onAnswer={async answer => {
          const answers = [...program.answers, answer];
          if (answers.length < items.length) { await save({ ...program, answers }); return; }
          const scored = quizScore(items, items.map((item, index) => correct(answers[index], item.question)));
          if (!step) { await save({ ...program, answers: [], final: scored }); return; }
          const records = { ...program.records, [step.id]: scored };
          if (scored.correct * 10 >= scored.total * 9) {
            await save(advanceSchoolStep({ ...program, records }));
          } else await save({ ...program, answers: [], result: scored, records });
        }} />
    </>}
    {result && <>
      <p className="text-xl font-semibold text-slate-100" role="status">{result.correct} из {result.total} · {(Math.floor(result.correct * 1000 / result.total) / 10).toLocaleString('ru-RU')}%</p>
      {!!result.mistakes.length && <>
        <button className={secondary} aria-expanded={showReview} onClick={() => setShowReview(value => !value)}>
          {showReview ? 'Свернуть повторение' : 'Посмотреть, что повторить'}
        </button>
        {showReview && <ReviewNotes ids={result.mistakes} lessons={lessons} />}
      </>}
      {!program.finished && <div className="flex flex-wrap gap-2">
        <button className={step ? primary : secondary} disabled={busy} onClick={() => {
          setShowReview(false);
          void save({ ...program, attempt: Math.min(program.attempt + 1, 100000), result: null, final: null, answers: [] });
        }}>Попробовать другой вариант</button>
        {!step && <button className={primary} disabled={busy} onClick={() => { void save({ ...program, finished: true }); }}>Завершить программу</button>}
      </div>}
      {program.finished && (program.rating !== null
        ? <p className="text-emerald-300" role="status">Оценка сохранена · {program.rating} из 100</p>
        : <form className="space-y-3" onSubmit={event => {
          event.preventDefault();
          const value = Number(rating);
          if (Number.isInteger(value) && value >= 1 && value <= 100) void save({ ...program, rating: value });
        }}>
          <label className="block max-w-xs space-y-2 text-slate-200">
            <span>Как ты оценишь программу от 1 до 100?</span>
            <input className={inputStyle} type="number" min={1} max={100} value={rating} onChange={event => setRating(event.target.value)} required />
          </label>
          <button className={primary} disabled={busy}>Сохранить оценку</button>
        </form>)}
    </>}
  </section>;
}

function Reminders({ program, busy, save, now }: {
  program: SchoolProgram; busy: boolean; save: SaveSchoolProgress; now: Date;
}) {
  const due = !program.finished && canOpenStep(program, now) && program.reminderHour !== null &&
    Number(moscowHour.format(now)) >= program.reminderHour;
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (!due || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const key = 'phyzix-study-reminder-' + moscowDay(now);
    try {
      if (localStorage.getItem(key)) return;
      const message = { body: 'Твой учебный шаг на сегодня ещё открыт.', tag: 'phyzix-study' };
      if (navigator.serviceWorker?.controller) {
        void navigator.serviceWorker.ready.then(worker => worker.showNotification('PHYZIX', message)).catch(() => undefined);
      } else {
        new Notification('PHYZIX', message);
      }
      localStorage.setItem(key, '1');
    } catch { /* The in-app reminder remains visible if system notifications are unavailable. */ }
  }, [due, now]);
  return <details className="mt-4">
    <summary className="cursor-pointer text-sm font-semibold text-sky-300">Напоминание</summary>
    <div className="mt-3 space-y-2 text-sm text-slate-300">
      <p>Напоминание срабатывает, пока PHYZIX открыт.</p>
      <label className="flex flex-wrap items-center gap-2">
        <span>Время по Москве</span>
        <select className={inputStyle + ' max-w-40'} disabled={busy} value={program.reminderHour ?? ''}
          onChange={event => { void save({ ...program, reminderHour: event.target.value === '' ? null : Number(event.target.value) }); }}>
          <option value="">Выключено</option>
          {Array.from({ length: 24 }, (_, hour) => <option key={hour} value={hour}>{String(hour).padStart(2, '0')}:00</option>)}
        </select>
      </label>
      {typeof Notification !== 'undefined' && Notification.permission === 'default' && <button className={secondary}
        onClick={() => { void Notification.requestPermission().then(status => setNotice(status === 'granted' ? 'Уведомления включены.' : 'Будем показывать напоминание в приложении.')); }}>Разрешить уведомления</button>}
      {notice && <p role="status">{notice}</p>}
      {due && <p role="status" className="text-amber-300">Сегодняшний шаг ещё открыт.</p>}
    </div>
  </details>;
}

export default function LearningSection({ onBackToMenu }: { onBackToMenu: () => void }) {
  const reveal = useScrollReveal();
  const { guest, program, account, login, ready, busy, error, save } = useLearningProgress();
  const [address] = useState(readPageAddress);
  const [requested, setRequested] = useState(() => address.tab !== 'route' ? linkedLesson(address.topic) : undefined);
  const [themeId, setThemeId] = useState(address.tab === 'route' ? address.topic : undefined);
  const [view, setView] = useState<ProgramView>(() =>
    programSections.find(item => item.id === address.tab)?.id ?? (requested ? 'lesson' : 'menu'));
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const update = () => setNow(new Date());
    const timer = window.setInterval(update, 10000);
    window.addEventListener('focus', update);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', update); };
  }, []);

  const course = program ? schoolCourses[program.grade] : [];
  const steps = program ? schoolSteps(program.grade) : [];
  const step = program && steps[program.index];
  const showRequested = requested && (step?.id !== requested.id || !program || !canOpenStep(program, now)) ? requested : undefined;
  const lessons = course.flatMap(theme => theme.lessons);
  const routeTheme = course.find(theme => theme.id === themeId);
  const bookmarks: BookmarkActions | undefined = program ? {
    selected: program.bookmarks,
    busy,
    toggle(id) {
      const next = { ...program.bookmarks };
      if (next[id]) delete next[id];
      else next[id] = true;
      void save({ ...program, bookmarks: next });
    },
  } : undefined;
  function showView(next: ProgramView) {
    setView(next);
    setRequested(undefined);
    setThemeId(undefined);
    pageAddress('learning', undefined, undefined, false, next === 'menu' ? undefined : next);
    window.scrollTo({ top: 0 });
  }
  const saveLesson: SaveSchoolProgress = async next => {
    if (!await save(next)) return false;
    if (requested && program && next.index !== program.index) {
      setRequested(undefined);
      history.replaceState(null, '', studyAddress('learning', { tab: 'lesson' }));
    }
    return true;
  };
  const saveSetup: SaveSchoolProgress = async next => {
    if (!await save(next)) return false;
    showView('lesson');
    return true;
  };
  useEffect(() => {
    if (ready && requested && location.hash === '#lesson-workspace') {
      document.getElementById('lesson-workspace')?.scrollIntoView({ block: 'start' });
    }
  }, [ready, requested]);
  const previewBookmarks = showRequested?.grade === program?.grade ? bookmarks : undefined;
  if (ready && showRequested) return <section id="lesson-workspace" className={card + ' mx-auto max-w-3xl scroll-mt-32 space-y-4'}>
    <BackButton onClick={() => showView('menu')}>Вернуться к программе</BackButton>
    <p className="text-sm font-semibold text-sky-300">Разбор урока · {showRequested.grade} класс</p>
    <div className="flex flex-wrap items-start justify-between gap-2">
      <h1 className="text-2xl font-bold text-white">{showRequested.title}</h1>
      {previewBookmarks && <BookmarkButton id={topicBookmark(showRequested.id)} title={showRequested.title} label="В тетрадь" actions={previewBookmarks} />}
    </div>
    <p className="text-slate-200">{showRequested.problem}</p>
    <p className="text-slate-200">{showRequested.idea}</p>
    <SchoolExplanation lesson={showRequested} bookmarks={previewBookmarks} />
    <LessonConnections lessonId={showRequested.id} />
    <div className="flex flex-wrap gap-2">
      <a className={secondary + ' inline-flex'} href={studyAddress('learning')}>Моя учебная программа</a>
      {program && <a className={secondary + ' inline-flex'} href={studyAddress('learning', { tab: 'notebook' })}>Учебная тетрадь</a>}
    </div>
  </section>;
  return <div className="mx-auto max-w-4xl space-y-4 lg:max-w-none">
    <BackButton onClick={routeTheme ? () => showView('route') : view === 'menu' ? onBackToMenu : () => showView('menu')}>
      {routeTheme ? 'Вернуться к маршруту' : view === 'menu' ? 'Вернуться в главное меню' : 'Вернуться к разделам программы'}
    </BackButton>
    <section className={card + ' phyzix-panel-enter'}>
      <p className="mb-2 flex items-center gap-2 font-semibold text-sky-300">
        <GraduationCap className="size-5" aria-hidden="true" />Физика · {program ? program.grade + ' класс' : '7–11 классы'}
      </p>
      <h1 className="text-2xl font-extrabold text-white sm:text-3xl">Личная учебная программа</h1>
      {program && view !== 'menu' && <p className="mt-2 text-slate-300">{programSections.find(item => item.id === view)?.title}</p>}
    </section>
    {error && <p role="alert" className="rounded-xl border border-amber-500/50 p-3 text-slate-200">{error}</p>}
    {!ready && <p role="status" className="text-slate-400">Загружаем программу…</p>}
    {ready && !program && <>
      {account && guest && <section className={card}>
        <p className="text-slate-200">На этом устройстве есть гостевая программа.</p>
        <button className={secondary + ' mt-3'} disabled={busy} onClick={() => { void save(guest); }}>Перенести в аккаунт</button>
      </section>}
      <Setup save={saveSetup} busy={busy} />
    </>}
    {program && view === 'menu' && <SectionMenu label="Разделы учебной программы" items={programSections} onSelect={showView} />}
    {program && bookmarks && view === 'notebook' && <SchoolNotebook lessons={lessons} program={program} save={save} actions={bookmarks} />}
    {program && bookmarks && <div hidden={view !== 'lesson'} className="phyzix-panel-enter space-y-4">
      {step && !canOpenStep(program, now) && <section className={card} role="status">
        <h2 className="text-xl font-bold text-white">На сегодня готово</h2>
        <p className="mt-2 text-slate-300">В 00:00 по Москве откроется {step.kind === 'lesson' ? 'урок «' + step.lesson.title + '»' : 'контрольная по теме «' + step.theme.title + '»'}.</p>
      </section>}
      {step?.kind === 'lesson' && canOpenStep(program, now) && <SchoolLessonView
        key={step.id} step={step} program={program} save={saveLesson} busy={busy} bookmarks={bookmarks} reader={account ? login + ':' + account : 'guest'} />}
      {(!step || (step.kind === 'control' && canOpenStep(program, now))) &&
        <Assessment key={step?.id ?? 'final'} program={program} save={save} busy={busy} lessons={lessons} />}
    </div>}
    {program && bookmarks && view === 'route' &&
      <section className={card + ' phyzix-panel-enter'}>
        <h2 className="text-lg font-bold text-white">Маршрут</h2>
        <p className="mb-4 mt-2 text-slate-300">{program.index} из {steps.length} шагов · {paceLabels[program.pace]} темп · {goalLabels[program.goal]} уровень</p>
        {program.previousLessons.length > 0 && <p className="mb-3 text-sm text-slate-400">Уроки из прежнего маршрута отмечены в списке. Текущий маршрут начинается с вводной темы.</p>}
        {!routeTheme && <SectionMenu label="Темы маршрута" items={course.map(theme => ({ id: theme.id, title: theme.section + ' · ' + theme.title }))}
          onSelect={id => {
            setThemeId(id);
            pageAddress('learning', undefined, id, false, 'route');
            window.scrollTo({ top: 0 });
          }} />}
        {routeTheme && <div ref={reveal} className="space-y-2">
          <h3 className="text-base font-semibold text-white">{routeTheme.title}</h3>
          <ol className="mt-2 space-y-1 text-slate-300">{steps.filter(item => item.theme === routeTheme).map(item => {
            const index = steps.indexOf(item);
            return <li key={item.id} aria-current={index === program.index ? 'step' : undefined}>
              {index < program.index && <CheckCircle2 className="mr-1 inline size-4 text-emerald-500" aria-label="Пройдено" />}
              {item.kind === 'lesson' && index < program.index
                ? <details className="inline"><summary className="inline cursor-pointer text-sky-300">{item.lesson.title}</summary>
                  <div className="my-2 space-y-3">
                    <BookmarkButton id={topicBookmark(item.id)} title={item.lesson.title} label="В тетрадь" actions={bookmarks} />
                    <SchoolExplanation lesson={item.lesson} bookmarks={bookmarks} />
                  </div></details>
                : item.kind === 'lesson' ? item.lesson.title : 'Контрольная'}
              {program.previousLessons.includes(item.id) && <span className="ml-2 text-sm text-slate-400">Пройдено ранее</span>}
              {program.records[item.id] && <span className="ml-2 text-sm text-slate-400">{program.records[item.id].correct}/{program.records[item.id].total}</span>}
            </li>;
          })}</ol>
        </div>}
        {!routeTheme && <Reminders program={program} busy={busy} save={save} now={now} />}
      </section>}
  </div>;
}
