import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Clock3, Copy, Trophy } from 'lucide-react';
import { PRACTICE_TOPICS, type PracticeTask } from '../data/practiceTaskBank';
import { literaturePracticeTasks, loadPracticeLiterature } from '../data/practiceSelections';
import { checkContestAnswer, contestControlKey, contestControlLabel, contestQuestion, contestTasks, contestTimeControls, defaultContestMinutes, noTimedContestTasks, readContestSettings,
  type ContestQuestion, type ContestSettings } from '../utils/contest';
import { AccountRequestError, isPublicProfile, readAccountJson } from '../utils/accountRequest';
import LearningAccount from './LearningAccount';
import UsernameForm from './UsernameForm';
import { inputStyle, primary, secondary } from './LearningActivities';

type RoomStatus = 'waiting' | 'countdown' | 'active' | 'finished' | 'expired';
type Standing = { name: string; score: number; played: number };
type Room = {
  code: string;
  status: RoomStatus;
  settings: ContestSettings;
  now: number;
  startsAt: number | null;
  endsAt: number | null;
  count: number;
  canCancel: boolean;
  player: Standing;
  opponent: Standing | null;
  result: number | null;
  rating?: { rating: number; change: number; opponentRating?: number; opponentChange?: number } | null;
  question: ContestQuestion | null;
  correct?: boolean;
  clockOffset: number;
};
type Solo = { tasks: PracticeTask[]; until: number; completed: number; score: number; settings: ContestSettings; sessionPoints: number; currentStreak: number; bestStreak: number };
type Mode = 'solo' | 'duel' | 'rating';
type Leader = { username: string; rating: number; games: number; wins: number; draws: number; losses: number };
type Leaderboard = { leaders: Leader[]; me: Leader | null };
type Difficulty = PracticeTask['difficulty'];
type SoloDifficultyStats = Record<Difficulty, { attempts: number; solved: number }>;
type SoloRatingStats = { rating: number; attempts: number; solved: number; streak: number; bestStreak: number; rounds: number; byDifficulty: SoloDifficultyStats };
const modeLabels = { solo: 'Соло', duel: 'Дуэль', rating: 'Рейтинг' };

const panel = 'space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-6';
const initialSettings: ContestSettings = { grade: 8, type: 'all', level: 'all', minutes: defaultContestMinutes };
const storageKey = 'phyzix_contest_settings';
const soloRatingsStorageKey = 'phyzix_solo_ratings_v1';
const difficulties: Difficulty[] = ['easy', 'medium', 'hard', 'olympiad'];
const difficultyLabels: Record<Difficulty, string> = { easy: 'Лёгкие', medium: 'Средние', hard: 'Сложные', olympiad: 'Олимпиадные' };
const baseSoloPoints: Record<Difficulty, number> = { easy: 5, medium: 10, hard: 20, olympiad: 30 };
const contestUrl = '/?section=contest';
const invitedRoom = () => new URLSearchParams(window.location.search).get('room')?.toUpperCase() ?? '';

function emptySoloRating(): SoloRatingStats {
  return { rating: 1000, attempts: 0, solved: 0, streak: 0, bestStreak: 0, rounds: 0,
    byDifficulty: { easy: { attempts: 0, solved: 0 }, medium: { attempts: 0, solved: 0 },
      hard: { attempts: 0, solved: 0 }, olympiad: { attempts: 0, solved: 0 } } };
}

function readSoloRatings(): Record<string, SoloRatingStats> {
  try {
    const raw = JSON.parse(localStorage.getItem(soloRatingsStorageKey) ?? '{}') as Record<string, Partial<SoloRatingStats>>;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    return Object.fromEntries(Object.entries(raw).map(([key, value]) => {
      const base = emptySoloRating();
      const rating = Number(value?.rating);
      const byDifficulty = { ...base.byDifficulty };
      for (const difficulty of difficulties) {
        const saved = value?.byDifficulty?.[difficulty];
        byDifficulty[difficulty] = { attempts: Math.max(0, Number(saved?.attempts) || 0), solved: Math.max(0, Number(saved?.solved) || 0) };
      }
      return [key, { ...base, rating: Number.isFinite(rating) ? Math.max(0, rating) : base.rating,
        attempts: Math.max(0, Number(value?.attempts) || 0), solved: Math.max(0, Number(value?.solved) || 0),
        streak: Math.max(0, Number(value?.streak) || 0), bestStreak: Math.max(0, Number(value?.bestStreak) || 0),
        rounds: Math.max(0, Number(value?.rounds) || 0), byDifficulty }];
    }));
  } catch { return {}; }
}

function soloRatingGain(difficulty: Difficulty, streak: number) {
  const streakBonus = streak === 3 ? 5 : streak === 5 ? 10 : streak === 10 ? 20 : 0;
  return baseSoloPoints[difficulty] + streakBonus;
}

function DuelLeaderboard({ settings }: { settings: ContestSettings }) {
  const [board, setBoard] = useState<Leaderboard>();
  const [unavailable, setUnavailable] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/duel/rating?control=' + encodeURIComponent(contestControlKey(settings)), { cache: 'no-store', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]) })
      .then(async response => {
        if (!response.ok) throw new Error('Рейтинг временно недоступен.');
        return await response.json() as Leaderboard;
      })
      .then(data => { if (!controller.signal.aborted) setBoard(data); })
      .catch(() => { if (!controller.signal.aborted) setUnavailable(true); });
    return () => controller.abort();
  }, [attempt, settings]);
  return <section className={panel} aria-labelledby="duel-leaderboard">
    <h2 id="duel-leaderboard" className="text-xl font-bold">Рейтинг контроля</h2>
    <p className="text-sm text-slate-400">{contestControlLabel(settings)} · стартовый рейтинг 1000. Изменение зависит от результата и рейтинга соперника.</p>
    {unavailable ? <div className="space-y-2">
      <p role="alert">Рейтинг временно недоступен.</p>
      <button type="button" className={secondary} onClick={() => { setUnavailable(false); setAttempt(value => value + 1); }}>Повторить</button>
    </div> : !board ? <p role="status">Загружаем рейтинг…</p> : <>
      {board.me && <p className="rounded-xl bg-slate-950 p-3">Твой рейтинг <strong className="text-sky-300">{board.me.rating}</strong>
        {' '}· матчей <strong>{board.me.games}</strong> · победы/ничьи/поражения <strong>{board.me.wins}/{board.me.draws}/{board.me.losses}</strong></p>}
      {board.leaders.length === 0 ? <p>Пока нет рейтинговых результатов.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[36rem] text-left text-sm">
        <caption className="sr-only">Лучшие игроки в дуэлях</caption>
        <thead className="text-slate-400"><tr>
          <th scope="col" className="py-2 pr-2">Место</th><th scope="col">Игрок</th>
          <th scope="col" className="text-right">Рейтинг</th><th scope="col" className="pl-2 text-right">Матчи</th>
          <th scope="col" className="pl-2 text-right">П</th><th scope="col" className="pl-2 text-right">Н</th><th scope="col" className="pl-2 text-right">Пор.</th>
        </tr></thead>
        <tbody>{board.leaders.map(({ username, rating, games, wins, draws, losses }, index) => <tr key={username} className="border-t border-slate-800">
          <td className="py-2 pr-2 tabular-nums">{index + 1}</td><th scope="row" className="break-all font-medium">@{username}</th>
          <td className="text-right font-semibold tabular-nums">{rating}</td><td className="pl-2 text-right tabular-nums">{games}</td>
          <td className="pl-2 text-right tabular-nums">{wins}</td><td className="pl-2 text-right tabular-nums">{draws}</td><td className="pl-2 text-right tabular-nums">{losses}</td>
        </tr>)}</tbody>
      </table></div>}
    </>}
  </section>;
}

function Settings({ value, onChange }: { value: ContestSettings; onChange: (value: ContestSettings) => void }) {
  return <div className="grid gap-3 sm:grid-cols-2">
    <label className="space-y-1"><span className="block font-semibold">Класс</span>
      <select className={inputStyle} value={value.grade} onChange={event => onChange({ ...value, grade: Number(event.target.value) })}>
        {[7, 8, 9, 10, 11].map(grade => <option value={grade} key={grade}>{grade} класс</option>)}
      </select>
    </label>
    <label className="space-y-1"><span className="block font-semibold">Тип задач</span>
      <select className={inputStyle} value={value.type} onChange={event => onChange({ ...value, type: event.target.value as ContestSettings['type'] })}>
        <option value="all">Смешанный</option><option value="qualitative">На понимание</option><option value="quantitative">Расчётные</option>
      </select>
    </label>
    <label className="space-y-1"><span className="block font-semibold">Сложность</span>
      <select className={inputStyle} value={value.level} onChange={event => onChange({ ...value, level: event.target.value as ContestSettings['level'] })}>
        <option value="all">Любая</option><option value="easy">Лёгкая</option><option value="medium">Средняя</option><option value="hard">Сложная</option>
      </select>
    </label>
    <fieldset className="min-w-0 space-y-2 sm:col-span-2">
      <legend className="font-semibold">Контроль времени</legend>
      <div className="flex flex-wrap gap-2">
        {contestTimeControls.map(minutes => <button key={minutes} type="button"
          className={value.minutes === minutes ? primary : secondary} aria-pressed={value.minutes === minutes}
          onClick={() => onChange({ ...value, minutes })}>
          {minutes} мин
        </button>)}
      </div>
    </fieldset>
  </div>;
}

function Clock({ milliseconds }: { milliseconds: number }) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const formatted = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  return <span role="timer" aria-label="Оставшееся время" className="inline-flex items-center gap-2 font-mono text-lg font-bold tabular-nums text-sky-300">
    <Clock3 size={18} aria-hidden="true" />{formatted}
  </span>;
}

function Question({ data, onAnswer, busy }: { data: ContestQuestion; onAnswer: (answers: string[]) => void; busy: boolean }) {
  const [values, setValues] = useState(data.fields.map(() => ''));
  return <form className="space-y-4" onSubmit={event => {
    event.preventDefault();
    if (!busy) onAnswer(values);
  }}>
    <p className="whitespace-pre-line text-base leading-relaxed">{data.condition}</p>
    {data.figures.map(figure => <img className="max-h-64 max-w-full rounded-lg bg-white object-contain" src={figure.src}
      alt={figure.alt} key={figure.src} />)}
    <div className="grid gap-3">
      {data.fields.map(({ label, unit }, index) => <label className="space-y-1" key={index}>
        <span className="block text-sm font-semibold">{label === 'Выберите ответ' ? 'Ответ' : label}{unit && ` · ${unit}`}</span>
        <input className={inputStyle} maxLength={700} required value={values[index]} disabled={busy}
          onChange={event => setValues(previous => previous.map((value, position) => position === index ? event.target.value : value))} />
      </label>)}
    </div>
    <div className="flex flex-wrap gap-2">
      <button className={primary} type="submit" disabled={busy || values.some(value => !value.trim())}>Ввести ответ</button>
      <button className={secondary} type="button" disabled={busy} onClick={() => onAnswer([])}>Пропустить</button>
    </div>
  </form>;
}

export default function ContestSection({ onBack }: { onBack: () => void }) {
  const [mode, setMode] = useState<Mode>(invitedRoom() ? 'duel' : 'solo');
  const [settings, setSettings] = useState(() => {
    try { return readContestSettings(JSON.parse(localStorage.getItem(storageKey) ?? 'null'), defaultContestMinutes) ?? initialSettings; }
    catch { return initialSettings; }
  });
  const [soloRatings, setSoloRatings] = useState<Record<string, SoloRatingStats>>(readSoloRatings);
  const [now, setNow] = useState(() => performance.now());
  const [solo, setSolo] = useState<Solo>();
  const [room, setRoom] = useState<Room>();
  const [code, setCode] = useState(invitedRoom);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pollError, setPollError] = useState('');
  const [feedback, setFeedback] = useState<boolean>();
  const [identity, setIdentity] = useState<{ username: string | null } | false>();
  const [identityRetry, setIdentityRetry] = useState(0);
  const [profileError, setProfileError] = useState(false);
  const requestOrder = useRef(0);
  const pending = useRef(false);
  useEffect(() => () => { requestOrder.current++; }, []);

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(settings)); } catch {}
  }, [settings]);

  useEffect(() => {
    try { localStorage.setItem(soloRatingsStorageKey, JSON.stringify(soloRatings)); } catch {}
  }, [soloRatings]);

  useEffect(() => {
    if (mode !== 'duel') return;
    const controller = new AbortController();
    setProfileError(false);
    readAccountJson('/api/profile', controller.signal, isPublicProfile)
      .then(value => { if (!controller.signal.aborted) setIdentity(value); })
      .catch(reason => {
        if (controller.signal.aborted) return;
        if (reason instanceof AccountRequestError && reason.status === 401) setIdentity(false);
        else setProfileError(true);
      });
    const retryOnline = () => setIdentityRetry(value => value + 1);
    window.addEventListener('online', retryOnline);
    return () => {
      controller.abort();
      window.removeEventListener('online', retryOnline);
    };
  }, [mode, identityRetry]);

  useEffect(() => {
    if (!room && !solo) return;
    const timer = window.setInterval(() => setNow(performance.now()), 100);
    return () => window.clearInterval(timer);
  }, [room?.code, Boolean(solo)]);

  function applyRoom(incoming: Omit<Room, 'clockOffset'>, requestStarted: number, replyReceived: number) {
    const clockOffset = incoming.now - (requestStarted + replyReceived) / 2;
    const clientNow = performance.now();
    setNow(clientNow);
    setRoom(previous => previous?.code === incoming.code && incoming.now < previous.now ? previous
      : { ...incoming, clockOffset });
    if (typeof incoming.correct === 'boolean') setFeedback(incoming.correct);
  }

  useEffect(() => {
    if (!room || room.status === 'finished' || room.status === 'expired') return;
    const controller = new AbortController();
    let fetching = false;
    async function refresh() {
      if (fetching || pending.current || document.visibilityState === 'hidden') return;
      const order = requestOrder.current;
      fetching = true;
      try {
        const requestStarted = performance.now();
        const response = await fetch('/api/duel?room=' + room!.code, { cache: 'no-store',
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(6000)]) });
        const replyReceived = performance.now();
        const incoming = await response.json();
        if (order !== requestOrder.current || controller.signal.aborted) return;
        if (response.status === 404) {
          setRoom(previous => previous?.code === room!.code ? { ...previous, status: 'expired', question: null } : previous);
          return;
        }
        if (!response.ok) throw new Error(incoming.error);
        setPollError('');
        applyRoom(incoming, requestStarted, replyReceived);
      } catch {
        if (!controller.signal.aborted && order === requestOrder.current) setPollError('Связь прервалась. Восстанавливаем соединение…');
      } finally { fetching = false; }
    }
    const refreshMs = room.status === 'waiting' ? 1500 : room.status === 'countdown' ? 200 : 750;
    const timer = window.setInterval(() => { void refresh(); }, refreshMs);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [room?.code, room?.status]);

  function leave() {
    requestOrder.current++;
    setSolo(undefined);
    setRoom(undefined);
    setFeedback(undefined);
    setError('');
    setPollError('');
    setCopied(false);
    if (invitedRoom()) history.replaceState(null, '', contestUrl);
  }

  async function duel(body: Record<string, unknown>) {
    if (pending.current) return;
    const order = ++requestOrder.current;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      const requestStarted = performance.now();
      const response = await fetch('/api/duel', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body), signal: AbortSignal.timeout(12000) });
      const replyReceived = performance.now();
      const incoming = await response.json();
      if (order !== requestOrder.current) return;
      if (!response.ok) throw new Error(incoming.error);
      if (body.action !== 'answer') setFeedback(undefined);
      applyRoom(incoming, requestStarted, replyReceived);
      setPollError('');
      if (body.action === 'create' || body.action === 'join') {
        setCode(incoming.code);
        history.replaceState(null, '', contestUrl + '&room=' + incoming.code);
      }
    } catch (reason) {
      if (order === requestOrder.current) setError(reason instanceof Error && reason.name === 'Error'
        ? reason.message : 'Не удалось связаться с сервером. Попробуй ещё раз.');
    } finally { pending.current = false; setBusy(false); }
  }

  async function startSolo(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const selected = readContestSettings(settings);
      if (!selected) throw new Error('Выбери контроль времени.');
      const topics = PRACTICE_TOPICS.filter(topic => topic.grade === selected.grade);
      await Promise.all(topics.map(topic => loadPracticeLiterature(topic.id)));
      const tasks = contestTasks(topics.flatMap(topic => literaturePracticeTasks(topic.id)), selected);
      if (!tasks.length) {
        setError(noTimedContestTasks);
        return;
      }
      const started = performance.now();
      const controlKey = contestControlKey(selected);
      setSoloRatings(previous => ({ ...previous, [controlKey]: { ...(previous[controlKey] ?? emptySoloRating()),
        rounds: (previous[controlKey]?.rounds ?? 0) + 1, streak: 0 } }));
      setNow(started);
      setFeedback(undefined);
      setSolo({ tasks, until: started + selected.minutes * 60_000, completed: 0, score: 0, settings: selected,
        sessionPoints: 0, currentStreak: 0, bestStreak: 0 });
    } catch (reason) {
      setError(reason instanceof Error && reason.message.startsWith('Выбери') ? reason.message : 'Не удалось загрузить задачи. Проверь соединение.');
    } finally { setBusy(false); }
  }

  const soloTask = solo?.tasks[solo.completed];
  const soloFinished = !!solo && (!soloTask || now >= solo.until);
  const soloControlKey = solo ? contestControlKey(solo.settings) : '';
  const currentSoloRating = solo ? soloRatings[soloControlKey] ?? emptySoloRating() : null;
  const timeForRoom = room ? now + room.clockOffset : now;
  const settingsForm = <Settings value={settings} onChange={setSettings} />;

  return <section className="mx-auto max-w-3xl space-y-4" aria-labelledby="contest-title">
    <button className={secondary} type="button" disabled={busy} onClick={solo || room ? leave : onBack}>
      <ArrowLeft size={17} aria-hidden="true" />{solo || room ? 'К режимам' : 'В главное меню'}
    </button>
    <h1 id="contest-title" className="text-3xl font-extrabold text-white">Соревнования</h1>
    {!solo && !room && <div role="group" aria-label="Режим соревнования" className="flex flex-wrap gap-2">
      {(['solo', 'duel', 'rating'] as const).map(item => <button key={item} type="button" aria-pressed={mode === item}
        disabled={busy} className={mode === item ? primary : secondary} onClick={() => { setError(''); setMode(item); }}>
        {modeLabels[item]}
      </button>)}
    </div>}
    {mode === 'rating' && <>
      <div className={panel}><h2 className="text-xl font-bold">Настройки рейтингового контроля</h2>{settingsForm}</div>
      <DuelLeaderboard settings={settings} />
    </>}
    {error && <p role="alert" className="rounded-xl border border-rose-500/40 bg-slate-900 p-3">{error}</p>}
    {mode === 'solo' && !solo && <form className={panel} onSubmit={startSolo}>
      <h2 className="text-xl font-bold">Соло на время</h2>
      <p className="text-sm text-slate-400">Фиксированного числа задач нет: раунд идёт до конца таймера. Сложность и объём каждой задачи учитываются при подборе под выбранное время.</p>
      <p className="text-sm text-slate-400">За верный ответ начисляется рейтинг: +5 за лёгкую, +10 за среднюю, +20 за сложную и +30 за олимпиадную задачу. Бонус за серию: +5 на третьем, +10 на пятом и +20 на десятом верном ответе подряд. Рейтинг и статистика ведутся отдельно для каждого контроля и сохраняются на этом устройстве.</p>
      {settingsForm}
      <button className={primary} type="submit" disabled={busy}>{busy ? 'Загружаем задачи…' : 'Начать'}</button>
    </form>}
    {solo && <div className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold">{soloFinished ? 'Результат' : `Задача ${solo.completed + 1} из ${solo.tasks.length}`}</h2>
        {!soloFinished && <Clock milliseconds={solo.until - now} />}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-1 rounded-xl bg-slate-950 p-3 text-sm">
        <span>Рейтинг этого контроля <strong className="text-sky-300 tabular-nums">{currentSoloRating?.rating ?? 1000}</strong></span>
        <span>За раунд <strong className="text-emerald-300 tabular-nums">+{solo.sessionPoints}</strong></span>
        <span>Серия <strong className="tabular-nums">{solo.currentStreak}</strong></span>
      </div>
      {soloFinished || !soloTask ? <>
        <p>Верных ответов <strong>{solo.score} из {solo.completed}</strong>{solo.completed > 0 && ` · точность ${Math.round(solo.score / solo.completed * 100)}%`}</p>
        <p>Рейтинг за раунд <strong className="text-emerald-300">+{solo.sessionPoints}</strong> · серия в раунде <strong>{solo.bestStreak}</strong></p>
        {currentSoloRating && <details className="rounded-xl border border-slate-800 p-3">
          <summary className="cursor-pointer font-semibold">Расширенная статистика · {contestControlLabel(solo.settings)}</summary>
          <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            <p>Рейтинг контроля: <strong>{currentSoloRating.rating}</strong></p>
            <p>Раундов: <strong>{currentSoloRating.rounds}</strong></p>
            <p>Всего верно: <strong>{currentSoloRating.solved} из {currentSoloRating.attempts}</strong></p>
            <p>Точность за всё время: <strong>{currentSoloRating.attempts ? Math.round(currentSoloRating.solved / currentSoloRating.attempts * 100) : 0}%</strong></p>
            <p>Текущая серия: <strong>{currentSoloRating.streak}</strong></p>
            <p>Лучшая серия: <strong>{currentSoloRating.bestStreak}</strong></p>
          </div>
          <div className="mt-3 space-y-1 text-sm">
            {difficulties.map(difficulty => {
              const stats = currentSoloRating.byDifficulty[difficulty];
              return <p key={difficulty}>{difficultyLabels[difficulty]}: <strong>{stats.solved}/{stats.attempts}</strong>
                {stats.attempts > 0 && ` · ${Math.round(stats.solved / stats.attempts * 100)}%`}</p>;
            })}
          </div>
        </details>}
        <button className={primary} type="button" onClick={leave}>Новый раунд</button>
      </> : <>
        {feedback !== undefined && <p role="status">{feedback ? 'Верно' : 'Неверно или пропущено'}</p>}
        <Question key={solo.completed} data={contestQuestion(soloTask)} busy={false} onAnswer={answers => {
          const answeredAt = performance.now();
          if (answeredAt >= solo.until) { setNow(answeredAt); return; }
          const correct = checkContestAnswer(soloTask, answers);
          const nextStreak = correct ? solo.currentStreak + 1 : 0;
          const gained = correct ? soloRatingGain(soloTask.difficulty, nextStreak) : 0;
          const difficulty = soloTask.difficulty;
          setFeedback(correct);
          setSoloRatings(previous => {
            const before = previous[soloControlKey] ?? emptySoloRating();
            const difficultyStats = before.byDifficulty[difficulty];
            return { ...previous, [soloControlKey]: { ...before, rating: before.rating + gained,
              attempts: before.attempts + 1, solved: before.solved + Number(correct), streak: nextStreak,
              bestStreak: Math.max(before.bestStreak, nextStreak),
              byDifficulty: { ...before.byDifficulty, [difficulty]: { attempts: difficultyStats.attempts + 1,
                solved: difficultyStats.solved + Number(correct) } } } };
          });
          setSolo(previous => previous && previous.completed === solo.completed
            ? { ...previous, completed: previous.completed + 1, score: previous.score + Number(correct),
              sessionPoints: previous.sessionPoints + gained, currentStreak: nextStreak,
              bestStreak: Math.max(previous.bestStreak, nextStreak) } : previous);
        }} />
      </>}
    </div>}
    {mode === 'duel' && !room && <>
      {profileError ? <div className={panel}>
        <p role="alert">Сервер профиля временно недоступен.</p>
        <button className={secondary} type="button" onClick={() => setIdentityRetry(value => value + 1)}>Повторить</button>
      </div> : identity === undefined && <p role="status">Загружаем профиль…</p>}
      {identity === false && <div className={panel}>
        <p>Для дуэли нужен аккаунт с подтверждённой почтой.</p>
        <LearningAccount account={null} login={null} returnTo={location.pathname + location.search} />
      </div>}
      {identity && !identity.username && <div className={panel}><h2 className="text-xl font-bold">Имя для соревнований</h2>
        <UsernameForm onSaved={username => setIdentity({ username })} />
      </div>}
      {identity && identity.username && <>
        <form className={panel} onSubmit={event => { event.preventDefault(); void duel({ action: 'create', settings }); }}>
          <h2 className="text-xl font-bold">Создать дуэль</h2>
          <p>У обоих игроков одинаковые задачи и общее время на раунд. Побеждает тот, у кого больше верных ответов. При равном счёте сравнивается время последнего верного ответа.</p>
          {settingsForm}
          <button className={primary} type="submit" disabled={busy}>Создать комнату</button>
        </form>
        <form className={panel} onSubmit={event => { event.preventDefault(); void duel({ action: 'join', code }); }}>
          <h2 className="text-xl font-bold">Войти в комнату</h2>
          <label className="block space-y-1"><span className="block text-sm font-semibold">Код комнаты</span>
            <input className={inputStyle} value={code} required pattern="[0-9A-Fa-f]{10}" maxLength={10}
              onChange={event => setCode(event.target.value.toUpperCase())} />
          </label>
          <button className={primary} type="submit" disabled={busy}>Присоединиться</button>
        </form>
      </>}
    </>}
    {room && <div className={panel}>
      {pollError && <p role="status" className="text-sm text-slate-300">{pollError}</p>}
      {room.status === 'waiting' && <>
        <h2 className="text-xl font-bold">Ждём второго игрока</h2>
        <p>Код комнаты <strong className="font-mono tracking-wider text-sky-300">{room.code}</strong></p>
        <p>Время раунда · {room.settings.minutes} мин</p>
        <div className="flex flex-wrap gap-2">
          <button className={secondary} type="button" onClick={async () => {
            try {
              await navigator.clipboard.writeText(location.origin + contestUrl + '&room=' + room.code);
              setCopied(true);
            } catch { setError('Не удалось скопировать ссылку. Передай код комнаты.'); }
          }}><Copy size={16} aria-hidden="true" />{copied ? 'Ссылка скопирована' : 'Скопировать ссылку'}</button>
          {room.canCancel && <button className={secondary} type="button" disabled={busy}
            onClick={() => { void duel({ action: 'cancel', code: room.code }); }}>Закрыть комнату</button>}
        </div>
      </>}
      {room.status === 'expired' && <p>Комната закрыта.</p>}
      {room.opponent && room.status !== 'expired' && <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-950 p-3">
        {[room.player, room.opponent].map(entry => <p className="min-w-0 break-words" key={entry.name}>
          @{entry.name} <strong className="block text-xl">{entry.score}</strong>
        </p>)}
      </div>}
      {room.status === 'countdown' && <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">{timeForRoom < room.startsAt! ? 'До старта' : 'Загружаем первую задачу…'}</h2>
          <p>Время раунда · {room.settings.minutes} мин</p>
        </div>
        <Clock milliseconds={(timeForRoom < room.startsAt! ? room.startsAt! : room.endsAt!) - timeForRoom} />
      </div>}
      {room.status === 'active' && <>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold">{room.question ? `Задача ${room.player.played + 1} из ${room.count}` : 'Все задачи пройдены'}</h2>
          <Clock milliseconds={room.endsAt! - timeForRoom} />
        </div>
        {feedback !== undefined && <p role="status">{feedback ? 'Верно' : 'Неверно или пропущено'}</p>}
        {room.question && timeForRoom < room.endsAt! ? <Question key={room.code + room.player.played} data={room.question} busy={busy}
          onAnswer={answers => { void duel({ action: 'answer', code: room.code, index: room.player.played, answers }); }} />
          : <p>{room.question ? 'Время вышло. Подводим итоги…' : 'Ждём соперника или окончания таймера.'}</p>}
      </>}
      {room.status === 'finished' && <>
        <h2 className="flex items-center gap-2 text-xl font-bold"><Trophy size={21} aria-hidden="true" />
          {room.result === 1 ? 'Победа' : room.result === -1 ? 'Соперник победил' : 'Ничья'}
        </h2>
        {room.rating && <p>Рейтинг контроля: ты <strong className="tabular-nums">{room.rating.rating}</strong>
          {' '}<span className="tabular-nums">({room.rating.change > 0 ? '+' : ''}{room.rating.change})</span>
          {typeof room.rating.opponentRating === 'number' && <> · соперник <strong className="tabular-nums">{room.rating.opponentRating}</strong>
            {' '}<span className="tabular-nums">({room.rating.opponentChange! > 0 ? '+' : ''}{room.rating.opponentChange})</span></>}</p>}
        <p className="text-sm text-slate-400">Контроль · {contestControlLabel(room.settings)}</p>
        {room.opponent && <details className="rounded-xl border border-slate-800 p-3">
          <summary className="cursor-pointer font-semibold">Расширенная статистика дуэли</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {[{ label: 'Ты', standing: room.player }, { label: 'Соперник', standing: room.opponent }].map(({ label, standing }) => {
              if (!standing) return null;
              return <div className="rounded-lg bg-slate-950 p-3" key={label}>
                <p className="font-semibold">{label}</p>
                <p>Верных ответов: <strong>{standing.score}</strong></p>
                <p>Решено задач: <strong>{standing.played} из {room.count}</strong></p>
                <p>Точность: <strong>{standing.played ? Math.round(standing.score / standing.played * 100) : 0}%</strong></p>
              </div>;
            })}
          </div>
          <p className="mt-3 text-sm text-slate-400">Рейтинг считается отдельно для каждого сочетания класса, типа задач, сложности и времени. Победа над игроком с более высоким рейтингом даёт больше очков.</p>
        </details>}
        <div className="flex flex-wrap gap-2">
          <button className={primary} type="button" onClick={leave}>К режимам</button>
          <button className={secondary} type="button" onClick={() => { leave(); setMode('rating'); }}>Таблица лидеров</button>
        </div>
      </>}
    </div>}
  </section>;
}
