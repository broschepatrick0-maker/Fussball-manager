const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/index.html');await p.waitForTimeout(1200);
console.log(await p.evaluate(async()=>{await menuAct('mscr','free');await menuAct('mlive','now');await menuAct('mgo','free');const out=[];
 for(let k=0;k<40;k++){const before=new Set(S.leagues.flatMap(l=>l.teams));let g=0;while(!S.done&&g++<420)simDay();newSeason();const now=new Set(S.leagues.flatMap(l=>l.teams));
  const lost=[...before].filter(id=>!now.has(id)),neu=[...now].filter(id=>!before.has(id));
  if(lost.length||neu.length)out.push(S.season+': weg '+lost.map(id=>T(id).name).join(',')+' | neu '+neu.map(id=>T(id).name).join(',')+' || '+S.log[0].lines.filter(x=>lost.concat(neu).some(id=>x.includes(T(id).name))).join(' / '));}
 out.push('Größen: '+S.leagues.map(l=>l.name+':'+l.teams.length).join(', '));return out.join('\n')}));console.log(errs);await b.close()})();
