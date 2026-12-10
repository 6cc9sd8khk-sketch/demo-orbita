/* ORBITA — генератор часов в SVG. Каждый слой можно рисовать отдельно (для разборки) или вместе.
   Координаты: viewBox 0 0 400 400, центр 200/200. */
(function(){
let uid=0;
const P=(a,r,cx=200,cy=200)=>[cx+Math.sin(a*Math.PI/180)*r,cy-Math.cos(a*Math.PI/180)*r];
const f=n=>n.toFixed(2);

const METAL={
  steel:['#F4F6F8','#AEB4BB','#5F656C','#DDE1E5'],
  titan:['#D9DCDF','#868C93','#3F444A','#B5BABF'],
  bronze:['#F3D3A6','#B07A45','#5C3A1C','#D9A66E'],
  rose:['#FBE3D6','#D7A08A','#7E4E3E','#EDBDA8']
};
const DIAL={
  obsidian:{c:['#2A2E34','#0B0C0E'],ink:'#E9E5DC',acc:'#D9B37C'},
  adriatic:{c:['#2F6A8F','#0C2433'],ink:'#EEF3F6',acc:'#E7C48F'},
  olive:{c:['#5F7050','#1F2619'],ink:'#EFEBDD',acc:'#E2C48A'},
  opal:{c:['#FBF8F1','#D9D2C2'],ink:'#1C1B19',acc:'#9A6B3A'}
};

function grads(id,m){const [a,b,c,d]=METAL[m]||METAL.steel;
  return `<linearGradient id="mt${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".35" stop-color="${b}"/><stop offset=".55" stop-color="${d}"/><stop offset=".8" stop-color="${c}"/><stop offset="1" stop-color="${b}"/></linearGradient>
  <linearGradient id="mt2${id}" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${d}"/></linearGradient>`}

/* корпус: кольцо с дыркой, ушки, заводная головка */
function caseL(o){const id=o.id,r=o.r||150;
  const lug=(sx,sy)=>{const a1=30.5,a2=44,[ax,ay]=P(sx>0?(sy<0?a1:180-a1):(sy<0?-a1:180+a1),r*.97),[dx,dy]=P(sx>0?(sy<0?a2:180-a2):(sy<0?-a2:180+a2),r*.97);
    const bx=200+sx*r*.51,by=200+sy*r*1.2,cx=200+sx*r*.69,cy=200+sy*r*1.16,qx=200+sx*r*.6,qy=200+sy*r*1.25;
    return `<path d="M${f(ax)} ${f(ay)} L${f(bx)} ${f(by)} Q${f(qx)} ${f(qy)} ${f(cx)} ${f(cy)} L${f(dx)} ${f(dy)}Z" fill="url(#mt${id})"/><path d="M${f(bx)} ${f(by)} Q${f(qx)} ${f(qy)} ${f(cx)} ${f(cy)}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.2"/>`};
  return `<defs>${grads(id,o.metal)}</defs>
  ${lug(-1,-1)}${lug(1,-1)}${lug(-1,1)}${lug(1,1)}
  <rect x="${200+r-2}" y="186" width="26" height="28" rx="5" fill="url(#mt2${id})"/>
  ${Array.from({length:7},(_,i)=>`<line x1="${200+r+3+i*3.3}" y1="188" x2="${200+r+3+i*3.3}" y2="212" stroke="rgba(0,0,0,.25)" stroke-width="1"/>`).join('')}
  <path fill-rule="evenodd" fill="url(#mt${id})" d="M${200-r} 200a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z M${200-r*.9} 200a${r*.9} ${r*.9} 0 1 1 ${1.8*r} 0a${r*.9} ${r*.9} 0 1 1 ${-1.8*r} 0Z"/>
  <circle cx="200" cy="200" r="${r-1}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.2"/>
  <circle cx="200" cy="200" r="${r*.9+1}" fill="none" stroke="rgba(0,0,0,.45)" stroke-width="2"/>
  <circle cx="200" cy="200" r="${r*.95}" fill="none" stroke="url(#mt2${id})" stroke-width="${r*.06}" opacity=".7"/>`}

/* циферблат */
function dialL(o){const id=o.id,R=(o.r||150)*.9,D=DIAL[o.dial]||DIAL.obsidian;
  let s=`<defs><radialGradient id="dg${id}" cx=".42" cy=".36" r=".75"><stop offset="0" stop-color="${D.c[0]}"/><stop offset="1" stop-color="${D.c[1]}"/></radialGradient>
  <linearGradient id="ix${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="${D.acc}"/><stop offset="1" stop-color="${D.acc}"/></linearGradient></defs>
  <circle cx="200" cy="200" r="${R}" fill="url(#dg${id})"/>`;
  // солнечные лучи
  s+=`<g opacity="${o.dial==='opal'?.18:.13}" stroke="${o.dial==='opal'?'#8a7d66':'#fff'}" stroke-width=".6">`;
  for(let i=0;i<180;i++){const [x,y]=P(i*2,R-4);s+=`<line x1="200" y1="200" x2="${f(x)}" y2="${f(y)}"/>`}
  s+='</g>';
  // минутная дорожка
  for(let i=0;i<60;i++){if(i%5===0)continue;const [x1,y1]=P(i*6,R-6),[x2,y2]=P(i*6,R-12);s+=`<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${D.ink}" stroke-opacity=".55" stroke-width="1"/>`}
  // накладные индексы
  for(let i=0;i<12;i++){if(i===3)continue;const a=i*30,w=i===0?5:4.2,L=i===0?28:22;
    const off=i===0?[-5.5,5.5]:[0];
    off.forEach(dx=>{s+=`<rect x="${f(200-w/2+dx)}" y="${f(200-R+16)}" width="${w}" height="${L}" rx="1.2" fill="url(#ix${id})" transform="rotate(${a} 200 200)"/>`});}
  // окно даты
  const d=new Date().getDate();
  s+=`<rect x="${f(200+R*.58)}" y="191" width="26" height="18" rx="2" fill="${o.dial==='opal'?'#fff':'#F1EDE4'}" stroke="url(#ix${id})" stroke-width="1.5"/>
  <text x="${f(200+R*.58+13)}" y="204.5" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="11" fill="#1a1a1a">${d}</text>
  <text x="200" y="${f(200-R*.44)}" text-anchor="middle" fill="${D.ink}" font-family="Tenor Sans,serif" font-size="${f(R*.12)}" letter-spacing="5">ORBITA</text>
  <text x="200" y="${f(200-R*.44+13)}" text-anchor="middle" fill="${D.ink}" fill-opacity=".6" font-family="IBM Plex Mono,monospace" font-size="${f(R*.045)}" letter-spacing="2">BEOGRAD</text>
  <text x="200" y="${f(200+R*.46)}" text-anchor="middle" fill="${D.acc}" font-family="IBM Plex Mono,monospace" font-size="${f(R*.055)}" letter-spacing="3">MERIDIAN · AUTOMATIC</text>`;
  return s}

/* стрелки — классы hh/hm/hs вращаются из tick() */
function handsL(o){const R=(o.r||150)*.9,D=DIAL[o.dial]||DIAL.obsidian,lt=o.dial==='opal';
  const fillA=lt?'#2a2a2a':'#F2F0EA',fillB=lt?'#6b6b6b':'#A8ABB0';
  const dau=(len,w)=>`<path d="M200 ${200-len} L${200+w} 200 L200 ${200+14} Z" fill="${fillB}"/><path d="M200 ${200-len} L${200-w} 200 L200 ${200+14} Z" fill="${fillA}"/><path d="M200 ${200-len+10} L200 ${200-len*.35}" stroke="#E6F5D9" stroke-opacity=".75" stroke-width="2.4" stroke-linecap="round"/>`;
  const t=o.t||[10,9,30];
  return `<g class="hh" transform="rotate(${t[0]*30+t[1]*.5} 200 200)">${dau(R*.52,7)}</g>
  <g class="hm" transform="rotate(${t[1]*6} 200 200)">${dau(R*.8,5.5)}</g>
  <g class="hs" transform="rotate(${t[2]*6} 200 200)"><line x1="200" y1="${200+R*.22}" x2="200" y2="${200-R*.88}" stroke="${D.acc}" stroke-width="1.6"/><circle cx="200" cy="${200+R*.16}" r="4.5" fill="${D.acc}"/></g>
  <circle cx="200" cy="200" r="6.5" fill="${D.acc}"/><circle cx="200" cy="200" r="2.2" fill="#111"/>`}

/* сапфир */
function glassL(o){const id=o.id,R=(o.r||150)*.92;
  return `<defs><radialGradient id="gl${id}" cx=".3" cy=".22" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset=".35" stop-color="#cfe6ff" stop-opacity=".06"/><stop offset="1" stop-color="#fff" stop-opacity=".02"/></radialGradient></defs>
  <circle cx="200" cy="200" r="${R}" fill="url(#gl${id})" stroke="rgba(255,255,255,.35)" stroke-width="1"/>
  <path d="M${f(200-R*.78)} ${f(200-R*.3)} A${R*.86} ${R*.86} 0 0 1 ${f(200+R*.25)} ${f(200-R*.8)}" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="3" stroke-linecap="round"/>
  <path d="M${f(200+R*.6)} ${f(200+R*.55)} A${R*.84} ${R*.84} 0 0 1 ${f(200+R*.2)} ${f(200+R*.8)}" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="2" stroke-linecap="round"/>`}

/* механизм */
function gear(cx,cy,r,n,col,spin){let d='';for(let i=0;i<n;i++){const a=i/n*Math.PI*2,b=(i+.5)/n*Math.PI*2;
  d+=`${i?'L':'M'}${f(cx+Math.cos(a)*r)} ${f(cy+Math.sin(a)*r)} L${f(cx+Math.cos(a+.08)*(r+5))} ${f(cy+Math.sin(a+.08)*(r+5))} L${f(cx+Math.cos(b-.08)*(r+5))} ${f(cy+Math.sin(b-.08)*(r+5))} L${f(cx+Math.cos(b)*r)} ${f(cy+Math.sin(b)*r)} `}
  return `<g class="${spin||''}" style="transform-origin:${cx}px ${cy}px"><path d="${d}Z" fill="${col}"/><circle cx="${cx}" cy="${cy}" r="${r*.62}" fill="#16181b"/>${[0,1,2,3].map(k=>`<line x1="${cx}" y1="${cy}" x2="${f(cx+Math.cos(k*Math.PI/2)*r*.62)}" y2="${f(cy+Math.sin(k*Math.PI/2)*r*.62)}" stroke="${col}" stroke-width="3"/>`).join('')}<circle cx="${cx}" cy="${cy}" r="4" fill="#9E2A3A"/></g>`}
function moveL(o){const id=o.id,R=(o.r||150)*.88;
  let s=`<defs><pattern id="pr${id}" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="6" fill="none" stroke="rgba(255,255,255,.07)"/></pattern>
  <linearGradient id="br${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4b4f55"/><stop offset=".5" stop-color="#2c2f34"/><stop offset="1" stop-color="#43474d"/></linearGradient></defs>
  <circle cx="200" cy="200" r="${R}" fill="#1c1e21"/><circle cx="200" cy="200" r="${R}" fill="url(#pr${id})"/>`;
  s+=gear(150,160,34,30,'#C9A46A','sp-a')+gear(245,250,26,24,'#C9A46A','sp-b')+gear(205,205,16,16,'#B28F58','sp-c');
  // мост
  s+=`<path d="M${200-R*.8} ${200+R*.35} Q200 ${200+R*.05} ${200+R*.8} ${200+R*.35} L${200+R*.7} ${200+R*.62} Q200 ${200+R*.4} ${200-R*.7} ${200+R*.62}Z" fill="url(#br${id})" stroke="#5a5f66"/>
  <g stroke="rgba(255,255,255,.08)">${Array.from({length:9},(_,i)=>`<line x1="${200-R*.75+i*R*.19}" y1="${200+R*.3}" x2="${200-R*.75+i*R*.19+18}" y2="${200+R*.6}"/>`).join('')}</g>
  <text x="200" y="${200+R*.5}" text-anchor="middle" fill="#D9B37C" font-family="Tenor Sans,serif" font-size="10" letter-spacing="3">OR-01 · M.P.</text>`;
  // баланс
  s+=`<g class="bal" style="transform-origin:${200+R*.45}px ${200-R*.35}px"><circle cx="${200+R*.45}" cy="${200-R*.35}" r="30" fill="none" stroke="#D9B37C" stroke-width="3"/><line x1="${200+R*.45-30}" y1="${200-R*.35}" x2="${200+R*.45+30}" y2="${200-R*.35}" stroke="#D9B37C" stroke-width="2"/><circle cx="${200+R*.45}" cy="${200-R*.35}" r="4" fill="#9E2A3A"/></g>`;
  [[120,250],[290,170],[200,120],[160,310],[260,320]].forEach(([x,y])=>s+=`<circle cx="${x}" cy="${y}" r="4.5" fill="#9E2A3A" stroke="#d8d8d8" stroke-width="1"/>`);
  return s}

/* задняя крышка */
function backL(o){const id=o.id,r=o.r||150;
  return `<defs>${grads(id,o.metal)}<path id="tp${id}" d="M200 ${200-r*.8} a${r*.8} ${r*.8} 0 1 1 -0.01 0"/></defs>
  <circle cx="200" cy="200" r="${r}" fill="url(#mt${id})"/>
  <circle cx="200" cy="200" r="${r*.62}" fill="#0f1114" stroke="rgba(255,255,255,.3)"/>
  <text font-family="IBM Plex Mono,monospace" font-size="11" letter-spacing="4" fill="rgba(0,0,0,.55)"><textPath href="#tp${id}">ORBITA · MERIDIAN · Nº 118 / 300 · BEOGRAD · SAPPHIRE · 100 M ·</textPath></text>`}

function svgWrap(inner){return inner}
window.Watch={
  layers(o){const id=o.id||('w'+(++uid));const p={...o,id};return {
    back:backL(p),move:moveL(p),dial:dialL(p),hands:handsL(p),case:caseL(p),glass:glassL(p)}},
  full(o){const id=o.id||('w'+(++uid));const p={...o,id};return caseL(p)+dialL(p)+handsL(p)+glassL(p)},
  strapped(o){const id=o.id||('w'+(++uid));const p={...o,id};const r=(p.r||150);const s=p.strap||'#6B3F22',br=p.strapMetal;
    const w=r*1.02,x=200-w/2;
    const band=(y,h,top)=>br
      ? `<g>${Array.from({length:Math.ceil(h/26)},(_,i)=>`<rect x="${x}" y="${top?y+h-(i+1)*26:y+i*26}" width="${w}" height="24" rx="4" fill="url(#mt${id})"/><rect x="${x+w*.3}" y="${top?y+h-(i+1)*26:y+i*26}" width="${w*.4}" height="24" fill="rgba(255,255,255,.18)"/>`).join('')}</g>`
      : `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${s}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="url(#sh${id})"/><g stroke="rgba(255,255,255,.22)" stroke-dasharray="5 5"><line x1="${x+10}" y1="${y+6}" x2="${x+10}" y2="${y+h-6}"/><line x1="${x+w-10}" y1="${y+6}" x2="${x+w-10}" y2="${y+h-6}"/></g>`;
    return `<defs><linearGradient id="sh${id}" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>${grads(id,p.metal)}</defs>
      ${band(-120,200,true)}${band(320,260,false)}${caseL(p)}${dialL(p)}${handsL(p)}${glassL(p)}`},
  DIAL,METAL
};
})();
