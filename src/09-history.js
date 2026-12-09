// ---------- Historie ----------
function H(){if(!S.hist)S.hist={all:{},titles:{},career:{},names:[],v:2};const h=S.hist;if(h.v!==2)compactHist(h);return h}
// Kompakte Vereinshistorie: [Saison, Liga#, Stufe, Platz, Teams, Punkte, Bewegung(0/1 auf/2 ab/3 raus), [[Pokal#,Runde#],…]]
function hn(str){const h=S.hist;if(!h.nIdx){h.nIdx=new Map(h.names.map((x,i)=>[x,i]));Object.defineProperty(h,'nIdx',{enumerable:false,writable:true,value:h.nIdx})}
  let i=h.nIdx.get(str);if(i==null){i=h.names.length;h.names.push(str);h.nIdx.set(str,i)}return i}
const MV=['','up','down','out'];
function encCar(e){return [e.s,hn(e.lg),e.lv,e.intl?0:e.pos,e.n,e.intl?0:e.p,Math.max(0,MV.indexOf(e.mv||'')),(e.cups||[]).map(c=>[hn(c.c),hn(c.r)])]}
function decCar(a){const nm=S.hist.names,intl=a[2]===0;return {s:a[0],lg:nm[a[1]],lv:a[2],pos:intl?'–':a[3],n:a[4],p:intl?'–':a[5],mv:MV[a[6]]||'',cups:(a[7]||[]).map(([c,r])=>({c:nm[c],r:nm[r]})),intl}}
function compactHist(h){h.names=h.names||[];h.v=2;Object.defineProperty(h,'nIdx',{enumerable:false,writable:true,value:null});
  for(const id in h.career){h.career[id]=h.career[id].map(e=>Array.isArray(e)?e:encCar(e))}S.histV=(S.histV||0)+1}
function careerOf(id){H();return (S.hist.career[id]||[]).map(decCar)}
const LIGA_TITEL={1:'Deutscher Meister',2:'Meister 2. Bundesliga',3:'Meister 3. Liga'};
// Trophäenbilder für den Trophäenschrank (Meisterschale vom Nutzer geliefert)
const TROPHY_IMG={'Deutscher Meister':'data:image/webp;base64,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'};
function titleName(lg){return lg.title||LIGA_TITEL[lg.level]||'Meister '+lg.name}
function cupReach(c,id){
  if(c.winner===id) return 'Sieger';
  let last=-1;c.rounds.forEach((rd,k)=>{if(rd.some(m=>m.h===id||m.a===id))last=k});
  if(last<0) return null;
  return ROUNDN(c.R,last);
}
function addAll(store,lgName,rows){
  const a=store[lgName]||(store[lgName]={});
  rows.forEach(r=>{const e=a[r.id]||(a[r.id]={sp:0,s:0,u:0,n:0,tf:0,tg:0,p:0,z:0,t:0});
    e.sp+=r.sp;e.s+=r.s;e.u+=r.u;e.n+=r.n;e.tf+=r.tf;e.tg+=r.tg;e.p+=r.p;e.z++;if(r.pos===1)e.t++});
}
function recordSeason(){
  const h=H(),season=S.season;S._snap={};
  for(const lg of S.leagues)if(lg.played>0)S._snap[lg.id]=table(lg).map(r=>[r.id,r.sp,r.s,r.u,r.n,r.tf,r.tg,r.p]);
  for(const lg of S.leagues){
    const t=table(lg).map((r,i)=>({...r,pos:i+1}));
    addAll(h.all,lg.name,t);
    const li=hn(lg.name);t.forEach(r=>{(h.career[r.id]||(h.career[r.id]=[])).push([season,li,lg.level,r.pos,t.length,r.p,0,[]])});
    if(t[0]&&t[0].sp>0)(h.titles[t[0].id]||(h.titles[t[0].id]=[])).push({s:season,c:titleName(lg),k:'liga',lv:lg.level});
  }
  for(const c of S.cups){
    const ci=hn(c.name);c.teams.forEach(id=>{const r=cupReach(c,id);const car=h.career[id];if(r&&car&&car.length&&car[car.length-1][0]===season)car[car.length-1][7].push([ci,hn(r)])});
    if(c.winner)(h.titles[c.winner]||(h.titles[c.winner]=[])).push({s:season,c:c.name,k:'pokal',t:c.type});
  }
  for(const e of S.euro||[]){
    const ei=hn(e.name);e.teams.forEach(id=>{const r=euroReach(e,id);let car=h.career[id];
      if(!car||!car.length||car[car.length-1][0]!==season){car=h.career[id]=car||[];car.push([season,hn('International ('+(T(id).cc||'')+')'),0,0,0,0,0,[]])}
      car[car.length-1][7].push([ei,hn(r)])});
    if(e.winner)(h.titles[e.winner]||(h.titles[e.winner]=[])).push({s:season,c:e.name,k:'pokal',t:e.id});
  }
}
function markMoves(season){
  const h=H();
  const lvNow={};S.leagues.forEach(l=>l.teams.forEach(id=>lvNow[id]=l.level));
  for(const [id,car] of Object.entries(h.career)){
    const e=car[car.length-1]; if(!e||e[0]!==season||e[2]===0) continue;
    const nl=lvNow[id]; e[6]=nl==null?3:nl<e[2]?1:nl>e[2]?2:0;
  }
  S.histV=(S.histV||0)+1;
}
function liveAll(lgName){ // ewige Tabelle inkl. laufender Saison
  const base=JSON.parse(JSON.stringify(H().all[lgName]||{}));
  const lg=S.leagues.find(l=>l.name===lgName);
  if(lg&&lg.played>0) addAll({[lgName]:base},lgName,table(lg).map((r,i)=>({...r,pos:0}))); // laufende Saison live dazu
  return Object.entries(base).map(([id,e])=>({id,...e})).filter(e=>T(e.id)).sort((a,b)=>b.p-a.p||((b.d||0)+b.tf-b.tg)-((a.d||0)+a.tf-a.tg)||b.tf-a.tf);
}
const tl=id=>`<button class="tlink" data-act="club:${id}">${hasCrest(id)?crestMini(id):''}${esc(T(id).name)}</button>`;

// Archiv der Abschlusstabellen (letzte 3 Saisons) mit Auf-/Abstieg und Begründung
function archiveSeason(season,log){const snap=S._snap||{};delete S._snap;S.arch=S.arch||{};
  const near=new Set();try{const fl=S.fav&&lgOf(S.fav);if(fl)S.leagues.forEach(l=>{if(l===fl||(fl.kreis&&l.kreis===fl.kreis&&l.vb===fl.vb)||l.name===fl.up||l.up===fl.name)near.add(l.id)})}catch(e){}
  const where={};S.leagues.forEach(l=>l.teams.forEach(id=>where[id]=l));
  const K=log.filter(l=>/Relegation|Zweitvertretung|rückt|Zwangsabstieg|Insolvenz|Umgruppierung|zusätzlich|steigt|Lizenz|Strafe/.test(l));
  for(const [lid,rows] of Object.entries(snap)){const lg=L(lid);if(!lg)continue;
    const out=rows.map(r=>{const w=where[r[0]];const mv=!w?'out':w.id===lid?'':w.level<lg.level?'up':w.level>lg.level?'down':'side';return mv?[...r,mv,w?w.id:0]:r});
    const nm=lg.name,notes=K.filter(l=>l.includes(nm)).slice(0,15);
    const a=S.arch[lid]=(S.arch[lid]||[]).filter(x=>x.s!==season);a.unshift({s:season,n:nm,lv:lg.level,rows:out,notes});const keep=3;if(a.length>keep)a.length=keep}}
function archHTML(lg){const a=(S.arch&&S.arch[lg.id])||[];if(!a.length)return '<div class="empty">Noch keine abgeschlossene Saison – nach dem ersten Saisonwechsel stehen hier die Abschlusstabellen der letzten drei Jahre.</div>';
  const i=Math.min(view.arch||0,a.length-1),e=a[i];
  const seg=`<div class="seg">${a.map((x,k)=>`<button class="${k===i?'on':''}" data-act="arch:${k}">${sl2(x.s)}</button>`).join('')}</div>`;
  const mv=(m,to)=>m==='up'?`<span class="mv up" title="${esc(to)}">▲ ${esc(to)}</span>`:m==='down'?`<span class="mv down" title="${esc(to)}">▼ ${esc(to)}</span>`:m==='side'?`<span class="mv">→ ${esc(to)}</span>`:m==='out'?'<span class="mv">aufgelöst</span>':'';
  const tb=`<div class="scroll"><table class="at"><thead><tr><th class="l">Pl.</th><th class="l">Verein</th><th>Sp</th><th>Tore</th><th>Pkt</th></tr></thead><tbody>${e.rows.map((r,k)=>`<tr class="${r[8]==='up'?'z-up':r[8]==='down'?'z-down':''}${r[0]===S.fav?' hl':''}"><td class="pos l">${k+1}</td><td class="l" style="white-space:normal;width:100%">${T(r[0])?tl(r[0]):'?'}${isRes((T(r[0])||{}).name||'')?' <span class="meta">(Reserve)</span>':''}<br>${mv(r[8],r[9]&&L(r[9])?L(r[9]).name:(r[9]||''))}</td><td>${r[1]}</td><td>${r[5]}:${r[6]}</td><td><b>${r[7]}</b></td></tr>`).join('')}</tbody></table></div>`;
  const why=e.notes.length?`<h3 class="ct" style="margin-top:14px">Warum? – Entscheidungen am Saisonende</h3><div class="notes">${e.notes.map(l=>`<div class="meta" style="padding:3px 0;border-bottom:1px solid var(--line)">${esc(l)}</div>`).join('')}</div>`:'';
  return seg+(e.n!==lg.name?`<p class="meta">Damals: ${esc(e.n)}</p>`:'')+tb+why}
