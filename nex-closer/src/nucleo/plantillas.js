/* Con qué arranca una empresa nueva. Después cada una cambia lo suyo en Ajustes, sin tocar código.
   tipo: abierta (sigue en venta), ganada o perdida. prob: qué tan probable es cerrar desde esa etapa. */
const E=(nombre,prob,tipo='abierta')=>({nombre,prob,tipo});
const ORIGENES=['WhatsApp','Anuncio','Instagram','Facebook','TikTok','Web','Referido','Directo'];
export const PLANTILLAS={
  general:{
    nombre:'General',moneda:'HNL',
    etapas:[E('Nuevo',10),E('En seguimiento',30),E('Interesado',50),E('Negociación',75),E('Ganado',100,'ganada'),E('Perdido',0,'perdida')],
    origenes:ORIGENES,motivos:['Precio','No contestó','Compró en otro lugar','No era el momento','Otro']
  },
  viajes:{
    nombre:'Agencia de viajes',moneda:'USD',
    etapas:[E('Nuevo',10),E('Datos incompletos',20),E('Por cotizar',35),E('Cotizada',50),E('En seguimiento',60),E('Confirmada',100,'ganada'),E('Pagada',100,'ganada'),E('Viaje realizado',100,'ganada'),E('Perdida',0,'perdida')],
    origenes:ORIGENES,motivos:['Precio','No contestó','Compró en otro lugar','Fechas','Visa','Otro']
  }
};
