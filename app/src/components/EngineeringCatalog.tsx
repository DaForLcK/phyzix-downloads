import { useScrollReveal } from '../hooks/useScrollReveal';
import { pageAddress, readPageAddress, studyAddress } from '../utils/pageAddress';
import { ContextHelper } from './ContextHelper';
import { deviceHelp } from '../utils/contextHelp';
import {useFavorites} from '../context/FavoritesContext';
import {EngineeringChallenge} from './EngineeringChallenge';
import React, {useLayoutEffect,useMemo,useRef,useState} from 'react';
import {ArrowUpRight,BriefcaseBusiness,ChevronRight,FlaskConical,Search,SquareArrowOutUpRight,X,Star} from 'lucide-react';
import {ENGINEERING_CATALOG,GRADE_DESCRIPTIONS} from '../data/engineeringCatalog';
import {EngineeringLab} from './EngineeringLab';
import {engineeringNumber} from '../utils/engineeringNumber';
import { DeviceConnections } from './StudyConnections';
import { SmartGlassMechanism } from './SmartGlassMechanism';
import { BackButton, SectionMenu } from './SectionMenu';

const deviceSections = [
  { id: 'overview', title: 'Как устроено' },
  { id: 'laws', title: 'Законы' },
  { id: 'model', title: 'Модель' },
  { id: 'challenge', title: 'Задача' },
] as const;
type DevicePart = 'menu' | (typeof deviceSections)[number]['id'];
const gradeMenu = [7, 8, 9, 10, 11].map(grade => ({ id: String(grade), title: grade + ' класс' }));

interface CatalogProps {
  initialId?: string | null;
  fromLesson?: string;
  onBackToTheory?: () => void;
  onCloseInitialDevice?: () => void;
  onBackToMenu: () => void;
}

export function EngineeringCatalog({ initialId = null, fromLesson, onBackToTheory, onCloseInitialDevice, onBackToMenu }: CatalogProps) {
  const reveal = useScrollReveal();
  const {isFavorite,toggleFavorite}=useFavorites();
  const star=(id:string)=> <button aria-label={isFavorite('inventions',id)?'Удалить изобретение из избранного':'Добавить изобретение в избранное'} aria-pressed={isFavorite('inventions',id)} onClick={()=>toggleFavorite('inventions',id)} className="rounded-lg p-2 text-amber-400 hover:bg-slate-800 focus-visible:outline-sky-400"><Star className={`w-4 h-4 ${isFavorite('inventions',id)?'fill-amber-400':''}`}/></button>;
  const [grade,setGrade]=useState<number|null>(() => readPageAddress().grade ?? (readPageAddress().tab === 'browse' ? null : ENGINEERING_CATALOG.find(entry => entry.id === initialId)?.grade ?? null));
  const [query,setQuery]=useState('');
  const [selectedId,setSelectedId]=useState<string|null>(initialId);
  const [initialAddress] = useState(readPageAddress);
  const [browsing, setBrowsing] = useState(() => !!initialId || initialAddress.grade !== undefined || initialAddress.tab === 'browse');
  const [labOpen,setLabOpen]=useState(() => !!initialId && initialAddress.lab);
  const [part, setPart] = useState<DevicePart>(() =>
    deviceSections.find(item => item.id === initialAddress.tab)?.id ?? (initialAddress.lab ? 'model' : 'menu'));
  const [modelViewRequest, setModelViewRequest] = useState(0);
  const labSection = useRef<HTMLElement>(null);
  const showPartsInModel = () => {
    pageAddress('catalog', grade ?? undefined, selectedId ?? undefined, true);
    setModelViewRequest(request => request + 1);
    setPart('model');
    setLabOpen(true);
    requestAnimationFrame(() => {
      labSection.current?.scrollIntoView({ block: 'start' });
      labSection.current?.focus({ preventScroll: true });
    });
  };
  const selected=ENGINEERING_CATALOG.find(entry=>entry.id===selectedId);
  const entries = useMemo(() => {
    const term = query.toLocaleLowerCase('ru').trim();
    return ENGINEERING_CATALOG.flatMap(entry => {
      if (grade !== null && entry.grade !== grade) return [];
      const title = entry.title.toLocaleLowerCase('ru');
      const description = [entry.essence, entry.profession, ...entry.gradeLaws.map(law => law.name)].join(' ').toLocaleLowerCase('ru');
      if (!term) return [{ entry, rank: 0 }];
      if (title.startsWith(term)) return [{ entry, rank: 0 }];
      if (title.split(/[^\p{L}\p{N}]+/u).some(word => word.startsWith(term))) return [{ entry, rank: 1 }];
      if (title.includes(term)) return [{ entry, rank: 2 }];
      return description.includes(term) ? [{ entry, rank: 3 }] : [];
    }).sort((a, b) => a.rank - b.rank).map(match => match.entry);
  }, [grade, query]);
  const listScroll = useRef<number | null>(null);

  useLayoutEffect(() => {
    if (selectedId !== null) {
      if (location.hash === '#engineering-model') {
        const frame = requestAnimationFrame(() => labSection.current?.scrollIntoView({ block: 'start' }));
        return () => cancelAnimationFrame(frame);
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else if (listScroll.current !== null) {
      window.scrollTo({ top: listScroll.current, behavior: 'instant' });
      listScroll.current = null;
    }
  }, [selectedId]);

  const open = (id: string) => {
    pageAddress('catalog', grade ?? undefined, id);
    listScroll.current = window.scrollY;
    setSelectedId(id);
    setPart('menu');
    setLabOpen(false);
    setModelViewRequest(0);
  };
  const openPart = (next: DevicePart) => {
    setPart(next);
    const showLab = next === 'model' && labOpen;
    pageAddress('catalog', grade ?? undefined, selectedId ?? undefined, showLab,
      next === 'menu' || showLab ? undefined : next);
    window.scrollTo({ top: 0 });
  };

  const close = () => {
    pageAddress('catalog', grade ?? undefined, undefined, false, grade === null ? 'browse' : undefined);
    setBrowsing(true);
    if (selectedId === initialId) {
      onCloseInitialDevice?.();
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    setSelectedId(null);
    setLabOpen(false);
  };
  const chooseGrade = (value: string) => {
    const next = value === 'all' ? null : Number(value);
    setGrade(next);
    setBrowsing(true);
    pageAddress('catalog', next ?? undefined, undefined, false, next === null ? 'browse' : undefined);
    window.scrollTo({ top: 0 });
  };

  if(selected) return <div className="space-y-5">
    <div className="flex flex-wrap items-center gap-4 text-sm text-slate-400">
      {part === 'menu' && onBackToTheory && <BackButton onClick={onBackToTheory}>Вернуться к теме теории</BackButton>}
      <BackButton onClick={part === 'menu' ? close : () => openPart('menu')}>
        {part === 'menu' ? 'Вернуться к устройствам каталога' : 'Вернуться к меню устройства'}
      </BackButton>
    </div>
    <div className="rounded-2xl border border-sky-500/20 bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950/40 p-5 sm:p-8 space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-xs"><span className="rounded-full bg-sky-500/15 border border-sky-500/25 px-3 py-1 text-sky-300">{selected.grade} класс</span><span className="text-slate-400">{GRADE_DESCRIPTIONS[selected.grade]}</span></div>
      <div className="flex items-start justify-between gap-4"><h2 className="max-w-3xl text-2xl sm:text-3xl font-extrabold tracking-tight text-white">{selected.title}</h2>{star(selected.id)}</div>
      <div className="flex gap-2 items-start text-sm text-slate-300"><BriefcaseBusiness className="w-4 h-4 text-amber-400 mt-0.5 shrink-0"/><span>{selected.profession}</span></div>
    </div>
    {part === 'menu' && <SectionMenu label="Разделы устройства" items={deviceSections} onSelect={openPart} />}
    <div hidden={part !== 'overview'} className="phyzix-panel-enter">
      <div className="space-y-4">
        <DeviceConnections id={selected.id} fromLesson={fromLesson} />
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6 space-y-3"><h3 className="font-bold text-white">Как работает устройство</h3><p className="text-sm sm:text-base leading-relaxed text-slate-300">{selected.essence}</p></section>
    {selected.id === 'g8-4' && <SmartGlassMechanism key={selected.id} />}
    <ContextHelper key={selected.id} title="Помощник по устройству" options={deviceHelp(selected)}
      action={{ optionId: 'parts', label: 'Посмотреть детали в 3D', onClick: showPartsInModel }} />
      </div>
    </div>
    {part === 'laws' && <section className="phyzix-panel-enter rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6 space-y-4"><h3 className="font-bold text-white">Физические законы</h3><p className="text-xs font-medium text-sky-400">Основа {selected.grade} класса</p><div className="grid gap-3 md:grid-cols-2">{selected.gradeLaws.map(law=><div key={law.name} className="rounded-xl border border-slate-700 bg-slate-950/60 p-4"><strong className="block text-sky-300 text-sm mb-2">{law.name}</strong><p className="text-sm leading-relaxed text-slate-300">{law.connection}</p></div>)}</div><div className="border-l-2 border-amber-500 pl-4"><p className="text-xs uppercase tracking-wider text-amber-400 mb-1">Связь с другими разделами</p><p className="text-sm leading-relaxed text-slate-300">{selected.connections}</p></div></section>}
    {(part === 'model' || labOpen) && <div hidden={part !== 'model'} className="phyzix-panel-enter">
    <section id="engineering-model" ref={labSection} tabIndex={-1} className="scroll-mt-20 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6 space-y-4"><h3 className="font-bold text-white">Учебная модель</h3><p className="text-sm text-slate-300">Запустите встроенную учебную модель «{selected.model.title}». Выставьте эти три параметра и проверьте условие опыта:</p>{!labOpen&&<div className="grid gap-2 sm:grid-cols-3">{selected.model.parameters.map((p,i)=><div key={p.label} className="rounded-xl border border-slate-700 bg-slate-950/70 p-3"><p className="text-[10px] text-slate-500 font-mono mb-1">ПАРАМЕТР 0{i+1}</p><p className="text-xs text-slate-300 min-h-8">{p.label}</p><p className="mt-2 font-mono text-lg font-bold text-sky-300">{engineeringNumber(p.value)} <span className="text-xs font-normal">{p.unit}</span></p></div>)}</div>}<p className="text-xs text-slate-400">{selected.model.condition}</p>
      {!labOpen?<button onClick={()=>{pageAddress('catalog', undefined, selected.id, true);setLabOpen(true);}} className="inline-flex gap-2 items-center rounded-xl bg-sky-600 hover:bg-sky-500 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-sky-950/40"><FlaskConical className="w-4 h-4"/>Запустить учебную модель<ArrowUpRight className="w-4 h-4"/></button>:<EngineeringLab key={selected.id} model={selected.model} modelViewRequest={modelViewRequest}/>}
      {!labOpen && <p className="text-xs leading-relaxed text-slate-500">{selected.model.note}</p>}
    </section>
    </div>}
    <div hidden={part !== 'challenge'} className="phyzix-panel-enter"><EngineeringChallenge key={selected.id} entry={selected}/></div>
    <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 px-1"><p>Упрощённый опыт иллюстрирует физику устройства. Настройки не являются инструкцией к реальному оборудованию.</p><a href={selected.source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300">Источник: {selected.source.title}<SquareArrowOutUpRight className="w-3 h-3"/></a></div>
  </div>;
  return <div className="phyzix-panel-enter mx-auto max-w-4xl space-y-4 lg:max-w-none">
    <BackButton onClick={browsing ? () => {
      setBrowsing(false);
      setQuery('');
      pageAddress('catalog');
      window.scrollTo({ top: 0 });
    } : onBackToMenu}>{browsing ? 'Вернуться к разделам каталога' : 'Вернуться в главное меню'}</BackButton>
    <header className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-6">
      <h1 className="text-2xl font-bold text-white sm:text-3xl">Инженерный каталог</h1>
      {!browsing && <SectionMenu label="Классы и поиск в каталоге"
        items={[...gradeMenu, { id: 'all', title: 'Все устройства и поиск' }]} onSelect={chooseGrade} />}
      {browsing && grade !== null && <p className="text-base text-slate-300">{GRADE_DESCRIPTIONS[grade]}</p>}
      {browsing && <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-3.5 size-5 text-slate-400" aria-hidden="true" />
        <input type="search" aria-label="Поиск по устройствам" value={query} onChange={event => setQuery(event.target.value)}
          placeholder="Поиск по устройствам" className="min-h-12 w-full rounded-xl border border-slate-700 bg-slate-950 pl-10 pr-10 text-base text-white" />
        {query && <button type="button" aria-label="Очистить поиск каталога" onClick={() => setQuery('')}
          className="absolute right-0 top-0 grid size-12 place-items-center text-slate-400"><X className="size-4" /></button>}
      </div>}
      {!browsing && <a className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-sky-300"
        href={studyAddress('catalog', { topic: 'g7-5', lab: true }) + '#engineering-model'}>
        <FlaskConical className="size-4" aria-hidden="true" />Открыть демонстрацию гидропресса
      </a>}
    </header>
    {browsing && (entries.length ? <ul className="space-y-2" aria-label="Устройства каталога">
      {entries.map(entry => <li key={entry.id} ref={reveal} className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 transition-colors hover:border-slate-600 motion-reduce:transition-none">
        <button type="button" onClick={() => open(entry.id)}
          className="phyzix-action flex min-h-14 min-w-0 flex-1 items-center gap-3 text-left hover:text-sky-300 focus-visible:outline-sky-400">
          <span className="min-w-0 flex-1 py-2">
            {grade === null && <span className="block text-sm text-sky-300">{entry.grade} класс</span>}
            <span className="block text-base font-semibold">{entry.title}</span>
          </span>
          <ChevronRight className="phyzix-action-end size-4 shrink-0 text-slate-400" aria-hidden="true" />
        </button>
        {star(entry.id)}
      </li>)}
    </ul> : <div className="space-y-2 rounded-xl border border-slate-800 p-4">
      <p className="text-slate-300">Устройства не найдены.</p>
      <button type="button" className="min-h-11 text-sm font-semibold text-sky-300"
        onClick={() => { setQuery(''); chooseGrade('all'); }}>Показать весь каталог</button>
    </div>)}
  </div>;
}
