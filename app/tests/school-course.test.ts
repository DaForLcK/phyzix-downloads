import test from 'node:test';
import assert from 'node:assert/strict';
import { correct } from '../src/data/learningProgram';
import { lessonChoice, schoolAssessment, schoolCourses, schoolGrades, schoolReview, schoolSteps } from '../src/data/schoolCourse';
import { advanceSchoolStep, assessmentFor, canOpenStep, moscowDay, newSchoolProgram, readSchoolProgram, withLessonIdea } from '../src/data/schoolProgress';
import { startProgram } from '../src/data/learningState';

test('short written answers accept introductory phrasing without accepting negations', () => {
  const question = schoolCourses[7][0].lessons[0].questions[0];
  for (const answer of ['гипотеза', 'Это гипотеза.', 'Ответ: гипотеза!', 'Это называется гипотезой.']) {
    assert.equal(correct(answer, question), true, answer);
  }
  for (const answer of ['это не гипотеза', 'не гипотеза', 'гипотеза и закон']) {
    assert.equal(correct(answer, question), false, answer);
  }
});

test('all five grades open in school order and every lesson has distinct questions with accepted keys', () => {
  const firstTopics = ['observation-7', 'matter-8', 'reference-9', 'method-10', 'ampere-11'];
  const ids = new Set<string>();
  for (const [index, grade] of schoolGrades.entries()) {
    const themes = schoolCourses[grade];
    assert.equal(themes[0].lessons[0].id, firstTopics[index]);
    const steps = schoolSteps(grade);
    assert.ok(steps.length > 20);
    const final = assessmentFor({ ...newSchoolProgram(grade, 'step', 'medium'), index: steps.length });
    for (const theme of themes) {
      assert.equal(steps.find(step => step.id === 'control-' + theme.id)?.kind, 'control');
      const regular = schoolAssessment([theme], 0);
      const retry = schoolAssessment([theme], 1);
      assert.notDeepEqual(regular.map(item => item.question.prompt).sort(), retry.map(item => item.question.prompt).sort());
      for (const lesson of theme.lessons) {
        assert.ok(!ids.has(lesson.id), lesson.id);
        ids.add(lesson.id);
        assert.equal(new Set(lesson.questions.map(question => question.prompt)).size, 4, lesson.id);
        assert.ok(final.some(item => item.skill === lesson.id), lesson.id);
        for (const question of lesson.questions) {
          for (const answer of question.answers) assert.ok(correct(answer, question), lesson.id + ': ' + answer);
        }
      }
    }
  }
});

test('Moscow midnight unlocks the following step while unfinished answers and ideas survive round trips', () => {
  const initial = newSchoolProgram(7, 'step', 'medium');
  const first = advanceSchoolStep(initial, new Date('2026-12-06T20:55:00Z'));
  assert.equal(first.lastDay, '2026-12-06');
  assert.equal(moscowDay(new Date('2026-12-06T21:00:00Z')), '2026-12-07');
  assert.equal(canOpenStep(first, new Date('2026-12-06T20:59:59Z')), false);
  assert.equal(canOpenStep(first, new Date('2026-12-06T21:00:00Z')), true);
  const unfinished = { ...first, lesson: { stage: 'compare' as const, draft: 'Проверю предположение опытом.', task: 0, misses: [] },
    ideas: { 'observation-7': { text: 'Изменю один параметр.', updated: 1 } }, answers: ['25'] };
  assert.deepEqual(readSchoolProgram(JSON.parse(JSON.stringify(unfinished))), unfinished);
  assert.equal(unfinished.index, first.index);
  const migrated = readSchoolProgram({ ...startProgram('fast', 'high'), index: 2 });
  assert.deepEqual(migrated?.previousLessons, ['surface', 'hydraulics']);
  assert.equal(migrated?.index, 0);
});

test('practice changes with pace and review uses only earlier themes', () => {
  const [first, second] = schoolCourses[7];
  const lesson = second.lessons[0];
  assert.equal(lessonChoice(lesson, 'fast', 'medium').length, 2);
  assert.equal(lessonChoice(lesson, 'step', 'high').length, 4);
  assert.equal(schoolReview(7, first, first.lessons[0], []).length, 0);
  const review = schoolReview(7, second, lesson, [first.lessons[1].id]);
  assert.equal(review[0].skill, first.lessons[1].id);
  assert.ok(review.every(item => first.lessons.some(past => past.id === item.skill)));
});

test('notebook migrates existing programs and persists bookmarks for each grade', () => {
  for (const grade of schoolGrades) {
    const { bookmarks, ...legacy } = newSchoolProgram(grade, 'step', 'medium');
    assert.deepEqual(readSchoolProgram(legacy)?.bookmarks, {});
    assert.equal(readSchoolProgram({ ...legacy, bookmarks: { 'unknown:q0': true } }), null);
  }
  const program = newSchoolProgram(7, 'step', 'medium');
  const bookmarks = { 'speed-7:topic': true, 'speed-7:f0': true, 'speed-7:q0': true };
  assert.deepEqual(readSchoolProgram({ ...program, bookmarks })?.bookmarks, bookmarks);
  assert.equal(readSchoolProgram({ ...program, bookmarks: { 'speed-7:f5': true } }), null);
  assert.equal(readSchoolProgram({ ...program, bookmarks: { 'heat-balance-8:topic': true } }), null);
});

test('lesson drafts enter the notebook automatically without overwriting later edits', () => {
  const program = newSchoolProgram(7, 'step', 'medium');
  const initial = withLessonIdea(program, 'observation-7', '  Повторю измерение. ', 'problem');
  assert.equal(initial.ideas['observation-7'].text, 'Повторю измерение.');
  assert.equal(initial.lesson.draft, 'Повторю измерение.');
  const edited = { ...initial, ideas: { 'observation-7': { text: 'Повторю несколько раз.', updated: 3 } } };
  const compared = withLessonIdea(edited, 'observation-7', initial.lesson.draft, 'compare');
  assert.equal(compared.lesson.stage, 'compare');
  assert.deepEqual(compared.ideas, edited.ideas);
  assert.deepEqual(readSchoolProgram(compared)?.ideas, compared.ideas);
  assert.deepEqual(withLessonIdea(program, 'observation-7', '   ', 'compare').ideas, {});
});
