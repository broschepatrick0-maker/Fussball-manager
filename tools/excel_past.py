# Wandelt Vergangenheit_Ligen-vNN.xlsx in src/03d-past.js um.
# Aufruf: python3 -I tools/excel_past.py <xlsx> <ausgabe.js>
import sys,json,openpyxl
src,out=sys.argv[1],sys.argv[2]
wb=openpyxl.load_workbook(src,read_only=True,data_only=True)
def rows(n,start=3):
  if n not in wb.sheetnames:return []
  return [r for r in wb[n].iter_rows(min_row=start,values_only=True) if r and any(v not in (None,'') for v in r[:6])]
S=lambda v:'' if v is None else str(v).strip()
def num(v):
  try:return None if v in (None,'') else int(v)
  except Exception:return None
ligen=[[S(r[0]),num(r[1]),S(r[2]),S(r[3]),S(r[4]),S(r[5])]+[S(x) for x in r[6:11]] for r in rows('Ligen') if S(r[0])]
tab=[[S(r[0]),S(r[1]),num(r[2]),S(r[3])]+[num(x) for x in r[4:12]]+[S(r[12])] for r in rows('Tabellen') if S(r[0]) and S(r[3])]
meister=[[S(r[0]),S(r[1]),S(r[2]),S(r[3]),S(r[4]),S(r[5])] for r in rows('Meister vor 1963') if S(r[0]) and S(r[1])]
end=[[S(r[0]),S(r[1]),S(r[2]),S(r[3]),S(r[4]),num(r[5]),num(r[6]),S(r[7])] for r in rows('Endrunden') if S(r[0]) and S(r[3])]
# Doppelte Zeilen (gleiche Saison/Runde/Paarung/Datum) entfernen
seen=set();end2=[]
for e in end:
  k=(e[0],e[1],e[2],e[3],e[4])
  if k in seen:continue
  seen.add(k);end2.append(e)
lsp=[[S(r[0]),S(r[1]),S(r[2]),S(r[3]),num(r[4]),num(r[5]),S(r[6]) if len(r)>6 else ''] for r in rows('Ligaspiele') if S(r[0]) and S(r[2])]
rend=[[S(r[0]),S(r[1]),S(r[2]),S(r[3]),S(r[4]),S(r[5]),S(r[6]),num(r[7]),num(r[8]),S(r[9]),S(r[10]) if len(r)>10 else ''] for r in rows('Regionale Endrunden') if S(r[0]) and S(r[5])]
rm=[[S(r[0]),S(r[1]),S(r[2]),S(r[3]),S(r[4]),S(r[5]) if len(r)>5 else ''] for r in rows('Regionalmeister') if S(r[0]) and S(r[2])]
# Tabellen gegen Ligaspiele prüfen (nur Ligen/Saisons mit Spielen)
import collections
agg=collections.defaultdict(lambda:[0,0,0,0,0,0])
for l,se,h,a,th,tg,_ in lsp:
  if th is None or tg is None: continue
  for n,x,y in((h,th,tg),(a,tg,th)):
    e=agg[(l,se,n)];e[0]+=1;e[4]+=x;e[5]+=y;e[1 if x>y else 2 if x==y else 3]+=1
withg={(l,se) for l,se,*_ in lsp}
abw=[]
for r in tab:
  if (r[0],r[1]) in withg:
    e=agg.get((r[0],r[1],r[3]));exp=[r[4],r[5],r[6],r[7],r[8],r[9]]
    if e!=exp:abw.append((r[0],r[1],r[3],exp,e))
for x in abw:print('ABWEICHUNG Tabelle↔Ligaspiele',x)
fehler=[r for r in tab if None not in r[4:8] and r[5]+r[6]+r[7]!=r[4]]
print(f'Ligaspiele {len(lsp)} · Regionale Endrundenspiele {len(rend)} · Regionalmeister {len(rm)}')
print(f'Ligen {len(ligen)} · Tabellenzeilen {len(tab)} (Fehler S+U+N≠Sp: {len(fehler)}) · Meister {len(meister)} · Endrundenspiele {len(end2)} (Duplikate entfernt: {len(end)-len(end2)})')
open(out,'w').write('// Vergangenheit vor 2026/27 – erzeugt aus '+src.split('/')[-1].split('-',1)[-1]+' (tools/excel_past.py)\n'
 '// ligen:[Liga,Spielklasse,von,bis,Region,Bemerkung] · tab:[Liga,Saison,Platz,Verein,Sp,S,U,N,Tore,Gegentore,Pkt,Minuspkt,Bemerkung]\n'
 '// meister:[Jahr,Meister,Trainer,Gegner,Ergebnis,Bemerkung] · end:[Saison,Runde,Datum,Heim,Gast,TH,TG,Bemerkung]\n'
 '// lsp:[Liga,Saison,Heim,Gast,TH,TG,Bem] · rend:[Wettbewerb,Saison,Bezirk,Runde,Datum,Heim,Gast,TH,TG,Ort,Bem] · rm:[Wettbewerb,Saison,Meister,Gegner,Ergebnis,Bem]\n'
 'const PAST='+json.dumps({'ligen':ligen,'tab':tab,'meister':meister,'end':end2,'lsp':lsp,'rend':rend,'rm':rm},ensure_ascii=False)+';\n')
