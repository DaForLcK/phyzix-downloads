import type {EngineeringModel,ModelKind} from '../data/engineeringModels';
export type EngineeringScene='submarine'|'vehicle'|'lever'|'press'|'membrane'|'gas'|'heat'|'window'|'ray'|'radiation'|'circuit'|'rocket'|'drone'|'lift'|'brake'|'spring'|'wave'|'echo'|'loop'|'gyro'|'wing'|'cycle'|'melt'|'capacitor'|'balloon'|'humidity'|'hammer'|'fission'|'induction'|'panel'|'absorption'|'resonance'|'conductor'|'laser'|'electron'|'orbit'|'plasma'|'suction';
export const ENGINEERING_SCENES:Record<ModelKind,EngineeringScene>={
  hovercraft:'vehicle',buoyancy:'submarine',support:'vehicle',lever:'lever',hydraulic:'press',barometer:'membrane',gas:'gas',thermal:'heat',transmission:'window',optics:'ray',radiation:'radiation',electric:'circuit',thrust:'rocket',lift:'drone',elevator:'lift',braking:'brake',oscillator:'spring',wave:'wave',echo:'echo',loop:'loop',gimbal:'gyro',wing:'wing',carnot:'cycle',melting:'melt',capacitor:'capacitor',balloon:'balloon',humidity:'humidity',pneumatic:'hammer',fission:'fission',induction:'induction',solar:'panel',absorption:'absorption',resonance:'resonance',magnetic:'conductor',beam:'laser',electron:'electron',relativity:'orbit',plasma:'plasma',suction:'suction',
};
export const clamp=(value:number,min=0,max=1)=>Math.max(min,Math.min(max,value));
export const cycle=(value:number)=>((value%1)+1)%1;
export const normalizedParameter=(model:EngineeringModel,values:number[],index:number)=>{
  const p=model.parameters[index];return clamp((values[index]-p.min)/(p.max-p.min));
};
export function pointOnSegments(points:[number,number][],phase:number):[number,number]{
  const lengths=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1]));
  let distance=cycle(phase)*lengths.reduce((a,b)=>a+b,0);
  for(let i=0;i<lengths.length;i++){
    if(distance<=lengths[i]||i===lengths.length-1){const fraction=lengths[i]?distance/lengths[i]:0;return [points[i][0]+(points[i+1][0]-points[i][0])*fraction,points[i][1]+(points[i+1][1]-points[i][1])*fraction];}
    distance-=lengths[i];
  }
  return points[0];
}
export function lightPacket(n1:number,n2:number,angleDeg:number,phase:number){
  const alpha=angleDeg*Math.PI/180,ratio=n1*Math.sin(alpha)/n2,tir=ratio>1;
  const beta=tir?alpha:Math.asin(clamp(ratio,-1,1));
  const first:[number,number]=[300-115*Math.sin(alpha),135-115*Math.cos(alpha)];
  const middle:[number,number]=[300,135];
  const last:[number,number]=[300+115*Math.sin(beta),135+(tir?-1:1)*115*Math.cos(beta)];
  const split=n1/(n1+(tir?n1:n2)),p=cycle(phase);
  const start=p<split?first:middle,end=p<split?middle:last,fraction=p<split?p/split:(p-split)/(1-split);
  return {first,middle,last,tir,point:[start[0]+(end[0]-start[0])*fraction,start[1]+(end[1]-start[1])*fraction] as [number,number]};
}
export function noiseSample(x:number,time:number,amplitude:number,frequency:number,phaseDeg:number){
  const theta=2*Math.PI*((2+frequency/250)*x-(.4+frequency/900)*time);
  const first=amplitude*Math.sin(theta),second=amplitude*Math.sin(theta+phaseDeg*Math.PI/180);
  return {first,second,sum:first+second};
}
