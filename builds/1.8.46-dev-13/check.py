import asyncio,pathlib
from playwright.async_api import async_playwright
s=open('app.js').read()
def part(a,b,start=0):
 i=s.index(a,start);return s[i:s.index(b,i)]
js="""var _K="prefs",E9=()=>{},Rj=()=>[],GCNative={},o7=x=>x;var """+part('Vmt={',';var Mn=256')+';var '+part('Xb={look',';function $F')+';var '+part('qw={burger',';function Ga')+';'+part('var eZt={burger','var sZt=')+';class Order{'+part('open(t,e){let s=this.G,i=s.brothers.me,n=qw','describe(t){return t.map',4100000)+'};'+open('theme.js').read()+'''
tI.prototype.apply=()=>{};
const player={cash:145,short:"Cal"},G={brothers:{me:player},input:{release(){},keys:new Set,pressed:new Set,held:new Set},save:{data:true}};
let main=new tI({G,el:()=>document.createElement('div')});let shop=new Order();shop.G=G;
'''
css=part('#gcLoad{position:fixed','\x60,document.head.appendChild(t)')
load=part('La.innerHTML=',',document.body.appendChild(La)')[13:-1]
async def run():
 async with async_playwright() as p:
  b=await p.chromium.launch(executable_path='/tmp/rgchrome',args=['--no-sandbox','--no-zygote','--single-process','--disable-dev-shm-usage','--disable-accelerated-2d-canvas','--use-gl=angle','--use-angle=swiftshader','--allow-file-access-from-files'])
  pg=await b.new_page(viewport={'width':900,'height':410})
  pg.on('pageerror',lambda e:print(e))
  pathlib.Path('preview.html').write_text('<!doctype html>');await pg.goto(pathlib.Path('preview.html').resolve().as_uri())
  print(len(js),len(css));pathlib.Path('preview.html').write_text('<!doctype html><link rel="stylesheet" href="hud.css"><style>'+css+'</style><body style="background:#36333f"><script>'+js+'</script>');await pg.reload()
  async def snap(name):
   await pg.evaluate('document.fonts.ready')
   await pg.screenshot(path=name+'.png',animations='disabled')
  for w,h in [(412,890),(844,390),(900,410)]:
   await pg.set_viewport_size(dict(width=w,height=h));await pg.wait_for_timeout(150)
   for btn in await pg.locator('.tBtn:visible').all():
    box=await btn.bounding_box();assert box['x']>=0 and box['y']+box['height']<=h+1,box
  await snap('home')
  await pg.locator('[data-t=set]').click(timeout=2000)
  await snap('settings')
  for name in ['Driving','Controls','Audio','Saves','Display']:
   await pg.locator('.rgTabs button',has_text=name).click(timeout=2000)
   print(name,await pg.locator('.rgList label:visible').count())
  await pg.locator('.preferences .menuBack').click()
  await pg.evaluate('main.close()')
  for kind,title in [('pub','The Crown & Anchor'),('burger','Burger Hut'),('bakery','The Bakehouse')]:
   await pg.evaluate('([food,title])=>shop.open({food,title},0)',[kind,title])
   await pg.locator('.op-plus').first.click()
   await snap(kind)
   await pg.locator('.op-clear').click()
   assert await pg.locator('.op-in').is_disabled()
   await pg.evaluate('shop.close()')
  await pg.evaluate("""()=>{let La=document.createElement('div');La.id='gcLoad';"""+part('La.innerHTML=',',document.body.appendChild(La)')+""";document.body.append(La);La.querySelector('i').style.width='63%';La.querySelector('b').textContent='63%';La.querySelector('.ld-tip').textContent='Hold the handbrake and accelerate to spin your tyres.'}""")
  await snap('loading')
  await b.close()
asyncio.run(run())
