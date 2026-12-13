import {useEffect,useRef,useState} from 'react';
export function useEngineeringAnimation() {
  const rootRef=useRef<HTMLDivElement>(null);
  const clock=useRef(0);
  const [time,setTime]=useState(0);
  const [playing,setPlaying]=useState(()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [visible,setVisible]=useState(!document.hidden);
  const [inView,setInView]=useState(true);
  const [speed,setSpeed]=useState(1);
  useEffect(()=>{
    const updateVisibility=()=>setVisible(!document.hidden);
    document.addEventListener('visibilitychange',updateVisibility);
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    const reduce=()=>{if(motion.matches)setPlaying(false);};
    motion.addEventListener('change',reduce);
    const observer=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(([entry])=>setInView(entry.isIntersecting),{rootMargin:'100px'}):null;
    if(rootRef.current)observer?.observe(rootRef.current);
    return()=>{document.removeEventListener('visibilitychange',updateVisibility);motion.removeEventListener('change',reduce);observer?.disconnect();};
  },[]);
  const running=playing&&visible&&inView;
  useEffect(()=>{
    if(!running)return;
    let frame=0,last:number|undefined,rendered:number|undefined;
    const tick=(timestamp:number)=>{
      if(last!==undefined)clock.current+=Math.min((timestamp-last)/1000,.1)*speed;
      last=timestamp;
      if(rendered===undefined||timestamp-rendered>=1000/30){setTime(clock.current);rendered=timestamp;}
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return()=>cancelAnimationFrame(frame);
  },[running,speed]);
  const restart=()=>{clock.current=0;setTime(0);};
  return {rootRef,time,playing,running,speed,setSpeed,setPlaying,restart};
}
