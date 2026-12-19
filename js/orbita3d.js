/* ORBITA — живые 3D-часы на сайте. Модель: blender/watch.py → model/meridian.glb (Draco).
   Сцены: герой (живое время), разборка на слои, калибр с точками, конфигуратор. */
import * as THREE from './three.module.min.js';
import {GLTFLoader} from './GLTFLoader.js';
import {DRACOLoader} from './DRACOLoader.js';
import {RGBELoader} from './RGBELoader.js';
import {METALS,DIALS,IDXMET,STRAPS,dialTex,cotes,perlage,leather,backTex,radialDir,textPlate} from './tex3d.js';

const ORB=window.ORB=window.ORB||{};
const TAU=Math.PI*2,$=s=>document.querySelector(s);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const small=matchMedia('(max-width: 900px)').matches;
const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
const lerp=(a,b,t)=>a+(b-a)*t;

function glOK(){try{return !!document.createElement('canvas').getContext('webgl2')}catch(e){return false}}

/* ---------- материалы по именам из Blender ---------- */
function makeMats(an){const PM=o=>new THREE.MeshPhysicalMaterial(o);
  const lab=(t,c,f)=>PM({map:textPlate(t,c,f),transparent:true,metalness:.8,roughness:.3,depthWrite:false});
  return {
    case_polish:PM({metalness:1,roughness:.1,clearcoat:.4,clearcoatRoughness:.04}),
    case_brushed:PM({metalness:1,roughness:.3}),
    rehaut:PM({color:0x222326,metalness:1,roughness:.45}),
    crown_cap:PM({color:0xe6c58a,metalness:1,roughness:.18}),
    dial:PM({metalness:.2,roughness:.42,anisotropy:.6,anisotropyMap:radialDir(an),clearcoat:.15,clearcoatRoughness:.2,envMapIntensity:.3,specularIntensity:.5}),
    index:PM({metalness:1,roughness:.07,clearcoat:.6}),
    lume:PM({color:0xeeeee4,roughness:.6,emissive:0x9fd6a0,emissiveIntensity:.04}),
    hand:PM({metalness:1,roughness:.1,clearcoat:.8}),
    seconds:PM({metalness:1,roughness:.2}),
    sapphire:PM({color:0xffffff,metalness:0,roughness:0,transparent:true,opacity:.1,ior:1.77,specularIntensity:1,iridescence:.4,iridescenceIOR:1.3,iridescenceThicknessRange:[100,260],depthWrite:false,envMapIntensity:1.6}),
    plate:PM({color:0xb8bcc1,metalness:1,roughness:.36,map:perlage(an)}),
    bridge:PM({color:0xeceef0,metalness:1,roughness:.22,map:cotes(an),clearcoat:.2}),
    gold:PM({color:0xe8bd72,metalness:1,roughness:.24}),
    gold_polish:PM({color:0xf2cf8e,metalness:1,roughness:.08}),
    steel_polish:PM({color:0xeceef0,metalness:1,roughness:.06}),
    ratchet:PM({color:0xe9ebed,metalness:1,roughness:.2}),
    ruby:PM({color:0xc0102c,metalness:0,roughness:.03,clearcoat:1,ior:1.76,emissive:0x3a0008}),
    blued:PM({color:0x1f46b3,metalness:1,roughness:.2,clearcoat:.7}),
    slot:PM({color:0x0b1430,metalness:1,roughness:.5}),
    rotor:PM({color:0xe6c27e,metalness:1,roughness:.2,map:cotes(an)}),
    tungsten:PM({color:0x9da2a8,metalness:1,roughness:.15}),
    engrave_sig:lab('OR-01 · M.P.','#d9b37c','italic 64px "Cormorant Garamond",serif'),
    engrave_sig2:lab('ORBITA · 25 JEWELS','#d9b37c','40px "IBM Plex Mono",monospace'),
    engrave_rotor:lab('ORBITA','#3b2a14','56px "Tenor Sans",serif'),
    caseback:PM({metalness:1,roughness:.28,map:backTex('',an)}),
    back_inner:PM({color:0x9a9ea3,metalness:1,roughness:.35,map:perlage(an)}),
    leather_cognac:PM({map:leather(STRAPS.cognac,true,an),roughness:.55,sheen:.35,sheenColor:0x8a5a3a,clearcoat:.12,clearcoatRoughness:.4}),
    leather_black:PM({map:leather(STRAPS.black,true,an),roughness:.5,sheen:.3,sheenColor:0x555555,clearcoat:.12,clearcoatRoughness:.4}),
    rubber:PM({map:leather(STRAPS.rubber,false,an),roughness:.75})
  }}

let GLTF=null,HDR=null;

/* ---------- экземпляр часов ---------- */
function watch(cfg,an,{perLayer=false}={}){
  const root=GLTF.scene.clone(true),mats=lite(makeMats(an)),by=n=>root.getObjectByName(n);
  const LAY=['back','move','dial','hands','case','glass'],L={};LAY.forEach(k=>L[k]=by('L_'+k));
  const layerMats={};
  root.traverse(o=>{if(!o.isMesh)return;const n=o.material.name;let m=mats[n]||o.material;
    if(perLayer){let p=o,k=null;while(p){if(p.name&&p.name.startsWith('L_')){k=p.name.slice(2);break}p=p.parent}
      if(k){layerMats[k]=layerMats[k]||{};m=layerMats[k][n]=layerMats[k][n]||m.clone();m.userData.base={c:m.color.clone(),e:m.envMapIntensity,o:m.opacity}}}
    o.material=m;o.userData.mat=n});
  const H={h:by('hand_h'),m:by('hand_m'),s:by('hand_s')},rot=by('rotor'),bal=by('balance'),esc=by('escape');
  const wheels=[1,2,3,4,5,6].map(i=>by('wheel_'+i)).filter(Boolean);
  const strap=by('STRAP'),brace=by('BRACELET');
  const w={root,L,mats,layerMats,strap,brace,cfg:{...cfg},
    apply(c){Object.assign(w.cfg,c);const M=METALS[w.cfg.metal]||METALS.steel,D=DIALS[w.cfg.dial]||DIALS.obsidian;
      const all=perLayer?Object.values(layerMats).flatMap(o=>Object.entries(o)):Object.entries(mats);
      for(const [n,m] of all){
        if(n==='case_polish'){m.color.set(M.c);m.roughness=M.r}
        if(n==='case_brushed'){m.color.set(M.c);m.roughness=M.brush}
        if(n==='caseback'){m.color.set(M.c)}
        if(n==='index'||n==='hand'){m.color.set(IDXMET[D.idx])}
        if(n==='seconds'){m.color.set(D.acc)}
        if(n==='dial'){if(m.map)m.map.dispose();m.map=dialTex(w.cfg.dial,an);m.metalness=w.cfg.dial==='opal'?.05:.2;m.roughness=.42;m.needsUpdate=true}
        if(m.userData.base)m.userData.base.c.copy(m.color)}
      const st=w.cfg.strap||'none';
      if(strap){strap.visible=st!=='none'&&st!=='bracelet';const lm=mats[st==='black'?'leather_black':st==='rubber'?'rubber':'leather_cognac'];strap.traverse(o=>{if(o.isMesh)o.material=lm})}
      if(brace)brace.visible=st==='bracelet'},
    engrave(t){const m=mats.caseback;if(m.map)m.map.dispose();m.map=backTex(t,an);m.needsUpdate=true},
    dim(k,amount){const lm=layerMats[k];if(!lm)return;for(const [n,m] of Object.entries(lm)){const b=m.userData.base;m.color.copy(b.c).multiplyScalar(amount);m.envMapIntensity=b.e*amount;
      if(n==='sapphire'){m.opacity=.1*amount}}},
    tick(now=Date.now(),anim=true){const n=new Date(new Date(now).toLocaleString('en-US',{timeZone:'Europe/Moscow'}));
      const s=n.getSeconds()+(now%1000)/1000,m=n.getMinutes()+s/60,h=n.getHours()%12+m/60;
      if(H.h)H.h.rotation.z=-h/12*TAU;if(H.m)H.m.rotation.z=-m/60*TAU;if(H.s)H.s.rotation.z=-Math.floor(s*8)/8/60*TAU;
      if(anim){const t=performance.now()/1000;if(bal)bal.rotation.z=Math.sin(t*TAU*2.5)*2.2;if(esc)esc.rotation.z=-Math.floor(t*5)/20*TAU;
        wheels.forEach((g,i)=>g.rotation.z=(i%2?1:-1)*t*(.03+i*.09));if(rot)rot.rotation.z=t*(w.rotorSpeed??.35)}}};
  w.apply(cfg);return w}

/* ---------- сцена ---------- */
// Каждая сцена создаётся, только когда блок рядом с экраном, и выгружается, когда далеко —
// одновременно живут максимум 1–2 WebGL-контекста. Кадры ограничены по частоте.
const stages=new Set();
function stage(canvas,{fov=26,dist=8.5,dpr=small?1.25:1.5,exposure=1.05,envRot=0,fps=small?30:60}={}){
  const r=new THREE.WebGLRenderer({canvas,antialias:!small||devicePixelRatio<2,alpha:true,powerPreference:'high-performance'});
  r.setPixelRatio(Math.min(devicePixelRatio,dpr));r.toneMapping=THREE.NeutralToneMapping;r.toneMappingExposure=exposure;
  const scene=new THREE.Scene(),pm=new THREE.PMREMGenerator(r);
  scene.environment=pm.fromEquirectangular(HDR).texture;pm.dispose();scene.environmentRotation.y=envRot;scene.environmentIntensity=1.15;
  const key=new THREE.DirectionalLight(0xfff4e6,2.4);key.position.set(-4,5,6);scene.add(key);
  const rim=new THREE.DirectionalLight(0xcfe0ff,1.4);rim.position.set(5,-2,3);scene.add(rim);
  const cam=new THREE.PerspectiveCamera(fov,1,.1,100);cam.position.set(0,0,dist);
  const ac=new AbortController(),io=new IntersectionObserver(es=>es.forEach(e=>st.on=e.isIntersecting),{rootMargin:'60px'});
  const st={r,scene,cam,canvas,sig:{signal:ac.signal},extra:[],an:small?4:Math.min(8,r.capabilities.getMaxAnisotropy()),on:false,update:null,last:0,step:1/fps,
    resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return false;const pr=r.getPixelRatio();
      if(canvas.width!==Math.round(w*pr)||canvas.height!==Math.round(h*pr)){r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}return true},
    frame(t){if(t-st.last<st.step*.92)return;st.last=t;if(!st.resize())return;st.update&&st.update(t);r.render(scene,cam)},
    async show(){st.resize();try{await r.compileAsync(scene,cam)}catch(e){}st.update&&st.update(performance.now()/1000);r.render(scene,cam);canvas.classList.add('on')},
    destroy(){ac.abort();io.disconnect();stages.delete(st);scene.traverse(o=>{if(o.isMesh){o.geometry.dispose()}});
      r.dispose();r.forceContextLoss();canvas.remove();st.extra.forEach(e=>e.remove())}};
  io.observe(canvas);stages.add(st);return st}

// упрощаем материалы на телефонах
function lite(mats){if(!small)return mats;for(const m of Object.values(mats)){m.clearcoat=0;m.iridescence=0;m.sheen=0;if(m.anisotropy)m.anisotropy=0}return mats}

function mount(el,build){if(!el)return;let st=null,busy=false;
  new IntersectionObserver(async es=>{const near=es[es.length-1].isIntersecting;
    if(near&&!st&&!busy){busy=true;await new Promise(r=>(window.requestIdleCallback||setTimeout)(r,{timeout:400}));st=build();if(st)await st.show();busy=false}
    /* сцену не уничтожаем: пересоздание контекста и шейдеров при каждом возврате давало подвисания; вне экрана она просто не рисуется */
    },{rootMargin:'90% 0px'}).observe(el)}

function loop(t){for(const s of stages)if(s.on)s.frame(t/1000);requestAnimationFrame(loop)}

/* ---------- 1. ГЕРОЙ ---------- */
function hero(){const box=$('#hw');if(!box)return;const c=document.createElement('canvas');c.className='w3d hero-c';box.appendChild(c);
  const st=stage(c,{fov:24,dist:small?7.1:6.1,fps:30});st.extra.push(c);const w=watch({metal:'steel',dial:'obsidian',strap:'cognac'},st.an);
  const pivot=new THREE.Group();pivot.add(w.root);st.scene.add(pivot);
  const ms={x:0,y:0,tx:0,ty:0};
  if(fine)$('#hero').addEventListener('mousemove',e=>{ms.tx=e.clientX/innerWidth-.5;ms.ty=e.clientY/innerHeight-.5},st.sig);
  st.update=t=>{ms.x=lerp(ms.x,ms.tx,.05);ms.y=lerp(ms.y,ms.ty,.05);
    pivot.rotation.set(-.32+ms.y*.45+(reduce?0:Math.sin(t*.6)*.03),.42+ms.x*.7+(reduce?0:Math.sin(t*.4)*.05),-.08);
    w.tick(Date.now(),!reduce)};
  return st}

/* ---------- 2. РАЗБОРКА ---------- */
function explode(){const box=$('.xp-stage');if(!box)return;const c=document.createElement('canvas');c.className='w3d xp-c';box.appendChild(c);
  const st=stage(c,{fov:26,dist:small?13.5:12.4});st.extra.push(c);const w=watch({metal:'steel',dial:'obsidian',strap:'none'},st.an,{perLayer:true});
  w.rotorSpeed=.5;
  const tilt=new THREE.Group(),spin=new THREE.Group();tilt.add(spin);spin.add(w.root);st.scene.add(tilt);
  const Z={back:-1.4,move:-.78,dial:-.12,case:.42,hands:1.08,glass:1.7},TOP=['glass','hands','case','dial','move','back'];
  const X=ORB.xp=ORB.xp||{tilt:0,spin:0,ex:0,scale:1,active:-1};const dimv={};
  st.update=t=>{tilt.rotation.x=-X.tilt*1.08;tilt.scale.setScalar(X.scale);spin.rotation.z=X.spin+(reduce?0:Math.sin(t*.3)*.02);
    tilt.position.y=-X.tilt*.12;
    for(const k in Z){w.L[k].position.z=Z[k]*X.ex*(small?.85:1);
      const target=X.active<0||TOP[X.active]===k?1:.28;dimv[k]=lerp(dimv[k]??1,target,.08);w.dim(k,dimv[k]);
      w.L[k].position.x=lerp(w.L[k].position.x,X.active>=0&&TOP[X.active]===k&&X.ex>.5?.0:0,.1)}
    w.tick(Date.now(),!reduce)};
  return st}

/* ---------- 3. КАЛИБР ---------- */
function calibre(){const disc=$('.cal-disc');if(!disc)return;const c=document.createElement('canvas');c.className='w3d cal-c';disc.appendChild(c);
  const st=stage(c,{fov:24,dist:6.4,envRot:1.2,fps:30});st.extra.push(c);const w=watch({metal:'steel',dial:'obsidian',strap:'none'},st.an);
  ['dial','hands','glass','back'].forEach(k=>w.L[k].visible=false);
  const lugs=[];w.L.case.traverse(o=>{if(o.isMesh&&/lug|crown/.test(o.name))lugs.push(o)});lugs.forEach(o=>o.visible=false);
  w.rotorSpeed=.12;
  const pivot=new THREE.Group();pivot.add(w.root);st.scene.add(pivot);
  // точки: баланс, передача, барабан, мост с подписью, ротор
  const MZ=-.12,A=[[.46,.3,MZ+.1],[.3,-.3,MZ+.12],[-.34,.3,MZ+.1],[.17,-.66,MZ+.09],null];
  const rotor=w.root.getObjectByName('rotor');
  const lay=document.createElement('div');lay.className='hot3';disc.appendChild(lay);st.extra.push(lay);
  const names=['Баланс','Колёсная передача','Заводной барабан','Мост с подписью','Ротор'];
  const btn=names.map((n,i)=>{const b=document.createElement('button');b.type='button';b.className='hot'+(i?'':' on');b.dataset.i=i;b.setAttribute('aria-label',n);b.innerHTML=`<span>${i+1}</span>`;lay.appendChild(b);
    b.addEventListener('click',()=>{ORB.pick?ORB.pick(i):0});return b});
  let focus=+(document.querySelector('.cal-i.on')?.dataset.i||0);btn.forEach((b,i)=>b.classList.toggle('on',i===focus));ORB.onPick=i=>{focus=i};
  const ms={x:0,y:0,tx:0,ty:0};
  if(fine)disc.addEventListener('mousemove',e=>{const r=disc.getBoundingClientRect();ms.tx=(e.clientX-r.left)/r.width-.5;ms.ty=(e.clientY-r.top)/r.height-.5},st.sig);
  const v=new THREE.Vector3(),look=new THREE.Vector3(),want=new THREE.Vector3();
  st.update=t=>{ms.x=lerp(ms.x,ms.tx,.06);ms.y=lerp(ms.y,ms.ty,.06);
    pivot.rotation.set(-.18+ms.y*.3,.12+ms.x*.4,0);w.tick(Date.now(),!reduce);
    // камера слегка подъезжает к выбранной детали
    const a=A[focus];if(a)want.set(a[0],a[1],a[2]);else{rotor.updateWorldMatrix(true,false);want.set(0,.6,0).applyMatrix4(rotor.matrixWorld);pivot.worldToLocal(want)}
    want.multiplyScalar(.28);look.lerp(want,.05);st.cam.position.set(look.x,look.y,lerp(st.cam.position.z,5.9,.05));st.cam.lookAt(look.x,look.y,0);
    const W=c.clientWidth,H=c.clientHeight;
    btn.forEach((b,i)=>{if(A[i])v.set(...A[i]);else{v.set(0,.62,.04);rotor.localToWorld(v);w.root.worldToLocal(v)}
      v.applyMatrix4(w.root.matrixWorld).project(st.cam);b.style.transform=`translate(${(v.x*.5+.5)*W}px,${(-v.y*.5+.5)*H}px)`})};
  return st}

/* ---------- 4. КОНФИГУРАТОР ---------- */
function configurator(){const box=$('.stage');if(!box)return;const c=document.createElement('canvas');c.className='w3d conf-c';box.appendChild(c);
  const st=stage(c,{fov:24,dist:small?10:9.6,fps:small?30:45});st.extra.push(c);
  const C=ORB.conf||{metal:'steel',dial:'obsidian',strap:'cognac',size:39,eng:''};
  const w=watch(C,st.an);if(C.eng)w.engrave(C.eng);w.cfg._eng=C.eng;
  const pivot=new THREE.Group(),yaw=new THREE.Group();yaw.add(w.root);pivot.add(yaw);st.scene.add(pivot);
  let spinV=0,drag=null,user=0,sc=C.size/39;
  addEventListener('orb:conf',e=>{const d=e.detail;const ch=d.metal!==w.cfg.metal||d.dial!==w.cfg.dial||d.strap!==w.cfg.strap||d.size!==w.cfg.size;
    w.apply(d);if(d.eng!==w.cfg._eng){w.cfg._eng=d.eng;clearTimeout(w._et);w._et=setTimeout(()=>w.engrave(d.eng),120)}
    if(ch&&!reduce)spinV=TAU;w.cfg.size=d.size},st.sig);
  const eg=$('#eg');let back=document.activeElement===eg;if(eg){eg.addEventListener('focus',()=>back=true,st.sig);eg.addEventListener('blur',()=>back=false,st.sig)}
  c.addEventListener('pointerdown',e=>{drag={x:e.clientX,u:user};c.setPointerCapture(e.pointerId)});
  c.addEventListener('pointermove',e=>{if(drag)user=drag.u+(e.clientX-drag.x)/c.clientWidth*4});
  c.addEventListener('pointerup',()=>drag=null);c.addEventListener('pointercancel',()=>drag=null);
  let ry=0;
  st.update=t=>{spinV=lerp(spinV,0,.06);sc=lerp(sc,(w.cfg.size||39)/39,.08);pivot.scale.setScalar(sc);
    if(!drag)user=lerp(user,0,.02);
    ry=lerp(ry,(back?Math.PI:0)+user,.07);
    yaw.rotation.y=ry+spinV*.15+(reduce?0:Math.sin(t*.5)*.06);pivot.rotation.set(-.22,.35,-.05);
    w.tick(Date.now(),!reduce)};
  return st}

/* ---------- запуск ---------- */
async function main(){
  if(!glOK())return;
  try{await Promise.all(['40px "Tenor Sans"','40px "IBM Plex Mono"','500 40px "IBM Plex Mono"','italic 40px "Cormorant Garamond"'].map(f=>document.fonts.load(f)))}catch(e){}
  const draco=new DRACOLoader().setDecoderPath('js/draco/');draco.setDecoderConfig({type:'wasm'});
  const [g,h]=await Promise.all([new GLTFLoader().setDRACOLoader(draco).loadAsync('model/meridian.glb?v=1'),new RGBELoader().loadAsync('hdr/studio_1k.hdr')]);
  GLTF=g;HDR=h;HDR.mapping=THREE.EquirectangularReflectionMapping;
  mount($('#hero'),hero);mount($('#xp'),explode);mount($('#mech'),calibre);mount($('#conf'),configurator);
  document.documentElement.classList.add('gl3d');ORB.ready=true;dispatchEvent(new Event('orb:ready'));
  requestAnimationFrame(loop)}
main().catch(e=>{console.warn('3D отключено:',e)});
