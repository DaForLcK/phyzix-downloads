import { useScrollReveal } from '../hooks/useScrollReveal';
import { BackButton, SectionMenu } from './SectionMenu';
import { pageAddress, readPageAddress } from '../utils/pageAddress';
import { PracticeSource } from './PracticeSource';
import { isGradableLiteratureTask } from '../data/literatureSets';
import {ENGINEERING_CATALOG} from '../data/engineeringCatalog';
import React, { useEffect, useState } from 'react';
import { useFavorites } from '../context/FavoritesContext';
import { CURRICULUM_DATA } from '../data/curriculumData';
import { CORE_FORMULAS } from '../data/curriculumData';
import { GLOSSARY_TERMS } from '../data/glossaryData';
import { type PracticeTask } from '../data/practiceTaskBank';
import { findPracticeTask, loadPracticeTask } from '../data/practiceSelections';
import {
  Star,
  Layers,
  BookOpen,
  BookA,
  FlaskConical,
  Sparkles,
  Trash2,
  ArrowRight,
  Award,
} from 'lucide-react';

interface FavoritesSectionProps {
  onBackToMenu: () => void;
  onSelectInvention: (id:string)=>void;
  onSolveTask: (task: PracticeTask) => void;
  onSelectTopic: (topicId: string, grade?: number) => void;
  onAskAI: (prompt: string) => void;
}

const categories = [
  { id: 'topics', title: 'Темы' },
  { id: 'formulas', title: 'Формулы' },
  { id: 'terms', title: 'Термины' },
  { id: 'inventions', title: 'Изобретения' },
  { id: 'tasks', title: 'Задачи' },
  { id: 'all', title: 'Всё' },
] as const;
type FavoritesCategoryFilter = (typeof categories)[number]['id'];

export const FavoritesSection: React.FC<FavoritesSectionProps> = ({
  onBackToMenu,
  onSelectInvention,
  onSelectTopic,
  onSolveTask,
  onAskAI,
}) => {
  const reveal = useScrollReveal();
  const { favorites, toggleFavorite, totalCount: savedCount } = useFavorites();
  const [activeFilter, setActiveFilter] = useState<FavoritesCategoryFilter | 'menu'>(() => {
    const { tab } = readPageAddress();
    return categories.find(item => item.id === tab)?.id ?? 'menu';
  });
  const literatureIds = (favorites.tasks ?? []).filter(id => id.includes('-source-')).join('|');
  const hasLiterature = !!literatureIds;
  const [literatureStatus, setLiteratureStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const loadLiterature = () => {
    setLiteratureStatus('loading');
    void Promise.all(literatureIds.split('|').map(loadPracticeTask)).then(() => setLiteratureStatus('ready'), () => setLiteratureStatus('failed'));
  };
  useEffect(() => { if (hasLiterature) loadLiterature(); }, [literatureIds]);

  const inventions=ENGINEERING_CATALOG.filter(e=>favorites.inventions?.includes(e.id));
  const favoriteTopicsList = Object.entries(CURRICULUM_DATA).flatMap(([gradeStr, topics]) =>
    topics
      .filter((t) => favorites.topics.includes(t.id))
      .map((t) => ({ ...t, gradeNum: Number(gradeStr) }))
  );

  const favoriteFormulasList = CORE_FORMULAS.filter((f) => favorites.formulas.includes(f.id));
  const favoriteTermsList = GLOSSARY_TERMS.filter((t) => favorites.terms.includes(t.id));
  const favoriteTasksList = (favorites.tasks || [])
    .map((id) => findPracticeTask(id))
    .filter((task): task is PracticeTask => !!task && isGradableLiteratureTask(task));
  const pendingLiteratureCount = (favorites.tasks || [])
    .filter((id) => id.includes('-source-') && !findPracticeTask(id)).length;
  const totalCount = savedCount - (favorites.tasks?.length ?? 0) + favoriteTasksList.length + pendingLiteratureCount;

  if (activeFilter === 'menu') return <div className="mx-auto max-w-4xl space-y-4 lg:max-w-none">
    <BackButton onClick={onBackToMenu}>Вернуться в главное меню</BackButton>
    <h1 className="text-2xl font-bold text-white">Избранное</h1>
    <SectionMenu label="Категории избранного" items={categories.filter(item => item.id !== 'all')} onSelect={filter => {
      setActiveFilter(filter);
      pageAddress('favorites', undefined, undefined, false, filter);
      window.scrollTo({ top: 0 });
    }} />
  </div>;

  return (
    <div className="space-y-6">
      <BackButton onClick={() => {
        setActiveFilter('menu');
        pageAddress('favorites');
        window.scrollTo({ top: 0 });
      }}>Вернуться к разделам избранного</BackButton>
      {hasLiterature && (activeFilter === 'all' || activeFilter === 'tasks') && literatureStatus === 'loading' &&
        <p role="status" className="text-xs text-slate-400">Загружаем задачи из сборников…</p>}
      {hasLiterature && (activeFilter === 'all' || activeFilter === 'tasks') && literatureStatus === 'failed' &&
        <button onClick={loadLiterature} className="text-sm text-sky-400">Повторить загрузку задач из сборников</button>}
      <header className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
        <h1 className="text-2xl font-bold text-white">{categories.find(item => item.id === activeFilter)?.title}</h1>
      </header>

      {totalCount > 0 && activeFilter !== 'all' && activeFilter !== 'inventions' &&
        !({ topics: favoriteTopicsList, formulas: favoriteFormulasList, terms: favoriteTermsList, tasks: favoriteTasksList }[activeFilter]?.length) &&
        !(activeFilter === 'tasks' && hasLiterature && literatureStatus === 'loading') &&
        !(activeFilter === 'tasks' && pendingLiteratureCount > 0) &&
        <p className="text-base text-slate-300">В этой категории пока ничего нет.</p>}

      {/* Empty State */}
      {totalCount === 0 && (
        <div className="phyzix-panel-enter p-12 text-center bg-slate-900/60 border border-slate-800 rounded-2xl space-y-4 shadow-xl">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Star className="w-8 h-8 stroke-1" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h3 className="text-base font-bold text-white">Список избранного пока пуст</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Нажимайте на значок звёздочки{' '}
              <Star className="w-3.5 h-3.5 inline text-amber-400 fill-amber-400 mx-1" />
              рядом с темой, формулой, термином или изобретением в каталоге, чтобы сохранить их здесь.
            </p>
          </div>
        </div>
      )}

      {totalCount > 0 && (
        <div key={activeFilter} className="phyzix-panel-enter space-y-6">
          {(activeFilter==='all'||activeFilter==='inventions')&&<section className="space-y-3"><h3 className="text-sm font-bold text-white">Изобретения ({inventions.length})</h3>{inventions.length?<div className="grid gap-3 md:grid-cols-2">{inventions.map(entry=><article key={entry.id} ref={reveal} className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-3"><div className="flex items-center justify-between"><span className="text-xs text-sky-400">{entry.grade} класс</span><button aria-label={`Удалить из избранного: ${entry.title}`} onClick={()=>toggleFavorite('inventions',entry.id)} className="p-2 text-amber-400"><Star className="w-4 h-4 fill-amber-400"/></button></div><h4 className="text-sm font-bold text-white">{entry.title}</h4><p className="text-xs leading-relaxed text-slate-400">{entry.profession}</p><button onClick={()=>onSelectInvention(entry.id)} className="text-sm text-sky-400 inline-flex items-center gap-2">Открыть изобретение<ArrowRight className="w-4 h-4"/></button></article>)}</div>:<p className="text-sm text-slate-400">Сохраните устройство звёздочкой в каталоге.</p>}</section>}
          {/* Favorite Topics Section */}
          {(activeFilter === 'all' || activeFilter === 'topics') && favoriteTopicsList.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                <h3 className="text-xs font-bold text-sky-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-sky-400" />
                  Сохраненные темы ФГОС ({favoriteTopicsList.length})
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {favoriteTopicsList.map((topic) => (
                  <div
                    key={topic.id} ref={reveal}
                    className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/90 hover:border-slate-700 transition-all flex flex-col justify-between gap-3 shadow-lg"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-sky-500/10 text-sky-300 border border-sky-500/20">
                          {topic.grade || topic.gradeNum} класс
                        </span>
                        <button
                          onClick={() => toggleFavorite('topics', topic.id)}
                          className="text-amber-400 fill-amber-400 p-1 hover:bg-slate-800 rounded transition-colors"
                          title="Удалить из избранного"
                        >
                          <Star className="w-4 h-4" />
                        </button>
                      </div>

                      <h4 className="text-sm font-bold text-white mb-1.5">{topic.name}</h4>
                      <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                        {topic.summary}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2.5 border-t border-slate-800 text-xs">
                      <span className="font-mono text-sky-300 font-bold text-[11px] truncate max-w-[200px]">
                        {topic.keyFormula}
                      </span>
                      <button
                        onClick={() =>
                          onSelectTopic(
                            topic.interactiveTopicId || topic.id,
                            topic.grade || topic.gradeNum
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-medium text-xs inline-flex items-center gap-1 transition-all shadow-sm"
                      >
                        <FlaskConical className="w-3.5 h-3.5" />
                        <span>Лаборатория</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Favorite Formulas Section */}
          {(activeFilter === 'all' || activeFilter === 'formulas') && favoriteFormulasList.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-indigo-400" />
                  Сохраненные формулы ({favoriteFormulasList.length})
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {favoriteFormulasList.map((formula) => (
                  <div
                    key={formula.id} ref={reveal}
                    className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/90 hover:border-slate-700 transition-all flex flex-col justify-between gap-3 shadow-lg"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[10px] font-mono text-slate-400">
                          {formula.grade} класс • {formula.topic}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => toggleFavorite('formulas', formula.id)}
                            className="text-amber-400 fill-amber-400 p-1 hover:bg-slate-800 rounded transition-colors"
                            title="Удалить из избранного"
                          >
                            <Star className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <h4 className="text-sm font-bold text-white mb-2">{formula.name}</h4>
                      <div className="p-2.5 rounded-xl bg-slate-950/80 border border-sky-500/20 text-center font-mono font-extrabold text-sky-300 text-base mb-2">
                        {formula.formula}
                      </div>
                      {formula.conditions && (
                        <p className="mb-2 text-xs leading-relaxed text-slate-300">{formula.conditions}</p>
                      )}
                      <p className="text-xs text-slate-300 leading-relaxed">
                        <strong className="text-amber-400">В жизни: </strong>
                        {formula.realWorldAngle}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2.5 border-t border-slate-800 text-xs">
                      <button
                        onClick={() =>
                          onAskAI(
                            `Объясни формулу "${formula.name}" (${formula.formula}) для ${formula.grade} класса. Расскажи физический смысл каждой величины, покажи пример из спорта или техники и дай полезный бытовой лайфхак!`
                          )
                        }
                        className="text-sky-400 hover:text-sky-300 font-medium inline-flex items-center gap-1 text-[11px]"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Разобрать с помощником</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Favorite Terms Section */}
          {(activeFilter === 'all' || activeFilter === 'terms') && favoriteTermsList.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                  <BookA className="w-4 h-4 text-emerald-400" />
                  Сохраненные определения ({favoriteTermsList.length})
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {favoriteTermsList.map((term) => (
                  <div
                    key={term.id} ref={reveal}
                    className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/90 hover:border-slate-700 transition-all flex flex-col justify-between gap-3 shadow-lg"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                            {term.grade} класс • {term.category}
                          </span>
                        </div>
                        <button
                          onClick={() => toggleFavorite('terms', term.id)}
                          className="text-amber-400 fill-amber-400 p-1 hover:bg-slate-800 rounded transition-colors"
                          title="Удалить из избранного"
                        >
                          <Star className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2 mb-1.5">
                        <h4 className="text-sm font-bold text-white">{term.term}</h4>
                        {term.formula && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-950 font-mono text-[10px] text-sky-300 border border-slate-800">
                            {term.formula}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed mb-2">
                        {term.shortDefinition}
                      </p>

                      {term.unit && (
                        <div className="text-[11px] font-mono text-sky-300/90 mb-1">
                          Единицы СИ: <span className="text-white font-bold">{term.unit}</span>
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
                      <p className="text-[11px] text-slate-400 line-clamp-1 italic">
                        Пример: {term.realWorldExample}
                      </p>
                      {term.relatedInteractiveId && (
                        <button
                          onClick={() => onSelectTopic(term.relatedInteractiveId!, term.grade)}
                          className="text-sky-400 hover:text-sky-300 font-medium inline-flex items-center gap-1 text-[11px] shrink-0 ml-2"
                        >
                          <span>Лаборатория</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Favorite Practice Tasks Section */}
          {(activeFilter === 'all' || activeFilter === 'tasks') && favoriteTasksList.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Award className="w-4 h-4 text-rose-400" />
                  <span>Избранные практические задачи</span>
                  <span className="text-xs text-slate-500 font-mono">
                    ({favoriteTasksList.length})
                  </span>
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {favoriteTasksList.map((task) => (
                  <div
                    key={task.id} ref={reveal}
                    className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between space-y-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-[10px] font-mono font-bold text-sky-400 px-2 py-0.5 rounded bg-sky-500/10 border border-sky-500/20">
                          {task.grade} класс
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-medium">
                            {task.type === 'qualitative' ? 'Качественная' : 'Расчетная'}
                          </span>
                          <button
                            onClick={() => toggleFavorite('tasks', task.id)}
                            className="p-1 rounded text-amber-400 hover:text-rose-400 transition-all"
                            title="Удалить из избранного"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <h4 className="text-xs font-bold text-white mb-1">{task.title}</h4>
                      <p className="text-xs text-slate-300 line-clamp-3 leading-relaxed">
                        {task.condition}
                      </p>
                    </div>

                    {task.reference ? (
                      <div className="pt-2 border-t border-slate-800/80">
                        <PracticeSource reference={task.reference} />
                        <button onClick={() => onSolveTask(task)} className="block pt-2 text-xs font-semibold text-sky-400">Открыть задачу</button>
                      </div>
                    ) : <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                      <button onClick={() => onSolveTask(task)} className="font-semibold text-emerald-300 hover:text-emerald-200">
                        Открыть задачу
                      </button>
                      <button
                        onClick={() =>
                          onAskAI(
                            `Разбери со мной избранную задачу по теме "${task.topicTitle}":\n"${task.condition}"\nПравильный ответ: ${task.acceptableAnswers[0]} ${task.unit || ''}. Объясни подробно теорию!`
                          )
                        }
                        className="text-sky-400 hover:text-sky-300 font-medium inline-flex items-center gap-1 text-[11px]"
                      >
                        <Sparkles className="w-3 h-3 text-sky-400" />
                        <span>Разобрать с помощником</span>
                      </button>
                    </div>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
