// ---------- Stammdaten – geleert am 11.12.2026; neue Datenbank folgt ----------
const VB={BA:'Baden',BY:'Bayern',BE:'Berlin',BB:'Brandenburg',HB:'Bremen',HH:'Hamburg',HE:'Hessen',MV:'Mecklenburg-Vorpommern',MR:'Mittelrhein',NR:'Niederrhein',NI:'Niedersachsen',RL:'Rheinland',SL:'Saarland',SN:'Sachsen',ST:'Sachsen-Anhalt',SH:'Schleswig-Holstein',SB:'Südbaden',SW:'Südwest',TH:'Thüringen',WF:'Westfalen',WU:'Württemberg'};
const POKAL={BA:'bfv-Pokal',BY:'Toto-Pokal Bayern',BE:'Berliner Landespokal',BB:'Landespokal Brandenburg',HB:'Bremer Landespokal',HH:'Hamburger Landespokal',HE:'Hessenpokal',MV:'Landespokal MV',MR:'Mittelrheinpokal',NR:'Niederrheinpokal',NI:'Niedersachsenpokal',RL:'Rheinlandpokal',SL:'Saarlandpokal',SN:'Sachsenpokal',ST:'Landespokal Sachsen-Anhalt',SH:'SHFV-Landespokal',SB:'Südbadischer Pokal',SW:'Verbandspokal Südwest',TH:'Thüringenpokal',WF:'Westfalenpokal',WU:'WFV-Pokal'};
const REGION={NI:'rln',HB:'rln',HH:'rln',SH:'rln',BE:'rlno',BB:'rlno',MV:'rlno',SN:'rlno',ST:'rlno',TH:'rlno',WF:'rlw',NR:'rlw',MR:'rlw',BA:'rlsw',SB:'rlsw',WU:'rlsw',HE:'rlsw',RL:'rlsw',SW:'rlsw',SL:'rlsw',BY:'rlby'};
const LEVELS={1:'Bundesliga',2:'2. Bundesliga',3:'3. Liga',4:'Regionalliga',5:'Oberliga',6:'Verbands-/Landesliga',7:'Landes-/Bezirksliga',8:'Bezirks-/Kreisliga',9:'Kreisliga / Kreisklasse',10:'Kreisklasse',11:'2. Kreisklasse / B-Klasse',12:'C-Klasse'};
const BASE={5:46,6:41,7:36,8:31,9:26,10:21,11:17,12:14};
const PRO=[];
const SAMPLE={};

const OL_RPS={};
const OL_SH={};
const OL_HH={};
const OL_HB={};
const OL_NI={};
const OL_HE={};
const OL_MR={};
const OL_NOFVN={};
const OL_NOFVS={};
const OL_BYN={};
const OL_BYS={};
const LL_BYM={};
LL_BYM.up='Bayernliga Nord';
const LL_BYNW={};
const LL_BYSO={};
const LL_BYSW={};
const LL_BYNO={};
const BZL_MFRN={};
const BZL_BY=[];
const KL_BY=[];
const TH_PRE=[];
// Brandenburg (Landesverband FLB): Brandenburg-Liga bis 2. Kreisklasse, Stand 2026/27 (Screenshots + europlan-online/fussball.de; Landesklasse Nord nach Vorsaison)
const BB_PRE=[];
const HOME_SEED={};
const PRESETS=[];
const FOREIGN=[];
const EUROPOOL='';
const EURO=[{id:'ucl',name:'Champions League',short:'CL',md:8},{id:'uel',name:'Europa League',short:'EL',md:8},{id:'uecl',name:'Conference League',short:'ECL',md:6}];
