"""Browser acceptance tests. python test_moon.py [https://host]."""
from pathlib import Path
from urllib.parse import urlsplit
from threading import Thread
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import functools, json, os, sys
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).parent
SITE=Path(os.environ.get('MOON_SITE',ROOT/'site'))
(ROOT/'proof'/'album').mkdir(parents=True,exist_ok=True)
CFG=json.loads((SITE/'gift/letter.json').read_text())
remote=len(sys.argv)>1
url=sys.argv[1].rstrip('/')+'/' if remote else None
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*_): pass
 def do_GET(self):
  if self.path.startswith('/i/'): self.path='/index.html'
  return super().do_GET()
if not url:
 server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=SITE))
 Thread(target=server.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{server.server_port}/'
chrome=ROOT.parent/'gaming-agent/private/data/kit/browsers/chromium_headless_shell-1223/chrome-headless-shell-linux64/chrome-headless-shell'
def question(p,role): return p.get_by_role('button',name=role,exact=True)
def fit(p):
 assert p.evaluate('document.documentElement.scrollWidth === innerWidth'),p.viewport_size
def screen(p,n):
 p.wait_for_function("getComputedStyle(document.querySelector('.scene')).opacity === '1'")
 p.screenshot(path=str(ROOT/'proof'/'album'/f'{n}.png'),full_page=False)
with sync_playwright() as pw:
 for engine in [os.getenv('MOON_BROWSER','chromium')]:
  px=urlsplit(os.environ.get('HTTPS_PROXY','')) if remote else None
  proxy=({'server':f'{px.scheme}://{px.hostname}:{px.port}'} | ({'username':px.username,'password':px.password} if px.username else {})) if px and px.hostname else None
  browser=getattr(pw,engine).launch(proxy=proxy,executable_path=str(chrome) if engine=='chromium' and chrome.exists() else None,args=['--no-sandbox'] if engine=='chromium' else [])
  for width in ([320,375,390,430,1280] if engine=='chromium' else [320,390,430]):
   preset={k:v for k,v in pw.devices['iPhone 13'].items() if k not in ('default_browser_type','viewport','has_touch','is_mobile')} if engine=='webkit' else {}
   c=browser.new_context(**preset,ignore_https_errors=bool(proxy),viewport={'width':width,'height':750 if width<600 else 950},is_mobile=width<600,has_touch=width<600,accept_downloads=True,reduced_motion='reduce' if width==320 else 'no-preference')
   if width==375 and engine=='chromium':
    # Slow 3G including the video. URL is same-origin.
    dev=c.new_cdp_session(c.new_page());p=c.pages[0];dev.send('Network.enable');dev.send('Network.emulateNetworkConditions',{'offline':False,'latency':400,'downloadThroughput':50000,'uploadThroughput':20000,'connectionType':'cellular3g'})
   else:p=c.new_page()
   errors=[];paths=[]
   p.on('pageerror',lambda e: errors.append(str(e)))
   p.on('request',lambda r: paths.append((r.method,r.url,r.post_data)))
   p.goto(url);fit(p);expect(p.get_by_role('heading',name='Moon, Chapter XX')).to_be_visible(timeout=16000)
   assert p.locator('input').count()==0
   assert p.url==url
   p.evaluate('document.fonts.ready');p.wait_for_function("document.querySelector('.botanical').style.backgroundImage")
   if width in (390,1280): screen(p,f'{engine}-{width}-invitation')
   question(p,'Oui').nth(width%2).click();fit(p)
   p.wait_for_function("!document.querySelector('#music').paused")
   p.locator('#sound').click();p.wait_for_function("document.querySelector('#music').paused")
   p.locator('#sound').click();p.wait_for_function("!document.querySelector('#music').paused")
   for label,result,ok in CFG['q1']['options']:
    question(p,label).click();expect(p.get_by_role('status').first).to_have_text(result)
    assert question(p,'Question suivante →').is_visible()==ok
    if ok:
     expect(p.locator('.surprise-frame .meme')).to_be_visible(timeout=12000)
     p.wait_for_function("document.querySelector('.meme').naturalWidth > 0")
    else:
     expect(p.locator('.surprise-frame')).to_have_count(0)
   if width==390:screen(p,f'{engine}-{width}-quiz')
   question(p,'Question suivante →').click();fit(p)
   for label in ('Épisode 1','Épisode 3'):
    question(p,label).click();expect(p.get_by_role('status').first).to_contain_text('réessayer')
    expect(question(p,'Dernière question →')).to_be_hidden()
   question(p,'Épisode 2').click();expect(p.get_by_role('status').first).to_have_text(CFG['q2']['reaction'])
   question(p,'Dernière question →').click();fit(p)
   p.locator('#impression').fill('Test strictement local')
   p.evaluate("() => { navigator.share = async ({text}) => { window.intentionalShare = text; }; }")
   question(p,'Partager moi-même ma réponse').click()
   assert p.evaluate('window.intentionalShare')=='Test strictement local'
   p.evaluate("() => { navigator.share = async () => { throw new Error('test'); }; }")
   question(p,'Partager moi-même ma réponse').click();expect(p.get_by_role('status')).to_contain_text('Rien n’a été envoyé')
   question(p,'Confirmer ma réponse').click()
   expect(p.get_by_role('heading',name=CFG['reveal'][0])).to_be_visible();fit(p)
   assert p.locator('#burst').get_attribute('data-launched')==('true' if width!=320 else None)
   assert not any('Test strictement local' in str(x) or x[0]!='GET' for x in paths)
   if width==390: screen(p,f'{engine}-{width}-revelation')
   if width==320:
    p.reload();expect(p.get_by_role('heading',name=CFG['reveal'][0])).to_be_visible()
    p.locator('#sound').click();p.wait_for_function("!document.querySelector('#music').paused")
   question(p,'Ouvrir l’enveloppe : Pour toi, Moon.').click()
   if width!=320:
    expect(p.locator('.unfold.open .note-edge')).to_be_attached()
    assert p.locator('.note-edge').evaluate('(n) => getComputedStyle(n).animationName')=='note-rise'
   expect(p.get_by_role('heading',name=CFG['poem']['title'])).to_be_visible()
   assert p.locator('.sheet p:not(.eyebrow)').all_text_contents()==CFG['poem']['stanzas'];fit(p)
   if width==390:screen(p,f'{engine}-{width}-lettre')
   question(p,'Attends… ce n’est pas encore terminé.').click();fit(p)
   expect(p.get_by_role('heading',name='Les mille visages de Moon')).to_be_visible()
   expect(p.locator('.film-counter')).to_have_text('01 / 10')
   pics=[];films=[]
   for idx in range(10):
    expect(p.locator('.film-counter')).to_have_text(f'{idx+1:02} / 10')
    if question(p,'Lire la vidéo').is_visible():
     expect(p.locator('.film-viewport img')).to_be_visible()
     assert p.locator('#film').count()==0
     before=[x for x in paths if x[1].endswith('.mp4')]
     question(p,'Lire la vidéo').click()
     v=p.locator('#film')
     expect(v).to_have_attribute('playsinline','')
     p.wait_for_function("document.querySelector('#film').currentTime > .1 && document.querySelector('#music').paused",timeout=25000)
     films.append(v.get_attribute('src'))
     if width==390 and idx==2:
      v.evaluate('(v) => v.muted=true')
      p.wait_for_function("!document.querySelector('#music').paused")
      v.evaluate('(v) => v.muted=false')
      p.wait_for_function("document.querySelector('#music').paused")
     v.evaluate('(v) => v.pause()')
     p.wait_for_function("!document.querySelector('#music').paused")
    else:
     p.wait_for_function("document.querySelector('.film-viewport img').naturalWidth > 0")
     pics.append(p.locator('.film-viewport img').get_attribute('src'))
    if width==390 and idx==0:screen(p,f'{engine}-{width}-album')
    if idx<9:
     if idx==0 and width==390:
      p.locator('.film-viewport').evaluate('''(x)=>{ for(const [type,position,key] of [['touchstart',250,'touches'],['touchend',140,'changedTouches']]){const e=new Event(type,{bubbles:true});Object.defineProperty(e,key,{value:[{clientX:position,clientY:240}]});x.dispatchEvent(e)} }''')
     else: question(p,'Suivant').click()
   assert len(set(pics))==6 and len(set(films))==4
   question(p,'Précédent').click();expect(p.locator('.film-counter')).to_have_text('09 / 10')
   question(p,'Voir la constellation').click();fit(p)
   assert p.locator('[data-star]').count()==20
   expect(p.get_by_text('Vingt ans, mille souvenirs, et encore tant de belles choses à vivre.')).to_be_hidden()
   question(p,'Toucher la lune pour faire fleurir le ciel').click()
   expect(p.get_by_text('Vingt ans, mille souvenirs, et encore tant de belles choses à vivre.')).to_be_visible()
   assert p.locator('.moon-chart.blooming .bloom-flower').count()==12
   if width==390:
    p.locator('.birthday-finale').scroll_into_view_if_needed()
    screen(p,f'{engine}-{width}-constellation')
   with p.expect_download() as download:p.get_by_role('link',name='Garder la carte · ↓').click()
   assert download.value.suggested_filename=='Moon-Chapter-XX.svg'
   question(p,'Revoir les souvenirs').click();expect(p.locator('.film-counter')).to_have_text('09 / 10')
   question(p,'Voir la constellation').click()
   question(p,'Relire ma lettre').click();expect(p.get_by_role('heading',name=CFG['poem']['title'])).to_be_visible()
   assert p.locator('.letter-title').evaluate("(n)=>getComputedStyle(n).fontFamily.toLowerCase()").find("moon script")>=0
   assert p.locator('.verse').first.inner_text().startswith('Oh petite fleur de cerisier')
   question(p,'Attends… ce n’est pas encore terminé.').click()
   question(p,'Voir la constellation').click()
   question(p,'Recommencer l’expérience').click()
   expect(p.get_by_role('heading',name='Moon, Chapter XX')).to_be_visible()
   assert p.evaluate("document.querySelector('#music').paused")
   assert not errors,errors
   assert not any(x[1].startswith('http') and not x[1].startswith(url) for x in paths)
   print(f'{engine} {width}px: parcours, 6 photos + 4 vidéos, musique, constellation, carte',flush=True)
   c.close()
  browser.close()
