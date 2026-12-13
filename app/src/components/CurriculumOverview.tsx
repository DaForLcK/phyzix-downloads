import React from 'react';
import { GRADES_DATA } from '../data/curriculumData';
import { GraduationCap, Sparkles, BookOpen, ChevronRight, Atom } from 'lucide-react';

interface CurriculumOverviewProps {
  currentGrade: number;
  onSelectGrade: (grade: number) => void;
  onAskAI: (prompt: string) => void;
}

export const CurriculumOverview: React.FC<CurriculumOverviewProps> = ({
  currentGrade,
  onSelectGrade,
  onAskAI,
}) => {
  const currentGradeData = GRADES_DATA.find((g) => g.grade === currentGrade) || GRADES_DATA[0];

  const handleAskTopic = (topicTitle: string, grade: number) => {
    const prompt = `Объясни для ученика ${grade} класса тему школьной программы: "${topicTitle}".
Покажи, как эти законы работают в реальной жизни (спорт, современные технологии, транспорт или безопасность), выдели ключевые формулы жирным шрифтом и в конце обязательно приведи прикладной бытовой лайфхак!`;
    onAskAI(prompt);
  };

  return (
    <div className="space-y-6">
      {/* Grade Selector Tabs */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl backdrop-blur-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-indigo-400" />
              Школьная программа по физике (ФГОС РФ)
            </h2>
            <p className="text-xs text-slate-400">
              Тематическое планирование для 7, 8, 9, 10 и 11 классов с прикладными примерами
            </p>
          </div>
        </div>

        {/* Grade tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {GRADES_DATA.map((item) => {
            const isSelected = item.grade === currentGrade;
            return (
              <button
                key={item.grade}
                onClick={() => onSelectGrade(item.grade)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  isSelected
                    ? 'bg-sky-500/20 border-sky-400 text-sky-200 shadow-md ring-1 ring-sky-500'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                }`}
              >
                <div className="text-xs font-bold">{item.grade} класс</div>
                <div className="text-[10px] text-slate-500 truncate mt-0.5">
                  {item.grade === 7 && 'Механика & Давление'}
                  {item.grade === 8 && 'Тепло & Электричество'}
                  {item.grade === 9 && 'Ньютон & Колебания'}
                  {item.grade === 10 && 'МКТ & Термодинамика'}
                  {item.grade === 11 && 'Электромагнетизм'}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Grade Content */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-sm space-y-6">
        <div className="border-b border-slate-800 pb-4">
          <h3 className="text-base font-bold text-white mb-1">{currentGradeData.title}</h3>
          <p className="text-xs text-slate-300 leading-relaxed">{currentGradeData.description}</p>
        </div>

        {/* Topics List */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {currentGradeData.topics.map((topic, idx) => (
            <div
              key={idx}
              className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4.5 hover:border-slate-700 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h4 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-md bg-sky-500/10 border border-sky-500/30 text-sky-400 flex items-center justify-center text-[10px] font-mono">
                      {idx + 1}
                    </span>
                    {topic.title}
                  </h4>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed mb-3">
                  {topic.description}
                </p>

                {/* Key concepts tags */}
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {topic.keyConcepts.map((concept, cIdx) => (
                    <span
                      key={cIdx}
                      className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-sky-300"
                    >
                      {concept}
                    </span>
                  ))}
                </div>
              </div>

              <button
                onClick={() => handleAskTopic(topic.title, currentGrade)}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold bg-sky-600/20 hover:bg-sky-600 border border-sky-500/30 text-sky-200 hover:text-white transition-all shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Разобрать тему с помощником
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
