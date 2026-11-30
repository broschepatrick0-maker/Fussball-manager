const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/index.html');await p.waitForTimeout(1000);
for(let k=0;k<4;k++){const r=await p.evaluate(()=>{let g=0;while(!S.done&&g++<420)simDay();newSeason();const n=x=>S.leagues.find(l=>l.name===x||l.id===x).teams.length;
 return {s:S.season,rln:n('rln'),ni:n('Oberliga Niedersachsen'),hh:n('Oberliga Hamburg'),sh:n('Oberliga Schleswig-Holstein'),hb:n('Bremen-Liga'),log:S.log[0].lines.filter(x=>/Regionalliga Nord[^o]|Aufstiegsrunde|Landesliga, nicht/.test(x))}});console.log(JSON.stringify(r))}
console.log(errs);await b.close()})();
