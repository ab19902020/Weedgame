# local voices: London, Liverpool, Manchester and Bristol each speak their own way (voice58.js, tools/audio/city_vo.py)
A='app.js'
before(A,'var aG=class{constructor(t){this.G=t,this.lines=[]',src('voice58.js'))
rep(A,'.map(({id:n,cat:a,sex:r,text:l})=>({id:n,cat:a,sex:r,text:l}))','.map(({id:n,cat:a,sex:r,text:l,voice:v,city:c})=>({id:n,cat:a,sex:r,text:l,voice:v,city:c}))')
rep(A,'let l=s$t(this.lines,e,!!t.look?.female,this.recent);if(!l)return false;','let l=this.pick(t,e);if(!l)return false;')
rep(A,'say(t,e,{force:s=false,gain:i=1,radio:n=false}={}){','pick(t,e){return bark58(this,t,e)}say(t,e,{force:s=false,gain:i=1,radio:n=false}={}){')
rep(A,'this.say(l,i$t({d:c,rain:e.world?.cur?.rain??0}))','this.say(l,amb58(l)||i$t({d:c,rain:e.world?.cur?.rain??0}))')
rep(A,'e$t=40;','e$t=70;')
