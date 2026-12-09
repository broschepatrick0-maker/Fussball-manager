// Monte-Carlo: Saison ab dem echten Stand N-mal zu Ende spielen
const {chromium}=require('playwright');const fs=require('fs');(async()=>{const N=+process.argv[2]||5,out=process.argv[3]||'/home/claude/work/mc.json';
const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+process.cwd()+'/index.html');await p.waitForTimeout(1200);
const t0=Date.now();const agg={};
for(let k=0;k<N;k++){const r=await p.evaluate(async()=>{await menuAct('mscr','free');await menuAct('mlive','now');await menuAct('mgo','free');
  const ids=['bl','bl2','l3','rln','rlno','rlw','rlsw','rlby'];const st={};
  ids.forEach(id=>{const lg=L(id);table(lg).forEach(r=>st[r.id]={lg:id,name:T(r.id).name,sp0:r.sp,p0:r.p,r:T(r.id).r})});
  let g=0;while(!S.done&&g++<500)simDay();
  ids.forEach(id=>{table(L(id)).forEach((r,i)=>{const e=st[r.id];if(e){e.sp1=r.sp;e.p1=r.p;e.pos=i+1;e.n=L(id).teams.length}})});
  const dfb=S.cups.find(c=>c.type==='dfb');return {st,dfb:dfb&&dfb.winner?T(dfb.winner).name:null}});
 for(const [id,e] of Object.entries(r.st)){const a=agg[e.name]||(agg[e.name]={lg:e.lg,n:0,pos:[],ppg0:e.sp0?e.p0/e.sp0:0,rem:0,remSp:0,r:e.r,teams:e.n});a.n++;a.pos.push(e.pos);a.rem+=e.p1-e.p0;a.remSp+=e.sp1-e.sp0}
 if(r.dfb)(agg.__dfb=agg.__dfb||{})[r.dfb]=(agg.__dfb[r.dfb]||0)+1;
 if(k%10===9)console.error(k+1,'Läufe',Math.round((Date.now()-t0)/1000)+'s');}
fs.writeFileSync(out,JSON.stringify(agg));console.log('fertig',N,Math.round((Date.now()-t0)/1000)+'s',errs.slice(0,3));await b.close()})();
