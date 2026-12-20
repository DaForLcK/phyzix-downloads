import { useScrollReveal } from '../hooks/useScrollReveal';
import { restoreTutorHistory, saveTutorHistory, tutorMessageContent, type TutorMessage } from '../utils/tutorHistory';
import { copyText } from '../utils/clipboard';
import { readChatStream } from '../utils/chatStream';
import { findPracticeTask, literaturePracticeTasks, loadPracticeTask } from '../data/practiceSelections';
import { practiceTheoryLink, recommendPracticeTask, type PracticeTutorHint } from '../utils/practiceTutor';
import { readVerifiedPracticeTasks } from '../utils/progress';
import { studyAddress } from '../utils/pageAddress';
import type { PracticePerspective } from '../data/practiceEditions';
import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Bot,
  User,
  Volume2,
  VolumeX,
  Copy,
  Check,
  RotateCcw,
  Shield,
  Car,
  Activity,
  Home,
} from 'lucide-react';
import { PRESET_PROMPTS } from '../data/curriculumData';
import ConfirmDialog from './ConfirmDialog';

export interface ChatMessage extends TutorMessage {
  image?: {
    mimeType: string;
    data: string;
    previewUrl?: string;
  };
}

interface AITutorProps {
  currentGrade: number;
  onSelectGrade?: (grade: number) => void;
  initialPrompt?: string;
  initialHints?: PracticeTutorHint[];
  onClearInitialPrompt?: () => void;
}

const PERSPECTIVES = [
  { id: 'all', label: 'Все', icon: Sparkles },
  { id: 'sport', label: 'Спорт', icon: Activity },
  { id: 'tech', label: 'Техника', icon: Car },
  { id: 'safety', label: 'Безопасность', icon: Shield },
  { id: 'life', label: 'Быт', icon: Home },
] as const;

export const AITutor: React.FC<AITutorProps> = ({
  currentGrade,
  onSelectGrade,
  initialPrompt,
  initialHints,
  onClearInitialPrompt,
}) => {
  const reveal = useScrollReveal();
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const restored = restoreTutorHistory(localStorage);
    if (restored.length) return restored;
    return [{
      id: 'welcome',
      role: 'model',
      content: 'Привет! Это помощник PHYZIX для **7–11 классов**.\n\nВыберите готовый вопрос ниже. Здесь собраны объяснения основных законов физики. Чтобы получить расчёт с параметрами вашего опыта, откройте помощника из виртуальной лаборатории.',
      timestamp: new Date(),
    }];
  });

  const [perspective, setPerspective] = useState<'all' | PracticePerspective>('all');
  const [, setLoadedPracticeRevision] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [clearConfirm, setClearConfirm] = useState(false);
  const [selectedModel, setSelectedModel] = useState<string>('gemini-3.8-flash');

  // Check server AI status (live Gemini key vs offline demo)
  useEffect(() => {
    if (import.meta.env.MODE === 'native') return;
    fetch('/api/status')
      .then((res) => res.json())
      .then((data) => {
        if (data.model) setSelectedModel(data.model);
      })
      .catch(() => {});
  }, []);

  const messageListRef = useRef<HTMLDivElement | null>(null);
  const followMessages = useRef(false);

  useEffect(() => {
    if (!isLoading) saveTutorHistory(localStorage, messages);
  }, [messages, isLoading]);

  const practiceMessageIds = [...new Set(messages.flatMap(message => message.practiceTaskId ? [message.practiceTaskId] : []))].join('|');
  useEffect(() => {
    if (!practiceMessageIds) return;
    let mounted = true;
    void Promise.allSettled(practiceMessageIds.split('|').map(loadPracticeTask)).then(() => {
      if (mounted) setLoadedPracticeRevision(value => value + 1);
    });
    return () => { mounted = false; };
  }, [practiceMessageIds]);

  useEffect(() => {
    const list = messageListRef.current;
    if (list && followMessages.current) list.scrollTop = list.scrollHeight;
  }, [messages]);

  // Handle initial prompt passed from labs or formula handbook
  useEffect(() => {
    if (initialPrompt) {
      sendMessage(initialPrompt, false, initialHints);
      onClearInitialPrompt?.();
    }
  }, [initialPrompt]);

  const copyTimer = useRef<number | null>(null);
  useEffect(() => () => {
    window.speechSynthesis?.cancel();
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
  }, []);

  // Text to Speech
  const toggleSpeech = (id: string, text: string) => {
    if (!('speechSynthesis' in window)) return;

    if (speakingMessageId === id) {
      window.speechSynthesis.cancel();
      setSpeakingMessageId(null);
      return;
    }

    window.speechSynthesis.cancel();
    // Clean text from markdown stars before reading
    const cleanText = text.replace(/[*#_`]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'ru-RU';
    utterance.rate = 1.05;

    utterance.onend = () => setSpeakingMessageId(null);
    utterance.onerror = () => setSpeakingMessageId(null);

    setSpeakingMessageId(id);
    window.speechSynthesis.speak(utterance);
  };

  const sendMessage = async (userPromptText: string, followAnswer = true, practiceHints?: PracticeTutorHint[]) => {
    const content = userPromptText.trim();
    if (isLoading || !content) return;
    const practiceTaskId = content.match(/^Разобрать задачу PHYZIX \[([a-z0-9._-]+)\] \((?:[7-9]|1[01]) класс\)$/i)?.[1];
    followMessages.current = followAnswer || !!practiceHints?.length;
    if (practiceTaskId) {
      setIsLoading(true);
      try {
        const task = await loadPracticeTask(practiceTaskId);
        const solved = readVerifiedPracticeTasks(localStorage);
        const suggested = messages.flatMap(message => message.practiceRecommendation?.id ?? []);
        const recommendation = task && recommendPracticeTask(task, literaturePracticeTasks(task.topicId), new Set([...solved, ...suggested]));
        const timestamp = new Date();
        setMessages(previous => [...previous,
          { id: `${timestamp.getTime()}-task`, role: 'user', content: task?.condition ?? 'Разбор задачи', timestamp },
          {
            id: `${timestamp.getTime()}-solution`, role: 'model',
            content: task?.solution || 'Для этой задачи пока нет проверенного разбора.', timestamp,
            practiceTaskId: task?.id ?? practiceTaskId, practiceHints,
            practiceRecommendation: recommendation && { id: recommendation.task.id, similar: recommendation.similar },
          },
        ]);
      } catch {
        setMessages(previous => [...previous, {
          id: `${Date.now()}-practice-error`, role: 'model',
          content: 'Задачник не загрузился. Откройте карточку задачи и повторите попытку.', timestamp: new Date(),
        }]);
      } finally {
        setIsLoading(false);
      }
      return;
    }

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    const botMessageId = (Date.now() + 1).toString();
    // Placeholder bot message
    setMessages((prev) => [
      ...prev,
      {
        id: botMessageId,
        role: 'model',
        content: '',
        timestamp: new Date(),
      },
    ]);

    try {
      if (import.meta.env.MODE === 'native') {
        const { generatePhysicsKnowledgeResponse } = await import('../../worker/fallback');
        const previousQuestion = messages.filter(message => message.role === 'user' &&
          !/^(?:дай похожую задачу|объясни ещё проще|а почему именно|приведи пример|как проверить этот закон)/i.test(message.content)).at(-1);
        const history = previousQuestion ? tutorMessageContent(previousQuestion, currentGrade) : '';
        const answer = generatePhysicsKnowledgeResponse(tutorMessageContent(userMessage, currentGrade),
          String(currentGrade), perspective, history);
        setMessages(previous => previous.map(message => message.id === botMessageId
          ? { ...message, content: 'Справочный режим. Объяснение загружено из приложения.\n\n' + answer }
          : message));
        return;
      }

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          grade: currentGrade,
          perspective,
          model: selectedModel,
          messages: [...messages.slice(-59), userMessage].map((m) => ({
            role: m.role,
            content: tutorMessageContent(m, currentGrade),
            image: m.image
              ? {
                  mimeType: m.image.mimeType,
                  data: m.image.data,
                }
              : undefined,
          })),
        }),
      });

      if (!response.ok) {
        throw new Error(`Ошибка сервера: ${response.status}`);
      }

      if (!response.body) throw new Error('Сервер вернул пустой ответ');
      let accumulatedText = '';
      await readChatStream(response.body, (text) => {
        accumulatedText += text;
        setMessages((prev) => prev.map((msg) =>
          msg.id === botMessageId ? { ...msg, content: accumulatedText } : msg
        ));
      });
    } catch (err: any) {
      console.error('Chat error:', err);
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === botMessageId
            ? {
                ...msg,
                content:
                  'Извините, не удалось связаться с сервером. Пожалуйста, проверьте подключение и повторите вопрос.',
              }
            : msg
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = async (text: string, id: string) => {
    const ok = await copyText(text);
    if (!ok) return;
    setCopiedId(id);
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => {
      setCopiedId(null);
      copyTimer.current = null;
    }, 2000);
  };

  const handleClearHistory = () => {
    setClearConfirm(true);
  };

  const confirmClearHistory = () => {
    setClearConfirm(false);
    setMessages([
      {
        id: 'welcome-reset',
        role: 'model',
        content: 'Диалог очищен.',
        timestamp: new Date(),
      },
    ]);
  };

  // Render markdown with special styling for formulas and lifehacks
  const renderMessageContent = (text: string, isUser: boolean) => {
    if (isUser) return <p className="whitespace-pre-wrap break-words">{text}</p>;
    // Check if there is a lifehack section
    const lifehackRegex = /(?:^|\n)[ \t]*(?:💡|#{1,6})?[ \t]*\*{0,2}Бытовой лайфхак:?\*{0,2}([\s\S]*)$/i;
    const match = text.match(lifehackRegex);

    let mainContent = text;
    let lifehackContent = '';

    if (match) {
      mainContent = text.slice(0, match.index).trim();
      lifehackContent = match[1].trim();
    }

    const formatInline = (value: string) => value.split(/(\*\*[^*]+\*\*)/g).map((part, pIdx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        const inner = part.slice(2, -2);
        // If it looks like a formula or key law, style it prominently
        const isFormulaLike = /(=|·|\+|√|\/|\^|Δ|ρ|λ|ν|π|Ω|Ом|Вт|Дж|Па|Н)/.test(inner);
        if (isFormulaLike) {
          return (
            <strong
              key={pIdx}
              className="inline-block px-1.5 py-0.5 mx-0.5 rounded bg-sky-500/15 border border-sky-400/30 text-sky-200 font-mono font-bold"
            >
              {inner}
            </strong>
          );
        }
        return (
          <strong key={pIdx} className="font-bold text-white">
            {inner}
          </strong>
        );
      }
      return part;
    });

    const formatParagraph = (p: string, idx: number) => {
      if (!p.trim()) return null;
      return (
        <p key={idx} className="mb-2.5 last:mb-0 leading-relaxed text-slate-200">
          {formatInline(p)}
        </p>
      );
    };

    return (
      <div className="space-y-2">
        {mainContent.split('\n\n').map(formatParagraph)}

        {/* Highlighted Lifehack Box */}
        {lifehackContent && (
          <div className="mt-4 p-4 rounded-xl bg-gradient-to-r from-amber-950/40 via-yellow-950/30 to-slate-900/60 border border-amber-500/40 shadow-lg text-slate-200">
            <div className="flex items-center justify-between mb-2">
              <span className="flex items-center gap-2 font-bold text-amber-300 text-sm">
                <span className="text-lg">💡</span> Бытовой лайфхак
              </span>
              <button
                onClick={() => copyToClipboard(lifehackContent, 'lifehack')}
                className="text-xs text-amber-300/80 hover:text-amber-200 inline-flex items-center gap-1 bg-amber-500/10 hover:bg-amber-500/20 px-2 py-0.5 rounded border border-amber-500/20 transition-all"
              >
                {copiedId === 'lifehack' ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" /> Скопировано!
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" /> Копировать
                  </>
                )}
              </button>
            </div>
            <p className="text-xs leading-relaxed text-amber-100/90 font-medium">
              {formatInline(lifehackContent)}
            </p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="phyzix-panel-enter flex flex-col h-[740px] bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
      {/* Top Bar */}
      <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                Помощник по физике
              </h2>

              {/* In-chat Quick Grade Switcher */}
              <div className="flex items-center gap-0.5 bg-slate-900 border border-slate-800 rounded-lg p-0.5">
                {[7, 8, 9, 10, 11].map((g) => (
                  <button
                    key={g}
                    type="button"
                    aria-pressed={currentGrade === g}
                    onClick={() => onSelectGrade?.(g)}
                    className={`px-2 py-0.5 rounded text-[11px] font-bold transition-all ${
                      currentGrade === g
                        ? 'bg-sky-600 text-white shadow'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                    }`}
                    title={`Переключить уровень объяснений на ${g} класс`}
                  >
                    {g} кл
                  </button>
                ))}
              </div>

            </div>
          </div>
        </div>

        {/* Clear & Reset */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleClearHistory}
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-all text-xs flex items-center gap-1"
            title="Очистить диалог"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Сброс</span>
          </button>
        </div>
      </div>

      {/* Perspective Filter Bar */}
      <div role="group" aria-label="Примеры в объяснениях" className="px-4 py-2 border-b border-slate-800 flex flex-wrap items-center gap-1">
        <span className="text-[11px] text-slate-500 font-medium mr-1 uppercase whitespace-nowrap">
          Примеры
        </span>
        {PERSPECTIVES.map((p) => {
          const Icon = p.icon;
          const isActive = perspective === p.id;
          return (
            <button
              key={p.id}
              aria-pressed={isActive}
              onClick={() => setPerspective(p.id)}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs whitespace-nowrap ${
                isActive
                  ? 'bg-sky-500/15 text-sky-300 font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Icon aria-hidden="true" className="w-3.5 h-3.5" />
              <span>{p.label}</span>
            </button>
          );
        })}
      </div>

      {/* Messages Scroll Area */}
      <div ref={messageListRef} className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4" onScroll={event => {
        const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
        if (scrollHeight - scrollTop - clientHeight > 24) followMessages.current = false;
      }}>
        {messages.map((message) => {
          const isUser = message.role === 'user';
          const practiceTask = message.practiceTaskId
            ? findPracticeTask(message.practiceTaskId)
            : undefined;
          const edition = practiceTask?.edition;
          const examples = edition && (perspective === 'all'
            ? PERSPECTIVES.flatMap(p => p.id === 'all' ? [] : [`**${p.label}**\n${edition.examples[p.id]}`])
            : [`**${PERSPECTIVES.find(p => p.id === perspective)?.label}**\n${edition.examples[perspective]}`]);
          const steps = edition?.steps;
          const content = steps?.length
            ? steps.map(({ label, text }, index) => `**${steps.length > 1 ? `${index + 1}. ` : ''}${label}**\n${text}`).join('\n\n')
            : practiceTask?.solution || tutorMessageContent(message, currentGrade);
          const displayedContent = examples ? [content, ...examples].join('\n\n') : content;
          const hints = message.practiceHints;
          const hasHints = !!hints?.length;
          const spokenContent = hasHints ? hints.map(({ label, hint }) => `${label}. ${hint}`).join('\n\n') : displayedContent;
          const theory = practiceTask && practiceTheoryLink(practiceTask);
          const recommendation = message.practiceRecommendation && findPracticeTask(message.practiceRecommendation.id);
          return (
            <div
              key={message.id} ref={reveal}
              className={`flex gap-3 max-w-3xl ${isUser ? 'ml-auto flex-row-reverse' : ''}`}
            >
              {/* Avatar */}
              <div
                className={`w-8 h-8 rounded-xl flex-shrink-0 flex items-center justify-center text-xs ${
                  isUser
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-800 text-sky-400 border border-slate-700'
                }`}
              >
                {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              {/* Message Bubble */}
              <div
                className={`relative rounded-2xl p-4 text-xs md:text-sm ${
                  isUser
                    ? 'bg-slate-800 text-white rounded-tr-none'
                    : 'text-slate-200 rounded-tl-none'
                }`}
              >
                {/* Attached user image */}
                {message.image && (
                  <div className="mb-3 rounded-lg overflow-hidden border border-white/20 max-w-xs">
                    <img
                      src={
                        message.image.previewUrl ||
                        `data:${message.image.mimeType};base64,${message.image.data}`
                      }
                      alt="Прикрепленная задача"
                      className="w-full h-auto object-cover max-h-48"
                    />
                  </div>
                )}

                {/* Content */}
                {hasHints ? <>
                  <h3 className="font-semibold text-sky-300">Подсказка к ответу</h3>
                  <ul className="mt-2 space-y-3">
                    {hints.map(({ label, hint }, index) => (
                      <li key={index}><strong className="block text-slate-100">{label}</strong>{hint}</li>
                    ))}
                  </ul>
                  <details className="mt-3">
                    <summary className="cursor-pointer font-semibold text-sky-300">Открыть решение</summary>
                    <div className="mt-2">{renderMessageContent(displayedContent, false)}</div>
                  </details>
                </> : renderMessageContent(displayedContent, isUser)}
                {edition && edition.figures?.map(figure => (
                  <img key={figure.src} src={figure.src} alt={figure.alt} loading="lazy"
                    className="mt-3 max-h-72 max-w-full rounded-lg bg-white object-contain" />
                ))}
                {(theory || recommendation) && <nav aria-label="Продолжение разбора" className="mt-3 flex flex-wrap gap-2">
                  {theory && <a className="rounded-lg border border-slate-700 px-3 py-2 font-semibold text-sky-300 hover:border-sky-400" href={theory.href}>
                    Теория · {theory.title}
                  </a>}
                  {recommendation && <a className="rounded-lg border border-slate-700 px-3 py-2 font-semibold text-sky-300 hover:border-sky-400"
                    href={studyAddress('practice', { grade: recommendation.grade, topic: recommendation.topicId, task: recommendation.id })}>
                    {message.practiceRecommendation?.similar ? 'Решить похожую задачу' : 'Решить задачу по этой теме'}
                  </a>}
                </nav>}

                {/* Assistant Bottom Actions */}
                {!isUser && message.content && (
                  <div className="mt-3 pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="text-[10px] text-slate-500">
                      {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleSpeech(message.id, spokenContent)}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded hover:bg-slate-800 transition-all ${
                          speakingMessageId === message.id ? 'text-sky-400 font-bold' : 'text-slate-400'
                        }`}
                        title="Озвучить ответ"
                      >
                        {speakingMessageId === message.id ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5 text-rose-400" /> Стоп
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5" /> Слушать
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => copyToClipboard(spokenContent, message.id)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded hover:bg-slate-800 transition-all text-slate-400"
                        title="Скопировать ответ"
                      >
                        {copiedId === message.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" /> Скопировано
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> Копировать
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex gap-3 max-w-xl">
            <div className="w-8 h-8 rounded-xl bg-slate-800 text-sky-400 border border-slate-700 flex items-center justify-center">
              <Bot className="w-4 h-4 animate-spin" />
            </div>
            <div className="bg-slate-950/70 border border-slate-800/90 rounded-2xl rounded-tl-none p-3.5 text-xs text-slate-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-sky-400 animate-ping" />
              <span>Помощник готовит объяснение...</span>
            </div>
          </div>
        )}

      </div>

      {/* Quick Prompts Chips */}
      <details className="px-4 py-2 border-t border-slate-800">
        <summary className="cursor-pointer text-xs font-semibold text-sky-300">Готовые вопросы</summary>
        <div className="mt-2 flex gap-2 overflow-x-auto">
        {PRESET_PROMPTS.map((p, idx) => (
          <button
            key={idx}
            onClick={() => sendMessage(p.prompt)}
            disabled={isLoading}
            className="text-[11px] whitespace-nowrap px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 hover:bg-slate-850 transition-all"
          >
            {p.title}
          </button>
        ))}
        </div>
      </details>

      <ConfirmDialog open={clearConfirm} title="Очистить историю диалога?"
        message="Все сообщения помощника на этом устройстве будут удалены." confirmLabel="Очистить" cancelLabel="Отмена"
        onConfirm={confirmClearHistory} onCancel={() => setClearConfirm(false)} />

    </div>
  );
};
