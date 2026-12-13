import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {ENGINEERING_MODELS} from '../src/data/engineeringModels';
import {EngineeringAnimation} from '../src/components/EngineeringAnimation';
import {evaluateEngineeringModel} from '../src/utils/engineeringPhysics';
import {ENGINEERING_SCENES,lightPacket,noiseSample,pointOnSegments} from '../src/utils/engineeringMotion';

test('all 50 animated devices render finite geometry at slider extremes and across playback',()=>{
  for(const [id,model] of Object.entries(ENGINEERING_MODELS)){
    assert.ok(ENGINEERING_SCENES[model.kind],id);
    for(let mask=0;mask<9;mask++){
      const values=model.parameters.map((p,i)=>mask===8?p.value:mask&(1<<i)?p.max:p.min);
      for(const time of [0,1.5,7]){
        const markup=renderToStaticMarkup(React.createElement(EngineeringAnimation,{model,values,result:evaluateEngineeringModel(model,values),time}));
        assert.ok(markup.includes('data-animation-scene='),id);
        assert.ok(!/NaN|Infinity|undefined/.test(markup),id+' invalid geometry');
        assert.ok(!markup.includes('???'),id+' broken text');
      }
    }
  }
});
test('phase cancellation persists while the sound wave travels',()=>{
  for(const t of [0,.1,2,9])for(const x of [0,.2,.6,1]){
    const sample=noiseSample(x,t,2,500,180);
    assert.ok(Math.abs(sample.sum)<1e-12);
    const inPhase=noiseSample(x,t,2,500,0);
    assert.equal(inPhase.sum,2*inPhase.first);
  }
});
test('light packets refract into the second medium or remain above the boundary under total reflection',()=>{
  const refracted=lightPacket(1,1.5,45,.9);
  assert.equal(refracted.tir,false);
  assert.ok(refracted.point[1]>135);
  const reflected=lightPacket(1.5,1,60,.9);
  assert.equal(reflected.tir,true);
  assert.ok(reflected.point[1]<135);
  const first=lightPacket(1,2,0,.1).point[1];
  const second=lightPacket(1,2,0,.2).point[1];
  const third=lightPacket(1,2,0,.7).point[1];
  const fourth=lightPacket(1,2,0,.8).point[1];
  assert.ok(Math.abs((second-first)/(fourth-third)-2)<1e-10);
});
test('flow packets travel at constant speed across unequal segments',()=>{
  assert.deepEqual(pointOnSegments([[0,0],[10,0],[10,30]],.5),[10,10]);
  assert.deepEqual(pointOnSegments([[0,0],[10,0],[10,30]],1),[0,0]);
});

test('each of the 150 physical controls changes visible SVG geometry, not just captions',()=>{
  const failures:string[]=[];
  for(const [id,model] of Object.entries(ENGINEERING_MODELS)){
    const geometry=(values:number[])=>[.8,2.3].map(time=>renderToStaticMarkup(React.createElement(EngineeringAnimation,{model,values,result:evaluateEngineeringModel(model,values),time})).split('</svg>')[0].replace(/aria-label="[^"]*"/g,'').replace(/<text\b[^>]*>[\s\S]*?<\/text>/g,'').replace(/eng-grid-[^" )]+/g,'eng-grid-ID')).join('');
    const base=model.parameters.map(p=>p.value),original=geometry(base);
    model.parameters.forEach((p,i)=>{
      const values=[...base];values[i]=p.value+p.step<=p.max?p.value+p.step:p.value-p.step;
      if(geometry(values)===original) failures.push(id+' '+p.label);
    });
  }
  assert.deepEqual(failures,[]);
});

test('different inventions never reuse an identical diagram, even with matching slider fractions',()=>{
  const seen=new Map<string,string>();
  for(const [id,model] of Object.entries(ENGINEERING_MODELS)){
    const values=model.parameters.map(p=>p.min+(p.max-p.min)*.5);
    const markup=renderToStaticMarkup(React.createElement(EngineeringAnimation,{model,values,result:evaluateEngineeringModel(model,values),time:1.3}));
    const diagram=markup.split('</svg>')[0].replace(/aria-label="[^"]*"/g,'').replace(/data-device-scene="[^"]*"/g,'').replace(/<text\b[^>]*>[\s\S]*?<\/text>/g,'').replace(/eng-grid-[^" )]+/g,'eng-grid-ID');
    assert.equal(seen.has(diagram),false,`${id} duplicates ${seen.get(diagram)}`);seen.set(diagram,id);
  }
});

test('hovercraft uses cushion pressure and camera gimbal uses motor feedback',()=>{
  const hover=ENGINEERING_MODELS['g7-2'];
  assert.equal(hover.kind,'hovercraft');
  assert.equal(evaluateEngineeringModel(hover,[600,8,750]).readings[1].value,6000);
  assert.equal(evaluateEngineeringModel(hover,[600,8,500]).meets,false);
  const gimbal=ENGINEERING_MODELS['g9-9'];
  assert.equal(gimbal.kind,'gimbal');
  assert.ok(Math.abs(evaluateEngineeringModel(gimbal,[.02,.1,5]).readings[0].value-.02*180/Math.PI)<1e-10);
});
