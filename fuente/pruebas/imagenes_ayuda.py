# Regenera las imágenes de la ayuda a partir de la app real, con la canción de muestra.
# Uso: python3 pruebas/imagenes_ayuda.py   (necesita playwright y pillow)
import io, pathlib, subprocess, time
from PIL import Image
from playwright.sync_api import sync_playwright
RAIZ = pathlib.Path(__file__).resolve().parents[2]; W, H = 390, 340
MARCA = """L=>{document.querySelectorAll('.mk').forEach(e=>e.remove());const T=document.querySelector('dialog[open]')||document.body,o=T===document.body?{left:0,top:0}:T.getBoundingClientRect();L.forEach(([q,n,i],k)=>{const e=document.querySelectorAll(q)[i||0],r=e.getBoundingClientRect(),d=document.createElement('div');d.className='mk';const x=Math.max(4,r.left-4),y=Math.max(4,r.top-4),w=Math.min(innerWidth-4-x,r.width+8);d.style.cssText=`position:fixed;z-index:2147483647;left:${x-o.left}px;top:${y-o.top}px;width:${w}px;height:${r.height+8}px;border:3px solid #ffb84d;border-radius:14px;pointer-events:none;box-sizing:border-box`;const b=document.createElement('span');b.textContent=n;b.style.cssText='position:absolute;left:-3px;top:-13px;width:25px;height:25px;border-radius:50%;background:#e6b56c;color:#14100a;font:700 14px/25px sans-serif;text-align:center;box-shadow:0 0 0 2px #000';if(r.width<40){b.style.left='calc(100% + 1px)';b.style.top='2px'}else if(x>innerWidth/2-20||q.includes('details')||q==='#at'){b.style.left='auto';b.style.right='-3px'}d.append(b);T.append(d)})}"""
srv = subprocess.Popen(['python3', '-m', 'http.server', '8139', '-d', str(RAIZ)], stdout=-3, stderr=-3); time.sleep(1)
try:
    with sync_playwright() as p:
        c = p.chromium.launch().new_context(viewport={'width': W, 'height': 700}, device_scale_factor=2, service_workers='block', reduced_motion='reduce')
        c.route('https://www.youtube.com/**', lambda r: r.fulfill(content_type='text/html; charset=utf-8', body='<body style="margin:0;height:100vh;display:grid;place-items:center;background:linear-gradient(140deg,#5b4630,#1b2430);font:600 15px sans-serif;color:#fff">Video de la canción'))
        c.route('https://cse.google.com/**', lambda r: r.abort())
        g = c.new_page(); g.goto('http://localhost:8139/'); g.wait_for_selector('html[data-listo]')
        g.evaluate("localStorage.setItem('mis-acordes-ayuda','1')"); g.reload(); g.wait_for_selector('html[data-listo]')
        g.add_style_tag(content='#aviso{display:none!important}')
        ir = lambda v: (g.evaluate('v=>{location.hash=v}', v), g.wait_for_timeout(250))
        def foto(n, marcas, y=0):
            g.evaluate(MARCA, marcas); g.wait_for_timeout(80); g.mouse.move(0, 0)
            i = Image.open(io.BytesIO(g.screenshot(clip={'x': 0, 'y': y, 'width': W, 'height': H}))).convert('RGB')
            i.save(RAIZ / 'ayuda' / f'{n}.webp', quality=82, method=6); g.evaluate("document.querySelectorAll('.mk').forEach(e=>e.remove())")
        tope = lambda q: g.evaluate("q=>document.querySelector(q).getBoundingClientRect().top", q)
        # 1 buscar
        g.fill('#find', 'nombre de la canción'); g.click('#ir'); g.wait_for_timeout(400)
        g.evaluate("()=>{const d=document.querySelector('#menu details');d.open=true;d.lastElementChild.style.cssText='background:none';d.lastElementChild.innerHTML=['Página de acordes 1','Página de acordes 2','Página de acordes 3'].map(t=>`<p style=\"margin:0;padding:11px 14px;border-top:1px solid #333;color:#f4f4f5\">${t}</p>`).join('')}"); foto('buscar', [['#find', 1], ['#ir', 2]], 0)
        g.evaluate("document.getElementById('menu').scrollIntoView()"); g.evaluate("document.querySelectorAll('#menu details p').forEach((e,k)=>e.id='pg'+k)"); foto('paginas', [['#menu summary', 1], ['#pg0', 2]], max(0, tope('#menu summary') - 70))
        g.fill('#find', '')
        # 2 agregar
        ir('agregar'); g.fill('#at', 'Carretera de abril'); g.fill('#aa', 'Canción de muestra'); g.fill('#ax', 'G           D\nAquí va la letra\nEm        C\ncon sus acordes encima')
        g.evaluate("document.getElementById('ax').style.cssText='height:118px;min-height:0'"); g.evaluate("document.activeElement.blur();document.getElementById('files').parentNode.style.display='none'"); foto('pegar', [['#paste', 1], ['#at', 2], ['#save', 3]], max(0, tope('#at') - 34)); foto('guardar', [['#at', 1], ['#save', 2]], max(0, tope('#at') - 34))
        g.click('#clr') 
        # 3 digitación
        ir('canciones'); g.locator('#list .open').first.click(); g.wait_for_timeout(250); g.locator('#sheet b[data-c]').nth(3).evaluate('e=>e.click()'); g.wait_for_timeout(300)
        foto('acordes', [['#dl button', 2, 1]], max(0, tope('#dig') - 6)); dig = Image.open(RAIZ / 'ayuda' / 'acordes.webp').convert('RGB'); g.click('[data-cierra=dig]')
        # arriba la letra con el acorde marcado, abajo el cuadro que se abre
        y = tope('#sheet'); g.evaluate(MARCA, [['#sheet b[data-c]', 1, 3]]); a = Image.open(io.BytesIO(g.screenshot(clip={'x': 0, 'y': y - 14, 'width': W, 'height': 92}))).convert('RGB'); g.evaluate("document.querySelectorAll('.mk').forEach(e=>e.remove())")
        u = Image.new('RGB', (W * 2, H * 2)); u.paste(a, (0, 0)); u.paste(dig.crop((0, 0, W * 2, H * 2 - 184)), (0, 184)); u.save(RAIZ / 'ayuda' / 'acordes.webp', quality=82, method=6)
        # 4 tono
        g.click('#tr'); g.wait_for_timeout(200); foto('tono', [['.step', 1], ['#tr', 2]], max(0, tope('.ctl') - 16)); g.click('#tr')
        # 5 video
        g.evaluate("()=>{const i=document.getElementById('yt');i.value='https://youtu.be/abcdefghijk';i.dispatchEvent(new Event('change'))}"); g.wait_for_timeout(300)
        g.evaluate("document.getElementById('video').hidden&&document.getElementById('byt').click()"); g.wait_for_timeout(500); g.evaluate("document.getElementById('vcon')&&(document.getElementById('vcon').hidden=true);document.getElementById('byt').scrollIntoView({inline:'center'})")
        r = g.evaluate("(()=>{const r=document.getElementById('video').getBoundingClientRect();return [r.top,r.bottom]})()"); print('video', r); foto('video', [['#byt', 1], ['#vbar', 2]], tope('.barra') - 8); g.evaluate("document.getElementById('vidX').click()")
        # 6 repertorio
        ir('canciones'); g.evaluate("document.getElementById('goLive').disabled=false"); foto('repertorio', [['#list [data-set]', 1], ['#goLive', 2]], max(0, tope('#list') + 2))
        # 7 perfil
        ir('equipos'); g.wait_for_timeout(200); g.evaluate("document.querySelectorAll('#v-equipos .pf').forEach(e=>e.style.marginBottom='10px')"); foto('perfil', [['#nuC', 1], ['#nuE', 2]], max(0, tope('#nuC') - 14))
        # Dibujos del navegador: genéricos, no son de ninguna marca ni de ninguna página real
        css = '''*{box-sizing:border-box}body{margin:0;width:390px;height:340px;background:#0b0b0c;font:14px "Hanken Grotesk",system-ui,sans-serif;color:#f4f4f5;overflow:hidden;position:relative}.url{height:40px;background:#26262a;display:flex;align-items:center;gap:8px;padding:0 12px}.url i{width:10px;height:10px;border-radius:50%;background:#55555c}.url b{flex:1;height:26px;border-radius:13px;background:#37373d;color:#b9b9c0;font-weight:400;font-size:12px;line-height:26px;padding:0 12px;margin-left:8px}.bar{height:40px;background:#1c1c20;border-bottom:1px solid #333;display:flex;align-items:center;gap:8px;padding:0 10px;font-size:12px;color:#b9b9c0}.chip{padding:5px 10px;border-radius:8px;background:#2c2c31}.env{background:#e6b56c;color:#14100a;font-weight:700;border-radius:10px;padding:6px 12px;font-size:13px;white-space:nowrap}.n{position:absolute;width:26px;height:26px;border-radius:50%;background:#e6b56c;color:#14100a;font:700 14px/26px sans-serif;text-align:center;box-shadow:0 0 0 2px #000;z-index:3}.r{position:absolute;border:3px solid #ffb84d;border-radius:12px;z-index:2}.pag{background:#f5f5f4;color:#222;position:absolute;left:0;right:0;bottom:0}.pag h2{margin:0;font-size:19px}.pag pre{margin:10px 0 0;font:13px/1.5 ui-monospace,monospace;white-space:pre}.pag pre b{color:#b25a00}svg{position:absolute;left:0;top:0;z-index:2}'''
        LET = '<b>G               D</b>\nSalgo temprano con niebla en el cristal\n<b>Em              C</b>\nllevo tu nombre en la maleta'
        NAV = '<div class="url"><i></i><i></i><i></i><b>%s</b></div>'
        dib = {
            'boton': NAV % 'Mis Acordes' + '<div class="bar"><span class="chip">Correo</span><span class="chip">Noticias</span><span class="env" style="opacity:.45;outline:2px dashed #e6b56c;background:none;color:#e6b56c">Enviar a Mis Acordes</span></div><div class="r" style="left:4px;top:42px;width:382px;height:36px"></div><span class="n" style="left:350px;top:66px">1</span><svg width="390" height="340" fill="none" stroke="#ffb84d" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M196 226C150 190 235 150 212 92M198 106l13-16 17 12"/></svg><div style="position:absolute;left:0;right:0;top:232px;text-align:center"><span class="env" style="font-size:17px;padding:12px 20px;border-radius:14px;display:inline-block">Enviar a Mis Acordes</span><p style="color:#a1a1aa;margin:14px 0 0">Mantén el clic y arrástralo hasta la barra</p></div><span class="n" style="left:76px;top:222px">2</span>',
            'clic': NAV % 'pagina-de-acordes' + '<div class="bar"><span class="chip">Correo</span><span class="chip">Noticias</span><span class="env">Enviar a Mis Acordes</span></div><div class="r" style="left:140px;top:41px;width:170px;height:38px"></div><span class="n" style="left:300px;top:30px">1</span><div class="pag" style="top:80px;padding:14px 18px"><h2>Carretera de abril</h2>Canción de muestra<pre>' + LET + '</pre></div><svg width="390" height="340" fill="none" stroke="#ffb84d" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M340 62c34 40 30 90 2 136M356 190l-15 12-8-18"/></svg><div style="position:absolute;right:14px;bottom:14px;width:262px;background:#111;border-radius:16px;padding:14px 16px;box-shadow:0 10px 34px #0009;z-index:3"><b style="color:#e6b56c">Mis Acordes</b><div style="background:#232326;border-radius:9px;padding:7px 11px;margin:9px 0">Carretera de abril</div><span style="background:#f4f4f5;color:#111;border-radius:10px;padding:7px 13px;font-weight:700;display:inline-block">Guardar y tocar</span></div><span class="n" style="right:264px;bottom:112px">2</span>',
            'copiar': NAV % 'pagina-de-acordes' + '<div class="pag" style="top:40px;padding:14px 18px"><h2>Carretera de abril</h2>Canción de muestra<pre style="margin-top:62px"><span style="background:#ffdca6;display:inline-block;width:100%%">'.replace('%%','%') + LET + '</span></pre></div><div style="position:absolute;left:92px;top:108px;background:#1c1c1e;border-radius:12px;display:flex;font-size:15px;z-index:3"><b style="padding:11px 18px">Copiar</b><span style="padding:11px 16px;border-left:1px solid #444;color:#a1a1aa">Seleccionar todo</span></div><div class="r" style="left:88px;top:104px;width:88px;height:48px"></div><span class="n" style="left:74px;top:94px">2</span><i style="position:absolute;left:11px;top:152px;width:14px;height:14px;border-radius:50%;background:#e6b56c;z-index:2"></i><i style="position:absolute;left:236px;top:226px;width:14px;height:14px;border-radius:50%;background:#e6b56c;z-index:2"></i><span class="n" style="left:350px;top:146px">1</span>',
        }
        fam = g.evaluate("getComputedStyle(document.body).fontFamily")
        for n, h in dib.items():
            g.evaluate("([c,h])=>{document.querySelectorAll('.capa').forEach(e=>e.remove());const d=document.createElement('div');d.className='capa';d.style.cssText='position:fixed;inset:0 auto auto 0;z-index:2147483647';d.attachShadow({mode:'open'}).innerHTML='<style>'+c.replaceAll('body{','.lienzo{')+'</style><div class=\"lienzo\">'+h+'</div>';document.body.append(d)}", [css.replace('"Hanken Grotesk",system-ui,sans-serif', fam.replace("'", '"')), h]); g.wait_for_timeout(100)
            Image.open(io.BytesIO(g.screenshot(clip={'x': 0, 'y': 0, 'width': W, 'height': H}))).convert('RGB').save(RAIZ / 'ayuda' / f'{n}.webp', quality=84, method=6)
finally: srv.kill()
