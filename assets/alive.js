/* Twinthos "alive sentinel" motion layer. No dependencies. Respects reduced motion. */
(function(){
'use strict';
var d=document,W=window,H=d.documentElement;
var RM=W.matchMedia('(prefers-reduced-motion: reduce)').matches;
var FINE=W.matchMedia('(pointer: fine)').matches;
H.classList.add('alive');
if(RM)H.classList.add('alive-still');
function el(t,c,h){var e=d.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;}
function ready(f){d.readyState!=='loading'?f():d.addEventListener('DOMContentLoaded',f);}
var pad=function(n){return(n<10?'0':'')+n;};

ready(function(){
var body=d.body;

/* 1. Living field: a dot lattice that breathes, follows the pointer and pings */
var cv=el('canvas','al-field');cv.setAttribute('aria-hidden','true');body.prepend(cv);
var cx=cv.getContext('2d'),w=0,h=0,mx=-999,my=-999,tmx=-999,tmy=-999,pings=[],t0=performance.now(),run=true,last=0;
var GAP=innerWidth<700?26:30;
function size(){w=cv.width=innerWidth;h=cv.height=innerHeight;}
size();addEventListener('resize',size);
addEventListener('pointermove',function(e){tmx=e.clientX;tmy=e.clientY;},{passive:true});
d.addEventListener('visibilitychange',function(){run=!d.hidden;if(run)requestAnimationFrame(draw);});
function ping(x,y){pings.push({x:x,y:y,t:performance.now()});if(pings.length>6)pings.shift();}
addEventListener('pointerdown',function(e){ping(e.clientX,e.clientY);},{passive:true});
setInterval(function(){if(!RM&&run)ping(Math.random()*w,Math.random()*h*.9);},2600);
function draw(now){
  if(!run)return;
  if(now-last<33&&!RM){requestAnimationFrame(draw);return;}
  last=now;
  mx+=(tmx-mx)*.12;my+=(tmy-my)*.12;
  cx.clearRect(0,0,w,h);
  var t=(now-t0)/1000,sy=(t*90)%(h+400)-200,sc=W.scrollY*.15%GAP;
  for(var y=-sc;y<h+GAP;y+=GAP){
    for(var x=GAP/2;x<w;x+=GAP){
      var a=.07,r=.9,dx=x-mx,dy=y-my,dd=dx*dx+dy*dy;
      if(dd<52000){var k=1-dd/52000;a+=k*.6;r+=k*1.4;}
      var sd=Math.abs(y-sy);if(sd<90){a+=(1-sd/90)*.22;}
      for(var i=0;i<pings.length;i++){
        var p=pings[i],age=(now-p.t)/1000,rad=age*260,pd=Math.abs(Math.sqrt((x-p.x)*(x-p.x)+(y-p.y)*(y-p.y))-rad);
        if(pd<22&&age<2.2){var f=(1-pd/22)*(1-age/2.2);a+=f*.7;r+=f*1.2;}
      }
      if(a>1)a=1;
      cx.fillStyle=a>.2?'rgba(120,170,255,'+a+')':'rgba(170,190,220,'+a+')';
      cx.fillRect(x-r/2,y-r/2,r,r);
    }
  }
  cx.fillStyle='rgba(77,134,255,.10)';cx.fillRect(0,sy,w,1);
  if(!RM)requestAnimationFrame(draw);
}
requestAnimationFrame(draw);

/* 2. Scroll progress + live sentinel status in the nav */
var bar=el('div','al-progress');bar.setAttribute('aria-hidden','true');body.appendChild(bar);
function prog(){var m=H.scrollHeight-innerHeight;bar.style.transform='scaleX('+(m>0?W.scrollY/m:0)+')';}
addEventListener('scroll',prog,{passive:true});prog();
var navIn=d.querySelector('.nav-in');
if(navIn){
  var st=el('span','al-status','<i></i><b>SENTINEL</b><em>LIVE</em><time>--:--:--</time>');st.setAttribute('aria-hidden','true');
  var brand=navIn.querySelector('.brand');brand&&brand.after(st);
  var tm=st.querySelector('time');
  var tick=function(){var n=new Date();tm.textContent=pad(n.getUTCHours())+':'+pad(n.getUTCMinutes())+':'+pad(n.getUTCSeconds())+' UTC';};
  tick();setInterval(tick,1000);
}

/* 3. Cursor (fine pointers only) */
if(FINE&&!RM){
  var cur=el('div','al-cursor');cur.setAttribute('aria-hidden','true');body.appendChild(cur);
  var dot=el('div','al-dot');dot.setAttribute('aria-hidden','true');body.appendChild(dot);
  var cxp=innerWidth/2,cyp=innerHeight/2,tx=cxp,ty=cyp;
  addEventListener('pointermove',function(e){tx=e.clientX;ty=e.clientY;dot.style.transform='translate('+tx+'px,'+ty+'px)';},{passive:true});
  (function loop(){cxp+=(tx-cxp)*.18;cyp+=(ty-cyp)*.18;cur.style.transform='translate('+cxp+'px,'+cyp+'px)';requestAnimationFrame(loop);})();
  d.addEventListener('pointerover',function(e){H.classList.toggle('al-hot',!!e.target.closest('a,button,summary,input,textarea,select,label,[role=button]'));});
  d.addEventListener('pointerdown',function(){H.classList.add('al-press');});
  d.addEventListener('pointerup',function(){H.classList.remove('al-press');});
}

/* 4. Headings rise word by word, eyebrows decode, numbers count */
var main=d.querySelector('main')||body;
var heads=main.querySelectorAll('h1,h2');
heads.forEach(function(hd){
  var walk=function(node){
    Array.prototype.slice.call(node.childNodes).forEach(function(n){
      if(n.nodeType===3){
        var parts=n.textContent.split(/(\s+)/),f=d.createDocumentFragment();
        parts.forEach(function(p){
          if(!p)return;
          if(/^\s+$/.test(p)){f.appendChild(d.createTextNode(p));return;}
          var o=el('span','al-w'),i=el('span','al-wi');i.textContent=p;o.appendChild(i);f.appendChild(o);
        });
        n.replaceWith(f);
      }else if(n.nodeType===1&&n.tagName!=='BR'&&n.tagName.toLowerCase()!=='svg'){walk(n);}
    });
  };
  walk(hd);
  hd.querySelectorAll('.al-wi').forEach(function(s,i){s.style.transitionDelay=(i*55)+'ms';});
  hd.classList.add('al-split');
});
var GLY='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<>+#';
function decode(e){
  if(e.dataset.alDone||e.children.length)return;e.dataset.alDone=1;
  var txt=e.textContent,n=0,max=txt.length;
  if(RM||max>90)return;
  e.style.minWidth=e.offsetWidth+'px';
  var id=setInterval(function(){
    n+=Math.max(1,max/22);
    var out='';for(var i=0;i<max;i++){var c=txt[i];out+=(i<n||/[\s\/·.,]/.test(c))?c:GLY[(Math.random()*GLY.length)|0];}
    e.textContent=out;if(n>=max){clearInterval(id);e.textContent=txt;}
  },38);
}

/* 5. Reveal on entry, staggered */
var sel='main section .wrap > *, main .sec > *, main article > *, footer .wrap > *';
var items=[].slice.call(d.querySelectorAll(sel)).filter(function(n){
  return !n.closest('.editorial-hero')&&!n.closest('.lum-vanish')&&n.offsetParent!==null&&n.getBoundingClientRect().top>innerHeight*.9;
});
items.forEach(function(n){n.classList.add('al-rv');});
var cards=main.querySelectorAll('.folio-option,.statement-rows > *,.operating-steps > *,details,table,blockquote,[class*="card"]:not(.al-core)');
cards.forEach(function(c){c.classList.add('al-card');});
if('IntersectionObserver' in W&&!RM){
  var io=new IntersectionObserver(function(es){
    es.forEach(function(en){
      if(!en.isIntersecting)return;
      var t=en.target;io.unobserve(t);
      var sib=t.parentNode?[].indexOf.call(t.parentNode.children,t):0;
      t.style.setProperty('--al-d',Math.min(sib,6)*70+'ms');
      t.classList.add('al-in');
      if(t.matches('.eyebrow'))decode(t);
      if(t.matches('h1,h2'))t.classList.add('al-on');
      t.querySelectorAll('.eyebrow').forEach(decode);
      t.querySelectorAll('h1,h2').forEach(function(x){x.classList.add('al-on');});
    });
  },{rootMargin:'0px 0px -6% 0px',threshold:.06});
  items.forEach(function(n){io.observe(n);});
  heads.forEach(function(x){io.observe(x);});
  d.querySelectorAll('.eyebrow').forEach(function(x){io.observe(x);});
}else{
  heads.forEach(function(x){x.classList.add('al-on');});items.forEach(function(n){n.classList.add('al-in');});
}
/* at the bottom of the page nothing stays hidden */
addEventListener('scroll',function(){if(W.scrollY+innerHeight>=H.scrollHeight-40){d.querySelectorAll('.al-rv:not(.al-in)').forEach(function(n){n.classList.add('al-in');});heads.forEach(function(x){x.classList.add('al-on');});}},{passive:true});
/* safety: headings in view always shown */
setInterval(function(){heads.forEach(function(x){var r=x.getBoundingClientRect();if(r.top<innerHeight&&r.bottom>0)x.classList.add('al-on');});},700);

/* 6. Edge light on cards and buttons, magnetic buttons */
d.addEventListener('pointermove',function(e){
  var c=e.target.closest&&e.target.closest('.al-card,.btn');
  if(!c)return;var r=c.getBoundingClientRect();
  c.style.setProperty('--mx',(e.clientX-r.left)+'px');c.style.setProperty('--my',(e.clientY-r.top)+'px');
},{passive:true});
if(FINE&&!RM){
  d.querySelectorAll('.btn').forEach(function(b){
    b.addEventListener('pointermove',function(e){var r=b.getBoundingClientRect();
      b.style.translate=((e.clientX-r.left-r.width/2)*.18)+'px '+((e.clientY-r.top-r.height/2)*.28)+'px';});
    b.addEventListener('pointerleave',function(){b.style.translate='';});
  });
}

/* 7. Home: the sentinel core */
var hero=d.querySelector('.editorial-hero');
if(hero){
  var desks=['ARREARS CHASE','COMPLIANCE FILE','REFERENCING','INVOICE RUN'];
  var ticks='';for(var i=0;i<120;i++){var lg=i%10===0;ticks+='<line x1="300" y1="'+(lg?26:36)+'" x2="300" y2="44" transform="rotate('+(i*3)+' 300 300)"/>';}
  var nodes='';desks.forEach(function(n,i){nodes+='<g class="al-node" style="--a:'+(i*90+45)+'deg"><circle r="5" cx="300" cy="92"/><circle class="al-halo" r="5" cx="300" cy="92"/></g>';});
  var core=el('div','al-core');core.setAttribute('aria-hidden','true');
  core.innerHTML='<svg viewBox="0 0 600 600">'+
    '<defs><radialGradient id="alg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#4D86FF" stop-opacity=".5"/><stop offset=".45" stop-color="#4D86FF" stop-opacity=".08"/><stop offset="1" stop-color="#4D86FF" stop-opacity="0"/></radialGradient>'+
    '<linearGradient id="alsw" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#7EC8FF" stop-opacity="0"/><stop offset=".7" stop-color="#7EC8FF" stop-opacity=".06"/><stop offset="1" stop-color="#9fd0ff" stop-opacity=".32"/></linearGradient></defs>'+
    '<circle cx="300" cy="300" r="300" fill="url(#alg)" class="al-breath"/>'+
    '<g class="al-r1">'+ticks+'</g>'+
    '<circle class="al-ring" cx="300" cy="300" r="208"/>'+
    '<g class="al-r3"><circle class="al-ring al-dash" cx="300" cy="300" r="176"/></g>'+
    '<g class="al-r2"><circle class="al-ring al-arc" cx="300" cy="300" r="236"/></g>'+
    '<g class="al-sweep"><path d="M300 300 L300 64 A236 236 0 0 1 467 133 Z" fill="url(#alsw)"/><line class="al-beam" x1="300" y1="300" x2="467" y2="133"/></g>'+
    '<g class="al-orbit">'+nodes+'</g>'+
    '<circle class="al-ring al-inner" cx="300" cy="300" r="96"/>'+
    '<circle cx="300" cy="300" r="6" class="al-heart"/><circle cx="300" cy="300" r="6" class="al-heart al-echo"/>'+
  '</svg>'+
  '<div class="al-readout"><b class="al-cnt">0</b><span>ITEMS CLOSED<br>THIS SESSION</span></div>';
  hero.appendChild(core);
  var log=el('div','al-log');log.setAttribute('aria-hidden','true');
  var logHead=el('div','al-loghead','<i></i>DESK ACTIVITY · SAMPLE FEED');
  var logWrap=el('div','al-logwrap');logWrap.setAttribute('aria-hidden','true');logWrap.appendChild(logHead);logWrap.appendChild(log);
  hero.appendChild(logWrap);
  var events=[
    ['ARREARS','Reminder 2 drafted · awaiting approval'],['COMPLIANCE','Gas safety cert filed · evidence pack built'],
    ['INVOICES','Invoice matched to payment'],['REFERENCING','Employer reference received · logged'],
    ['GATE','Out-of-limit action held for a human'],['ARREARS','Tenant replied · promise to pay recorded'],
    ['COMPLIANCE','EICR due in 30 days · owner notified'],['INVOICES','Supplier statement reconciled · 0 gaps'],
    ['REFERENCING','Right-to-rent check queued for review'],['GATE','Spend over threshold · paused for approval']];
  var ei=0,closed=0,cntEl=core.querySelector('.al-cnt');
  var push=function(){
    var e=events[ei++%events.length],n=new Date();
    var row=el('p','','<time>'+pad(n.getUTCHours())+':'+pad(n.getUTCMinutes())+':'+pad(n.getUTCSeconds())+'</time><b'+(e[0]==='GATE'?' class="al-hold"':'')+'>'+e[0]+'</b><span>'+e[1]+'</span>');
    log.prepend(row);while(log.children.length>4)log.lastChild.remove();
    if(e[0]!=='GATE'){closed++;cntEl.textContent=closed;}
    core.classList.remove('al-flash');void core.offsetWidth;core.classList.add('al-flash');
  };
  push();setTimeout(push,600);setTimeout(push,1200);
  if(!RM)setInterval(push,2600);
  if(FINE&&!RM){
    hero.addEventListener('pointermove',function(e){var r=hero.getBoundingClientRect();
      core.style.setProperty('--px',((e.clientX-r.left)/r.width-.5).toFixed(3));
      core.style.setProperty('--py',((e.clientY-r.top)/r.height-.5).toFixed(3));});
  }
}
});
})();
