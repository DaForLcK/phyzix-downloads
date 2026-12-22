export const platformAuthNavigation = /^\/(?:signin-with-chatgpt|signout-with-chatgpt|callback)(?:\/|\?|$)/;

const configuredBase = import.meta.env?.BASE_URL || '/';
export const appBase = configuredBase.endsWith('/') ? configuredBase : configuredBase + '/';

export function withAppBase(href: string) {
  if (appBase === '/' || href.startsWith(appBase)) return href;
  return appBase.slice(0, -1) + href;
}

export function writePageAddress(href: string, replace = false) {
  if (location.pathname + location.search + location.hash === href) return;
  if (replace) history.replaceState(null, '', href);
  else history.pushState(null, '', href);
}

type StudyAddress = { grade?: number; topic?: string; lab?: boolean; tab?: string; fromLesson?: string; lessonPractice?: string; level?: string; task?: string };
export function studyAddress(section: string, { grade, topic, lab, tab, fromLesson, lessonPractice, level, task }: StudyAddress = {}) {
  if (section === 'home') return appBase;
  const query = new URLSearchParams();
  query.set('section', section);
  if (grade) query.set('grade', String(grade));
  if (topic) query.set('topic', topic);
  if (lab) query.set('lab', '1');
  if (tab) query.set('tab', tab);
  if (fromLesson) query.set('fromLesson', fromLesson);
  if (lessonPractice) query.set('lessonPractice', lessonPractice);
  if (level) query.set('level', level);
  if (task) query.set('task', task);
  return withAppBase('/?' + query.toString());
}

export function pageAddress(section: string, grade?: number, topic?: string, lab = false, tab?: string) {
  const current = readPageAddress();
  const fromLesson = current.section === section && section !== 'learning' ? current.fromLesson : undefined;
  const level = section === 'practice' && current.section === section && current.topic === topic ? current.level : undefined;
  const href = studyAddress(section, { grade, topic, lab, tab, fromLesson, level });
  if (location.pathname + location.search !== href) writePageAddress(href);
}

export function readPageAddress() {
  const query = new URLSearchParams(location.search);
  const grade = Number(query.get('grade'));
  return {
    section: query.get('section'),
    grade: [7, 8, 9, 10, 11].includes(grade) ? grade : undefined,
    topic: query.get('topic') ?? undefined,
    lab: query.get('lab') === '1',
    tab: query.get('tab'),
    fromLesson: query.get('fromLesson') ?? undefined,
    lessonPractice: query.get('lessonPractice') ?? undefined,
    level: query.get('level') ?? undefined,
    task: query.get('task') ?? undefined,
  };
}
