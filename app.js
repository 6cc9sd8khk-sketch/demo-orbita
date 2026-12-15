/* ORBITA — анимации и интерактив */
(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
gsap.registerPlugin(ScrollTrigger,SplitText);

/* ---------- часы: рисуем ---------- */
$('#hws').innerHTML=Watch.full({id:'hero',metal:'steel',dial:'obsidian'});
$('#hws').dataset.live='1';
const ORB=window.ORB=window.ORB||{};
ORB.xp={tilt:0,spin:0,ex:0,scale:1,active:-1};

const L=Watch.layers({id:'xp',metal:'steel',dial:'obsidian'});
const ORDER=['back','move','dial','hands','case','glass'];   // снизу вверх
$('#rig').innerHTML=ORDER.map((k,i)=>`<div class="xp-l l-${k}" data-k="${k}"><svg viewBox="0 0 400 400" ${k==='hands'?'data-live="1"':''}>${L[k]}</svg></div>`).join('');

const COL=[
 {n:'Obsidian',dial:'obsidian',metal:'steel',glow:'rgba(217,179,124,.55)',bg:'#0b0c0e',d:'Сталь · чёрный «солнечные лучи»',p:'€ 3 900'},
 {n:'Adriatica',dial:'adriatic',metal:'steel',glow:'rgba(70,150,205,.6)',bg:'#0a1219',d:'Сталь · синий цвета залива',p:'€ 3 900'},
 {n:'Oliva',dial:'olive',metal:'bronze',glow:'rgba(150,175,100,.5)',bg:'#0e110b',d:'Бронза · оливковый, патина со временем',p:'€ 4 180'},
 {n:'Opal',dial:'opal',metal:'rose',glow:'rgba(245,205,180,.5)',bg:'#15110f',d:'Розовое золото · опаловый',p:'€ 6 300'}];
$('#ctrack').innerHTML=COL.map((c,i)=>`<article class="card" data-cur="${c.n}" style="--glow:${c.glow}"><div class="card-v"><span class="card-n">0${i+1} / 04</span><img src="img/r-${c.dial}.webp?v=1" alt="ORBITA Meridian ${c.n} — ${c.d}" loading="lazy" width="1000" height="870"></div>
 <div class="card-i"><div><h3>${c.n}</h3><p>${c.d}</p></div><b>${c.p}</b></div></article>`).join('');

/* ---------- живое время ---------- */
const live=()=>$$('svg[data-live]');
function tick(){const n=new Date(new Date().toLocaleString('en-US',{timeZone:'Europe/Moscow'}));const ms=Date.now()%1000;
  const s=n.getSeconds()+ms/1000,m=n.getMinutes()+s/60,h=n.getHours()%12+m/60;
  live().forEach(sv=>{sv.querySelectorAll('.hh').forEach(g=>g.setAttribute('transform',`rotate(${h*30} 200 200)`));
    sv.querySelectorAll('.hm').forEach(g=>g.setAttribute('transform',`rotate(${m*6} 200 200)`));
    sv.querySelectorAll('.hs').forEach(g=>g.setAttribute('transform',`rotate(${s*6} 200 200)`));});
  $('#clk').textContent=n.toLocaleTimeString('ru-RU');requestAnimationFrame(tick)}
tick();

/* ---------- калибр ---------- */
const MP=[['Баланс',259,154,'Сердце часов: 28 800 полуколебаний в час. Регулируем в пяти положениях, допуск ±4 секунды в сутки.'],
 ['Колёсная передача',150,160,'Шестерни с ручной отделкой «солнечное зерно» передают энергию от барабана к спуску.'],
 ['Заводной барабан',245,250,'Двойной барабан хранит энергию на 72 часа — можно снять часы на все выходные.'],
 ['Мост с подписью',200,284,'Каждый мост вручную подписывает мастер, который собрал механизм. Номер экземпляра — на крышке.'],
 ['Ротор',200,96,'Вольфрамовый ротор с гравировкой «Côtes de Moscou» заводит пружину от движений руки.']];
const mv=Watch.layers({id:'cal',metal:'steel',dial:'obsidian'}).move;
const rotor=`<g class="rot" style="transform-origin:200px 200px"><path d="M200 200 L${200-128} 200 A128 128 0 0 1 ${200+128} 200Z" fill="rgba(60,64,70,.55)" stroke="rgba(217,179,124,.35)"/>${Array.from({length:8},(_,i)=>`<path d="M${200-120+i*30} 200 A${128-i*14} ${128-i*14} 0 0 1 ${200+120-i*30} 200" fill="none" stroke="rgba(255,255,255,.05)" stroke-width="6"/>`).join('')}</g>`;
$('#cal').innerHTML=`<g transform="translate(250 250) scale(1.62) translate(-200 -200)">${mv}${rotor}${MP.map((p,i)=>`<g class="hot${i?'':' on'}" data-i="${i}" role="button" tabindex="0" aria-label="${p[0]}"><circle class="r1" cx="${p[1]}" cy="${p[2]}" r="11"/><circle class="r2" cx="${p[1]}" cy="${p[2]}" r="8.5"/><text x="${p[1]}" y="${p[2]+3}" text-anchor="middle">${i+1}</text></g>`).join('')}</g>`;
$('#ml').innerHTML=MP.map((p,i)=>`<button type="button" class="cal-i${i?'':' on'}" data-i="${i}"><span class="mono">0${i+1}</span><h3>${p[0]}</h3><p>${p[3]}</p></button>`).join('');
function pick(i){$$('.hot,.cal-i').forEach(e=>e.classList.toggle('on',+e.dataset.i===i));ORB.onPick&&ORB.onPick(i)}
ORB.pick=pick;
$('#cal').addEventListener('click',e=>{const g=e.target.closest('.hot');if(g)pick(+g.dataset.i)});
$('#cal').addEventListener('keydown',e=>{const g=e.target.closest('.hot');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();pick(+g.dataset.i)}});
$('#ml').addEventListener('click',e=>{const g=e.target.closest('.cal-i');if(g)pick(+g.dataset.i)});
if(!reduce) gsap.to('.rot',{rotation:360,duration:40,repeat:-1,ease:'none',svgOrigin:'200 200'});

/* ---------- конфигуратор ---------- */
const OC=[['Сталь','steel','#C9CED3',0],['Титан','titan','#8E9399',350],['Бронза','bronze','#B07A45',280],['Розовое золото','rose','#D7A08A',2400]];
const OD=[['Обсидиан','obsidian','#15171a','rgba(217,179,124,.3)'],['Адриатика','adriatic','#1E4E6E','rgba(70,150,205,.38)'],['Олива','olive','#4A5A3C','rgba(150,175,100,.32)'],['Опал','opal','#EEE8DB','rgba(245,225,200,.3)']];
const OS=[['Коньяк','#6B3F22',0],['Чёрный','#1B1B1B',0],['Стальной браслет','#A9ADB2',390],['Каучук','#2E3A44',60]];
const st={c:0,d:0,s:0,z:39};let price=3900;const pr={v:3900};
const sw=(id,Lst,k,ci)=>$(id).innerHTML=Lst.map((o,i)=>`<button type="button" style="background:${o[ci]}" data-i="${i}" class="${st[k]===i?'on':''}" aria-label="${o[0]}" title="${o[0]}"></button>`).join('');
function draw(anim){sw('#oc',OC,'c',2);sw('#od',OD,'d',2);sw('#os',OS,'s',1);
  const k=st.z/39;
  $('#cw').dataset.live='1';
  $('#cw').innerHTML=`<g transform="translate(200 280) scale(${k}) translate(-200 -200)">${Watch.strapped({id:'cf',metal:OC[st.c][1],dial:OD[st.d][1],strap:OS[st.s][1],strapMetal:st.s===2})}</g>`;
  $('#sglow').style.background=`radial-gradient(circle,${OD[st.d][3]},transparent 62%)`;
  $('#lc').textContent=OC[st.c][0];$('#ld').textContent=OD[st.d][0];$('#ls').textContent=OS[st.s][0];$('#cn').textContent='Meridian '+st.z;
  const eng=$('#eg').value.trim();price=3900+OC[st.c][3]+OS[st.s][2]+(st.z===42?200:0)+(eng?120:0);
  gsap.to(pr,{v:price,duration:anim?.9:0,ease:'power3.out',onUpdate:()=>$('#tot').textContent='€ '+Math.round(pr.v).toLocaleString('ru-RU')});
  $('#sku').textContent=`MR${st.z}-${'STBR'[st.c]}${'OAVP'[st.d]}${'KBMR'[st.s]}`;
  ORB.conf={metal:OC[st.c][1],dial:OD[st.d][1],strap:['cognac','black','bracelet','rubber'][st.s],size:st.z,eng};dispatchEvent(new CustomEvent('orb:conf',{detail:ORB.conf}));
  $('#fcfg').value=`Meridian ${st.z}: ${OC[st.c][0].toLowerCase()}, ${OD[st.d][0].toLowerCase()}, ${OS[st.s][0].toLowerCase()}${eng?', гравировка «'+eng+'»':''} — € ${price.toLocaleString('ru-RU')}`;
  if(anim&&!reduce) gsap.fromTo('#cw',{rotationY:-28,scale:.94,transformPerspective:900},{rotationY:0,scale:1,duration:1.1,ease:'expo.out'});}
[['#oc','c'],['#od','d'],['#os','s']].forEach(([id,k])=>$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;st[k]=+b.dataset.i;draw(true)}));
$('#oz').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;st.z=+b.dataset.z;$$('#oz button').forEach(x=>x.classList.toggle('on',x===b));draw(true)});
$('#eg').addEventListener('input',()=>draw(false));
draw(false);

/* ---------- форма ---------- */
$('#f').addEventListener('submit',e=>{e.preventDefault();let ok=true;
  e.target.querySelectorAll('[required]').forEach(i=>{const b=!i.value.trim();i.classList.toggle('err',b);if(b)ok=false});
  if(ok){e.target.hidden=true;$('#ok').hidden=false;ScrollTrigger.refresh()}});

/* ---------- плавный скролл ---------- */
let lenis=null;
if(!reduce){
  lenis=new Lenis({lerp:.2,wheelMultiplier:1.05});gsap.globalTimeline.timeScale(1.3);
  lenis.on('scroll',ScrollTrigger.update);
  gsap.ticker.add(t=>lenis.raf(t*1000));gsap.ticker.lagSmoothing(0);
  lenis.stop();
}
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{const id=a.getAttribute('href');const t=id==='#top'?0:$(id);if(t===null)return;
  e.preventDefault();lenis?lenis.scrollTo(t,{duration:.8}):(t===0?scrollTo({top:0}):t.scrollIntoView())}));

/* ---------- курсор и магнит ---------- */
if(fine&&!reduce){
  const cur=$('#cur'),dot=$('#curd'),lab=$('#curl');
  const cx=v=>gsap.set(cur,{x:v}),cy=v=>gsap.set(cur,{y:v});
  const dx=v=>gsap.set(dot,{x:v}),dy=v=>gsap.set(dot,{y:v});
  addEventListener('mousemove',e=>{cx(e.clientX);cy(e.clientY);dx(e.clientX);dy(e.clientY)});
  document.addEventListener('mouseover',e=>{const t=e.target.closest('[data-cur]');
    if(t){lab.textContent=t.dataset.cur;cur.classList.add('big')}else cur.classList.remove('big');
    cur.classList.toggle('hov',!t&&!!e.target.closest('a,button,.hot'))});
  $$('.mag').forEach(el=>{const xt=gsap.quickTo(el,'x',{duration:.6,ease:'power3'}),yt=gsap.quickTo(el,'y',{duration:.6,ease:'power3'});
    el.addEventListener('mousemove',e=>{const r=el.getBoundingClientRect();xt((e.clientX-r.left-r.width/2)*.3);yt((e.clientY-r.top-r.height/2)*.4)});
    el.addEventListener('mouseleave',()=>{gsap.to(el,{x:0,y:0,duration:1,ease:'elastic.out(1,.4)'})});});
  // наклон часов в герое за мышью
  const hs=$('#hws'),rx=gsap.quickTo(hs,'rotationX',{duration:1.2,ease:'power3'}),ry=gsap.quickTo(hs,'rotationY',{duration:1.2,ease:'power3'});
  gsap.set(hs,{transformPerspective:1400});
  $('#hero').addEventListener('mousemove',e=>{ry((e.clientX/innerWidth-.5)*26);rx(-(e.clientY/innerHeight-.5)*20)});
}

/* ---------- запуск ---------- */
function init(){
  if(reduce){$('#pl').remove();document.body.classList.remove('is-loading');staticState();return}

  // разбивка текста
  const heroSplit=new SplitText('.hero-h',{type:'lines,words',mask:'lines'});
  const heads=$$('.split:not(.hero-h)').map(el=>({el,s:new SplitText(el,{type:'lines,words',mask:'lines'})}));
  const mf=new SplitText('#mft',{type:'words',wordsClass:'w'});

  gsap.set(heroSplit.words,{yPercent:110});
  gsap.set('.hero-word span',{yPercent:105});
  gsap.set('#hw',{scale:.55,rotation:-40,opacity:0});
  gsap.set('.hero-glow',{opacity:0,scale:.6});
  gsap.set(['.hero-k','.hero-r','.hero-b'],{opacity:0,y:24});
  gsap.set('.hd',{opacity:0,y:-20});

  // прелоадер
  const n={v:0};
  const tl=gsap.timeline();
  tl.to(n,{v:100,duration:2,ease:'power2.inOut',onUpdate:()=>$('#pln').textContent=String(Math.round(n.v)).padStart(2,'0')})
    .to('.pl-prog',{strokeDashoffset:0,duration:2,ease:'power2.inOut'},0)
    .from('.pl-word',{letterSpacing:'1.4em',opacity:0,duration:1.6,ease:'expo.out'},0)
    .to('.pl-mid',{opacity:0,y:-20,duration:.5,ease:'power2.in'},'+=.1')
    .to('.pl-ring',{scale:2.4,opacity:0,duration:1,ease:'expo.in'},'<')
    .to('#pl',{clipPath:'inset(0 0 100% 0)',duration:1.1,ease:'expo.inOut'},'-=.35')
    .add(()=>{$('#pl').remove();document.body.classList.remove('is-loading');lenis&&lenis.start()})
    .to('.hero-word span',{yPercent:0,duration:1.6,stagger:.06,ease:'expo.out'},'-=.7')
    .to('#hw',{scale:1,rotation:0,opacity:1,duration:2,ease:'expo.out'},'<.1')
    .to('.hero-glow',{opacity:1,scale:1,duration:2,ease:'expo.out'},'<')
    .to(heroSplit.words,{yPercent:0,duration:1.3,stagger:.07,ease:'expo.out'},'<.3')
    .to(['.hd','.hero-k','.hero-r','.hero-b'],{opacity:1,y:0,duration:1.2,stagger:.08,ease:'expo.out'},'<.2');
  gsap.set('#pl',{clipPath:'inset(0 0 0% 0)'});

  // прогресс
  gsap.to('#bar',{scaleX:1,ease:'none',scrollTrigger:{start:0,end:'max',scrub:.3}});

  // герой уходит
  gsap.timeline({scrollTrigger:{trigger:'#hero',start:'top top',end:'bottom top',scrub:true}})
    .to('.hero-watch',{yPercent:30,scale:.82,ease:'none'},0)
    .to('.hero-word',{scale:1.18,opacity:0,ease:'none'},0)
    .to(['.hero-l','.hero-r'],{y:-80,opacity:0,ease:'none'},0);

  // заголовки
  heads.forEach(({el,s})=>gsap.from(s.words,{yPercent:110,duration:1.3,stagger:.05,ease:'expo.out',scrollTrigger:{trigger:el,start:'top 85%'}}));

  // манифест: слова проявляются при скролле
  gsap.to(mf.words,{opacity:1,stagger:.1,ease:'none',scrollTrigger:{trigger:'#mft',start:'top 80%',end:'bottom 40%',scrub:true}});

  // счётчики
  $$('.st').forEach((el,i)=>{const c=el.querySelector('.cnt'),to=+c.dataset.to,o={v:0};
    ScrollTrigger.create({trigger:el,start:'top 88%',once:true,onEnter:()=>{
      gsap.to(o,{v:to,duration:2.2,delay:i*.12,ease:'power3.out',onUpdate:()=>c.textContent=Math.round(o.v)});
      gsap.to(el,{'--p':1,duration:1.6,delay:i*.12,ease:'expo.out'});
      gsap.from(el.children,{y:30,opacity:0,duration:1.2,stagger:.08,delay:i*.12,ease:'expo.out'});}});});

  // РАЗБОР ЧАСОВ
  const layers=$$('.xp-l'),items=$$('#xpl li');
  const Z=[-170,-70,20,100,180,270];      // back..glass
  let active=-1;
  const setActive=i=>{if(i===active)return;active=i;
    items.forEach((li,j)=>li.classList.toggle('on',j===i));ORB.xp.active=i;
    layers.forEach((l,j)=>gsap.to(l,{opacity:i<0||5-j===i?1:.35,duration:.5}));};
  gsap.set(layers,{z:(i)=>i*1.5});
  const xtl=gsap.timeline({scrollTrigger:{trigger:'#xp',start:'top top',end:'+=320%',pin:true,scrub:1,
    onUpdate:self=>{const p=self.progress;setActive(p<.3?-1:Math.min(5,Math.floor((p-.3)/.62*6)))}}});
  xtl.fromTo('#rig',{rotationX:0,rotationZ:0,scale:1.05},{rotationX:60,rotationZ:-32,scale:.86,duration:1,ease:'power2.inOut'})
     .to(layers,{z:i=>Z[i]*(innerWidth<1000?.62:1),duration:1.4,ease:'power3.inOut',stagger:{each:.04,from:'end'}},'-=.25')
     .to('#rig',{rotationZ:-48,duration:2.4,ease:'none'},'<.4')
     .to({},{duration:.4});
  // то же для 3D-модели из Blender
  xtl.to(ORB.xp,{tilt:1,spin:-.56,scale:.92,duration:1,ease:'power2.inOut'},0)
     .to(ORB.xp,{ex:1,duration:1.4,ease:'power3.inOut'},.75)
     .to(ORB.xp,{spin:-.84,duration:2.4,ease:'none'},1.15);

  // бегущая строка с реакцией на скорость скролла
  const mq=gsap.to('#mq',{xPercent:-50,duration:38,ease:'none',repeat:-1});
  const sk=gsap.quickTo('#mq','skewX',{duration:.6,ease:'power3'});
  let calm;
  ScrollTrigger.create({onUpdate:self=>{const v=self.getVelocity();
    mq.timeScale(gsap.utils.clamp(-7,7,v/200||1));sk(gsap.utils.clamp(-8,8,-v/260));
    calm&&calm.kill();calm=gsap.delayedCall(.15,()=>{gsap.to(mq,{timeScale:self.direction>0?1:-1,duration:1.2});sk(0)})}});

  // КОЛЛЕКЦИЯ — горизонтально
  const track=$('#ctrack'),pin=$('.col-pin'),cards=$$('.card');
  const dist=()=>track.scrollWidth-innerWidth;
  const hz=gsap.to(track,{x:()=>-dist(),ease:'none',scrollTrigger:{trigger:'#col',start:'top top',end:()=>'+='+dist(),pin:pin,scrub:1,invalidateOnRefresh:true,
    onUpdate:self=>{const i=Math.min(3,Math.round(self.progress*3));$('#cidx').textContent='0'+(i+1);
      gsap.set('#cbar',{scaleX:self.progress});pin.style.backgroundColor=COL[i].bg}}});
  cards.forEach(c=>gsap.fromTo(c.querySelector('img'),{rotation:-35,scale:.78},{rotation:0,scale:1,ease:'none',scrollTrigger:{trigger:c,containerAnimation:hz,start:'left right',end:'left 35%',scrub:true}}));

  // фото: раскрытие маской
  $$('.rvl').forEach(f=>{const img=f.querySelector('img');
    gsap.timeline({scrollTrigger:{trigger:f,start:'top 82%'}})
      .to(f,{clipPath:'inset(0% 0 0 0)',duration:1.5,ease:'expo.inOut'})
      .to(img,{scale:1,duration:2,ease:'expo.out'},'<.2');
    gsap.fromTo(f,{y:60},{y:-60,ease:'none',scrollTrigger:{trigger:f,start:'top bottom',end:'bottom top',scrub:true}});});

  // калибр — вращение диска при въезде
  gsap.from('.cal-disc',{rotation:-60,scale:.8,opacity:0,duration:2,ease:'expo.out',scrollTrigger:{trigger:'.cal',start:'top 70%'}});
  gsap.from('.cal-i',{y:30,opacity:0,stagger:.08,duration:1,ease:'expo.out',scrollTrigger:{trigger:'.cal-list',start:'top 85%'}});

  // конфигуратор
  gsap.from('.stage',{clipPath:'inset(18% 18% 18% 18% round 4px)',duration:1.6,ease:'expo.inOut',scrollTrigger:{trigger:'.cg',start:'top 75%'}});
  gsap.from('.opt,.sum',{y:40,opacity:0,stagger:.08,duration:1.1,ease:'expo.out',scrollTrigger:{trigger:'.opts',start:'top 80%'}});

  // хронология
  gsap.to('.tl',{'--p':1,ease:'none',scrollTrigger:{trigger:'.tl',start:'top 85%',end:'bottom 55%',scrub:true,
    onUpdate:s=>$$('.tl-i').forEach((t,i)=>t.classList.toggle('on',s.progress>=i/4))}});
  gsap.from('.tl-i',{y:40,opacity:0,stagger:.1,duration:1.1,ease:'expo.out',scrollTrigger:{trigger:'.tl',start:'top 85%'}});

  // бутик
  gsap.from('.fl,#f .btn',{y:30,opacity:0,stagger:.08,duration:1,ease:'expo.out',scrollTrigger:{trigger:'#f',start:'top 85%'}});

  // подвал
  gsap.from('.ft-word span',{yPercent:100,stagger:.05,duration:1.4,ease:'expo.out',scrollTrigger:{trigger:'.ft',start:'top 85%'}});

  ScrollTrigger.refresh();
}

function staticState(){
  gsap.set('.rvl',{clipPath:'none'});
  gsap.set('#rig',{rotationX:60,rotationZ:-32,scale:.86});Object.assign(ORB.xp,{tilt:1,ex:1,spin:-.56,scale:.92});
  const Z=[-170,-70,20,100,180,270];$$('.xp-l').forEach((l,i)=>gsap.set(l,{z:Z[i]*(innerWidth<1000?.62:1)}));
  $$('#xpl li').forEach(li=>li.classList.add('on'));
  $$('.cnt').forEach(c=>c.textContent=c.dataset.to);$$('.st').forEach(s=>s.style.setProperty('--p',1));
  $$('#mft .w').forEach(w=>w.style.opacity=1);
}

let started=false;const go=()=>{if(!started){started=true;init()}};
document.fonts.ready.then(go);setTimeout(go,2500);
})();
