# Excel (Vorlage) -> LIVESTAND-Einträge für src/03c-live.js, mit Prüfung
import sys,collections,re
from openpyxl import load_workbook
MAP={'Sport-Club Freiburg':'SC Freiburg','SV Werder Bremen':'Werder Bremen','1. FC Heidenheim 1846':'1. FC Heidenheim','DSC Arminia Bielefeld':'Arminia Bielefeld','VfL Bochum 1848':'VfL Bochum','SG Dynamo Dresden':'Dynamo Dresden','F.C. Hansa Rostock':'Hansa Rostock','FC Würzburger Kickers':'Würzburger Kickers','SC Fortuna Köln':'Fortuna Köln','SSV Jahn Regensburg':'Jahn Regensburg','SV Waldhof Mannheim':'Waldhof Mannheim','SV Wehen Wiesbaden':'Wehen Wiesbaden','TSV Alemannia Aachen':'Alemannia Aachen','1. FC Phönix Lübeck':'Phönix Lübeck','BSV Kickers Emden':'Kickers Emden','FC Eintracht Norderstedt':'Eintracht Norderstedt','Hannover 96 II (U23)':'Hannover 96 II','SC Weiche Flensburg':'Weiche Flensburg','SV Atlas Delmenhorst':'Atlas Delmenhorst','SV Werder Bremen II':'Werder Bremen II','VSG Altglienicke Berlin':'VSG Altglienicke','VfL Bochum 1848 II':'VfL Bochum II','SV Westfalia Rhynern':'Westfalia Rhynern','SV Bergisch Gladbach 09':'SV Bergisch Gladbach','FC-Astoria Walldorf':'Astoria Walldorf','SG Barockstadt Fulda-Lehnerz':'SG Barockstadt','SV Eintracht Trier':'Eintracht Trier','SV Werder Bremen III':'Werder Bremen III','SC Fortuna Köln II':'Fortuna Köln II','FC Eintracht Norderstedt II':'Eintracht Norderstedt II'}
LGID={'Oberliga Hamburg':'Oberliga Hamburg','Hessenliga':'Hessenliga','Mittelrheinliga':'Mittelrheinliga','Oberliga Baden-Württemberg':'Oberliga Baden-Württemberg','Bayernliga Nord':'Bayernliga Nord','Bayernliga Süd':'Bayernliga Süd','Bremen-Liga':'Bremen-Liga','Bundesliga':'bl','2. Bundesliga':'bl2','3. Liga':'l3','Regionalliga Nord':'rln','Regionalliga Nordost':'rlno','Regionalliga West':'rlw','Regionalliga Südwest':'rlsw','Regionalliga Bayern':'rlby'}
w=load_workbook(sys.argv[1],data_only=True)
vr=[r for r in w['Vereine'].iter_rows(min_row=3,values_only=True) if r[0] in LGID and r[6]]
er=[r for r in w['Ergebnisse'].iter_rows(min_row=2,values_only=True) if r[0] in LGID and r[3]]
out=[];ok=True
for lg in [l for l in LGID if any(r[0]==l for r in vr)]:
  tab={MAP.get(r[6],r[6]):r[7:14] for r in vr if r[0]==lg}
  res=[(r[1],MAP.get(r[3],r[3]),MAP.get(r[4],r[4]),r[5],r[6],str(r[2])[:5]) for r in er if r[0]==lg]
  n=len(tab);byr=collections.defaultdict(list)
  for x in res:byr[x[0]].append(x)
  for k,v in byr.items():
    ts=[t for m in v for t in m[1:3]]
    if len(set(ts))!=len(ts):print(lg,'Spieltag',k,'Verein doppelt');ok=False
    elif len(v)!=n//2:print(lg,'Spieltag',k,': Nachholspiel offen',sorted(set(tab)-set(ts)))
  st=collections.defaultdict(lambda:[0]*7)
  for md,h,a,x,y,d in res:
    for t,gf,ga in((h,x,y),(a,y,x)):
      s=st[t];s[0]+=1;s[4]+=gf;s[5]+=ga
      if gf>ga:s[1]+=1;s[6]+=3
      elif gf==ga:s[2]+=1;s[6]+=1
      else:s[3]+=1
  bad=[(t,tuple(st[t]),tab[t]) for t in tab if tuple(st[t])!=tuple(tab[t])]
  if bad:print(lg,'Abweichung',bad);ok=False
  if set(st)-set(tab):print(lg,'unbekannt',set(st)-set(tab));ok=False
  md=max(byr);print(lg,len(res),'Spiele, bis Spieltag',md,'ok' if not bad else '')
  out.append((LGID[lg],md,';'.join(f"{m[0]}|{m[5]}|{m[1]}|{m[2]}|{m[3]}|{m[4]}" for m in res),list(tab)))
import json;json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False);print('OK' if ok else 'FEHLER')
