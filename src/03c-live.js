// ---------- Echter Saisonstand (Live-Stand aus deiner Excel-Tabelle) ----------
// Ligen, die in neuen Spielen vorkommen (IDs der Profiligen bzw. Namen der Amateurligen) – alles andere ist gelöscht
const ONLY_LEAGUES=['bl','bl2','l3','rln','rlno','rlw','rlsw','rlby','Bayernliga Nord','Bayernliga Süd','Bremen-Liga','Hessenliga','Mittelrheinliga','Oberliga Baden-Württemberg','Oberliga Hamburg'];
// Format: Spieltag|TT.MM|Heim|Gast|ToreHeim|ToreGast – greift bei jeder neuen Saison mit passendem Jahr
const LIVESTAND=[];
// Restliche Hinrunden-Spieltage aus den noch fehlenden Paarungen bilden (jedes Team genau einmal pro Spieltag)
function liveFill(ids,played,nRounds,pool){
  const left=new Set(pool||[]);if(!pool)for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const k=ids[i]+'|'+ids[j];if(!played.has(k)&&!played.has(ids[j]+'|'+ids[i]))left.add(k)}
  const out=[];
  function matching(pool){const deg={};ids.forEach(t=>deg[t]=0);pool.forEach(k=>{const [a,b]=k.split('|');deg[a]++;deg[b]++});
    const used=new Set(),m=[];const order=ids.slice().sort((a,b)=>deg[a]-deg[b]);
    function rec(){const t=order.find(x=>!used.has(x));if(t==null)return true;
      const opts=[...pool].filter(k=>{const [a,b]=k.split('|');return (a==t&&!used.has(b))||(b==t&&!used.has(a))}).sort(()=>Math.random()-.5);
      for(const k of opts){const [a,b]=k.split('|');used.add(a);used.add(b);m.push(k);if(rec())return true;m.pop();used.delete(a);used.delete(b)}return false}
    return rec()?m:null}
  function go(pool,r){if(r===nRounds)return true;for(let tries=0;tries<30;tries++){const m=matching(pool);if(!m)return false;const rest=new Set([...pool].filter(k=>!m.includes(k)));out.push(m);if(go(rest,r+1))return true;out.pop()}return false}
  return go(left,0)?out:null}
// Startmodus: true = genau am echten Stand einsteigen (wird nur beim Erstellen eines Spiels gesetzt)
let FRESH_LIVE=false;
function liveInfo(){const ls=LIVESTAND.filter(x=>x.season===2026);if(!ls.length)return null;return ls.map(L_=>`${(PRO.find(p=>p.id===L_.lg)||{}).name||L_.lg} nach dem ${L_.stand}`).concat(LIVEPOKAL.season===2026?[`DFB-Pokal bis zum ${LIVEPOKAL.stand}`]:[]).join(', ')}
// Neues Spiel bis zum Stichtag vorspulen
// Saisonform: wie viel besser/schlechter ein Verein real spielt, als sein Kader erwarten lässt – ein Teil davon zählt bis Saisonende
function liveForm(){S.leagues.filter(l=>l.live).forEach(lg=>{const L_=LIVESTAND.find(x=>x.lg===lg.id||x.lg===lg.name);if(!L_)return;const by={};lg.teams.forEach(id=>by[T(id).name]=id);
  const st={};lg.teams.forEach(id=>st[id]={sp:0,p:0});L_.res.split(';').forEach(x=>{const [md,dt,h,a,x1,y1]=x.split('|');const H=by[h],A=by[a];if(!H||!A)return;const g=+x1,k=+y1;st[H].sp++;st[A].sp++;if(g>k)st[H].p+=3;else if(g<k)st[A].p+=3;else{st[H].p++;st[A].p++}});
  const ids=lg.teams.filter(id=>st[id].sp>0);if(ids.length<4)return;const ppg=ids.map(id=>st[id].p/st[id].sp),r=ids.map(id=>T(id).r);
  const mean=a=>a.reduce((x,y)=>x+y,0)/a.length,sd=a=>{const m=mean(a);return Math.sqrt(mean(a.map(x=>(x-m)**2)))||1};const mp=mean(ppg),sp=sd(ppg),mr=mean(r),sr=sd(r);
  ids.forEach((id,i)=>{const n=st[id].sp,w=n/(n+LIVEFORM_K),target=mr+(ppg[i]-mp)/sp*sr;T(id).lr=+(w*(target-r[i])).toFixed(2);T(id).lrS=S.season})})}
const LIVEFORM_K=12;
function liveJump(){const ls=S.leagues.filter(l=>l.live);if(!ls.length)return;try{liveForm()}catch(e){console.warn('Saisonform',e)}let g=0;
  const lc=S.cups.filter(c=>c.live);while(!S.done&&g++<400&&(ls.some(l=>l.played<l.live.md)||lc.some(c=>c.pre&&Object.keys(c.pre).length)))simDay();
  // bis zum Tag vor dem nächsten Spieltag weiter, damit der Kalender auf „heute“ steht
  const nx=Math.min(...ls.map(l=>l.dates[l.played]??Infinity));g=0;while(!S.done&&g++<14&&S.day<nx-2)simDay()}
// Echter DFB-Pokal (Runde|TT.MM|Heim|Gast|Tore|Tore|e=n.V., p=n.E. – Ergebnis wie in der App, also inkl. Elfmeterschießen)
const LIVEPOKAL={season:0,stand:'',res:''};
function applyLivePokal(){
  const P=LIVEPOKAL;if(S.season!==P.season)return;const c=S.cups.find(x=>x.type==='dfb');if(!c)return;
  const byName={};Object.values(S.teams).forEach(t=>{if(!byName[t.name]||lgOf(t.id))byName[t.name]=t.id});
  const id=n=>{if(!byName[n]){const t=addTeam(n,'',45);S.teams[t].cupOnly=1;byName[n]=t}return byName[n]};
  const R={};P.res.split(';').forEach(x=>{const [rd,dt,h,a,x1,y1,fl]=x.split('|');const m={h:id(h),a:id(a),hg:+x1,ag:+y1,live:1,dt};
    if(fl==='e')m.et=true;if(fl==='p'){m.et=true;m.ne=true}m.w=m.hg>m.ag?m.h:m.a;(R[rd]||(R[rd]=[])).push(m)});
  const rds=Object.keys(R).map(Number).sort((a,b)=>a-b);if(!rds.length)return;
  const all=[...new Set(R[rds[0]].flatMap(m=>[m.h,m.a]))];
  c.teams=all;c.R=Math.log2(pow2(all.length));c.played=0;c.winner=null;c.rounds=[R[rds[0]]];c.pre={};rds.slice(1).forEach((r,i)=>c.pre[i+1]=R[r]);c.live={stand:P.stand};
  const d=cupDates(c);rds.forEach((r,i)=>{const cnt={};R[r].forEach(m=>cnt[m.dt]=(cnt[m.dt]||0)+1);const dt=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0][0].split('.');d[i]=dayOf(+dt[1],+dt[0])});
  for(let i=1;i<d.length;i++)if(d[i]<=d[i-1])d[i]=d[i-1]+7;c.dates=d;
  R[rds[0]].concat(...rds.slice(1).map(r=>R[r])).forEach(m=>delete m.dt)}
// Ewige Bundesliga-Tabelle (kicker, Stand inkl. 12. Spieltag 2026/27): Verein|Sp|S|U|N|Tore|Gegentore|Pkt
const EWIG=[];
// Vorgeschichte in die ewige Tabelle schreiben: echte Werte minus die schon enthaltenen Spiele der laufenden Saison (die zählt das Spiel selbst live)
function seedEwig(){EWIG.forEach(seedEwigOne);try{seedTitles()}catch(e){console.warn('Titel',e)}}
function seedEwigOne(E){if(S.season!==E.season)return;const lg=L(E.lg);if(!lg)return;const h=H();if(h.all&&h.all[lg.name]&&Object.keys(h.all[lg.name]).length)return;
  const cur={};const L_=LIVESTAND.find(x=>x.lg===E.lg);if(L_)L_.res.split(';').forEach(x=>{const [md,dt,hn,an,a,b]=x.split('|');const g=[+a,+b];[[hn,0],[an,1]].forEach(([n,i])=>{const e=cur[n]||(cur[n]={sp:0,s:0,u:0,n:0,tf:0,tg:0,p:0});const f=g[i],ag=g[1-i];e.sp++;e.tf+=f;e.tg+=ag;if(f>ag){e.s++;e.p+=3}else if(f===ag){e.u++;e.p++}else e.n++})});
  const byName={};Object.values(S.teams).forEach(t=>{if(!byName[t.name]||lgOf(t.id))byName[t.name]=t.id});
  const a=(h.all||(h.all={}))[lg.name]={};
  E.rows.split(';').forEach(x=>{const f=x.split('|');const n=f[0];let id=byName[n];if(!id){id=addTeam(n,'',40);S.teams[id].histOnly=1;byName[n]=id}
    const c=cur[n]||{sp:0,s:0,u:0,n:0,tf:0,tg:0,p:0};let e;
    if(E.part){const [,sp,d,p]=f;e={sp:+sp-c.sp,s:0,u:0,n:0,tf:0,tg:0,d:+d-(c.tf-c.tg),p:+p-c.p,t:0,part:1}} // nur Spiele/Diff/Punkte bekannt
    else{const [,sp,s,u,nn,tf,tg,p]=f;e={sp:+sp-c.sp,s:+s-c.s,u:+u-c.u,n:+nn-c.n,tf:+tf-c.tf,tg:+tg-c.tg,p:+p-c.p,t:0}}
    if(e.sp<=0)return; // erste Saison in dieser Liga: keine Vorgeschichte, zählt nur live
    e.z=Math.max(1,Math.round(e.sp/(E.lg==='l3'?38:34)));e.t=(MEISTER[E.lg]||{})[n]||0;a[id]=e});
  if(E.part){h.ewigPart=h.ewigPart||{};h.ewigPart[lg.name]=1}
  h.ewigSrc=h.ewigSrc||{};h.ewigSrc[lg.name]=E.src}
// Echte Torjäger (Spieler|Verein|Tore), Stand wie LIVESTAND – werden auf die echten Spiele verteilt; übrige Tore sind Eigentore des Gegners
const TORJ={};
function nameKey(s){return s.replace(/ø/g,'o').replace(/Ø/g,'O').replace(/æ/g,'ae').replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z ]/g,' ').split(/\s+/).filter(Boolean)}
function findPlayer(n,id){const xt=nameKey(n);let best=null,bs=0;ensureSquad(id).forEach(pid=>{const gt=nameKey(P()[pid].n);let sc=0;
  if(gt.join(' ')===xt.join(' '))sc=3;else if(gt.length&&gt.every(t=>xt.includes(t)))sc=2;else if(gt.length&&xt.length&&gt[gt.length-1]===xt[xt.length-1])sc=1;if(sc>bs){bs=sc;best=pid}});return best}
function applyLiveScorers(lg){const src=TORJ[lg.id];if(!src)return;const byName={};lg.teams.forEach(id=>byName[T(id).name]=id);
  const pool={};src.split(';').forEach(x=>{const [n,c,g]=x.split('|');const id=byName[c];if(!id)return;const pid=findPlayer(n,id);if(!pid)return;for(let i=0;i<+g;i++)(pool[id]=pool[id]||[]).push(pid)});
  const slots={};lg.rounds.forEach(rd=>rd.forEach(m=>{if(!m.live)return;m.gs={h:[],a:[]};[['h',m.h,m.hg],['a',m.a,m.ag]].forEach(([k,id,n])=>{for(let i=0;i<n;i++)(slots[id]=slots[id]||[]).push([m,k])})}));
  Object.entries(slots).forEach(([id,sl])=>{const pl=shuffle((pool[id]||[]).slice());shuffle(sl).forEach(([m,k],i)=>{const sc=pl[i]||null;
    const mates=sc?ensureSquad(id).filter(x=>x!==sc):[];m.gs[k].push([sc,sc&&Math.random()<.7&&mates.length?mates[Math.floor(Math.random()*Math.min(14,mates.length))]:null])})})}
// Traditionsnachfolger: rechtlich getrennte Vereine (eigene Statistik), aber auf den Vereinsseiten miteinander verknüpft
const TRADITION=[];
function teamByName(n){let best=null;Object.values(S.teams).forEach(t=>{if(t.name===n&&(!best||lgOf(t.id)))best=t});return best}
function tradNote(t){const a=TRADITION.find(x=>x.alt===t.name),b=TRADITION.find(x=>x.neu===t.name);let h='';
  if(a){const n=teamByName(a.neu);h+=`<p class="note" style="margin:6px 0 0">${esc(a.ende)}. Traditionsnachfolger: ${n?tl(n.id):esc(a.neu)}</p>`}
  if(b){const o=teamByName(b.alt);h+=`<p class="note" style="margin:6px 0 0">Traditionsnachfolger des ${o?tl(o.id):esc(b.alt)} (${esc(b.gesch)}) – dessen Statistik zählt getrennt.</p>`}
  return h}
function tradArrow(id){const a=TRADITION.find(x=>x.alt===T(id).name);if(!a)return '';const n=teamByName(a.neu);return n?` <span class="meta">→ ${tl(n.id)}</span>`:''}
// Echte Meistertitel (Stand inkl. 2025/26): Anzahl je Verein; Bundesliga zusätzlich Meister je Saison
const MEISTER={};
// Sieger je Saison mit Trainer (Startjahr, Verein, Trainer) – DFB-Pokal seit 1934/35, 2. Bundesliga seit 1974/75, 3. Liga seit 2008/09
const SIEGER={dfb:[],bl2:[],l3:[],sc:[],rl:[]};
const MEISTER_BL_SAISON=[];
// Supercup-Sieger seit 1987/88 (ohne laufende Saison, die das Spiel selbst ausspielt) und Regionalliga-Meister Nord/Nordost mit Trainer (Excel v63)
// Saison-Text aus der Vergangenheits-Excel: "1903" (Kalenderjahr/Endspieljahr) oder "1963/64"
function pastKey(t){t=String(t||'').trim();let m=t.match(/^(\d{4})\/\d{2,4}$/);if(m)return{s:+m[1],cal:0};m=t.match(/^(\d{4})$/);return m?{s:+m[1]-1,cal:1}:null}
function titleLbl(s,cal){return s==null?'?':cal?String(s+1):s+'/'+String(s+1).slice(2)}
// Historische Namen aus der Vergangenheits-Excel -> Verein im Spiel (nur echte Vorgänger/gleicher Verein)
const PAST_ALIAS={};
const pastName=n=>PAST_ALIAS[n]||n,pastNone=n=>!n||/^(kein|nicht|–|-)/i.test(String(n).trim());
// Deutsche Meister vor der Bundesliga (Jahr des Endspiels; s = Startjahr, cal = Anzeige als Jahr).
// Je Jahr nur einmal – neue Jahre aus späteren Excel-Versionen kommen auch in alte Spielstände.
function seedPastTitles(h){if(typeof PAST==='undefined')return;const done=h.pastM||(h.pastM={});
  PAST.meister.forEach(([y,n0,tr])=>{const k=pastKey(y);if(!k||done[y])return;if(pastNone(n0)){done[y]=1;return}const n=pastName(n0);let t=teamByName(n);if(!t){const id=addTeam(n,'',40);S.teams[id].histOnly=1;t=T(id)}
    (h.titles[t.id]||(h.titles[t.id]=[])).push({s:k.s,cal:k.cal,c:LIGA_TITEL[1],k:'liga',lv:1,real:1,tr});done[y]=1});
  // Regionale Titel (Gauligen, Oberligen, Verbandsmeisterschaften …) in einer gemeinsamen Karte; tr = Wettbewerb (Tooltip)
  const reg=(lg,se,n0)=>{const key='R|'+lg+'|'+se,k=pastKey(se);if(!k||done[key])return;done[key]=1;if(pastNone(n0))return;const n=pastName(n0);let t=teamByName(n);if(!t){const id=addTeam(n,'',40);S.teams[id].histOnly=1;t=T(id)}
    (h.titles[t.id]||(h.titles[t.id]=[])).push({s:k.s,cal:k.cal,c:'Regionale Meisterschaft',k:'liga',lv:5,real:1,tr:lg})};
  (PAST.rm||[]).forEach(r=>reg(r[0],r[1],r[2]));
  PAST.tab.forEach(r=>{if(r[0]!=='Deutsche Meisterschaft (Endrunde)'&&r[2]===1&&!(typeof pastParent==='function'&&pastParent(r[0])))reg(r[0],r[1],r[3])})}
function seedTitles(){const h=H();h.titles=h.titles||{};seedPastTitles(h);const v=h.titleSeed||0;if(v>=3)return;h.titleSeed=3;
  const tid=n=>{let t=teamByName(n);if(!t){const id=addTeam(n,'',40);S.teams[id].histOnly=1;t=T(id)}return t.id};
  const add=(n,e)=>{const id=tid(n);(h.titles[id]||(h.titles[id]=[])).push(e)};
  if(v>=2)return;
  SIEGER.sc.forEach(([y,n,tr])=>add(n,{s:y,c:'Supercup',k:'pokal',t:'sc',real:1,tr}));
  SIEGER.rl.forEach(([l,y,n,tr])=>add(n,{s:y,c:'Meister '+l,k:'liga',lv:4,real:1,tr}));
  if(v>=1)return;
  MEISTER_BL_SAISON.forEach(([y,n])=>{const id=tid(n);(h.titles[id]||(h.titles[id]=[])).push({s:y,c:LIGA_TITEL[1],k:'liga',lv:1,real:1})});
  SIEGER.dfb.forEach(([y,n,tr])=>add(n,{s:y,c:'DFB-Pokal',k:'pokal',t:'dfb',real:1,tr}));
  SIEGER.bl2.forEach(([y,n,tr])=>add(n,{s:y,c:LIGA_TITEL[2],k:'liga',lv:2,real:1,tr}));
  SIEGER.l3.forEach(([y,n,tr])=>add(n,{s:y,c:LIGA_TITEL[3],k:'liga',lv:3,real:1,tr}))}
function applyLive(){
  if(S.liveMode==='start')return;
  try{applyLivePokal()}catch(e){console.warn('Live-Pokal',e)}
  for(const L_ of LIVESTAND){if(S.season!==L_.season)continue;const lg=S.leagues.find(l=>l.id===L_.lg||l.name===L_.lg);if(!lg)continue;
    const byName={};lg.teams.forEach(id=>byName[T(id).name]=id);
    const games=L_.res.split(';').map(x=>{const [md,dt,h,a,x1,y1]=x.split('|');return {md:+md,dt,h:byName[h],a:byName[a],hg:+x1,ag:+y1}});
    if(games.some(g=>g.h==null||g.a==null)){console.warn('Live-Stand: unbekannter Verein');continue}
    // ungerade Liga: ein virtueller Gegner „BYE“ = spielfrei
    const odd=lg.teams.length%2===1,BYE='BYE',ids=lg.teams.map(String).concat(odd?[BYE]:[]),half=ids.length-1,nMd=Math.max(...games.map(g=>g.md));
    const byMd={};games.forEach(g=>(byMd[g.md]=byMd[g.md]||[]).push(g));
    const used=new Set(games.map(g=>g.h+'|'+g.a)),home={};ids.forEach(id=>home[id]=0);games.forEach(g=>home[g.h]++);
    const met=(a,b)=>(used.has(a+'|'+b)?1:0)+(used.has(b+'|'+a)?1:0);
    // Rückrunde = gespiegelte Hinrunde? (dann ist der ganze Restspielplan bekannt)
    let mir=false;if(nMd>half){let tot=0,hit=0;for(let r=half+1;r<=nMd;r++){const A=byMd[r]||[],B=byMd[r-half]||[];tot+=A.length;hit+=A.filter(g=>B.some(x=>x.h===g.a&&x.a===g.h)).length}mir=tot>0&&hit/tot>=.8}
    const bye={};const post=[];
    const mk=(r)=>{const rd=(byMd[r]||[]).map(g=>({h:g.h,a:g.a,hg:g.hg,ag:g.ag,live:1}));return rd};
    const addPost=(rd,h,w)=>{used.add(h+'|'+w);home[h]++;if(h===BYE||w===BYE){rd.push({h,a:w});return}const m={h,a:w,post:1};rd.push(m);post.push(m)};
    const fillMissing=(rd,r)=>{const miss=ids.filter(t=>!rd.some(m=>m.h===t||m.a===t));const hf=r<=half?0:1;
      if(mir&&r<=half&&byMd[r+half])byMd[r+half].forEach(g=>{if(miss.includes(g.h)&&miss.includes(g.a)){addPost(rd,g.a,g.h);miss.splice(miss.indexOf(g.h),1);miss.splice(miss.indexOf(g.a),1)}});
      if(odd&&miss.includes(BYE)){miss.splice(miss.indexOf(BYE),1);const t=miss.slice().sort((x,y)=>((bye[hf+x]||0)-(bye[hf+y]||0)))[0];if(t){miss.splice(miss.indexOf(t),1);bye[hf+t]=(bye[hf+t]||0)+1;addPost(rd,t,BYE)}}
      // Zuordnung der Nachholspiele: in der Hinrunde nur Paare, die sich noch nie getroffen haben, sonst höchstens einmal
      const lim=r<=half?0:1,pairs=[];const ok=(x,y)=>met(x,y)<=lim;
      const rec=(left)=>{if(left.length<2)return true;const x=left[0];for(let j=1;j<left.length;j++){const y=left[j];if(!ok(x,y))continue;pairs.push([x,y]);if(rec(left.filter((_,k)=>k&&k!==j)))return true;pairs.pop()}return false};
      if(!rec(miss)){pairs.length=0;for(let i=0;i+1<miss.length;i+=2)pairs.push([miss[i],miss[i+1]])}
      pairs.forEach(([x,y])=>{let h=x,w=y;if(used.has(x+'|'+y))[h,w]=[y,x];else if(!used.has(y+'|'+x)&&home[x]>home[y])[h,w]=[y,x];addPost(rd,h,w)})};
    // spielfrei-Zähler aus vollständigen Runden vorab bestimmen
    if(odd)for(let r=1;r<=nMd;r++){const ts=new Set((byMd[r]||[]).flatMap(g=>[g.h,g.a]));const fr=lg.teams.filter(t=>!ts.has(t));if(fr.length===1){const hf=r<=half?0:1;bye[hf+fr[0]]=(bye[hf+fr[0]]||0)+1}}
    const first=[];let back;
    if(mir){
      for(let r=1;r<=half;r++){const rd=mk(r);fillMissing(rd,r);first.push(rd)}
      back=[];for(let r=half+1;r<=2*half;r++){const base=first[r-half-1].map(m=>({h:m.a,a:m.h}));
        if(r<=nMd){const rd=mk(r);base.forEach(m=>{if(!rd.some(x=>x.h===m.h&&x.a===m.a)){if(m.h===BYE||m.a===BYE)rd.push(m);else{const p={h:m.h,a:m.a,post:1};rd.push(p);post.push(p)}}});back.push(rd)}
        else back.push(base)}
    }else{
      for(let r=1;r<=nMd;r++){const rd=mk(r);fillMissing(rd,r);first.push(rd)}
      if(nMd<=half){
        const rest=liveFill(ids,used,half-nMd);if(!rest){console.warn('Live-Stand: Spielplan nicht lösbar');continue}
        rest.forEach(m=>first.push(m.map(k=>{let [x,y]=k.split('|');if(home[x]>home[y]||(home[x]===home[y]&&Math.random()<.5))[x,y]=[y,x];home[x]++;return {h:x,a:y}})));
        back=first.slice(0,half).map(rd=>rd.map(m=>({h:m.a,a:m.h})));
      }else{ // Rückrunde läuft schon: übrige Paarungen (mit festem Heimrecht) auf die restlichen Spieltage verteilen
        const pool=[];for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const x=ids[i],y=ids[j];if(!used.has(x+'|'+y))pool.push(x+'|'+y);if(!used.has(y+'|'+x))pool.push(y+'|'+x)}
        const rest=liveFill(ids,null,2*half-nMd,pool);if(!rest){console.warn('Live-Stand: Restspielplan nicht lösbar');continue}
        back=rest.map(m=>m.map(k=>{const [x,y]=k.split('|');return {h:x,a:y}}));
      }
    }
    const strip=rd=>rd.filter(m=>m.h!==BYE&&m.a!==BYE);first.splice(0,first.length,...first.map(strip));back=back.map(strip);
    lg.rounds=[...first,...back];lg.played=0;
    // echte Spieltermine für die gespielten Runden übernehmen, danach lückenlos weiter
    const d=leagueDates(lg);for(let r=0;r<nMd;r++){const cnt={};games.filter(g=>g.md===r+1).forEach(g=>cnt[g.dt]=(cnt[g.dt]||0)+1);const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0];if(!top){d[r]=r?d[r-1]+7:d[r];continue}const dt=top[0].split('.');d[r]=dayOf(+dt[1],+dt[0])}
    for(let r=nMd;r<d.length;r++)if(d[r]<=d[r-1])d[r]=d[r-1]+7;
    lg.dates=d;lg.live={stand:L_.stand,md:nMd};
    try{applyLiveScorers(lg)}catch(e){console.warn('Torjäger',e)}
    // Nachholspiele: mittwochs ab Februar, jedes an einem eigenen Termin
    const slots=[];post.forEach(m=>{let k=slots.findIndex(sl=>!sl.has(m.h)&&!sl.has(m.a));if(k<0){slots.push(new Set());k=slots.length-1}slots[k].add(m.h);slots[k].add(m.a);m.day=onOrAfter(dayOf(2,10),3)+7*k});
    lg.nach=post.length}
}
