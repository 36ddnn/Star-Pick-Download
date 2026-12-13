(function (global) {
 'use strict';
 const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(max,value));
 let cleanup=null;
 function mount(root=document){
  if(cleanup)cleanup();
  const abort=new AbortController(),signal=abort.signal;
  const motion=global.matchMedia('(prefers-reduced-motion: reduce)');
  const html=root.documentElement||root.ownerDocument.documentElement;
  html.classList.add('has-js');
  root.querySelectorAll('[data-material-pick][disabled],[data-compare-input][disabled],[data-flip][disabled],[data-scroll-to][disabled]').forEach(el=>el.disabled=false);
  const listen=(el,event,fn,options={})=>el.addEventListener(event,fn,{...options,signal});
  const studio=root.querySelector('[data-parallax]');
  const names={ice:'冰透',amber:'暖铜',ink:'墨色'};
  if(studio){
   root.querySelectorAll('[data-material-pick]').forEach(button=>listen(button,'click',()=>{
    const material=button.dataset.materialPick;
    studio.dataset.material=material;
    root.querySelectorAll('[data-material-pick]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    const status=root.querySelector('#material-status');if(status)status.textContent='当前：'+names[material];
   }));
   let pending=0,position=null;
   const reset=()=>studio.querySelectorAll('[data-depth]').forEach(el=>{el.style.setProperty('--parallax-x','0px');el.style.setProperty('--parallax-y','0px')});
   listen(studio,'pointermove',event=>{
    if(motion.matches||event.pointerType==='touch')return;
    const r=studio.getBoundingClientRect();position={x:clamp((event.clientX-r.left)/r.width)*2-1,y:clamp((event.clientY-r.top)/r.height)*2-1};
    if(pending)return;
    pending=global.requestAnimationFrame(()=>{pending=0;if(!position||motion.matches)return;studio.querySelectorAll('[data-depth]').forEach(el=>{const depth=Number(el.dataset.depth)||0;el.style.setProperty('--parallax-x',(position.x*depth).toFixed(2)+'px');el.style.setProperty('--parallax-y',(position.y*depth).toFixed(2)+'px')})});
   },{passive:true});
   listen(studio,'pointerleave',()=>{position=null;reset()});
   listen(motion,'change',()=>{if(motion.matches)reset()});
   signal.addEventListener('abort',()=>{if(pending)global.cancelAnimationFrame(pending);reset()},{once:true});
  }
  const compare=root.querySelector('[data-compare]'),range=root.querySelector('[data-compare-input]');
  if(compare&&range){
   const update=()=>{const value=clamp(Number(range.value),0,100);compare.style.setProperty('--compare',value+'%');range.setAttribute('aria-valuetext','精修画面显示'+value+'%');const output=root.querySelector('#compare-status');if(output)output.textContent='精修画面显示'+value+'%'};
   listen(range,'input',update);update();
  }
  const flip=root.querySelector('[data-flip]');
  if(flip){
   const card=root.getElementById?root.getElementById(flip.getAttribute('aria-controls')):root.querySelector('#'+flip.getAttribute('aria-controls'));
   if(card)listen(flip,'click',()=>{
    const expanded=flip.getAttribute('aria-expanded')!=='true';
    flip.setAttribute('aria-expanded',String(expanded));card.classList.toggle('is-flipped',expanded);
    flip.textContent=expanded?'返回作品正面':'查看设计细节';
    card.querySelector('.flip-front')?.setAttribute('aria-hidden',String(expanded));card.querySelector('.flip-back')?.setAttribute('aria-hidden',String(!expanded));
    const output=root.querySelector('#flip-status');if(output)output.textContent=expanded?'当前显示设计细节':'当前显示作品正面';
   });
  }
  const story=root.querySelector('[data-scroll-story]');
  if(story){
   const steps=Array.from(story.querySelectorAll('[data-story-step]')),buttons=Array.from(story.querySelectorAll('[data-scroll-to]'));
   let scheduled=0;
   const setStep=index=>{
    steps.forEach((el,i)=>el.hidden=motion.matches?false:i!==index);
    buttons.forEach((b,i)=>{if(i===index)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
    story.dataset.step=String(index);
   };
   const update=()=>{
    scheduled=0;
    const rect=story.getBoundingClientRect(),distance=Math.max(1,story.offsetHeight-global.innerHeight);
    const progress=clamp(-rect.top/distance),index=Math.min(steps.length-1,Math.floor(progress*steps.length));
    setStep(index);
   };
   const schedule=()=>{if(!scheduled)scheduled=global.requestAnimationFrame(update)};
   buttons.forEach(button=>listen(button,'click',()=>{
    const index=Number(button.dataset.scrollTo);
    if(motion.matches){steps[index].scrollIntoView({behavior:'auto',block:'center'});setStep(index);return;}
    const start=global.scrollY+story.getBoundingClientRect().top;
    const distance=Math.max(1,story.offsetHeight-global.innerHeight);
    global.scrollTo({top:start+distance*((index+.3)/steps.length),behavior:'auto'});setStep(index);
   }));
   listen(global,'scroll',schedule,{passive:true});listen(global,'resize',schedule,{passive:true});listen(motion,'change',update);update();
   signal.addEventListener('abort',()=>{if(scheduled)global.cancelAnimationFrame(scheduled);steps.forEach(el=>el.hidden=false)},{once:true});
  }
  cleanup=()=>{abort.abort();html.classList.remove('has-js');cleanup=null};
  return cleanup;
 }
 global.AestheticMotion={mount,destroy(){if(cleanup)cleanup()},clamp};
 if(global.document){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>mount(document),{once:true});else mount(document)}
})(typeof window==='undefined'?globalThis:window);
