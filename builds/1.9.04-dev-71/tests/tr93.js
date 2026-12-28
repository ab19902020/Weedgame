// the traffic's own drivers through the windscreen: MODS (built as standing cars, then driven by somebody)
const P=GC,me=P.brothers.me,B=P.brothers,out=[];P.renderer.setAnimationLoop(null);AR.F=TR.F=[];TR.S=1;TR.scale(1);TR.cam=null;me.vehicle=null;
for(const m of MODS){const c=P.traffic.add({id:'tr93'+m+(window.SEED||1),kind:'parked',model:m,paint:0x8a1f22,x:me.x+3,y:me.y,z:me.z+3,heading:me.heading,parked:true,free:true});if(!c){out.push(m+' none');continue}
Object.assign(c,{kind:'traffic',parked:false,occupied:true,sp:0,v:0,steerVis:window.STEER||0});const X=c.x,Z=c.z,H=c.heading,hold=()=>Object.assign(c,{x:X,z:Z,heading:H,sp:0,v:0,hidden:false,kind:'traffic',parked:false,steerVis:window.STEER||0});
TR.cam=()=>{const a=c.heading,ch=Math.cos(a),sh=Math.sin(a),s=c.seated71||{x:0,y:1.2,z:.35},f=(c.def?.L||4)*.5+.75,w=-.55;return{e:[c.x+ch*f-sh*w,c.y+s.y+.62,c.z+sh*f+ch*w],a:[c.x+ch*(s.x+.3),c.y+s.y-.22,c.z+sh*(s.x+.3)],fov:window.FV||34}};
for(let i=0;i<14;i++){hold();MY(1/60,i>11);await PF.wait(60)}hold();await TR.pic(m,2);out.push([m,!!c.show71,!!c.seated71?.wh93,!!c.seated71?.p58]);TR.cam=null;c.kind='parked';c.parked=true;P.traffic.remove(c);for(let i=0;i<2;i++)MY(1/30,false)}
return out
