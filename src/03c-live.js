// ---------- Echter Saisonstand (Live-Stand aus deiner Excel-Tabelle) ----------
// Ligen, die in neuen Spielen vorkommen (IDs der Profiligen bzw. Namen der Amateurligen) – alles andere ist gelöscht
const ONLY_LEAGUES=['bl'];
// Format: Spieltag|TT.MM|Heim|Gast|ToreHeim|ToreGast – greift bei jeder neuen Saison mit passendem Jahr
const LIVESTAND=[{lg:'bl',season:2026,stand:'11. Spieltag',res:'1|28.08|FC Bayern München|VfB Stuttgart|5|1;1|29.08|RB Leipzig|Borussia Mönchengladbach|3|0;1|29.08|1. FSV Mainz 05|SC Paderborn 07|0|0;1|29.08|1. FC Union Berlin|Eintracht Frankfurt|3|3;1|29.08|1. FC Köln|TSG Hoffenheim|3|2;1|29.08|SV Elversberg|Bayer 04 Leverkusen|3|2;1|29.08|Borussia Dortmund|Hamburger SV|2|0;1|30.08|SC Freiburg|Werder Bremen|4|1;1|30.08|FC Augsburg|FC Schalke 04|3|0;2|04.09|VfB Stuttgart|1. FC Köln|4|1;2|05.09|TSG Hoffenheim|Borussia Dortmund|2|3;2|05.09|Bayer 04 Leverkusen|1. FC Union Berlin|4|0;2|05.09|Borussia Mönchengladbach|SV Elversberg|3|4;2|05.09|Werder Bremen|RB Leipzig|3|1;2|05.09|SC Paderborn 07|SC Freiburg|0|1;2|05.09|FC Schalke 04|FC Bayern München|0|0;2|06.09|Hamburger SV|1. FSV Mainz 05|0|5;2|06.09|Eintracht Frankfurt|FC Augsburg|1|4;3|11.09|1. FC Union Berlin|FC Schalke 04|1|3;3|12.09|Borussia Dortmund|SC Paderborn 07|3|0;3|12.09|TSG Hoffenheim|VfB Stuttgart|2|1;3|12.09|SC Freiburg|Borussia Mönchengladbach|5|0;3|12.09|FC Augsburg|Bayer 04 Leverkusen|2|2;3|12.09|1. FSV Mainz 05|Eintracht Frankfurt|1|3;3|12.09|1. FC Köln|Werder Bremen|1|1;3|13.09|RB Leipzig|Hamburger SV|5|0;3|13.09|SV Elversberg|FC Bayern München|1|2;4|18.09|FC Bayern München|1. FC Union Berlin|7|0;4|19.09|Eintracht Frankfurt|SC Freiburg|2|2;4|19.09|Borussia Mönchengladbach|1. FSV Mainz 05|3|4;4|19.09|Hamburger SV|1. FC Köln|2|1;4|19.09|Werder Bremen|FC Augsburg|3|2;4|19.09|VfB Stuttgart|Borussia Dortmund|0|1;4|20.09|Bayer 04 Leverkusen|RB Leipzig|2|0;4|20.09|FC Schalke 04|SV Elversberg|0|0;4|20.09|SC Paderborn 07|TSG Hoffenheim|3|1;5|09.10|Borussia Dortmund|Werder Bremen|2|2;5|10.10|TSG Hoffenheim|Hamburger SV|2|3;5|10.10|FC Augsburg|FC Bayern München|2|2;5|10.10|1. FSV Mainz 05|Bayer 04 Leverkusen|3|4;5|10.10|1. FC Union Berlin|SV Elversberg|1|0;5|10.10|SC Paderborn 07|VfB Stuttgart|0|2;5|10.10|RB Leipzig|Eintracht Frankfurt|6|0;5|11.10|1. FC Köln|Borussia Mönchengladbach|2|1;5|11.10|SC Freiburg|FC Schalke 04|2|1;6|16.10|Eintracht Frankfurt|1. FC Köln|1|0;6|17.10|1. FC Union Berlin|Borussia Dortmund|0|0;6|17.10|Hamburger SV|VfB Stuttgart|1|0;6|17.10|Werder Bremen|SC Paderborn 07|2|2;6|17.10|FC Schalke 04|1. FSV Mainz 05|0|1;6|17.10|SV Elversberg|FC Augsburg|4|3;6|17.10|FC Bayern München|RB Leipzig|6|1;6|18.10|Bayer 04 Leverkusen|SC Freiburg|2|1;6|18.10|Borussia Mönchengladbach|TSG Hoffenheim|1|2;7|23.10|VfB Stuttgart|Borussia Mönchengladbach|2|3;7|24.10|RB Leipzig|SV Elversberg|4|0;7|24.10|FC Augsburg|1. FC Union Berlin|1|1;7|24.10|1. FSV Mainz 05|Werder Bremen|2|3;7|24.10|1. FC Köln|FC Schalke 04|0|0;7|24.10|SC Paderborn 07|Hamburger SV|1|0;7|24.10|Borussia Dortmund|Eintracht Frankfurt|1|0;7|25.10|TSG Hoffenheim|Bayer 04 Leverkusen|3|0;7|25.10|SC Freiburg|FC Bayern München|1|3;8|30.10|SV Elversberg|1. FSV Mainz 05|4|1;8|31.10|Bayer 04 Leverkusen|VfB Stuttgart|2|4;8|31.10|FC Augsburg|SC Freiburg|1|2;8|31.10|Borussia Mönchengladbach|SC Paderborn 07|0|0;8|31.10|Werder Bremen|TSG Hoffenheim|2|0;8|31.10|FC Schalke 04|RB Leipzig|0|2;8|31.10|FC Bayern München|Borussia Dortmund|2|2;8|01.11|1. FC Union Berlin|1. FC Köln|1|1;8|01.11|Eintracht Frankfurt|Hamburger SV|3|1;9|06.11|Hamburger SV|Borussia Mönchengladbach|3|1;9|07.11|Borussia Dortmund|SV Elversberg|2|1;9|07.11|RB Leipzig|FC Augsburg|5|2;9|07.11|1. FSV Mainz 05|FC Bayern München|1|2;9|07.11|SC Paderborn 07|Eintracht Frankfurt|2|2;9|07.11|VfB Stuttgart|Werder Bremen|1|0;9|08.11|1. FC Köln|Bayer 04 Leverkusen|1|2;9|08.11|SC Freiburg|1. FC Union Berlin|2|0;9|08.11|TSG Hoffenheim|FC Schalke 04|2|1;10|20.11|FC Bayern München|1. FC Köln|1|1;10|21.11|Bayer 04 Leverkusen|SC Paderborn 07|4|0;10|21.11|Eintracht Frankfurt|TSG Hoffenheim|1|0;10|21.11|1. FC Union Berlin|RB Leipzig|1|5;10|21.11|Borussia Mönchengladbach|Borussia Dortmund|0|1;10|21.11|SV Elversberg|SC Freiburg|0|1;10|21.11|FC Schalke 04|VfB Stuttgart|0|0;10|22.11|FC Augsburg|1. FSV Mainz 05|3|1;10|22.11|Werder Bremen|Hamburger SV|4|0;11|27.11|Werder Bremen|Borussia Mönchengladbach|3|3;11|28.11|1. FSV Mainz 05|1. FC Union Berlin|2|1;11|28.11|Hamburger SV|FC Bayern München|0|0;11|28.11|1. FC Köln|SV Elversberg|5|0;11|28.11|SC Paderborn 07|FC Schalke 04|8|1;11|28.11|VfB Stuttgart|Eintracht Frankfurt|2|2;11|29.11|SC Freiburg|RB Leipzig|2|2;11|29.11|TSG Hoffenheim|FC Augsburg|0|4;11|29.11|Borussia Dortmund|Bayer 04 Leverkusen|1|2'}];
// Restliche Hinrunden-Spieltage aus den noch fehlenden Paarungen bilden (jedes Team genau einmal pro Spieltag)
function liveFill(ids,played,nRounds){
  const left=new Set();for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const k=ids[i]+'|'+ids[j];if(!played.has(k)&&!played.has(ids[j]+'|'+ids[i]))left.add(k)}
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
function liveInfo(){const L_=LIVESTAND.find(x=>x.season===2026);if(!L_)return null;const lg=(PRO.find(p=>p.id===L_.lg)||{}).name||L_.lg;return `${lg} nach dem ${L_.stand}`}
// Neues Spiel bis zum Stichtag vorspulen
function liveJump(){const ls=S.leagues.filter(l=>l.live);if(!ls.length)return;let g=0;
  while(!S.done&&g++<400&&ls.some(l=>l.played<l.live.md))simDay();
  // bis zum Tag vor dem nächsten Spieltag weiter, damit der Kalender auf „heute“ steht
  const nx=Math.min(...ls.map(l=>l.dates[l.played]??Infinity));g=0;while(!S.done&&g++<14&&S.day<nx-2)simDay()}
function applyLive(){
  if(S.liveMode==='start')return;
  for(const L_ of LIVESTAND){if(S.season!==L_.season)continue;const lg=S.leagues.find(l=>l.id===L_.lg);if(!lg)continue;
    const byName={};lg.teams.forEach(id=>byName[T(id).name]=id);
    const games=L_.res.split(';').map(x=>{const [md,dt,h,a,x1,y1]=x.split('|');return {md:+md,dt,h:byName[h],a:byName[a],hg:+x1,ag:+y1}});
    if(games.some(g=>g.h==null||g.a==null)){console.warn('Live-Stand: unbekannter Verein');continue}
    const nMd=Math.max(...games.map(g=>g.md)),half=lg.teams.length-1;
    const first=[];for(let r=1;r<=nMd;r++)first.push(games.filter(g=>g.md===r).map(g=>({h:g.h,a:g.a,hg:g.hg,ag:g.ag,live:1})));
    const played=new Set(games.map(g=>g.h+'|'+g.a)),home={};lg.teams.forEach(id=>home[id]=0);games.forEach(g=>home[g.h]++);
    const rest=liveFill(lg.teams.map(String),played,half-nMd);if(!rest){console.warn('Live-Stand: Spielplan nicht lösbar');continue}
    rest.forEach(m=>first.push(m.map(k=>{let [a,b]=k.split('|');if(home[a]>home[b]||(home[a]===home[b]&&Math.random()<.5))[a,b]=[b,a];home[a]++;return {h:a,a:b}})));
    const back=first.map(rd=>rd.map(m=>({h:m.a,a:m.h})));
    lg.rounds=[...first,...back];lg.played=0;
    // echte Spieltermine für die gespielten Runden übernehmen, danach lückenlos weiter
    const d=leagueDates(lg);for(let r=0;r<nMd;r++){const cnt={};games.filter(g=>g.md===r+1).forEach(g=>cnt[g.dt]=(cnt[g.dt]||0)+1);const dt=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0][0].split('.');d[r]=dayOf(+dt[1],+dt[0])}
    for(let r=nMd;r<d.length;r++)if(d[r]<=d[r-1])d[r]=d[r-1]+7;
    lg.dates=d;lg.live={stand:L_.stand,md:nMd}}
}
