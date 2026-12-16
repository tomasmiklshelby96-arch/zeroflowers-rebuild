"""Read-only public reference audit, and local candidate screenshots. Never submit orders."""
import json, os, time
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path("screenshots/reference-audit")
ROOT.mkdir(parents=True,exist_ok=True)
ORIGINAL="https://zeroflowers.ru"
CANDIDATE="http://127.0.0.1:4173"
sizes=[(1440,1000),(768,1024),(390,844)]
pages=[("/", "home"),("/shop","shop"),("/constructor","constructor"),("/products/roza-mondial-belaya","product"),("/about","about"),("/delivery","delivery"),("/cart","cart"),("/favorites","favorites"),("/returns","returns")]
report=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True)
    for width,height in sizes:
        for path,name in pages:
            if name!="home" and width==768:
                continue
            for site,base in [("original",ORIGINAL),("candidate",CANDIDATE)]:
                ctx=browser.new_context(viewport={"width":width,"height":height},device_scale_factor=1,reduced_motion="reduce",locale="ru-RU")
                page=ctx.new_page()
                record={"site":site,"route":path,"viewport":[width,height]}
                try:
                    response=page.goto(base+path,wait_until="domcontentloaded",timeout=20000)
                    record["http"]=response.status if response else None
                    page.wait_for_timeout(1200)
                    try: page.evaluate("Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,2000))])")
                    except Exception: pass
                    record.update(page.evaluate("""() => {
                      const nodes=Array.from(document.querySelectorAll('header,nav,main,h1,h2,main img,main button,main a')).filter(e=>e.getBoundingClientRect().width>0).slice(0,100);
                      return {title:document.title,scrollWidth:document.documentElement.scrollWidth,images:Array.from(document.images).filter(i=>i.getBoundingClientRect().width>0).map(i=>({src:i.currentSrc,loaded:i.complete&&i.naturalWidth>0})),elements:nodes.map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {tag:e.tagName,text:(e.innerText||e.getAttribute('alt')||'').trim().slice(0,100),rect:[r.x,r.y,r.width,r.height],font:s.fontFamily,size:s.fontSize,weight:s.fontWeight,line:s.lineHeight,color:s.color,background:s.backgroundColor,radius:s.borderRadius}})}
                    }"""))
                    page.screenshot(path=str(ROOT/f"{site}-{name}-{width}x{height}.png"),timeout=15000,animations="disabled")
                except Exception as exc:
                    record["error"]=str(exc)
                finally:
                    report.append(record)
                    ctx.close()
    browser.close()
(ROOT/"measurements.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
errors=[x for x in report if x.get("error") or x.get("http")!=200]
print(f"Captured {len(report)-len(errors)} of {len(report)} requested page/viewport checks")
if errors: raise SystemExit(1)
