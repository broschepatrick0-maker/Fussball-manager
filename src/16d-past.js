// Vergangenheit: echte Wettbewerbe vor 2026/27 aus der Vergangenheits-Excel (PAST in 03d-past.js)
function pastTeam(n){if(!n)return '';const t=teamByName(pastName(n));if(!t)return esc(n);return pastName(n)===n?tl(t.id):`<button class="tlink" data-act="club:${t.id}" title="heute: ${esc(t.name)}">${hasCrest(t.id)?crestMini(t.id):''}${esc(n)}</button>`}
const PAST_DM='Deutsche Meisterschaft (Endrunde)';
// Verbandslogos für Wettbewerbe der Regionalverbände (Treffer über Region/Verband oder Namen)
const PAST_LOGOS=[{re:/VSFV|\bSFV\b|Süddeutsch/,img:'data:image/webp;base64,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'}];
function pastLogo(L){const hay=[L[0],L[4],L[8]].filter(Boolean).join(' ');const f=PAST_LOGOS.find(x=>x.re.test(hay));return f?f.img:null}
const pastArr=k=>(typeof PAST!=='undefined'&&PAST[k])||[];
// Art eines Wettbewerbs: dm = DM-Endrunde, cup = regionale Meisterschaft im Pokalmodus, liga = Liga mit Tabellen
function pastType(lg){return lg===PAST_DM?'dm':(pastArr('rend').some(r=>r[0]===lg)||pastArr('rm').some(r=>r[0]===lg))&&!PAST.tab.some(r=>r[0]===lg)?'cup':'liga'}
function pastEpoch(L){const e=L[7];if(e)return e;const n=L[0];return n===PAST_DM?'Deutsche Meisterschaft':/^Gauliga/.test(n)?'Gauligen 1933–1945':/^Oberliga/.test(n)?'Oberligen 1945–1963':/Meisterschaft/.test(n)?'Regionale Meisterschaften':'Weitere Ligen'}
// Teilwettbewerb (z. B. "Süddeutsche Meisterschaft – Gau Pfalz") gehört zum Wettbewerb vor dem Gedankenstrich
function pastParent(lg){const i=lg.indexOf(' – ');if(i<0)return null;const p=lg.slice(0,i);return PAST.ligen.some(l=>l[0]===p)||pastArr('rm').some(r=>r[0]===p)||pastArr('rend').some(r=>r[0]===p)?p:null}
function pastChildren(lg){return pastAllLigen(1).filter(l=>pastParent(l[0])===lg)}
function pastAllLigen(withKids){const L=PAST.ligen.slice(),have=new Set(L.map(l=>l[0]));
  [...PAST.tab.map(r=>r[0]),...pastArr('lsp').map(r=>r[0]),...pastArr('rend').map(r=>r[0]),...pastArr('rm').map(r=>r[0])].forEach(n=>{if(!have.has(n)){have.add(n);L.push([n,null,'','','','','',''])}});return withKids?L:L.filter(l=>!pastParent(l[0]))}
function pastSeasons(lg){
  const set=new Set();PAST.tab.forEach(r=>{if(r[0]===lg)set.add(r[1])});
  if(lg===PAST_DM){PAST.meister.forEach(r=>set.add(r[0]));PAST.end.forEach(r=>set.add(r[0]))}
  pastArr('lsp').forEach(r=>{if(r[0]===lg)set.add(r[1])});pastChildren(lg).forEach(c=>{PAST.tab.forEach(r=>{if(r[0]===c[0])set.add(r[1])});if(c[2])set.add(c[2])});pastArr('rend').forEach(r=>{if(r[0]===lg)set.add(r[1])});pastArr('rm').forEach(r=>{if(r[0]===lg)set.add(r[1])});
  return [...set].sort((a,b)=>((pastKey(a)||{}).s||0)-((pastKey(b)||{}).s||0));
}
function pastLbl(t){const k=pastKey(t);return k?titleLbl(k.s,k.cal):esc(t)}
function renderPast(){
  if(typeof PAST==='undefined'||!PAST.ligen.length)return `<div class="card"><h2>Vergangenheit</h2><div class="empty">Noch keine Daten importiert.</div></div>`;
  const EP=['Deutsche Meisterschaft','Regionale Meisterschaften','Verbandsligen bis 1933','Gauligen 1933–1945','Oberligen 1945–1963','DDR','Weitere Ligen'];
  const ligen=pastAllLigen().sort((a,b)=>{const ea=EP.indexOf(pastEpoch(a)),eb=EP.indexOf(pastEpoch(b));return (ea<0?99:ea)-(eb<0?99:eb)||(a[1]||9)-(b[1]||9)||a[0].localeCompare(b[0],'de')});
  const lg=ligen.some(l=>l[0]===view.pastLg)?view.pastLg:ligen[0][0],L_=ligen.find(l=>l[0]===lg);
  const ss=pastSeasons(lg),se=ss.includes(view.pastS)?view.pastS:ss[ss.length-1];
  const mode=view.pastMode==='season'?'season':'info';
  const k=pastKey(se)||{},pre=mode==='info'?((pastKey(L_[2])||{}).s??2000)<1963:k.s!=null&&k.s<1963;
  const vlogo=pastLogo(L_),logo=vlogo?`<img class="lglogo" src="${vlogo}" alt="">`:pre?`<img class="lglogo" src="${DFB_LOGO_ALT}" alt="">`:'';
  const opts=[...new Set(ligen.map(pastEpoch))].map(ep=>`<optgroup label="${esc(ep)}">${ligen.filter(l=>pastEpoch(l)===ep).map(l=>`<option value="${esc(l[0])}"${l[0]===lg?' selected':''}>${esc(l[0])}</option>`).join('')}</optgroup>`).join('');
  const typ=pastType(lg);
  const sopts=ss.map(s=>`<option value="${esc(s)}"${s===se?' selected':''}>${pastLbl(s)}</option>`).join('');
  let body='';
  if(mode==='info'){body=pastInfoHTML(lg,L_,ss)}else{
  // Meister-Karte (Endrunden-Zeit)
  const m=PAST.meister.find(r=>r[0]===se&&lg===PAST_DM);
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
  const games=PAST.end.filter(r=>r[0]===se&&lg===PAST_DM);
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
  if(lg!==PAST_DM){const pre=pastSeasonGen(lg,se,typ);body=pre.top+body+pre.bottom}
  if(!body)body='<div class="empty">Für diese Saison sind noch keine Daten eingetragen.</div>';}
  // Meisterliste
  const ml=mode==='season'&&lg===PAST_DM&&PAST.meister.length>1?`<div class="card"><h3 class="ct">Alle Meister</h3><ol class="rank pastml">${PAST.meister.map(r=>`<li><span class="rk">${pastLbl(r[0])}</span>${pastNone(r[1])?'<span class="meta">kein Meister</span>':pastTeam(r[1])}${r[2]?` <small class="meta">${esc(r[2])}</small>`:''}</li>`).join('')}</ol></div>`:'';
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
  if(lg!==PAST_DM)return pastInfoGen(lg,L_,ss);
  const isM=true,games=PAST.end,ms=PAST.meister;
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

// Saisonverlauf eines Vereins aus der Vergangenheit (Endrunden + eingetragene Tabellen), neueste zuerst
function pastCareer(id){
  if(typeof PAST==='undefined')return [];
  const t=T(id);if(!t)return [];const me=n=>{const x=teamByName(pastName(n));return x&&x.id===id};
  const out=[],gr=r=>((r[12]||'').match(/^Gruppe\s+[A-Za-z0-9]+/)||[''])[0];
  // Endrunden
  const seasons=[...new Set(PAST.end.filter(g=>me(g[3])||me(g[4])).map(g=>g[0]))];
  seasons.forEach(se=>{const gs=PAST.end.filter(g=>g[0]===se&&(me(g[3])||me(g[4])));const lastR=gs[gs.length-1][1];
    const m=PAST.meister.find(x=>x[0]===se);const champ=m&&!pastNone(m[1])&&me(m[1]);
    const tr=PAST.tab.find(r=>r[1]===se&&r[0]===PAST_DM&&me(r[3]));
    let res=champ?'<b>Meister 🏆</b>':/^Finale/.test(lastR)?'Finale':/Platz 3/.test(lastR)?'Halbfinale':esc(lastR.replace(/\s+(Wiederholung|Hinspiel|Rückspiel)$/,''));
    if(tr&&!champ&&/^Gruppe/.test(lastR))res=`${esc(gr(tr)||lastR)}: ${tr[2]}.`;
    const w=gs.filter(g=>me(g[3])?g[5]>g[6]:g[6]>g[5]).length,d=gs.filter(g=>g[5]!=null&&g[5]===g[6]).length,l=gs.filter(g=>g[5]!=null&&(me(g[3])?g[5]<g[6]:g[6]<g[5])).length;
    out.push({k:pastKey(se),se,lg:'Deutsche Meisterschaft (Endrunde)',res,info:`${w}-${d}-${l}`,lnk:'past:Deutsche Meisterschaft (Endrunde)|'+se})});
  // Regionale Endrunden (Pokalmodus)
  const rs=[...new Set(pastArr('rend').filter(g=>me(g[5])||me(g[6])).map(g=>g[0]+'|'+g[1]))];
  rs.forEach(x=>{const [wb,se]=x.split('|');const gs=pastArr('rend').filter(g=>g[0]===wb&&g[1]===se&&(me(g[5])||me(g[6])));const lastR=gs[gs.length-1][3];
    const m=pastArr('rm').find(r=>r[0]===wb&&r[1]===se);const champ=m&&!pastNone(m[2])&&me(m[2]);
    const w=gs.filter(g=>g[7]!=null&&(me(g[5])?g[7]>g[8]:g[8]>g[7])).length,d=gs.filter(g=>g[7]!=null&&g[7]===g[8]).length,l=gs.filter(g=>g[7]!=null&&(me(g[5])?g[7]<g[8]:g[8]<g[7])).length;
    out.push({k:pastKey(se),se,lg:wb,res:champ?'<b>Meister 🏆</b>':esc(lastR),info:`${w}-${d}-${l}`,lnk:'past:'+wb+'|'+se})});
  // Liga-Tabellen (Oberligen usw.)
  PAST.tab.filter(r=>r[0]!==PAST_DM&&me(r[3])).forEach(r=>out.push({k:pastKey(r[1]),se:r[1],lg:r[0],res:r[2]===1&&!pastParent(r[0])?'<b>1. 🏆</b>':r[2]===1?'<b>1.</b>':(r[2]??'?')+'.',info:r[10]!=null?r[10]+(r[11]!=null?':'+r[11]:'')+' Pkt':'',bem:r[12],lnk:'past:'+(pastParent(r[0])||r[0])+'|'+r[1]}));
  return out.filter(e=>e.k).sort((a,b)=>b.k.s-a.k.s||a.lg.localeCompare(b.lg));
}
function pastCareerHTML(id){const c=pastCareer(id);if(!c.length)return '';
  return `<h3 class="ct" style="margin-top:14px">Geschichte vor 2026/27 <span class="meta">(${c.length} Einträge)</span></h3><div class="scroll"><table class="pcar"><thead><tr><th class="l">Saison</th><th class="l">Wettbewerb</th><th class="l">Ergebnis</th><th class="l">Bilanz</th></tr></thead><tbody>
  ${c.map(e=>`<tr><td class="l"><button class="tlink" data-act="${esc(e.lnk)}">${pastLbl(e.se)}</button></td><td class="l">${esc(e.lg)}</td><td class="l">${e.res}</td><td class="l meta">${e.info}${e.bem?' · '+esc(e.bem):''}</td></tr>`).join('')}</tbody></table></div>`}

// ---------- Ligen und regionale Meisterschaften (generisch) ----------
function pastChampCard(title,name,sub){return `<div class="pastm"><div><div class="meta">${esc(title)}</div><h3>${pastNone(name)?'Kein Meister':pastTeam(name)}</h3>${sub||''}</div></div>`}
function pastSeasonGen(lg,se,typ){let top='',bottom='';
  if(typ==='cup'){const m=pastArr('rm').find(r=>r[0]===lg&&r[1]===se);
    if(m)top+=pastChampCard(`${lg} ${pastLbl(se)}`,m[2],`${m[3]&&!pastNone(m[2])?`<div>Finale gegen ${pastTeam(m[3])}${m[4]?` <b>${esc(m[4])}</b>`:''}</div>`:''}${m[5]?`<div class="meta">${esc(m[5])}</div>`:''}`);
    const kids=pastChildren(lg).filter(c=>PAST.tab.some(r=>r[0]===c[0]&&r[1]===se)||(c[2]===se));
    if(kids.length)top+=`<h3 class="ct" style="margin-top:14px">Bezirksrunde</h3>`+kids.map(c=>{const rows=PAST.tab.filter(r=>r[0]===c[0]&&r[1]===se).sort((a,b)=>(a[2]||99)-(b[2]||99));
      return `<div class="pbz">${esc(c[0].slice(lg.length+3))}</div>${rows.length?pastMiniTable(rows):`<div class="meta">${esc(c[5]||'keine Tabelle überliefert')}</div>`}`}).join('');
    const gs=pastArr('rend').filter(r=>r[0]===lg&&r[1]===se);const rounds=[...new Set(gs.map(g=>g[3]))];
    const gl=g=>`<div class="pastg pastg2"><span class="meta">${esc(g[4])}${g[9]?`<br>${esc(g[9])}`:''}</span><span class="h">${pastTeam(g[5])}</span><b>${g[7]!=null&&g[8]!=null?g[7]+':'+g[8]:'–:–'}</b><span class="a">${pastTeam(g[6])}</span>${g[10]?`<span class="meta nb">${esc(g[10])}</span>`:''}</div>`;
    top+=rounds.map(r=>{const rg=gs.filter(g=>g[3]===r),bz=[...new Set(rg.map(g=>g[2]))];
      return `<h3 class="ct" style="margin-top:14px">${esc(r)}</h3>${bz.map(z=>`${z&&bz.length>1||z&&z!=='Verband'?`<div class="pbz">${esc(z)}</div>`:''}<div class="matches">${rg.filter(g=>g[2]===z).map(gl).join('')}</div>`).join('')}`}).join('')}
  else{const rows=PAST.tab.filter(r=>r[0]===lg&&r[1]===se);const c=rows.find(r=>r[2]===1);
    if(c)top+=pastChampCard(`Meister ${lg} ${pastLbl(se)}`,c[3],c[12]?`<div class="meta">${esc(c[12])}</div>`:'');
    const gs=pastArr('lsp').filter(r=>r[0]===lg&&r[1]===se);
    if(gs.length){const order=rows.slice().sort((a,b)=>(a[2]||99)-(b[2]||99)).map(r=>r[3]);gs.forEach(g=>[g[2],g[3]].forEach(n=>{if(!order.includes(n))order.push(n)}));
      const ab=n=>{const w=n.replace(/^(FC|SV|VfR|VfB|VfL|SC|TSV|1\.\s*FC|FSV|MFC)\s+/,'');return esc(w.slice(0,3).toUpperCase())};
      const cell=(h,a)=>{if(h===a)return '<td class="kx"></td>';const g=gs.find(x=>x[2]===h&&x[3]===a);if(!g||g[4]==null)return '<td>–</td>';return `<td class="${g[4]>g[5]?'kw':g[4]<g[5]?'kl':'kd'}" title="${esc(h)} – ${esc(a)}">${g[4]}:${g[5]}</td>`};
      bottom+=`<h3 class="ct" style="margin-top:14px">Kreuztabelle <span class="meta">(Zeile = Heim)</span></h3><div class="scroll"><table class="kreuz"><thead><tr><th class="l"></th>${order.map((n,i)=>`<th title="${esc(n)}">${i+1}</th>`).join('')}</tr></thead><tbody>${order.map((h,i)=>`<tr><td class="l team"><span class="meta">${i+1}</span> ${pastTeam(h)}</td>${order.map(a=>cell(h,a)).join('')}</tr>`).join('')}</tbody></table></div>`}}
  return {top,bottom}}
// Überblick für Ligen / regionale Meisterschaften
function pastChampions(lg){const typ=pastType(lg);
  return typ==='cup'?pastArr('rm').filter(r=>r[0]===lg).map(r=>[r[1],r[2]]):PAST.tab.filter(r=>r[0]===lg&&r[2]===1).map(r=>[r[1],r[3]])}
function pastInfoGen(lg,L_,ss){const typ=pastType(lg),last={},K=n=>{const k=pastName(n);last[k]=n;return k};
  const ch=pastChampions(lg).filter(c=>!pastNone(c[1]));const cnt={};ch.forEach(([se,n])=>{const k=K(n);(cnt[k]||(cnt[k]=[])).push(se)});
  const fakten=[...(PAST_FAKTEN[lg]||[]),...(L_[6]?String(L_[6]).split(/\n+/):[])];
  const kpi=(v,l)=>`<div class="pkpi"><b>${v}</b><span>${l}</span></div>`;const span=ss.length?(ss.length>1?`${pastLbl(ss[0])}–${pastLbl(ss[ss.length-1])}`:pastLbl(ss[0])):'–';
  const rank=(title,arr,fmt)=>`<div class="card"><h3 class="ct">${title}</h3>${arr.length?`<ol class="rank">${arr.slice(0,10).map(([k,v],i)=>`<li><span class="rk">${i+1}</span>${pastClub(k,last[k])}<b>${fmt(v)}</b></li>`).join('')}</ol>`:'<div class="empty">–</div>'}</div>`;
  const meisterR=Object.entries(cnt).sort((a,b)=>b[1].length-a[1].length);
  let kp=kpi(span,'Eingetragen')+kpi(ss.length,'Spielzeiten'),extra='',et='';
  if(typ==='cup'){const gs=pastArr('rend').filter(r=>r[0]===lg),pl=gs.filter(g=>g[7]!=null&&g[8]!=null),tore=pl.reduce((a,g)=>a+g[7]+g[8],0);
    const teil={};gs.forEach(g=>[g[5],g[6]].forEach(n=>{const k=K(n);(teil[k]||(teil[k]=new Set())).add(g[1])}));
    kp+=kpi(gs.length,'Spiele')+kpi(tore,'Tore')+kpi(pl.length?(tore/pl.length).toFixed(2).replace('.',','):'–','Tore pro Spiel');
    extra=rank('Rekordmeister',meisterR,v=>v.length+'×')+rank('Meiste Teilnahmen',Object.entries(teil).map(([k,v])=>[k,v.size]).sort((a,b)=>b[1]-a[1]),v=>v+'×')}
  else{const rows=PAST.tab.filter(r=>r[0]===lg);const e={};rows.forEach(r=>{const k=K(r[3]);const x=e[k]||(e[k]={n:0,sp:0,s:0,u:0,nn:0,tf:0,tg:0,p:0,best:99});x.n++;x.sp+=r[4]||0;x.s+=r[5]||0;x.u+=r[6]||0;x.nn+=r[7]||0;x.tf+=r[8]||0;x.tg+=r[9]||0;x.p+=r[10]||0;x.best=Math.min(x.best,r[2]||99)});
    const sp=rows.reduce((a,r)=>a+(r[4]||0),0)/2,tore=rows.reduce((a,r)=>a+(r[8]||0),0);
    kp+=kpi(Object.keys(e).length,'Vereine')+kpi(Math.round(sp),'Spiele')+kpi(tore,'Tore')+kpi(sp?(tore/sp).toFixed(2).replace('.',','):'–','Tore pro Spiel');
    extra=rank('Rekordmeister',meisterR,v=>v.length+'×')+rank('Meiste Spielzeiten',Object.entries(e).map(([k,x])=>[k,x.n]).sort((a,b)=>b[1]-a[1]),v=>v+'×');
    const er=Object.entries(e).sort((a,b)=>b[1].p-a[1].p||(b[1].tf-b[1].tg)-(a[1].tf-a[1].tg));
    et=`<h3 class="ct" style="margin-top:14px">Ewige Tabelle <span class="meta">(Punkte wie damals gezählt)</span></h3><div class="scroll"><table class="et"><thead><tr><th class="l">Pl.</th><th class="l">Verein</th><th>Jahre</th><th>Sp</th><th>S</th><th>U</th><th>N</th><th>Tore</th><th>Diff</th><th>Pkt</th><th>Beste</th></tr></thead><tbody>${er.map(([k,x],i)=>`<tr><td class="pos l">${i+1}</td><td class="team">${pastClub(k,last[k])}</td><td>${x.n}</td><td>${x.sp}</td><td>${x.s}</td><td>${x.u}</td><td>${x.nn}</td><td>${x.tf}:${x.tg}</td><td>${x.tf-x.tg>0?'+':''}${x.tf-x.tg}</td><td class="pts">${x.p}</td><td>${x.best===1?'🏆':x.best+'.'}</td></tr>`).join('')}</tbody></table></div>`}
  const ml=ch.length?`<div class="card"><h3 class="ct">Alle Meister</h3><ol class="rank pastml">${ch.map(([se,n])=>`<li><span class="rk">${pastLbl(se)}</span>${pastTeam(n)}</li>`).join('')}</ol></div>`:'';
  return `<div class="pinfo">${L_[5]?`<p class="note">${esc(L_[5])}</p>`:''}${fakten.length?`<ul class="pfakt">${fakten.map(f=>`<li>${esc(f)}</li>`).join('')}</ul>`:''}
  ${L_[9]||L_[10]?`<p class="meta">${L_[9]?'Qualifiziert für: '+esc(L_[9]):''}${L_[9]&&L_[10]?' · ':''}${L_[10]?esc(L_[10]):''}</p>`:''}
  <div class="pkpis">${kp}</div></div><div class="halls">${extra}${ml}</div>${et}`}

function pastMiniTable(rows){const has=i=>rows.some(r=>r[i]!=null);
  return `<div class="scroll"><table class="lt"><thead><tr><th class="l">Pl.</th><th class="l">Verein</th>${has(4)?'<th>Sp</th>':''}${has(5)?'<th>S</th><th>U</th><th>N</th>':''}${has(8)?'<th>Tore</th>':''}<th>Pkt</th><th class="l"></th></tr></thead><tbody>${rows.map(r=>`<tr${r[2]===1?' class="z-up"':''}><td class="pos l">${r[2]??''}</td><td class="team">${pastTeam(r[3])}</td>${has(4)?`<td>${r[4]??''}</td>`:''}${has(5)?`<td>${r[5]??''}</td><td>${r[6]??''}</td><td>${r[7]??''}</td>`:''}${has(8)?`<td>${r[8]??''}:${r[9]??''}</td>`:''}<td><b>${r[10]??''}</b>${r[11]!=null?':'+r[11]:''}</td><td class="l meta">${esc(r[12]||'')}</td></tr>`).join('')}</tbody></table></div>`}
