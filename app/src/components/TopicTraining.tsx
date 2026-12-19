import { matchesWrittenAnswer } from '../utils/answerMatcher';
import React, { useState, useEffect } from 'react';
import { TrainingTask } from '../data/theoryData';
import { getTrainingTasksForTopic, TrainingTaskItem } from '../data/trainingTaskBank';
import {
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  Trophy,
  HelpCircle,
  Sparkles,
  Award,
  Lightbulb,
} from 'lucide-react';

interface TopicTrainingProps {
  topicId: string;
  topicTitle: string;
  tasks?: TrainingTask[];
  onAskAI: (prompt: string) => void;
  onFinish?: () => void;
}

interface CurrentTaskItem {
  id: string;
  type: 'qualitative' | 'quantitative';
  title: string;
  question: string;
  acceptableAnswers: string[];
  unit?: string;
  stepByStepSolution: string;
  isReplacement?: boolean;
  originalReplacement?: any;
}

const loadTasksFromBank = (topicId: string, customTasks?: TrainingTask[]): CurrentTaskItem[] => {
  let prevTaskIds: string[] = [];
  try {
    const saved = localStorage.getItem(`physics_prev_tasks_${topicId}`);
    if (saved) {
      const parsed = JSON.parse(saved);
      prevTaskIds = Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
    }
  } catch (e) {
    console.warn('LocalStorage error:', e);
  }

  const bankTasks = getTrainingTasksForTopic(topicId, prevTaskIds, 5);
  if (bankTasks && bankTasks.length > 0) {
    return bankTasks.map((t) => ({
      id: t.id,
      type: t.type,
      title: t.title,
      question: t.question,
      acceptableAnswers: t.acceptableAnswers,
      unit: t.unit,
      stepByStepSolution: t.stepByStepSolution,
      originalReplacement: t.replacementTask,
    }));
  }

  if (customTasks && customTasks.length > 0) {
    return customTasks.map((t) => ({
      id: t.id,
      type: t.type,
      title: t.title,
      question: t.question,
      acceptableAnswers: t.acceptableAnswers,
      unit: t.unit,
      stepByStepSolution: t.stepByStepSolution,
      originalReplacement: t.replacementTask,
    }));
  }

  return [];
};

export const TopicTraining: React.FC<TopicTrainingProps> = ({
  topicId,
  topicTitle,
  tasks: initialTasks,
  onAskAI,
  onFinish,
}) => {
  const [activeTasks, setActiveTasks] = useState<CurrentTaskItem[]>(() =>
    loadTasksFromBank(topicId, initialTasks)
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [status, setStatus] = useState<'answering' | 'correct' | 'wrong' | 'completed'>('answering');
  const [firstAttemptCorrect, setFirstAttemptCorrect] = useState<boolean[]>(() =>
    new Array(activeTasks.length || 5).fill(true)
  );
  const [attemptsHistory, setAttemptsHistory] = useState<number[]>([]);
  const [finalScore, setFinalScore] = useState<number>(0);

  // Sync tasks when topicId changes
  useEffect(() => {
    const loaded = loadTasksFromBank(topicId, initialTasks);
    setActiveTasks(loaded);
    setCurrentIndex(0);
    setUserAnswer('');
    setStatus('answering');
    setFirstAttemptCorrect(new Array(loaded.length || 5).fill(true));

    // Save initial set to avoid immediate duplicates on next run
    try {
      localStorage.setItem(`physics_prev_tasks_${topicId}`, JSON.stringify(loaded.map((t) => t.id)));
    } catch (e) {
      console.warn(e);
    }
  }, [topicId]);

  // Load history from localStorage
  useEffect(() => {
    setAttemptsHistory([]);
    try {
      const saved = localStorage.getItem(`physics_train_hist_${topicId}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        setAttemptsHistory(Array.isArray(parsed) ? parsed.filter((n) => typeof n === "number") : []);
      }
    } catch (e) {
      console.warn('LocalStorage error:', e);
    }
  }, [topicId]);

  const currentTask = activeTasks[currentIndex];
  const hasReplacement = Boolean(currentTask?.originalReplacement && !currentTask.isReplacement);

  // Helper to normalize user string


  const checkAnswer = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!userAnswer.trim() || status !== 'answering' || !currentTask) return;

    const isMatch = matchesWrittenAnswer(userAnswer, { label: 'Ответ', answers: currentTask.acceptableAnswers, unit: currentTask.unit });

    if (isMatch) {
      setStatus('correct');

    } else {
      setStatus('wrong');
      // Mark as failed on first try for the score
      setFirstAttemptCorrect((prev) => {
        const next = [...prev];
        next[currentIndex] = false;
        return next;
      });
    }
  };

  const advanceNextTask = (wasCorrect: boolean) => {
    if (currentIndex + 1 < activeTasks.length) {
      setCurrentIndex((prev) => prev + 1);
      setUserAnswer('');
      setStatus('answering');
    } else {
      finishTraining();
    }
  };

  // Called when user clicks "Понял, решить похожую задачу"
  const handleContinueWithReplacement = () => {
    if (hasReplacement) {
      // Replace with similar task
      const replacement = currentTask.originalReplacement;
      setActiveTasks((prev) => {
        const updated = [...prev];
        updated[currentIndex] = {
          id: `${currentTask.id}-rep`,
          type: currentTask.type,
          title: `${currentTask.title} (похожая)`,
          question: replacement.question,
          acceptableAnswers: replacement.acceptableAnswers,
          unit: replacement.unit,
          stepByStepSolution: replacement.stepByStepSolution,
          isReplacement: true,
        };
        return updated;
      });
      setUserAnswer('');
      setStatus('answering');
    } else {
      // If already replacement or no variant, move forward
      advanceNextTask(false);
    }
  };

  const finishTraining = () => {
    // Calculate final score
    const correctCount = firstAttemptCorrect.filter(Boolean).length;
    const scorePct = activeTasks.length > 0 ? Math.round((correctCount / activeTasks.length) * 100) : 100;
    setFinalScore(scorePct);

    // Update attempts history (keep last 5)
    try {
      const prev = attemptsHistory;
      const updated = [...prev, scorePct].slice(-5);
      setAttemptsHistory(updated);
      localStorage.setItem(`physics_train_hist_${topicId}`, JSON.stringify(updated));
    } catch (e) {
      console.warn('LocalStorage error:', e);
    }

    setStatus('completed');
    onFinish?.();
  };

  const handleRestart = () => {
    // Re-initialize with completely fresh tasks from the bank excluding current active tasks
    const currentTaskIds = activeTasks.map((t) => t.id.replace('-rep', ''));
    try {
      localStorage.setItem(`physics_prev_tasks_${topicId}`, JSON.stringify(currentTaskIds));
    } catch (e) {
      console.warn(e);
    }

    const freshBankTasks = getTrainingTasksForTopic(topicId, currentTaskIds, 5);
    let newTasks: CurrentTaskItem[] = freshBankTasks.map((t) => ({
      id: t.id,
      type: t.type,
      title: t.title,
      question: t.question,
      acceptableAnswers: t.acceptableAnswers,
      unit: t.unit,
      stepByStepSolution: t.stepByStepSolution,
      originalReplacement: t.replacementTask,
    }));
    if (newTasks.length === 0) {
      // Fall back to any available tasks for the topic so a retry never leaves an empty training.
      newTasks = loadTasksFromBank(topicId, initialTasks);
    }

    setActiveTasks(newTasks);
    setCurrentIndex(0);
    setUserAnswer('');
    setStatus('answering');
    setFirstAttemptCorrect(new Array(newTasks.length).fill(true));
  };

  const averageScore =
    attemptsHistory.length > 0
      ? Math.round(attemptsHistory.reduce((a, b) => a + b, 0) / attemptsHistory.length)
      : finalScore;

  if (activeTasks.length === 0) {
    return (
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 md:p-8 text-center shadow-2xl backdrop-blur-md">
        <h3 className="text-lg font-bold text-white mb-2">Для этой темы пока нет заданий</h3>
        <p className="text-sm text-slate-400 mb-5">
          Не удалось подобрать задачи для тренировки «{topicTitle}». Попробуйте обновить набор или вернуться к теории.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={handleRestart}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs shadow-lg transition-all"
          >
            <RotateCcw className="w-4 h-4" />
            Попробовать снова
          </button>
          {onFinish && (
            <button
              onClick={onFinish}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-700 text-slate-200 font-semibold text-xs transition-all hover:border-sky-500"
            >
              Вернуться к теории
            </button>
          )}
        </div>
      </div>
    );
  }

  if (status === 'completed') {
    return (
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 md:p-8 text-center shadow-2xl backdrop-blur-md">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto mb-4">
          <Trophy className="w-8 h-8" />
        </div>

        <h3 className="text-xl font-bold text-white mb-1">Тренинг завершен!</h3>
        <p className="text-xs text-slate-400 mb-6">Тема: {topicTitle}</p>

        {/* Score cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-md mx-auto mb-6">
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800">
            <span className="text-[11px] text-slate-400 uppercase font-mono block">
              Текущий результат
            </span>
            <span className="text-3xl font-extrabold text-sky-400 font-mono">
              {finalScore}%
            </span>
            <span className="text-[10px] text-slate-500 block mt-1">
              Верно с 1-й попытки: {firstAttemptCorrect.filter(Boolean).length} из {activeTasks.length}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800">
            <span className="text-[11px] text-slate-400 uppercase font-mono block">
              Среднее за 5 попыток
            </span>
            <span className="text-3xl font-extrabold text-emerald-400 font-mono">
              {averageScore}%
            </span>
            <span className="text-[10px] text-slate-500 block mt-1">
              Всего сохранено попыток: {attemptsHistory.length}
            </span>
          </div>
        </div>

        {/* Attempts history progress bar */}
        {attemptsHistory.length > 1 && (
          <div className="max-w-md mx-auto mb-6 bg-slate-950/60 p-3 rounded-xl border border-slate-800 text-left">
            <span className="text-[11px] font-semibold text-slate-300 block mb-2">
              Динамика последних 5 попыток:
            </span>
            <div className="flex items-center gap-2">
              {attemptsHistory.map((score, i) => (
                <div key={i} className="flex-1 flex flex-col items-center">
                  <span className="text-[10px] font-mono text-slate-400">{score}%</span>
                  <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden mt-1">
                    <div
                      className={`h-full ${
                        score >= 80 ? 'bg-emerald-400' : score >= 50 ? 'bg-amber-400' : 'bg-rose-400'
                      }`}
                      style={{ width: `${score}%` }}
                    />
                  </div>
                  <span className="text-[9px] text-slate-500 mt-0.5">#{i + 1}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={handleRestart}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs shadow-lg transition-all"
          >
            <RotateCcw className="w-4 h-4" />
            Пройти тренировку ещё раз
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl backdrop-blur-sm">
      {/* Training Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-slate-800">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-sky-400 font-bold block">
            Интерактивный тренинг • {topicTitle}
          </span>
          <h3 className="text-sm font-bold text-white flex items-center gap-2 mt-0.5">
            Задача {currentIndex + 1} из {activeTasks.length}
            <span
              className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                currentTask.type === 'qualitative'
                  ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              }`}
            >
              {currentTask.type === 'qualitative' ? 'Качественная задача' : 'Расчетная задача'}
            </span>
            {currentTask.isReplacement && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-medium">
                Аналогичная задача
              </span>
            )}
          </h3>
        </div>

        {/* Step dots */}
        <div className="flex items-center gap-1">
          {activeTasks.map((_, i) => (
            <div
              key={i}
              className={`w-2.5 h-2.5 rounded-full transition-all ${
                i === currentIndex
                  ? 'bg-sky-400 ring-2 ring-sky-400/40 scale-125'
                  : i < currentIndex
                  ? firstAttemptCorrect[i]
                    ? 'bg-emerald-500'
                    : 'bg-amber-500'
                  : 'bg-slate-800'
              }`}
              title={`Задача ${i + 1}`}
            />
          ))}
        </div>
      </div>

      {/* Task question */}
      <div className="bg-slate-950/70 rounded-xl p-4 md:p-5 border border-slate-800 mb-5">
        <p className="text-sm md:text-base text-slate-100 font-medium leading-relaxed">
          {currentTask.question}
        </p>
      </div>

      {/* Answer input form */}
      {status !== 'wrong' ? (
        <form onSubmit={checkAnswer} className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <input
                type="text"
                value={userAnswer}
                onChange={(e) => setUserAnswer(e.target.value)}
                disabled={status === 'correct'}
                placeholder={
                  currentTask.type === 'qualitative'
                    ? 'Впишите ответ (например: увеличится, не изменится, вверх...)'
                    : `Введите числовое значение ${currentTask.unit ? `(${currentTask.unit})` : ''}...`
                }
                className={`w-full bg-slate-950 border rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none transition-all ${
                  status === 'correct'
                    ? 'border-emerald-500 bg-emerald-950/20 text-emerald-200'
                    : 'border-slate-700 focus:border-sky-500'
                }`}
                autoFocus
              />
              {currentTask.unit && (
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400 select-none">
                  {currentTask.unit}
                </span>
              )}
            </div>

            <button
              type="submit"
              disabled={!userAnswer.trim() || status === 'correct'}
              className="px-5 py-3 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white font-semibold text-xs shadow-md transition-all flex items-center gap-1.5"
            >
              {status === 'correct' ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-white" />
                  Верно!
                </>
              ) : (
                <>
                  Проверить
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>

          {status === 'correct' && (
            <div className="space-y-3">
              <p role="status" className="text-sm text-emerald-300 whitespace-pre-line">{currentTask.stepByStepSolution}</p>
              <button type="button" onClick={() => advanceNextTask(true)} className="rounded-xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white">
                {currentIndex + 1 < activeTasks.length ? 'Следующая задача' : 'Показать результат'}
              </button>
            </div>
          )}
          <div className="text-xs text-slate-400">
            Подсказка: ответ проверяется автоматически с учетом синонимов и единиц СИ
          </div>
        </form>
      ) : (
        /* Wrong Answer Modal / Block with step-by-step solution */
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="p-4 rounded-xl bg-rose-950/20 border border-rose-500/40 text-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-rose-400 flex items-center gap-1.5 text-sm">
                <XCircle className="w-4 h-4 text-rose-400" /> Ответ не совпал!
              </span>
              <span className="text-[11px] text-slate-400">
                Ваш ответ: <strong className="text-slate-200">{userAnswer}</strong>
              </span>
            </div>

            {/* Step by step solution */}
            <div className="bg-slate-950/80 p-3.5 rounded-lg border border-slate-800 text-xs leading-relaxed space-y-2">
              <span className="font-bold text-sky-300 block">
                📖 Пошаговое правильное решение:
              </span>
              <div className="whitespace-pre-line text-slate-300 font-mono text-[11px]">
                {currentTask.stepByStepSolution}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              {hasReplacement && <span className="text-[11px] text-amber-300">
                Следом будет задача на тот же приём решения.
              </span>}
              <button
                onClick={handleContinueWithReplacement}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs shadow-md transition-all"
              >
                {hasReplacement
                  ? 'Понял, решить похожую задачу' : currentIndex + 1 < activeTasks.length ? 'Перейти к следующей задаче' : 'Завершить тренировку'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
