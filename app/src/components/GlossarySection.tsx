import { useScrollReveal } from '../hooks/useScrollReveal';
import React, { useState } from 'react';
import { GLOSSARY_TERMS, GlossaryTerm } from '../data/glossaryData';
import { useFavorites } from '../context/FavoritesContext';
import { FormulaBlock } from './FormulaBlock';
import {
  Search,
  BookA,
  Sparkles,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  GraduationCap,
  Lightbulb,
  ExternalLink,
  RotateCcw,
  Star,
} from 'lucide-react';

interface GlossarySectionProps {
  onAskAI: (prompt: string) => void;
  onSelectInteractiveTopic?: (topicId: string) => void;
  initialGrade?: number;
}

const CATEGORIES = [
  'Все разделы',
  'Механика',
  'Теплота и МКТ',
  'Электричество и магнетизм',
  'Оптика',
  'Квантовая и ядерная физика',
  'Астрофизика',
] as const;

const QUICK_TAGS = [
  'Сила Архимеда',
  'Диффузия',
  'Инерция',
  'Закон Паскаля',
  'Закон Ома',
  'Закон Джоуля-Ленца',
  'Ускорение',
  'Импульс',
  'Баллистическая траектория',
  'Уравнение Менделеева-Клапейрона',
  'Закон Кулона',
  'ЭДС',
  'Сила Лоренца',
  'Интерференция',
  'Фотоэффект',
];

export const GlossarySection: React.FC<GlossarySectionProps> = ({
  onAskAI,
  onSelectInteractiveTopic,
  initialGrade,
}) => {
  const reveal = useScrollReveal();
  const { isFavorite, toggleFavorite } = useFavorites();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGrade, setSelectedGrade] = useState<number | 'all'>(initialGrade || 'all');
  const [selectedCategory, setSelectedCategory] = useState<string>('Все разделы');
  const [selectedLetter, setSelectedLetter] = useState<string | null>(null);
  const [expandedTermIds, setExpandedTermIds] = useState<Record<string, boolean>>({});

  React.useEffect(() => {
    if (initialGrade) {
      setSelectedGrade(initialGrade);
      setSelectedCategory('Все разделы');
      setSelectedLetter(null);
    }
  }, [initialGrade]);

  const normalize = (value: string) => value.trim().toLocaleLowerCase('ru').replaceAll('ё', 'е');
  const query = normalize(searchQuery);
  const gradeTerms = GLOSSARY_TERMS.filter(term => selectedGrade === 'all' || term.grade === selectedGrade);
  const availableCategories = CATEGORIES.filter(category =>
    category === 'Все разделы' || gradeTerms.some(term => term.category === category));
  const category = availableCategories.some(item => item === selectedCategory) ? selectedCategory : 'Все разделы';
  const categoryTerms = gradeTerms.filter(term => category === 'Все разделы' || term.category === category);
  const availableLetters = [...new Set(categoryTerms.map(term => term.term[0].toLocaleUpperCase('ru')))]
    .filter(letter => /^[А-ЯЁ]$/.test(letter)).sort((a, b) => a.localeCompare(b, 'ru'));
  const filteredTerms = categoryTerms.filter(term => (!selectedLetter || term.term[0].toLocaleUpperCase('ru') === selectedLetter) &&
    (!query || [term.term, term.shortDefinition, term.fullExplanation, term.realWorldExample, term.formula ?? '', term.unit ?? '']
      .some(value => normalize(value).includes(query))));

  const selectGrade = (grade: number | 'all') => {
    setSelectedGrade(grade);
    setSelectedCategory('Все разделы');
    setSelectedLetter(null);
  };

  const toggleExpand = (id: string) => {
    setExpandedTermIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedGrade('all');
    setSelectedCategory('Все разделы');
    setSelectedLetter(null);
  };

  const handleAskAITerm = (term: GlossaryTerm) => {
    const prompt = `Объясни физический термин "${term.term}" для ученика ${term.grade} класса.
Краткое определение: ${term.shortDefinition}
${term.formula ? `Формула: ${term.formula}` : ''}
Разбери этот термин на понятных примерах из современной техники, спорта или повседневной жизни, обязательно выдели ключевые формулы жирным шрифтом и в конце приведи один полезный бытовой лайфхак!`;
    onAskAI(prompt);
  };

  return (
    <div className="space-y-4">
      {/* Search & Filter Bar */}
      <div className="bg-slate-900/80 border border-slate-800/80 rounded-2xl p-4 shadow-lg backdrop-blur-sm space-y-3.5">
        <div className="flex items-center justify-between gap-3 border-b border-slate-800/60 pb-3">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <BookA className="w-4 h-4 text-amber-400" />
            Глоссарий терминов
          </h2>
        </div>

        {/* Search Input Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Поиск термина, формулы или определения..."
            className="w-full pl-10 pr-10 py-2 bg-slate-950/90 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500/80 transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-white"
            >
              Очистить
            </button>
          )}
        </div>

        {/* Grade Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            onClick={() => selectGrade('all')}
            className={`py-1 px-2.5 rounded-lg border text-xs font-medium transition-all whitespace-nowrap ${
              selectedGrade === 'all'
                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            Все классы
          </button>
          {[7, 8, 9, 10, 11].map((g) => (
            <button
              key={g}
              onClick={() => selectGrade(g)}
              className={`py-1 px-2.5 rounded-lg border text-xs font-medium transition-all whitespace-nowrap ${
                selectedGrade === g
                  ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                  : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {g} класс
            </button>
          ))}
        </div>

        <details className="rounded-xl border border-slate-700 p-3">
          <summary className="cursor-pointer font-semibold text-sky-300">Раздел и буква</summary>
          {/* Category Chips */}
        <div className="flex flex-wrap gap-1 pt-1">
          {availableCategories.map((cat) => {
            const isSelected = category === cat;
            return (
              <button
                key={cat}
                onClick={() => { setSelectedCategory(cat); setSelectedLetter(null); }}
                className={`text-[11px] px-2.5 py-1 rounded-md border transition-all ${
                  isSelected
                    ? 'bg-indigo-600/30 border-indigo-500 text-indigo-200 font-medium'
                    : 'bg-slate-950/40 border-slate-800/80 text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Alphabet Jump Bar */}
        <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-slate-800/60">
          <button
            onClick={() => setSelectedLetter(null)}
            className={`w-6 h-6 rounded text-[11px] font-medium border transition-all ${
              selectedLetter === null
                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            Все
          </button>
          {availableLetters.map((letter) => {
            const isLetterSelected = selectedLetter === letter;
            return (
              <button
                key={letter}
                onClick={() => setSelectedLetter(isLetterSelected ? null : letter)}
                className={`w-6 h-6 rounded text-[11px] font-medium border transition-all ${
                  isLetterSelected
                    ? 'bg-sky-500/30 border-sky-400 text-sky-200'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {letter}
              </button>
            );
          })}
        </div>
        </details>
      </div>

      {/* Terms Grid */}
      <div className="space-y-3">
        {filteredTerms.length === 0 ? (
          <div className="p-8 text-center rounded-xl bg-slate-900/40 border border-slate-800 space-y-2">
            <p className="text-xs text-slate-400">
              Ничего не найдено.
            </p>
            <button
              onClick={handleResetFilters}
              className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-medium text-white transition-all"
            >
              Сбросить фильтры
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredTerms.map((term) => {
              const isExpanded = Boolean(expandedTermIds[term.id]);

              return (
                <div
                  key={term.id} ref={reveal}
                  className={`rounded-xl border transition-all flex flex-col justify-between overflow-hidden ${
                    isExpanded
                      ? 'bg-slate-900/90 border-sky-500/30'
                      : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <div className="p-3.5 space-y-2.5">
                    {/* Header tags */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-sky-500/10 text-sky-300 border border-sky-500/20">
                          {term.grade} класс
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {term.category}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => toggleFavorite('terms', term.id)}
                          className={`p-1 rounded-md transition-all ${
                            isFavorite('terms', term.id)
                              ? 'text-amber-400 fill-amber-400 bg-amber-400/10'
                              : 'text-slate-500 hover:text-amber-300 hover:bg-slate-800'
                          }`}
                          title={isFavorite('terms', term.id) ? 'Удалить из избранного' : 'Добавить в избранное'}
                        >
                          <Star className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleAskAITerm(term)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-400 hover:text-sky-300 transition-colors"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>Разбор с помощником</span>
                        </button>
                      </div>
                    </div>

                    {/* Term title & formula */}
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-lg font-bold text-white">
                        {term.term}
                      </h3>
                    </div>
                    {term.formula && <FormulaBlock formula={term.formula} />}

                    {/* Short definition */}
                    <p className="text-base text-slate-300 leading-relaxed">
                      {term.shortDefinition}
                    </p>

                    {/* SI Unit if present */}
                    {term.unit && (
                      <div className="text-[11px] font-mono text-slate-400">
                        Единица в СИ: <span className="text-slate-200 font-bold">{term.unit}</span>
                      </div>
                    )}

                    {/* Deep explanation when expanded */}
                    {isExpanded && (
                      <div className="space-y-3 pt-3 border-t border-slate-800/80 text-base">
                        <div className="text-slate-300 leading-relaxed">
                          <span className="text-slate-400 font-medium block mb-0.5">
                            Подробное объяснение:
                          </span>
                          {term.fullExplanation}
                        </div>

                        <div className="p-2.5 rounded bg-slate-950/40 border border-slate-800/60 text-slate-300">
                          <span className="font-medium text-emerald-300 block mb-0.5">
                            Пример:
                          </span>
                          <p className="text-base text-slate-300 leading-relaxed">
                            {term.realWorldExample}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Card Footer Actions */}
                  <div className="px-3.5 py-2 bg-slate-950/40 border-t border-slate-800/60 flex items-center justify-between gap-2 text-xs">
                    <button
                      aria-expanded={isExpanded}
                      onClick={() => toggleExpand(term.id)}
                      className="text-slate-400 hover:text-slate-200 inline-flex items-center gap-1 transition-colors"
                    >
                      <span>{isExpanded ? 'Свернуть' : 'Подробнее'}</span>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>

                    {term.relatedInteractiveId && onSelectInteractiveTopic && (
                      <button
                        onClick={() => onSelectInteractiveTopic(term.relatedInteractiveId!)}
                        className="text-[11px] px-2 py-0.5 rounded bg-sky-600/20 hover:bg-sky-600 border border-sky-500/30 text-sky-200 hover:text-white transition-all inline-flex items-center gap-1 font-medium"
                      >
                        <FlaskConical className="w-3 h-3" />
                        <span>Лаборатория</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

