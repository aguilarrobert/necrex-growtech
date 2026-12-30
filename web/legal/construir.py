"""Arma privacidad.html y terminos.html a partir de los .md y datos.json.

  python3 construir.py             -> web/public (solo si no falta ningún dato)
  python3 construir.py --borrador DIR -> DIR, con los datos que faltan marcados
"""
import html, json, pathlib, re, sys

AQUI = pathlib.Path(__file__).resolve().parent
NOMBRES = {'RAZON_SOCIAL': 'razón social', 'RTN': 'RTN', 'DIRECCION': 'dirección', 'CORREO': 'correo', 'FECHA': 'fecha'}
datos = json.loads((AQUI / 'datos.json').read_text('utf-8'))
borrador = len(sys.argv) == 3 and sys.argv[1] == '--borrador'
faltan = [k for k in NOMBRES if not datos.get(k, '').strip()]
if len(sys.argv) > 1 and not borrador:
    sys.exit(__doc__)
if faltan and not borrador:
    sys.exit('No se arma: falta ' + ', '.join(NOMBRES[k] for k in faltan) + ' en datos.json')
salida = pathlib.Path(sys.argv[2]) if borrador else AQUI.parent / 'public'
salida.mkdir(parents=True, exist_ok=True)

def linea(t):
    t = html.escape(t, quote=False)
    t = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', t)
    t = re.sub(r'\[([^\]]+)\]\(([^)]+)\)', r'<a href="\2">\1</a>', t)
    def dato(m):
        k = m[1]
        v = datos.get(k, '').strip()
        if not v:
            return f'<mark>[Pendiente: {NOMBRES[k]}]</mark>'
        v = html.escape(v)
        return f'<a href="mailto:{v}">{v}</a>' if k == 'CORREO' else v
    return re.sub(r'\{\{(\w+)\}\}', dato, t)

def cuerpo(md):
    fuera = []
    for b in re.split(r'\n\s*\n', md.strip()):
        if m := re.match(r'(#{1,2}) (.+?)(?: \{#(\w+)\})?$', b):
            n = len(m[1]); i = f' id="{m[3]}"' if m[3] else ''
            fuera.append(f'<h{n}{i}>{linea(m[2])}</h{n}>')
        elif b.startswith('- '):
            fuera.append('<ul>' + ''.join(f'<li>{linea(x[2:])}</li>' for x in b.split('\n')) + '</ul>')
        elif re.match(r'\d+\. ', b):
            fuera.append('<ol>' + ''.join('<li>' + linea(re.sub(r'^\d+\. ', '', x)) + '</li>' for x in b.split('\n')) + '</ol>')
        else:
            fuera.append(f'<p>{linea(b)}</p>')
    return '\n'.join(fuera)

PAGINA = '''<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{titulo} | NECREX</title>
<meta name="description" content="{titulo} de NECREX, San Pedro Sula, Honduras.">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#0D0D10">
<link rel="icon" href="/icono-pequeno.svg">
<link rel="stylesheet" href="/legal.css">
</head>
<body>
<header><a href="/"><img src="/logotipo-fondo-negro.svg" alt="NECREX, inicio" width="136" height="24"></a><a href="{otra}">{otra_t}</a></header>
<main>
{cuerpo}
</main>
<footer><a href="/privacidad">Política de privacidad</a><a href="/terminos">Términos y condiciones</a><span>NECREX, San Pedro Sula, Honduras</span></footer>
</body>
</html>
'''
PAG = {'privacidad': ('Política de privacidad', '/terminos', 'Términos'), 'terminos': ('Términos y condiciones', '/privacidad', 'Privacidad')}
for n, (titulo, otra, otra_t) in PAG.items():
    md = (AQUI / f'{n}.md').read_text('utf-8')
    (salida / f'{n}.html').write_text(PAGINA.format(titulo=titulo, otra=otra, otra_t=otra_t, cuerpo=cuerpo(md)), 'utf-8')
print('Listo en', salida, '| faltan:', ', '.join(NOMBRES[k] for k in faltan) or 'nada')
