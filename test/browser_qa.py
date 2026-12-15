"""Local-only Chromium checks; QA data is never the production catalog."""
from pathlib import Path
import os, subprocess, time, urllib.request
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
base='http://127.0.0.1:4189'
server=subprocess.Popen(['node','src/server.js'],cwd=root,env={**os.environ,'QA_MODE':'1','PORT':'4189'},stdout=subprocess.DEVNULL)
checks=[]
def check(name,condition):
    assert condition,name
    checks.append(name)
try:
    for _ in range(50):
        try: urllib.request.urlopen(base,timeout=.2);break
        except OSError: time.sleep(.1)
    (root/'screenshots').mkdir(exist_ok=True)
    with sync_playwright() as pw:
        chrome=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').exists() else None)
        browser=pw.chromium.launch(**({'executable_path':chrome} if chrome else {}))
        page=browser.new_page(viewport={'width':1440,'height':1000})
        errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
        def go(path):
            page.goto(base+path);page.locator('h1').wait_for()
        go('/shop');check('catalog shows all QA products',page.locator('.tile').count()==3)
        card=page.locator('.tile').first
        card.get_by_role('button',name='M',exact=True).click()
        card.get_by_role('button',name='Увеличить количество').click()
        check('variant and quantity price', '3\xa0200' in card.locator('.price').inner_text() or '3 200' in card.locator('.price').inner_text())
        card.get_by_role('button',name='В корзину',exact=True).click()
        card.get_by_role('button',name='В избранное',exact=True).click()
        go('/favorites');check('favorite persists across navigation',page.locator('.tile').count()==1)
        go('/cart');check('cart variant retained','M' in page.locator('.line').inner_text());check('cart quantity retained',page.locator('.qty input').input_value()=='2')
        page.reload();page.locator('h1').wait_for();check('cart survives reload',page.locator('.qty input').input_value()=='2')
        go('/shop?category=bukety');check('category filtering',page.locator('.tile').count()==1)
        page.get_by_role('searchbox').fill('нет совпадений');check('search filtering',page.locator('.tile').count()==0)
        go('/products/qa-1');check('four gallery slots',page.locator('.gallery-thumbs button').count()==4);page.get_by_role('button',name='В вазе',exact=True).click();check('gallery selection', 'В вазе' in page.locator('.gallery-main').inner_text());check('photo label', 'Тестовый размер S' in page.locator('.gallery-main').inner_text());check('initial composition', '3 шт.' in page.locator('.composition').inner_text());page.get_by_role('button',name='M',exact=True).click();check('variant composition', '7 шт.' in page.locator('.composition').inner_text())
        go('/constructor');page.get_by_role('button',name='9',exact=True).click();page.locator('.tile').first.get_by_role('button',name='Добавить в букет').click();check('preset and minimum handled','× 9' in page.locator('.summary').inner_text())
        page.get_by_role('button',name='+ букет',exact=True).click();check('second bouquet independent','Пусто' in page.locator('.summary').inner_text())
        page.get_by_role('button',name='Охапка для вазы').click();page.get_by_role('button',name='Экзотика',exact=True).click();check('flower category filter',page.locator('.tile').count()==1)
        page.locator('.tile').first.get_by_role('button',name='Добавить в букет').click();page.locator('.summary').get_by_role('button',name='В корзину').click()
        go('/cart');check('custom bouquet added',page.locator('.line').count()==2);check('loose format preserved','Охапка' in page.locator('.line').last.inner_text())
        page.locator('.line').last.get_by_role('button',name='Удалить Собранная композиция').click();check('cart remove',page.locator('.line').count()==1)
        go('/constructor');page.get_by_role('button',name='Букет 1',exact=False).first.click();check('first bouquet survives navigation','× 9' in page.locator('.summary').inner_text())
        for path in ['/about','/delivery','/returns','/privacy','/terms','/profile','/checkout']:
            go(path);check('disabled route '+path,'Функция отключена' in page.locator('main').inner_text())
        for width,height,name in [(1440,1000,'desktop'),(768,1024,'tablet'),(390,844,'mobile')]:
            page.set_viewport_size({'width':width,'height':height})
            for path,slug in [('/','home'),('/shop','catalog'),('/constructor','constructor'),('/cart','cart'),('/products/qa-1','product'),('/favorites','favorites')]:
                go(path);check(f'no horizontal overflow {name} {slug}',page.evaluate('document.documentElement.scrollWidth <= innerWidth'))
                if slug in ['catalog','constructor','product']:
                    page.screenshot(path=str(root/'screenshots'/f'{slug}-{name}.png'),full_page=True,animations='disabled')
        check('no JS exceptions',not errors);browser.close()
    print(f'{len(checks)} browser checks passed')
    for c in checks: print('PASS',c)
finally:
    server.terminate();server.wait(timeout=5)
