// ---------- Saisonwechsel ----------
// Relegation: Hin- und Rückspiel (a = Klassentieferer, Hinspiel zu Hause; b = Klassenhöherer, Rückspiel zu Hause)
// Im Planungsmodus werden nur die Paarungen gesammelt; danach werden die echten Spiele aus S.rel genommen
let REL_PLAN=null;
function twoLeg(a,b){
  if(REL_PLAN){REL_PLAN.push({a,b});return {w:b,l:a,txt:''}}
  let p=S.rel&&S.rel.season===S.season&&S.rel.pairs.find(x=>x.a===a&&x.b===b);
  if(!p||!p.w){p=p||relPair(a,b);relLeg(p,1);relLeg(p,2)}
  return {w:p.w,l:p.w===a?b:a,txt:relTxt(p)};
}
function relPair(a,b){return {a,b,m1:{h:a,a:b,hg:null,ag:null},m2:{h:b,a:a,hg:null,ag:null},w:null}}
function relLeg(p,leg){const m=leg===1?p.m1:p.m2;if(m.hg==null){const [x,y]=play(m.h,m.a);m.hg=x;m.ag=y}if(leg===2&&!p.w)relResolve(p)}
function relAgg(p){return [p.m1.hg+p.m2.ag,p.m1.ag+p.m2.hg]}
function relResolve(p){const m=p.m2;let [ga,gb]=relAgg(p);
  if(ga===gb&&!m.et){const rb=effR(p.b),ra=effR(p.a);m.hg+=pois(lam(rb,ra,true)/3);m.ag+=pois(lam(ra,rb,false)/3);m.et=true;[ga,gb]=relAgg(p)}
  if(ga===gb&&!m.pen){const rb=T(p.b).r,ra=T(p.a).r,pb=.74+(rb-ra)/400,pa=.74+(ra-rb)/400;let x=0,y=0;for(let i=0;i<5;i++){if(Math.random()<pb)x++;if(Math.random()<pa)y++}while(x===y){if(Math.random()<pb)x++;if(Math.random()<pa)y++}m.pen=[x,y]}
  p.w=m.pen?(m.pen[0]>m.pen[1]?p.b:p.a):(ga>gb?p.a:p.b)}
function relTxt(p){const [ga,gb]=relAgg(p),m=p.m2;return `${T(p.a).name} – ${T(p.b).name} ${p.m1.hg}:${p.m1.ag}, ${m.ag}:${m.hg}${m.et?' n.V.':''} (${ga}:${gb}${m.pen?`, ${m.pen[1]}:${m.pen[0]} i.E.`:''})`}
// Auf- und Abstiegsentscheidungen (ohne sie anzuwenden) – wird auch vorab genutzt, um die Relegationspaarungen zu planen
const rlsOk=()=>['rln','rlno','rlw','rlsw','rlby'].every(id=>L(id));
function decideMoves(st,log){const bl=st.bl,b2=st.bl2,l3=st.l3;
  // Relegation
  S.leagues.forEach(l=>{if(!l.tgt&&!l.foreign)l.tgt=l.teams.length});
  const move={}; // id -> ziel-liga-id
  const DL=deLevels(); const lvF=id=>move[id]?L(move[id]).level:DL.lv[id];
  const okAt=(id,lv)=>lv>=resMinLevel(T(id).name,DL.byName,lvF);
  // nur 1. und 2. Liga im Spiel (Excel-Modus): Auf-/Abstieg und Relegation zwischen beiden, die 2. Liga hat nach unten keinen Abstieg
  if(bl&&b2&&!(l3&&rlsOk())){
  const r1=twoLeg(b2[2],bl[15]); log.push('Relegation BL: '+r1.txt);
  [bl[16],bl[17]].forEach(id=>move[id]='bl2'); [b2[0],b2[1]].forEach(id=>move[id]='bl');
  if(r1.w===b2[2]){move[b2[2]]='bl';move[bl[15]]='bl2'}
  if(l3){ // 3. Liga ohne Regionalligen: Auf-/Abstieg und Relegation mit der 2. Liga, nach unten kein Abstieg
    const l3ok=l3.filter(id=>okAt(id,2)&&!isRes(T(id).name));
    if(l3ok.length>=3){const r2=twoLeg(l3ok[2],b2[15]); log.push('Relegation 2. BL: '+r2.txt);
      [b2[16],b2[17]].forEach(id=>move[id]='l3'); l3ok.slice(0,2).forEach(id=>move[id]='bl2');
      if(r2.w!==b2[15]){move[r2.w]='bl2';move[b2[15]]='l3'}}
    // einzelne Regionalligen schon im Spiel: deren Meister steigt auf, dafür steigt je ein Drittligist ab
    // (der am schlechtesten platzierte aus dieser Region unter den letzten vier, sonst der Letzte)
    ['rln','rlno','rlw','rlsw','rlby'].filter(id=>st[id]).forEach(id=>{
      const ch=st[id].find(t=>!move[t]&&okAt(t,3));if(!ch)return;
      const cand=l3.slice(-4).reverse().filter(t=>!move[t]);const reg=t=>REGION[T(t).vb]||'rlw';const dn=cand.find(t=>reg(t)===id)||cand.find(t=>!st[reg(t)])||cand[0];if(!dn)return;
      move[ch]='l3';move[dn]=id;log.push(`Aufstieg in die 3. Liga: ${T(ch).name} (Meister ${L(id).name})`);log.push(`Abstieg aus der 3. Liga: ${T(dn).name} → ${L(id).name}`)});
  }
  }
  if(bl&&b2&&l3&&rlsOk()){
  const r1=twoLeg(b2[2],bl[15]); log.push('Relegation BL: '+r1.txt);
  [bl[16],bl[17]].forEach(id=>move[id]='bl2'); [b2[0],b2[1]].forEach(id=>move[id]='bl');
  if(r1.w===b2[2]){move[b2[2]]='bl';move[bl[15]]='bl2'}
  const l3ok=l3.filter(id=>okAt(id,2)&&!isRes(T(id).name));
  const r2=twoLeg(l3ok[2],b2[15]); log.push('Relegation 2. BL: '+r2.txt);
  const l3up=l3ok.slice(0,2);
  [b2[16],b2[17]].forEach(id=>move[id]='l3'); l3up.forEach(id=>move[id]='bl2');
  if(r2.w!==b2[15]){move[r2.w]='bl2';move[b2[15]]='l3'}
  const l3down=l3.slice(-4).filter(id=>!move[id]);
  l3down.forEach(id=>move[id]=REGION[T(id).vb]||'rlw');
  // Regionalliga-Meister: 3 direkt, 2 in Aufstiegsspielen
  const rls=['rln','rlno','rlw','rlsw','rlby'];
  const ch=rls.map(id=>{const t=table(L(id)).filter(r=>!move[r.id]&&okAt(r.id,3));const c=t[0];if(!c)return null;
    if(c.id!==table(L(id))[0].id)log.push(`${L(id).name}: ${T(table(L(id))[0].id).name} darf als Zweitvertretung nicht aufsteigen – ${T(c.id).name} rückt nach`);
    return{id:c.id,ppg:c.p/Math.max(1,c.sp),lg:id}}).filter(Boolean).sort((a,b)=>b.ppg-a.ppg);
  ch.slice(0,3).forEach(c=>{move[c.id]='l3';log.push(`Aufstieg in die 3. Liga: ${T(c.id).name}`)});
  if(ch[4]){const r3=twoLeg(ch[4].id,ch[3].id); move[r3.w]='l3'; log.push('Aufstiegsspiele 3. Liga: '+r3.txt)} else if(ch[3]) move[ch[3].id]='l3';
  }
  // Oberliga-Meister in die Regionalliga
  const ob=S.leagues.filter(l=>l.level===5);
  const nordRunde=[];
  // Übergang (nicht alle Oberligen im Spiel): Aufstieg nur, wenn die Regionalliga Platz hat oder unten ein Absteiger mit passender Oberliga steht
  const rlRoom=id=>{if(!S.only||!L(id))return true;if(L(id).teams.length<18)return true;return (st[id]||[]).slice(-4).some(t=>S.leagues.some(l=>l.level===5&&(l.vbs||[l.vb]).includes(T(t).vb)))};
  ob.forEach(l=>{const c=st[l.id].find(id=>!move[id]&&okAt(id,4));if(!c)return;if(!rlRoom(REGION[l.vb]||'rlw')){log.push(`${l.name}: Meister ${T(c).name} bleibt – in der ${L(REGION[l.vb]||'rlw').name} ist kein Platz frei, solange nicht alle Oberligen der Staffel im Spiel sind`);return}if(c!==st[l.id][0])log.push(`${l.name}: ${T(st[l.id][0]).name} darf als Zweitvertretung nicht aufsteigen`);
    // Regionalliga Nord: Meister aus Hamburg, Schleswig-Holstein und Bremen spielen eine Aufstiegsrunde
    if(['HH','SH','HB'].includes(l.vb)&&(REGION[l.vb]==='rln')){nordRunde.push(c);return}
    move[c]=REGION[l.vb]||'rlw';log.push(`Aufstieg in die ${L(move[c]).name}: ${T(c).name}`)});
  if(nordRunde.length===1){move[nordRunde[0]]='rln';log.push(`Aufstieg in die Regionalliga Nord: ${T(nordRunde[0]).name}`)}
  else if(nordRunde.length>1){const pts={},gd={};nordRunde.forEach(id=>{pts[id]=0;gd[id]=0});const res=[];
    for(let i=0;i<nordRunde.length;i++)for(let j=i+1;j<nordRunde.length;j++){const a=nordRunde[i],b=nordRunde[j];const [x,y]=play(a,b,true);res.push(`${T(a).name} – ${T(b).name} ${x}:${y}`);
      gd[a]+=x-y;gd[b]+=y-x;if(x>y)pts[a]+=3;else if(y>x)pts[b]+=3;else{pts[a]++;pts[b]++}}
    const ord=nordRunde.slice().sort((a,b)=>pts[b]-pts[a]||gd[b]-gd[a]||Math.random()-.5),n=nordRunde.length>=3?2:1;
    log.push(`Aufstiegsrunde Regionalliga Nord: ${res.join(', ')}`);
    ord.forEach((id,i)=>{if(i<n){move[id]='rln';log.push(`Aufstieg in die Regionalliga Nord: ${T(id).name} (Aufstiegsrunde, ${pts[id]} Punkte)`)}else log.push(`Aufstiegsrunde Regionalliga Nord: ${T(id).name} scheitert (${pts[id]} Punkte)`)})}
  // Amateurligen: Meister tauscht mit Letztem der nächsthöheren Liga im Verband
  const ams=S.leagues.filter(l=>l.level>=6).sort((a,b)=>a.level-b.level);
  const downIdx={},relGrp={};
  for(const d of ams){
    const ups=S.leagues.filter(u=>u.level===d.level-1&&(u.vbs||[u.vb]).includes(d.vb)&&u.level>=5);
    if(!ups.length) continue;
    const upName=d.up||(PRESETS.find(p=>p.name===d.name)||{}).up;
    const u=ups.find(x=>upName&&x.name===upName)||ups.find(x=>x.kreis&&x.kreis===d.kreis)||ups[0];
    const champ=st[d.id].find(id=>!move[id]&&okAt(id,u.level)); if(!champ) continue;
    if(champ!==st[d.id].find(id=>!move[id]))log.push(`${d.name}: ${T(st[d.id].find(id=>!move[id])).name} darf als Zweitvertretung nicht aufsteigen`);
    downIdx[u.id]=(downIdx[u.id]||0)+1;
    let last=st[u.id].filter(id=>!move[id]).slice(-1)[0];
    if((u.vbs||[]).length>1){const pool=st[u.id].filter(id=>!move[id]),same=pool.filter(id=>T(id).vb===d.vb),c=same[same.length-1];if(c&&pool.indexOf(c)>=pool.length-4)last=c}
    move[champ]=u.id; if(last){move[last]=d.id;(relGrp[u.id]=relGrp[u.id]||[]).push({d,last})}
    log.push(`${d.name}: ${T(champ).name} steigt auf in ${u.name}${last?', '+T(last).name+' steigt ab':''}`);
    // ab Kreisliga abwärts: Vizemeister spielt Relegation gegen den Vorletzten (max. ¼ der Liga steigt ab)
    if(d.level>=8&&downIdx[u.id]<Math.max(2,Math.round((u.tgt||u.teams.length)/4))){
      const vize=st[d.id].find(id=>!move[id]&&okAt(id,u.level)),opp=st[u.id].filter(id=>!move[id]).slice(-1)[0];
      if(vize&&opp){const r=twoLeg(vize,opp);log.push(`Relegation ${u.name}/${d.name}: ${r.txt}`);
        if(r.w===vize){downIdx[u.id]++;move[vize]=u.id;move[opp]=d.id;(relGrp[u.id]=relGrp[u.id]||[]).push({d,last:opp});log.push(`${d.name}: ${T(vize).name} steigt über die Relegation auf, ${T(opp).name} steigt ab`)}}
    }
  }
  // Absteiger in die Heimatliga (dort, wo sie herkamen)
  const homes=homeLeagues;
  for(const g of Object.values(relGrp)){ if(g.length<2) continue;
    const free=g.map(x=>x.d), lasts=g.map(x=>x.last), out=new Map();
    for(const id of lasts){const h=homes(id);const i=free.findIndex(d=>h.includes(d.name));if(i>=0){out.set(id,free[i]);free.splice(i,1)}}
    // ohne bekannte Heimat: per Ortsname der passenden Zubringer-Liga zuordnen (z. B. Haßfurt → Kreisliga Schweinfurt)
    for(const id of lasts){if(out.has(id))continue;let bi=0,bs=-1;free.forEach((d,i)=>{const sc=townScore(T(id).name,d)+(d.vb===T(id).vb?100:0);if(sc>bs){bs=sc;bi=i}});out.set(id,free.splice(bi,1)[0])}
    for(const [id,d] of out){move[id]=d.id;const line=log.findIndex(l=>l.endsWith(', '+T(id).name+' steigt ab'));if(line>=0)log[line]=log[line].replace(', '+T(id).name+' steigt ab',', '+T(id).name+' steigt ab → '+d.name)}
  }
  return move;
}
function newSeason(){Object.values(S.teams).forEach(t=>{if(t.lr){delete t.lr;delete t.lrS}}); // Saisonform gilt nur für die Saison mit echtem Stand

  {let g=0;while(!S.done&&g++<400)simDay()}
  recordSeason();try{achSeason()}catch(e){console.warn(e)}try{reviewSnap()}catch(e){console.warn(e)}try{devSeasonEnd()}catch(e){console.warn(e)}const oldSeason=S.season;
  const log=[];try{statsSeasonEnd(log)}catch(e){console.warn(e)}try{amSeasonEnd(log)}catch(e){console.warn(e)}const st={};S.leagues.forEach(l=>st[l.id]=table(l).map(r=>r.id));
  const bl=st.bl,b2=st.bl2,l3=st.l3;
  log.push(`Deutscher Meister: ${T(bl[0]).name}`);
  const insolvent=seasonFinances(st,log);
  for(const c of S.cups) if(c.type!=='kp'||true) {}
  const dfb=S.cups.find(c=>c.type==='dfb'); if(dfb) log.push(`DFB-Pokalsieger: ${T(dfb.winner).name}`);
  if(bl)S.scNext={m:bl[0],v:bl[1],p:dfb&&dfb.winner};if(S.sc&&S.sc.w)log.push(`Supercup-Sieger: ${T(S.sc.w).name}`);
  const move=decideMoves(st,log);const homes=homeLeagues;const DL=deLevels(),lvF=id=>move[id]?L(move[id]).level:DL.lv[id],okAt=(id,lv)=>lv>=resMinLevel(T(id).name,DL.byName,lvF);const rls=['rln','rlno','rlw','rlsw','rlby'].filter(id=>L(id));
  S.relLast=S.rel&&S.rel.season===S.season?S.rel:null;S.rel=null;
  // Bewegungen anwenden
  const lvOld={};S.leagues.forEach(l=>l.teams.forEach(id=>lvOld[id]=l.level));
  for(const [id,to] of Object.entries(move)){
    const fromLg=S.leagues.find(l=>l.teams.includes(id)||l.teams.includes(+id));
    if(fromLg&&L(to)&&L(to).level<fromLg.level&&fromLg.level>=5){const t=T(id);t.from=[fromLg.name,...homes(id).filter(n=>n!==fromLg.name)].slice(0,4)}
    S.leagues.forEach(l=>l.teams=l.teams.filter(x=>x!==id));
    L(to).teams.push(id);
  }
  // Regionalligen auf Sollgröße bringen
  for(const id of rls){
    const lg=L(id),target=18;
    // Absteiger kommen nur aus dem alten Bestand, nach Abschlusstabelle
    const order=st[id].filter(x=>lg.teams.includes(x));
    if(lg.teams.length<target) log.push(`${lg.name} spielt mit ${lg.teams.length} Teams – importiere eine Oberliga der Region, damit Aufsteiger nachrücken`);
    while(lg.teams.length>target){
      // Absteiger: unter den letzten vier der am schlechtesten platzierte, für den es eine Oberliga im Spiel gibt (nie ins Nichts)
      const ocands=t=>S.leagues.filter(l=>l.level===5&&(l.vbs||[l.vb]).includes(T(t).vb));
      const zone=order.filter(x=>lg.teams.includes(x)).slice(-4).reverse(),victim=zone.find(x=>ocands(x).length&&x!==S.fav);
      if(!victim){log.push(`${lg.name} spielt mit ${lg.teams.length} Teams – ohne passende Oberliga im Spiel steigt niemand ab`);break}
      const cands=ocands(victim),hl=homeLeagues(victim);
      lg.teams=lg.teams.filter(x=>x!==victim);
      const dest=cands.find(l=>hl.includes(l.name))||cands.sort((a,b)=>a.teams.length-b.teams.length)[0];
      if(dest){dest.teams.push(victim);log.push(`Abstieg aus der ${lg.name}: ${T(victim).name} → ${dest.name}`)}
      else log.push(`Abstieg aus der ${lg.name}: ${T(victim).name} (in die Oberliga, nicht eingetragen)`);
    }
  }
  // Oberligen auf Sollgröße: überzählige Schlusslichter steigen in die Verbandsliga ihres Verbands ab
  for(const ol of S.leagues.filter(l=>l.level===5&&!l.foreign&&l.size)){
    const order=(st[ol.id]||[]).filter(x=>ol.teams.includes(x));let g=0;
    while(ol.teams.length>ol.size&&g++<8){
      const victim=order.slice().reverse().find(x=>ol.teams.includes(x)&&S.leagues.some(l=>l.level===6&&!l.foreign&&(l.vbs||[l.vb]).includes(T(x).vb)));if(!victim)break;
      const vl=S.leagues.filter(l=>l.level===6&&!l.foreign&&(l.vbs||[l.vb]).includes(T(victim).vb)),hl=homeLeagues(victim);
      const dest=vl.find(l=>hl.includes(l.name))||vl.sort((a,b)=>a.teams.length-b.teams.length)[0];
      ol.teams=ol.teams.filter(x=>x!==victim);dest.teams.push(victim);order.splice(order.indexOf(victim),1);log.push(`Abstieg aus der ${ol.name}: ${T(victim).name} → ${dest.name}`)}
    // ohne Verbandsliga im Spiel: höchstens 2 Teams über Sollgröße, die übrigen Schlusslichter steigen in die (nicht gespielte) Landesliga ab
    g=0;while(!S.only&&ol.teams.length>ol.size+2&&g++<8){const victim=order.slice().reverse().find(x=>ol.teams.includes(x)&&x!==S.fav);if(!victim)break;
      ol.teams=ol.teams.filter(x=>x!==victim);order.splice(order.indexOf(victim),1);log.push(`Abstieg aus der ${ol.name}: ${T(victim).name} (in die Landesliga, nicht eingetragen)`)}
    // zu klein: zusätzliche Aufsteiger aus den Verbandsligen (nach Abschlusstabelle)
    g=0;while(ol.teams.length<ol.size&&g++<6){const feeders=S.leagues.filter(l=>l.level===6&&!l.foreign&&(l.up===ol.name||(PRESETS.find(p=>p.name===l.name)||{}).up===ol.name));
      let best=null;for(const f of feeders){const c=(st[f.id]||[]).find(x=>f.teams.includes(x)&&okAt(x,5));if(c&&(!best||table(f).findIndex(r=>r.id===c)<best.i))best={id:c,f,i:table(f).findIndex(r=>r.id===c)}}
      if(!best)break;best.f.teams=best.f.teams.filter(x=>x!==best.id);ol.teams.push(best.id);log.push(`${ol.name}: ${T(best.id).name} rückt zusätzlich aus der ${best.f.name} nach`)}
  }
  enforceReserves(st,log);
  // zufällige Vereinsgründungen und -auflösungen sind abgeschaltet – die Ligenlandschaft bleibt stabil (eigene Vereinsgründung im Menü gibt es weiter)
  balanceAmateur(st,log);
  applyInsolvency(insolvent,st,log);
  contractsSeason(log,lvOld);
  try{careerSeasonEnd(st,log)}catch(e){console.warn(e)}
  // Stärke anpassen
  S.leagues.forEach(l=>l.teams.forEach(id=>{
    const t=T(id),o=lvOld[id]||l.level;
    if(o>l.level) t.r+=2.5; else if(o<l.level) t.r-=2.5;
    t.r=+(t.r+(Math.random()*3-1.5)).toFixed(1);
  }));
  // Landespokalsieger qualifizieren sich für den DFB-Pokal
  S.kpWinners={};S.cups.filter(c=>c.type==='kp'&&c.winner).forEach(c=>{S.kpWinners[c.vb+'|'+c.kreis]=c.winner});
  S.pokalWinners={};S.cups.filter(c=>c.type==='lp'&&c.winner).forEach(c=>{S.pokalWinners[c.vb]=c.winner;log.push(`${c.name}: ${T(c.winner).name} (DFB-Pokal-Teilnehmer)`)});
  S.lastL3=st.l3;
  if(S.fav&&T(S.fav)&&FZ(S.fav)&&FZ(S.fav).h[0]){const h=FZ(S.fav).h[0];log.push(`${T(S.fav).name}: Umsatz ${money(h[1])}, Ergebnis ${h[3]>=0?'+':'−'}${money(Math.abs(h[3]))}, Kontostand ${h[4]<0?'−':''}${money(Math.abs(h[4]))}${h[5]?`, Schulden ${money(h[5])}`:''}`)}
  developSquads();
  if(S.fav&&T(S.fav)&&(S.acad||isCareer()))academyIntake(log);
  (S.pool||[]).forEach(id=>{const t=T(id);if(t&&t.bud!=null)t.bud=Math.min(4e8,t.bud+2e7)});
  S.offers=[];
  S.euroQual=euroQualify(st);
  (S.euro||[]).filter(e=>e.winner).forEach(e=>log.push(`${e.name}-Sieger: ${T(e.winner).name}`));
  S.leagues.filter(l=>l.foreign).forEach(l=>log.push(`${l.title}: ${T(st[l.id][0]).name}`));
  S.pool&&S.pool.forEach(id=>{const t=T(id);t.r=+(t.r+(Math.random()*3-1.5)).toFixed(1)});
  S.log.unshift({season:S.season,lines:log});if(S.log.length>60)S.log.length=60;
  {const fn=S.fav&&T(S.fav)?T(S.fav).name:null;S.log.forEach((e,i)=>{if(i<8||e.trim)return;e.lines=e.lines.filter(l=>(fn&&l.includes(fn))||/Bundesliga|3\. Liga|Regionalliga|Meister|Pokal|Torschützenkönig|Insolvenz/.test(l)).slice(0,80);e.trim=1})}
  markMoves(oldSeason);
  try{archiveSeason(oldSeason,log)}catch(e){console.warn(e)}
  try{pruneSquads()}catch(e){console.warn(e)}
  try{newsSeason(st,oldSeason)}catch(e){}
  S.season++;
  startSeason();
  if(isCareer()&&S.career.club)setGoal();
  try{fillSquads()}catch(e){console.warn(e)}
  transferDay(140);
  view={tab:'season',id:null};
}

// Ligagrößen in den Amateurklassen stabil halten (Sollgröße = Größe beim Anlegen)
function balanceAmateur(st,log){
  const feed=u=>S.leagues.filter(d=>!d.foreign&&d.level===u.level+1&&(d.up||(PRESETS.find(p=>p.name===d.name)||{}).up)===u.name);
  const {lv,byName}=deLevels();const ok=(id,l)=>l>=resMinLevel(T(id).name,byName,y=>lv[y]);
  const ord=l=>(st[l.id]||[]).filter(x=>l.teams.includes(x)).concat(l.teams.filter(x=>!(st[l.id]||[]).includes(x)));
  const ams=S.leagues.filter(l=>!l.foreign&&l.level>=6&&l.tgt).sort((a,b)=>a.level-b.level);
  for(const l of ams){let g=0;
    // zu groß: Schlusslichter in die kleinste Unterliga, sonst in eine kleinere Nachbarliga im Kreis
    while(l.teams.length>l.tgt+1&&g++<8){
      const subs=feed(l).sort((a,b)=>(a.teams.length-a.tgt)-(b.teams.length-b.tgt));
      const sib=S.leagues.filter(x=>x!==l&&!x.foreign&&x.level===l.level&&x.vb===l.vb&&x.kreis===l.kreis&&x.tgt&&x.teams.length<x.tgt).sort((a,b)=>(a.teams.length-a.tgt)-(b.teams.length-b.tgt));
      const v=ord(l).filter(x=>x!==S.fav).pop();if(!v)break;
      const dest=subs[0]||sib[0];if(!dest)break;
      l.teams=l.teams.filter(x=>x!==v);dest.teams.push(v);lv[v]=dest.level;
      log.push(dest.level>l.level?`${l.name} zu groß: ${T(v).name} steigt zusätzlich ab → ${dest.name}`:`Umgruppierung: ${T(v).name} wechselt von der ${l.name} in die ${dest.name}`)}
    // zu klein: beste Nicht-Aufsteiger der Unterligen rücken nach, sonst aus einer vollen Nachbarliga
    g=0;while(l.teams.length<l.tgt-1&&g++<8){
      let best=null;for(const f of feed(l)){if(f.teams.length<=Math.max(6,f.tgt-2))continue;const c=ord(f).find(x=>ok(x,l.level));if(!c)continue;const i=ord(f).indexOf(c);if(!best||i<best.i)best={id:c,f,i}}
      if(best){best.f.teams=best.f.teams.filter(x=>x!==best.id);l.teams.push(best.id);lv[best.id]=l.level;log.push(`${l.name}: ${T(best.id).name} rückt aus der ${best.f.name} nach`);continue}
      const sib=S.leagues.filter(x=>x!==l&&!x.foreign&&x.level===l.level&&x.vb===l.vb&&x.kreis===l.kreis&&x.tgt&&x.teams.length>x.tgt).sort((a,b)=>(b.teams.length-b.tgt)-(a.teams.length-a.tgt))[0];
      if(!sib)break;const v=ord(sib).filter(x=>x!==S.fav).pop();if(!v)break;
      sib.teams=sib.teams.filter(x=>x!==v);l.teams.push(v);log.push(`Umgruppierung: ${T(v).name} wechselt von der ${sib.name} in die ${l.name}`)}
  }
}

const TOWN_STOP=new Set(['Blau','Weiß','Weiss','Grün','Gelb','Roter','Rote','Stern','Schwarz','Gold','Glück','Fortschritt','Wacker','Germ','Empor','Spg.','Kickers','Preussen','Preußen','Arminia','Aufbau','Rotation','Teutonia','Saxonia','Allemannia','Askania','Edelweiß','Handwerk','Medizin','Heide','Tura','Rasen','Sportring','Spora','TSV','FC','SC','SG','VfB','VfL','VfR','TuS','TSG','FSV','SpVgg','DJK','ASV','ESV','BSV','SSV','TV','FV','SpFr','Sportfreunde','Eintracht','Germania','Concordia','Viktoria','Union','Borussia','Fortuna','Rot-Weiß','Blau-Weiß','Grün-Weiß','Schwarz-Weiß','Empor','Traktor','Turbine','Dynamo','Lok','Motor','Stahl','Chemie','Einheit','Kickers','Sport','Verein','Club','e.V.','II','III','IV','1.','SpG','JSG','Spvgg','SuS','TuRa','TSC','FSG','SVG','SKV','SG.','am','an','der','die','im','in','b.','a.','bei','und','St.']);
function townTokens(n){return n.replace(/[()]/g,' ').split(/[\s/\-]+/).filter(w=>w.length>=4&&!TOWN_STOP.has(w)&&!/^\d/.test(w))}
function townScore(name,d){const tk=townTokens(name);if(!tk.length)return 0;let sc=0;const dn=(d.name+' '+(d.kreis||'')).toLowerCase();
  const upOf_=l=>l.up||(PRESETS.find(p=>p.name===l.name)||{}).up;let lv=[d],all=[...d.teams];for(let k=0;k<3;k++){const nm=new Set(lv.map(l=>l.name));lv=S.leagues.filter(l=>!l.foreign&&nm.has(upOf_(l)));lv.forEach(l=>all.push(...l.teams))}
  for(const w of tk){const lw=w.toLowerCase();if(dn.includes(lw))sc+=5;for(const id of all){const t=T(id);if(t&&t.name.toLowerCase().includes(lw))sc+=d.teams.includes(id)?1:.5}}
  // gemeinsame Ortsteile im Kreis (Nachbarorte teilen oft Namensbestandteile wie „Bad“, „Neu“…) bewusst ignoriert
  return sc}
