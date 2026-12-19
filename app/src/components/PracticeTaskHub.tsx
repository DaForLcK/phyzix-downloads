import { currentLiteratureSet, findSimilarLiteratureTask, isGradableLiteratureTask, literatureLevel, literatureLevels, literaturePool, literatureSetKey, matchesPracticeQuery, restartLiteratureSet, savedLiteratureSet, type LiteratureLevel, type LiteratureSelection } from '../data/literatureSets';
import { practiceTypeCorrections } from '../data/practiceAudit';
import { copyText } from '../utils/clipboard';
import { pageAddress, readPageAddress } from '../utils/pageAddress';
import { PracticeTopicConnections } from './StudyConnections';
import { ContextHelper } from './ContextHelper';
import { practiceHelp } from '../utils/contextHelp';
import { findPracticeTask, literaturePracticeTasks, loadPracticeLiterature } from '../data/practiceSelections';
import { practiceOutcome, practiceOutcomes, readVerifiedPracticeTasks, recordVerifiedPracticeTask } from '../utils/progress';
import { isFormulaAnswer, matchesWrittenAnswer } from '../utils/answerMatcher';
import { practiceAnswerFields, practiceAttemptHints, type PracticeTutorHint } from '../utils/practiceTutor';
import { StudyHeader } from './StudyHeader';
import { useScrollReveal } from '../hooks/useScrollReveal';
import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  PRACTICE_TOPICS,
  PracticeTask,
  PracticeTopicMeta,
  TaskType,
} from '../data/practiceTaskBank';
import { useFavorites } from '../context/FavoritesContext';
import {
  Lightbulb,
  Star,
  Search,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  Award,
  Compass,
} from 'lucide-react';

const byDifficulty = (a: PracticeTask, b: PracticeTask) =>
  literatureLevels.indexOf(literatureLevel(a.difficulty)) - literatureLevels.indexOf(literatureLevel(b.difficulty));

const answerFieldKey = (task: PracticeTask, index: number) => task.answerParts?.length ? `${task.id}:${index}` : task.id;
type SearchScope = 'set' | 'topic' | 'bank';

interface PracticeTaskHubProps {
  onSelectGrade: (grade: number) => void;
  initialGrade?: number;
  initialTopicId?: string;
  targetTaskId?: string;
  onAskAI: (prompt: string, hints?: PracticeTutorHint[]) => void;
}

export const PracticeTaskHub: React.FC<PracticeTaskHubProps> = ({
  onSelectGrade,
  initialGrade = 7,
  initialTopicId,
  targetTaskId,
  onAskAI,
}) => {
  const { toggleFavorite, isFavorite, favorites } = useFavorites();
  const [submittedHints, setSubmittedHints] = useState<Record<string, PracticeTutorHint[]>>({});
  const revealTask = useScrollReveal();
  const [selectedGrade, setSelectedGrade] = useState<number>(() => PRACTICE_TOPICS.find(topic => topic.id === initialTopicId)?.grade ?? initialGrade);

  // Available topics for selected grade
  const gradeTopics = useMemo(() => {
    return PRACTICE_TOPICS.filter((t) => t.grade === selectedGrade);
  }, [selectedGrade]);

  const [selectedTopicId, setSelectedTopicId] = useState<string>(() => {
    if (initialTopicId && PRACTICE_TOPICS.some((t) => t.id === initialTopicId)) {
      return initialTopicId;
    }
    return gradeTopics[0]?.id || 'archimedes-7';
  });

  // Ensure topic aligns with selected grade or initialTopicId
  useEffect(() => {
    if (initialTopicId && PRACTICE_TOPICS.some((t) => t.id === initialTopicId)) {
      setSelectedTopicId(initialTopicId);
      const matched = PRACTICE_TOPICS.find((t) => t.id === initialTopicId);
      if (matched && matched.grade !== selectedGrade) {
        setSelectedGrade(matched.grade);
      }
    }
  }, [initialTopicId]);

  useEffect(() => {
    const existsInGrade = gradeTopics.some((t) => t.id === selectedTopicId);
    if (!existsInGrade && gradeTopics.length > 0) {
      setSelectedTopicId(gradeTopics[0].id);
    }
  }, [gradeTopics, selectedTopicId]);

  const currentTopic = useMemo(() => {
    return (
      PRACTICE_TOPICS.find((t) => t.id === selectedTopicId) ||
      gradeTopics[0] ||
      PRACTICE_TOPICS[0]
    );
  }, [selectedTopicId, gradeTopics]);

  type BankStatus = 'loading' | 'ready' | 'failed';
  const [topicLoad, setTopicLoad] = useState<{ id: string; status: BankStatus }>();
  const topicRequest = useRef(0);
  const bankStatus = topicLoad?.id === currentTopic.id ? topicLoad.status : 'loading';
  const loadBank = () => {
    const id = currentTopic.id;
    const request = ++topicRequest.current;
    setTopicLoad({ id, status: 'loading' });
    const finish = (status: BankStatus) => { if (request === topicRequest.current) setTopicLoad({ id, status }); };
    void loadPracticeLiterature(id).then(() => finish('ready'), () => finish('failed'));
  };
  useEffect(loadBank, [currentTopic.id]);

  const [changedSets, setChangedSets] = useState<Record<string, LiteratureSelection>>({});
  const topicBank = useMemo(() => bankStatus === 'ready' ? literaturePracticeTasks(currentTopic.id).filter(isGradableLiteratureTask) : [], [bankStatus, currentTopic.id]);
  const [allBankStatus, setAllBankStatus] = useState<BankStatus | 'idle'>('idle');
  const fullBank = useMemo(() => allBankStatus === 'ready' ? PRACTICE_TOPICS.flatMap(topic => literaturePracticeTasks(topic.id)).filter(isGradableLiteratureTask) : [], [allBankStatus]);
  const pools = useMemo(() => ({
    qualitative: literaturePool(topicBank, 'qualitative'),
    quantitative: literaturePool(topicBank, 'quantitative'),
  }), [topicBank]);
  const savedSets = useMemo(() => {
    const readSet = (type: TaskType): LiteratureSelection | undefined => {
      const key = literatureSetKey(currentTopic.id, type);
      if (changedSets[key]) return changedSets[key];
      return savedLiteratureSet(localStorage, currentTopic.id, type);
    };
    return { qualitative: readSet('qualitative'), quantitative: readSet('quantitative') };
  }, [changedSets, currentTopic.id]);
  const allTopicTasks = useMemo(() => [
    ...currentLiteratureSet(pools.qualitative, savedSets.qualitative),
    ...currentLiteratureSet(pools.quantitative, savedSets.quantitative),
  ], [pools, savedSets]);
  const [restartNotice, setRestartNotice] = useState<{ key: string; count: number }>();

  const [linkedPractice] = useState(() => {
    const address = readPageAddress();
    return address.section === 'practice' && address.fromLesson ? address : undefined;
  });
  const [savedView] = useState(() => {
    if (linkedPractice) return {};
    try { return JSON.parse(sessionStorage.getItem('phyzix_practice_view') ?? '{}') ?? {}; }
    catch { return {}; }
  });
  const [visibleCount, setVisibleCount] = useState<number>(savedView.visibleCount ?? 20);
  const [selectedType, setSelectedType] = useState<TaskType>(savedView.selectedType === 'quantitative' ? 'quantitative' : 'qualitative');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'all' | LiteratureLevel>(() => {
    const saved = linkedPractice?.level ?? savedView.selectedDifficulty;
    if (saved === 'olympiad') return 'hard';
    return literatureLevels.includes(saved) ? saved : 'all';
  });
  const [searchQuery, setSearchQuery] = useState<string>(savedView.searchQuery ?? '');
  const [statusFilter, setStatusFilter] = useState<'all' | 'solved' | 'unsolved' | 'favorites'>(savedView.statusFilter ?? 'all');
  const [searchScope, setSearchScope] = useState<SearchScope>(() =>
    savedView.searchQuery?.trim() && (savedView.searchScope === 'topic' || savedView.searchScope === 'bank') ? savedView.searchScope : 'set');
  const globalSearch = searchScope === 'bank' && !!searchQuery.trim();
  const loadAll = () => {
    setAllBankStatus('loading');
    void loadPracticeLiterature().then(() => setAllBankStatus('ready'), () => setAllBankStatus('failed'));
  };
  useEffect(() => { if (globalSearch && allBankStatus === 'idle') loadAll(); }, [globalSearch, allBankStatus]);
  const listStatus = globalSearch && allBankStatus !== 'idle' ? allBankStatus : bankStatus;
  const selectedSetKey = literatureSetKey(currentTopic.id, selectedType);
  const restartDifficulty = selectedDifficulty === 'all' ? undefined : selectedDifficulty;
  const matchesRestartLevel = (task: PracticeTask) => !restartDifficulty || literatureLevel(task.difficulty) === restartDifficulty;
  const restartLevelCount = allTopicTasks.filter(task => task.type === selectedType && matchesRestartLevel(task)).length;
  const reserveCount = pools[selectedType].filter(matchesRestartLevel).length - restartLevelCount;

  const restartSelectedSet = () => {
    const next = restartLiteratureSet(pools[selectedType], savedSets[selectedType], Math.random, restartDifficulty, new Set(verifiedTaskIds));
    const outgoing = new Set(allTopicTasks.filter(task => task.type === selectedType).map(task => task.id));
    setRestartNotice({ key: selectedSetKey, count: next.current.filter(id => !outgoing.has(id)).length });
    setChangedSets(previous => ({ ...previous, [selectedSetKey]: next }));
    try { localStorage.setItem(selectedSetKey, JSON.stringify(next)); } catch {}
    setSearchQuery('');
    setStatusFilter('all');
    setVisibleCount(20);
  };

  useEffect(() => {
    try {
      sessionStorage.setItem('phyzix_practice_view', JSON.stringify({ visibleCount, selectedType, selectedDifficulty, searchQuery, statusFilter, searchScope }));
    } catch {}
  }, [visibleCount, selectedType, selectedDifficulty, searchQuery, statusFilter, searchScope]);

  useEffect(() => {
    if (bankStatus !== 'ready') return;
    const key = 'phyzix_practice_scroll_' + currentTopic.id;
    const saveScroll = () => {
      try { sessionStorage.setItem(key, String(window.scrollY)); } catch {}
    };
    if (!targetTaskId) {
      try { window.scrollTo(0, Number(sessionStorage.getItem(key) ?? 0)); } catch {}
    }
    window.addEventListener('scroll', saveScroll, { passive: true });
    return () => window.removeEventListener('scroll', saveScroll);
  }, [bankStatus, currentTopic.id, targetTaskId]);

  // State for expanding/collapsing detailed progress statistics
  const [isProgressExpanded, setIsProgressExpanded] = useState<boolean>(false);
  const [progressTarget, setProgressTarget] = useState<{ id: string; keepDifficulty?: boolean }>();
  const [similarTask, setSimilarTask] = useState<{ task: PracticeTask; originId: string; scroll: number; seen: Set<string> }>();
  const similarHeading = useRef<HTMLHeadingElement>(null);
  const [verifiedTaskIds, setVerifiedTaskIds] = useState(() => readVerifiedPracticeTasks(localStorage));

  // Interactive answer state: Record<taskId, userAnswer>
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('phyzix_practice_drafts') ?? '{}');
      return Object.fromEntries(Object.entries(saved).flatMap(([key, value]) =>
        typeof value === 'string' ? [[key, value]] : []));
    } catch { return {}; }
  });
  useEffect(() => {
    try { localStorage.setItem('phyzix_practice_drafts', JSON.stringify(answers)); } catch {}
  }, [answers]);
  // Validation status: Record<taskId, 'correct' | 'wrong'>
  const [taskStatus, setTaskStatus] = useState<Record<string, 'correct' | 'wrong'>>({});
  // Solution accordion open state: Record<taskId, boolean>
  const [openSolutions, setOpenSolutions] = useState<Record<string, boolean>>({});
  // Copied state
  const [copiedTaskId, setCopiedTaskId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  useEffect(() => () => {
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
  }, []);

  const [viewedSolutions, setViewedSolutions] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('physics_practice_viewed_solutions');
      if (saved) {
        const arr: string[] = JSON.parse(saved);
        const map: Record<string, boolean> = {};
        arr.forEach((id) => (map[id] = true));
        return map;
      }
    } catch (e) {}
    return {};
  });

  const [taskAttempts, setTaskAttempts] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem('physics_practice_attempts');
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
      }
    } catch (e) {}
    return {};
  });

  // Scroll to targetTaskId if provided
  useEffect(() => {
    const taskId = progressTarget?.id ?? targetTaskId;
    if (taskId && bankStatus === 'ready') {
      // Reset filter so target task is definitely visible
      const task = findPracticeTask(taskId);
      if (!task || task.topicId !== currentTopic.id || !isGradableLiteratureTask(task)) return;
      setSelectedType(task.type);
      if (!progressTarget?.keepDifficulty) setSelectedDifficulty('all');
      setStatusFilter('all');
      setSearchQuery('');
      setSearchScope('set');
      setSimilarTask(undefined);

      const scroll = setTimeout(() => {
        const el = document.getElementById(`task-card-${taskId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.classList.add('ring-2', 'ring-sky-400', 'ring-offset-2', 'ring-offset-slate-900');
          setTimeout(() => {
            el.classList.remove('ring-2', 'ring-sky-400', 'ring-offset-2', 'ring-offset-slate-900');
          }, 3000);
        }
      }, 300);
      return () => clearTimeout(scroll);
    }
  }, [targetTaskId, progressTarget, bankStatus, currentTopic.id]);

  useEffect(() => {
    if (!similarTask) return;
    similarHeading.current?.focus({ preventScroll: true });
    similarHeading.current?.scrollIntoView({ block: 'start' });
  }, [similarTask]);

  const openSimilarTask = (task: PracticeTask, next: PracticeTask) => {
    setSimilarTask({
      task: next,
      originId: similarTask?.originId ?? task.id,
      scroll: similarTask?.scroll ?? window.scrollY,
      seen: new Set([...(similarTask?.seen ?? []), task.id, next.id]),
    });
  };

  const goBackFromSimilar = () => {
    if (!similarTask) return;
    const { originId, scroll } = similarTask;
    setSimilarTask(undefined);
    requestAnimationFrame(() => {
      window.scrollTo({ top: scroll, behavior: 'instant' });
      document.getElementById(`similar-from-${originId}`)?.focus({ preventScroll: true });
    });
  };

  const markViewedSolution = (taskId: string) => {
    if (viewedSolutions[taskId] || verifiedTaskIds.includes(taskId)) return;
    const next = { ...viewedSolutions, [taskId]: true };
    try {
      const ids = Object.keys(next).filter(id => next[id]);
      localStorage.setItem('physics_practice_viewed_solutions', JSON.stringify(ids));
    } catch {}
    setViewedSolutions(next);
  };

  const recordAttempt = (taskId: string) => {
    setTaskAttempts((prev) => {
      const current = prev[taskId] || 0;
      const next = { ...prev, [taskId]: current + 1 };
      try {
        localStorage.setItem('physics_practice_attempts', JSON.stringify(next));
      } catch (e) {}
      return next;
    });
  };

  const handleCheckAnswer = (task: PracticeTask, e?: React.FormEvent) => {
    e?.preventDefault();
    if (!isGradableLiteratureTask(task) || verifiedTaskIds.includes(task.id)) return;
    const fields = practiceAnswerFields(task);
    const entered = fields.map((_, index) => answers[answerFieldKey(task, index)]?.trim() ?? '');
    if (entered.some(value => !value)) return;
    recordAttempt(task.id);

    const hints = practiceAttemptHints(task, entered);
    setSubmittedHints(previous => ({ ...previous, [task.id]: hints }));
    if (hints.length === 0) {
      setTaskStatus((prev) => ({ ...prev, [task.id]: 'correct' }));
      recordVerifiedPracticeTask(localStorage, task.id);
      setVerifiedTaskIds(previous => previous.includes(task.id) ? previous : [...previous, task.id]);
    } else {
      setTaskStatus((prev) => ({ ...prev, [task.id]: 'wrong' }));
    }
  };

  const handleCopyTask = async (task: PracticeTask) => {
    const answer = task.acceptableAnswers.length ? `\n\nОтвет: ${task.acceptableAnswers[0]} ${task.unit || ''}` : '';
    const text = `${task.topicTitle}\n${task.title}\n\n${task.condition}${answer}`;
    const ok = await copyText(text);
    if (!ok) return;
    setCopiedTaskId(task.id);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedTaskId(null), 2000);
  };

  const savedTasks = useMemo(() => {
    const activeIds = new Set(allTopicTasks.map(task => task.id));
    const requestedIds = new Set(favorites.tasks);
    if (targetTaskId) requestedIds.add(targetTaskId);
    return [...requestedIds].flatMap(id => {
      if (activeIds.has(id) || !id.startsWith(currentTopic.id + '-')) return [];
      const task = findPracticeTask(id);
      return task?.topicId === currentTopic.id && isGradableLiteratureTask(task) && (bankStatus === 'ready' || !task.reference) ? [task] : [];
    });
  }, [allTopicTasks, bankStatus, currentTopic.id, favorites.tasks, targetTaskId]);

  // Filtered tasks
  const query = searchQuery.trim().toLowerCase();
  const extraTasks = savedTasks.filter(task => statusFilter === 'favorites' || task.id === targetTaskId);
  const similar = similarTask?.task;
  const candidates = searchScope === 'set' ? [...allTopicTasks, ...extraTasks]
    : searchScope === 'topic' ? topicBank
    : query ? fullBank : [];
  const verified = new Set(verifiedTaskIds);
  const foundTasks = candidates.filter(task => (searchScope !== 'set' || task.type === selectedType) && matchesPracticeQuery(task, query));
  const matchesStatus = (task: PracticeTask, status: typeof statusFilter) => status === 'all' ||
    (status === 'solved' && verified.has(task.id)) ||
    (status === 'unsolved' && !verified.has(task.id)) ||
    (status === 'favorites' && isFavorite('tasks', task.id));
  const matchesDifficulty = (task: PracticeTask) => selectedDifficulty === 'all' || literatureLevel(task.difficulty) === selectedDifficulty;
  const matchingTasks = foundTasks.filter(task => matchesStatus(task, statusFilter));
  const matchingLevel = foundTasks.filter(matchesDifficulty);
  const filteredTasks = matchingTasks
    .filter(matchesDifficulty)
    .sort(byDifficulty);

  const targetIndex = filteredTasks.findIndex(task => task.id === (progressTarget?.id ?? targetTaskId));
  const visibleTasks = similar ? [similar] : filteredTasks.slice(0, Math.max(visibleCount, targetIndex + 1));

  const progressTasks = allTopicTasks.filter(task => task.type === selectedType).sort(byDifficulty);
  const activeCount = progressTasks.length;
  const statusFor = (task: PracticeTask) => practiceOutcome(
    verified.has(task.id),
    taskAttempts[task.id] ?? 0,
    !!viewedSolutions[task.id],
  );
  const verifiedCount = progressTasks.filter(task => verified.has(task.id)).length;
  const solvedPct = Math.round((verifiedCount / Math.max(1, activeCount)) * 100);
  const qualitativeCount = allTopicTasks.filter(task => task.type === 'qualitative').length;
  const quantitativeCount = allTopicTasks.length - qualitativeCount;

  // Difficulty colors & names
  const difficultyBadge = (diff: LiteratureLevel) => {
    switch (diff) {
      case 'easy':
        return {
          label: 'Легкая',
          dot: 'bg-emerald-400',
        };
      case 'medium':
        return {
          label: 'Средняя',
          dot: 'bg-amber-400',
        };
      case 'hard':
        return {
          label: 'Сложная',
          dot: 'bg-rose-400',
        };
    }
  };

  return (
    <div className="space-y-6">
      <StudyHeader title="Практикум по физике" grades={{
        selected: selectedGrade,
        onSelect: grade => {
          if (grade === selectedGrade) return;
          const firstTopic = PRACTICE_TOPICS.find(topic => topic.grade === grade);
          pageAddress('practice', grade, firstTopic?.id);
          onSelectGrade(grade);
          setSelectedGrade(grade);
          if (firstTopic) setSelectedTopicId(firstTopic.id);
          setProgressTarget(undefined);
          setSimilarTask(undefined);
        },
      }}>
        <nav aria-label="Темы практики" className="section-switch no-scrollbar flex min-w-0 items-center gap-1.5 overflow-x-auto border-t border-slate-800/80 p-1 pt-3">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0 mr-1">
            Темы
          </span>
          {gradeTopics.map((topic) => {
            const isSelected = selectedTopicId === topic.id;

            return (
              <button
                type="button"
                key={topic.id}
                aria-pressed={isSelected}
                onClick={() => { pageAddress('practice', selectedGrade, topic.id); setSelectedTopicId(topic.id); setProgressTarget(undefined); setSimilarTask(undefined); }}
                className={`border px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                  isSelected
                    ? 'border-sky-400 bg-sky-600 text-white shadow-sm ring-1 ring-sky-400/30'
                    : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                {topic.shortName}
              </button>
            );
          })}
        </nav>
      </StudyHeader>

      {/* Topic Overview Card & Progress */}
      <section key={currentTopic.id} aria-labelledby="practice-topic-title" className="phyzix-panel-enter rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
        <div className={`grid gap-4 ${isProgressExpanded ? '' : 'lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)] lg:items-start'}`}>
          <div className="min-w-0">
            <p className="mb-2 text-xs text-sky-400">{currentTopic.grade} класс</p>
            <h3 id="practice-topic-title" className="text-xl font-bold text-white sm:text-2xl">
              {currentTopic.title}
            </h3>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
              {currentTopic.description}
            </p>
            <PracticeTopicConnections topicId={currentTopic.id} fromLesson={readPageAddress().fromLesson} />
          </div>

          <div className="min-w-0 space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <button type="button" aria-expanded={isProgressExpanded}
              onClick={() => setIsProgressExpanded(expanded => !expanded)}
              className="group flex w-full flex-wrap items-center justify-between gap-2 rounded text-left text-xs focus-visible:outline-sky-400">
              <span className="text-slate-300 font-bold group-hover:text-sky-300 transition-colors flex items-center gap-1.5">
                <span>Проверено в наборе</span>
                {isProgressExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5 text-sky-400" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-sky-400" />
                )}
              </span>
              <span className="text-emerald-400 font-mono font-bold">
                {verifiedCount} / {activeCount} ({solvedPct}%)
              </span>
            </button>
            <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all duration-300"
                style={{ width: `${solvedPct}%` }}
              />
            </div>

            {/* Expandable Extended Cube Statistics */}
            {isProgressExpanded && (
              <div
                className="pt-2 border-t border-slate-800/80 space-y-2 animate-in fade-in duration-200"
              >
                <dl className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-400">
                  {literatureLevels.map(level => {
                    const tasks = progressTasks.filter(task => literatureLevel(task.difficulty) === level);
                    const solved = tasks.filter(task => verified.has(task.id)).length;
                    return (
                      <div key={level}>
                        <dt className="font-semibold text-slate-200">{difficultyBadge(level).label}</dt>
                        <dd>Проверено {solved} из {tasks.length}</dd>
                      </div>
                    );
                  })}
                </dl>
                <dl className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
                  {Object.entries(practiceOutcomes).map(([key, outcome]) => (
                    <div key={key} className="flex items-center gap-1.5">
                      <span className={`h-2.5 w-2.5 rounded-sm border ${outcome.color}`} aria-hidden="true" />
                      <dt>{outcome.label}</dt>
                      <dd className="font-semibold text-slate-200">{progressTasks.filter(task => statusFor(task) === key).length}</dd>
                    </div>
                  ))}
                </dl>
                <p className="text-xs text-slate-400">
                  Попыток: {progressTasks.reduce((sum, task) => sum + (taskAttempts[task.id] ?? 0), 0)}
                </p>
                <div className="flex flex-wrap gap-1 p-2 rounded-lg bg-slate-900 border border-slate-800">
                  {progressTasks.map(task => {
                    const outcome = practiceOutcomes[statusFor(task)];
                    const tooltip = `${difficultyBadge(literatureLevel(task.difficulty)).label} задача. ${outcome.label}.`;
                    return (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => {
                          const card = document.getElementById(`task-card-${task.id}`);
                          if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
                          else setProgressTarget({ id: task.id });
                        }}
                        className={`h-3.5 w-3.5 rounded-sm border ${outcome.color} hover:ring-1 hover:ring-sky-300 focus-visible:ring-2 focus-visible:ring-sky-400`}
                        title={tooltip}
                        aria-label={tooltip}
                      />
                    );
                  })}
                </div>
              </div>
            )}

          </div>
        </div>

      </section>

      {similar && <div className="space-y-2 border-b border-slate-800 pb-3">
        <button type="button" onClick={goBackFromSimilar} className="text-sm font-semibold text-sky-300">← Назад к задаче</button>
        <h3 className="scroll-mt-24 font-semibold text-white" tabIndex={-1} ref={similarHeading}>Похожая задача · {similar.title}</h3>
      </div>}
      {!similar && <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Type Filter Buttons */}
          <div className="section-switch flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-slate-800 bg-slate-950 p-1 text-xs">
            <button
              aria-pressed={selectedType === 'qualitative'}
              onClick={() => { setSelectedType('qualitative'); setSelectedDifficulty('all'); setStatusFilter('all'); setSearchScope('set'); setVisibleCount(20); }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all ${
                selectedType === 'qualitative'
                  ? 'bg-sky-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5 text-indigo-300" />
              <span>На понимание ({qualitativeCount})</span>
            </button>
            <button
              aria-pressed={selectedType === 'quantitative'}
              onClick={() => { setSelectedType('quantitative'); setSelectedDifficulty('all'); setStatusFilter('all'); setSearchScope('set'); setVisibleCount(20); }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all ${
                selectedType === 'quantitative'
                  ? 'bg-sky-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Award className="w-3.5 h-3.5 text-emerald-300" />
              <span>Количественные ({quantitativeCount})</span>
            </button>
          </div>

          {bankStatus === 'ready' && searchScope === 'set' && (
            <button type="button" disabled={!reserveCount}
              className="rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold text-sky-300 disabled:opacity-50"
              onClick={restartSelectedSet}>
              Перезапустить набор
            </button>
          )}

          {/* Difficulty Filter Buttons */}
          <div className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-1 text-xs">
            <button
              onClick={() => setSelectedDifficulty('all')}
              aria-pressed={selectedDifficulty === 'all'}
              className={`px-2.5 py-1.5 rounded-lg font-medium whitespace-nowrap transition-all ${
                selectedDifficulty === 'all'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Все сложности
            </button>
            <button
              onClick={() => setSelectedDifficulty('easy')}
              aria-pressed={selectedDifficulty === 'easy'}
              disabled={!matchingTasks.some(task => task.difficulty === 'easy')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-medium whitespace-nowrap transition-all disabled:opacity-40 ${
                selectedDifficulty === 'easy'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>Легкие ({matchingTasks.filter(task => task.difficulty === 'easy').length})</span>
            </button>
            <button
              onClick={() => setSelectedDifficulty('medium')}
              aria-pressed={selectedDifficulty === 'medium'}
              disabled={!matchingTasks.some(task => task.difficulty === 'medium')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-medium whitespace-nowrap transition-all disabled:opacity-40 ${
                selectedDifficulty === 'medium'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <span>Средние ({matchingTasks.filter(task => task.difficulty === 'medium').length})</span>
            </button>
            <button
              onClick={() => setSelectedDifficulty('hard')}
              aria-pressed={selectedDifficulty === 'hard'}
              disabled={!matchingTasks.some(task => literatureLevel(task.difficulty) === 'hard')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-medium whitespace-nowrap transition-all disabled:opacity-40 ${
                selectedDifficulty === 'hard'
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-rose-400" />
              <span>Сложные ({matchingTasks.filter(task => literatureLevel(task.difficulty) === 'hard').length})</span>
            </button>
          </div>
        </div>

        {bankStatus === 'ready' && searchScope === 'set' && (!reserveCount || restartNotice?.key === selectedSetKey) && (
          <p role="status" className="text-xs text-slate-400">
            {!reserveCount && 'Новых задач для перезапуска нет.'}
            {restartNotice?.key === selectedSetKey && ' Заменено задач: ' + restartNotice.count + '.'}
          </p>
        )}

        {/* Search & Status Controls */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <div className="relative min-w-0 basis-full sm:flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={event => {
                const next = event.target.value;
                setSearchQuery(next);
                setVisibleCount(20);
                if (!next.trim()) setSearchScope('set');
              }}
              aria-label="Поиск по задачнику"
              placeholder="Поиск по тексту или номеру"
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 transition-all"
            />
          </div>

          <select value={statusFilter} aria-label="Статус задачи"
            onChange={event => { setStatusFilter(event.target.value as typeof statusFilter); setVisibleCount(20); }}
            className="w-full sm:w-auto rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200"
          >
            <option value="all">Все статусы</option>
            <option value="unsolved" disabled={!matchingLevel.some(task => matchesStatus(task, 'unsolved'))}>Без подтверждения</option>
            <option value="solved" disabled={!matchingLevel.some(task => matchesStatus(task, 'solved'))}>Проверенные ответы</option>
            <option value="favorites" disabled={!matchingLevel.some(task => matchesStatus(task, 'favorites'))}>В избранном</option>
          </select>
        </div>
        {query && <div role="group" aria-label="Расширить поиск" className="flex flex-wrap gap-2">
          {([{ scope: 'topic', label: 'По всей теме' }, { scope: 'bank', label: 'По всему задачнику' }] as const).map(({ scope, label }) =>
            <button type="button" key={scope} aria-pressed={searchScope === scope}
              onClick={() => { setSearchScope(searchScope === scope ? 'set' : scope); setVisibleCount(20); }}
              className={'min-h-10 rounded-lg border px-3 text-sm font-medium hover:border-sky-400 ' +
                (searchScope === scope ? 'border-sky-400 text-sky-300' : 'border-slate-700 text-slate-300')}>
              {label}
            </button>
          )}
        </div>}
      </div>}

      {/* Task List / Cards */}
      <div className="space-y-4">
        {listStatus === 'ready' && !similar && (query || statusFilter !== 'all') && (
          <p role="status" className="text-xs text-slate-400 px-1">Найдено задач: {filteredTasks.length}</p>
        )}

         {listStatus === 'loading' || (globalSearch && allBankStatus === 'idle') ? (
          <p role="status">Загружаем задачи из сборников…</p>
        ) : listStatus === 'failed' ? (
          <div className="space-y-2">
            <p className="text-sm text-slate-400">Задачи этой темы пока недоступны. Для первой загрузки темы нужен интернет.</p>
            <button onClick={globalSearch ? loadAll : loadBank} className="text-sky-400">Повторить загрузку</button>
          </div>
        ) : visibleTasks.length === 0 ? (
          <div className="p-12 text-center bg-slate-900/60 border border-slate-800 rounded-2xl space-y-3">
            <Compass className="w-10 h-10 text-slate-600 mx-auto" />
            <h4 className="text-base font-bold text-white">Задачи не найдены</h4>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              {searchScope === 'bank' && !query ? 'Введите номер задания или текст.' : 'По выбранным фильтрам ничего не найдено.'}
            </p>
            <button
              onClick={() => {
                setSelectedDifficulty('all');
                setSearchQuery('');
                setSearchScope('set');
                setStatusFilter('all');
              }}
              className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold hover:bg-sky-500 transition-all"
            >
              Сбросить все фильтры
            </button>
          </div>
        ) : (
          visibleTasks.map(task => {

            const status = taskStatus[task.id];
            const isSolutionOpen = openSolutions[task.id];
            const isFav = isFavorite('tasks', task.id);
            const diffInfo = difficultyBadge(literatureLevel(task.difficulty));
            const fields = practiceAnswerFields(task);
            const alreadyVerified = verified.has(task.id);
            const answerState = status === 'wrong' ? 'wrong' : status === 'correct' || alreadyVerified ? 'correct' : undefined;
            const availableSimilar = findSimilarLiteratureTask(task, literaturePracticeTasks(task.topicId), similarTask?.seen ?? new Set());
            const kind = practiceTypeCorrections[task.id.split('-source-')[1]];
            const kindLabel = task.type === 'quantitative' ? 'Расчёт' : kind === 'comparison' ? 'Сравнение' : 'Объяснение';

            return (
              <div
                key={task.id}
                ref={revealTask}
                id={`task-card-${task.id}`}
                data-answer-state={answerState}
                className={`practice-task-card scroll-mt-24 rounded-2xl border p-4 sm:p-5 lg:scroll-mt-64 ${
                  answerState ? '' : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
                }`}
              >
                {/* Task Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {!task.indexInTopic && (
                      <span className="text-xs font-bold text-sky-400 px-2 py-0.5 rounded bg-sky-500/10 border border-sky-500/20">
                        Из другого набора
                      </span>
                    )}

                    <span className="text-xs text-slate-400 flex items-center gap-1.5">
                      <span className={`w-1.5 h-1.5 rounded-full ${diffInfo.dot}`} />
                      {diffInfo.label}
                    </span>

                    <span className="text-xs text-slate-400">{kindLabel}</span>
                    {searchScope === 'bank' && <span className="text-xs text-slate-400">{task.grade} класс · {task.topicTitle}</span>}
                    {alreadyVerified && (
                      <span className="text-xs text-emerald-400 flex items-center gap-1">
                        <Check className="w-3 h-3" /> Ответ подтверждён
                      </span>
                    )}
                  </div>

                  {/* Actions: Copy & Favorite */}
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleCopyTask(task)}
                      className="p-2 rounded-md text-slate-400 hover:bg-slate-800 hover:text-slate-200 text-xs flex items-center gap-1"
                      title="Копировать условие задачи"
                    >
                      {copiedTaskId === task.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-[10px] text-emerald-400">Скопировано</span>
                        </>
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <button
                      onClick={() => toggleFavorite('tasks', task.id)}
                      className={`p-1.5 rounded-lg transition-all ${
                        isFav
                          ? 'text-amber-400 fill-amber-400 bg-amber-400/10'
                          : 'text-slate-500 hover:text-amber-300 hover:bg-slate-800'
                      }`}
                      title={isFav ? 'Удалить из избранного' : 'Добавить задачу в избранное'}
                    >
                      <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-400' : ''}`} />
                    </button>
                  </div>
                </div>

                <div className="mb-4">
                  <p className="whitespace-pre-line text-sm leading-relaxed text-slate-200">
                    {task.condition}
                  </p>
                  {task.edition?.figures?.map(figure => (
                    <figure key={figure.src} className="mt-3">
                      <img src={figure.src} alt={figure.alt} loading="lazy" className="max-h-80 max-w-full rounded-lg bg-white object-contain" />
                      <figcaption className="mt-1 text-xs text-slate-400">{figure.alt}</figcaption>
                    </figure>
                  ))}
                </div>

                <form onSubmit={event => handleCheckAnswer(task, event)} className="mb-3 space-y-2">
                  {task.edition?.selfCheck && <p className="text-sm text-slate-400">{task.edition.selfCheck}</p>}
                  <div className={fields.length === 1 ? 'flex flex-col gap-2 sm:flex-row' : 'space-y-2'}>
                    <div className={fields.length === 1 ? 'min-w-0 flex-1' : 'grid gap-2 sm:grid-cols-2'}>
                      {fields.map((field, index) => {
                        const key = answerFieldKey(task, index);
                        const label = /^(выберите|укажите ответ$)/iu.test(field.label) ? 'Ответ' : field.label;
                        const savedAnswer = fields.length === 1 ? answers[task.id] : undefined;
                        const value = answers[key] || (alreadyVerified ? savedAnswer || field.answers[0] || '' : '');
                        const wrong = status === 'wrong' && !matchesWrittenAnswer(value, field);
                        const formula = isFormulaAnswer(field);
                        const updateAnswer = (input: string) => {
                          setAnswers(previous => ({ ...previous, [key]: input }));
                          setTaskStatus(previous => {
                            const next = { ...previous };
                            delete next[task.id];
                            return next;
                          });
                        };
                        return (
                          <label key={key} className="block min-w-0 text-xs text-slate-300">
                            <span className={fields.length === 1 && label === 'Ответ' ? 'sr-only' : 'mb-1 block'}>{label}</span>
                            <input type="text" value={value} aria-invalid={wrong || undefined} readOnly={alreadyVerified}
                              onChange={event => updateAnswer(event.target.value)}
                              placeholder={formula ? 'Введите формулу' : field.unit ? `Ответ (${field.unit})` : 'Введите ответ'}
                              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 aria-invalid:border-rose-500"
                            />
                            {formula && <span className="mt-1 block text-slate-400">Регистр букв важен. Для умножения можно использовать · или *.</span>}
                          </label>
                        );
                      })}
                    </div>
                    {!alreadyVerified && <button type="submit"
                      disabled={fields.some((_, index) => !answers[answerFieldKey(task, index)]?.trim())}
                      className="self-end rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
                      Ввести ответ
                    </button>}
                  </div>
                  {task.edition?.criteria?.length && fields.some(field => field.choices) && <label className="block text-xs text-slate-400">
                    Объяснение для себя (необязательно)
                    <textarea rows={2} value={answers[`${task.id}:explanation`] ?? ''} onChange={event => {
                      const explanation = event.target.value;
                      setAnswers(previous => ({ ...previous, [`${task.id}:explanation`]: explanation }));
                    }} className="mt-1 block w-full rounded-lg border border-slate-800 bg-slate-950 p-2 text-sm text-white" />
                  </label>}
                  {alreadyVerified && <p role="status" className="text-xs text-emerald-400">{status === 'correct' ? 'Верно.' : 'Сохранённый результат — верно.'}</p>}
                  <span className="sr-only" role="status">{status === 'wrong' ? 'Ответ не принят.' : ''}</span>
                </form>

                <div className="mb-3">
                  <ContextHelper options={practiceHelp(task, status === 'wrong', submittedHints[task.id])} title="Подсказки"
                    onOpenOption={() => markViewedSolution(task.id)} />
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                  <button type="button" aria-expanded={!!isSolutionOpen}
                    onClick={() => {
                      setOpenSolutions(previous => ({ ...previous, [task.id]: !isSolutionOpen }));
                    }}
                    className="font-semibold text-sky-300 hover:underline">
                    {isSolutionOpen ? 'Скрыть разбор' : 'Открыть разбор'}
                  </button>
                  <button type="button"
                    onClick={() => {
                      markViewedSolution(task.id);
                      onAskAI(`Разобрать задачу PHYZIX [${task.id}] (${task.grade} класс)`, submittedHints[task.id]);
                    }}
                    className="text-sky-300 hover:underline">
                    Разобрать в помощнике
                  </button>
                  {availableSimilar && <button id={`similar-from-${task.id}`} type="button" onClick={() => openSimilarTask(task, availableSimilar)}
                    className="font-medium text-sky-300 hover:underline">
                    Решить похожую задачу
                  </button>}
                </div>
                {isSolutionOpen && (
                  <div className="mt-3 space-y-2 border-t border-slate-800 pt-3 text-sm text-slate-200">
                    {(task.edition?.steps ?? [{ label: 'Полное решение', text: task.solution }]).map(({ label, text }, index) =>
                      <details key={label} onToggle={event => {
                        if (event.currentTarget.open) markViewedSolution(task.id);
                      }}>
                        <summary className="cursor-pointer text-sky-300">{(task.edition?.steps?.length ?? 0) > 1 ? `${index + 1}. ` : ''}{label}</summary>
                        <p className="mt-1 whitespace-pre-line leading-relaxed">{text}</p>
                      </details>)}
                    {!!task.edition?.criteria?.length && <details onToggle={event => {
                      if (event.currentTarget.open) markViewedSolution(task.id);
                    }}>
                      <summary className="cursor-pointer text-sky-300">Критерии самопроверки</summary>
                      <ul className="mt-1 list-disc pl-5">{task.edition.criteria.map(item => <li key={item}>{item}</li>)}</ul>
                    </details>}
                  </div>
                )}
              </div>
            );
          })
        )}
        {!similar && visibleTasks.length < filteredTasks.length && (
          <button onClick={() => setVisibleCount(visibleTasks.length + 20)} className="rounded-xl border border-slate-700 px-4 py-3 text-sm text-sky-300">
            Показать ещё задачи
          </button>
        )}
      </div>
    </div>
  );
};
