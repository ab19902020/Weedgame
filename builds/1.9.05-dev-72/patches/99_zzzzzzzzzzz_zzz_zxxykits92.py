# dev-69: body kits and spoilers measured on each car's own body
before(A,'var Ept=70,Os={evsaloon:',src('kits92.js')+'\n')
rep(A,'plates:I,topAt:null,top:Array.from(f),bin:d}}','plates:I,topAt:null,top:Array.from(f),bin:d,P9:o14,I9:e}}')
rep(A,'c||(c=vpt(r,i,n,t.model),this._kitGeo.set(l,c));','c||(c=kit92(r,i,n,t.model)||vpt(r,i,n,t.model),this._kitGeo.set(l,c));t._kout=c.out||0;')
rep(A,'for(let[A,g]of[[c.aero,p],[c.body,m],[c.trim,this.kitTrimMat]]){','for(let[A,g]of[[c.aero,p],[c.body,m],[c.trim,this.kitTrimMat],[c.lens,this.kitLens92||=new vt({color:0xb9bec6,roughness:.16,metalness:.92,side:Ot})]]){')
# wide arches push the wheels out with them
rep(A,'if(al92&&this.alloy92.put(','if(B._kout&&B.custom?.kit>0)cs+=Math.sign(cs)*B._kout*.8;if(al92&&this.alloy92.put(')
rep(A,'var Mpt=(o14,t)=>o14===5?`Signature: ${wpt(t).name}`:','var Mpt=(o14,t)=>o14===5?`${SIG92[t]||wpt(t).name} Signature Kit`:')
for a,b in [('desc:"Front lip and side skirts"','desc:"Front lip, slim blade, side skirts and rear valance shaped to this car"'),('desc:"Front splitter, side skirts and a finned rear diffuser"','desc:"Splitter with end fences, bumper intakes, bladed skirts and a finned diffuser"'),('desc:"Bolt-on arch flares, canards, splitter, skirts and diffuser"','desc:"Arches grown out of the wings with a wider track, canards, deep splitter on rods, bonnet louvres and a race diffuser"'),('desc:"Mud flaps, sump guard and a roof light pod"','desc:"Mud flaps, riveted arch guards, bonnet lamps and a roof scoop"')]:
    rep(A,a,b)
# carbon that is dark, with the weave under a clear coat
rep(A,'function jWt(){let o14=new Qr({roughness:.32,metalness:.25,clearcoat:1,clearcoatRoughness:.04,side:Ot})','function jWt(){let o14=new Qr({roughness:.42,metalness:0,clearcoat:.55,clearcoatRoughness:.10,side:Ot})')
rep(A,'n=Q(H(.008,.009,.011),H(.06,.064,.072),i);return o14.colorNode=n,','n=Q(H(.004,.0045,.0055),H(.026,.028,.032),i);return o14.colorNode=n,')
# a car that keeps its own colour (G-class) gets the kit in that colour
rep(A,'u.paint.value.setHex(t.paint??15263976)','u.paint.value.setHex(e.keepTex?0x2f3232:t.paint??15263976)')
