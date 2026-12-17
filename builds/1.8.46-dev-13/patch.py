from pathlib import Path
import zipfile
z=zipfile.ZipFile('../Run-the-County-1.8.45-dev-12.apk')
s=z.read('assets/www/app.js').decode()
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a))
 s=s.replace(a,b)
s+='\n'+Path('theme.js').read_text()
rep('T.append(v,k),c.append(T)','T.dataset.rg=M,T.append(v,k),c.append(T)')
rep('c.append(x);let b=e.querySelector(".padMap")','c.append(x);rgSettings46(c);let b=e.querySelector(".padMap")')
rep('e.classList.toggle("titlePrefs",!!v)','e.classList.toggle("titlePrefs",!!v);if(v)e.querySelector(".menuContent").scrollTop=0')
rep('document.body.appendChild(a),s.input?.release?.();let c=new Map,h=a.querySelector(".op-items")','rgVendor46(a,t.food),document.body.appendChild(a),s.input?.release?.();let c=new Map,h=a.querySelector(".op-items")')
rep('class="titleBtns"><button class="tBtn go" data-t="start">Start','class="titleBtns"><button class="tBtn go" data-t="start">New game')
rep('let s={w:1672,h:941,btns:[1040,405,1520]}','let s={w:1536,h:864,btns:[85,407,575]}')
rep('let a=n.querySelector(".titleBox"),r=n.querySelector(".titleBtns");','''let a=n.querySelector(".titleBox"),r=n.querySelector(".titleBtns");
if(i){let resume=r.querySelector('[data-t=cont]');r.prepend(resume);r.querySelector('[data-t=start]').classList.remove("go");resume.classList.add("go")}
else r.querySelector('[data-t=cont]').hidden=true;
a.insertAdjacentHTML('beforeend','<div class="rgPlate">RG<span>BERKSHIRE</span></div>');
''')
rep('.tBtn:not([disabled])','.tBtn:not([disabled]):not([hidden])')
s=s.replace("1.8.45","1.8.46")
Path('app.js').write_text(s)
Path('hud.css').write_bytes(z.read('assets/www/hud.css')+b'\n'+Path('theme.css').read_bytes())
