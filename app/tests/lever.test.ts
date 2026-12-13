import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateLever } from '../src/utils/leverPhysics';
import { THEORY_TOPICS, CURRICULUM_ROADMAP } from '../src/data/theoryData';
import { CURRICULUM_DATA } from '../src/data/curriculumData';
test('lever uses metre arms and balances a fourfold force gain', () => {
  const result = calculateLever(4,20,1,80);
  assert.equal(result.leftMoment,8); assert.equal(result.rightMoment,8);
  assert.equal(result.balanced,true); assert.equal(result.tiltDeg,0);
});
test('larger moment lowers the correct side, even with a lighter mass', () => {
  assert.equal(calculateLever(2,40,1,40).direction,'left');
  const right = calculateLever(4,10,1,100);
  assert.equal(right.direction,'right'); assert.ok(right.tiltDeg>0);
  assert.equal(calculateLever(2,40,1,80).requiredRightMass,1);
});
test('all lever curriculum links resolve to the lever lab', () => {
  assert.equal(THEORY_TOPICS.find(topic=>topic.id==='lever-7')?.labId,'lever');
  for (const topics of [CURRICULUM_ROADMAP[7], CURRICULUM_DATA[7]]) {
    for (const topic of topics.filter(topic=>topic.interactiveTopicId==='lever-7')) assert.equal(topic.labId,'lever');
  }
});
