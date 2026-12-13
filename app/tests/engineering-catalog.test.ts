import test from 'node:test';
import assert from 'node:assert/strict';
import { ENGINEERING_CATALOG } from '../src/data/engineeringCatalog';
test('the full catalogue has every requested item, descriptions, challenges and working models', () => {
  assert.equal(ENGINEERING_CATALOG.length,50);
  assert.equal(new Set(ENGINEERING_CATALOG.map(entry=>entry.id)).size,50);
  for(const grade of [7,8,9,10,11]) {
    const entries=ENGINEERING_CATALOG.filter(entry=>entry.grade===grade);
    assert.equal(entries.length,10,`${grade} class`);
    for(let i=1;i<=10;i++) assert.ok(entries.some(entry=>entry.id===`g${grade}-${i}`));
  }
  for(const entry of ENGINEERING_CATALOG) {
    assert.ok(entry.title && entry.essence && entry.connections && entry.challenge && entry.profession,entry.id);
    assert.equal(entry.gradeLaws.length,2,entry.id);
    assert.ok(entry.gradeLaws.every(law=>law.name && law.connection));
    assert.ok(entry.hints.length>0,entry.id);
    assert.ok(entry.model && entry.model.parameters.length===3,entry.id);
    assert.equal(new URL(entry.source.url).protocol,'https:',entry.id);
  }
});
