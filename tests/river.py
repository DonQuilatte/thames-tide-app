"""From the web app root, run python3 tests/river.py with Playwright and Chromium headless shell installed."""
import http.server, os, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.environ['SCREENSHOTS']) if 'SCREENSHOTS' in os.environ else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)+'/'
with sync_playwright() as p:
    b=p.chromium.launch(headless=True)
    ctx=b.new_context(viewport={'width':393,'height':852},locale='en-GB',timezone_id="Europe/London",service_workers="block")
    pg=ctx.new_page()
    pg.set_default_timeout(10000)
    pg.add_init_script("localStorage.setItem('tide.agreed',JSON.stringify('2026-12-31'))")
    def route(r):
        if r.request.url.startswith(url):r.continue_()
        else:r.fulfill(status=200,json={"items":[],"results":[]},headers={'Access-Control-Allow-Origin':'*'})
    ctx.route("**/*",route)
    errors=[]
    def record(e):
        errors.append(str(e))
        print("ERROR",e,flush=True)
    pg.on('pageerror',record)
    pg.on('console',lambda m: record(m.text) if m.type=='error' else None)
    pg.goto(url)
    ev=pg.evaluate
    click=pg.click
    def snap(name):
        if out: pg.screenshot(path=str(out/(name+'.png')))
    pg.wait_for_function('!!window.bridgeDisplay')
    assert pg.locator('#view').is_visible()
    assert not pg.locator('vite-error-overlay, #webpack-dev-server-client-overlay').count()
    print(pg.title(),ev('bridgeDisplay.model.geo'),flush=True)
    assert pg.title()=='Tidal Affairs'
    click('#map canvas',position={'x':65,'y':52})
    click('#riseShow')
    pg.wait_for_function("atlasPane.rise!==null")
    snap('best')
    click('#horizons button:last-child')
    click('#riseHigh')
    pg.wait_for_function("atlasPane.rise?.src.includes('100-high')")
    snap('worst')
    click('#riseFold')
    assert ev("$id('riseControls').hidden && $id('riseTitle').textContent.includes('+141 cm') && !!atlasPane.rise")
    snap('folded')
    click('#riseFold')
    assert ev("!$id('riseControls').hidden")
    assert 'not a flood warning' in pg.inner_text('#riseNote')
    click('#riseMethod')
    assert pg.locator('#floodCredits').is_visible()
    snap('method')
    click('#done')
    click('#mapClose')
    ev("""() => {
      window.scrollTo(0,0)
      floodNow=()=>({state:'none',level:'',lines:[],title:''})
      const ms=performance.now()
      openedAt={place:bridge,s:0};lastPass=ms;nextGuest=1e9;opening=false
      guest={kind:'seal',from:ms/1000-ANIMALS.seal.time-1,x:322,words:''}
      illustrate(ms-1500);illustrate(ms)
    }""")
    pg.wait_for_function("getComputedStyle(document.querySelector('#guest')).opacity==='1'")
    snap('guest')
    click('#options')
    click('#credits')
    assert pg.locator('#factCredits details').count()==38
    pg.locator('#factCredits summary').first.click()
    ev("document.querySelector('#factCredits').previousElementSibling.scrollIntoView({block:'start'})")
    snap("credits")
    click('#done')
    assert not errors

    result=ev("""() => {
      const assert=(b,why)=>{if(!b)throw Error(why)}
      const init=(kind='seal')=>{
        const s=performance.now()/1000
        openedAt={place:bridge,s};lastPass=s*1000;nextGuest=1e9
        guest={kind,from:s-ANIMALS[kind].time-1,x:322,words:''}
        passing(s*1000,300,null)
        return s
      }
      const N=RIVER_DATA.facts.length,saved=()=>disk.get('riverFact',0)
      let t=0
      // Half a second at a time, as the page does it more often.
      const run=seconds=>{for(let k=0;k<seconds*2;k++){t+=.5;passing(t*1000,300,null)}}
      assert(N===38,'number of facts')
      window.scrollTo(0,0);riverFact=null
      disk.set('riverFact',0)
      endGuest()
      init('swan');assert(!riverFact,'normal guest triggered fact')
      t=init();run(3);assert(riverFact.words,'no fact')
      const safe=floodNow;floodNow=()=>({state:'active'})
      run(1);assert(!riverFact.words,'fact during a warning');floodNow=safe
      assert(saved()===0,'warning consumed fact')
      run(3);assert(riverFact.words[0]===RIVER_DATA.facts[0].title,'not shown again after the warning')
      for(const [open,close] of [[()=>openAtlas(),()=>atlas.close()],[()=>openSettings('credits'),()=>$id('more').close()],[()=>openSettings(),()=>$id('more').close()],[()=>{document.body.style.paddingBottom='900px';scrollTo(0,900)},()=>{document.body.style.paddingBottom='';scrollTo(0,0)}]]){
        run(4);open();run(200)
        assert(riverFact&&!riverFact.words&&saved()===0,'fact lost while covered: '+open)
        assert(!guest,'a guest came before the fact')
        close();run(2);assert(riverFact.words[0]===RIVER_DATA.facts[0].title,'not shown again after it was covered')
      }
      riverFact=null
      for(let i=0;i<=N;i++){
        t=init(SEA[i%SEA.length])
        assert(!riverFact.words,'early display')
        run(1)
        assert(riverFact.words[0]===RIVER_DATA.facts[i%N].title,'wrong title '+i)
        assert(riverFact.words[1]===RIVER_DATA.facts[i%N].line,'wrong description '+i)
        assert(saved()===i%N,'counted too early')
        run(9)
        assert(!riverFact&&saved()===(i+1)%N,'fact not finished '+i)
      }
      const links=[...document.querySelectorAll('#factCredits a')]
      for(const [i,f] of RIVER_DATA.facts.entries())assert(links[i].href===new URL(f.source.url).href,'citation '+i)
      assert(document.querySelectorAll('#floodCredits a').length===6,'map credits')
      return '38/38 fact rotation and wrap, warning, map, Credits, Settings, scrolled away, links'
    }""")
    print(result,flush=True)
    for i,(name,geo) in enumerate(ev("Object.entries(RIVER_DATA.bridges)")):
        ev("n=>choose(n)",name)
        pg.wait_for_function("g=>mapModel().geo===g",arg=geo)
        ev("openAtlas()")
        click('#riseShow')
        for n,years,year,low,high in [(1,20,2046,6,18),(2,50,2076,14,57),(3,100,2126,25,141)]:
            click(f'#horizons button:nth-child({n})')
            for side,cm in [('Low',low),('High',high)]:
                click('#rise'+side)
                pg.wait_for_function("s=>atlasPane.rise?.src.endsWith(s)",arg=f'rise-{geo}-{years}-{side.lower()}.png')
                assert ev("document.querySelector('#riseYear').textContent")==str(year)
                assert str(cm)+' cm' in pg.locator('#cases [aria-pressed=true]').inner_text()
                assert ev("atlasPane.rise.naturalWidth===1536&&atlasPane.model.scenario&&$id('riverTime').hidden")
                if n==2 and side=='High':snap(geo+'-50')
        click('#atlas .more')
        pg.wait_for_function("atlasPane.z>1.5")
        pg.mouse.move(219,310);pg.mouse.down();pg.mouse.move(136,284,steps=6);pg.mouse.up()
        pg.wait_for_function("atlasPane.at[0]!==.5")
        click('#riseHide')
        assert ev("!atlasPane.rise&&!$id('riverTime').hidden&&atlasPane.z>1")
        click('#mapClose')
        print("6/6, pan and zoom",name,flush=True)
    ev("n=>choose(n)","Hammersmith Bridge")
    ev("() => {floodNow=()=>({state:'active',title:'Flood alert',level:'alert',lines:[]});openAtlas()}")
    click('#riseShow')
    click('#horizons button:nth-child(2)')
    click('#riseHigh')
    pg.wait_for_function("atlasPane.rise?.src.includes('50-high')")
    assert "Now" in pg.inner_text('#riverFlood')
    for w,h in [(320,568),(844,390),(1280,800)]:
        pg.set_viewport_size({'width':w,'height':h})
        pg.wait_for_function('atlasPane.port.w===innerWidth')
        snap('web-'+str(w))
        assert ev("() => {const p=$id('risePanel');return p.scrollWidth<=p.clientWidth&&p.getBoundingClientRect().bottom<=innerHeight}")
    print('widths 320, 844, 1280. errors',errors,flush=True)
    assert not errors
    ctx.close()
    ctx=b.new_context(viewport={'width':390,'height':844})
    page=ctx.new_page()
    page.add_init_script("localStorage.setItem('tide.agreed',JSON.stringify('2026-12-31'))")
    page.on('pageerror',record)
    ctx.route("**/*",route)
    page.goto(url)
    page.evaluate("Promise.race([navigator.serviceWorker.ready.then(()=>true),new Promise((_,reject)=>setTimeout(()=>reject('registration timeout'),9500))])")
    count=page.evaluate("async()=> (await (await caches.open('thames-tide-16')).keys()).filter(k=>k.url.includes('/rise/')).length")
    assert count==24,count
    ctx.set_offline(True)
    page.reload()
    page.wait_for_function('!!window.bridgeDisplay')
    page.evaluate('openAtlas()')
    page.click('#riseShow')
    page.click('#horizons button:last-child')
    page.click('#riseHigh')
    page.wait_for_function("atlasPane.rise?.src.includes('100-high')")
    print('offline reload and 24 cached layers, errors',errors,flush=True)
    assert not errors
    b.close()
server.shutdown()
