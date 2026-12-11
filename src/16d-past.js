// Vergangenheit: echte Wettbewerbe vor 2026/27 aus der Vergangenheits-Excel (PAST in 03d-past.js)
function pastTeam(n){if(!n)return '';const t=teamByName(pastName(n));if(!t)return esc(n);return pastName(n)===n?tl(t.id):`<button class="tlink" data-act="club:${t.id}" title="heute: ${esc(t.name)}">${hasCrest(t.id)?crestMini(t.id):''}${esc(n)}</button>`}
const PAST_DM='Deutsche Meisterschaft (Endrunde)';
// Verbandslogos für Wettbewerbe der Regionalverbände (Treffer über Region/Verband oder Namen)
const PAST_LOGOS=[];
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
  const vlogo=pastLogo(L_),logo=vlogo?`<img class="lglogo" src="${vlogo}" alt="">`:pre&&DFB_LOGO_ALT?`<img class="lglogo" src="${DFB_LOGO_ALT}" alt="">`:'';
  const opts=[...new Set(ligen.map(pastEpoch))].map(ep=>`<optgroup label="${esc(ep)}">${ligen.filter(l=>pastEpoch(l)===ep).map(l=>`<option value="${esc(l[0])}"${l[0]===lg?' selected':''}>${esc(l[0])}</option>`).join('')}</optgroup>`).join('');
  const typ=pastType(lg);
  const sopts=ss.map(s=>`<option value="${esc(s)}"${s===se?' selected':''}>${pastLbl(s)}</option>`).join('');
  let body='';
  if(mode==='info'){body=pastInfoHTML(lg,L_,ss)}else{
  // Meister-Karte (Endrunden-Zeit)
  const m=PAST.meister.find(r=>r[0]===se&&lg===PAST_DM);
  if(m){const img=pastNone(m[1])?'':(k.s<=1943?VIKTORIA_IMG:TROPHY_IMG['Deutscher Meister'])||'';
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
const PAST_FAKTEN={};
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
