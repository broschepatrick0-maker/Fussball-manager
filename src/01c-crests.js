// Eingebaute Vereinswappen (vom Nutzer bereitgestellt) – importierte Wappen haben Vorrang
var CREST_BUILTIN={};
// nachgeladen? Dann Zuordnungen neu berechnen und neu zeichnen
try{if(typeof crestKey==='function')crestKey.w=null;if(typeof render==='function'&&typeof S!=='undefined'&&S&&S.teams)render()}catch(e){}
