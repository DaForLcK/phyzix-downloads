import assert from 'node:assert/strict';
import test from 'node:test';
import { greetingForVisit } from '../src/utils/visitGreeting';

test('the home heading greets first-time visitors and then returning visitors', () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
  assert.equal(greetingForVisit(storage), 'Добро пожаловать!');
  assert.equal(greetingForVisit(storage), 'С возвращением!');
  assert.equal(greetingForVisit(null), 'Добро пожаловать!');
});
