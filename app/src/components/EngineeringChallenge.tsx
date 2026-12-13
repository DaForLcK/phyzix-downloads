import { ContextHelper } from './ContextHelper';
import React,{useState} from 'react';
import {CheckCircle2,Lightbulb,RotateCcw} from 'lucide-react';
import type {EngineeringEntry} from '../data/engineeringCatalog';
import {ENGINEERING_ANSWERS} from '../data/engineeringAnswers';
import {checkEngineeringAnswer,type AnswerCheck} from '../utils/checkEngineeringAnswer';

export function EngineeringChallenge({entry}:{entry:EngineeringEntry}) {
  const answerSet=ENGINEERING_ANSWERS[entry.id];
  const [inputs,setInputs]=useState<string[]>(answerSet.fields.map(()=>''));
  const [feedback,setFeedback]=useState<(AnswerCheck|null)[]>(answerSet.fields.map(()=>null));
  const [hintLevels,setHintLevels]=useState<number[]>(answerSet.fields.map(()=>0));
  const correctCount=feedback.filter(result=>result?.state==='correct').length;
  const checked=feedback.some(Boolean), complete=correctCount===answerSet.fields.length;
  const update=(index:number,value:string)=>{setInputs(old=>old.map((x,i)=>i===index?value:x));setFeedback(old=>old.map((x,i)=>i===index?null:x));};
  const reset=()=>{setInputs(answerSet.fields.map(()=>''));setFeedback(answerSet.fields.map(()=>null));setHintLevels(answerSet.fields.map(()=>0));};
  const submit=(event:React.FormEvent)=>{
    event.preventDefault();
    const results=answerSet.fields.map((field,i)=>checkEngineeringAnswer(field,inputs[i]));
    setFeedback(results);
    setHintLevels(old=>old.map((level,i)=>results[i].state==='wrong'||results[i].state==='invalid'?Math.min(level+1,answerSet.fields[i].hints.length):level));
  };
  return <section className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-5 sm:p-6 space-y-4">
    <div><h3 className="font-bold text-white">4. 📐 ИНЖЕНЕРНЫЙ ВЫЗОВ</h3><p className="text-xs text-amber-400 mt-1">Тренировочная задача · {entry.grade<=9?'основа для ОГЭ':'уровень школьной подготовки к ЕГЭ'}</p></div>
    <p className="text-sm leading-relaxed text-slate-300">{entry.challenge}</p>
    {answerSet.note&&<p className="rounded-lg bg-slate-900/70 p-3 text-xs text-slate-400">{answerSet.note}</p>}
    <form onSubmit={submit} noValidate className="space-y-4">
      <p className="text-xs text-slate-400">Заполните все части ответа. Допускается округление до 1%. Можно вводить десятичную запятую, запись 1,5e3 и число с единицей измерения.</p>
      {answerSet.fields.map((field,index)=>{
        const result=feedback[index], wrong=result?.state==='wrong'||result?.state==='invalid';
        const inputId=`challenge-${entry.id}-${index}`, feedbackId=inputId+'-feedback', hintId=inputId+'-hint';
        return <div key={inputId} className="space-y-2 rounded-xl border border-slate-700 bg-slate-950/50 p-3 sm:p-4">
          <label htmlFor={inputId} className="block text-sm font-semibold text-slate-200">{field.label}{field.kind==='number'&&<span className="ml-2 text-xs font-normal text-amber-300">{field.unit}</span>}</label>
          {field.kind==='number'?<input id={inputId} type="text" value={inputs[index]} onChange={e=>update(index,e.target.value)} maxLength={200} autoComplete="off" spellCheck={false} aria-invalid={wrong||result?.state==='missing'?true:undefined} aria-describedby={[feedbackId,...(wrong?[hintId]:[])].join(' ')} placeholder={`Ответ в ${field.unit}`} className="w-full sm:max-w-sm rounded-xl border border-slate-600 bg-slate-900 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"/>
          :<select id={inputId} value={inputs[index]} onChange={e=>update(index,e.target.value)} aria-invalid={wrong||result?.state==='missing'?true:undefined} aria-describedby={feedbackId} className="w-full rounded-xl border border-slate-600 bg-slate-900 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-sky-400"><option value="">Выберите ответ</option>{field.options.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select>}
          <div id={feedbackId} aria-live="polite" className={`text-xs ${result?.state==='correct'?'text-emerald-300':'text-amber-300'}`}>{result?.message}</div>
          {wrong&&<div id={hintId} className="space-y-2 rounded-lg border border-amber-500/20 bg-amber-500/10 p-3"><p className="flex items-center gap-1.5 text-xs font-bold text-amber-300"><Lightbulb className="w-3.5 h-3.5"/>Подсказка</p>{field.hints.slice(0,Math.max(1,hintLevels[index])).map(hint=><p key={hint} className="text-xs leading-relaxed text-slate-300">{hint}</p>)}{hintLevels[index]<field.hints.length&&<button type="button" onClick={()=>setHintLevels(old=>old.map((level,i)=>i===index?Math.min(level+1,field.hints.length):level))} className="text-xs underline underline-offset-2 text-amber-300">Ещё подсказка</button>}</div>}
        </div>;
      })}
      <div className="flex flex-wrap items-center gap-3"><button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950"><CheckCircle2 className="w-4 h-4"/>Проверить ответ</button><button type="button" onClick={reset} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-3 py-2.5 text-xs text-slate-400 hover:text-white"><RotateCcw className="w-3.5 h-3.5"/>Начать заново</button></div>
      {checked&&<div role="status" className={`rounded-xl border p-3 text-sm ${complete?'border-emerald-500/30 bg-emerald-500/10 text-emerald-300':'border-slate-700 text-slate-300'}`}>{complete?'Все ответы верны! Инженерный вызов пройден.':`Верно ${correctCount} из ${answerSet.fields.length}. Исправьте остальные ответы и проверьте ещё раз.`}</div>}
    </form>
    <ContextHelper title="Помощник по вызову" options={[
      { id: 'plan', label: 'С чего начать?', content: 'Найдите в условии данные для каждого поля. Определите, что нужно вычислить или объяснить: ' + answerSet.fields.map(field => field.label).join(', ') + '.' },
      { id: 'formula', label: 'Какие формулы нужны?', content: entry.hints.join('\n') },
      ...(checked ? [{ id: 'feedback', label: 'Что исправить?', content: answerSet.fields.map((field, i) => {
        const result = feedback[i];
        const hint = result?.state === 'wrong' || result?.state === 'invalid' ? field.hints[0] : '';
        return [field.label, result?.message ?? 'Проверьте этот ответ заново.', hint].filter(Boolean).join('. ');
      }).join('\n') }] : []),
    ]} />
  </section>;
}
