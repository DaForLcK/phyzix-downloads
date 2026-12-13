import { useScrollReveal } from '../hooks/useScrollReveal';
import { literaturePracticeTasks, loadPracticeLiterature } from '../data/practiceSelections';
import { currentLiteratureSet, literaturePool, isGradableLiteratureTask, savedLiteratureSet } from '../data/literatureSets';
import { groupTaskIds, groupAttempts, practiceOutcome, practiceOutcomes, readVerifiedPracticeTasks } from '../utils/progress';
import React, { useState, useEffect } from 'react';
import {
  PRACTICE_TOPICS,
  PracticeTask,
  PracticeTopicMeta,
} from '../data/practiceTaskBank';
import {
  Trophy,
  Award,
  CheckCircle2,
  Clock,
  Flame,
  RotateCcw,
  Sparkles,
  BookOpen,
  ChevronRight,
  HelpCircle,
} from 'lucide-react';

interface OverallProgressSectionProps {
  onSelectTopic: (topicId: string, taskId?: string) => void;
  onAskAI: (prompt: string) => void;
}

export const OverallProgressSection: React.FC<OverallProgressSectionProps> = ({
  onSelectTopic,
  onAskAI,
}) => {
  const reveal = useScrollReveal();
  // Load saved state from localStorage
  const [viewedSolutionsMap, setViewedSolutionsMap] = useState<Record<string, string[]>>({});
  const [attemptsMap, setAttemptsMap] = useState<Record<string, Record<string, number>>>({});
  const [bankStatus, setBankStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  useEffect(() => { void loadPracticeLiterature().then(() => setBankStatus('ready'), () => setBankStatus('failed')); }, []);
  const [verifiedIds] = useState(() => new Set(readVerifiedPracticeTasks(localStorage)));

  useEffect(() => {
    try {
      const topicIds = PRACTICE_TOPICS.map(topic => topic.id);
      const read = (key: string): unknown => {
        try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
      };
      setViewedSolutionsMap(groupTaskIds(read('physics_practice_viewed_solutions'), topicIds));
      setAttemptsMap(groupAttempts(read('physics_practice_attempts'), topicIds));


    } catch (e) {
      console.warn(e);
    }
  }, []);

  if (bankStatus !== 'ready') return <p role="status">{bankStatus === 'loading' ? 'Загружаем сборники…' : 'Сборники недоступны. Откройте раздел ещё раз.'}</p>;

  const verifiedInBank = new Set<string>();
  const topicsWithStats = PRACTICE_TOPICS.map((topic) => {
    const bank = literaturePracticeTasks(topic.id).filter(isGradableLiteratureTask);
    const active = (['qualitative', 'quantitative'] as const).flatMap(type =>
      currentLiteratureSet(literaturePool(bank, type), savedLiteratureSet(localStorage, topic.id, type)));
    const viewedIds = viewedSolutionsMap[topic.id] || [];
    const topicAttempts = attemptsMap[topic.id] || {};
    const activeIds = new Set(active.map(task => task.id));
    const history = bank.filter(task => {
      if (verifiedIds.has(task.id)) verifiedInBank.add(task.id);
      return verifiedIds.has(task.id) || topicAttempts[task.id] > 0;
    });
    const topicTasks = [...active, ...history.filter(task => !activeIds.has(task.id))];

    const solvedCount = active.filter(task => verifiedIds.has(task.id)).length;
    const totalCount = active.length;
    const percentage = totalCount > 0 ? Math.round((solvedCount / totalCount) * 100) : 0;

    let status: 'completed' | 'in_progress' | 'not_started' = 'not_started';
    if (totalCount > 0 && solvedCount >= totalCount) {
      status = 'completed';
    } else if (history.length > 0) {
      status = 'in_progress';
    }

    return {
      topic,
      topicTasks,
      solvedCount,
      totalCount,
      percentage,
      status,
      viewedIds,
      topicAttempts,
    };
  });

  const completedTopics = topicsWithStats.filter((t) => t.status === 'completed');
  const inProgressTopics = topicsWithStats.filter((t) => t.status === 'in_progress');
  const notStartedTopics = topicsWithStats.filter((t) => t.status === 'not_started');

  const totalSolvedAll = topicsWithStats.reduce((acc, t) => acc + t.solvedCount, 0);
  const totalTasksAll = topicsWithStats.reduce((acc, t) => acc + t.totalCount, 0);
  const extraTasks = topicsWithStats.reduce((sum, { topic, totalCount }) =>
    sum + (topic.id.startsWith('literature-') ? totalCount : 0), 0);
  const globalPct = Math.round((totalSolvedAll / totalTasksAll) * 100) || 0;

  return (
    <div className="phyzix-panel-enter space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-mono text-sky-400 font-bold">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Общая статистика и расширенный прогресс</span>
            </div>
            <h2 className="text-xl md:text-2xl font-extrabold text-white">
              Ваш прогресс по курсу физики
            </h2>
            <p className="text-xs text-slate-400 max-w-xl">
              В прогресс входят подтверждённые ответы в текущих наборах. Квадраты показывают результат попыток и использование подсказок.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 min-w-[220px] text-center space-y-1 shadow-inner">
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider block">
              Проверено в текущих наборах
            </span>
            <div className="text-3xl font-extrabold text-emerald-400 font-mono">
              {totalSolvedAll} / {totalTasksAll}
            </div>
            <p className="text-xs text-slate-400">
              {totalTasksAll - extraTasks} в основных темах · {extraTasks} в «Дополнительно»
            </p>
            <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden mt-2">
              <div
                className="h-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all duration-500"
                style={{ width: `${globalPct}%` }}
              />
            </div>
            <span className="text-[10px] text-slate-500 font-mono">
              Выполнено {globalPct}% задач с проверкой
            </span>
            <p className="pt-2 text-sm text-slate-300">Подтверждено за всё время <strong>{verifiedInBank.size}</strong></p>
          </div>
        </div>

        {/* Legend for Cube Statuses */}
        <div className="flex flex-wrap gap-3 mt-6 pt-4 border-t border-slate-800/80 text-xs">
          {Object.values(practiceOutcomes).map(outcome => (
            <div key={outcome.label} className="flex items-center gap-2">
              <span className={`h-3.5 w-3.5 shrink-0 rounded border ${outcome.color}`} aria-hidden="true" />
              <span className="text-slate-300">{outcome.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Section: Topics In Progress ("В процессе выполнения") */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
          <h3 className="text-base font-bold text-white">
            В процессе выполнения ({inProgressTopics.length})
          </h3>
        </div>

        {inProgressTopics.length === 0 ? (
          <div className="p-6 rounded-xl bg-slate-900/40 border border-slate-800/80 text-center text-xs text-slate-400">
            Нет тем в процессе выполнения. Выберите тему в задачнике, чтобы начать решать!
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {inProgressTopics.map(({ topic, topicTasks, solvedCount, totalCount, percentage, viewedIds, topicAttempts }) => (
              <TopicStatCard
                key={topic.id}
                topic={topic}
                topicTasks={topicTasks}
                solvedCount={solvedCount}
                totalCount={totalCount}
                percentage={percentage}
                status="in_progress"
                verifiedIds={verifiedIds}
                viewedIds={viewedIds}
                topicAttempts={topicAttempts}
                onSelectTopic={onSelectTopic}
              />
            ))}
          </div>
        )}
      </div>

      {/* Section: Completed Topics ("Завершенные темы") */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          <h3 className="text-base font-bold text-white">
            Освоенные наборы ({completedTopics.length})
          </h3>
        </div>

        {completedTopics.length === 0 ? (
          <div className="p-6 rounded-xl bg-slate-900/40 border border-slate-800/80 text-center text-xs text-slate-400">
            Пока нет наборов, в которых подтверждены все доступные для проверки ответы.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {completedTopics.map(({ topic, topicTasks, solvedCount, totalCount, percentage, viewedIds, topicAttempts }) => (
              <TopicStatCard
                key={topic.id}
                topic={topic}
                topicTasks={topicTasks}
                solvedCount={solvedCount}
                totalCount={totalCount}
                percentage={percentage}
                status="completed"
                verifiedIds={verifiedIds}
                viewedIds={viewedIds}
                topicAttempts={topicAttempts}
                onSelectTopic={onSelectTopic}
              />
            ))}
          </div>
        )}
      </div>

      {/* Section: Not Started Topics */}
      {notStartedTopics.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-slate-600" />
            <h3 className="text-base font-bold text-slate-400">
              Еще не начатые темы ({notStartedTopics.length})
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {notStartedTopics.map(({ topic }) => (
              <div
                key={topic.id} ref={reveal}
                onClick={() => onSelectTopic(topic.id)}
                className="bg-slate-900/60 border border-slate-800/80 hover:border-sky-500/40 p-4 rounded-xl cursor-pointer transition-all flex items-center justify-between group"
              >
                <div>
                  <span className="text-[10px] font-mono text-sky-400">{topic.grade} класс</span>
                  <h4 className="text-xs font-bold text-white group-hover:text-sky-300 transition-colors mt-0.5">
                    {topic.title}
                  </h4>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-sky-400 transition-colors" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

interface TopicStatCardProps {
  topic: PracticeTopicMeta;
  topicTasks: PracticeTask[];
  solvedCount: number;
  totalCount: number;
  percentage: number;
  status: 'completed' | 'in_progress';
  verifiedIds: ReadonlySet<string>;
  viewedIds: string[];
  topicAttempts: Record<string, number>;
  onSelectTopic: (topicId: string, taskId?: string) => void;
}

const TopicStatCard: React.FC<TopicStatCardProps> = ({
  topic,
  topicTasks,
  solvedCount,
  totalCount,
  percentage,
  status,
  verifiedIds,
  viewedIds,
  topicAttempts,
  onSelectTopic,
}) => {
  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-lg backdrop-blur-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-sky-400 font-bold mb-0.5">
            <span>{topic.grade} класс</span>
            <span>•</span>
            <span>{topic.shortName}</span>
          </div>
          <h4 className="text-base font-extrabold text-white flex items-center gap-2">
            {topic.title}
            {status === 'completed' && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1 font-semibold">
                <CheckCircle2 className="w-3 h-3" /> Завершено
              </span>
            )}
            {status === 'in_progress' && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1 font-semibold">
                <Clock className="w-3 h-3" /> В процессе ({solvedCount}/{totalCount})
              </span>
            )}
          </h4>
        </div>

        <button
          onClick={() => onSelectTopic(topic.id)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs transition-all shadow-md self-start sm:self-center"
        >
          <span>Перейти к теме</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Progress bar */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs font-mono">
          <span className="text-slate-400">Проверено в наборе</span>
          <span className={status === 'completed' ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
            {solvedCount} из {totalCount} ({percentage}%)
          </span>
        </div>
        <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              status === 'completed' ? 'bg-emerald-400' : 'bg-amber-400'
            }`}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>

      {/* Extended Statistics Line of Mini-Cubes */}
      <div className="space-y-2 pt-2 border-t border-slate-800/80">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-slate-300">
            Текущие задачи и история
          </span>
          <span className="text-[10px] text-sky-400 font-medium">
            Нажмите на кубик для перехода к задаче ↗
          </span>
        </div>
        <div className="flex flex-wrap gap-1 p-2.5 rounded-xl bg-slate-950/80 border border-slate-800">
          {topicTasks.map((task) => {
            const status = practiceOutcome(
              verifiedIds.has(task.id),
              topicAttempts[task.id] ?? 0,
              viewedIds.includes(task.id),
            );
            const { color, label } = practiceOutcomes[status];
            return (
              <button
                key={task.id}
                type="button"
                onClick={() => onSelectTopic(topic.id, task.id)}
                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-[4px] border ${color} transition-all hover:scale-135 cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-400`}
                title={label}
                aria-label={label}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};
