const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='warning')errs.push(m.text().slice(0,200))});
await p.goto('file://'+process.cwd()+'/index.html');await p.waitForTimeout(1200);
const ids=process.argv.slice(2);
const r=await p.evaluate(async(ids)=>{await menuAct('mscr','free');await menuAct('mlive','now');await menuAct('mgo','free');const o={};
 for(const id of ids){const lg=L(id)||S.leagues.find(l=>l.name===id),n=lg.teams.length,R=lg.rounds,pairs={};let bad=0;R.forEach(rd=>{const s=new Set();rd.forEach(m=>{s.add(m.h);s.add(m.a);pairs[m.h+'>'+m.a]=(pairs[m.h+'>'+m.a]||0)+1});if(s.size!==n-(n%2)||s.size!==rd.length*2)bad++});
  o[id]={n,rounds:R.length,bad,pairs:Object.keys(pairs).length,soll:n*(n-1),dup:Object.values(pairs).filter(c=>c>1).length,played:lg.played,next:fmtDay(lg.dates[lg.played]),
   post:R.flatMap(rd=>rd.filter(m=>m.post)).map(m=>T(m.h).name+'–'+T(m.a).name+' '+fmtDay(m.day)),tab:table(lg).slice(0,4).map(r=>T(r.id).name+' '+r.sp+' '+r.p).concat(table(lg).slice(-2).map(r=>T(r.id).name+' '+r.sp+' '+r.p))}}
 let g=0;while(!S.done&&g++<420)simDay();for(const id of ids)o[id].end=[...new Set(table(L(id)||S.leagues.find(l=>l.name===id)).map(r=>r.sp))].join(',');
 newSeason();o.log=S.log[0].lines.filter(x=>/3\. Liga|Regionalliga/.test(x));o.sizes=S.leagues.map(l=>l.name+':'+l.teams.length);return o},ids);
console.log(JSON.stringify(r,null,1),errs);await b.close()})();
