from pathlib import Path
import subprocess,sys
here=Path(__file__).resolve().parent
def upgrade(file):
    s=file.read_text()
    def rep(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:95],s.count(a))
        s=s.replace(a,b)
    def span(a,b,x):
        i=s.index(a)
        rep(s[i:s.index(b,i+len(a))],x)
    for prefix in ['var bht=', 'AS=', 'version:']:
        rep(prefix+'"1.9.16"',prefix+'"1.9.17"')
    rep('letp=f.v||Math.abs(f.sp||0),m=f.model.startsWith("bus")','let p=Math.abs(f.v||f.sp||0),m=f.model?.startsWith("bus")')
    rep('quiet||this.say({x:n.x,y:n.y,z:n.z},"police_radio"','this.say({x:n.x,y:n.y,z:n.z},"police_radio"')
    rep('save(m,v){const B=this.ball,hold=', 'keeperSave916(m,v){const B=this.ball,hold=')
    rep('this.save(m,v);return}continue','this.keeperSave916(m,v);return}continue')
    rep('var WF=o14=>', (here/'save.js').read_text()+'\nvar WF=o14=>')
    rep('return!!(t&&Array.isArray(t.brothers))','return valid916(t)')
    rep('this.data=JSON.parse(localStorage.getItem(iJ)||"null")','this.data=JSON.parse(localStorage.getItem(iJ)||"null");if(!valid916(this.data))this.data=null')
    rep('this.settings=JSON.parse(localStorage.getItem(_K))||{}','this.settings=JSON.parse(localStorage.getItem(_K))||{};if(typeof this.settings!=="object"||Array.isArray(this.settings))this.settings={}')
    rep('let s=Math.min(e.active??0,e.brothers.length-1),i={...e.brothers[s]};','let s=Math.min(e.active??0,e.brothers.length-1),i={...e.brothers[s]};if(!Number.isFinite(i.heading))i.heading=t.h;if(!Number.isFinite(i.y))i.y=0;')
    rep('camYaw:e.camYaw}}return{brothers:', 'camYaw:Number.isFinite(e.camYaw)?e.camYaw:i.heading+Math.PI}}return{brothers:')
    rep('now(){if(this.G.outbreak?.active)return true;if(this.wiped)return false;let t="";try{return t=JSON.stringify(this.collect()),localStorage.setItem(iJ,t)', '''now(){if(this.wiped||this.G._needGround)return false;if(this.G.outbreak?.active)return true;let t="";try{let snap=this.collect();if(!valid916(snap))throw Error("Invalid player position");return t=JSON.stringify(snap),localStorage.setItem(iJ,t),this.failed916=false''')
    rep('return console.error("Save failed: "+(e?.message||e)),t&&fZ(t,true),false}}tick(){performance.now()-(this.last||0)>8e3&&this.now()', '''this.last=performance.now();if(!this.failed916){console.error("Save failed: "+(e?.message||e));this.G.hud?.toast?.("Save failed · check storage and export a save",5)}this.failed916=true;if(t&&(!this.back916||this.last-this.back916>60000)){this.back916=this.last;fZ(t,true)}return false}}tick(){if(!this.G._needGround&&!this.G.outbreak?.active&&performance.now()-(this.last||0)>(this.failed916?30000:8000))this.now()''')
    span('for(let[e,s]of Object.entries(t.keys))e.startsWith("greenCounty.")','}function X1t()', 'import916(t,localStorage)')
    rep('let R=await X1t();v.textContent=', 'let R=await X1t();this.hud.G.save.wiped=true;v.textContent=')
    rep('return JSON.stringify({game:"Run the County",kind:"save"', 'if(o14?.save?.failed916&&!o14._needGround&&!o14.outbreak?.active){const q=o14.save.collect();if(!valid916(q))throw Error("Invalid player position");t[VF]=JSON.stringify(q)}return JSON.stringify({game:"Run the County",kind:"save"')
    rep('function exit9(B,v){',(here/'recovery.js').read_text()+'\nfunction exit9(B,v){')
    rep('const moving9=Math.abs(i.sp||0)>2,landing9=moving9?exit9(this,i):null;if(moving9&&!landing9)', 'const landing9=exit9(this,i);if(!landing9)')
    rep('for(const side of [1,-1])for(const shift of [0,-.85,.8]){','for(const side of [1,-1])for(const shift of [0,-.85,.8,-v.def.L*.46,v.def.L*.46]){')
    rep('const [ax,az]=B.collideCircle(x,z,.48,y)','if(!Rescue916.space(B.G,x,y,z,.48,v)||B.G.tiles.landcover?.(x,z)===4)continue;const [ax,az]=B.collideCircle(x,z,.48,y)')
    rep('No clear landing beside the vehicle','No clear exit. Move the car or use Pause → Unstick me.')
    rep('<button data-go="houses">Nearest house</button>', '<button data-go="houses">Nearest house</button><button data-go="rescue916">Unstick me</button>')
    rep('let v=M.target.dataset.go;if(v==="settings"', 'let v=M.target.dataset.go;if(v==="rescue916"){this.close();Rescue916.request(t.G);return}if(v==="settings"')
    rep('d("Unstick me",()=>t.teleport(m().x,m().z,(A()||m()).heading)','d("Unstick me",()=>Rescue916.request(t)')
    rep('let e=P.brothers,s=e.me;if(P._needGround){let p=P.tiles.terrain(s.x,s.z);if(p!=null)', 'let e=P.brothers,s=e.me;Rescue916.ground(P,o14,Im);if(P._needGround){let p=P.tiles.terrain(s.x,s.z);if(Number.isFinite(p))')
    rep("P.save.world&&(Object.assign(P.world.s,P.save.world)", "world916(P.save.world)&&(Object.assign(P.world.s,P.save.world)")
    rep("P.renderer.setAnimationLoop(Nne);", (here/"safety.js").read_text()+"\nP.renderer.setAnimationLoop(frame916(P,Nne));")
    file.write_text(s)
if __name__=='__main__':
    if sys.argv[1]!='--from83':
        subprocess.run([sys.executable,str(here.parent/'1.9.16-dev-83'/'build54.py'),*sys.argv[1:]],check=True)
    upgrade(Path(sys.argv[2])/'app.js')
