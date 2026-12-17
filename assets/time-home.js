/* Counterflow. Project emissive grains and woven curves onto one linear-light density field. */
function counterflow(canvas){
 'use strict';
 const ctx=canvas.getContext('2d',{alpha:false}); if(!ctx)return null;
 const sin=Math.sin,cos=Math.cos,pi=Math.PI,TAU=pi*2,min=Math.min,max=Math.max,sqrt=Math.sqrt,floor=Math.floor,pow=Math.pow;
 let salt=92717;function rnd(){salt=(Math.imul(salt,1664525)+1013904223)>>>0;return salt/4294967296}
 const G=16384,mask=G-1,K=G/TAU,S=new Float32Array(G),C=new Float32Array(G);
 for(let j=0;j<G;j++){S[j]=sin(j/K);C[j]=cos(j/K)}
 const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x),mix=(a,b,x)=>a+(b-a)*x;
 const pal=new Uint32Array(8192);
 for(let i=0;i<pal.length;i++){
   const u=i/26;
   const R=min(255,Math.round(3+252*(1-Math.exp(-.165*u))));
   const g=min(255,Math.round(5+250*(1-Math.exp(-.384*u))));
   const b=min(255,Math.round(11+244*(1-Math.exp(-1.56*u))));
   pal[i]=0xff000000|(b<<16)|(g<<8)|R;
 }
 let n=0,field,tex,pix,spare,low,glow,d,scale;
 function resize(side){
  const len=Math.max(336,Math.round(side/12)*12);if(n===len)return;n=canvas.width=canvas.height=len;
  field=new Float32Array(n*n);d=n/6;spare=new Float32Array(d*d);low=new Float32Array(d*d);glow=new Float32Array(d*d);tex=ctx.createImageData(n,n);pix=new Uint32Array(tex.data.buffer);scale=n/920;
 }
 function plot(x,y,z){if(x<1||y<1||x>=n-2||y>=n-2)return;let X=x|0,Y=y|0,u=x-X,v=y-Y,k=X+n*Y,j=z*(1-v),r=z*v;field[k]+=j*(1-u);field[k+1]+=j*u;field[k+n]+=r*(1-u);field[k+n+1]+=r*u;}
 function line(x,y,a,b,e){let dx=a-x,dy=b-y,l=sqrt(dx*dx+dy*dy),s=1+floor(l*1.15);e*=l/s;for(let j=0;j<s;j++)plot(x+j*dx/s,y+j*dy/s,e)}
 function blur(A,B,r){
  let v=1/(r*2+1);
  for(let j=0;j<d;j++){
   let a=0,b=0;
   for(let i=-r;i<d;i++){
    if(i+r<d){a+=A[j*d+i+r]}
    if(i>r)a-=A[j*d+i-r-1];if(i>=0)spare[d*j+i]=v*a;
   }
  }
  for(let i=0;i<d;i++){
   let a=0;for(let j=-r;j<d;j++){if(j+r<d)a+=spare[(j+r)*d+i];if(j>r)a-=spare[(j-r-1)*d+i];if(j>=0)B[j*d+i]=a*v}
  }
 }
 function develop(){
  low.fill(0);
  for(let y=0,i=0;y<n;y++){let k=(y/6|0)*d;for(let x=0;x<d;x++){
   let m=field[i++]+field[i++]+field[i++]+field[i++]+field[i++]+field[i++];low[k+x]+=min(42,m)/36;
  }}
  blur(low,glow,2);blur(glow,low,2);blur(low,glow,9);blur(glow,glow,10);
  for(let i=0,y=0;y<n;y++){
   let row=(y/6|0),k=d*row,kk=min(d*d-d,k+d),f=y/6-row;
   for(let x=0;x<d;x++){
    let a=k+x,b=kk+x,c=x<d-1?1:0;
    let u=(low[a]*.74+glow[a]*.55)*(1-f)+(low[b]*.74+glow[b]*.55)*f;
    let v=(low[a+c]*.74+glow[a+c]*.55)*(1-f)+(low[b+c]*.74+glow[b+c]*.55)*f;
    for(let j=0;j<6;j++,i++)pix[i]=pal[min(8191,((field[i]+u+(v-u)*j/6)*154)|0)];
   }
  }
  ctx.putImageData(tex,0,0);
 }
 const count=44600,rands=new Float32Array(count*7);for(let j=0;j<rands.length;j++)rands[j]=rnd();
 const strands=[];
 for(let j=0;j<168;j++)strands.push({angle:TAU*rnd(),r:.95+.05*rnd(),a:.062+.24*rnd()**3,k:rnd(),phase:TAU*rnd()});
 const dust=[];for(let j=0;j<1800;j++){let p=rnd();dust.push([rnd(),rnd(),rnd(),rnd(),p*p*p])}
 let w,h,co,si,cc,ss,cx,cy,X,Y;
 function proj(x,y,z){let b=y*cc+z*ss,fac=w/(1-z*.23);X=cx+(x*co-b*si)*fac;Y=cy+(x*si+b*co)*fac}
 function draw(time,morph=0,ax=0,ay=0){
  if(!n)return;field.fill(0);let t=time,m=smooth(morph),spin=1.46*m+t*.215+ax*.98;
  w=n*(.954+.022*sin(.8*t))*(1+.13*m);h=n;cx=n*(.5+.012*ax);cy=n*(.493+ay*.012);
  let roll=.165+.055*sin(.72*t)+ax*.126-m*.53,pitch=.23+.045*cos(.68*t)-.12*ay+m*.34;
  co=cos(roll);si=sin(roll);cc=cos(pitch);ss=sin(pitch);
  const M=1-m,fold=sin(m*pi),ms=scale*scale,ln=scale,granule=ms*(n<580?1.8:.93);
  for(let j=0;j<dust.length;j++){
    const a=dust[j],ang=TAU*a[0]+(.026+a[4]*.085)*t+1.75*m,dep=.1+a[1]*.61,r=dep+.03*sin(ang*7+t*.4),x=r*cos(ang),y=r*sin(ang)*.95+a[3]*.18-.09;
    let e=(.018+2.25*a[4]**5)*(.61+.39*sin(t*.84+a[2]*47))*(1-smooth((r-.35)*4.7))*granule;
    proj(x,y,a[2]*.4);plot(X,Y,e);if(a[4]>.93){plot(X+1,Y,.25*e);plot(X-1,Y,.25*e);plot(X,Y-1,.25*e);plot(X,Y+1,.25*e)}
  }
  for(let side=-1;side<=1;side+=2){
   // Glass threads sharing a throat; each thread rides one crest of the turning surface.
   for(let j=0;j<strands.length;j+=(n<580?2:1)){
    const p=strands[j],r0=p.r,ang=p.angle,ph=p.phase,b=spin+ang,dir=side;
    let ox=0,oy=0;
    for(let u=0;u<=94;u++){
     let v=u/94,q=1-v,rad=.009+(.53*(1-cos(v*pi))*.5+.47*v)*.319;
     let a=b+side*(3.66*q*q-.54*v)+.45*sin(v*3+ph*.13+time*.43)+fold*v*3.2,aa=(a*K)|0;
     let r=rad*r0*(1+.071*sin(3*a+v*3+side*t*.37)+.039*cos(a*2-v*7+t*.26));
     let y=side*(v*.336+r*(.066*sin(2*a+side+t*.40)+.028*sin(a*3-2*v+side)));
     let z=S[aa&mask],x=C[aa&mask];
     let ridge=.5+.5*cos(ang*6+side*t*.48),frost=pow(.5+.5*cos(ang*3+2.8*v+t*.62),5),glint=pow(.5+.5*cos(8*v+t*1.62+ang*3),10);
     let rr=mix(r,.279+v*.087+.026*sin(ang*5+v*7),m)+.045*fold;
     y=mix(y,.048*side*sin(2*a+t*.6+v),m);
     proj(rr*x,y,rr*z);
     let l=p.a*(.047+ridge*ridge*.52+frost*1.68+glint*.5)*(.72+.28*z)*(.24+v*.86)*ln;
     if(u)line(ox,oy,X,Y,l*(1-.32*m));ox=X;oy=Y;
    }
   }
   // Rim: several optically thin, independently refracting orbits.
   for(let k=0;k<16;k++){
    let ox=0,oy=0;
    for(let i=0;i<=384;i++){
     let a=i*TAU/384+spin*.6,ca=cos(a),sa=sin(a),v=.94+.06*k/15;
     let r=(.328+.002*(k-12))*(1+.071*sin(3*a+3+side*t*.37)+.039*cos(a*2-7+t*.26));
     let y=side*(v*.336+r*(.066*sin(2*a+side+t*.40)+.028*sin(a*3-2+side)))+.002*side*sin(a*4+k*.56+t);
     let q=pow(.5+.5*sin(a*3+t*.6+side*1.21+k*.02),6),br=(.106+q*1.68+.17*pow(.5+.5*cos(7*a+t),4))*(.77+.23*sa);
     r=mix(r,.315+k*.005,m);y=mix(y,.033*sin(2*a+side*.2-t*.35),m);
     proj(r*ca,y,r*sa);
     if(i)line(ox,oy,X,Y,br*(k===15?1.4:k===14?.48:.064)*ln);ox=X;oy=Y;
    }
   }
  }
  // The sand rises. A fixed seed keeps the grains coherent from frame to frame.
  for(let i=0,j=0,stride=n<580?2:1;i<count;i+=stride,j+=stride*7){
   let r1=rands[j],r2=rands[j+1],r3=rands[j+2],r4=rands[j+3],r5=rands[j+4],r6=rands[j+5],r7=rands[j+6];
   const sand=i<11200,haze=i>35300;
   let raw=r1-t*(sand?.131+.054*r5:.011+r5*.009),v=(raw-floor(raw))*2-1,side=v<0?-1:1;v=Math.abs(v);
   let q=1-v,r=.009+(.265*(1-C[(v*8192)|0])+.47*v)*.319;
   let a=r2*TAU+spin+side*(3.66*q*q-.54*v)+.45*S[(K*(v*3+r4*.817+t*.43))&mask]+fold*v*3.2;
   let k=(K*a)|0,ca=C[k&mask],sa=S[k&mask];
   let phase=(K*(3*a+v*3+side*t*.37))|0;
   let x=r*(1+.071*S[phase&mask]+.039*C[(K*(a*2-v*7+t*.26))&mask]);
   let y=side*(v*.336+x*(.066*S[(K*(2*a+side+t*.40))&mask]+.028*S[(K*(a*3-2*v+side))&mask]));
   let sig=(r4-.5)*(r5+.08),width=.09;
   if(sand){x=(.002+v*v*.278)*sqrt(r3);y=side*(v*.327+x*.12*sa);width=.09}
   else if(haze){x*=1.06+.52*r3;y+=sig*.23;width=.6}
   else{x*=.904+.096*r3+.23*sig;y+=sig*.015}
   let energy=.55+.45*S[(K*(r6*37+t*(.85+r1*1.2)))&mask],end=smooth((1-v)*21);
   let power=(.017+r7*r7*.65+pow(r7,13)*5.1)*granule*(.2+energy);
   if(sand){power*=(.11+.28*sqrt(v)+.76*pow(v,7))*end;}
   else if(haze)power*=.48*end;
   else{let crest=.5+.5*C[(K*(r2*TAU*3+2.8*v+t*.62))&mask];power*=(.14+1.34*crest**3)*(.15+.91*v)*(.71+.29*sa)*end}
   let rad=mix(x,.271+.1*r1+.05*sig+.014*S[(k*5)&mask],m)+.18*fold*r5;
   y=mix(y,.053*side*S[(2*k+((t*.6+v)*K|0))&mask]+.12*sig,m);
   proj(rad*ca,y,rad*sa);
   plot(X,Y,power);if(r7>.981){let w=power*.19;plot(X-1,Y,w);plot(X+1,Y,w);plot(X,Y-1,w);plot(X,Y+1,w)}
  }
  // Fine blades of light travel against the fall of the sand.
  for(let k=0;k<18;k++){
   let ox=0,oy=0;
   for(let j=0;j<88;j++){
    let u=j/87,q=(t*.32+k*.347)%1.5,v=.86-q-u*.44,abs=Math.abs(v);if(abs>.99)continue;
    let a=spin+k*2.4+v*4.5+fold*3.2,r=.004+abs*abs*(.108+.21*(k%3)/3);
    r=mix(r,.332+.044*cos(k),m);proj(r*cos(a),mix(.33*v,.058*sin(a*2),m),r*sin(a));
    if(j&&ox)line(ox,oy,X,Y,sin(pi*u)**2*(.13+.85*abs)*ln);ox=X;oy=Y;
   }
  }
  develop();
  ctx.globalCompositeOperation='lighter';
  function halo(x,y,r,k,color){let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+color+','+k+')');g.addColorStop(.28,'rgba('+color+','+k*.35+')');g.addColorStop(1,'rgba('+color+',0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
  for(let side=-1;side<2;side+=2){proj(.126*side,side*.226,.1);halo(X,Y,n*.315,.25,'0,48,216')}
  let pulse=.81+.19*sin(t*2.25);halo(cx,cy,n*.178,.64*pulse*M,'0,89,255');halo(cx,cy,n*.035,M,'75,162,255');
  ctx.save();ctx.translate(cx,cy);ctx.rotate(roll*.6);ctx.scale(1,.012);halo(0,0,n*.206,.75*pulse*M,'98,186,255');ctx.restore();
  ctx.globalCompositeOperation='source-over';
 }
 return {resize,draw};
}

(()=>{
'use strict';const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)],html=document.documentElement,nav=$('#nav'),menu=$('#menu'),cv=$('canvas'),art=$('.art'),home=$('.hero'),pref=matchMedia('(prefers-reduced-motion: reduce)'),panel=$('.demo'),tabs=$$('.selectors button'),paper=$('#paper'),result=$('.result'),choices=$('.decision'),pause=$('#pause');
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,s)=>a+(b-a)*s;
let paused=pref.matches,active=true,drag=null,angle=0,targetX=0,targetY=0,x=0,y=0,t=1.5,raf=0,last=0,tourAt=0,manual=false,scene,lastDoc=0,screen=0,docAt=-8,offset=0,stage=0,recording=false;
const docs=[['INV / 084','Supplier invoice','12 × £80','Amount billed','£960'],['PO / 084','Purchase order','12 × £80','Order value','£960'],['DN / 084','Delivery note','10 received','Value received','£800']];
function choose(n){if(n===lastDoc)return;docAt=t;lastDoc=n;panel.dataset.doc=n;tabs.forEach((b,i)=>b.setAttribute('aria-pressed',n===i));['#refno','.docname','#units','#sumname','#sum'].forEach((s,i)=>$(s).textContent=docs[n][i]);if(!paused&&!manual&&!tourAt&&paper.animate)paper.animate([{opacity:.45,transform:'translate(8%,5%) rotate(9deg) scale(.97)'},{opacity:1,transform:'none'}],{duration:510,easing:'cubic-bezier(.2,.7,.1,1)'});}
function decide(key,focus=false){if(key===stage)return;stage=key;choices.hidden=!!key;result.hidden=!key;if(!key){if(focus)$('#draft').focus({preventScroll:true});return}result.children[0].textContent=key===1?'On hold for review':'Draft to supplier';result.children[1].textContent=key===1?'£160 flagged. The invoice stays out of the payment run.':'We received 10 of the 12 chairs billed. Can you confirm when the other two will arrive?';if(focus)$('#reset').focus({preventScroll:true})}
tabs.forEach((b,i)=>b.onclick=()=>choose(i));$('#hold').onclick=()=>decide(1,true);$('#draft').onclick=()=>decide(2,true);$('#reset').onclick=()=>{decide(0,true);choose(0)};
function setMenu(open){nav.classList.toggle('open',open);menu.setAttribute('aria-expanded',open);menu.setAttribute('aria-label',open?'Close menu':'Open menu')}
menu.onclick=()=>setMenu(!nav.classList.contains('open'));nav.onclick=()=>setMenu(false);document.addEventListener('click',e=>{if(!e.target.closest('header'))setMenu(false)});
function fit(){if(!scene)return;let d=Math.min(devicePixelRatio||1,1.7),w=Math.round(Math.min(840,Math.max(396,art.clientWidth*d)));if(w!==screen){screen=w;scene.resize(w);if(paused&&art.classList.contains('drawn')){scene.draw(t,0,x,y)}}}
function render(){let r=home.getBoundingClientRect(),H=innerHeight,p=clamp(-r.top/r.height),q=$('#check').getBoundingClientRect();if(r.bottom>0&&scene){const m=clamp((p-.028)*2.3);art.style.setProperty('--rise',`${p*32}%`);scene.draw(t,m,x,y);art.classList.add('drawn')}
 if(q.top<H&&q.bottom>0){let f=smooth(1-Math.abs(q.top)/(H*.95)),turn=Math.min(1,(t-docAt)/.68);paper.style.setProperty('--scan',`${-112+135*clamp(((t+.3)%3.3)/2.62)}%`);paper.style.setProperty('--rx',`${(1-f)*28+.6*Math.sin(t*1.54)}deg`);paper.style.setProperty('--ry',`${(1-f)*-30+Math.cos(t*1.76)*2.5+((tourAt||manual)?Math.sin(Math.PI*turn)*18:0)}deg`);panel.style.transform=`translateY(${(1-f)*32}px)`;}
 let end=$('.close').getBoundingClientRect();if(end.top<H)$('.orbit').style.setProperty('--phi',`${t*6.5+smooth(1-end.top/H)*85+36}deg`);
}
function motion(stop){paused=stop;html.classList.toggle('paused',stop);pause.title=stop?'Play motion':'Pause motion';pause.setAttribute('aria-label',pause.title);if(stop){panel.style.transform='';paper.removeAttribute('style');art.style.setProperty('--rise','0%')}else wake()}
pause.onclick=()=>motion(!paused);pref.onchange=e=>{if(e.matches)stopTour();motion(e.matches)};
art.addEventListener('pointerdown',e=>{if(paused||tourAt||!e.isPrimary)return;drag=e.clientX;art.setPointerCapture(e.pointerId)});art.onlostpointercapture=()=>drag=null;
home.onpointermove=e=>{if(paused||tourAt)return;if(drag!==null){angle+=.007*(e.clientX-drag);drag=e.clientX}if(e.pointerType!=='touch'){targetX=(e.clientX/innerWidth-.5)*1.05;targetY=(e.clientY/innerHeight-.5)*.65}};home.onpointerleave=()=>targetX=targetY=0;
const duration=21,agenda=$$('#desks details');let marks=[];
let tourWidth=innerWidth;function setup(capture){tourWidth=innerWidth;html.classList.add('touring');$('#playing').hidden=capture;recording=capture;agenda.forEach(d=>d.open=false);setMenu(false);choose(0);decide(0);docAt=-8;angle=0;let get=q=>$(q).getBoundingClientRect().top+scrollY;
 marks=[0,get('#check'),get('#desks'),get('.control'),get('.close')];scrollTo(0,0);fit();}
function seek(s){
 let narrow=innerWidth<=860,m=marks,go=(v,a,b)=>mix(0,v,smooth((s-a)/(b-a))),docTop=m[1],mobile=narrow?Math.max(0,$('.proof').offsetHeight-innerHeight):0;
 let toDesk=m[2]+(narrow?120:Math.min(155,innerHeight*.15));let now=go(docTop,3.25,5.4)+go(mobile,5.55,6.95)+go(toDesk-docTop-mobile,12.6,14.15)+go(m[4]-toDesk,16.65,18.49);
 if(paused)now=s<5?0:s<7?docTop:s<14?docTop+mobile:s<18?toDesk:m[4];
 const n=s<7.05?0:s<8.65?1:2;
 t=1.5+s*1.11;choose(n);decide(s>=10.25&&s<13.85?2:0);
 let open=s>=14.56&&s<16.6; if(agenda[0].open!==open)agenda[0].open=open;
 if(open)now+=go(65,14.6,15.35)*(1-smooth((s-16.2)/.39));
 scrollTo({top:now,behavior:'instant'});x=.48*Math.sin(s*1.31);y=.23*Math.cos(s*1.09);
 if(!paused)render();$('#playing').style.setProperty('--progress',s/duration);
}
function stopTour(){if(!tourAt&&!manual)return;tourAt=0;manual=false;recording=false;html.classList.remove('touring');$('#playing').hidden=true;last=0;wake()}
function tick(now){raf=0;if(document.hidden||manual)return;if(now-last<39){wake();return}if(tourAt){let s=(now-tourAt)/1000;seek(Math.min(s,duration));if(s>=duration)stopTour()}else if(!paused&&active){t+=Math.min(.08,(now-last)*.001);x+=(targetX+angle-x)*.135;y+=(targetY-y)*.11;render()}last=now;wake()}
function wake(){if(!raf&&!manual&&(tourAt||(!paused&&active))&&!document.hidden)raf=requestAnimationFrame(tick)}
$('#tour').onclick=()=>{setup(false);tourAt=performance.now();wake()};$('#exit').onclick=stopTour;
for(let name of ['wheel','touchstart','pointerdown'])window.addEventListener(name,e=>{if(tourAt&&!e.target.closest('#playing'))stopTour()},{passive:true});document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(nav.classList.contains('open')){setMenu(false);menu.focus()}stopTour()}else if(tourAt&&['PageDown','ArrowDown','ArrowUp','PageUp',' '].includes(e.key))stopTour()});
let hideAt=0;document.addEventListener('visibilitychange',()=>{if(document.hidden)hideAt=performance.now();else{if(tourAt&&hideAt)tourAt+=performance.now()-hideAt;wake()}});
html.classList.add('active');
try{scene=counterflow(cv)}catch(err){scene=null}
function visible(){active=['.hero','.example','.close'].some(s=>{let r=$(s).getBoundingClientRect();return r.bottom>0&&r.top<innerHeight});wake()}
addEventListener('resize',()=>{if(tourAt&&Math.abs(innerWidth-tourWidth)>4)stopTour();fit();visible()});addEventListener('scroll',visible,{passive:true});fit();motion(paused);
})();
