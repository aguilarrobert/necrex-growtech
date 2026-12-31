"""Arma la página: python3 build.py -> ../web/public/growth/index.html"""
import json,re,pathlib
A=pathlib.Path(__file__).parent; lee=lambda n:(A/n).read_text(encoding='utf-8')
j=lambda x:json.dumps(x,ensure_ascii=False).replace('</','<\\/')
d=json.loads(lee('dibujos.json')); L=lee('growth.svg')
L=re.sub(r'<svg [^>]*viewBox="([^"]+)"[^>]*>',r'<svg role="img" aria-label="NECREX GROWTH" viewBox="\1" style="width:100%;height:auto">',L); L=re.sub(r'<title>.*?</title>','',L)
s=lee('src.html').replace('%LOGO%',L).replace('%ICONS%',j(d['iconos'])).replace('%SCENES%',j(d['escenas'])).replace('%EJEMPLOS%',j(json.loads(lee('ejemplos.json'))))
s=s.replace('<title>','<link rel="icon" href="/icono-pequeno.svg">\n<title>',1)
o=A.parent/'web/public/growth/index.html'; o.parent.mkdir(parents=True,exist_ok=True); o.write_text(s,encoding='utf-8'); print(o,len(s))
