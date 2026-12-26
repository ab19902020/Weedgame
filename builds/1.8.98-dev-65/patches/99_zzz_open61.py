# 1.8.94: the game is an open world now. The first mission (Ollie's call, the chase, the boot, the drive home, its scenes, voices,
# people and map marks) is taken out whole; Mick's and Trevor's paid jobs stay as things to do. A save made during or after it still opens:
# what it kept about the mission is simply not read any more.
_a=F[A].index('te();var Mie={CAL:{');_b=F[A].index('te();var iS=[{id:"ufo",name:"Taken"')
_m=F[A][_a:_b];assert 55000<len(_m)<60000 and _m.count('LH=class{')==1
F[A]=F[A][:_a]+'te();'+src('open61.js')+F[A][_b:]
rep(A,'t.episodes?.hold||t._needGround','t._needGround')
rep(A,',e.episodes?.st==="ring"&&(l(Lu)||l(ih))){l(Lu)?e.episodes.answer():e.episodes.decline(),this.previous=r;return}',';')
rep(A,'if(y||(s.look.dx+=b(2)*t*260*w*g.padH','y||(s.look.dx+=b(2)*t*260*w*g.padH')
rep(A,'t.episodes?.ui?.(),document.body.classList.add("ep-cine")','cine61(),document.body.classList.add("ep-cine")')
_a=F[A].index('h("Story","world"),u("Episode One",[');_b=F[A].index('h("Time & weather","world")');assert _b-_a<700
F[A]=F[A][:_a]+F[A][_b:]
rep(A,'t.episodes?.drawMini?.(A,e,r,i/2/r,l),','')
rep(A,'case"call":if(e==="ollie"){this.toggle(false);countyOllie(s);return}','case"call":')
rep(A,'${s.length+(countyOllieRow(t)?1:0)} contact${s.length===1?"":"s"}</span></div>${countyOllieRow(t)}','${s.length} contact${s.length===1?"":"s"}</span></div>')
rep(A,'t.calls?.contacts?.().length||t.calls?.S?.inbox?.ollie?d(','t.calls?.contacts?.().length?d(')
rep(A,'e.episodes?.promptFor?.(i)||','')
rep(A,'this.G.episodes?.act?.(t)||','')
rep(A,',n.episodes?.carShot?.(h,g,s,d);break',';break')
rep(A,'!!t.calVoice?.speaking||!!t.episodes?.speaking','!!t.calVoice?.speaking')
rep(A,'busy(){return!!this.G.episodes?.scene}','busy(){return!1}')
rep(A,'P.episodes=new LH(P);!P.save.data&&!location.search&&P.episodes.newGame();','')
rep(A,'P.episodes?.poseArms?.(o14,t,o14.arms,e),','')
rep(A,'P.episodes.hold?P.episodes.holdStep(o14):','')
rep(A,'P.episodes.update(o14),','');rep(A,'P.episodes.sync(o14),','');rep(A,'xy(c,P.episodes.actors),','')
rep(A,'let s=this.G,i=s.episodes;return!!t','let s=this.G;return!!t')
rep(A,'&&!i?.scene&&i?.st!=="ring"&&!i?.hold','')
rep(A,'trevor:"Trevor",ollie:"Ollie"}','trevor:"Trevor"}')
rep(A,'when you\\u2019re free.",ollie:"Cal, it\\u2019s Ollie. I\\u2019m in trouble. Ring me when you\\u2019re ready and I\\u2019ll send you my location."}','when you\\u2019re free."}')
rep(A,'if(k!=="ollie"){G10[k].S.offer=null;G10.calls.meet(k)}','G10[k].S.offer=null;G10.calls.meet(k);')
rep(A,'Object.keys(t.calls?.S?.inbox||{}).length?d("inbox"','Object.keys(t.calls?.S?.inbox||{}).some(k=>k!=="ollie")?d("inbox"')
for n,e in(('function countyOllieRow(G10){','function countyMessages'),('function countyOllie(G10){','var countyCut;')):
    _a=F[A].index(n);_b=F[A].index(e,_a);assert _b-_a<400;F[A]=F[A][:_a]+F[A][_b:]
rep(A,'me=G10.brothers.me,ep2=G10.episodes;const v','me=G10.brothers.me;const v')
rep(A,'&&!ep2.hold&&!G10.royale','&&!G10.royale')
_a=F[A].index('c.clock-=dt;if(c.clock<=0){c.clock=.18;const stage=ep2.st;');_b=F[A].index('function countyBend(h,V10,me)');assert _b-_a<900
F[A]=F[A][:_a]+'if(!c.hint.hidden)c.hint.hidden=!0}'+F[A][_b:]
# the football team-mate wears another body; the mission's three people are not loaded or shipped any more
rep(A,'rig:"ollie",story:true,t:0','rig:"casual",story:true,t:0')
rep(A,'rigs?.load?.("ollie")','rigs?.load?.("casual")')
_a=F[A].index('ollie:{idle:"standing_relax"');_b=F[A].index('firefighter:{idle:"idle"',_a);_m=F[A][_a:_b];assert _m.count(':{idle:')+_m.count('{file:"goonA"')==3 and len(_m)<2200
F[A]=F[A][:_a]+F[A][_b:]
rep(A,',ollie:iX(.8495,.856),goonA:iX(.856,.8625),goonB:iX(.856,.8625)}','}')
# the map has no missions to list
rep(A,'var D9=[{key:"story",label:"Missions",icon:"story",pri:100,minS:0,label0:0},','var D9=[')
