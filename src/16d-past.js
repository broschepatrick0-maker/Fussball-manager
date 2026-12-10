// Vergangenheit: echte Wettbewerbe vor 2026/27 aus der Vergangenheits-Excel (PAST in 03d-past.js)
function pastTeam(n){if(!n)return '';const t=teamByName(pastName(n));if(!t)return esc(n);return pastName(n)===n?tl(t.id):`<button class="tlink" data-act="club:${t.id}" title="heute: ${esc(t.name)}">${hasCrest(t.id)?crestMini(t.id):''}${esc(n)}</button>`}
function pastSeasons(lg){
  const set=new Set();PAST.tab.forEach(r=>{if(r[0]===lg)set.add(r[1])});
  if(/Meisterschaft/.test(lg)){PAST.meister.forEach(r=>set.add(r[0]));PAST.end.forEach(r=>set.add(r[0]))}
  return [...set].sort((a,b)=>((pastKey(a)||{}).s||0)-((pastKey(b)||{}).s||0));
}
function pastLbl(t){const k=pastKey(t);return k?titleLbl(k.s,k.cal):esc(t)}
function renderPast(){
  if(typeof PAST==='undefined'||!PAST.ligen.length)return `<div class="card"><h2>Vergangenheit</h2><div class="empty">Noch keine Daten importiert.</div></div>`;
  const ligen=PAST.ligen.slice().sort((a,b)=>(a[1]||9)-(b[1]||9)||((pastKey(a[2])||{}).s||0)-((pastKey(b[2])||{}).s||0));
  const lg=ligen.some(l=>l[0]===view.pastLg)?view.pastLg:ligen[0][0],L_=ligen.find(l=>l[0]===lg);
  const ss=pastSeasons(lg),se=ss.includes(view.pastS)?view.pastS:ss[ss.length-1];
  const mode=view.pastMode==='season'?'season':'info';
  const k=pastKey(se)||{},pre=mode==='info'?((pastKey(L_[2])||{}).s??2000)<1963:k.s!=null&&k.s<1963;
  const logo=pre?`<img class="lglogo" src="${DFB_LOGO_ALT}" alt="">`:'';
  const opts=ligen.map(l=>`<option value="${esc(l[0])}"${l[0]===lg?' selected':''}>${esc(l[0])}</option>`).join('');
  const sopts=ss.map(s=>`<option value="${esc(s)}"${s===se?' selected':''}>${pastLbl(s)}</option>`).join('');
  let body='';
  if(mode==='info'){body=pastInfoHTML(lg,L_,ss)}else{
  // Meister-Karte (Endrunden-Zeit)
  const m=PAST.meister.find(r=>r[0]===se&&/Meisterschaft/.test(lg));
  if(m){const img=pastNone(m[1])?'':k.s<=1943?VIKTORIA_IMG:TROPHY_IMG['Deutscher Meister'];
    body+=`<div class="pastm">${img?`<img src="${img}" alt="">`:''}<div><div class="meta">Deutscher Meister ${pastLbl(se)}</div><h3>${pastNone(m[1])?'Kein Meister':pastTeam(m[1])}</h3>
    ${m[2]?`<div class="meta">Trainer: ${esc(m[2])}</div>`:''}${m[3]?`<div>Endspiel gegen ${pastTeam(m[3])}${m[4]?` <b>${esc(m[4])}</b>`:''}</div>`:''}${m[5]?`<div class="meta">${esc(m[5])}</div>`:''}</div></div>`}
  // Tabellen (Abschluss- oder Gruppentabellen); Gruppe aus dem Anfang der Bemerkung ("Gruppe A – …")
  const allRows=PAST.tab.filter(r=>r[0]===lg&&r[1]===se);
  const grp=r=>((r[12]||'').match(/^Gruppe\s+[A-Za-z0-9]+/)||[''])[0];
  const tabHTML=rows=>{rows=rows.slice().sort((a,b)=>(a[2]||99)-(b[2]||99));const has=i=>rows.some(r=>r[i]!=null);const bem=r=>{const g=grp(r);return (r[12]||'').slice(g.length).replace(/^\s*[–-]\s*/,'')};
    return `<div class="scroll" style="margin-top:8px"><table class="lt"><thead><tr><th class="l">Pl.</th><th class="l">Verein</th>${has(4)?'<th>Sp</th>':''}${has(5)?'<th>S</th><th>U</th><th>N</th>':''}${has(8)?'<th>Tore</th><th>Diff</th>':''}<th>Pkt</th><th class="l"></th></tr></thead><tbody>
    ${rows.map(r=>`<tr${/sieger|meister|halbfinale|finale/i.test(bem(r))?' class="z-up"':''}><td class="pos l">${r[2]??''}</td><td class="team">${pastTeam(r[3])}</td>${has(4)?`<td>${r[4]??''}</td>`:''}${has(5)?`<td>${r[5]??''}</td><td>${r[6]??''}</td><td>${r[7]??''}</td>`:''}${has(8)?`<td>${r[8]??''}:${r[9]??''}</td><td>${r[8]!=null&&r[9]!=null?(r[8]-r[9]>0?'+':'')+(r[8]-r[9]):''}</td>`:''}<td><b>${r[10]??''}</b>${r[11]!=null?':'+r[11]:''}</td><td class="l meta">${esc(bem(r))}</td></tr>`).join('')}</tbody></table></div>`};
  const used=new Set();
  // Endrunde: Spiele nach Runden; bei Gruppen erst die Tabelle, dann die Spiele
  const games=PAST.end.filter(r=>r[0]===se&&/Meisterschaft/.test(lg));
  const gameRow=g=>`<div class="pastg"><span class="meta">${esc(g[2])}</span><span class="h">${pastTeam(g[3])}</span><b>${g[5]!=null&&g[6]!=null?g[5]+':'+g[6]:'–:–'}</b><span class="a">${pastTeam(g[4])}</span>${g[7]?`<span class="meta nb">${esc(g[7])}</span>`:''}</div>`;
  if(games.length){let rounds=[...new Set(games.map(g=>g[1]))];
    // Gruppen (Gruppe A, B1 …) zusammen und alphabetisch an der Stelle der ersten Gruppe, sonst chronologisch
    const isG=r=>/^Gruppe\s/.test(r),gs=rounds.filter(isG).sort((a,b)=>a.localeCompare(b,'de',{numeric:true})),fi=rounds.findIndex(isG);
    if(fi>=0){const rest=rounds.filter(r=>!isG(r));rounds=[...rest.slice(0,fi),...gs,...rest.slice(fi)]}
    body+=rounds.map(r=>{const gr=allRows.filter(x=>grp(x)===r);gr.forEach(x=>used.add(x));
      return `<h3 class="ct" style="margin-top:14px">${esc(r)}</h3>${gr.length?tabHTML(gr):''}<div class="matches"${gr.length?' style="margin-top:6px"':''}>${games.filter(g=>g[1]===r).map(gameRow).join('')}</div>`}).join('')}
  // übrige Tabellen (Abschlusstabelle einer Liga oder Gruppen ohne Spiele)
  const rest=allRows.filter(x=>!used.has(x));
  if(rest.length){const gs=[...new Set(rest.map(grp))];body+=gs.map(g=>(g?`<h3 class="ct" style="margin-top:14px">${esc(g)}</h3>`:'')+tabHTML(rest.filter(x=>grp(x)===g))).join('')}
  if(!body)body='<div class="empty">Für diese Saison sind noch keine Daten eingetragen.</div>';}
  // Meisterliste
  const ml=mode==='season'&&/Meisterschaft/.test(lg)&&PAST.meister.length>1?`<div class="card"><h3 class="ct">Alle Meister</h3><ol class="rank pastml">${PAST.meister.map(r=>`<li><span class="rk">${pastLbl(r[0])}</span>${pastNone(r[1])?'<span class="meta">kein Meister</span>':pastTeam(r[1])}${r[2]?` <small class="meta">${esc(r[2])}</small>`:''}</li>`).join('')}</ol></div>`:'';
  return `<div class="card"><div class="hd"><div><div class="meta">${L_[1]?L_[1]+'. Spielklasse · ':''}${esc(L_[4]||'')} · ${esc(L_[2])}${L_[3]?'–'+esc(L_[3]):''}</div><h2 class="lgt">${logo}${esc(lg)}</h2></div></div>
  <div class="pastsel"><label class="meta">Wettbewerb<select id="pastLg" class="search">${opts}</select></label><label class="meta">Saison<select id="pastS" class="search"><option value="">– Überblick –</option>${sopts.replace(mode==='info'?' selected':'\u0000','')}</select></label></div>
  <div class="seg" role="tablist"><button class="${mode==='info'?'on':''}" data-act="pastm:info">Überblick &amp; Statistik</button><button class="${mode==='season'?'on':''}" data-act="pastm:season">Saison ${pastLbl(se)}</button></div>
  ${body}</div>${ml}`;
}

// Überblick eines Vergangenheits-Wettbewerbs: Fakten + Bestenlisten aus den Daten berechnet
const PAST_FAKTEN={'Deutsche Meisterschaft (Endrunde)':[
  'Der Deutsche Fußball-Bund wurde am 28. Januar 1900 in Leipzig gegründet; 1903 spielte er zum ersten Mal einen Deutschen Meister aus.',
  'Eine deutschlandweite Liga gab es bis 1963 nicht. Gespielt wurde in regionalen Ligen und Verbänden; deren Meister (später auch weitere Platzierte) qualifizierten sich für die Endrunde.',
  'Die Endrunde wurde lange im K.-o.-System ausgetragen – ein verlorenes Spiel bedeutete das Aus. Unentschieden wurden verlängert und bei Bedarf wiederholt.',
  'Erst mit der Bundesliga ab 1963/64 wird der Meister in einer gemeinsamen Liga im Ligasystem ermittelt.']};
function pastKey2(n){return pastName(n)}
function pastClub(key,shown){const t=teamByName(key);return t?(shown&&shown!==t.name?`<button class="tlink" data-act="club:${t.id}" title="heute: ${esc(t.name)}">${hasCrest(t.id)?crestMini(t.id):''}${esc(shown)}</button>`:tl(t.id)):esc(shown||key)}
function pastInfoHTML(lg,L_,ss){
  const isM=/Meisterschaft/.test(lg),games=isM?PAST.end:[],ms=isM?PAST.meister:[];
  const won=ms.filter(m=>!pastNone(m[1])),none=ms.filter(m=>pastNone(m[1]));
  const played=games.filter(g=>g[5]!=null&&g[6]!=null);const goals=played.reduce((a,g)=>a+g[5]+g[6],0);
  const last={};const seen=n=>{last[pastKey2(n)]=n};
  // Bestenlisten
  const cnt={};won.forEach(m=>{const k=pastKey2(m[1]);seen(m[1]);(cnt[k]||(cnt[k]=[])).push(m[0])});
  const fin={};const finS={};games.filter(g=>/^Finale/.test(g[1])).forEach(g=>[g[3],g[4]].forEach(n=>{const k=pastKey2(n);seen(n);const key=k+'|'+g[0];if(finS[key])return;finS[key]=1;fin[k]=(fin[k]||0)+1}));
  const et={};played.forEach(g=>{[[g[3],g[5],g[6]],[g[4],g[6],g[5]]].forEach(([n,a,b])=>{const k=pastKey2(n);seen(n);const e=et[k]||(et[k]={sp:0,s:0,u:0,n:0,tf:0,tg:0});e.sp++;e.tf+=a;e.tg+=b;if(a>b)e.s++;else if(a===b)e.u++;else e.n++})});
  const teil={};games.forEach(g=>[g[3],g[4]].forEach(n=>{const k=pastKey2(n);(teil[k]||(teil[k]=new Set())).add(g[0])}));
  const big=played.slice().sort((a,b)=>Math.abs(b[5]-b[6])-Math.abs(a[5]-a[6])||(b[5]+b[6])-(a[5]+a[6]))[0];
  const most=played.slice().sort((a,b)=>(b[5]+b[6])-(a[5]+a[6]))[0];
  const gline=g=>g?`${pastTeam(g[3])} <b>${g[5]}:${g[6]}</b> ${pastTeam(g[4])} <span class="meta">(${esc(g[1])}, ${pastLbl(g[0])})</span>`:'–';
  const rank=(title,arr,fmt)=>`<div class="card"><h3 class="ct">${title}</h3>${arr.length?`<ol class="rank">${arr.slice(0,10).map(([k,v],i)=>`<li><span class="rk">${i+1}</span>${pastClub(k,last[k])}<b>${fmt(v)}</b></li>`).join('')}</ol>`:'<div class="empty">–</div>'}</div>`;
  const meisterR=Object.entries(cnt).sort((a,b)=>b[1].length-a[1].length||a[1][0].localeCompare(b[1][0]));
  const finR=Object.entries(fin).sort((a,b)=>b[1]-a[1]);
  const teilR=Object.entries(teil).map(([k,v])=>[k,v.size]).sort((a,b)=>b[1]-a[1]);
  const etR=Object.entries(et).map(([k,e])=>[k,e]).sort((a,b)=>(2*b[1].s+b[1].u)-(2*a[1].s+a[1].u)||(b[1].tf-b[1].tg)-(a[1].tf-a[1].tg));
  const span=ss.length?`${pastLbl(ss[0])}–${pastLbl(ss[ss.length-1])}`:'';
  const fakten=[...(PAST_FAKTEN[lg]||[]),...(L_[6]?String(L_[6]).split(/\n+/):[])];
  const kpi=(v,l)=>`<div class="pkpi"><b>${v}</b><span>${l}</span></div>`;
  return `<div class="pinfo">${L_[5]?`<p class="note">${esc(L_[5])}</p>`:''}
  ${fakten.length?`<ul class="pfakt">${fakten.map(f=>`<li>${esc(f)}</li>`).join('')}</ul>`:''}
  <div class="pkpis">${kpi(span||'–','Eingetragen')}${isM?kpi(won.length,'Meister ermittelt')+kpi(none.length,'Jahre ohne Meister'):''}${games.length?kpi(played.length,'Spiele')+kpi(goals,'Tore')+kpi(played.length?(goals/played.length).toFixed(2).replace('.',','):'–','Tore pro Spiel'):''}</div>
  ${games.length?`<p><b>Höchster Sieg:</b> ${gline(big)}<br><b>Torreichstes Spiel:</b> ${gline(most)}</p>`:''}
  <p class="note">Die Zahlen werden aus den eingetragenen Daten berechnet und wachsen mit jeder neuen Saison mit. Historische Namen zählen beim heutigen Verein, wenn er zugeordnet ist.</p></div>
  <div class="halls">${isM?rank('Rekordmeister',meisterR,v=>v.length+'×'):''}${games.length?rank('Meiste Endspiele',finR,v=>v+'×')+rank('Meiste Endrunden-Teilnahmen',teilR,v=>v+'×'):''}</div>
  ${etR.length?`<h3 class="ct" style="margin-top:14px">Ewige Tabelle der Endrunde <span class="meta">(2 Punkte pro Sieg)</span></h3><div class="scroll"><table class="et"><thead><tr><th class="l">Pl.</th><th class="l">Verein</th><th>Sp</th><th>S</th><th>U</th><th>N</th><th>Tore</th><th>Diff</th><th>Pkt</th></tr></thead><tbody>${etR.map(([k,e],i)=>`<tr><td class="pos l">${i+1}</td><td class="team">${pastClub(k,last[k])}</td><td>${e.sp}</td><td>${e.s}</td><td>${e.u}</td><td>${e.n}</td><td>${e.tf}:${e.tg}</td><td>${e.tf-e.tg>0?'+':''}${e.tf-e.tg}</td><td class="pts">${2*e.s+e.u}</td></tr>`).join('')}</tbody></table></div>`:''}`;
}
