const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/index.html');await p.waitForTimeout(1000);
const r=await p.evaluate(()=>{const lg=S.leagues.find(l=>l.name==='Oberliga Niedersachsen');const a={n:lg.teams.length,r:lg.teams.map(id=>T(id).name+' '+T(id).r.toFixed(0)).slice(0,4),rounds:lg.rounds.length};
 let g=0;while(!S.done&&g++<420)simDay();newSeason();const l2=S.leagues.find(l=>l.name==='Oberliga Niedersachsen');const rln=S.leagues.find(l=>l.id==='rln');
 return {a,after:l2.teams.length,rln:rln.teams.length,log:S.log[0].lines.filter(x=>/Niedersachsen|Regionalliga Nord|nicht eingetragen/.test(x))}});
console.log(JSON.stringify(r,null,1));console.log(errs);await b.close()})();
