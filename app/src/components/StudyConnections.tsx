import { ENGINEERING_CATALOG } from '../data/engineeringCatalog';
import { linkedLesson, linksFromDevice, linksFromPractice, linksToDevices, practiceForLesson, type LinkedLesson } from '../data/studyLinks';
import { studyAddress } from '../utils/pageAddress';

const linkStyle = 'inline-flex min-w-0 items-center rounded-lg border border-sky-700/50 px-3 py-2 text-sm font-medium text-sky-300 hover:bg-sky-500/10 focus-visible:outline-sky-400';

export function lessonAddress(lesson: LinkedLesson) {
  return studyAddress('learning', { grade: lesson.grade, topic: lesson.id }) + '#lesson-workspace';
}

function gradePracticeTopic(lesson: LinkedLesson) {
  const topic = practiceForLesson(lesson.id);
  return topic?.endsWith('-' + lesson.grade) ? topic : undefined;
}

export function practiceAddress(lesson: LinkedLesson, fromLesson?: string, level?: string) {
  const topic = gradePracticeTopic(lesson);
  return studyAddress('practice', { grade: lesson.grade, topic, fromLesson, level, lessonPractice: topic ? undefined : lesson.id });
}

function ModelLinks({ lesson, fromLesson, ids = linksToDevices(lesson.id) }: {
  lesson: LinkedLesson; fromLesson?: string; ids?: string[];
}) {
  return ids.map(id => {
    const device = ENGINEERING_CATALOG.find(item => item.id === id);
    return device && <a key={id} href={studyAddress('catalog', { topic: id, lab: true, fromLesson }) + '#engineering-model'} className={linkStyle}>
      {device.title}
    </a>;
  });
}

export function LessonConnections({ lessonId, level, showPractice = true }: { lessonId: string; level?: string; showPractice?: boolean }) {
  const lesson = linkedLesson(lessonId);
  if (!lesson) return null;
  const devices = linksToDevices(lesson.id).slice(0, 3);
  if (!devices.length && !showPractice) return null;
  return <section className="space-y-3 border-t border-slate-700 pt-4">
    <h3 className="font-semibold text-slate-100">Применение на практике</h3>
    <div className="flex flex-wrap gap-2">
      <ModelLinks lesson={lesson} fromLesson={lesson.id} ids={devices} />
      {showPractice && <a className={linkStyle} href={practiceAddress(lesson, lesson.id, level)}>
        {gradePracticeTopic(lesson) ? 'Потренироваться ещё' : 'Задачи по уроку'}
      </a>}
    </div>
  </section>;
}

export function PracticeTopicConnections({ topicId, fromLesson }: { topicId: string; fromLesson?: string }) {
  const lessons = linksFromPractice(topicId);
  const first = lessons.find(lesson => lesson.id === fromLesson) ?? lessons[0];
  if (!first) return null;
  const models = [...new Set([first, ...lessons].flatMap(lesson => linksToDevices(lesson.id)))].slice(0, 2);
  return <div className="mt-4 space-y-3">
    <details>
      <summary className="cursor-pointer text-sm font-semibold text-slate-200">Связанные уроки</summary>
      <div className="mt-2 flex flex-wrap gap-2">{lessons.map(lesson =>
        <a key={lesson.id} href={lessonAddress(lesson)} className={linkStyle}>{lesson.title}</a>)}</div>
    </details>
    {models.length > 0 && <div className="flex flex-wrap gap-2">
      <ModelLinks lesson={first} ids={models} fromLesson={fromLesson} />
    </div>}
  </div>;
}

export function DeviceConnections({ id, fromLesson }: { id: string; fromLesson?: string }) {
  const lessons = linksFromDevice(id);
  const first = lessons.find(lesson => lesson.id === fromLesson) ?? lessons[0];
  if (!first) return null;
  return <div className="flex flex-wrap gap-2">
    <a className={linkStyle} href={lessonAddress(first)}>Разобрать: {first.title}</a>
    <a className={linkStyle} href={practiceAddress(first, fromLesson)}>Решить задачи по теме</a>
  </div>;
}

export function LessonReturnLink({ id }: { id?: string }) {
  const lesson = linkedLesson(id);
  if (!lesson) return null;
  return <nav aria-label="Возврат к уроку" className="sticky top-28 z-20 w-fit max-w-full rounded-xl bg-slate-950/95 shadow-md md:top-20">
    <a className={linkStyle} href={lessonAddress(lesson)}>Вернуться к уроку · {lesson.title}</a>
  </nav>;
}
