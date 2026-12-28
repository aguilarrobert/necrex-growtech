/* CONFIGURACIÓN DE FLY & EXPLORE. Todo lo propio del negocio va aquí; para otra empresa se escribe otro archivo como este.
   Lo que está en "informacion" se le manda a la IA. NUNCA pongas aquí cargos, utilidad ni comisión: eso vive solo en la cabina. */
export const EMPRESA={
  nombre:'Fly & Explore',
  cabina:'https://flyandexplorehn.com/cabina',
  tasa:26.98,
  vigenciaDias:3,
  asesores:['Robert'],
  origenes:['Web','Instagram','Facebook','TikTok','Referido','Directo'],
  servicios:['Vuelo','Vuelo y hospedaje','Paquete Roatán','Paquete de verano','Tour por Europa','Visa'],
  etapas:['Nuevo','Datos incompletos','Por cotizar','Cotizada','En seguimiento','Confirmada','Pagada','Viaje realizado','Perdida'],
  ganadas:['Confirmada','Pagada','Viaje realizado'],
  motivosPerdida:['Precio','Compró en otro lado','Cambió de planes','No respondió','No obtuvo visa','Otro'],
  informacion:`Fly & Explore es una agencia de viajes de San Pedro Sula, Honduras. Vende vuelos, hospedaje, paquetes y tours, y da asesoría para visas.
Oficina: Colonia Universidad, 20 calle, 12 avenida N.O., Plaza Universidad, Local #4, San Pedro Sula.
Vuelos y hospedaje: solo ida, ida y vuelta o multidestino. Se cotizan a la medida.
Paquetes a Roatán, Hotel Henry Morgan, todo incluido (viaje, traslado, hospedaje y comida). Modalidades: ferry, vuelo desde San Pedro Sula o chárter desde Tegucigalpa.
Paquetes de verano todo incluido: Cancún, Punta Cana y Panamá, 4 días y 3 noches, con vuelo, hospedaje, traslados, comida y tours. Roatán, 3 días y 2 noches.
Tours por Europa: España, Portugal, Francia, Italia, Países Bajos, Bélgica y Alemania. Un solo país o varios.
Asesoría de visas: orientación y gestión de documentos. La decisión es del consulado.
Otros destinos: Suramérica, México, Estados Unidos y Asia.
Las cotizaciones tienen 3 días de vigencia. Las tarifas y la disponibilidad pueden cambiar hasta confirmar la reserva con el anticipo.
Todas las ofertas llevan la leyenda "Aplican restricciones".`,
  reglas:[
    'No inventes tarifas, horarios, disponibilidad, requisitos migratorios ni políticas de aerolíneas. Si falta el dato, dilo y ofrece que un asesor lo confirme.',
    'Solo menciona un precio si aparece en "Cotización vigente".',
    'Nunca prometas la aprobación de una visa.',
    'No ofrezcas descuentos, reembolsos ni cambios.',
    'No des números de cuenta. El asesor envía la proforma con los datos de pago.',
    'Quejas, reembolsos, negaciones de visa y emergencias de viaje van a una persona.'
  ],
  rapidas:[
    ['Pedir datos','Con gusto te cotizo. ¿Me confirmas ciudad de salida, destino, fechas y cuántas personas viajan (con la edad de los niños)?'],
    ['Cotización enviada','Te acabo de enviar la cotización en PDF. Tiene 3 días de vigencia y las tarifas pueden cambiar hasta confirmar con el anticipo. Aplican restricciones.'],
    ['Visa','Te orientamos y gestionamos los documentos de tu visa. La aprobación la decide el consulado. ¿Para qué país la necesitas y qué día piensas viajar?'],
    ['Oficina','Nos encuentras en Colonia Universidad, 20 calle, 12 avenida N.O., Plaza Universidad, Local #4, San Pedro Sula.']
  ],
  /* Para escribir pasadas 24 horas. Meta debe aprobarlas antes de usarlas de verdad. */
  plantillas:[
    ['Seguimiento de cotización','Hola {nombre}, te escribe Fly & Explore. ¿Pudiste revisar la cotización de tu viaje a {destino}? Si quieres, revisamos fechas u opciones.'],
    ['Saldo pendiente','Hola {nombre}, te recordamos que tu viaje a {destino} tiene un saldo pendiente. Escríbenos y te ayudamos a completarlo.'],
    ['Retomar conversación','Hola {nombre}, ¿sigues interesado en viajar a {destino}? Con gusto retomamos tu solicitud donde la dejamos.']
  ]
};
