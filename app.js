/* ORBITA — «сайт тикает».
   Один ритм на всё: 8 ударов в секунду (28 800 в час), как у баланса калибра.
   Стрелки, счётчики, разбор, прибор и переворот часов двигаются шагами по 1/8 секунды.
   Скролл заводит часы: запас хода растёт до 72 часов и, как храповик, не откручивается назад. */
(()=>{
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOB=()=>matchMedia('(max-width: 860px)').matches;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fx=n=>Math.round(n*10)/10;
const money=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ')+' ₽';
const plur=(n,f)=>{const a=Math.abs(n)%100,b=a%10;return f[a>10&&a<20?2:b>1&&b<5?1:b===1?0:2]};
const HRS=['час','часа','часов'];
const RUBY='#a3122f';
const BEAT=125;

/* ---------- общие заготовки для SVG ---------- */
document.body.insertAdjacentHTML('afterbegin',`<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
<linearGradient id="gIx" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#8e939a"/><stop offset="1" stop-color="#e8eaec"/></linearGradient>
<radialGradient id="gGl" cx=".26" cy=".14" r=".95"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></radialGradient>
<filter id="fSh" filterUnits="userSpaceOnUse" x="-20" y="-20" width="440" height="440"><feDropShadow dx="1.6" dy="2.6" stdDeviation="1.5" flood-color="#000" flood-opacity=".32"/></filter>
<filter id="fBl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="13"/></filter>
<pattern id="pGs" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><rect width="13" height="13" fill="#d6d8db"/><rect width="6.5" height="13" fill="#c8cace"/></pattern>
</defs></svg>`);

const DIAL={
  opal:{a:'#dededa',b:'#c3c4bf',ray:.62,ink:'#2a2c30',edge:'#5d6168',hand:['#202328','#5b616a'],sec:'#a3122f'},
  obs:{a:'#2c2d31',b:'#131416',ray:.3,ink:'#d7d8da',edge:'#2a2c30',hand:['#f4f4f2','#9da1a7'],sec:'#cc2747'},
  olive:{a:'#6e7652',b:'#454b30',ray:.36,ink:'#e9e9df',edge:'#2f3322',hand:['#f4f4ef','#a5a89b'],sec:'#c01d40'},
  adr:{a:'#2d6189',b:'#153953',ray:.36,ink:'#e6ecf1',edge:'#102536',hand:['#f4f6f8','#9fb1bf'],sec:'#cf2a4a'}
};
const METAL={
  steel:{l:'#f3f4f5',m:'#b8bbc0',d:'#6b7077'},
  ti:{l:'#d7d8d9',m:'#979ba0',d:'#565a5f'},
  bronze:{l:'#ecc99c',m:'#ae7d4c',d:'#664527'}
};
const STRAP={
  cognac:{base:'#8a5a33',edge:'#5a3519',st:'#e3caa3',lin:'#b89c7d'},
  black:{base:'#232326',edge:'#0e0e10',st:'#83868b',lin:'#2f2f33'}
};

let uidN=0;
const uid=p=>p+(++uidN);

/* лучи «солнечного» циферблата: светлые клинья, ярче всего — «бабочка» блика */
function rays(d){
  let s='';const N=120;
  for(let i=0;i<N;i++){
    const a0=i/N*Math.PI*2,a1=a0+Math.PI/N;
    const hl=Math.pow(Math.abs(Math.cos(a0-.72)),8);
    const op=(.05+.55*hl)*d.ray;
    s+=`<path d="M200 200L${fx(200+150*Math.cos(a0))} ${fx(200+150*Math.sin(a0))}L${fx(200+150*Math.cos(a1))} ${fx(200+150*Math.sin(a1))}Z" fill-opacity="${op.toFixed(3)}"/>`;
  }
  return `<g class="ry" fill="#fff">${s}</g>`;
}
const TRACK=(()=>{let s='';for(let i=0;i<60;i++){if(i%5===0)continue;const a=i*6*Math.PI/180;s+=`M${fx(200+144*Math.sin(a))} ${fx(200-144*Math.cos(a))}L${fx(200+149*Math.sin(a))} ${fx(200-149*Math.cos(a))}`;}return s;})();
function indices(d){
  let s='';
  for(let i=0;i<12;i++){
    if(i===3)continue;
    const t=`transform="rotate(${i*30} 200 200)"`;
    s+=i===0?`<rect x="192" y="58" width="6.5" height="32" rx="1" ${t}/><rect x="201.5" y="58" width="6.5" height="32" rx="1" ${t}/>`
            :`<rect x="196.5" y="60" width="7" height="28" rx="1" ${t}/>`;
  }
  return `<g fill="url(#gIx)" stroke="${d.edge}" stroke-width=".7">${s}</g>`;
}
/* механизм (вид сверху, центр 0,0, радиус 140) — для окна в крышке и для разбора */
const SCREWS=[[-108,4,20],[6,-122,-40],[104,-52,60],[114,30,10],[36,46,-70],[-70,92,35]];
const JEWELS=[[70,96,5.2],[20,-24,4.6],[64,-36,4.6],[96,8,4.6],[-56,-50,5.2],[-98,-4,4.2],[-24,70,4.2]];
const MOVT=`<circle r="140" fill="#c3c6ca" stroke="#6f737a" stroke-width="1.2"/>
<circle cx="-56" cy="-50" r="60" fill="#b5b8bd" stroke="#8c9096" stroke-width="2.4" stroke-dasharray="1.6 2.2"/>
<circle cx="70" cy="96" r="31" fill="none" stroke="#b39250" stroke-width="5.5"/>
<path d="M70 65V127M39 96H101" stroke="#b39250" stroke-width="2.4"/>
<g fill="url(#pGs)" stroke="#7a7e85" stroke-width="1.2">
<path d="M-137-18C-129-82-78-128-12-139L32-128L16-58C-8-38-32-20-54-6L-133 28Z"/>
<path d="M-44 26L42-72L118-66C135-26 135 16 124 44L24 60Z"/>
<path d="M-60 50L-6 52L-14 86C-34 110-60 124-86 130C-112 112-128 92-136 66Z"/>
<path d="M116 26L136 44C130 60 124 70 116 80L82 108A16 16 0 1 1 58 84Z"/>
</g>
<g fill="#e0e2e5">${JEWELS.map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r+3.4}"/>`).join('')}</g>
<g fill="${RUBY}" stroke="#4d0817" stroke-width="1">${JEWELS.map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
<g fill="#a2a6ac" stroke="#5f636a" stroke-width="1">${SCREWS.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="7"/>`).join('')}</g>
<path d="${SCREWS.map(([x,y,a])=>{const c=Math.cos(a*Math.PI/180)*5.5,s=Math.sin(a*Math.PI/180)*5.5;return `M${fx(x-c)} ${fx(y-s)}L${fx(x+c)} ${fx(y+s)}`;}).join('')}" stroke="#454950" stroke-width="1.8"/>
<text x="-78" y="-66" transform="rotate(-26 -78 -66)" font-size="16" font-weight="500" letter-spacing="1.6" fill="#666a71">OR-01</text>
<text x="40" y="24" transform="rotate(-8 40 24)" font-size="8" font-weight="500" letter-spacing="1.2" fill="#6a6e75">25 КАМНЕЙ</text>`;

function lugs(u,m){
  const r=(x,y)=>`<rect x="${x}" y="${y}" width="22" height="92" rx="7"/>`;
  return `<linearGradient id="${u}lg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${m.d}"/><stop offset=".38" stop-color="${m.l}"/><stop offset=".62" stop-color="${m.m}"/><stop offset="1" stop-color="${m.d}"/></linearGradient>
  <g fill="url(#${u}lg)" stroke="${m.d}" stroke-width=".6">${r(88,0)}${r(290,0)}${r(88,308)}${r(290,308)}</g>`;
}
function crown(u,m,back){
  const x=back?6:372, sx=back?28:366;
  let k='';for(let y=176;y<=224;y+=4)k+=`M${x+2} ${y}H${x+20}`;
  return `<clipPath id="${u}kc"><rect x="${x}" y="182" width="22" height="36" rx="4"/></clipPath>
  <rect x="${sx}" y="191" width="8" height="18" fill="url(#${u}cs)" stroke="${m.d}" stroke-width=".6"/>
  <rect x="${x}" y="182" width="22" height="36" rx="4" fill="url(#${u}cs)" stroke="${m.d}" stroke-width=".8"/>
  <g clip-path="url(#${u}kc)"><path class="knurl" d="${k}" stroke="${m.d}" stroke-opacity=".7" stroke-width="1.3"/></g>`;
}
function grads(u,o){
  const d=DIAL[o.dial],m=METAL[o.metal];
  return `<linearGradient id="${u}cs" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${m.l}"/><stop offset=".5" stop-color="${m.m}"/><stop offset="1" stop-color="${m.d}"/></linearGradient>
  <linearGradient id="${u}cr" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${m.l}"/><stop offset=".55" stop-color="${m.m}"/><stop offset="1" stop-color="${m.d}"/></linearGradient>
  <radialGradient id="${u}dl" cx=".42" cy=".38" r=".75"><stop offset="0" stop-color="${d.a}"/><stop offset="1" stop-color="${d.b}"/></radialGradient>`;
}
/* голова часов спереди; центр 200,200, корпус r=172 */
function headFront(o,u){
  const d=DIAL[o.dial],m=METAL[o.metal];
  const date=new Date().getDate();
  return `<ellipse cx="208" cy="216" rx="170" ry="170" fill="#000" opacity=".2" filter="url(#fBl)"/>
  ${lugs(u,m)}${crown(u,m,false)}
  <circle cx="200" cy="200" r="172" fill="url(#${u}cs)" stroke="${m.d}" stroke-width=".8"/>
  <circle cx="200" cy="200" r="165" fill="url(#${u}cr)"/>
  <circle cx="200" cy="200" r="158" fill="url(#${u}cs)"/>
  <circle cx="200" cy="200" r="153.5" fill="#0b0c0e" fill-opacity=".42"/>
  <circle cx="200" cy="200" r="150" fill="url(#${u}dl)"/>
  ${rays(d)}
  <path d="${TRACK}" stroke="${d.ink}" stroke-opacity=".5" stroke-width="1" fill="none"/>
  ${indices(d)}
  <text x="202.5" y="128" text-anchor="middle" font-size="15" font-weight="500" letter-spacing="5" fill="${d.ink}">ORBITA</text>
  <text x="201.3" y="142" text-anchor="middle" font-size="6.5" letter-spacing="2.6" fill="${d.ink}" fill-opacity=".72">МОСКВА</text>
  <text x="200" y="276" text-anchor="middle" font-size="8.5" letter-spacing=".6" fill="${d.ink}" fill-opacity=".8">ручная сборка</text>
  <rect x="285" y="190" width="30" height="20" rx="2" fill="#f4f4f1" stroke="url(#gIx)" stroke-width="1.8"/>
  <text x="300" y="204.6" text-anchor="middle" font-size="12" font-weight="500" fill="#1a1b1e">${date}</text>
  <g filter="url(#fSh)">
    <g class="hh" transform="rotate(305 200 200)"><path d="M200 216L194 200L200 104Z" fill="${d.hand[0]}"/><path d="M200 216L206 200L200 104Z" fill="${d.hand[1]}"/></g>
    <g class="hm" transform="rotate(60 200 200)"><path d="M200 218L195.5 200L200 60Z" fill="${d.hand[0]}"/><path d="M200 218L204.5 200L200 60Z" fill="${d.hand[1]}"/></g>
    <g class="hs" transform="rotate(0 200 200)"><path d="M199.2 240H200.8V58H199.2Z" fill="${d.sec}"/><circle cx="200" cy="229" r="5.2" fill="${d.sec}"/></g>
  </g>
  <circle cx="200" cy="200" r="5.6" fill="${d.sec}"/><circle cx="200" cy="200" r="1.8" fill="#3d0612"/>
  <circle cx="200" cy="200" r="158" fill="url(#gGl)"/>`;
}
/* голова часов сзади: крышка с окном и гравировкой; заводная головка слева */
function headBack(o,u){
  const m=METAL[o.metal];
  let nt='';for(let i=0;i<6;i++)nt+=`<rect x="195" y="47" width="10" height="7" rx="1.5" transform="rotate(${i*60+30} 200 200)"/>`;
  const top='ORBITA · МОСКВА · № 119 / 300', e=esc(o.eng||'');
  return `<ellipse cx="192" cy="216" rx="170" ry="170" fill="#000" opacity=".2" filter="url(#fBl)"/>
  ${lugs(u,m)}${crown(u,m,true)}
  <circle cx="200" cy="200" r="172" fill="url(#${u}cs)" stroke="${m.d}" stroke-width=".8"/>
  <circle cx="200" cy="200" r="165" fill="url(#${u}cr)"/>
  <circle cx="200" cy="200" r="158" fill="url(#${u}cr)" stroke="${m.d}" stroke-width=".6"/>
  <g fill="${m.d}" fill-opacity=".55">${nt}</g>
  <circle cx="200" cy="200" r="104" fill="url(#${u}cs)" stroke="${m.d}" stroke-width=".7"/>
  <clipPath id="${u}wc"><circle cx="200" cy="200" r="94"/></clipPath>
  <circle cx="200" cy="200" r="94" fill="#111214"/>
  <g clip-path="url(#${u}wc)"><g transform="translate(200 200) scale(.68)">${MOVT}</g></g>
  <circle cx="200" cy="200" r="94" fill="url(#gGl)"/>
  <circle cx="200" cy="200" r="94" fill="none" stroke="${m.d}" stroke-width="1.4"/>
  <path id="${u}pt" d="M82 200A118 118 0 0 1 318 200" fill="none"/>
  <path id="${u}pb" d="M66 200A134 134 0 0 0 334 200" fill="none"/>
  <g font-size="10.5" font-weight="500" letter-spacing="2.2" text-anchor="middle">
    <text fill="#fff" fill-opacity=".55" transform="translate(0 .8)"><textPath href="#${u}pt" startOffset="50%">${top}</textPath></text>
    <text fill="${m.d}"><textPath href="#${u}pt" startOffset="50%">${top}</textPath></text>
  </g>
  <g font-size="14" font-weight="500" letter-spacing="1.6" text-anchor="middle">
    <text fill="#fff" fill-opacity=".6" transform="translate(0 .8)"><textPath class="eu" href="#${u}pb" startOffset="50%">${e}</textPath></text>
    <text fill="${m.d}"><textPath class="eu" href="#${u}pb" startOffset="50%">${e}</textPath></text>
  </g>`;
}
/* ремешок или браслет: верх от y0 до y1, низ от y2 до y3 (координаты головы) */
function straps(o,u,y0,y1,y2,y3,back){
  const m=METAL[o.metal];
  if(o.strap==='bracelet'){
    let s='';
    const row=y=>`<rect x="116" y="${y}" width="52" height="24" rx="3" fill="url(#${u}cr)"/><rect x="170" y="${y}" width="60" height="24" rx="3" fill="url(#${u}cs)"/><rect x="232" y="${y}" width="52" height="24" rx="3" fill="url(#${u}cr)"/>`;
    for(let y=y1-24;y>y0-26;y-=26)s+=row(y);
    for(let y=y2;y<y3;y+=26)s+=row(y);
    return `<g stroke="${m.d}" stroke-width=".7">${s}</g>`;
  }
  const c=STRAP[o.strap], base=back?c.lin:c.base;
  return `<linearGradient id="${u}lt" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c.edge}"/><stop offset=".13" stop-color="${base}"/><stop offset=".87" stop-color="${base}"/><stop offset="1" stop-color="${c.edge}"/></linearGradient>
  <path d="M114 ${y1}L286 ${y1}L280 ${y0}L120 ${y0}Z M114 ${y2}L286 ${y2}L280 ${y3}L120 ${y3}Z" fill="url(#${u}lt)"/>
  <path d="M123 ${y1}L128.5 ${y0}M277 ${y1}L271.5 ${y0}M123 ${y2}L128.5 ${y3}M277 ${y2}L271.5 ${y3}" stroke="${c.st}" stroke-width="1.6" stroke-dasharray="6 5" fill="none" opacity="${back?.35:.85}"/>`;
}

/* ---------- живые часы ---------- */
const W={};
function grab(root){return{hh:$('.hh',root),hm:$('.hm',root),hs:$('.hs',root),kn:$('.knurl',root)};}
function setHands(w,a){
  if(!w)return;
  w.hh.setAttribute('transform',`rotate(${a.h.toFixed(2)} 200 200)`);
  w.hm.setAttribute('transform',`rotate(${a.m.toFixed(2)} 200 200)`);
  w.hs.setAttribute('transform',`rotate(${a.s.toFixed(2)} 200 200)`);
}
function localMs(now){const d=new Date(now);return((d.getHours()*60+d.getMinutes())*60+d.getSeconds())*1000+d.getMilliseconds();}
function angles(ms){
  const q=RM?Math.floor(ms/1000)*1000:Math.floor(ms/BEAT)*BEAT;
  return{s:(q/1000%60)*6,m:(q/60000%60)*6,h:(q/3600000%12)*30};
}

/* первый экран */
const hw=$('#hw'), hcap=$('#hcap');
const HERO={metal:'steel',dial:'opal',strap:'cognac'};
(()=>{
  const u=uid('h');
  hw.innerHTML=`<svg viewBox="-20 -90 440 580" font-family="Jost, sans-serif"><defs>${grads(u,HERO)}
  <linearGradient id="${u}fg" gradientUnits="userSpaceOnUse" x1="0" y1="-90" x2="0" y2="490"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".25" stop-color="#fff"/><stop offset=".75" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <mask id="${u}fd"><rect x="-40" y="-120" width="480" height="640" fill="url(#${u}fg)"/></mask></defs>
  <g mask="url(#${u}fd)">${straps(HERO,u,-96,60,340,496,false)}</g>
  ${headFront(HERO,u)}</svg>`;
  W.hero=grab(hw);
})();
let lastMin=-1;
function caption(){
  const d=new Date(),t=`${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`;
  lastMin=d.getMinutes();
  hcap.textContent=`Ваше время — ${t}. Секундная стрелка делает восемь шажков в секунду: так бьётся баланс.`;
  hw.setAttribute('aria-label',`Часы ORBITA показывают ваше время: ${t}`);
}
/* «ставим время»: из 10:10 в ваше время за восемь шагов */
let intro=RM?null:'wait';
function startIntro(){
  if(RM){caption();return;}
  const ta=angles(localMs(Date.now()+1000)), f={h:305,m:60,s:0};
  const fw=(a,b)=>((b-a)%360+360)%360;
  intro={k:0,f,d:{h:fw(f.h,ta.h),m:fw(f.m,ta.m),s:fw(f.s,ta.s)}};
}
setTimeout(startIntro,RM?0:900);

/* звук хода: 40 ударов, 5 секунд, по нажатию */
const lis=$('#lis');let ac=null,playing=false;
lis.addEventListener('click',()=>{
  if(playing)return;
  try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();}catch(e){lis.hidden=true;return;}
  if(ac.state==='suspended')ac.resume();
  playing=true;lis.setAttribute('aria-pressed','true');lis.textContent='Слушаем…';
  const sr=ac.sampleRate,len=Math.floor(sr*.006);
  const mk=k=>{const b=ac.createBuffer(1,len,sr),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(len*k));return b;};
  const tic=mk(.12),toc=mk(.08);
  const wait=(BEAT-Date.now()%BEAT)/1000,t0=ac.currentTime+wait+.02;
  for(let i=0;i<40;i++){
    const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();
    s.buffer=i%2?toc:tic;f.type='bandpass';f.frequency.value=i%2?2600:3500;f.Q.value=3;
    g.gain.value=(i%2?.55:.85)*Math.min(1,(i+1)/4)*(i>35?(40-i)/5:1);
    s.connect(f);f.connect(g);g.connect(ac.destination);s.start(t0+i*BEAT/1000);
  }
  setTimeout(()=>{playing=false;lis.setAttribute('aria-pressed','false');lis.textContent='Послушать ход';},(wait+5.2)*1000);
});

/* ---------- одна секунда ---------- */
const rlM=$('#rlM'),rlQ=$('#rlQ');
const DM=[],DQ=[];
for(let k=1;k<=24;k++){const i=document.createElement('i');i.style.left=(k/24*100).toFixed(3)+'%';$('.rl-d',rlM).appendChild(i);DM.push(i);}
for(let k=1;k<=3;k++){const i=document.createElement('i');i.style.left=(k/3*100).toFixed(3)+'%';$('.rl-d',rlQ).appendChild(i);DQ.push(i);}
function ruler(b){
  const k=(b%24)+1,q=Math.floor(k/8);
  rlM.style.setProperty('--p',(k/24).toFixed(4));rlQ.style.setProperty('--p',(q/3).toFixed(4));
  DM.forEach((el,i)=>el.classList.toggle('on',i<k));DQ.forEach((el,i)=>el.classList.toggle('on',i<q));
}
if(RM){rlM.style.setProperty('--p',1);rlQ.style.setProperty('--p',1);DM.concat(DQ).forEach(el=>el.classList.add('on'));}

/* ---------- разбор: 96 часов ---------- */
const S=.34;
const band=(r,h)=>`M${-r} 0V${h}A${r} ${fx(r*S)} 0 0 0 ${r} ${h}V0A${r} ${fx(r*S)} 0 0 1 ${-r} 0Z`;
const INK='#141518';
const LY=[
  {h:1,r:150,t:6,ya:292,ye:62,draw:()=>`<path d="${band(150,6)}" fill="#fff" fill-opacity=".38" stroke="${INK}"/>
    <g transform="scale(1 ${S})"><circle r="150" fill="#fff" fill-opacity=".34" stroke="${INK}"/><path d="M-104-84A134 134 0 0 1 64-118" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/></g>`},
  {h:19,r:172,t:40,ya:296,ye:148,draw:()=>{
    const lug=(x,y)=>`<rect x="${x}" y="${y}" width="26" height="70" rx="8"/>`;
    return `<g transform="scale(1 ${S})" fill="#cdd0d3" stroke="${INK}">${lug(-114,-196)}${lug(88,-196)}</g>
    <path d="${band(172,40)}" fill="#a9adb2" stroke="${INK}"/>
    <g fill="#a9adb2" stroke="${INK}"><rect x="-114" y="${fx(150*S)}" width="26" height="${fx(46*S+30)}" rx="3"/><rect x="88" y="${fx(150*S)}" width="26" height="${fx(46*S+30)}" rx="3"/></g>
    <g transform="scale(1 ${S})" stroke="${INK}"><g fill="#cdd0d3">${lug(-114,126)}${lug(88,126)}</g>
    <path d="M-172 0a172 172 0 1 0 344 0a172 172 0 1 0-344 0ZM-150 0a150 150 0 1 0 300 0a150 150 0 1 0-300 0Z" fill-rule="evenodd" fill="#d9dbde"/>
    <rect x="170" y="-16" width="26" height="32" rx="5" fill="#cdd0d3"/></g>`;}},
  {h:6,r:142,t:0,ya:300,ye:264,draw:()=>`<g transform="scale(1 ${S})">
    <g transform="rotate(305)"><path d="M0 16L-6 0L0-96Z" fill="#202328"/><path d="M0 16L6 0L0-96Z" fill="#5b616a"/></g>
    <g transform="rotate(60)"><path d="M0 18L-4.5 0L0-140Z" fill="#202328"/><path d="M0 18L4.5 0L0-140Z" fill="#5b616a"/></g>
    <g transform="rotate(160)"><path d="M-1 40H1V-142H-1Z" fill="${RUBY}"/><circle cy="29" r="5.5" fill="${RUBY}"/></g>
    <circle r="6" fill="${RUBY}"/></g>`},
  {h:14,r:150,t:3,ya:304,ye:335,draw:()=>{
    let ix='';for(let i=0;i<12;i++){if(i===3)continue;ix+=`<rect x="-3.5" y="-142" width="7" height="28" transform="rotate(${i*30})"/>`;}
    let rs='';for(let i=0;i<72;i++){const a=i*5*Math.PI/180;rs+=`M${fx(Math.cos(a)*26)} ${fx(Math.sin(a)*26)}L${fx(Math.cos(a)*148)} ${fx(Math.sin(a)*148)}`;}
    return `<path d="${band(150,3)}" fill="#b9bab5" stroke="${INK}"/>
    <g transform="scale(1 ${S})"><circle r="150" fill="#dcdcd7" stroke="${INK}"/><path d="${rs}" stroke="#fff" stroke-opacity=".55" stroke-width="1"/>
    <g fill="#eef0f1" stroke="${INK}">${ix}</g><rect x="85" y="-10" width="30" height="20" fill="#f4f4f1" stroke="${INK}"/>
    <text y="-70" text-anchor="middle" font-size="18" font-weight="500" letter-spacing="5" fill="#2a2c30">ORBITA</text></g>`;}},
  {h:52,r:140,t:24,ya:310,ye:413,draw:()=>`<path d="${band(140,24)}" fill="#9a9ea4" stroke="${INK}"/><g transform="scale(1 ${S})">${MOVT}</g>`},
  {h:4,r:158,t:12,ya:330,ye:512,draw:()=>{
    let nt='';for(let i=0;i<6;i++)nt+=`<rect x="-5" y="-152" width="10" height="8" transform="rotate(${i*60+30})"/>`;
    return `<path d="${band(158,12)}" fill="#a9adb2" stroke="${INK}"/>
    <g transform="scale(1 ${S})"><circle r="158" fill="#d3d5d8" stroke="${INK}"/><g fill="#8f949a">${nt}</g>
    <circle r="104" fill="#c4c7cb" stroke="${INK}"/><circle r="94" fill="#16171a" stroke="${INK}"/>
    <g opacity=".5"><g transform="scale(.66)">${MOVT}</g></g></g>`;}}
];
const rzS=$('#rzS'),rzN=$('#rzN'),rzU=$('#rzU'),RZL=$$('#rzL li');
rzS.innerHTML=LY.map((l,k)=>({l,k})).reverse().map(({l,k})=>`<g class="ly" data-k="${k}">${l.draw()}
  <g class="lb"><path d="M${l.r+10} ${l.t/2}H226" stroke="${INK}" stroke-width="1" stroke-dasharray="2 3"/><text x="232" y="${l.t/2+5}" font-size="15" fill="${INK}">${l.h} ч</text></g></g>`).join('');
LY.forEach((l,k)=>{l.g=$(`.ly[data-k="${k}"]`,rzS);});
let rzE=0,rzA=-1,rzShown=0;
function rzLayout(e){
  rzE=e;
  LY.forEach(l=>l.g.setAttribute('transform',`translate(200 ${fx(l.ya+(l.ye-l.ya)*e)})`));
  rzS.classList.toggle('ex',e>=1);rzDim();
}
function rzDim(){
  rzS.classList.toggle('dim',rzE>=1&&rzA>=0);
  LY.forEach((l,k)=>l.g.classList.toggle('on',k===rzA));
  RZL.forEach((li,k)=>li.classList.toggle('on',k===rzA));
}
function rzCount(v){
  rzShown=Math.round(v);rzN.textContent=rzShown;
  rzU.textContent=rzShown>=96?'часов. Можно носить.':`${plur(rzShown,HRS)} из 96`;
}
rzLayout(0);
function rzActive(){
  const line=innerHeight*(MOB()?.78:.56);let a=-1;
  RZL.forEach((li,i)=>{if(li.getBoundingClientRect().top<line)a=i;});
  if(a===rzA)return;
  rzA=a;rzDim();
  const target=RZL.slice(0,a+1).reduce((s,li)=>s+(+li.dataset.h),0);
  tween('rz',rzShown,target,rzCount);
}
new IntersectionObserver(es=>es.forEach(e=>{
  if(e.intersectionRatio>=.08){if(rzE<1)tween('ex',rzE,1,rzLayout);}
  else if(!e.isIntersecting&&e.boundingClientRect.top>0&&rzE>0)tween('ex',rzE,0,rzLayout);
}),{threshold:[0,.08]}).observe($('.rz-g'));

/* ---------- прибор ---------- */
const TG=[
  {n:'Циферблатом вверх',r:2,a:292,b:.2,ic:'du'},
  {n:'Циферблатом вниз',r:3,a:288,b:.2,ic:'dd'},
  {n:'Головкой вниз',r:5,a:268,b:.3,ic:'cd'},
  {n:'Головкой влево',r:1,a:264,b:.3,ic:'cl'},
  {n:'Головкой вверх',r:4,a:270,b:.2,ic:'cu'}
];
const ico=c=>{
  const fill=c==='dd';
  const nub={du:'<rect x="23" y="11.5" width="3.5" height="5" rx="1"/>',dd:'<rect x="1.5" y="11.5" width="3.5" height="5" rx="1"/>',cd:'<rect x="11.5" y="23" width="5" height="3.5" rx="1"/>',cl:'<rect x="1.5" y="11.5" width="3.5" height="5" rx="1"/>',cu:'<rect x="11.5" y="1.5" width="5" height="3.5" rx="1"/>'}[c];
  return `<svg viewBox="0 0 28 28" aria-hidden="true" fill="currentColor"><circle cx="14" cy="14" r="8.5" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.6"/>${fill?'':'<path d="M14 14V8.5M14 14l3.6 2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" fill="none"/>'}${nub}</svg>`;
};
const tgP=$('#tgP'),tgC=$('#tgC'),tgR=$('#tgR'),tgA=$('#tgA'),tgB=$('#tgB'),tgD=$('#tgD');
tgP.innerHTML=TG.map((p,i)=>`<button type="button" aria-pressed="${i===0}" data-p="${i}">${ico(p.ic)}${p.n}</button>`).join('');
const tg={ctx:null,w:0,h:0,d:1,n:0,pos:0,y0:0,cur:{r:2,a:292,b:.2}};
function tgSize(){
  const w=tgC.clientWidth||600;tg.d=Math.min(2,devicePixelRatio||1);
  tg.w=Math.round(w*tg.d);tg.h=Math.round(w*280/720*tg.d);
  tgC.width=tg.w;tgC.height=tg.h;tg.ctx=tgC.getContext('2d');tgStart();
}
function tgGrid(){
  const c=tg.ctx,d=tg.d;c.clearRect(0,0,tg.w,tg.h);
  c.strokeStyle='rgba(255,255,255,.055)';c.lineWidth=1;c.beginPath();
  for(let i=1;i<7;i++){const y=Math.round(tg.h*i/7)+.5;c.moveTo(0,y);c.lineTo(tg.w,y);}
  for(let i=1;i<12;i++){const x=Math.round(tg.w*i/12)+.5;c.moveTo(x,0);c.lineTo(x,tg.h);}
  c.stroke();
  c.strokeStyle='rgba(255,255,255,.12)';c.beginPath();c.moveTo(0,Math.round(tg.h/2)+.5);c.lineTo(tg.w,Math.round(tg.h/2)+.5);c.stroke();
}
const TOP=26,PADX=10;
function tgPoint(i){
  const p=TG[tg.pos],d=tg.d,toc=i%2;
  const top=TOP*d,span=tg.h-top-10*d;
  let y=tg.y0-i*p.r*.04*d+(toc?1:-1)*p.b*15*d+(Math.random()-.5)*1.3*d;
  y=top+(((y-top)%span)+span)%span;
  const x=PADX*d+(i*1.5*d)%(tg.w-2*PADX*d);
  return[x,y];
}
let tgLast=null;
function tgDot(i,head){
  const c=tg.ctx,d=tg.d,[x,y]=tgPoint(i);
  if(i%2===0){ /* сметаем полоску впереди, как луч прибора */
    const top=TOP*d;c.save();c.beginPath();c.rect(x+1.5*d,top-3*d,14*d,tg.h-top);c.clip();tgGrid();c.restore();
  }
  if(tgLast){c.fillStyle='#e2405e';c.beginPath();c.arc(tgLast[0],tgLast[1],1.45*d,0,Math.PI*2);c.fill();}
  c.fillStyle=head?'#ffb3c0':'#e2405e';c.beginPath();c.arc(x,y,1.45*d,0,Math.PI*2);c.fill();
  tgLast=head?[x,y]:null;
}
function tgStart(){
  if(!tg.ctx)return;
  tgGrid();tg.y0=tg.h*.56;tg.n=0;tgLast=null;
  const pre=Math.floor((tg.w-2*PADX*tg.d)/(1.5*tg.d)*(RM?.98:.62));
  for(let i=0;i<pre;i++)tgDot(i,false);
  tg.n=pre;
}
function setPos(i){
  if(i===tg.pos&&tg.n)return;
  tg.pos=i;const p=TG[i];
  $$('button',tgP).forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
  tgD.textContent=`сутки ${i+1} из 5`;
  const from=tg.cur;
  tween('tgr',from.r,p.r,v=>{tg.cur.r=v;tgR.textContent=`${v>=0?'+':''}${Math.round(v)} с/сут`;});
  tween('tga',from.a,p.a,v=>{tg.cur.a=v;tgA.textContent=`${Math.round(v)}°`;});
  tween('tgb',from.b,p.b,v=>{tg.cur.b=v;tgB.textContent=`${v.toFixed(1).replace('.',',')} мс`;});
  tgStart();
}
tgP.addEventListener('click',e=>{const b=e.target.closest('button');if(b)setPos(+b.dataset.p);});
tgSize();
let rsT;addEventListener('resize',()=>{clearTimeout(rsT);rsT=setTimeout(()=>{tgSize();onScroll();},150);});

/* ---------- конфигуратор ---------- */
const cf={metal:'steel',dial:'opal',strap:'cognac',size:39,eng:''};
const PRICE={base:340000,metal:{steel:0,ti:40000,bronze:30000},strap:{cognac:0,black:0,bracelet:45000},eng:6000};
const NM={metal:{steel:'сталь',ti:'титан',bronze:'бронза'},dial:{opal:'опал',obs:'обсидиан',olive:'олива',adr:'адриатика'},strap:{cognac:'коньячная кожа',black:'чёрная кожа',bracelet:'браслет'}};
const NOTE_M={steel:'Сталь 316L. Бока сатинированные, фаски полированные.',ti:'Титан почти вдвое легче стали. Матовый и тёплый на руке.',bronze:'Бронза темнеет со временем. Через год таких же не будет ни у кого.'};
const NOTE_S={36:'36 мм — для запястья до 16 см.',39:'39 мм — для запястья 16–18 см. Берут чаще всего.',42:'42 мм — для запястья от 18 см.'};
const cfFl=$('#cfFl'),cfFr=$('#cfFr'),cfBk=$('#cfBk'),cfT=$('#cfT'),cfE=$('#cfE'),cfTurn=$('#cfTurn'),vsC=$('#vsC');
const total=()=>PRICE.base+PRICE.metal[cf.metal]+PRICE.strap[cf.strap]+(cf.eng.trim()?PRICE.eng:0);
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1),lc=s=>s.charAt(0).toLowerCase()+s.slice(1);
const desc=()=>`${cap(NM.metal[cf.metal])}, ${NM.dial[cf.dial]}, ${NM.strap[cf.strap]}, ${cf.size} мм${cf.eng.trim()?`, гравировка «${cf.eng.trim()}»`:''} — ${money(total())}`;
function cfSvg(back){
  const u=uid(back?'b':'f'),s={36:.9,39:1,42:1.08}[cf.size];
  return `<svg viewBox="-40 0 480 660" font-family="Jost, sans-serif"><defs>${grads(u,cf)}
  <linearGradient id="${u}fg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="660"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".2" stop-color="#fff"/><stop offset=".8" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <mask id="${u}fd" maskUnits="userSpaceOnUse" x="-40" y="0" width="480" height="660"><rect x="-40" y="0" width="480" height="660" fill="url(#${u}fg)"/></mask></defs>
  <g mask="url(#${u}fd)"><g transform="translate(200 330) scale(${s}) translate(-200 -200)">${straps(cf,u,-220,60,340,620,back)}</g></g>
  <g transform="translate(200 330) scale(${s}) translate(-200 -200)">${back?headBack(cf,u):headFront(cf,u)}</g></svg>`;
}
function cfRender(){
  cfFr.innerHTML=cfSvg(false);cfBk.innerHTML=cfSvg(true);W.cf=grab(cfFr);
  cfFr.setAttribute('aria-label',`Ваши часы: ${desc()}`);
  cfBk.setAttribute('aria-label',cf.eng.trim()?`Крышка с гравировкой «${cf.eng.trim()}»`:'Крышка с сапфировым окном и номером 119 из 300');
  $('#ntM').textContent=NOTE_M[cf.metal];$('#ntS').textContent=NOTE_S[cf.size];
}
let cfShown=total();
function cfPrice(){
  tween('pr',cfShown,total(),v=>{cfShown=Math.round(v/1000)*1000;cfT.textContent=money(cfShown);});
  vsC.value=desc();
}
function flip(b){
  cfFl.classList.toggle('bk',b);cfTurn.setAttribute('aria-pressed',String(b));
  cfFr.setAttribute('aria-hidden',String(b));cfBk.setAttribute('aria-hidden',String(!b));
}
$('#cfF').addEventListener('change',e=>{
  const t=e.target;if(t.type!=='radio')return;
  cf[t.name]=t.name==='size'?+t.value:t.value;
  cfRender();cfPrice();flip(false);
});
cfE.addEventListener('focus',()=>flip(true));
cfE.addEventListener('input',()=>{
  cf.eng=cfE.value;$$('.eu',cfBk).forEach(n=>{n.textContent=cf.eng;});
  cfBk.setAttribute('aria-label',cf.eng.trim()?`Крышка с гравировкой «${cf.eng.trim()}»`:'Крышка с сапфировым окном и номером 119 из 300');
  cfPrice();
});
$('#cfF').addEventListener('submit',e=>e.preventDefault());
cfTurn.addEventListener('click',()=>flip(!cfFl.classList.contains('bk')));
$('#cfGo').addEventListener('click',()=>{vsC.value=desc();});
cfRender();vsC.value=desc();

/* ---------- примерка ---------- */
const DN=['вс','пн','вт','ср','чт','пт','сб'],DA=['воскресенье','понедельник','вторник','среду','четверг','пятницу','субботу'];
const MG=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const MS=['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'];
const TIMES=['12:00','15:00','18:00'];
const DAYS=[];{let t=new Date();t.setHours(12,0,0,0);while(DAYS.length<6){t=new Date(t.getTime()+864e5);if(t.getDay()!==0)DAYS.push(t);}}
const taken=(d,i)=>(d.getDate()*7+d.getMonth()*3+i*5)%4===0;
const dy=$('#dy'),tm=$('#tm'),vsF=$('#vsF'),vsE=$('#vsE'),vsOk=$('#vsOk');
let selD=0,selT=-1;
dy.innerHTML=DAYS.map((d,i)=>`<button type="button" data-i="${i}" aria-pressed="${i===0}" aria-label="${DA[d.getDay()]}, ${d.getDate()} ${MG[d.getMonth()]}">${DN[d.getDay()]}<small>${d.getDate()} ${MS[d.getMonth()]}</small></button>`).join('');
function times(){
  const d=DAYS[selD];
  if(selT>=0&&taken(d,selT))selT=-1;
  tm.innerHTML=TIMES.map((t,i)=>{const x=taken(d,i);return `<button type="button" data-t="${i}" aria-pressed="${i===selT}"${x?` disabled aria-label="${t}, занято"`:''}>${t}</button>`;}).join('');
}
times();
dy.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;selD=+b.dataset.i;$$('button',dy).forEach(x=>x.setAttribute('aria-pressed',String(x===b)));times();});
tm.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;selT=+b.dataset.t;$$('button',tm).forEach(x=>x.setAttribute('aria-pressed',String(x===b)));vsE.textContent='';});
vsF.addEventListener('submit',e=>{
  e.preventDefault();
  const n=$('#vsN').value.trim(),p=$('#vsP').value.replace(/\D/g,'');
  if(selT<0){vsE.textContent='Выберите время: часы, которые не зачёркнуты, свободны.';tm.querySelector('button:not(:disabled)')?.focus();return;}
  if(n.length<2){vsE.textContent='Напишите, как к вам обращаться.';$('#vsN').focus();return;}
  if(p.length<10){vsE.textContent='Проверьте телефон: нужно 10 цифр или больше.';$('#vsP').focus();return;}
  const d=DAYS[selD],code='OR-'+String(1000+Math.floor(Math.random()*9000));
  $('#vsOkT').textContent=`${n}, ждём вас ${d.getDay()===2?"во":"в"} ${DA[d.getDay()]}, ${d.getDate()} ${MG[d.getMonth()]}, в ${TIMES[selT]}. Подготовим к примерке: ${lc(vsC.value.split(' — ')[0])}. Мастер позвонит накануне и напомнит адрес. Номер записи ${code}.`;
  vsF.hidden=true;vsOk.hidden=false;vsOk.focus();
});
$('#vsP').addEventListener('input',()=>{vsE.textContent='';});

/* лупа: ведёте пальцем — двигаете лупу над механизмом */
const lp=$('#lp');
if(lp&&!RM){
  lp.addEventListener('pointermove',e=>{const r=lp.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;lp.style.setProperty('--x',(-x*16).toFixed(1)+'%');lp.style.setProperty('--y',(-y*16).toFixed(1)+'%');});
  lp.addEventListener('pointerleave',()=>{lp.style.setProperty('--x','0%');lp.style.setProperty('--y','0%');});
}

/* свет на «солнечном» циферблате идёт за рукой */
if(!RM&&matchMedia('(hover: hover) and (pointer: fine)').matches){
  const sheen=(zone,get)=>zone.addEventListener('pointermove',e=>{
    const g=get();if(!g)return;const r=zone.getBoundingClientRect();
    const a=((e.clientX-r.left)/r.width-.5)*70+((e.clientY-r.top)/r.height-.5)*30;
    g.setAttribute('transform',`rotate(${a.toFixed(1)} 200 200)`);
  });
  sheen($('#top'),()=>$('.ry',hw));
  sheen($('.cf-st'),()=>$('.ry',cfFr));
}

/* ---------- такт: шаги по 1/8 секунды ---------- */
const TW=new Map();
function tween(key,from,to,fn,n=8){
  if(RM||from===to){TW.delete(key);fn(to);return;}
  TW.set(key,{k:0,n,from,to,fn});
}
const vis={hero:true,sec:false,pr:false,cf:false};
const io=new IntersectionObserver(es=>es.forEach(e=>{vis[e.target.dataset.v]=e.isIntersecting;}),{rootMargin:'60px 0px'});
[['#top','hero'],['#sec','sec'],['#pribor','pr'],['#conf','cf']].forEach(([s,k])=>{const el=$(s);el.dataset.v=k;io.observe(el);});

/* завод: скролл крутит головку, запас хода только растёт */
const resN=$('#resN'),resA=$('#resA'),ftN=$('#ftN'),ftU=$('#ftU'),hd=$('#hd');
let wound=0,resShown=0;
function renderRes(){
  resN.textContent=resShown;resA.style.strokeDasharray=`${(resShown/72*100).toFixed(2)} 100`;
  ftN.textContent=resShown;ftU.textContent=plur(resShown,HRS);
  if(W.hero&&W.hero.kn)W.hero.kn.setAttribute('transform',`translate(0 ${fx((resShown%3)*1.33)})`);
}
function onScroll(){
  hd.classList.toggle('sc',scrollY>8);
  const max=document.documentElement.scrollHeight-innerHeight,p=max>0?Math.min(1,scrollY/max):1;
  const h=Math.round(p*72);
  if(h>wound){wound=h;if(RM){resShown=wound;renderRes();}}
  rzActive();
}
let sTick=false;
addEventListener('scroll',()=>{if(!sTick){sTick=true;requestAnimationFrame(()=>{sTick=false;onScroll();});}},{passive:true});
onScroll();renderRes();

let lastB=-1;
function beat(now,b){
  const ms=localMs(now);
  if(intro&&intro!=='wait'){
    intro.k++;const e=intro.k/8;
    setHands(W.hero,{h:intro.f.h+intro.d.h*e,m:intro.f.m+intro.d.m*e,s:intro.f.s+intro.d.s*e});
    if(intro.k>=8){intro=null;caption();}
  }else if(!intro){
    if(vis.hero)setHands(W.hero,angles(ms));
    if(new Date(now).getMinutes()!==lastMin)caption();
  }
  if(vis.cf)setHands(W.cf,angles(ms));
  if(!RM&&vis.sec)ruler(b);
  if(!RM&&vis.pr&&tg.ctx){tgDot(tg.n,true);tg.n++;}
  if(resShown<wound){resShown=Math.min(wound,resShown+Math.max(1,Math.ceil((wound-resShown)/8)));renderRes();}
  TW.forEach((t,key)=>{t.k++;t.fn(t.from+(t.to-t.from)*t.k/t.n);if(t.k>=t.n)TW.delete(key);});
}
function frame(){
  const now=Date.now(),b=Math.floor(now/BEAT);
  if(b!==lastB){lastB=b;beat(now,b);}
  requestAnimationFrame(frame);
}
if(RM){setHands(W.hero,angles(localMs(Date.now())));}
requestAnimationFrame(frame);
})();
