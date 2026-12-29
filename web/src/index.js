// Solo atiende los videos. Safari (iPhone, iPad y Mac) pide el video por partes
// y no lo reproduce si el servidor no responde con esa parte (código 206).
export default {
  async fetch(request, env) {
    const pedido = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range') || '');
    const limpia = new Request(request.url, { method: 'GET' });
    const archivo = await env.ASSETS.fetch(limpia);
    if (!archivo.ok) return archivo;

    const datos = await archivo.arrayBuffer();
    const total = datos.byteLength;
    const cabeceras = new Headers(archivo.headers);
    cabeceras.set('Accept-Ranges', 'bytes');
    const cuerpo = (b) => (request.method === 'HEAD' ? null : b);

    if (!pedido || (!pedido[1] && !pedido[2])) {
      cabeceras.set('Content-Length', String(total));
      return new Response(cuerpo(datos), { headers: cabeceras });
    }
    const inicio = pedido[1] ? Number(pedido[1]) : Math.max(0, total - Number(pedido[2]));
    const fin = pedido[1] && pedido[2] ? Math.min(Number(pedido[2]), total - 1) : total - 1;
    if (inicio > fin) {
      return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${total}` } });
    }
    cabeceras.set('Content-Range', `bytes ${inicio}-${fin}/${total}`);
    cabeceras.set('Content-Length', String(fin - inicio + 1));
    return new Response(cuerpo(datos.slice(inicio, fin + 1)), { status: 206, headers: cabeceras });
  }
};
