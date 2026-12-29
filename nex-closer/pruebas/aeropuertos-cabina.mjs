/* Código | Ciudad | País | ISO | código de ciudad (si agrupa varios aeropuertos). Para agregar uno, copia una línea. */
const T=`SAP|San Pedro Sula|Honduras|HN
XPL|Comayagua (Palmerola)|Honduras|HN
TGU|Tegucigalpa (Toncontín)|Honduras|HN
RTB|Roatán|Honduras|HN
LCE|La Ceiba|Honduras|HN
GUA|Ciudad de Guatemala|Guatemala|GT
FRS|Flores|Guatemala|GT
SAL|San Salvador|El Salvador|SV
MGA|Managua|Nicaragua|NI
SJO|San José|Costa Rica|CR
LIR|Liberia (Guanacaste)|Costa Rica|CR
PTY|Ciudad de Panamá|Panamá|PA
BZE|Ciudad de Belice|Belice|BZ
BOG|Bogotá|Colombia|CO
MDE|Medellín|Colombia|CO
CTG|Cartagena|Colombia|CO
CLO|Cali|Colombia|CO
ADZ|San Andrés|Colombia|CO
SMR|Santa Marta|Colombia|CO
LIM|Lima|Perú|PE
CUZ|Cusco (Machu Picchu)|Perú|PE
UIO|Quito|Ecuador|EC
GYE|Guayaquil|Ecuador|EC
GIG|Río de Janeiro|Brasil|BR|RIO
GRU|São Paulo|Brasil|BR|SAO
EZE|Buenos Aires|Argentina|AR|BUE
SCL|Santiago|Chile|CL
MVD|Montevideo|Uruguay|UY
ASU|Asunción|Paraguay|PY
VVI|Santa Cruz|Bolivia|BO
PUJ|Punta Cana|República Dominicana|DO
SDQ|Santo Domingo|República Dominicana|DO
HAV|La Habana|Cuba|CU
SJU|San Juan|Puerto Rico|PR
MBJ|Montego Bay|Jamaica|JM
AUA|Aruba|Aruba|AW
CUR|Curazao|Curazao|CW
CUN|Cancún|México|MX
MEX|Ciudad de México|México|MX
GDL|Guadalajara|México|MX
MTY|Monterrey|México|MX
MID|Mérida|México|MX
TIJ|Tijuana|México|MX
PVR|Puerto Vallarta|México|MX
SJD|Los Cabos|México|MX
MIA|Miami|Estados Unidos|US|MIA
FLL|Fort Lauderdale|Estados Unidos|US|MIA
MCO|Orlando|Estados Unidos|US
TPA|Tampa|Estados Unidos|US
IAH|Houston|Estados Unidos|US|HOU
DFW|Dallas|Estados Unidos|US|DFW
AUS|Austin|Estados Unidos|US
SAT|San Antonio|Estados Unidos|US
MSY|Nueva Orleans|Estados Unidos|US
ATL|Atlanta|Estados Unidos|US
CLT|Charlotte|Estados Unidos|US
JFK|Nueva York|Estados Unidos|US|NYC
LGA|Nueva York (LaGuardia)|Estados Unidos|US|NYC
EWR|Nueva York (Newark)|Estados Unidos|US|NYC
IAD|Washington D.C.|Estados Unidos|US|WAS
DCA|Washington D.C. (Reagan)|Estados Unidos|US|WAS
BWI|Baltimore / Washington|Estados Unidos|US|WAS
BOS|Boston|Estados Unidos|US
PHL|Filadelfia|Estados Unidos|US
ORD|Chicago|Estados Unidos|US|CHI
DTW|Detroit|Estados Unidos|US
MSP|Minneapolis|Estados Unidos|US
DEN|Denver|Estados Unidos|US
LAS|Las Vegas|Estados Unidos|US
PHX|Phoenix|Estados Unidos|US
LAX|Los Ángeles|Estados Unidos|US
SAN|San Diego|Estados Unidos|US
SFO|San Francisco|Estados Unidos|US
SEA|Seattle|Estados Unidos|US
HNL|Honolulu|Estados Unidos|US
YYZ|Toronto|Canadá|CA|YTO
YUL|Montreal|Canadá|CA
YVR|Vancouver|Canadá|CA
MAD|Madrid|España|ES
BCN|Barcelona|España|ES
SVQ|Sevilla|España|ES
LIS|Lisboa|Portugal|PT
OPO|Oporto|Portugal|PT
CDG|París|Francia|FR|PAR
NCE|Niza|Francia|FR
LYS|Lyon|Francia|FR
FCO|Roma|Italia|IT|ROM
VCE|Venecia|Italia|IT
FLR|Florencia|Italia|IT
MXP|Milán|Italia|IT|MIL
AMS|Ámsterdam|Países Bajos|NL
BRU|Bruselas|Bélgica|BE
BER|Berlín|Alemania|DE
MUC|Múnich|Alemania|DE
FRA|Frankfurt|Alemania|DE
LHR|Londres|Reino Unido|GB|LON
ZRH|Zúrich|Suiza|CH
VIE|Viena|Austria|AT
PRG|Praga|República Checa|CZ
ATH|Atenas|Grecia|GR
IST|Estambul|Turquía|TR
DXB|Dubái|Emiratos Árabes Unidos|AE
TLV|Tel Aviv|Israel|IL
CAI|El Cairo|Egipto|EG
PEK|Pekín|China|CN|BJS
PVG|Shanghái|China|CN|SHA
HKG|Hong Kong|Hong Kong|HK
HND|Tokio|Japón|JP|TYO
KIX|Osaka|Japón|JP|OSA
ICN|Seúl|Corea del Sur|KR|SEL
BKK|Bangkok|Tailandia|TH
HKT|Phuket|Tailandia|TH
SIN|Singapur|Singapur|SG
SYD|Sídney|Australia|AU
MEL|Melbourne|Australia|AU
AKL|Auckland|Nueva Zelanda|NZ`;
export const AEROPUERTOS=T.split('\n').map(l=>{const[c,ciudad,pais,iso,grupo]=l.split('|');return{c,ciudad,pais,iso,grupo:grupo||''}});
export const PORCODIGO=Object.fromEntries(AEROPUERTOS.map(a=>[a.c,a]));
/* grupos: buscar "Nueva York" revisa JFK, LGA y EWR a la vez */
export const GRUPOS={NYC:['Nueva York (todos)',['JFK','LGA','EWR']],WAS:['Washington D.C. (todos)',['IAD','DCA','BWI']]};
/* Países que piden visa con pasaporte hondureño: misma lista que la página pública (revisada dic-2026) */
/* webs oficiales de las aerolíneas, por su código */
export const AEROLINEAS=[['CM','Copa','https://www.copaair.com'],['AV','Avianca','https://www.avianca.com'],['UA','United','https://www.united.com'],['AA','American','https://www.aa.com'],['AM','Aeroméxico','https://www.aeromexico.com'],['Y4','Volaris','https://www.volaris.com'],['B6','JetBlue','https://www.jetblue.com'],['F9','Frontier','https://www.flyfrontier.com'],['VB','Viva','https://www.vivaaerobus.com'],['DL','Delta','https://www.delta.com'],['IB','Iberia','https://www.iberia.com'],['UX','Air Europa','https://www.aireuropa.com'],['LA','LATAM','https://www.latamairlines.com'],['AF','Air France','https://www.airfrance.com'],['KL','KLM','https://www.klm.com'],['LH','Lufthansa','https://www.lufthansa.com'],['TK','Turkish Airlines','https://www.turkishairlines.com'],['AC','Air Canada','https://www.aircanada.com'],['QF','Qantas','https://www.qantas.com'],['JL','Japan Airlines','https://www.jal.com']].map(([c,n,web])=>({c,n,web}));
export const VISA={US:'Estados Unidos',MX:'México',CN:'China',TH:'Tailandia',AU:'Australia'};
export const limpio=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export const buscarAeropuerto=(q,n=7)=>{
  const s=limpio(q);if(!s)return[];const P=[];
  for(const[g,[nombre,cods]]of Object.entries(GRUPOS)){const t=limpio(nombre);if(t.startsWith(s)||g.toLowerCase()===s)P.push([-1,{c:g,ciudad:nombre,pais:'Estados Unidos',iso:'US',grupo:g,nota:cods.join(', ')}])}
  for(const a of AEROPUERTOS){const c=a.c.toLowerCase(),k=limpio(a.ciudad),p=limpio(a.pais);
    const r=c===s?0:k.startsWith(s)?1:p.startsWith(s)?2:(' '+k).includes(' '+s)?3:s.length>3&&(s.includes(k)||k.includes(s))?4:9;if(r<9)P.push([r,a])}
  return P.sort((x,y)=>x[0]-y[0]).slice(0,n).map(v=>v[1]);
};
