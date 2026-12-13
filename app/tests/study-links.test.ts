import assert from 'node:assert/strict';
import test from 'node:test';
import { ENGINEERING_CATALOG } from '../src/data/engineeringCatalog';
import { PRACTICE_TOPICS } from '../src/data/practiceTaskBank';
import { schoolCourses } from '../src/data/schoolCourse';
import { linkedLesson, linksFromDevice, linksFromPractice, linksToDevices, practiceForLesson } from '../src/data/studyLinks';
import { lessonAddress, practiceAddress } from '../src/components/StudyConnections';
import { studyAddress } from '../src/utils/pageAddress';

test('devices and school practice topics have reciprocal links to real lessons', () => {
  for (const device of ENGINEERING_CATALOG) {
    const lessons = linksFromDevice(device.id);
    assert.ok(lessons.length > 0, device.id);
    for (const lesson of lessons) assert.ok(linksToDevices(lesson.id).includes(device.id), device.id + ' ' + lesson.id);
  }
  for (const topic of PRACTICE_TOPICS.filter(item => !item.id.startsWith('literature-'))) {
    const related = linksFromPractice(topic.id);
    assert.ok(related.length > 0, topic.id);
    for (const lesson of related) assert.equal(practiceForLesson(lesson.id), topic.id);
  }
});

test('every lesson has a usable practice route; pressure opens the hovercraft and snow vehicle with a return link', () => {
  const bank = new Set(PRACTICE_TOPICS.map(topic => topic.id));
  const lessonIds = Object.values(schoolCourses).flatMap(themes => themes.flatMap(theme => theme.lessons.map(lesson => lesson.id)));
  for (const id of lessonIds) {
    const lesson = linkedLesson(id)!;
    const url = new URL(practiceAddress(lesson, id, 'easy'), 'https://example.test');
    assert.equal(url.searchParams.get('fromLesson'), id);
    assert.equal(url.searchParams.get('level'), 'easy');
    const topic = url.searchParams.get('topic');
    if (topic) assert.ok(bank.has(topic));
    else assert.equal(url.searchParams.get('lessonPractice'), id);
    assert.equal(new URL(lessonAddress(lesson), 'https://example.test').searchParams.get('topic'), id);
  }
  assert.deepEqual(linksToDevices('surface'), ['g7-8', 'g7-2']);
  assert.equal(linksFromDevice('g7-8')[0].id, 'surface');
  assert.equal(practiceForLesson('surface'), 'pressure-7');
  assert.equal(studyAddress('catalog', { topic: 'g7-8', lab: true, fromLesson: 'surface' }),
    '/?section=catalog&topic=g7-8&lab=1&fromLesson=surface');
});
