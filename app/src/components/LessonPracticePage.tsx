import { useState } from 'react';
import type { LinkedLesson } from '../data/studyLinks';
import { studyAddress } from '../utils/pageAddress';
import { card, secondary } from './LearningActivities';
import { SchoolAnswer } from './SchoolLesson';
import { LessonConnections, lessonAddress } from './StudyConnections';
import { BackButton } from './SectionMenu';
import { useScrollReveal } from '../hooks/useScrollReveal';

export default function LessonPracticePage({ lesson, level, savedQuestion }: { lesson: LinkedLesson; level?: string; savedQuestion?: string | null }) {
  const [solved, setSolved] = useState<number[]>([]);
  const revealTask = useScrollReveal();
  const selected = /^question-([0-3])$/.exec(savedQuestion ?? '');
  const questions = lesson.questions.map((question, index) => ({ question, index }))
    .filter(({ index }) => selected ? index === Number(selected[1]) : index > 0);
  if (level === 'hard') questions.reverse();
  return <section className={card + ' mx-auto max-w-3xl space-y-4'}>
    <BackButton href={selected ? studyAddress('learning', { tab: 'notebook' }) : lessonAddress(lesson)}>
      {selected ? 'Вернуться в учебную тетрадь' : 'Вернуться к уроку'}
    </BackButton>
    <p className="text-sm font-semibold text-sky-300">Практика · {lesson.grade} класс</p>
    <h1 className="text-2xl font-bold text-white">{lesson.title}</h1>
    {questions.map(({ question, index }) => <div key={question.prompt} ref={revealTask} className="rounded-xl border border-slate-700 p-4">
      {solved.includes(index)
        ? <p className="text-emerald-300" role="status">{question.prompt} · Верно</p>
        : <SchoolAnswer item={{ skill: lesson.id, question }} busy={false} marked
            onAnswer={async (_, accepted) => { if (accepted) setSolved(previous => [...previous, index]); }} />}
    </div>)}
    <LessonConnections lessonId={lesson.id} showPractice={false} />
    <div className="flex flex-wrap gap-2">
      {selected && <a className={secondary} href={studyAddress('learning', { tab: 'notebook' })}>В учебную тетрадь</a>}
      <a className={secondary} href={lessonAddress(lesson)}>Объяснение и учебный маршрут</a>
      <a className={secondary} href={studyAddress('practice', { grade: lesson.grade })}>Открыть задачник</a>
    </div>
  </section>;
}
