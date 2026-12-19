import assert from 'node:assert/strict';
import test from 'node:test';
import { copyText } from '../src/utils/clipboard';

test('copyText reports success only after the clipboard accepts the text', async () => {
  const written: string[] = [];
  const clipboard = {
    writeText: async (text: string) => {
      written.push(text);
    },
  };
  assert.equal(await copyText('Условие задачи', clipboard), true);
  assert.deepEqual(written, ['Условие задачи']);
});

test('copyText handles unavailable and rejecting clipboards without throwing', async () => {
  assert.equal(await copyText('текст', undefined), false);
  assert.equal(await copyText('текст', { writeText: () => Promise.reject(new Error('denied')) }), false);
  assert.equal(await copyText('текст', { writeText: () => { throw new Error('insecure'); } }), false);
});
