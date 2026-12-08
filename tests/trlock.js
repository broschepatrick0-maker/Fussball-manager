const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/index.html');await p.waitForTimeout(1200);
const r=await p.evaluate(async()=>{const o={};
 for(const mode of ['now','start']){await menuAct('mscr','free');await menuAct('mlive',mode);await menuAct('mgo','free');
  const a=(S.tr||[]).length;let g=0;while(!S.done&&S.day<dayOf(12,31)&&g++<300)simDay();const b=(S.tr||[]).length;
  g=0;while(!S.done&&S.day<dayOf(2,2)&&g++<60)simDay();
  o[mode]={nachStart:a,bisSilvester:b,nachWinterfenster:(S.tr||[]).length,open31:transferOpenOn(dayOf(12,31)),open2:transferOpenOn(dayOf(1,2)),lock:S.trLock}}
 return o});
console.log(JSON.stringify(r),errs);await b.close()})();
