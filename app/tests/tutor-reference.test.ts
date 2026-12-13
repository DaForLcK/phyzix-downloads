import test from 'node:test';
import assert from 'node:assert/strict';
import { generatePhysicsKnowledgeResponse as explain } from '../worker/fallback';
import { createWorker } from '../worker/index';
const query = 'Объясни правило рычага для 7 класса: слева 4 кг на плече 50 см, справа 6.5 кг на плече 100 см. Моменты 20 и 65 Н·м. Почему правая сторона опускается?';
test('the reported lever example gets its own calculations, never electricity', () => {
  const text = explain(query, '7', 'all');
  assert.match(text, /20 Н·м/); assert.match(text, /65 Н·м/);
  assert.match(text, /правая сторона опускается/); assert.match(text, /2 кг/);
  assert.doesNotMatch(text, /напряжени|электр|птиц|провод/);
});
test('lever calculations support decimal commas and metre arms', () => {
  const text = explain('Рычаг: слева 4 кг на плече 0,5 м, справа 6,5 кг на плече 1 м', '7', 'all');
  assert.match(text, /20 Н·м/); assert.match(text, /65 Н·м/);
  assert.match(explain('Рычаг: слева 4 кг на плече 20 см, справа 1 кг на плече 80 см', '7', 'all'), /находится в равновесии/);
});
test('Ohm is recognized as a word, not inside moments or arbitrary words', () => {
  assert.match(explain('Объясни закон Ома', '8', 'all'), /I = U \/ R/);
  assert.doesNotMatch(explain('Объясни моменты', '7', 'all'), /шагового напряжения|электроприбор/);
  assert.doesNotMatch(explain('Расскажи о доме', '7', 'all'), /шагового напряжения|электроприбор/);
});
test('a new topic wins over history; a short follow-up retains the last user problem', () => {
  assert.doesNotMatch(explain('Объясни закон Ома', '8', 'all', query), /Правило рычага/);
  assert.match(explain('Объясни ещё проще', '7', 'all', query), /65 Н·м/);
  assert.match(explain('Рычаг', '7', 'all'), /укажите обе массы/);
});
test('the real chat API answers the screenshot question correctly without an AI key', async () => {
  const response = await createWorker({}).fetch(new Request('https://example.test/api/chat', {method:'POST',body:JSON.stringify({grade:7,messages:[{role:'user',content:query}]})}));
  const stream = await response.text();
  assert.equal(response.status,200);
  assert.match(stream,/65 Н·м/); assert.match(stream,/правая сторона опускается/);
  assert.doesNotMatch(stream,/шагового напряжения/);
});
