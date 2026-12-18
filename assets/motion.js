/* Twinthos motion engine: masked word reveals, scroll reveals, reading progress.
   Progressive: without JS, or with reduced motion, everything is simply visible. */
(function(){
'use strict';
var d=document, r=d.documentElement;
if(!('IntersectionObserver' in window)) return;
var reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
if(reduced.matches) return;
r.classList.add('motion');

/* ── reading progress ── */
var bar=d.createElement('div'); bar.id='m-progress'; bar.setAttribute('aria-hidden','true');
d.body.appendChild(bar);
var tick=false;
function prog(){
  tick=false;
  var h=d.documentElement.scrollHeight-window.innerHeight;
  var p=h>0?Math.min(1,Math.max(0,window.scrollY/h)):0;
  bar.style.transform='scaleX('+p.toFixed(4)+')';
}
function onScroll(){ if(!tick){ tick=true; requestAnimationFrame(prog); } }
window.addEventListener('scroll',onScroll,{passive:true});
window.addEventListener('resize',onScroll);
prog();

/* ── split a heading into masked words ── */
var wordIndex=0;
function splitWords(el){
  var walker=d.createTreeWalker(el,NodeFilter.SHOW_TEXT,null,false);
  var nodes=[],n;
  while((n=walker.nextNode())){
    if(n.nodeValue && n.nodeValue.replace(/\s+/g,'') ) nodes.push(n);
  }
  nodes.forEach(function(node){
    var parts=node.nodeValue.split(/(\s+)/);
    var frag=d.createDocumentFragment();
    parts.forEach(function(p){
      if(!p) return;
      if(/^\s+$/.test(p)){ frag.appendChild(d.createTextNode(' ')); return; }
      var w=d.createElement('span'); w.className='w';
      var s=d.createElement('span'); s.textContent=p;
      w.style.setProperty('--i',wordIndex++);
      w.appendChild(s); frag.appendChild(w);
    });
    if(node.parentNode) node.parentNode.replaceChild(frag,node);
  });
}

/* Headings split into words on first paint. */
function prep(){
  var heads=d.querySelectorAll('main h1, main h2');
  Array.prototype.forEach.call(heads,function(h){
    if(h.closest('[data-nosplit]')||h.querySelector('img,svg,video')) return;
    if(!h.textContent.trim()) return;
    h.setAttribute('data-split','');
    splitWords(h);
  });
}

/* ── reveal on enter ── */
var io=new IntersectionObserver(function(entries){
  entries.forEach(function(e){
    if(e.isIntersecting){ e.target.classList.add('is-in'); io.unobserve(e.target); }
  });
},{threshold:0.12,rootMargin:'0px 0px -6% 0px'});

/* Tag page blocks so they rise in as they arrive. */
function tagBlocks(){
  var sel='main .wrap > *, main section > .wrap, main section > *';
  var seen=new Set?new Set():null;
  var list=d.querySelectorAll(sel);
  var groups=new Map();
  Array.prototype.forEach.call(list,function(el){
    if(el.closest('header,footer,nav,dialog,form')) return;
    if(el.hasAttribute('data-split')) return;
    if(el.tagName==='SCRIPT'||el.tagName==='STYLE') return;
    var parent=el.parentElement;
    var i=groups.get(parent)||0;
    if(i>7) return;
    groups.set(parent,i+1);
    el.setAttribute('data-rv','');
    el.style.setProperty('--d',(i*70)+'ms');
    io.observe(el);
  });
}

function go(){
  prep();
  tagBlocks();
  Array.prototype.forEach.call(d.querySelectorAll('[data-split]'),function(h){
    // headings inside the first viewport animate on load, the rest on scroll
    var rect=h.getBoundingClientRect();
    if(rect.top < window.innerHeight*0.95){
      requestAnimationFrame(function(){ requestAnimationFrame(function(){ h.classList.add('is-in'); }); });
    } else {
      io.observe(h);
    }
  });
}

if(d.readyState==='loading') d.addEventListener('DOMContentLoaded',go);
else go();

reduced.addEventListener&&reduced.addEventListener('change',function(){
  if(reduced.matches){ r.classList.remove('motion'); bar.style.display='none'; }
});

})();
