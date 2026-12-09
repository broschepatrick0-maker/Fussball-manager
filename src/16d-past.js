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
  const k=pastKey(se)||{},pre=k.s!=null&&k.s<1963;
  const logo=pre?`<img class="lglogo" src="${DFB_LOGO_ALT}" alt="">`:'';
  const opts=ligen.map(l=>`<option value="${esc(l[0])}"${l[0]===lg?' selected':''}>${esc(l[0])}</option>`).join('');
  const sopts=ss.map(s=>`<option value="${esc(s)}"${s===se?' selected':''}>${pastLbl(s)}</option>`).join('');
  let body='';
  // Meister-Karte (Endrunden-Zeit)
  const m=PAST.meister.find(r=>r[0]===se&&/Meisterschaft/.test(lg));
  if(m){const img=pastNone(m[1])?'':k.s<=1943?VIKTORIA_IMG:TROPHY_IMG['Deutscher Meister'];
    body+=`<div class="pastm">${img?`<img src="${img}" alt="">`:''}<div><div class="meta">Deutscher Meister ${pastLbl(se)}</div><h3>${pastNone(m[1])?'Kein Meister':pastTeam(m[1])}</h3>
    ${m[2]?`<div class="meta">Trainer: ${esc(m[2])}</div>`:''}${m[3]?`<div>Endspiel gegen ${pastTeam(m[3])}${m[4]?` <b>${esc(m[4])}</b>`:''}</div>`:''}${m[5]?`<div class="meta">${esc(m[5])}</div>`:''}</div></div>`}
  // Endrunde: Spiele nach Runden
  const games=PAST.end.filter(r=>r[0]===se&&/Meisterschaft/.test(lg));
  if(games.length){const rounds=[...new Set(games.map(g=>g[1]))];
    body+=rounds.map(r=>`<h3 class="ct" style="margin-top:12px">${esc(r)}</h3><div class="matches">${games.filter(g=>g[1]===r).map(g=>`<div class="pastg"><span class="meta">${esc(g[2])}</span><span class="h">${pastTeam(g[3])}</span><b>${g[5]!=null&&g[6]!=null?g[5]+':'+g[6]:'–:–'}</b><span class="a">${pastTeam(g[4])}</span>${g[7]?`<span class="meta nb">${esc(g[7])}</span>`:''}</div>`).join('')}</div>`).join('')}
  // Abschlusstabelle
  const rows=PAST.tab.filter(r=>r[0]===lg&&r[1]===se).sort((a,b)=>(a[2]||99)-(b[2]||99));
  if(rows.length){const has=i=>rows.some(r=>r[i]!=null);
    body+=`<div class="scroll" style="margin-top:12px"><table class="lt"><thead><tr><th class="l">Pl.</th><th class="l">Verein</th>${has(4)?'<th>Sp</th>':''}${has(5)?'<th>S</th><th>U</th><th>N</th>':''}${has(8)?'<th>Tore</th><th>Diff</th>':''}<th>Pkt</th><th class="l"></th></tr></thead><tbody>
    ${rows.map(r=>`<tr><td class="pos l">${r[2]??''}</td><td class="team">${pastTeam(r[3])}</td>${has(4)?`<td>${r[4]??''}</td>`:''}${has(5)?`<td>${r[5]??''}</td><td>${r[6]??''}</td><td>${r[7]??''}</td>`:''}${has(8)?`<td>${r[8]??''}:${r[9]??''}</td><td>${r[8]!=null&&r[9]!=null?(r[8]-r[9]>0?'+':'')+(r[8]-r[9]):''}</td>`:''}<td><b>${r[10]??''}</b>${r[11]!=null?':'+r[11]:''}</td><td class="l meta">${esc(r[12]||'')}</td></tr>`).join('')}</tbody></table></div>`}
  if(!body)body='<div class="empty">Für diese Saison sind noch keine Daten eingetragen.</div>';
  // Meisterliste
  const ml=/Meisterschaft/.test(lg)&&PAST.meister.length>1?`<div class="card"><h3 class="ct">Alle Meister</h3><ol class="rank pastml">${PAST.meister.map(r=>`<li><span class="rk">${pastLbl(r[0])}</span>${pastNone(r[1])?'<span class="meta">kein Meister</span>':pastTeam(r[1])}${r[2]?` <small class="meta">${esc(r[2])}</small>`:''}</li>`).join('')}</ol></div>`:'';
  return `<div class="card"><div class="hd"><div><div class="meta">${L_[1]?L_[1]+'. Spielklasse · ':''}${esc(L_[4]||'')} · ${esc(L_[2])}${L_[3]?'–'+esc(L_[3]):''}</div><h2 class="lgt">${logo}${esc(lg)}</h2></div></div>
  <div class="pastsel"><label class="meta">Wettbewerb<select id="pastLg" class="search">${opts}</select></label><label class="meta">Saison<select id="pastS" class="search">${sopts}</select></label></div>
  ${L_[5]?`<p class="note">${esc(L_[5])}</p>`:''}${body}</div>${ml}`;
}
