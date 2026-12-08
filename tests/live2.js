const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1400,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/index.html');await p.waitForTimeout(1200);
const r=await p.evaluate(async()=>{await menuAct('mscr','free');await menuAct('mlive','now');await menuAct('mgo','free');
 const f=id=>({played:L(id).played,next:fmtDay(L(id).dates[L(id).played]),top:table(L(id)).slice(0,3).map(r=>T(r.id).name+' '+r.p),bot:table(L(id)).slice(-2).map(r=>T(r.id).name+' '+r.p)});
 const out={day:fmtDay(S.day,{y:1}),bl:f('bl'),bl2:f('bl2'),l3:f('l3'),cups:S.cups.map(c=>c.name+':'+c.teams.length),info:liveInfo()};
 const seasons=[];for(let k=0;k<3;k++){let g=0;while(!S.done&&g++<420)simDay();newSeason();seasons.push(S.log[0].lines.filter(x=>/Relegation|Meister|Aufstieg|Abstieg/.test(x)).slice(0,5))}
 out.seasons=seasons;out.sizes=S.leagues.map(l=>l.name+':'+l.teams.length);return out});
console.log(JSON.stringify(r,null,1),errs);await b.close()})();
