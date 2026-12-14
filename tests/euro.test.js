// Aufruf: node tests/euro.test.js [seed] [saisons]
// Langzeit: Europapokal-Invarianten über viele Saisons
const E=require(require('path').join(__dirname,'../src/engine.js'));
const DB=E.index(JSON.parse(require('fs').readFileSync(require('path').join(__dirname,'../data/db.json'),'utf8')));
const seed=+process.argv[2]||1, N=+process.argv[3]||60; const S=E.newGame(DB,seed); let err=0;const tit={},deW={},fails=0;
for(let y=0;y<N;y++){
  const all=[];for(const c in S.euro){const X=S.euro[c];if(X.teams.length!==36){err++;console.log('Teams',c,X.teams.length)}all.push(...X.teams);
    if(X.fix.flat().length!==36*({CL:8,EL:8,ECL:6}[c])/2){err++;console.log('Spiele',c,S.year)}}
  if(new Set(all).size!==all.length){err++;console.log('doppelt in zwei Wettbewerben',S.year)}
  for(const id of all) if(E.club(DB,id).reserveOf){err++;console.log('Reserve im Europapokal')}
  E.playSeason(DB,S); const h=S.hist[S.hist.length-1];
  for(const c in h.euro){const w=h.euro[c].w;if(!w){err++;console.log('kein Sieger',c,h.label);continue}(tit[c]=tit[c]||{})[w]=(tit[c][w]||0)+1;if(!E.club(DB,w).intl)deW[c]=(deW[c]||0)+1;
    const X=null}
}
for(const c in tit)console.log(c,'deutsche Sieger',deW[c]||0,'· meiste Titel:',Object.entries(tit[c]).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([id,n])=>E.club(DB,id).name+' '+n).join(', '));
const st=(DB.intl).map(c=>[c.name,S.str[c.id],c.strength]).sort((a,b)=>b[1]-a[1]).slice(0,5);console.log('Stärke nach',N,'Jahren:',st.map(x=>x[0]+' '+x[1]+' (Start '+x[2]+')').join(', '));
console.log(err?'❌ '+err+' Fehler':'✅ Europapokal ok'); if(err) process.exit(1);
