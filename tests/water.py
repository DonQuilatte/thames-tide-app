"""The Water section, the seal's row and the station signs. From the web app root, run python3 tests/water.py.
SCREENSHOTS=folder saves pictures. LIVE=1 takes them with the real readings in place of the tests."""
import http.server, os, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.environ['SCREENSHOTS']) if 'SCREENSHOTS' in os.environ else None
LIVE=os.environ.get('LIVE')=='1'
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)+'/'
now=int(time.time()*1000)
def monitor(status,lat=51.49,lon=-.15,began=None,ended=None):
    return {"attributes":{"Status":status,"StatusStart":began,"LatestEventStart":None,"LatestEventEnd":ended,"Latitude":lat,"Longitude":lon}}
answer={"status":200,"json":{"features":[]}}
def route(r):
    a=r.request.url
    if a.startswith(url):return r.continue_()
    if LIVE:return r.continue_()
    allow={'Access-Control-Allow-Origin':'*'}
    if 'arcgis.com' in a:
        return r.abort() if answer["status"]==0 else r.fulfill(status=answer["status"],json=answer["json"],headers=allow)
    seal={"results":[{"observed_on":"2026-09-29"}]} if 'taxon_id=41687' in a else {"items":[],"results":[]}
    r.fulfill(status=200,json=seal,headers=allow)
with sync_playwright() as p:
    b=p.chromium.launch(headless=True)
    def page(width,height,ratio=1):
        ctx=b.new_context(viewport={'width':width,'height':height},device_scale_factor=ratio,locale='en-GB',timezone_id='America/New_York',service_workers='block')
        ctx.add_init_script("localStorage.setItem('tide.agreed',JSON.stringify('2026-12-31'))")
        ctx.route('**/*',route)
        pg=ctx.new_page();pg.set_default_timeout(20000);pg.errors=[]
        pg.on('pageerror',lambda e:pg.errors.append(str(e)))
        pg.goto(url);pg.wait_for_function('!!window.bridgeDisplay')
        return pg
    def show(pg,place):
        if LIVE:pg.wait_for_function('!asking')
        pg.evaluate("async n=>{go(null);bridge=n;aboutPlace();delete states[n];await load();go('near')}",place)
        return pg.evaluate("(()=>{const d=phone.factsOf.length,c=contextFor('near');VIEW=viewFor(shownTime(),{part:'frame',viewport(){}});const f=phone.factsOf(c).water;VIEW=undefined;return f})()")
    if LIVE:
        places=['Chelsea Bridge','Hammersmith Bridge','London Bridge','Kew Bridge','Sheerness','Southend-on-Sea']
        for name,(w,h) in {'phone':(393,852),'wide':(1280,900)}.items():
            pg=page(w,h,2)
            for place in places:
                f=show(pg,place);pg.wait_for_timeout(700)
                print(name,place,f['aside'],f['rows'],flush=True)
                if out:
                    stem=f"web-{name}-{place.split()[0].lower()}"
                    pg.screenshot(path=str(out/(stem+'.png')),full_page=True)
                    if place in('Chelsea Bridge','Sheerness'):
                        pg.click('#taps [aria-label="Water, details"]');pg.wait_for_timeout(300);pg.screenshot(path=str(out/(stem+'-sheet.png')));pg.keyboard.press('Escape')
                    if place in('Kew Bridge','Chelsea Bridge','Hammersmith Bridge'):
                        pg.evaluate('openAtlas()');pg.wait_for_timeout(900);pg.screenshot(path=str(out/(stem+'-map.png')));pg.click('#mapClose')
            assert not pg.errors,pg.errors
        if out:
            pg.evaluate("()=>{document.body.innerHTML='<canvas id=x width=1400 height=520 style=\"position:fixed;inset:0;background:#e7d3ac;width:700px;height:260px\"></canvas>';const c=$id('x').getContext('2d');c.scale(2,2);[1,2,3].forEach((m,i)=>{c.save();c.translate(110+i*220,80);phone.kit.station(c,m,96);c.restore();c.save();c.translate(110+i*220,190);phone.kit.station(c,m,29);c.restore()})}")
            pg.screenshot(path=str(out/'signs.png'),clip={'x':0,'y':0,'width':700,'height':260})
        b.close();server.shutdown();raise SystemExit
    pg=page(393,852)
    def sewage(f):return dict((r[0],r[1]) for r in f['rows'])['Sewage overflows']
    def words(f):return ' '.join(n[0] for n in f['notes'])
    def check(place,status,body):
        answer.update(status=status,json=body);return show(pg,place)
    f=check('Chelsea Bridge',200,{"features":[monitor(0,ended=now-864e5),monitor(0)]})
    assert [r[:2] for r in f['rows']]==[['Swimming','Not allowed'],['Sewage overflows','None reported'],['Bathing rating','Not rated']],f
    assert f['aside'].startswith('Checked ') and 'don’t mean the water is safe' in words(f),f
    # The time is that of London, also for a browser elsewhere.
    assert f['aside'][-5:] in {time.strftime('%H:%M',time.gmtime(now/1000+s+3600*k)) for s in range(-60,61,20) for k in (0,1)},f
    labels=pg.eval_on_selector_all('#taps>*','all=>all.map(e=>[e.tagName,e.getAttribute("aria-label")])')
    assert ['BUTTON','Water, details'] in labels
    links=pg.eval_on_selector_all('#taps a[target=_blank]','all=>all.map(e=>[e.getAttribute("aria-label"),e.href])')
    assert ['Port of London Authority','https://pla.co.uk/swimming-tidal-thames'] in links and any(n=='Thames Water' for n,_ in links),links
    pg.click('#taps [aria-label="Water, details"]')
    sheet=pg.inner_text('#sheet')
    for s in ['Water at Chelsea','None of 2','Not reporting','Last one ended','isn’t allowed below Putney Bridge','Never drink river water. That is our advice.','Full credits are in Settings.','Source: Drinking Water Inspectorate']:assert s in sheet,(s,sheet)
    pg.keyboard.press('Escape')
    f=check('Chelsea Bridge',200,{"features":[monitor(1,began=now-36e5),monitor(0)]})
    assert f['rows'][0]==['Sewage overflows','1 reported',True] and f['notes'][0][0].startswith('Running since ') and f['notes'][0][1],f
    assert sewage(check('Chelsea Bridge',200,{"features":[monitor(0),monitor(-1)]}))=='None reported, 1 offline'
    for why,status,body in [('all offline',200,{"features":[monitor(-1)]}),('no monitors',200,{"features":[]}),('no reply',0,None),('server error',500,{}),('error page',200,{"error":{"code":400}}),('an entry with nothing in it',200,{"features":[monitor(0),{}]}),('part of the list',200,{"features":[monitor(0)],"exceededTransferLimit":True})]:
        f=check('Chelsea Bridge',status,body)
        assert sewage(f)=='Not available now' and 'can’t tell' in words(f),(why,f)
    assert check('Chelsea Bridge',0,None)['aside'].startswith('Tried ')
    # A stored answer says nothing of now after an hour.
    check('Chelsea Bridge',200,{"features":[monitor(0)]})
    old=pg.evaluate("(()=>{states[bridge].d.o.at-=90;const c=contextFor('near');VIEW=viewFor(shownTime(),{part:'frame',viewport(){}});const f=phone.factsOf(c).water;VIEW=undefined;return f})()")
    assert sewage(old)=='Not available now' and old['aside'].startswith('Checked '),old
    # The rule, and the rated places.
    banned=[]
    for place in pg.evaluate('BRIDGES.map(b=>b[0])'):
        if check(place,0,None)['rows'][0][0]=='Swimming':banned.append(place)
    assert sorted(banned)==['Albert Bridge','Chelsea Bridge','Erith','London Bridge','North Woolwich'],banned
    f=check('Southend-on-Sea',200,{"features":[monitor(0,51.52,.7167)]})
    assert [r[:2] for r in f['rows']]==[['Bathing rating','In the panel below'],['Sewage overflows','None reported']],f
    f=check('Sheerness',200,{"features":[monitor(0,51.45,.75,ended=now-864e5)]})
    assert [r[0] for r in f['rows']]==['Bathing rating','Sewage overflows','Last one ended'],f
    # The seal is a row of its own, and each station has the sign of its railway.
    got=pg.evaluate("""()=>{
      const said=[],was=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(s,...a){said.push(s);return was.call(this,s,...a)}
      draw();CanvasRenderingContext2D.prototype.fillText=was
      const signs={}
      for(const mode of [1,2,3]){const c=document.createElement('canvas').getContext('2d'),fills=[],fill=c.fill.bind(c);c.fill=()=>{fills.push(c.fillStyle);fill()};phone.kit.station(c,mode,29);signs[mode]=[fills.includes('#c93a2e'),fills.includes('#f0832b')]}
      return {said,signs}}""")
    assert 'Seal, within 12 km' in got['said'] and not any(s.startswith('Seal ') for s in got['said']),got['said']
    assert got['signs']=={'1':[True,False],'2':[False,True],'3':[True,True]},got['signs']
    for width in (320,393,1280):
        wide=page(width,852);answer.update(status=200,json={"features":[monitor(0)]});show(wide,'London Bridge')
        assert wide.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
        wide.click('#taps [aria-label="Water, details"]');assert wide.evaluate("$id('sheetBody').scrollWidth<=$id('sheetBody').clientWidth"),width
        assert not wide.errors,wide.errors
    assert not pg.errors,pg.errors
    print('water: readings, failures, age, rule, ratings, seal, signs, widths')
    b.close()
server.shutdown()
