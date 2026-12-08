const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1400,height:1000}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='warning')errs.push(m.text().slice(0,200))});
await p.goto('file://'+process.cwd()+'/index.html');await p.waitForTimeout(1200);
const r=await p.evaluate(async()=>{await menuAct('mscr','free');await menuAct('mlive','now');await menuAct('mgo','free');
 const c=S.cups.find(x=>x.type==='dfb');const o={info:liveInfo(),day:fmtDay(S.day,{y:1}),teams:c.teams.length,R:c.R,played:c.played,dates:c.dates.map(d=>fmtDay(d)),qf:(c.rounds[3]||[]).map(m=>T(m.h).name+' – '+T(m.a).name),
  r1:c.rounds[0].slice(0,3).map(m=>T(m.h).name+' '+m.hg+':'+m.ag+(m.ne?' nE':m.et?' nV':'')+' '+T(m.a).name),bl:table(L('bl')).slice(0,2).map(r=>T(r.id).name+' '+r.p)};
 let g=0;while(!S.done&&g++<420)simDay();o.winner=c.winner&&T(c.winner).name;newSeason();g=0;while(!S.done&&g++<420)simDay();newSeason();o.ok=S.season;o.cups2=S.cups.map(x=>x.name+':'+x.teams.length);
 return o});
console.log(JSON.stringify(r,null,1),errs);
await p.evaluate(async()=>{await menuAct('mscr','free');await menuAct('mlive','now');await menuAct('mgo','free');act('cup:'+S.cups.find(x=>x.type==='dfb').id)});await p.waitForTimeout(400);
await p.screenshot({path:'/home/claude/work/pokal.png'});await b.close()})();
