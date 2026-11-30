const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1400,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n')[1]));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,200))});
await p.goto('file://'+process.cwd()+'/index.html');await p.waitForTimeout(1200);
const fav=await p.evaluate(()=>{act('fav:'+L('bl').teams[0]);return T(S.fav).name});
for(const a of ['area:home','area:news','area:fav','area:de','area:eu','area:cups','area:hist']){const r=await p.evaluate(a=>{try{act(a);return 'ok'}catch(e){return a+' '+e.message+' '+e.stack.split('\n')[1]}},a);if(r!=='ok')console.log(r);await p.waitForTimeout(150)}
await p.evaluate(()=>{let g=0;while(S.day<dayOf(11,30)&&g++<300)simDay();act('area:de')});await p.waitForTimeout(300);
await p.screenshot({path:'/tmp/claude-0/-home-claude/fefefd0a-d0a2-5c84-8f2a-a9cae70994d7/scratchpad/only.png'});
console.log(fav,errs.slice(0,15));await b.close()})();
