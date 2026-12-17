(()=>{
'use strict';
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s)),root=document.documentElement,small=matchMedia('(max-aspect-ratio: 4/5)'),reduced=matchMedia('(prefers-reduced-motion: reduce)'),clip=(x,min=0,max=1)=>Math.max(min,Math.min(max,x));
const v=$('#film-player'),panel=$('.screen'),pin=$('.theatre'),rewind=$('#play'),backup=$('#backup'),parts=$$('.chapter'),stops=[.95,4.94,7.64,11.13,13.64];
let story=false,unavailable=false,pausedByHand=false,autoBlocked=false,present=-1,posterIndex=-1,raf=0,movieProgress=0,previous=-1,targetTime=null,lastScroll=-1,nowSeeking=false,slideClock=0,idx=-1,slideStart=0,controlLock=0;
function menu(open){$('#navigation').classList.toggle('open',open);$('#hamburger').setAttribute('aria-expanded',String(open));$('#hamburger').setAttribute('aria-label',open?'Close navigation':'Show navigation')}
$('#hamburger').onclick=()=>menu(!$('#navigation').classList.contains('open'));document.addEventListener('click',e=>{if(!e.target.closest('#hamburger'))menu(false)});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#navigation').classList.contains('open')){menu(false);$('#hamburger').focus()}});
const markPlaying=playing=>{panel.classList.toggle('is-paused',!playing);rewind.title=playing?'Pause film':'Play film';rewind.setAttribute('aria-label',rewind.title)};
function timeline(s){if(!isFinite(s))return;let i=clip(Math.floor(s/3),0,4);if(i!==present){present=i;parts.forEach((part,k)=>{part.classList.toggle('current',k===i);part.setAttribute('aria-pressed',String(k===i))})}parts.forEach((part,k)=>part.style.setProperty('--played',clip((s-k*3)/3).toFixed(3)))}
function showStill(n){if(posterIndex!==n){posterIndex=n;backup.querySelector('source').srcset='/assets/reel/timesheet-mobile-'+n+'.webp?v=mark3';backup.querySelector('img').src='/assets/reel/timesheet-4k-'+n+'.webp?v=mark3'}root.classList.remove('video-ready')}
function drawTime(){cancelAnimationFrame(raf);if(document.hidden||!onScreen())return;if(unavailable){let t=slideClock?((performance.now()-slideStart)/1000)%15:movieProgress;movieProgress=t;timeline(t);showStill(present);if(slideClock)raf=requestAnimationFrame(drawTime)}else if(!v.paused&&!v.ended){timeline(v.currentTime);raf=requestAnimationFrame(drawTime)}}
function onScreen(){let r=panel.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight}
function stillMode(){if(unavailable)return;unavailable=true;v.pause();showStill(Math.max(present,0));if(!pausedByHand&&!reduced.matches&&onScreen()&&!story)play()}
function play(){if(document.hidden||!onScreen())return;autoBlocked=false;if(unavailable){slideStart=performance.now()-movieProgress*1000;slideClock=1;markPlaying(true);drawTime();return}v.muted=true;let p=v.play();if(p)p.catch(e=>{if(e.name==='NotSupportedError')stillMode();else if(e.name!=='AbortError'){autoBlocked=true;markPlaying(false)}})}
function stop(){v.pause();slideClock=0;cancelAnimationFrame(raf);markPlaying(false)}
function seek(t){movieProgress=t;timeline(t);if(unavailable){showStill(present);return}targetTime=t;flush()}
function flush(){if(targetTime===null||v.readyState<1||v.seeking||unavailable)return;let t=targetTime;targetTime=null;if(Math.abs(t-v.currentTime)<.026)return;try{v.currentTime=t}catch(e){targetTime=t}}
v.addEventListener('seeked',()=>{if(!unavailable){root.classList.add('video-ready');flush()}});
v.addEventListener('loadedmetadata',flush);v.addEventListener('loadeddata',()=>{if(!unavailable)root.classList.add('video-ready')});
v.addEventListener('error',stillMode);v.addEventListener('playing',()=>{if(!unavailable){root.classList.add('video-ready');markPlaying(true);drawTime()}});v.addEventListener('pause',()=>{if(!unavailable)markPlaying(false)});
function toggle(){if((unavailable?slideClock:!v.paused)){pausedByHand=true;stop()}else{pausedByHand=false;story=false;targetTime=null;play()}}
rewind.onclick=toggle;v.onclick=toggle;parts.forEach((part,i)=>part.onclick=()=>{stop();story=true;pausedByHand=true;seek(stops[i])});
function usePref(){root.classList.toggle('anim',!reduced.matches);story=false;previous=-1;if(reduced.matches){pausedByHand=true;v.autoplay=false;stop();seek(.84)}else if(!pausedByHand){play()}layout()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else if(!pausedByHand&&!story&&!reduced.matches)play()});
function filmScroll(){const here=onScreen(),r=pin.getBoundingClientRect(),distance=r.height-panel.offsetHeight,progress=distance>0?clip(-r.top/distance):0;
 if(!here){if(!v.paused||slideClock)stop();previous=-2;return}
 if(reduced.matches||distance<10){if(previous===-2&&!pausedByHand&&!reduced.matches)play();previous=progress;return}
 if(Math.abs(progress-previous)<.0004)return;
 if(progress<.004){if(previous>.005||previous===-2){story=false;targetTime=null;seek(.15);if(!pausedByHand&&!autoBlocked)play()}previous=progress;return}
 if(!story||!v.paused||slideClock)stop();story=true;
 // Ease between clear views, avoiding a parked half-transition when the wheel stops.
 const z=progress*4,seg=Math.min(3,Math.floor(z)),q=z-seg,f=clip((q-.11)/.78),s=f*f*(3-2*f);
 let t=stops[seg]+(stops[seg+1]-stops[seg])*s;
 if(Math.abs(t-Math.round(t/3)*3)<.32)t=3*Math.round(t/3)+(t%3>1.5?-.35:.35);
 seek(t);previous=progress;
}
const quantity=$('#delivered'),days=$$('.days .day'),dialog=$('#response'),pounds=n=>'£'+n.toLocaleString('en-GB');let n=10;
function update(a){n=Math.round(clip(a,0,12));let delta=300*(12-n);quantity.value=n;quantity.style.setProperty('--pct',n/12*100+'%');quantity.setAttribute('aria-valuetext',`${n} signed off out of 12 days billed`);$('#qty').value=n;$('#plus').disabled=n===12;$('#minus').disabled=n===0;
 $('#legend').textContent=delta?'To query':'Difference';$('#dval').textContent=n+' × £300';$('#actual').textContent=pounds(n*300);$('#difference').textContent=pounds(delta);$('#see span').textContent=delta?'Read the draft':'Review the match';
 days.forEach((i,j)=>i.classList.toggle('missing',j>=n));
 $('#review-title').textContent=delta?'Draft to supplier':'All 12 days are signed';$('#query').textContent=delta?(n===0?'Our records show no signed timesheets for the 12 contractor days invoiced. Could you confirm the correct schedule?':`We have signed timesheets for ${n} of the 12 contractor days invoiced. Could you confirm the ${n===11?'missing day':`${12-n} days without sign-off`}?`):'The invoice, order and signed timesheets agree. No supplier query is needed.';
 $('#matched').textContent=n+' × £300 = '+pounds(n*300);$('#gap').textContent=pounds(delta);$('#reason').textContent=delta?'On hold. Your team decides whether to send this draft.':'Ready for a person to review. Twinthos cannot authorise this payment.'}
const dayStep=()=>update(n+1);quantity.oninput=()=>update(+quantity.value);$('#minus').onclick=()=>update(n-1);$('#plus').onclick=dayStep;$('#see').onclick=()=>{if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','')};$('#dismiss').onclick=()=>dialog.close?dialog.close():dialog.removeAttribute('open');dialog.onclick=e=>{if(e.target===dialog){let b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}};
$('#save').onclick=()=>{let s=['Twinthos | Sample invoice review','','Contractor days: 12 at £300 each','Billed: £3,600','Signed off: '+$('#matched').textContent,'Difference: '+$('#gap').textContent,'',$('#review-title').textContent,$('#query').textContent,'',$('#reason').textContent,'Demo only. No email sent. No payment made.'].join('\r\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([s],{type:'text/plain;charset=utf-8'}));a.download='Twinthos-sample-review.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
const buttons=$$('.switches button'),track=$('.cases'),stage=$('.stage'),layer=$('.pinned'),copy=$$('.examples article');let lastStep=0;
function change(i){if(i===idx)return;stage.dataset.job=i;idx=i;buttons.forEach((b,k)=>{b.setAttribute('aria-pressed',i===k);copy[k].setAttribute('aria-hidden',i!==k);copy[k].inert=i!==k})}
function room(){return Math.max(0,track.offsetHeight-layer.offsetHeight)}
buttons.forEach((b,i)=>b.onclick=()=>{if(room()>20&&!reduced.matches){let dest=scrollY+track.getBoundingClientRect().top+(.07+i*.43)*room();window.scrollTo({top:dest,behavior:'instant'})}change(i)});
function progress(){filmScroll();if(reduced.matches)return;
 let r=track.getBoundingClientRect(),m=room();if(r.top<innerHeight&&r.bottom>0){let f=clip(-r.top/Math.max(1,m));if(m>10&&r.top<1&&r.bottom>=innerHeight-8)change(Math.round(f*2));stage.style.setProperty('--float',(Math.sin((f+.12)*Math.PI*3.2)*3.4)+'%');layer.style.setProperty('--sweep',((f-.5)*12)+'%')}
 let end=$('.close').getBoundingClientRect();if(end.top<innerHeight&&end.bottom>0)$('.seal').style.setProperty('--end',`${clip((innerHeight-end.top)/(innerHeight+end.height))*160}deg`);
 for(let a of $$('.reveal:not(.seen)')){if(a.getBoundingClientRect().top<innerHeight*.97){a.classList.add('seen');if(a.animate)a.animate([{transform:'translateY(40px)',opacity:.34},{transform:'translateY(0)',opacity:1}],{duration:730,easing:'cubic-bezier(.2,.72,.12,1)'})}}
}
function layout(){track.classList.toggle('compact',$('.jobs').offsetHeight>innerHeight+2);progress()}
window.addEventListener('resize',layout);window.addEventListener('scroll',progress,{passive:true});window.addEventListener('pageshow',layout);reduced.addEventListener('change',usePref);small.addEventListener('change',()=>{if(!unavailable){root.classList.remove('video-ready');v.load();if(!story&&!pausedByHand)play();else seek(movieProgress)}});document.fonts.ready.then(layout);change(0);update(10);timeline(0);usePref();if(!v.canPlayType('video/mp4')||v.error)stillMode();
})();
