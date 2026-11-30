const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1400,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n')[1]));p.on('console',m=>{if(m.type()==='warning'||m.type()==='error')errs.push(m.text().slice(0,200))});
await p.goto('file://'+process.cwd()+'/index.html');await p.waitForTimeout(1200);
console.log(await p.evaluate(()=>JSON.stringify({lg:S.leagues.map(l=>l.name),teams:Object.keys(S.teams).length,cups:S.cups.map(c=>c.name+':'+c.teams.length),euro:(S.euro||[]).length})));
for(let k=0;k<3;k++){const r=await p.evaluate(()=>{try{let g=0;while(!S.done&&g++<420)simDay();newSeason();return JSON.stringify({s:S.season,lg:S.leagues.map(l=>l.name+':'+l.teams.length),log:S.log[0].lines.slice(0,6)})}catch(e){return 'ERR '+e.message+' '+e.stack.split('\n').slice(1,3).join(' ')}});console.log(r)}
// UI-Seiten durchklicken
const fav=await p.evaluate(()=>{act('fav:'+L('bl').teams[0]);return T(S.fav).name});
for(const a of ['area:home','area:news','area:fav','area:de','area:eu','area:cups','area:hist']){await p.evaluate(a=>{try{act(a)}catch(e){console.error(a+' '+e.message)}},a);await p.waitForTimeout(150)}
await p.screenshot({path:'/tmp/claude-0/-home-claude/fefefd0a-d0a2-5c84-8f2a-a9cae70994d7/scratchpad/only.png'});
console.log(fav,errs.slice(0,15));await b.close()})();
