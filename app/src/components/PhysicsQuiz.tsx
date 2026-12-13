import React, { useState } from 'react';
import { PHYSICS_QUIZ_QUESTIONS, QuizQuestion } from '../data/curriculumData';
import { HelpCircle, CheckCircle2, XCircle, Sparkles, Lightbulb, RotateCcw, Trophy } from 'lucide-react';

interface PhysicsQuizProps {
  currentGrade: number;
  onAskAI: (prompt: string) => void;
}

export const PhysicsQuiz: React.FC<PhysicsQuizProps> = ({ currentGrade, onAskAI }) => {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [showResults, setShowResults] = useState<Record<string, boolean>>({});

  const handleSelectOption = (questionId: string, optionIdx: number) => {
    if (showResults[questionId]) return; // locked after checking
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
    setShowResults((prev) => ({ ...prev, [questionId]: true }));
  };

  const handleReset = () => {
    setSelectedAnswers({});
    setShowResults({});
  };

  const totalAnswered = Object.keys(showResults).length;
  const correctCount = Object.entries(showResults).filter(([qId, checked]) => {
    if (!checked) return false;
    const q = PHYSICS_QUIZ_QUESTIONS.find((item) => item.id === qId);
    return q && selectedAnswers[qId] === q.correctIndex;
  }).length;

  const handleAskAIAboutQuestion = (q: QuizQuestion) => {
    const prompt = `Объясни подробнее физическую загадку: "${q.title}".
Вопрос: ${q.question}
Правильный ответ: "${q.options[q.correctIndex]}".
Разбери физический закон и формулу ${q.formulaHint}, объясни на примерах из спорта или техники и приведи бытовой лайфхак.`;
    onAskAI(prompt);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner with score */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl backdrop-blur-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            Физика вокруг нас: практические загадки и тесты
          </h2>
          <p className="text-xs text-slate-400">
            Реальные жизненные ситуации, спорт, безопасность и быт через законы физики
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3.5 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300">
            Результат: <strong className="text-emerald-400 font-mono text-sm">{correctCount}</strong> / {PHYSICS_QUIZ_QUESTIONS.length}
          </div>
          {totalAnswered > 0 && (
            <button
              onClick={handleReset}
              className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-all text-xs flex items-center gap-1"
              title="Начать сначала"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Сбросить</span>
            </button>
          )}
        </div>
      </div>

      {/* Quiz questions list */}
      <div className="space-y-4">
        {PHYSICS_QUIZ_QUESTIONS.map((q, idx) => {
          const isAnswered = !!showResults[q.id];
          const selectedIdx = selectedAnswers[q.id];
          const isCorrect = selectedIdx === q.correctIndex;

          return (
            <div
              key={q.id}
              className={`bg-slate-900/80 border rounded-2xl p-5 transition-all shadow-lg ${
                isAnswered
                  ? isCorrect
                    ? 'border-emerald-500/40 bg-emerald-950/10'
                    : 'border-rose-500/40 bg-rose-950/10'
                  : 'border-slate-800'
              }`}
            >
              {/* Question Header */}
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                  Загадка #{idx + 1} • {q.grade} класс • {q.category}
                </span>

                {isAnswered && (
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-bold ${
                      isCorrect ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" /> Верно!
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" /> Ошибка
                      </>
                    )}
                  </span>
                )}
              </div>

              <h3 className="text-base font-bold text-white mb-2">{q.title}</h3>
              <p className="text-xs md:text-sm text-slate-300 leading-relaxed mb-4">
                {q.question}
              </p>

              {/* Options */}
              <div className="space-y-2 mb-4">
                {q.options.map((opt, optIdx) => {
                  let btnStyle = 'bg-slate-950/60 border-slate-800 text-slate-300 hover:bg-slate-850 hover:border-slate-700';

                  if (isAnswered) {
                    if (optIdx === q.correctIndex) {
                      btnStyle = 'bg-emerald-500/20 border-emerald-500 text-emerald-200 font-semibold';
                    } else if (optIdx === selectedIdx) {
                      btnStyle = 'bg-rose-500/20 border-rose-500 text-rose-300 line-through';
                    } else {
                      btnStyle = 'bg-slate-950/40 border-slate-850 text-slate-500 opacity-60';
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      onClick={() => handleSelectOption(q.id, optIdx)}
                      disabled={isAnswered}
                      className={`w-full text-left p-3 rounded-xl border text-xs md:text-sm transition-all flex items-start gap-2.5 ${btnStyle}`}
                    >
                      <span className="w-5 h-5 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-[10px] font-mono flex-shrink-0 mt-0.5">
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      <span className="leading-snug">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {/* Revealed Explanation & Lifehack */}
              {isAnswered && (
                <div className="mt-4 pt-4 border-t border-slate-800 space-y-3">
                  <div className="text-xs text-slate-300 leading-relaxed">
                    <strong className="text-sky-400 block mb-1">💡 Физическое объяснение:</strong>
                    {q.explanation}
                  </div>

                  {/* Lifehack Callout */}
                  <div data-tone="example" className="theory-callout space-y-1 rounded-xl border p-3.5 text-xs">
                    <span className="font-bold flex items-center gap-1.5 text-amber-300">
                      <Lightbulb className="w-3.5 h-3.5" /> Пример из жизни
                    </span>
                    <p className="leading-relaxed">
                      {q.lifehack}
                    </p>
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      onClick={() => handleAskAIAboutQuestion(q)}
                      className="inline-flex items-center gap-1.5 text-xs text-sky-400 hover:text-sky-300 font-medium"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Разобрать эту тему подробнее с помощником
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
