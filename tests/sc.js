const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1400,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='warning')errs.push(m.text().slice(0,150))});
await p.goto('file://'+process.cwd()+'/index.html');await p.waitForTimeout(1200);
const r=await p.evaluate(async()=>{const o={};const s=()=>S.sc&&{d:fmtDay(S.sc.day,{y:1}),h:T(S.sc.m.h).name,a:T(S.sc.m.a).name,r:S.sc.m.hg+':'+S.sc.m.ag+(S.sc.m.pen?' iE '+S.sc.m.pen:''),w:S.sc.w&&T(S.sc.w).name};
 await menuAct('mscr','free');await menuAct('mlive','now');await menuAct('mgo','free');o.now=s();
 await menuAct('mscr','free');await menuAct('mlive','start');await menuAct('mgo','free');o.start0=s();let g=0;while(S.day<dayOf(8,30)&&g++<80)simDay();o.start=s();
 o.next=[];for(let k=0;k<3;k++){g=0;while(!S.done&&g++<420)simDay();newSeason();g=0;while(S.day<dayOf(8,30)&&g++<80)simDay();o.next.push(s())}
 act('area:cups');return o});
await p.waitForTimeout(300);await p.screenshot({path:'/tmp/claude-0/-home-claude/fefefd0a-d0a2-5c84-8f2a-a9cae70994d7/scratchpad/sc.png'});
console.log(JSON.stringify(r,null,1),errs);await b.close()})();
