"""The forecast of MET Norway, the official panels and the flood check. From the web app root, run python3 tests/direct.py.
SCREENSHOTS=folder saves pictures. LIVE=1 takes them with the real sources in place of the tests."""
import datetime, http.server, json, os, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.environ['SCREENSHOTS']) if 'SCREENSHOTS' in os.environ else None
LIVE=os.environ.get('LIVE')=='1'
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)+'/'
hour0=int(time.time()//3600)*3600
iso=lambda t:datetime.datetime.fromtimestamp(t,datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
def body(symbol='lightrain',wind=5.0,temp=7.4,mm=.3,change=None):
    steps=[]
    for i in list(range(60))+list(range(60,200,6)):
        d={"instant":{"details":{"air_temperature":temp,"wind_speed":wind,"wind_from_direction":270.0}}}
        if i<60:d["next_1_hours"]={"summary":{"symbol_code":symbol},"details":{"precipitation_amount":mm}}
        d["next_6_hours"]={"summary":{"symbol_code":"cloudy"},"details":{"precipitation_amount":9.9}}
        steps.append({"time":iso(hour0+i*3600),"data":d})
    b={"properties":{"meta":{"units":{"wind_speed":"m/s","air_temperature":"celsius"}},"timeseries":steps}}
    if change:change(b)
    return b
met={"status":200,"body":body(),"expires":1800};flood={"items":[]}
asked=[]
def route(r):
    a=r.request.url
    if a.startswith(url) or LIVE:
        if 'api.met.no' in a:asked.append(a)
        return r.continue_()
    asked.append(a)
    allow={'Access-Control-Allow-Origin':'*'}
    if 'api.met.no' in a:
        if met["status"]==0:return r.abort()
        return r.fulfill(status=met["status"],json=met["body"],headers={**allow,'Expires':time.strftime('%a, %d %b %Y %H:%M:%S GMT',time.gmtime(time.time()+met["expires"]))})
    if 'pla.co.uk' in a or '/bwq/widget/' in a:return r.fulfill(status=200,content_type='text/html',body='<p>official</p>')
    r.fulfill(status=200,json=flood if 'id/floods' in a else {"items":[],"results":[],"features":[]},headers=allow)
mets=lambda:[a for a in asked if 'api.met.no' in a]
with sync_playwright() as p:
    b=p.chromium.launch(headless=True)
    def page(width=393,height=852,ratio=1,first=''):
        ctx=b.new_context(viewport={'width':width,'height':height},device_scale_factor=ratio,locale='en-GB',timezone_id='America/New_York',service_workers='block')
        ctx.add_init_script("if(!localStorage.getItem('tide.agreed')){localStorage.setItem('tide.agreed',JSON.stringify('2026-12-31'));"+first+"}")
        ctx.route('**/*',route)
        pg=ctx.new_page();pg.set_default_timeout(20000);pg.errors=[]
        # The test's own first lines also run in the panels, which have no storage. That is not the page's.
        pg.on('pageerror',lambda e:None if 'sandboxed' in str(e) else pg.errors.append(str(e)))
        pg.goto(url);pg.wait_for_function('!!window.bridgeDisplay&&!asking')
        return pg
    go="async n=>{go(null);choose(n);await load();go('near')}"
    if LIVE:
        pg=page(ratio=2)
        for place in ['Hammersmith Bridge','Southend-on-Sea','Sheerness']:
            pg.evaluate(go,place);pg.wait_for_timeout(1500)
            print(place,pg.evaluate("[bridgeDisplay.model.air,bridgeDisplay.model.wind,bridgeDisplay.model.gust]"),flush=True)
            for k in range(pg.locator('#panels .all').count()):pg.locator('#panels .all').nth(k).click();pg.wait_for_timeout(2500)
            for f in pg.frames[1:]:print(f.url,f.evaluate('[document.documentElement.scrollHeight,document.documentElement.scrollWidth,innerHeight,innerWidth]'),flush=True)
            if out:pg.screenshot(path=str(out/('direct-'+place.split()[0].lower()+'.png')),full_page=True)
        pg.evaluate("go(null)");pg.wait_for_timeout(500)
        if out:pg.screenshot(path=str(out/'direct-first.png'),full_page=True)
        print('requests to MET Norway',asked,pg.errors,pg.inner_text('#note'),pg.evaluate('fix'))
        b.close();server.shutdown();raise SystemExit
    # The sky, wind, warmth and rain, with no gusts and no chance of rain made up.
    pg=page(first="localStorage.setItem('tide.states',JSON.stringify({'Kew Bridge':{d:{w:{t0:1,v:[99],dir:[1],g:[99],c:[99]}}}}));")
    air=lambda:pg.evaluate("bridgeDisplay.model.air.replace(/\\s/g,' ')")
    d=pg.evaluate("bridgeDisplay.model");w=pg.evaluate("states[bridge].d.w")
    assert air()=='7 °C, rain 0.3 mm' and d['wind'].startswith('11 mph') and d['gust']=='',(d['air'],d['wind'],d['gust'])
    assert len(w['k'])==60 and set(w['k'])=={61} and w['t0']*60==hour0,w
    assert pg.evaluate("states['Kew Bridge'].d.w")is None,'the old service’s weather is shown under the new name'
    assert pg.evaluate("states[bridge].d.s.length")==9
    # Sunrise against the almanac for London, in winter and in summer time.
    for day,up,down in [('2027-01-02','08:06','16:03'),('2027-07-01','04:47','21:21')]:
        got=pg.evaluate("d=>{const s=sun(Date.parse(d+'T12:00:00Z'));return [s.up,s.down].map(m=>clock.format(s.zero+m*6e4))}",day)
        for g,e in zip(got,(up,down)):assert abs(sum(int(x)*y for x,y in zip(g.split(':'),(60,1)))-sum(int(x)*y for x,y in zip(e.split(':'),(60,1))))<=2,(day,got)
    # One request in three hours, whatever the person does, and none with extra headers.
    assert len(mets())==1 and mets()[0].endswith('/compact?lat=51.49&lon=-0.23'),mets()
    pg.evaluate("async()=>{await Promise.all([load(),load()]);await load()}");pg.reload();pg.wait_for_function('!!window.bridgeDisplay&&!asking')
    assert len(mets())==1,mets()
    wait=pg.evaluate("(met.places['51.49,-0.23'].next-Date.now())/6e4");assert 179<wait<=191,wait
    assert air()=='7 °C, rain 0.3 mm'
    # Older hours stay for the replay. Newer ones come from the new answer.
    pg.evaluate("()=>{const m=met.places['51.49,-0.23'],h=Math.floor(Date.now()/36e5);m.hours[h-3]=[0,1,1,1,0];m.hours[h-40]=[0,1,1,1,0];m.next=0}")
    met['body']=body('heavysnowshowers_night',0,-3,0);pg.evaluate("load()")
    w=pg.evaluate("states[bridge].d.w");assert len(mets())==2 and w['t0']*60==hour0-3*3600 and w['k'][:4]==[0,None,None,86],w
    assert air()[1:]=='3 °C, rain 0 mm',air()
    # Answers that are not good are not used, and the last good one stays.
    good=air()
    def spoil(f):return body(change=f)
    def units(x):x['properties']['meta']['units']['wind_speed']='knots'
    def windy(x):x['properties']['timeseries'][3]['data']['instant']['details']['wind_speed']=900
    def text(x):x['properties']['timeseries'][0]['data']['instant']['details']['air_temperature']='7'
    for why,status,bad in [('other units',200,spoil(units)),('impossible wind',200,spoil(windy)),('words for a number',200,spoil(text)),('nothing',200,{}),('server error',500,{}),('no reply',0,None)]:
        met.update(status=status,body=bad);n=len(mets())
        pg.evaluate("async()=>{met.places['51.49,-0.23'].next=0;await load();await load()}")
        assert len(mets())==n+1,(why,'asked again at once');assert air()==good,why
    # Too many requests: no place is asked for.
    met.update(status=429,body={});pg.evaluate("async()=>{met.places['51.49,-0.23'].next=0;await load()}");n=len(mets())
    pg.evaluate("async()=>{choose('London Bridge');await load()}");assert len(mets())==n
    assert air()=='' and not pg.errors,pg.errors
    # Words for the sky.
    for word,code in {'clearsky_day':0,'fair_night':1,'partlycloudy_polartwilight':2,'cloudy':3,'fog':45,'lightrain':61,'rain':63,'heavyrain':65,'rainshowers_day':81,'lightsleet':61,'snow':73,'lightssnowshowersandthunder_day':95,'heavyrainandthunder':95,'somethingnew':None,'':None}.items():assert pg.evaluate('w=>skyCode(w)',word)==code,word
    met.update(status=200,body=body())
    # The flood check: a faulty entry never clears a notice, and a good one beside it still shows.
    area='063FWT23West'
    notice={"floodAreaID":area,"severityLevel":3,"message":"","description":"Test"}
    state="async()=>{choose('Hammersmith Bridge');await load();return [floodNow().state,states[bridge].d.a?.l??null]}"
    flood['items']=[];assert pg.evaluate(state)==['none',None]
    flood['items']=[notice];assert pg.evaluate(state)==['active',3]
    flood['items']=[{}];got=pg.evaluate(state);assert got[1]==3 and got[0]!='none',got
    # With no notice before it, a faulty answer is not a check: the time of the last one that worked stays.
    pg.evaluate("()=>{const d=states[bridge].d;d.a=null;d.fl=null;d.fc-=5}");was=pg.evaluate("states[bridge].d.fc")
    got=pg.evaluate(state);assert pg.evaluate("states[bridge].d.fc")==was and got[0]=='unavailable',got
    flood['items']=[{},{**notice,"severityLevel":2}];assert pg.evaluate(state)==['active',2]
    flood['items']=[]
    # The panels: nothing is asked of the port or the agency before a tap, and a closed one is gone.
    def outer():return [a for a in asked if 'pla.co.uk' in a or '/bwq/' in a]
    for place,names in {'Hammersmith Bridge':['the port’s flag'],'Southend-on-Sea':['the rating for Three Shells','the rating for Jubilee'],'Sheerness':['the rating for Sheerness'],'Erith':[]}.items():
        pg.evaluate(go,place);asked.clear()
        assert pg.locator('#panels .all').all_inner_texts()==['Show '+n for n in names],place
        assert pg.locator('#panels a[href="https://pla.co.uk/river-events"]').is_visible() and not outer()
        for k,name in enumerate(names):
            button=pg.locator('#panels .all').nth(k);button.click();f=pg.locator('#panels iframe')
            assert f.count()==1 and f.get_attribute('title') and f.get_attribute('referrerpolicy')=='no-referrer' and 'allow-scripts' not in f.get_attribute('sandbox') and 'allow-same-origin' not in f.get_attribute('sandbox')
            pg.wait_for_timeout(200);assert len(outer())==k+1,outer()
            # A new reading does not shut a panel that is open.
            pg.evaluate("draw()");assert f.count()==1
            button.click();assert f.count()==0 and button.inner_text()=='Show '+name
    pg.evaluate(go,'Sheerness');pg.context.set_offline(True)
    pg.click('#panels .all');assert 'No signal' in pg.inner_text('#panels') and not pg.locator('#panels iframe').count()
    pg.context.set_offline(False)
    pg.evaluate("go(null)");assert pg.locator('#panels').is_hidden()
    # The sheet behind Conditions, the week and the summer replay.
    pg.evaluate(go,'Hammersmith Bridge');pg.click('#taps [aria-label="Conditions, details"]');s=pg.inner_text('#sheet')
    assert 'MET Norway' in s and 'Forecast received' in s and 'CC BY 4.0' in s and 'Open-Meteo' not in s,s
    pg.keyboard.press('Escape');pg.evaluate("go('tides')");assert pg.locator('#week h3').count()==7 and pg.inner_text('#week').count('Sunrise')==7
    pg.evaluate("()=>{go(null);beginDay(true)}");pg.wait_for_timeout(1500);assert pg.evaluate("playback.isJune&&!playback.model.air&&weatherAt(playback.time)===null")
    pg.evaluate("endDay()");pg.evaluate("beginDay()");pg.wait_for_timeout(500);pg.evaluate("endDay()")
    # No file holds what belongs to others.
    files=''.join(Path(f).read_text() for f in [*Path('.').glob('*.js'),'index.html'])
    for word in ['"Excellent"','juneWeather','EVENTS=[','Coming up on the river']:assert word not in files,word
    for width in (320,393,1280):
        for place in ('Southend-on-Sea','Kew Bridge'):
            wide=page(width);wide.evaluate(go,place)
            for k in range(wide.locator('#panels .all').count()):wide.locator('#panels .all').nth(k).click()
            assert wide.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
            assert not wide.errors,wide.errors
    assert not pg.errors,pg.errors
    print('direct: forecast, limits, bad answers, sky words, flood check, panels, offline, credits, widths')
    b.close()
server.shutdown()
