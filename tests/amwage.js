const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/index.html');await p.waitForTimeout(1000);
const r=await p.evaluate(()=>{const W=Object.values(S.teams).find(t=>/Werningshausen/.test(t.name));act('fav:'+W.id);
 const one=id=>{const b=finBalance(id);return {name:T(id).name,lv:lgOf(id).level,geh:Math.round(b.exp.geh),res:Math.round(b.res),pw:ensureSquad(id).map(x=>P()[x].w).filter(Boolean).length}};
 const oth=S.leagues.filter(l=>!l.foreign&&[5,7,8,9].includes(l.level)).map(l=>one(l.teams[0]));
 let g=0;while(!S.done&&g++<420)simDay();newSeason();
 return {fav:one(W.id),oth,fin:FZ(W.id).h[0]}});
console.log(JSON.stringify(r,null,1));console.log(errs);await b.close()})();
