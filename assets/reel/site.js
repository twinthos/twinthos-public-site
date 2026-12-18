/* Twinthos home: the check (live hero), the demo, the job switches, the seal. No dependencies. */
(()=>{
'use strict';
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));
const root=document.documentElement,reduced=matchMedia('(prefers-reduced-motion: reduce)');
const clip=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));

/* ── navigation ── */
function menu(open){const n=$('#navigation'),h=$('#hamburger');if(!n||!h)return;n.classList.toggle('open',open);h.setAttribute('aria-expanded',String(open));h.setAttribute('aria-label',open?'Close navigation':'Show navigation')}
const ham=$('#hamburger');
if(ham){ham.onclick=()=>menu(!$('#navigation').classList.contains('open'));document.addEventListener('click',e=>{if(!e.target.closest('#hamburger'))menu(false)});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#navigation').classList.contains('open')){menu(false);ham.focus()}});}

/* ── the check: five beats, 15 seconds, clickable ── */
const check=$('#stage'),chaps=$$('.chapter'),playBtn=$('#play'),theatre=$('#film'),amt=$('#amt');
const BEAT=3000,N=5,TOTAL=BEAT*N;
let beat=0,clock=0,playing=!reduced.matches,last=0,onScreen=true;

function setBeat(i){
  beat=i;
  if(check)check.dataset.beat=String(i+1);
  chaps.forEach((c,k)=>{c.classList.toggle('current',k===i);c.setAttribute('aria-pressed',String(k===i))});
}
function draw(){
  chaps.forEach((c,k)=>c.style.setProperty('--played',clip((clock-k*BEAT)/BEAT).toFixed(3)));
}
function frame(now){
  if(!last)last=now;
  const dt=Math.min(now-last,120);last=now;
  if(playing&&onScreen)clock=(clock+dt)%TOTAL;
  const i=Math.floor(clock/BEAT)%N;
  if(i!==beat)setBeat(i);
  draw();
  requestAnimationFrame(frame);
}
if(check&&chaps.length){
  setBeat(0);draw();requestAnimationFrame(frame);
  chaps.forEach((c,i)=>c.addEventListener('click',()=>{clock=i*BEAT;setBeat(i);draw()}));
  if(playBtn)playBtn.addEventListener('click',()=>{
    playing=!playing;
    theatre.classList.toggle('is-paused',!playing);
    playBtn.setAttribute('aria-label',playing?'Pause film':'Play film');
  });
  if(reduced.matches){playing=false;clock=2*BEAT;setBeat(2);draw();theatre.classList.add('is-paused');}
  if('IntersectionObserver' in window){
    new IntersectionObserver(es=>{onScreen=es[0].isIntersecting;},{threshold:.15}).observe(theatre);
  }
  document.addEventListener('visibilitychange',()=>{last=0;});
  reduced.addEventListener&&reduced.addEventListener('change',()=>{if(reduced.matches){playing=false;clock=2*BEAT;setBeat(2);draw();theatre.classList.add('is-paused');playBtn&&playBtn.setAttribute('aria-label','Play film');}});
}

/* ── the demo: signed days, the gap, the draft ── */
const quantity=$('#delivered'),days=$$('.days .day'),dialog=$('#response'),pounds=n=>'£'+n.toLocaleString('en-GB');
let n=10;
function update(a){
  n=Math.round(clip(a,0,12));
  const delta=300*(12-n);
  if(quantity){quantity.value=n;quantity.style.setProperty('--pct',n/12*100+'%');quantity.setAttribute('aria-valuetext',n+' signed off out of 12 days billed');}
  $('#qty').value=n;$('#plus').disabled=n===12;$('#minus').disabled=n===0;
  $('#legend').textContent=delta?'To query':'Difference';
  $('#dval').textContent=n+' × £300';
  $('#actual').textContent=pounds(n*300);
  $('#difference').textContent=pounds(delta);
  $('#see span').textContent=delta?'Read the draft':'Review the match';
  days.forEach((i,j)=>i.classList.toggle('missing',j>=n));
  $('#review-title').textContent=delta?'Draft to supplier':'All 12 days are signed';
  $('#query').textContent=delta?(n===0?'Our records show no signed timesheets for the 12 contractor days invoiced. Could you confirm the correct schedule?':`We have signed timesheets for ${n} of the 12 contractor days invoiced. Could you confirm the ${n===11?'missing day':`${12-n} days without sign-off`}?`):'The invoice, order and signed timesheets agree. No supplier query is needed.';
  $('#matched').textContent=n+' × £300 = '+pounds(n*300);
  $('#gap').textContent=pounds(delta);
  $('#reason').textContent=delta?'On hold. Your team decides whether to send this draft.':'Ready for a person to review. Twinthos cannot authorise this payment.';
}
const dayStep=()=>update(n+1);
if(quantity){
  quantity.oninput=()=>update(+quantity.value);
  $('#minus').onclick=()=>update(n-1);
  $('#plus').onclick=dayStep;
  $('#see').onclick=()=>{if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','')};
  $('#dismiss').onclick=()=>dialog.close?dialog.close():dialog.removeAttribute('open');
  dialog.onclick=e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}};
  $('#save').onclick=()=>{
    const s=['Twinthos | Sample invoice review','','Contractor days: 12 at £300 each','Billed: £3,600','Signed off: '+$('#matched').textContent,'Difference: '+$('#gap').textContent,'',$('#review-title').textContent,$('#query').textContent,'',$('#reason').textContent,'Demo only. No email sent. No payment made.'].join('\r\n');
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([s],{type:'text/plain;charset=utf-8'}));a.download='Twinthos-sample-review.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  };
}

/* ── the three jobs: switch on scroll, or on tap ── */
const buttons=$$('.switches button'),track=$('.cases'),jobStage=$('.cases .stage'),layer=$('.pinned'),copy=$$('.examples article');
let idx=-1;
function change(i){if(i===idx)return;if(jobStage)jobStage.dataset.job=i;idx=i;buttons.forEach((b,k)=>{b.setAttribute('aria-pressed',i===k);copy[k].setAttribute('aria-hidden',i!==k);copy[k].inert=i!==k});}
function room(){return Math.max(0,track.offsetHeight-layer.offsetHeight)}
buttons.forEach((b,i)=>b.onclick=()=>{if(room()>20&&!reduced.matches){const dest=scrollY+track.getBoundingClientRect().top+(.07+i*.43)*room();window.scrollTo({top:dest,behavior:'smooth'})}change(i)});
if(buttons.length)change(0);

/* ── the page: reveal, floats, the seal ── */
function progress(){
  if(reduced.matches)return;
  const r=track.getBoundingClientRect(),m=room();
  if(r.top<innerHeight&&r.bottom>0){
    const f=clip(-r.top/Math.max(1,m));
    if(m>10&&r.top<1&&r.bottom>=innerHeight-8)change(Math.round(f*2));
    if(jobStage)jobStage.style.setProperty('--float',(Math.sin((f+.12)*Math.PI*3.2)*3.4)+'%');
    if(layer)layer.style.setProperty('--sweep',((f-.5)*12)+'%');
  }
  const end=$('.close'),seal=$('.seal');
  if(end&&seal){const e=end.getBoundingClientRect();if(e.top<innerHeight&&e.bottom>0)seal.style.setProperty('--end',`${clip((innerHeight-e.top)/(innerHeight+e.height))*160}deg`)}
  for(const a of $$('.reveal:not(.seen)')){if(a.getBoundingClientRect().top<innerHeight*.97){a.classList.add('seen');if(a.animate)a.animate([{transform:'translateY(40px)',opacity:.34},{transform:'translateY(0)',opacity:1}],{duration:730,easing:'cubic-bezier(.2,.72,.12,1)'})}}
}
let ticking=false;
function onScroll(){if(ticking)return;ticking=true;requestAnimationFrame(()=>{ticking=false;progress()})}
addEventListener('scroll',onScroll,{passive:true});
addEventListener('resize',()=>{ticking=false;progress()},{passive:true});
progress();
})();
