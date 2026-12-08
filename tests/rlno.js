const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1400,height:1000}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='warning')errs.push(m.text().slice(0,200))});
await p.goto('file://'+process.cwd()+'/index.html');await p.waitForTimeout(1200);
const r=await p.evaluate(async()=>{await menuAct('mscr','free');await menuAct('mlive','now');await menuAct('mgo','free');
 const lg=L('rlno');const R=lg.rounds;const pairs={};let bad=0;R.forEach(rd=>{const s=new Set();rd.forEach(m=>{s.add(m.h);s.add(m.a);pairs[m.h+'>'+m.a]=(pairs[m.h+'>'+m.a]||0)+1});if(s.size!==18)bad++});
 const post=R.flatMap(rd=>rd.filter(m=>m.post)).map(m=>T(m.h).name+'–'+T(m.a).name+' '+fmtDay(m.day));
 const o={info:liveInfo(),day:fmtDay(S.day,{y:1}),rounds:R.length,bad,pairs:Object.keys(pairs).length,dup:Object.values(pairs).filter(c=>c>1).length,played:lg.played,next:fmtDay(lg.dates[lg.played]),post,
  tab:table(lg).map(r=>T(r.id).name+' '+r.sp+' '+r.p),cupTeams:S.cups[0].teams.length,ghosts:Object.values(S.teams).filter(t=>t.cupOnly).map(t=>t.name)};
 let g=0;while(!S.done&&g++<420)simDay();o.end=table(lg).map(r=>r.sp).join(',');o.nachLeft=lg.rounds.flat().filter(m=>m.post).length;
 newSeason();o.log=S.log[0].lines.filter(x=>/3\. Liga|Regionalliga/.test(x));o.sizes=S.leagues.map(l=>l.name+':'+l.teams.length);
 g=0;while(!S.done&&g++<420)simDay();newSeason();o.log2=S.log[0].lines.filter(x=>/3\. Liga|Regionalliga/.test(x));o.sizes2=S.leagues.map(l=>l.name+':'+l.teams.length);return o});
console.log(JSON.stringify(r,null,1),errs);await b.close()})();
