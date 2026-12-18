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
        g.evaluate("()=>{const d=document.querySelector('#menu details');d.open=true;d.lastElementChild.style.cssText='background:none';d.lastElementChild.innerHTML=['Página de acordes 1','Página de acordes 2','Página de acordes 3'].map(t=>`<p style=\"margin:0;padding:11px 14px;border-top:1px solid #333;color:#f4f4f5\">${t}</p>`).join('')}"); y = max(0, tope('#busq') - 18); foto(1, [['#find', 1], ['#ir', 2], ['#menu details', 3]], y)
        g.fill('#find', '')
        # 2 agregar
        ir('agregar'); g.fill('#at', 'Carretera de abril'); g.fill('#aa', 'Canción de muestra'); g.fill('#ax', 'G           D\nAquí va la letra\nEm        C\ncon sus acordes encima')
        g.evaluate("document.getElementById('ax').style.cssText='height:118px;min-height:0'"); g.evaluate("document.activeElement.blur();document.getElementById('files').parentNode.style.display='none'"); foto(2, [['#paste', 1], ['#at', 2], ['#save', 3]], max(0, tope('#at') - 34))
        g.click('#clr') 
        # 3 digitación
        ir('canciones'); g.locator('#list .open').first.click(); g.wait_for_timeout(250); g.locator('#sheet b[data-c]').nth(3).evaluate('e=>e.click()'); g.wait_for_timeout(300)
        foto(3, [['#dl button', 2, 1]], max(0, tope('#dig') - 6)); dig = Image.open(RAIZ / 'ayuda' / '3.webp').convert('RGB'); g.click('[data-cierra=dig]')
        # arriba la letra con el acorde marcado, abajo el cuadro que se abre
        y = tope('#sheet'); g.evaluate(MARCA, [['#sheet b[data-c]', 1, 3]]); a = Image.open(io.BytesIO(g.screenshot(clip={'x': 0, 'y': y - 14, 'width': W, 'height': 92}))).convert('RGB'); g.evaluate("document.querySelectorAll('.mk').forEach(e=>e.remove())")
        u = Image.new('RGB', (W * 2, H * 2)); u.paste(a, (0, 0)); u.paste(dig.crop((0, 0, W * 2, H * 2 - 184)), (0, 184)); u.save(RAIZ / 'ayuda' / '3.webp', quality=82, method=6)
        # 4 tono
        g.click('#tr'); g.wait_for_timeout(200); foto(4, [['.step', 1], ['#tr', 2]], max(0, tope('.ctl') - 16)); g.click('#tr')
        # 5 video
        g.evaluate("()=>{const i=document.getElementById('yt');i.value='https://youtu.be/abcdefghijk';i.dispatchEvent(new Event('change'))}"); g.wait_for_timeout(300)
        g.evaluate("document.getElementById('video').hidden&&document.getElementById('byt').click()"); g.wait_for_timeout(500); g.evaluate("document.getElementById('vcon')&&(document.getElementById('vcon').hidden=true);document.getElementById('byt').scrollIntoView({inline:'center'})")
        r = g.evaluate("(()=>{const r=document.getElementById('video').getBoundingClientRect();return [r.top,r.bottom]})()"); print('video', r); foto(5, [['#byt', 1], ['#vbar', 2]], tope('.barra') - 8); g.evaluate("document.getElementById('vidX').click()")
        # 6 repertorio
        ir('canciones'); g.evaluate("document.getElementById('goLive').disabled=false"); foto(6, [['#list [data-set]', 1], ['#goLive', 2]], max(0, tope('#list') + 2))
        # 7 perfil
        ir('equipos'); g.wait_for_timeout(200); g.evaluate("document.querySelectorAll('#v-equipos .pf').forEach(e=>e.style.marginBottom='10px')"); foto(7, [['#nuC', 1], ['#nuE', 2]], max(0, tope('#nuC') - 14))
finally: srv.kill()
