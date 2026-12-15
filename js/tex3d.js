/* ORBITA — текстуры часов, рисуются на canvas (циферблаты, côtes de Genève, перлаж, кожа, гравировка). */
import * as THREE from './three.module.min.js';

const TAU=Math.PI*2;
export const METALS={
  steel:{c:0xdfe2e5,r:.13,brush:.32},
  titan:{c:0xa9adb1,r:.26,brush:.42},
  bronze:{c:0xc98f5b,r:.2,brush:.38},
  rose:{c:0xf0b9a0,r:.12,brush:.3}
};
export const DIALS={
  obsidian:{a:'#2a2e35',b:'#0a0b0d',ink:'#EDE8DE',acc:'#DDB878',idx:'gold'},
  adriatic:{a:'#3a7fae',b:'#0b263a',ink:'#F2F5F7',acc:'#E9C890',idx:'steel'},
  olive:{a:'#6c7d58',b:'#1d2417',ink:'#F1EDDF',acc:'#E3C68C',idx:'gold'},
  opal:{a:'#fffdf8',b:'#d8cfbe',ink:'#1d1c1a',acc:'#9a6b3a',idx:'rose'}
};
export const IDXMET={gold:0xe6c58a,steel:0xe8eaec,rose:0xf0b9a0};
export const STRAPS={cognac:'#7a4524',black:'#1d1c1c',bracelet:null,rubber:'#26313a'};

/* ---------- текстуры ---------- */
const cv=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')]};
function tex(c,{srgb=true,rep=null,aniso=8}={}){const t=new THREE.CanvasTexture(c);t.flipY=false;if(srgb)t.colorSpace=THREE.SRGBColorSpace;
  if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep)}t.anisotropy=aniso;return t}
function spaced(g,txt,x,y,sp){const w=[...txt].reduce((s,ch)=>s+g.measureText(ch).width,0)+sp*(txt.length-1);let cx=x-w/2;
  g.textAlign='left';for(const ch of txt){g.fillText(ch,cx,y);cx+=g.measureText(ch).width+sp}}
function arcText(g,txt,cx,cy,r,start,sp,inward=false){g.save();g.textAlign='center';let a=start;
  for(const ch of txt){const w=g.measureText(ch).width,da=(w+sp)/r;g.save();g.translate(cx,cy);g.rotate(a+da/2);
    g.translate(0,-r);if(inward)g.rotate(Math.PI);g.fillText(ch,0,0);g.restore();a+=da}g.restore()}

const cache={};
function mskDate(){return +new Date().toLocaleString('en-US',{timeZone:'Europe/Moscow',day:'numeric'})}

function dialTex(key,an){const D=DIALS[key],S=2048,C=S/2,R=C*.995;const [c,g]=cv(S);
  const gr=g.createRadialGradient(C*.86,C*.8,0,C,C,R);gr.addColorStop(0,D.a);gr.addColorStop(1,D.b);
  g.fillStyle=gr;g.beginPath();g.arc(C,C,R,0,TAU);g.fill();
  // солнечные лучи
  const lt=key==='opal';
  for(let i=0;i<1440;i++){const a=i/1440*TAU,v=Math.random();g.fillStyle=v>.5?`rgba(255,255,255,${(v-.5)*(lt?.12:.09)})`:`rgba(0,0,0,${(.5-v)*(lt?.08:.22)})`;
    g.beginPath();g.moveTo(C,C);g.arc(C,C,R,a,a+TAU/1440*1.3);g.fill()}
  // минутная дорожка
  g.strokeStyle=D.ink;g.globalAlpha=.75;
  for(let i=0;i<60;i++){const a=i/60*TAU,r1=R*.955,r2=i%5?R*.915:R*.885;g.lineWidth=i%5?3:6;
    g.beginPath();g.moveTo(C+Math.sin(a)*r1,C-Math.cos(a)*r1);g.lineTo(C+Math.sin(a)*r2,C-Math.cos(a)*r2);g.stroke()}
  g.lineWidth=2;g.beginPath();g.arc(C,C,R*.957,0,TAU);g.stroke();g.globalAlpha=1;
  // тексты
  g.fillStyle=D.ink;g.textBaseline='alphabetic';
  g.font=`${R*.115}px "Tenor Sans",serif`;spaced(g,'ORBITA',C,C-R*.38,R*.035);
  g.globalAlpha=.65;g.font=`${R*.042}px "IBM Plex Mono",monospace`;spaced(g,'MOSCOW',C,C-R*.3,R*.03);g.globalAlpha=1;
  g.fillStyle=D.acc;g.font=`${R*.048}px "IBM Plex Mono",monospace`;spaced(g,'MERIDIAN · AUTOMATIC',C,C+R*.42,R*.022);
  g.fillStyle=D.ink;g.globalAlpha=.55;g.font=`${R*.034}px "IBM Plex Mono",monospace`;spaced(g,'72 H · OR-01',C,C+R*.5,R*.02);g.globalAlpha=1;
  // окно даты
  const dx=C+R*.66,dw=R*.15,dh=R*.11;g.fillStyle='rgba(0,0,0,.55)';g.fillRect(dx-dw/2-4,C-dh/2-4,dw+8,dh+8);
  g.fillStyle=lt?'#ffffff':'#f3efe6';g.fillRect(dx-dw/2,C-dh/2,dw,dh);
  g.fillStyle='#161616';g.font=`500 ${R*.08}px "IBM Plex Mono",monospace`;g.textAlign='center';g.fillText(mskDate(),dx,C+R*.03);
  return tex(c,{aniso:an})}

function radialDir(an){if(cache.rd)return cache.rd;const S=256,[c,g]=cv(S),im=g.createImageData(S,S);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){let dx=x-S/2+.5,dy=y-S/2+.5;const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;
    const i=(y*S+x)*4;im.data[i]=(-dy*.5+.5)*255;im.data[i+1]=(dx*.5+.5)*255;im.data[i+2]=255;im.data[i+3]=255}
  g.putImageData(im,0,0);return cache.rd=tex(c,{srgb:false,aniso:an})}

function cotes(an){if(cache.co)return cache.co;const [c,g]=cv(64,8);const gr=g.createLinearGradient(0,0,64,0);
  gr.addColorStop(0,'#7d8186');gr.addColorStop(.42,'#f2f3f4');gr.addColorStop(.55,'#d5d8db');gr.addColorStop(1,'#7d8186');g.fillStyle=gr;g.fillRect(0,0,64,8);
  const t=tex(c,{aniso:an});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(10,10);t.rotation=.6;return cache.co=t}

function perlage(an){if(cache.pe)return cache.pe;const S=256,[c,g]=cv(S);g.fillStyle='#a9adb2';g.fillRect(0,0,S,S);
  const n=7,st=S/n;for(let j=-1;j<=n;j++)for(let i=-1;i<=n;i++){const x=i*st+(j%2?st/2:0),y=j*st*.86;
    const gr=g.createConicGradient(Math.random()*TAU,x,y);for(let k=0;k<=8;k++)gr.addColorStop(k/8,k%2?'#e9ebed':'#8e9297');
    g.fillStyle=gr;g.beginPath();g.arc(x,y,st*.62,0,TAU);g.fill();g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=1.5;g.stroke()}
  return cache.pe=tex(c,{rep:9,aniso:an})}

function leather(col,stitch,an){const [c,g]=cv(256,2048);g.fillStyle=col;g.fillRect(0,0,256,2048);
  for(let i=0;i<9000;i++){g.fillStyle=Math.random()>.5?'rgba(255,255,255,.035)':'rgba(0,0,0,.08)';g.fillRect(Math.random()*256,Math.random()*2048,2+Math.random()*3,1+Math.random()*2)}
  if(stitch){g.strokeStyle='rgba(236,224,200,.75)';g.lineWidth=5;g.setLineDash([22,14]);
    [26,230].forEach(x=>{g.beginPath();g.moveTo(x,20);g.lineTo(x,2028);g.stroke()})}
  return tex(c,{aniso:an})}

function backTex(eng,an){const S=1024,C=S/2;const [c,g]=cv(S);
  g.fillStyle='#8d9196';g.fillRect(0,0,S,S);
  for(let r=C;r>0;r-=1.2){g.strokeStyle=`rgba(${Math.random()>.5?'255,255,255':'0,0,0'},${Math.random()*.12})`;g.beginPath();g.arc(C,C,r,0,TAU);g.stroke()}
  g.fillStyle='rgba(20,22,26,.78)';g.font='34px "IBM Plex Mono",monospace';
  g.font='38px "IBM Plex Mono",monospace';arcText(g,'ORBITA · MERIDIAN · Nº 118 / 300 · MOSCOW · SAPPHIRE · 100 M · AUTOMATIC · 72 H · ',C,C,C*.78,0,8.6);
  g.strokeStyle='rgba(20,22,26,.5)';g.lineWidth=2;[.9,.7].forEach(k=>{g.beginPath();g.arc(C,C,C*k,0,TAU);g.stroke()});
  g.textAlign='center';
  if(eng){g.font=`italic ${eng.length>12?58:72}px "Cormorant Garamond",serif`;g.fillStyle='rgba(18,20,24,.85)';g.fillText(eng,C,C+20)}
  else{g.font='88px "Tenor Sans",serif';spaced(g,'O',C,C+30,0)}
  g.font='26px "IBM Plex Mono",monospace';g.fillStyle='rgba(18,20,24,.6)';spaced(g,'STAINLESS 316L',C,C+C*.5,6);
  return tex(c,{aniso:an})}

function textPlate(txt,col,font,w=512,h=96){const [c,g]=cv(w,h);g.fillStyle=col;g.font=font;g.textBaseline='middle';spaced(g,txt,w/2,h/2,6);return tex(c)}

export {dialTex,cotes,perlage,leather,backTex,radialDir,textPlate,mskDate};
