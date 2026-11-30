// ---------- Franz-Beckenbauer-Supercup: Meister gegen Pokalsieger, eine Woche vor dem 1. Bundesliga-Spieltag ----------
// Echte Ergebnisse (Live-Stand); greift nur im Startmodus „Aktueller Stand“
const SC_REAL={2026:{h:'Borussia Dortmund',a:'FC Bayern München',hg:1,ag:2,m:8,d:22}};
const SC_NAME='Franz-Beckenbauer-Supercup';
function buildSupercup(){const bl=L('bl');S.sc=null;if(!bl||!bl.dates)return;
  const real=SC_REAL[S.season],byName=n=>{const t=Object.values(S.teams).find(x=>x.name===n&&lgOf(x.id));return t&&t.id};
  let h,a,day;
  if(real&&byName(real.h)&&byName(real.a)){h=byName(real.h);a=byName(real.a);day=dayOf(real.m,real.d)}
  else{const n=S.scNext;if(!n||!T(n.m))return;h=n.m;a=n.p&&T(n.p)&&n.p!==n.m?n.p:n.v;if(!a||!T(a)||a===h)return;day=bl.dates[0]-7}
  S.sc={season:S.season,day,m:{h,a}};
  if(real&&S.liveMode==='now'&&h===byName(real.h)){S.sc.m.hg=real.hg;S.sc.m.ag=real.ag;S.sc.m.live=1}
}
function scPen(){let a=0,b=0;for(let i=0;i<5;i++){if(Math.random()<.76)a++;if(Math.random()<.76)b++}while(a===b){if(Math.random()<.76)a++;if(Math.random()<.76)b++}return [a,b]}
function scDay(d){const sc=S.sc;if(!sc||sc.w||d<sc.day)return false;const m=sc.m;
  if(m.hg==null){const [x,y]=play(m.h,m.a,false);m.hg=x;m.ag=y}
  if(m.hg===m.ag&&!m.pen)m.pen=scPen(); // im Supercup gibt es keine Verlängerung
  m.w=m.pen?(m.pen[0]>m.pen[1]?m.h:m.a):(m.hg>m.ag?m.h:m.a);sc.w=m.w;
  const h=H();(h.titles[sc.w]||(h.titles[sc.w]=[])).push({s:S.season,c:'Supercup',k:'pokal',t:'sc'});
  const res=`${T(m.h).name} – ${T(m.a).name} ${m.hg}:${m.ag}${m.pen?` (${m.pen[0]}:${m.pen[1]} i.E.)`:''}`;
  try{addNews({cat:'cup',clubs:[m.h,m.a],h:`${T(sc.w).name} gewinnt den ${SC_NAME}`,b:res,imp:2})}catch(e){}
  if(S.fav&&(m.h===S.fav||m.a===S.fav))try{addNews({cat:'fav',clubs:[S.fav],h:sc.w===S.fav?`Supercup-Sieg für ${T(S.fav).name}!`:`${T(S.fav).name} verliert den Supercup`,b:res})}catch(e){}
  return true}
function supercupCard(){const sc=S.sc;if(!sc||!T(sc.m.h)||!T(sc.m.a))return '';
  return `<div class="card"><div class="hd"><div><div class="meta">Meister gegen Pokalsieger · ${fmtDay(sc.day,{y:1})}${sc.m.live?' · echtes Ergebnis':''}</div><h2>${SC_NAME} ${sc.season}</h2></div></div>
  ${sc.w?`<div class="champ"><span class="meta">Supercup-Sieger</span><b>${esc(T(sc.w).name)}</b></div>`:''}
  <div class="ms">${matchRow(sc.m,true)}</div></div>`}
