import { useScrollReveal } from './hooks/useScrollReveal';
import { pageAddress, pageChanged, readPageAddress, studyAddress, writePageAddress } from './utils/pageAddress';
import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  FlaskConical,
  Atom,
  Star,
  Trophy,
  Route,
  ChevronRight,
} from 'lucide-react';
const EngineeringCatalog = React.lazy(() => import('./components/EngineeringCatalog').then(module => ({default: module.EngineeringCatalog}))); 
const ContestSection = React.lazy(() => import('./components/ContestSection'));
const LearningSection = React.lazy(() => import('./components/LearningSection'));
const LessonPracticePage = React.lazy(() => import('./components/LessonPracticePage'));
import { TheorySection } from './components/TheorySection';
import { PracticeSection } from './components/PracticeSection';
import { FavoritesSection } from './components/FavoritesSection';
import { ThemeProvider } from './context/ThemeContext';
import { ThemeSelector } from './components/ThemeSelector';
import AccountProfile from './components/AccountProfile';
import { PWAInstallButton } from './components/PWAInstallButton';
import { PWAUpdateNotice } from './components/PWAUpdateNotice';
import { usePWAInstall } from './hooks/usePWAInstall';
import { FavoritesProvider } from './context/FavoritesContext';
import { linkedLesson } from './data/studyLinks';
import { LessonReturnLink } from './components/StudyConnections';
import type { PracticeTutorHint } from './utils/practiceTutor';

const mainSections = [
  { id: 'theory', title: 'Теория', icon: BookOpen },
  { id: 'practice', title: 'Практика', icon: FlaskConical },
  { id: 'catalog', title: 'Каталог', icon: Atom },
  { id: 'learning', title: 'Программа', icon: Route },
  { id: 'contest', title: 'Соревнования', icon: Trophy },
  { id: 'favorites', title: 'Избранное', icon: Star },
] as const;
type MainSection = 'home' | (typeof mainSections)[number]['id'];
const appFrame = 'mx-auto w-full max-w-7xl px-4 sm:px-6 lg:max-w-none lg:px-[clamp(2rem,4vw,5rem)]';

type InstallationProps = { installation: ReturnType<typeof usePWAInstall> };

function AddressAwareApp({ installation }: InstallationProps) {
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const restore = () => setRevision(value => value + 1);
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);
  return <MainApp key={revision} installation={installation} />;
}

function MainApp({ installation }: InstallationProps) {
  const reveal = useScrollReveal();
  const mainContent = useRef<HTMLElement>(null);
  useEffect(() => {
    let frame = 0;
    let animation: Animation | undefined;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const animatePage = () => {
      cancelAnimationFrame(frame);
      animation?.cancel();
      if (reducedMotion.matches) return;
      frame = requestAnimationFrame(() => {
        animation = mainContent.current?.animate([
          { opacity: 0.45, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ], { duration: 240, easing: 'cubic-bezier(.2, .75, .3, 1)' });
      });
    };
    window.addEventListener(pageChanged, animatePage);
    return () => {
      window.removeEventListener(pageChanged, animatePage);
      cancelAnimationFrame(frame);
      animation?.cancel();
    };
  }, []);
  const [address] = useState(readPageAddress);
  const openingSection: MainSection = mainSections.find(section => section.id === address.section)?.id ?? 'home';
  const [catalogId,setCatalogId]=useState<string|null>(openingSection === 'catalog' ? address.topic ?? null : null);
  const [openedFromTheory, setOpenedFromTheory] = useState(false);
  const theoryScroll = useRef(0);
  const [mainSection, setMainSection] = useState<MainSection>(openingSection);
  const [currentGrade, setCurrentGrade] = useState<number>(openingSection === 'practice' ? address.grade ?? 8 : 8);
  const [savedTask, setSavedTask] = useState<{ id: string; topicId: string }>();
  const [tutorInitial, setTutorInitial] = useState<{ prompt: string; hints?: PracticeTutorHint[] }>();
  const [selectedTopicIdForTheory, setSelectedTopicIdForTheory] = useState<string | undefined>(openingSection === 'theory' ? address.topic : undefined);
  const [selectedGradeForTheory, setSelectedGradeForTheory] = useState<number | undefined>(openingSection === 'theory' ? address.grade : undefined);

  const [theoryMenuRevision, setTheoryMenuRevision] = useState(0);
  const [initialTheoryTab, setInitialTheoryTab] = useState(openingSection === 'theory' ? address.tab : null);
  const [initialTheoryLab, setInitialTheoryLab] = useState(openingSection === 'theory' && address.lab);
  const originAddress = useRef('');
  const tutorFromOtherSection = useRef(false);
  const navigate = (section: MainSection) => {
    const current = readPageAddress();
    if (section === 'learning' && current.section === 'learning' && current.topic) {
      window.location.assign(studyAddress('learning'));
      return;
    }
    setSavedTask(undefined);
    tutorFromOtherSection.current = false;
    setTutorInitial(undefined);
    setOpenedFromTheory(false);
    pageAddress(section);
    if (section !== 'catalog') setCatalogId(null);
    if (section === 'theory') {
      setSelectedTopicIdForTheory(undefined);
      setInitialTheoryTab(null);
      setTheoryMenuRevision(value => value + 1);
      setSelectedGradeForTheory(undefined);
      setInitialTheoryLab(false);
    }
    setMainSection(section);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  // Switch to tutor practice view with pre-filled prompt
  const handleAskAIFromOtherView = (prompt: string, hints?: PracticeTutorHint[]) => {
    const grade = prompt.match(/([7-9]|1[01])\s*класс/i)?.[1];
    if (grade) setCurrentGrade(Number(grade));
    setTutorInitial({ prompt, hints });
    const address = readPageAddress();
    tutorFromOtherSection.current = address.section !== 'practice';
    pageAddress('practice', grade ? Number(grade) : currentGrade, address.section === 'practice' ? address.topic : undefined, false, 'tutor');
    setMainSection('practice');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleSelectTopicFromFavorites = (topicId: string, grade?: number) => {
    setInitialTheoryLab(false);
    setSelectedTopicIdForTheory(topicId);
    setInitialTheoryTab(null);
    setTheoryMenuRevision(value => value + 1);
    pageAddress('theory', grade, topicId);
    if (grade) {
      setSelectedGradeForTheory(grade);
    }
    setMainSection('theory');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCatalogDevice = (id: string) => {
    const fromTheory = mainSection === 'theory';
    if (fromTheory) {
      theoryScroll.current = window.scrollY;
      originAddress.current = location.search;
    }
    pageAddress('catalog', undefined, id);
    setOpenedFromTheory(fromTheory);
    setCatalogId(id);
    setMainSection('catalog');
    window.scrollTo({ top: 0 });
  };

  const returnToTheory = () => {
    if (originAddress.current) writePageAddress('/' + originAddress.current);
    else pageAddress('theory');
    setMainSection('theory');
    setCatalogId(null);
    setOpenedFromTheory(false);
    requestAnimationFrame(() => window.scrollTo({ top: theoryScroll.current, behavior: 'instant' }));
  };
  const activeAddress = readPageAddress();
  const lessonPractice = activeAddress.section === 'practice' ? linkedLesson(activeAddress.lessonPractice) : undefined;
  const sectionTitle = mainSections.find(section => section.id === mainSection)?.title;

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-slate-100 flex flex-col selection:bg-sky-500/30 selection:text-sky-200 transition-colors duration-250">
      <header className="sticky top-0 z-40 border-b border-slate-800 bg-[var(--bg-header)] backdrop-blur-md">
        <div className={appFrame + ' flex min-h-16 flex-wrap items-center justify-between gap-x-3 gap-y-2 py-2'}>
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <a href="/" aria-label="PHYZIX — главное меню" className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg font-extrabold text-white focus-visible:outline-sky-400"
              onClick={event => {
                if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                navigate('home');
              }}>
              <img src="/phyzix-192.png" alt="" width={36} height={36} />
              <span>PHYZI<span className="text-sky-300">X</span></span>
              {sectionTitle && <span className="text-sm font-semibold text-sky-300">Меню</span>}
            </a>
            {sectionTitle && <span className="hidden items-center gap-2 text-sm font-semibold text-slate-400 sm:inline-flex">
              <ChevronRight className="size-4" aria-hidden="true" />{sectionTitle}
            </span>}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {mainSection === 'home' && <PWAInstallButton installation={installation} />}
            <ThemeSelector />
            <AccountProfile openProgram={() => navigate('learning')} />
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main ref={mainContent} className={appFrame + ' phyzix-panel-enter flex-1 space-y-6 py-6'}>
        {mainSection === 'home' && <section className="mx-auto max-w-2xl space-y-5 lg:max-w-none" aria-labelledby="main-menu-title">
          <h1 id="main-menu-title" className="text-2xl font-extrabold text-white sm:text-3xl">Главное меню</h1>
          <nav aria-label="Основные разделы" className="grid gap-2 lg:grid-cols-2">
            {mainSections.map(({ id, title, icon: Icon }) => <a key={id} ref={reveal} href={studyAddress(id)}
              onClick={event => {
                if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                navigate(id);
              }}
              className="phyzix-action flex min-h-14 items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 px-4 text-base font-semibold text-white hover:border-sky-500 hover:bg-slate-800 focus-visible:outline-sky-400">
              <Icon className="size-5 shrink-0 text-sky-300" aria-hidden="true" />
              {title}
              <ChevronRight className="phyzix-action-end ml-auto size-4 shrink-0 text-slate-400" aria-hidden="true" />
            </a>)}
          </nav>
        </section>}
        {(mainSection === 'catalog' || mainSection === 'practice') && <LessonReturnLink id={activeAddress.fromLesson} />}
        {mainSection === 'catalog' && (
          <React.Suspense fallback={<p className="text-slate-400 text-sm py-8">Открываем инженерный каталог…</p>}>
            <EngineeringCatalog
              initialId={catalogId}
              fromLesson={activeAddress.fromLesson}
              onBackToTheory={openedFromTheory ? returnToTheory : undefined}
              onCloseInitialDevice={() => setCatalogId(null)}
              onBackToMenu={() => navigate('home')}
            />
          </React.Suspense>
        )}
        {(mainSection === 'theory' || openedFromTheory) && (
          <div hidden={mainSection !== 'theory'}>
            <TheorySection
              key={theoryMenuRevision}
              initialTab={initialTheoryTab}
              onAskAI={handleAskAIFromOtherView}
              initialTopicId={selectedTopicIdForTheory}
              initialGrade={selectedGradeForTheory}
              initialLab={initialTheoryLab}
              onBackToMenu={() => navigate('home')}
              onOpenCatalogDevice={openCatalogDevice}
            />
          </div>
        )}

        {mainSection === 'practice' && (lessonPractice ? (
          <React.Suspense fallback={<p role="status">Открываем практику…</p>}>
            <LessonPracticePage lesson={lessonPractice} level={activeAddress.level} savedQuestion={activeAddress.tab} />
          </React.Suspense>
        ) : (
          <PracticeSection
            currentGrade={currentGrade}
            onSelectGrade={(g) => setCurrentGrade(g)}
            initialPrompt={tutorInitial?.prompt}
            initialHints={tutorInitial?.hints}
            initialTopicId={savedTask?.topicId ?? readPageAddress().topic}
            initialTaskId={savedTask?.id ?? activeAddress.task}
            onClearInitialPrompt={() => setTutorInitial(undefined)}
            onAskAI={handleAskAIFromOtherView}
            onBackToMenu={() => navigate('home')}
            onBackFromTutor={tutorFromOtherSection.current ? () => history.back() : undefined}
          />
        ))}

        {mainSection === 'contest' && <React.Suspense fallback={<p role="status">Загружаем соревнования…</p>}>
          <ContestSection onBack={() => navigate('home')} />
        </React.Suspense>}
        {mainSection === 'learning' && (
          <React.Suspense fallback={<p role="status">Открываем программу…</p>}>
            <LearningSection onBackToMenu={() => navigate('home')} />
          </React.Suspense>
        )}

        {mainSection === 'favorites' && (
          <FavoritesSection
            onBackToMenu={() => navigate('home')}
            onSelectInvention={openCatalogDevice}
            onSelectTopic={handleSelectTopicFromFavorites}
            onSolveTask={(task) => {
              setSavedTask({ id: task.id, topicId: task.topicId });
              setCurrentGrade(task.grade);
              pageAddress('practice', task.grade, task.topicId);
              setMainSection('practice');
            }}
            onAskAI={handleAskAIFromOtherView}
          />
        )}
      </main>

      <footer className="border-t border-slate-800 px-4 py-3 text-center text-sm text-slate-400">
        PHYZIX
      </footer>
    </div>
  );
}

export default function App() {
  const installation = usePWAInstall();
  return (
    <ThemeProvider>
      <FavoritesProvider>
        <div className="phyzix-intro" aria-hidden="true">
          <div className="phyzix-intro-mark">
            <span className="phyzix-intro-orbit" />
            <img src="/phyzix-192.png" alt="" width={96} height={96} />
          </div>
          <span className="phyzix-intro-name">PHYZI<span>X</span></span>
        </div>
        <AddressAwareApp installation={installation} />
        <PWAUpdateNotice />
      </FavoritesProvider>
    </ThemeProvider>
  );
}
