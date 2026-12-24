import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Clock3, Copy, Crown, Swords, Trophy } from 'lucide-react';
import { PRACTICE_TOPICS, type PracticeTask } from '../data/practiceTaskBank';
import { literaturePracticeTasks, loadPracticeLiterature } from '../data/practiceSelections';
import { checkContestAnswer, contestControlKey, contestControlLabel, contestQuestion, contestTasks, contestTimeControls, defaultContestMinutes, noTimedContestTasks, readContestSettings,
  type ContestQuestion, type ContestSettings } from '../utils/contest';
import { AccountRequestError, isPublicProfile, readAccountJson } from '../utils/accountRequest';
import LearningAccount from './LearningAccount';
import UsernameForm from './UsernameForm';
import { inputStyle, primary, secondary } from './LearningActivities';
import ConfirmDialog from './ConfirmDialog';
import { studyAddress } from '../utils/pageAddress';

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
type Difficulty = PracticeTask['difficulty'];
type RoundAnswer = { difficulty: Difficulty; correct: boolean; seconds: number };
type RoundRecord = { at: number; points: number; score: number; completed: number; bestStreak: number };
type Solo = { bank: PracticeTask[]; tasks: PracticeTask[]; until: number; startedAt: number; questionStartedAt: number; completed: number; score: number;
  settings: ContestSettings; sessionPoints: number; currentStreak: number; bestStreak: number; history: RoundAnswer[]; recorded: boolean };
type Mode = 'solo' | 'duel' | 'rating';
type Leader = { username: string; rating: number; games: number; wins: number; draws: number; losses: number };
type Leaderboard = { leaders: Leader[]; me: Leader | null };
type SoloDifficultyStats = Record<Difficulty, { attempts: number; solved: number }>;
type SoloRatingStats = { rating: number; attempts: number; solved: number; streak: number; bestStreak: number; rounds: number;
  byDifficulty: SoloDifficultyStats; history: RoundRecord[] };
type Feedback = { correct: boolean; at: number };

const modeLabels = { solo: 'Соло', duel: 'Дуэль', rating: 'Рейтинг' };
const panel = 'space-y-4 rounded-xl border border-slate-800/80 bg-slate-900/60 p-4 sm:p-5';
const statLabel = 'text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500';
const initialSettings: ContestSettings = { grade: 8, type: 'all', level: 'all', minutes: defaultContestMinutes };
const storageKey = 'phyzix_contest_settings';
const soloRatingsStorageKey = 'phyzix_solo_ratings_v1';
const difficulties: Difficulty[] = ['easy', 'medium', 'hard', 'olympiad'];
const difficultyLabels: Record<Difficulty, string> = { easy: 'Лёгкие', medium: 'Средние', hard: 'Сложные', olympiad: 'Олимпиадные' };
const difficultyTones: Record<Difficulty, string> = { easy: 'bg-emerald-400', medium: 'bg-sky-400', hard: 'bg-amber-400', olympiad: 'bg-fuchsia-400' };
const baseSoloPoints: Record<Difficulty, number> = { easy: 5, medium: 10, hard: 20, olympiad: 30 };
const contestUrl = studyAddress('contest');
const invitedRoom = () => new URLSearchParams(window.location.search).get('room')?.toUpperCase() ?? '';
const FEEDBACK_MS = 1800;

function emptySoloRating(): SoloRatingStats {
  return { rating: 1000, attempts: 0, solved: 0, streak: 0, bestStreak: 0, rounds: 0, history: [],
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
      const history = Array.isArray(value?.history) ? value.history.filter(entry => entry && typeof entry === 'object').map(entry => ({
        at: Number(entry.at) || 0, points: Math.max(0, Number(entry.points) || 0), score: Math.max(0, Number(entry.score) || 0),
        completed: Math.max(0, Number(entry.completed) || 0), bestStreak: Math.max(0, Number(entry.bestStreak) || 0),
      })).slice(-20) : [];
      return [key, { ...base, rating: Number.isFinite(rating) ? Math.max(0, rating) : base.rating,
        attempts: Math.max(0, Number(value?.attempts) || 0), solved: Math.max(0, Number(value?.solved) || 0),
        streak: Math.max(0, Number(value?.streak) || 0), bestStreak: Math.max(0, Number(value?.bestStreak) || 0),
        rounds: Math.max(0, Number(value?.rounds) || 0), byDifficulty, history }];
    }));
  } catch { return {}; }
}

function soloRatingGain(difficulty: Difficulty, streak: number) {
  const streakBonus = streak === 3 ? 5 : streak === 5 ? 10 : streak === 10 ? 20 : 0;
  return baseSoloPoints[difficulty] + streakBonus;
}

function freshContestTasks(solo: Solo) {
  const recent = new Set(solo.tasks.slice(-40).map(task => task.id));
  const fresh = contestTasks(solo.bank, solo.settings).filter(task => !recent.has(task.id));
  return fresh.length ? fresh : contestTasks(solo.bank, solo.settings);
}

function Ring({ value, size = 84, tone = 'sky', caption }: { value: number; size?: number; tone?: 'sky' | 'emerald' | 'amber'; caption?: string }) {
  const stroke = 6;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, value));
  const color = tone === 'emerald' ? 'stroke-emerald-400' : tone === 'amber' ? 'stroke-amber-400' : 'stroke-sky-400';
  return <div className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }}>
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-slate-800" />
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} strokeLinecap="round"
        className={`${color} contest-ring`} style={{ strokeDasharray: circumference, strokeDashoffset: circumference * (1 - clamped) }} />
    </svg>
    <span className="absolute text-center leading-tight">
      <strong className="block text-lg font-bold tabular-nums text-white">{Math.round(clamped * 100)}%</strong>
      {caption && <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">{caption}</span>}
    </span>
  </div>;
}

function Meter({ value, tone = 'bg-sky-400' }: { value: number; tone?: string }) {
  const width = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return <span className="block h-1.5 overflow-hidden rounded-full bg-slate-800" aria-hidden="true">
    <span className={`contest-meter block h-full rounded-full ${tone}`} style={{ width: `${width}%` }} />
  </span>;
}

function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return <div className="min-w-0">
    <p className={statLabel}>{label}</p>
    <p className="mt-0.5 text-lg font-semibold tabular-nums text-white">{value}
      {hint && <span className="ml-1 text-xs font-normal text-slate-500">{hint}</span>}</p>
  </div>;
}

function AnswerRhythm({ history }: { history: RoundAnswer[] }) {
  const recent = history.slice(-28);
  const longest = Math.max(4, ...recent.map(answer => answer.seconds));
  return <div className="flex h-11 items-end gap-1">
    {recent.map((answer, index) => <span key={index}
      className={`contest-bar min-w-[3px] max-w-[10px] flex-1 rounded-sm ${answer.correct ? 'bg-emerald-400' : 'bg-rose-400/70'}`}
      style={{ height: `${Math.max(12, Math.round(Math.min(1, answer.seconds / longest) * 100))}%`, animationDelay: `${index * 14}ms` }}
      title={`${answer.correct ? 'Верно' : 'Неверно'} · ${formatSeconds(answer.seconds)} · ${difficultyLabels[answer.difficulty]}`} />)}
  </div>;
}

function RoundTrend({ history }: { history: RoundRecord[] }) {
  const recent = history.slice(-12);
  const top = Math.max(10, ...recent.map(round => round.points));
  return <div className="flex h-12 items-end gap-1.5">
    {recent.map((round, index) => <span key={round.at + '-' + index}
      className="contest-bar min-w-[4px] flex-1 rounded-sm bg-sky-400/80"
      style={{ height: `${Math.max(14, Math.round(round.points / top * 100))}%`, animationDelay: `${index * 18}ms` }}
      title={`${round.score} из ${round.completed} · +${round.points}`} />)}
  </div>;
}

function formatSeconds(seconds: number) {
  const total = Math.max(0, Math.round(seconds));
  return total < 60 ? `${total} с` : `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

function RoundStats({ solo, stats }: { solo: Solo; stats: SoloRatingStats }) {
  const accuracy = solo.completed ? solo.score / solo.completed : 0;
  const averageSeconds = solo.history.length ? solo.history.reduce((total, answer) => total + answer.seconds, 0) / solo.history.length : 0;
  const allAccuracy = stats.attempts ? stats.solved / stats.attempts : 0;
  const roundByDifficulty: SoloDifficultyStats = { easy: { attempts: 0, solved: 0 }, medium: { attempts: 0, solved: 0 },
    hard: { attempts: 0, solved: 0 }, olympiad: { attempts: 0, solved: 0 } };
  for (const answer of solo.history) {
    roundByDifficulty[answer.difficulty].attempts++;
    if (answer.correct) roundByDifficulty[answer.difficulty].solved++;
  }
  return <div className="space-y-4 rounded-xl border border-slate-800/80 bg-slate-950/50 p-4">
    <div className="flex flex-wrap items-center gap-5">
      <Ring value={accuracy} tone={accuracy >= 0.6 ? 'emerald' : 'sky'} caption="точность" />
      <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
        <Metric label="Верных" value={`${solo.score} / ${solo.completed}`} />
        <Metric label="Очки" value={`+${solo.sessionPoints}`} />
        <Metric label="Среднее время" value={formatSeconds(averageSeconds)} />
        <Metric label="Лучшая серия" value={String(solo.bestStreak)} />
      </div>
    </div>
    {solo.history.length > 0 && <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <p className={statLabel}>Ритм ответов</p>
        <p className="text-[11px] text-slate-500">высота — время на задачу</p>
      </div>
      <AnswerRhythm history={solo.history} />
    </div>}
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2.5">
        <p className={statLabel}>По сложности за раунд</p>
        {difficulties.map(difficulty => {
          const item = roundByDifficulty[difficulty];
          return <div className="space-y-1" key={difficulty}>
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="text-slate-300">{difficultyLabels[difficulty]}</span>
              <span className="tabular-nums text-slate-500">{item.solved}/{item.attempts}</span>
            </div>
            <Meter value={item.attempts ? item.solved / item.attempts : 0} tone={difficultyTones[difficulty]} />
          </div>;
        })}
      </div>
      <div className="space-y-2.5">
        <p className={statLabel}>Динамика раундов</p>
        {stats.history.length > 0
          ? <RoundTrend history={stats.history} />
          : <p className="text-xs text-slate-500">Это первый завершённый раунд в данном контроле.</p>}
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-slate-400">
          <p>Рейтинг <strong className="tabular-nums text-sky-300">{stats.rating}</strong></p>
          <p>Раундов <strong className="tabular-nums text-slate-200">{stats.rounds}</strong></p>
          <p>Точность за всё <strong className="tabular-nums text-slate-200">{Math.round(allAccuracy * 100)}%</strong></p>
          <p>Серия <strong className="tabular-nums text-slate-200">{stats.streak}</strong> · рекорд <strong className="tabular-nums text-slate-200">{stats.bestStreak}</strong></p>
        </div>
      </div>
    </div>
  </div>;
}

function DuelStats({ room }: { room: Room }) {
  if (!room.opponent) return null;
  const rows = [{ label: 'Ты', standing: room.player, tone: 'sky' as const }, { label: 'Соперник', standing: room.opponent, tone: 'amber' as const }];
  return <div className="grid gap-3 rounded-xl border border-slate-800/80 bg-slate-950/50 p-4 sm:grid-cols-2">
    {rows.map(({ label, standing, tone }) => {
      const accuracy = standing.played ? standing.score / standing.played : 0;
      return <div className="flex items-center gap-3" key={label}>
        <Ring value={accuracy} size={64} tone={tone} caption="точность" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="truncate text-sm font-semibold text-slate-200">@{standing.name} <span className="font-normal text-slate-500">· {label}</span></p>
          <p className="text-sm text-slate-300">Верных <strong className="tabular-nums text-white">{standing.score}</strong>
            <span className="text-slate-500"> / {standing.played}</span></p>
          <Meter value={accuracy} tone={tone === 'sky' ? 'bg-sky-400' : 'bg-amber-400'} />
        </div>
      </div>;
    })}
  </div>;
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
      .then(data => { if (!controller.signal.aborted) { setBoard(data); setUnavailable(false); } })
      .catch(() => { if (!controller.signal.aborted) setUnavailable(true); });
    return () => controller.abort();
  }, [attempt, settings]);
  return <section className={panel} aria-labelledby="duel-leaderboard">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 id="duel-leaderboard" className="text-lg font-bold">Рейтинг контроля</h2>
      <p className="text-xs text-slate-500">{contestControlLabel(settings)}</p>
    </div>
    {unavailable ? <div className="space-y-2">
      <p role="alert">Рейтинг временно недоступен.</p>
      <button type="button" className={secondary} onClick={() => { setUnavailable(false); setAttempt(value => value + 1); }}>Повторить</button>
    </div> : !board ? <p role="status" className="text-sm text-slate-400">Загружаем рейтинг…</p> : <>
      {board.me && <p className="rounded-lg bg-slate-950/70 px-3 py-2 text-sm">Твой рейтинг <strong className="text-sky-300 tabular-nums">{board.me.rating}</strong>
        <span className="text-slate-500"> · матчей {board.me.games} · победы/ничьи/поражения {board.me.wins}/{board.me.draws}/{board.me.losses}</span></p>}
      {board.leaders.length === 0 ? <p className="text-sm text-slate-400">Пока нет рейтинговых результатов.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[30rem] text-left text-sm">
        <caption className="sr-only">Лучшие игроки в дуэлях</caption>
        <thead className="text-xs uppercase tracking-wider text-slate-500"><tr>
          <th scope="col" className="py-2 pr-3 font-medium">#</th><th scope="col" className="font-medium">Игрок</th>
          <th scope="col" className="text-right font-medium">Рейтинг</th><th scope="col" className="pl-3 text-right font-medium">Матчи</th>
          <th scope="col" className="pl-3 text-right font-medium">В</th><th scope="col" className="pl-3 text-right font-medium">Н</th><th scope="col" className="pl-3 text-right font-medium">П</th>
        </tr></thead>
        <tbody>{board.leaders.map(({ username, rating, games, wins, draws, losses }, index) => <tr key={username} className="border-t border-slate-800/70">
          <td className="py-2 pr-3 tabular-nums text-slate-500">{index + 1}</td><th scope="row" className="break-all font-medium">@{username}</th>
          <td className="text-right font-semibold tabular-nums">{rating}</td><td className="pl-3 text-right tabular-nums">{games}</td>
          <td className="pl-3 text-right tabular-nums">{wins}</td><td className="pl-3 text-right tabular-nums">{draws}</td><td className="pl-3 text-right tabular-nums">{losses}</td>
        </tr>)}</tbody>
      </table></div>}
    </>}
  </section>;
}

function Settings({ value, onChange }: { value: ContestSettings; onChange: (value: ContestSettings) => void }) {
  return <div className="grid gap-3 sm:grid-cols-3">
    <label className="space-y-1"><span className="block text-sm font-semibold">Класс</span>
      <select className={inputStyle} value={value.grade} onChange={event => onChange({ ...value, grade: Number(event.target.value) })}>
        {[7, 8, 9, 10, 11].map(grade => <option value={grade} key={grade}>{grade} класс</option>)}
      </select>
    </label>
    <label className="space-y-1"><span className="block text-sm font-semibold">Тип задач</span>
      <select className={inputStyle} value={value.type} onChange={event => onChange({ ...value, type: event.target.value as ContestSettings['type'] })}>
        <option value="all">Смешанный</option><option value="qualitative">На понимание</option><option value="quantitative">Расчётные</option>
      </select>
    </label>
    <label className="space-y-1"><span className="block text-sm font-semibold">Сложность</span>
      <select className={inputStyle} value={value.level} onChange={event => onChange({ ...value, level: event.target.value as ContestSettings['level'] })}>
        <option value="all">Любая</option><option value="easy">Лёгкая</option><option value="medium">Средняя</option><option value="hard">Сложная</option>
      </select>
    </label>
    <fieldset className="min-w-0 space-y-1 sm:col-span-3">
      <legend className="text-sm font-semibold">Контроль времени</legend>
      <div className="flex flex-wrap gap-2 pt-1">
        {contestTimeControls.map(minutes => <button key={minutes} type="button"
          className={(value.minutes === minutes ? primary : secondary) + ' px-3 py-1.5 text-sm'} aria-pressed={value.minutes === minutes}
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
  return <span role="timer" aria-label="Оставшееся время" className="inline-flex items-center gap-1.5 font-mono text-lg font-bold tabular-nums text-sky-300">
    <Clock3 size={17} aria-hidden="true" />{formatted}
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
      {data.fields.map(({ label, unit, choices }, index) => choices?.length ? (
        <fieldset className="min-w-0 space-y-2" key={index}>
          <legend className="block text-sm font-semibold">{label === 'Выберите ответ' ? 'Ответ' : label}{unit && ` · ${unit}`}</legend>
          <div className="space-y-2">
            {choices.map((choice, choiceIndex) => <label key={`${choiceIndex}-${choice}`}
              className={'flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 text-sm transition-colors '
                + (values[index] === choice
                  ? 'border-sky-500 bg-sky-500/10 text-white'
                  : 'border-slate-700 bg-slate-950 text-slate-200 hover:border-slate-500')}>
              <input type="radio" name={`contest-answer-${index}`} value={choice} checked={values[index] === choice} disabled={busy}
                className="mt-0.5 size-4 shrink-0 accent-sky-500"
                onChange={() => setValues(previous => previous.map((value, position) => position === index ? choice : value))} />
              <span>{choice}</span>
            </label>)}
          </div>
        </fieldset>
      ) : <label className="space-y-1" key={index}>
        <span className="block text-sm font-semibold">{label === 'Выберите ответ' ? 'Ответ' : label}{unit && ` · ${unit}`}</span>
        <input className={inputStyle} maxLength={700} required value={values[index]} disabled={busy}
          onChange={event => setValues(previous => previous.map((value, position) => position === index ? event.target.value : value))} />
      </label>)}
    </div>
    <div className="flex flex-wrap gap-2">
      <button className={primary} type="submit" disabled={busy || values.some(value => !value.trim())}>Ответить</button>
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
  const [leaveConfirm, setLeaveConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pollError, setPollError] = useState('');
  const [feedback, setFeedback] = useState<Feedback>();
  const [identity, setIdentity] = useState<{ username: string | null } | false>();
  const [identityRetry, setIdentityRetry] = useState(0);
  const [profileError, setProfileError] = useState(false);
  const requestOrder = useRef(0);
  const pending = useRef(false);
  const soloLock = useRef(false);
  useEffect(() => () => { requestOrder.current++; }, []);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(settings)); } catch {}
  }, [settings]);

  useEffect(() => {
    try { localStorage.setItem(soloRatingsStorageKey, JSON.stringify(soloRatings)); } catch {}
  }, [soloRatings]);

  useEffect(() => {
    soloLock.current = false;
  }, [solo?.completed]);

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

  const soloActive = Boolean(solo) && now < solo!.until;
  useEffect(() => {
    if (!room && !soloActive) return;
    const timer = window.setInterval(() => setNow(performance.now()), 100);
    return () => window.clearInterval(timer);
  }, [room?.code, soloActive]);

  function applyRoom(incoming: Omit<Room, 'clockOffset'>, requestStarted: number, replyReceived: number) {
    const clockOffset = incoming.now - (requestStarted + replyReceived) / 2;
    const clientNow = performance.now();
    setNow(clientNow);
    setRoom(previous => previous?.code === incoming.code && incoming.now < previous.now ? previous
      : { ...incoming, clockOffset });
    if (typeof incoming.correct === 'boolean') setFeedback({ correct: incoming.correct, at: clientNow });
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
    const timer = window.setInterval(() => void refresh(), refreshMs);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [room?.code, room?.status]);

  function recordSoloRound(round: Solo) {
    if (round.recorded || round.history.length === 0) return;
    const controlKey = contestControlKey(round.settings);
    const record: RoundRecord = { at: Date.now(), points: round.sessionPoints, score: round.score, completed: round.completed, bestStreak: round.bestStreak };
    setSoloRatings(previous => {
      const before = previous[controlKey] ?? emptySoloRating();
      return { ...previous, [controlKey]: { ...before, rounds: before.rounds + 1, history: [...before.history, record].slice(-20) } };
    });
    setSolo(previous => previous && !previous.recorded ? { ...previous, recorded: true } : previous);
  }

  function leave() {
    requestOrder.current++;
    setSolo(undefined);
    setRoom(undefined);
    setFeedback(undefined);
    setError('');
    setPollError('');
    setCopied(false);
    setLeaveConfirm(false);
    soloLock.current = false;
    if (invitedRoom()) history.replaceState(null, '', contestUrl);
  }

  function leaveSolo() {
    if (!solo) { leave(); return; }
    const hasAnswers = solo.history.length > 0 && !solo.recorded;
    if (!soloFinished && hasAnswers) { setLeaveConfirm(true); return; }
    recordSoloRound(solo);
    leave();
  }

  function confirmLeaveSolo() {
    setLeaveConfirm(false);
    if (solo) recordSoloRound(solo);
    leave();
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
      const bank = topics.flatMap(topic => literaturePracticeTasks(topic.id));
      const tasks = contestTasks(bank, selected);
      if (!tasks.length) {
        setError(noTimedContestTasks);
        return;
      }
      const started = performance.now();
      const controlKey = contestControlKey(selected);
      setSoloRatings(previous => ({ ...previous, [controlKey]: { ...(previous[controlKey] ?? emptySoloRating()), streak: 0 } }));
      setNow(started);
      setFeedback(undefined);
      soloLock.current = false;
      setSolo({ bank, tasks, until: started + selected.minutes * 60_000, startedAt: started, questionStartedAt: started,
        completed: 0, score: 0, settings: selected, sessionPoints: 0, currentStreak: 0, bestStreak: 0, history: [], recorded: false });
    } catch (reason) {
      setError(reason instanceof Error && reason.message.startsWith('Выбери') ? reason.message : 'Не удалось загрузить задачи. Проверь соединение.');
    } finally { setBusy(false); }
  }

  const soloTask = solo?.tasks[solo.completed];
  const soloFinished = !!solo && (!soloTask || now >= solo.until);
  const soloControlKey = solo ? contestControlKey(solo.settings) : '';
  const currentSoloRating = solo ? soloRatings[soloControlKey] ?? emptySoloRating() : null;

  useEffect(() => {
    if (!solo || !soloFinished || solo.recorded) return;
    recordSoloRound(solo);
  }, [soloFinished, solo?.recorded, solo?.history.length]);

  function answerSolo(answers: string[]) {
    if (!solo || !soloTask || soloLock.current) return;
    const answeredAt = performance.now();
    if (answeredAt >= solo.until) { setNow(answeredAt); return; }
    soloLock.current = true;
    const correct = checkContestAnswer(soloTask, answers);
    const nextStreak = correct ? solo.currentStreak + 1 : 0;
    const gained = correct ? soloRatingGain(soloTask.difficulty, nextStreak) : 0;
    const difficulty = soloTask.difficulty;
    const seconds = Math.max(0, Math.min(solo.settings.minutes * 60, (answeredAt - solo.questionStartedAt) / 1000));
    setNow(answeredAt);
    setFeedback({ correct, at: answeredAt });
    setSoloRatings(previous => {
      const before = previous[soloControlKey] ?? emptySoloRating();
      const difficultyStats = before.byDifficulty[difficulty];
      return { ...previous, [soloControlKey]: { ...before, rating: before.rating + gained,
        attempts: before.attempts + 1, solved: before.solved + Number(correct), streak: nextStreak,
        bestStreak: Math.max(before.bestStreak, nextStreak),
        byDifficulty: { ...before.byDifficulty, [difficulty]: { attempts: difficultyStats.attempts + 1,
          solved: difficultyStats.solved + Number(correct) } } } };
    });
    setSolo(previous => {
      if (!previous || previous.completed !== solo.completed) return previous;
      const completed = previous.completed + 1;
      const tasks = completed >= previous.tasks.length ? [...previous.tasks, ...freshContestTasks(previous)] : previous.tasks;
      return { ...previous, tasks, completed, score: previous.score + Number(correct),
        sessionPoints: previous.sessionPoints + gained, currentStreak: nextStreak,
        bestStreak: Math.max(previous.bestStreak, nextStreak),
        history: [...previous.history, { difficulty, correct, seconds }], questionStartedAt: answeredAt };
    });
  }

  const timeForRoom = room ? now + room.clockOffset : now;
  const feedbackVisible = feedback && now - feedback.at < FEEDBACK_MS;
  const feedbackText = feedbackVisible && <p role="status" className={`text-sm font-semibold ${feedback!.correct ? 'text-emerald-300' : 'text-rose-300'}`}>
    {feedback!.correct ? 'Верно' : 'Неверно или пропущено'}
  </p>;
  const settingsForm = <Settings value={settings} onChange={setSettings} />;

  return <section className={(solo || room ? 'mx-auto max-w-3xl' : 'mx-auto max-w-5xl lg:max-w-none') + ' space-y-4'} aria-labelledby="contest-title">
    {solo || room ? <div className="flex flex-wrap items-center gap-3">
      <button className={secondary + ' inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-2 text-sm'} type="button" disabled={busy} onClick={() => { if (solo) leaveSolo(); else leave(); }}>
        <ArrowLeft className="size-4" aria-hidden="true" />К режимам
      </button>
      <h1 id="contest-title" className="text-2xl font-bold text-white">Соревнования</h1>
    </div> : <>
      <button type="button" onClick={onBack}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-700 px-3 text-sm font-semibold text-sky-300 hover:border-sky-500 focus-visible:outline-sky-400">
        <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />В главное меню
      </button>
      <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-6">
        <p className="flex items-center gap-2 text-sm font-semibold text-sky-300">
          <Trophy className="size-5" aria-hidden="true" />Раздел 05 · Соревнования
        </p>
        <h1 id="contest-title" className="text-2xl font-bold text-white sm:text-3xl">Соревнования</h1>
        <p className="text-base text-slate-300">Сразись на время в соло-режиме, вызови друга на онлайн-дуэль или поднимись в общей таблице лидеров.</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Режим соревнования">
          {(['solo', 'duel', 'rating'] as const).map(item => <button key={item} type="button" aria-pressed={mode === item}
            disabled={busy} onClick={() => { setError(''); setMode(item); }}
            className={'inline-flex min-h-11 items-center gap-2 rounded-xl border px-3 text-sm font-semibold ' +
              (mode === item ? 'border-sky-400 bg-sky-500/20 text-sky-300' : 'border-slate-700 text-slate-300 hover:border-sky-500')}>
            {item === 'solo' ? <Clock3 className="size-4" aria-hidden="true" /> : item === 'duel' ? <Swords className="size-4" aria-hidden="true" /> : <Crown className="size-4" aria-hidden="true" />}
            {modeLabels[item]}
          </button>)}
        </div>
      </section>
    </>}
    {mode === 'rating' && <>
      <div className={panel}><h2 className="text-lg font-bold">Настройки контроля</h2>{settingsForm}</div>
      <DuelLeaderboard settings={settings} />
    </>}
    {error && <p role="alert" className="rounded-xl border border-amber-500/50 p-3 text-slate-200">{error}</p>}
    {mode === 'solo' && !solo && <form className={panel} onSubmit={startSolo}>
      <h2 className="text-lg font-bold">Соло на время</h2>
      <p className="text-sm text-slate-400">Задачи не заканчиваются, пока идёт время. За верный ответ — очки и рейтинг, за серию — бонус.</p>
      {settingsForm}
      <button className={primary} type="submit" disabled={busy}>{busy ? 'Загружаем задачи…' : 'Начать'}</button>
    </form>}
    {solo && <div className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">{soloFinished ? 'Результат' : `Задача ${solo.completed + 1}`}</h2>
        {!soloFinished && <Clock milliseconds={solo.until - now} />}
      </div>
      {!soloFinished && <div className="flex flex-wrap items-center gap-x-5 gap-y-1 rounded-lg bg-slate-950/70 px-3 py-2 text-sm text-slate-300">
        <span>Рейтинг <strong className="tabular-nums text-sky-300">{currentSoloRating?.rating ?? 1000}</strong></span>
        <span>Раунд <strong className="tabular-nums text-emerald-300">+{solo.sessionPoints}</strong></span>
        <span>Серия <strong className="tabular-nums">{solo.currentStreak}</strong></span>
        <span>Точность <strong className="tabular-nums">{solo.completed ? Math.round(solo.score / solo.completed * 100) : 0}%</strong></span>
      </div>}
      {soloFinished || !soloTask ? <>
        {currentSoloRating && <RoundStats solo={solo} stats={currentSoloRating} />}
        <div className="flex flex-wrap gap-2">
          <button className={primary} type="button" onClick={leave}>Новый раунд</button>
          <button className={secondary} type="button" onClick={() => { leave(); setMode('rating'); }}>Таблица лидеров</button>
        </div>
      </> : <>
        {feedbackText}
        <Question key={solo.completed} data={contestQuestion(soloTask)} busy={false} onAnswer={answerSolo} />
      </>}
    </div>}
    {mode === 'duel' && !room && <>
      {profileError ? <div className={panel}>
        <p role="alert">Сервер профиля временно недоступен.</p>
        <button className={secondary} type="button" onClick={() => setIdentityRetry(value => value + 1)}>Повторить</button>
      </div> : identity === undefined && <p role="status" className="text-sm text-slate-400">Загружаем профиль…</p>}
      {identity === false && <div className={panel}>
        <p>Для дуэли нужен аккаунт с подтверждённой почтой.</p>
        <LearningAccount account={null} login={null} returnTo={location.pathname + location.search} />
      </div>}
      {identity && !identity.username && <div className={panel}><h2 className="text-lg font-bold">Имя для соревнований</h2>
        <UsernameForm onSaved={username => setIdentity({ username })} />
      </div>}
      {identity && identity.username && <>
        <form className={panel} onSubmit={event => { event.preventDefault(); void duel({ action: 'create', settings }); }}>
          <h2 className="text-lg font-bold">Создать дуэль</h2>
          <p className="text-sm text-slate-400">Одинаковые задачи и общее время. Побеждает тот, у кого больше верных ответов; при равенстве — кто ответил верно раньше.</p>
          {settingsForm}
          <button className={primary} type="submit" disabled={busy}>Создать комнату</button>
        </form>
        <form className={panel} onSubmit={event => { event.preventDefault(); void duel({ action: 'join', code }); }}>
          <h2 className="text-lg font-bold">Войти в комнату</h2>
          <label className="block space-y-1"><span className="block text-sm font-semibold">Код комнаты</span>
            <input className={inputStyle + ' font-mono tracking-wider'} value={code} required pattern="[0-9A-Fa-f]{10}" maxLength={10}
              onChange={event => setCode(event.target.value.toUpperCase())} />
          </label>
          <button className={primary} type="submit" disabled={busy}>Присоединиться</button>
        </form>
      </>}
    </>}
    {room && <div className={panel}>
      {pollError && <p role="status" className="text-sm text-slate-300">{pollError}</p>}
      {room.status === 'waiting' && <>
        <h2 className="text-lg font-bold">Ждём второго игрока</h2>
        <p className="text-sm text-slate-400">Код комнаты</p>
        <p className="font-mono text-2xl font-bold tracking-[0.2em] text-sky-300">{room.code}</p>
        <p className="text-sm text-slate-400">Раунд · {room.settings.minutes} мин · {room.count} задач в наборе</p>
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
      {room.opponent && room.status !== 'expired' && room.status !== 'finished' && <div className="flex items-center justify-between gap-3 rounded-lg bg-slate-950/70 px-3 py-2 text-sm">
        <span className="min-w-0 truncate">@{room.player.name} <strong className="ml-1 tabular-nums text-white">{room.player.score}</strong></span>
        <span className="text-xs text-slate-500">счёт</span>
        <span className="min-w-0 truncate text-right"><strong className="mr-1 tabular-nums text-white">{room.opponent.score}</strong> @{room.opponent.name}</span>
      </div>}
      {room.status === 'countdown' && <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">{timeForRoom < room.startsAt! ? 'До старта' : 'Загружаем первую задачу…'}</h2>
          <p className="text-sm text-slate-400">Раунд · {room.settings.minutes} мин</p>
        </div>
        <Clock milliseconds={(timeForRoom < room.startsAt! ? room.startsAt! : room.endsAt!) - timeForRoom} />
      </div>}
      {room.status === 'active' && <>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">{room.question ? `Задача ${room.player.played + 1}` : 'Все задачи набора пройдены'}</h2>
          <Clock milliseconds={room.endsAt! - timeForRoom} />
        </div>
        {feedbackText}
        {room.question && timeForRoom < room.endsAt! ? <Question key={room.code + room.player.played} data={room.question} busy={busy}
          onAnswer={answers => { void duel({ action: 'answer', code: room.code, index: room.player.played, answers }); }} />
          : <p className="text-sm text-slate-400">{room.question ? 'Время вышло. Подводим итоги…' : 'Ждём соперника или окончания таймера.'}</p>}
      </>}
      {room.status === 'finished' && <>
        <h2 className="flex items-center gap-2 text-xl font-bold"><Trophy size={20} aria-hidden="true" className="text-amber-300" />
          {room.result === 1 ? 'Победа' : room.result === -1 ? 'Соперник победил' : 'Ничья'}
        </h2>
        {room.rating && <p className="text-sm text-slate-300">Рейтинг <strong className="tabular-nums text-white">{room.rating.rating}</strong>
          {' '}<span className={`tabular-nums ${room.rating.change >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>({room.rating.change > 0 ? '+' : ''}{room.rating.change})</span>
          {typeof room.rating.opponentRating === 'number' && <span className="text-slate-500"> · соперник {room.rating.opponentRating} ({room.rating.opponentChange! > 0 ? '+' : ''}{room.rating.opponentChange})</span>}</p>}
        <DuelStats room={room} />
        <p className="text-xs text-slate-500">Контроль · {contestControlLabel(room.settings)}</p>
        <div className="flex flex-wrap gap-2">
          <button className={primary} type="button" onClick={leave}>К режимам</button>
          <button className={secondary} type="button" onClick={() => { leave(); setMode('rating'); }}>Таблица лидеров</button>
        </div>
      </>}
    </div>}
    <ConfirmDialog open={leaveConfirm} title="Выйти из раунда?"
      message="Ответы уже даны — попытка будет засчитана." confirmLabel="Выйти" cancelLabel="Остаться"
      onConfirm={confirmLeaveSolo} onCancel={() => setLeaveConfirm(false)} />
  </section>;
}
