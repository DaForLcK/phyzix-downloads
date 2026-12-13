import test from 'node:test';
import assert from 'node:assert/strict';
import {ENGINEERING_CATALOG} from '../src/data/engineeringCatalog';
import {ENGINEERING_ANSWERS} from '../src/data/engineeringAnswers';
import {checkEngineeringAnswer as check,parseEngineeringNumber as parse} from '../src/utils/checkEngineeringAnswer';
const field=(id:string,index=0)=>ENGINEERING_ANSWERS[id].fields[index];
test('every challenge has checked answers and nonempty targeted hints',()=>{
  assert.equal(Object.keys(ENGINEERING_ANSWERS).length,50);
  for(const entry of ENGINEERING_CATALOG){
    const fields=ENGINEERING_ANSWERS[entry.id].fields;
    assert.ok(fields.length>0,entry.id);
    for(const answer of fields){
      assert.ok(answer.hints.length>=2 && answer.hints.every(Boolean),entry.id);
      assert.equal(check(answer,'').state,'missing');
      assert.equal(check(answer,String(answer.value)).state,'correct',entry.id+' '+answer.label);
      if(answer.kind==='number'){
        assert.ok(Number.isFinite(answer.value));
        assert.equal(check(answer,`${answer.value} ${answer.unit}`).state,'correct',entry.id+' units');
        assert.equal(check(answer,answer.value===0?'1':String(answer.value*2)).state,'wrong',entry.id+' rejects wrong value');
        if(answer.value!==0) assert.equal(check(answer,'0').state,'wrong',entry.id+' must reject zero');
      } else assert.equal(check(answer,'not-a-choice').state,'wrong');
    }
  }
});
test('decimal commas, SI conversion, scientific notation and fractions work',()=>{
  assert.equal(check(field('g7-1',1),'3 МПа').state,'correct');
  assert.equal(check(field('g7-6'),'28,57 л').state,'correct');
  assert.equal(check(field('g7-5',1),'0.004 м').state,'correct');
  assert.equal(check(field('g8-1'),'3,5 мин').state,'correct');
  assert.equal(check(field('g10-6'),'1/3 доля').state,'correct');
  assert.equal(check(field('g11-4'),'0,288 мкА').state,'correct');
  assert.equal(check(field('g11-8'),'6,61 × 10⁻²⁴ кг·м/с').state,'correct');
  assert.equal(check(field('g11-7'),'3.73*10^19 фотонов').state,'correct');
  assert.equal(check(field('g8-10',1),'10⁻⁵ с').state,'correct');
});
test('wrong dimensions, wrong signs, prefixes and substring matches are rejected',()=>{
  assert.equal(check(field('g7-1'),'100 Па').state,'invalid');
  assert.equal(check(field('g7-1'),'1100').state,'wrong');
  assert.equal(check(field('g9-9'),'1,6 Н').state,'wrong');
  assert.equal(check(field('g9-9'),'-1,6 Н').state,'correct');
  assert.equal(check(field('g11-1'),'19,2 мВт').state,'wrong');
  assert.equal(check(field('g11-8'),'0').state,'wrong');
  assert.equal(check(field('g11-8'),'6.61e-24 неведомаяединица').state,'invalid');
  for(const text of ['Infinity','NaN','1/0','1e999','1+2','alert(1)','1;console.log(1)']) assert.equal(parse(text),null,text);
});
test('catalog answer keys cover physical traps and independently computed results',()=>{
  const numeric=(id:string,index:number)=>{const answer=field(id,index);assert.equal(answer.kind,'number');return Number(answer.value);};
  assert.ok(Math.abs(numeric('g7-6',0)-.02857142857)<1e-10); // removing external volume changes buoyancy too
  assert.equal(numeric('g7-7',1),4800); // input power includes efficiency loss
  assert.equal(numeric('g8-4',0),192000);
  assert.equal(numeric('g8-9',2),7200);
  assert.ok(Math.abs(numeric('g9-6',2)-.16)<1e-12);
  assert.equal(numeric('g9-10',1),300);
  assert.equal(numeric('g10-3',0),24.25);
  assert.equal(numeric('g10-4',0),18.75);
  assert.ok(Math.abs(numeric('g10-7',0)-7.08)<1e-10);
  assert.equal(numeric('g11-1',0),19.2);
  assert.ok(Math.abs(numeric('g11-2',0)-6)<1e-12);
  assert.equal(numeric('g11-9',1),6);
  assert.ok(Math.abs(numeric('g11-10',0)-4.175)<1e-10);
});
