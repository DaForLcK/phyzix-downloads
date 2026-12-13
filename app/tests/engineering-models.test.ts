import test from 'node:test';
import assert from 'node:assert/strict';
import { ENGINEERING_MODELS } from '../src/data/engineeringModels';
import { evaluateEngineeringModel as evaluate } from '../src/utils/engineeringPhysics';
test('50 devices have three reachable sliders and working recommended settings', () => {
  assert.equal(Object.keys(ENGINEERING_MODELS).length,50);
  for (const [id,model] of Object.entries(ENGINEERING_MODELS)) {
    assert.equal(model.parameters.length,3,id);
    for (const p of model.parameters) {
      assert.ok(p.min<p.max && p.step>0 && p.value>=p.min && p.value<=p.max,id+' '+p.label);
      assert.ok(Math.abs((p.value-p.min)/p.step-Math.round((p.value-p.min)/p.step))<1e-6,id+' reachable');
    }
    const result=evaluate(model,model.parameters.map(p=>p.value));
    assert.ok(result.meets,id+' recommended settings should meet the stated condition');
    for (let mask=0;mask<8;mask++) {
      const values=model.parameters.map((p,i)=>mask&(1<<i)?p.max:p.min);
      for (const reading of evaluate(model,values).readings) assert.ok(Number.isFinite(reading.value),id+' '+reading.label);
    }
  }
});
test('units and core engineering calculations are correct', () => {
  assert.equal(evaluate(ENGINEERING_MODELS['g7-5'],[500,10,500]).readings[1].value,25000);
  assert.equal(evaluate(ENGINEERING_MODELS['g9-3'],[1,500,180]).meets,true);
  assert.equal(evaluate(ENGINEERING_MODELS['g9-8'],[200,10,24]).meets,false);
  assert.equal(evaluate(ENGINEERING_MODELS['g9-8'],[200,10,25]).meets,true);
  assert.equal(evaluate(ENGINEERING_MODELS['g10-6'],[600,300,100]).readings[0].value,50);
  assert.equal(evaluate(ENGINEERING_MODELS['g11-3'],[1000,2,20]).readings[1].value,400);
  assert.ok(Math.abs(evaluate(ENGINEERING_MODELS['g11-9'],[3.9,20200,24]).readings[2].value-38.4)<1);
});
