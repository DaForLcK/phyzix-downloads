import { useScrollReveal } from '../hooks/useScrollReveal';
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { CORE_FORMULAS, FormulaItem } from '../data/curriculumData';
import { FORMULA_DERIVATIONS } from '../data/formulaDerivations';
import { useFavorites } from '../context/FavoritesContext';
import { Search, Sparkles, BookOpen, Lightbulb, ChevronRight, Star } from 'lucide-react';
import { FormulaBlock } from './FormulaBlock';
import { BackButton } from './SectionMenu';
import { studyAddress, writePageAddress } from '../utils/pageAddress';

interface FormulaHandbookProps {
  currentGrade: number;
  onAskAI: (prompt: string) => void;
  onBack: () => void;
}

const CATEGORIES = [
  { id: 'all', label: 'Все разделы' },
  { id: 'mechanics', label: 'Механика' },
  { id: 'thermo', label: 'Теплота и МКТ' },
  { id: 'electro', label: 'Электродинамика' },
  { id: 'optics', label: 'Оптика' },
  { id: 'modern', label: 'Современная физика' },
];

const normalizeFormulaSearch = (value: string) => value.trim().toLocaleLowerCase('ru').replaceAll('ё', 'е').replace(/[‐‑–—−]/g, '-');
const categoriesForGrade = (grade: number | 'all') => CATEGORIES.filter(category =>
  category.id === 'all' || CORE_FORMULAS.some(item =>
    item.category === category.id && (grade === 'all' || item.grade === grade)));

export const FormulaHandbook: React.FC<FormulaHandbookProps> = ({ currentGrade, onAskAI, onBack }) => {
  const reveal = useScrollReveal();
  const { isFavorite, toggleFavorite } = useFavorites();
  const [address] = useState(() => new URLSearchParams(location.search));
  const [searchQuery, setSearchQuery] = useState(() => address.get('q') ?? '');
  const [selectedGrade, setSelectedGrade] = useState<number | 'all'>(() => address.get('grade') === 'all' ? 'all' : currentGrade);
  const [selectedCategory, setSelectedCategory] = useState(() => categoriesForGrade(selectedGrade).find(category => category.id === address.get('category'))?.id ?? 'all');
  const [formulaId, setFormulaId] = useState(() => address.get('formula'));
  const openedFromList = useRef(false);
  const derivationHeading = useRef<HTMLHeadingElement>(null);
  const [expandedFormulaIds, setExpandedFormulaIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    derivationHeading.current?.focus();
  }, [formulaId]);

  const filteredFormulas = useMemo(() => {
    const query = normalizeFormulaSearch(searchQuery);
    return CORE_FORMULAS.filter((item) => {
      // Grade filter
      if (selectedGrade !== 'all' && item.grade !== selectedGrade) {
        return false;
      }
      // Category filter
      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }
      // Search query
      return !query || [item.name, item.formula, item.topic, item.realWorldAngle]
        .some(value => normalizeFormulaSearch(value).includes(query));
    });
  }, [selectedGrade, selectedCategory, searchQuery]);

  const toggleExpandFormula = (id: string) => {
    setExpandedFormulaIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const selectGrade = (grade: number | 'all') => {
    setSelectedGrade(grade);
    if (!categoriesForGrade(grade).some(category => category.id === selectedCategory)) setSelectedCategory('all');
  };

  const handleAskAboutFormula = (f: FormulaItem) => {
    const prompt = `Объясни закон "${f.name}" (${f.formula}) для ${f.grade} класса.
Покажи, как этот закон работает в технике, спорте или повседневной жизни, выдели формулы жирным и добавь полезный бытовой лайфхак!`;
    onAskAI(prompt);
  };

  const listAddress = studyAddress('theory', { grade: typeof selectedGrade === 'number' ? selectedGrade : undefined, tab: 'formulas' });
  const listQuery = new URLSearchParams(listAddress.split('?')[1]);
  if (selectedGrade === 'all') listQuery.set('grade', 'all');
  if (selectedCategory !== 'all') listQuery.set('category', selectedCategory);
  if (searchQuery.trim()) listQuery.set('q', searchQuery);
  const formulaListHref = '/?' + listQuery.toString();
  const openFormulaHref = (id: string) => formulaListHref + '&formula=' + encodeURIComponent(id);

  const activeFormula = CORE_FORMULAS.find(formula => formula.id === formulaId);
  const activeDerivation = activeFormula && FORMULA_DERIVATIONS[activeFormula.id];

  if (formulaId) return (
    <div className="space-y-4">
      <BackButton onClick={() => {
        if (openedFromList.current) {
          history.back();
          return;
        }
        writePageAddress(formulaListHref, true);
        setFormulaId(null);
      }}>Вернуться к формулам</BackButton>
      <section className="phyzix-panel-enter mx-auto max-w-4xl space-y-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-6">
        <h1 ref={derivationHeading} tabIndex={-1} className="text-xl font-bold text-white focus:outline-none">
          {activeDerivation ? 'Вывод формулы' : 'Вывод не найден'}
        </h1>
        {activeFormula && activeDerivation && <>
          <h2 className="text-lg font-semibold text-slate-200">{activeFormula.name}</h2>
          <FormulaBlock formula={activeFormula.formula} />
          <ol className="list-decimal space-y-4 pl-5 text-base leading-relaxed text-slate-300">
            {activeDerivation.map(([explanation, stepFormula]) => <li key={explanation} className="space-y-2 pl-1">
              <p>{explanation}</p>
              {stepFormula && <FormulaBlock formula={stepFormula} />}
            </li>)}
          </ol>
        </>}
      </section>
    </div>
  );

  return (
    <div className="space-y-6">
      <BackButton onClick={onBack}>Вернуться к разделам теории</BackButton>
      {/* Header with Search and Filters */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl backdrop-blur-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-sky-400" />
              Формулы
            </h2>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {/* Search bar */}
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск по формуле..."
                className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-9 pr-3.5 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>
        </div>

        {/* Filter buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
          {/* Grade filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="text-[11px] text-slate-500 uppercase font-mono mr-1">Класс:</span>
            <button
              onClick={() => selectGrade('all')}
              aria-pressed={selectedGrade === 'all'}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                selectedGrade === 'all'
                  ? 'bg-sky-600 text-white shadow'
                  : 'bg-slate-950/60 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              Все
            </button>
            {[7, 8, 9, 10, 11].map((g) => (
              <button
                key={g}
                onClick={() => selectGrade(g)}
                aria-pressed={selectedGrade === g}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                  selectedGrade === g
                    ? 'bg-sky-600 text-white shadow'
                    : 'bg-slate-950/60 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                {g} класс
              </button>
            ))}
          </div>

          {/* Category filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {categoriesForGrade(selectedGrade).map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                aria-pressed={selectedCategory === cat.id}
                className={`formula-category px-2.5 py-1 rounded-lg text-xs transition-all border ${
                  selectedCategory === cat.id
                    ? 'bg-indigo-600/30 border-indigo-400 text-indigo-200 font-semibold'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Formulas Grid */}
      <div className="grid grid-cols-1 gap-4">
        {filteredFormulas.map((formula) => {
          const isExpanded = Boolean(expandedFormulaIds[formula.id]);
          const derivation = FORMULA_DERIVATIONS[formula.id];

          return (
            <article key={formula.id} ref={reveal} aria-labelledby={formula.id + '-title'} className="min-w-0">
              <div className="min-w-0 space-y-3 rounded-2xl border border-slate-800/90 bg-slate-900/80 p-4 sm:p-5">
                <div>
                  {/* Header tags */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                      {formula.grade} класс • {formula.topic}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleFavorite('formulas', formula.id)}
                        className={`p-1 rounded-md transition-all ${
                          isFavorite('formulas', formula.id)
                            ? 'text-amber-400 fill-amber-400 bg-amber-400/10'
                            : 'text-slate-500 hover:text-amber-300 hover:bg-slate-800'
                        }`}
                        title={isFavorite('formulas', formula.id) ? 'Удалить из избранного' : 'Добавить в избранное'}
                      >
                        <Star className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => handleAskAboutFormula(formula)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-400 hover:text-sky-300 transition-colors"
                      >
                        <Sparkles className="w-3 h-3" />
                        Разобрать с помощником
                      </button>
                    </div>
                  </div>

                  {/* Formula title & highlighted math representation */}
                  <h3 id={formula.id + "-title"} className="text-lg font-bold text-white mb-2">{formula.name}</h3>
                  <div className="flex flex-wrap items-start gap-2">
                    <div className="min-w-0 grow basis-60"><FormulaBlock formula={formula.formula} /></div>
                    {derivation && <a href={openFormulaHref(formula.id)} onClick={event => {
                      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                      event.preventDefault();
                      history.replaceState(null, '', formulaListHref);
                      writePageAddress(openFormulaHref(formula.id));
                      openedFromList.current = true;
                      setFormulaId(formula.id);
                      window.scrollTo({ top: 0 });
                    }} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 text-sm font-semibold text-sky-300 hover:bg-sky-500/20 focus-visible:outline-sky-400">
                      Вывод формулы <ChevronRight className="size-4" aria-hidden="true" />
                    </a>}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800/80">
                  <button
                    aria-expanded={isExpanded}
                    onClick={() => toggleExpandFormula(formula.id)}
                    className="w-full flex items-center justify-between min-h-11 text-sm font-medium text-sky-300 transition-colors py-1"
                  >
                    <span>{isExpanded ? 'Свернуть пояснение' : 'Величины и применение'}</span>
                    <ChevronRight
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        isExpanded ? 'rotate-90' : ''
                      }`}
                    />
                  </button>

                  {isExpanded && (
                    <div className="space-y-3 pt-3">
                      <div className="grid gap-2 rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-base">
                        {formula.variables.map((variable, index) => (
                          <div key={index} className="flex flex-wrap items-baseline gap-2 text-slate-300">
                            <span className="font-mono font-bold text-sky-300">{variable.symbol}</span>
                            <span className="min-w-0 flex-1">{variable.name}</span>
                            <span className="font-mono text-sm text-slate-400">{variable.unit}</span>
                          </div>
                        ))}
                      </div>
                      {formula.conditions && <p className="text-base leading-relaxed text-slate-300">{formula.conditions}</p>}
                      <p className="text-base leading-relaxed text-slate-300">
                        <strong className="text-amber-400">В жизни и технике. </strong>
                        {formula.realWorldAngle}
                      </p>
                      {formula.lifehack && <div data-tone="example" className="theory-callout space-y-1 rounded-xl border p-3 text-base">
                        <span className="flex items-center gap-1.5 font-bold">
                          <Lightbulb className="size-3.5" aria-hidden="true" />
                          {formula.conditions ? 'Пример применения модели' : 'Пример из жизни'}
                        </span>
                        <p className="leading-relaxed">{formula.lifehack}</p>
                      </div>}
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}

        {filteredFormulas.length === 0 && (
          <div className="col-span-full space-y-3 rounded-2xl border border-slate-800 bg-slate-900/40 p-6 text-center text-sm text-slate-300">
            <p>По запросу ничего не найдено.</p>
            <div className="flex flex-wrap justify-center gap-3">
              {(selectedGrade !== 'all' || selectedCategory !== 'all') && <button type="button" className="rounded-lg border border-slate-700 px-3 py-2 text-sky-300" onClick={() => { setSelectedGrade('all'); setSelectedCategory('all'); }}>
                Искать во всех классах
              </button>}
              <button type="button" className="rounded-lg border border-slate-700 px-3 py-2 text-sky-300" onClick={() => setSearchQuery('')}>Очистить поиск</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
