import { pageAddress, readPageAddress } from '../utils/pageAddress';
import { AITutor } from './AITutor';
import React, { useState, useEffect } from 'react';
import { PracticeTaskHub } from './PracticeTaskHub';
import { StudyHeader } from './StudyHeader';
import { BackButton, SectionMenu } from './SectionMenu';
import { PRACTICE_TOPICS } from '../data/practiceTaskBank';
import { OverallProgressSection } from './OverallProgressSection';
import type { PracticeTutorHint } from '../utils/practiceTutor';

interface PracticeSectionProps {
  currentGrade: number;
  onSelectGrade: (grade: number) => void;
  initialPrompt?: string;
  initialHints?: PracticeTutorHint[];
  initialTopicId?: string;
  initialTaskId?: string;
  onClearInitialPrompt?: () => void;
  onAskAI: (prompt: string, hints?: PracticeTutorHint[]) => void;
  onBackToMenu: () => void;
  onBackFromTutor?: () => void;
}

type PracticeSubTab = 'menu' | 'tasks' | 'stats' | 'tutor';
const practiceTabs = [
  { id: 'tasks', title: 'Задачник' },
  { id: 'tutor', title: 'Помощник' },
  { id: 'stats', title: 'Прогресс' },
] as const;

export const PracticeSection: React.FC<PracticeSectionProps> = ({
  currentGrade,
  onSelectGrade,
  initialPrompt,
  initialHints,
  initialTopicId,
  initialTaskId,
  onClearInitialPrompt,
  onAskAI,
  onBackToMenu,
  onBackFromTutor,
}) => {
  const [subTab, setSubTab] = useState<PracticeSubTab>(() => {
    if (initialPrompt) return 'tutor';
    const address = readPageAddress();
    return address.section === 'practice' && (address.tab === 'tutor' || address.tab === 'stats') ? address.tab : address.tab === 'tasks' || address.topic || address.grade ? 'tasks' : 'menu';
  });
  const [selectedTopicIdForHub, setSelectedTopicIdForHub] = useState<string | undefined>(initialTopicId);
  const [targetTaskId, setTargetTaskId] = useState<string | undefined>(initialTaskId);

  const [choosingTopic, setChoosingTopic] = useState(!initialTopicId);

  const showTab = (tab: PracticeSubTab, preserveTopic = false) => {
    if (subTab === tab) return;
    const address = readPageAddress();
    const taskTopic = address.section === 'practice' ? address.topic : undefined;
    if (subTab === 'tasks' && tab !== 'tasks') {
      setTargetTaskId(undefined);
      if (taskTopic) {
        setSelectedTopicIdForHub(taskTopic);
        try { sessionStorage.setItem('phyzix_practice_scroll_' + taskTopic, String(window.scrollY)); } catch {}
      }
    }
    const topic = preserveTopic ? taskTopic ?? selectedTopicIdForHub : undefined;
    if (tab === 'tasks') {
      setChoosingTopic(!topic);
      if (topic) setSelectedTopicIdForHub(topic);
    }
    pageAddress('practice', tab === 'menu' ? undefined : address.grade ?? currentGrade,
      topic, false, tab === 'menu' || (tab === 'tasks' && topic) ? undefined : tab);
    setSubTab(tab);
    window.scrollTo({ top: 0 });
  };

  useEffect(() => {
    if (!initialPrompt) return;
    const { topic } = readPageAddress();
    if (topic) setSelectedTopicIdForHub(topic);
    setSubTab('tutor');
  }, [initialPrompt]);

  const activeTopic = readPageAddress().topic;
  const backToTopics = () => {
    const grade = PRACTICE_TOPICS.find(topic => topic.id === activeTopic)?.grade ?? currentGrade;
    onSelectGrade(grade);
    pageAddress('practice', grade, undefined, false, 'tasks');
    setChoosingTopic(true);
    setTargetTaskId(undefined);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="space-y-6">
      {subTab === 'menu' && <div className="mx-auto max-w-4xl space-y-4 lg:max-w-none">
        <BackButton onClick={onBackToMenu}>Вернуться в главное меню</BackButton>
        <StudyHeader title="Практикум по физике" />
        <SectionMenu label="Разделы практики" items={practiceTabs} onSelect={showTab} />
      </div>}
      {subTab !== 'menu' && <BackButton onClick={() => {
        if (subTab === 'tutor' && onBackFromTutor) onBackFromTutor();
        else if (subTab === 'tutor' && activeTopic) showTab('tasks', true);
        else if (subTab === 'tasks' && !choosingTopic) backToTopics();
        else showTab('menu');
      }}>{subTab === 'tutor' && (onBackFromTutor || activeTopic) ? 'Вернуться к материалу'
        : subTab === 'tasks' && !choosingTopic ? 'Вернуться к темам задачника' : 'Вернуться к разделам практики'}</BackButton>}
      {subTab === 'tasks' && choosingTopic && <div className="mx-auto max-w-4xl space-y-4 lg:max-w-none">
        <StudyHeader title="Задачник" grades={{ selected: currentGrade, onSelect: grade => {
          onSelectGrade(grade);
          pageAddress('practice', grade, undefined, false, 'tasks');
        } }} />
        <SectionMenu label="Темы задачника" items={PRACTICE_TOPICS.filter(topic => topic.grade === currentGrade)
          .map(topic => ({ id: topic.id, title: topic.shortName }))} onSelect={id => {
            setSelectedTopicIdForHub(id);
            pageAddress('practice', currentGrade, id);
            setChoosingTopic(false);
          }} />
      </div>}

      {subTab === 'tutor' && <AITutor currentGrade={currentGrade} onSelectGrade={grade => {
        onSelectGrade(grade);
        pageAddress('practice', grade, readPageAddress().topic, false, 'tutor');
      }} initialPrompt={initialPrompt} initialHints={initialHints} onClearInitialPrompt={onClearInitialPrompt} />}
      {/* Render Subtab */}
      {subTab === 'tasks' && !choosingTopic && (
        <PracticeTaskHub
          initialGrade={currentGrade}
          onSelectGrade={onSelectGrade}
          initialTopicId={selectedTopicIdForHub}
          targetTaskId={targetTaskId}
          onAskAI={onAskAI}
        />
      )}

      {subTab === 'stats' && (
        <OverallProgressSection
          onSelectTopic={(topicId, taskId) => {
            setSelectedTopicIdForHub(topicId);
            setTargetTaskId(taskId);
            pageAddress('practice', undefined, topicId);
            setChoosingTopic(false);
            setSubTab('tasks');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onAskAI={onAskAI}
        />
      )}
    </div>
  );
};
