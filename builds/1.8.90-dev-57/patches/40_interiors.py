# 1.8.87 house interiors: light from the real windows and lamps, sun patches, better rooms and furniture
A='app.js'
# --- light per vertex
rep(A,'e||this.bufs.set(t,e={p:[],c:[],u:[]}),e}quad(','e||this.bufs.set(t,e={p:[],c:[],u:[],l:[]}),e}lit54(b,n=1){const o=this.l54||[0,0,1];while(n-->0)b.l.push(o[0]*127.5,o[1]*127.5,o[2]*255,this.gl54?255:0)}tri54(t,A,B,D,n,c,o){const b=this.buf(t);Yl.set(c);const C=[Yl.r,Yl.g,Yl.b];for(const q of[A,B,D]){const k=this.shade(n,q,o||{});b.p.push(q[0],q[1],q[2]);b.c.push(C[0]*k,C[1]*k,C[2]*k);b.u.push(q[0]+q[2],q[1]);this.lit54(b)}this.tris++}quad(')
rep(A,'let r=this.buf(t),l=a.rep||a7()[t]?.userData.rep||1,','this.gl54=a.gloss;let r=this.buf(t),l=a.rep||a7()[t]?.userData.rep||1,')
rep(A,'R=[B,this.shade(f,B,a),v(S/y,_/w)],T.set(C,R)','R=[B,this.shade(f,B,a),v(S/y,_/w),this.l54.slice()],T.set(C,R)')
rep(A,'let[B,D,F]=C[R];E.p.push','let[B,D,F,l5]=C[R];this.l54=l5;this.lit54(E);E.p.push')
rep(A,'let b=x.map(y=>this.shade(f,y,a));','let ll54=[],b=x.map(y=>{const v=this.shade(f,y,a);ll54.push(this.l54.slice());return v});')
rep(A,'let M=b[y];r.c.push(','let M=b[y];this.l54=ll54[y];this.lit54(r);r.c.push(')
rep(A,'c.c.push(y*B,w*B,M*B),c.u.push(0,0)','this.gl54=0,this.lit54(c),c.c.push(y*B,w*B,M*B),c.u.push(0,0)')
rep(A,'shade(t,e,s){if(s.flat)return s.flat;let i=this.ctx,n=t[1]>.5?1:t[1]<-.5?.78:.86+.06*t[0]+.03*t[2],','shade(t,e,s){const o5=this.l54=[0,0,1];if(s.flat)return s.flat;const L5=this.ctx.lit;seen54(L5,t,e,o5);if(L5&&!L5.steady){const c=e[1]-this.ctx.h,h=Math.abs(t[1])<.5?.88+.12*Math.min(1,Math.max(0,c/1.2)):1,n=t[1]>.5?1:t[1]<-.5?.9:.94+.05*t[0]+.03*t[2];return n*h*this.ctx.k*(s.bake&&this.ctx.room?this.bake(t,e):1)}let i=this.ctx,n=t[1]>.5?1:t[1]<-.5?.78:.86+.06*t[0]+.03*t[2],')
rep(A,'let a=this.buf(t);Yl.set(n);let r=this.shade([0,1,0],e,{});for(let l of[e,s,i])','let a=this.buf(t);Yl.set(n);let r=this.shade([0,1,0],e,{});this.gl54=0;this.lit54(a,3);for(let l of[e,s,i])')
rep(A,'i.setAttribute("uv",new Pt(s.u,2)),i.computeBoundingSphere();','i.setAttribute("uv",new Pt(s.u,2)),i.setAttribute("lit54",new UI8_54(new Uint8Array(s.l),4,true)),i.computeBoundingSphere();')
rep(A,'function JG(o14,t,e=1){return{','function JG(o14,t,e=1){return{lit:o14.lit54,')
rep(A,'for(let l of o14.levels)l.hang=[];for(let l of o14.levels){let c=l.h,h=c+l.ceil,d=o14.levels[l.i+1];for(let u of l.rooms){t.ctx=','for(let l of o14.levels){l.hang=[];for(const u of l.rooms)roomLit54(o14,l,u)}for(let l of o14.levels){let c=l.h,h=c+l.ceil,d=o14.levels[l.i+1];for(let u of l.rooms){t.ctx=')
rep(A,'wins:$Xt(l,u),pool:/warehouse|mall/.test(u.kind||"")?0:.1','wins:u.lit54.steady?$Xt(l,u):[],pool:u.lit54.steady&&!/warehouse|mall/.test(u.kind||"")?.1:0')
rep(A,'u.floor[1],{bake:true,sub:','u.floor[1],{bake:true,gloss:/wood|tile|marble/.test(u.floor[0])?1:0,sub:')
rep(A,'KXt(t,u,l,h,s),yield"room"','ceilLight54(t,u,l,h,o14)||KXt(t,u,l,h,s),yield"room"')
rep(A,'r.add(l),yield"mesh";return r.userData.tris=t.tris,r}','r.add(l),yield"mesh";sunRoom54(o14,r);return r.userData.tris=t.tris,r}')
# --- materials
rep(A,'function a7(){if(Ju)return Ju;','function a7(){if(Ju)return Ju;paint54();furn54();')
rep(A,'art:o14(z0.art()),','art:o14(z0.art()),rug54:o14(z0.rug54()),')
rep(A,'for(let t in Ju)Ju[t].maskNode=QXt();return Ju}','for(let t in Ju){Ju[t].maskNode=QXt();/^(glow|glass|frosted|sign|stained)$/.test(t)||lit54(Ju[t],Ju[t].map)}return Ju}')
rep(A,'function Ggt(o14){if(','function Ggt(o14){skyIn54(o14);if(')
rep(A,'zgt.setRGB(1,.97-.03*(1-o14),.92-.06*(1-o14)).multiplyScalar(e)','zgt.setRGB(1,.985,.96).multiplyScalar(.93+.07*o14)')
# --- curtains and blinds
rep(A,'&&i.kind!=="bath"&&s.cover!=="boards"){let S=t.style.trap?5918533:','&&i.kind!=="bath"&&s.cover!=="boards"&&!(homes54(t)&&!t.style.trap&&(/^(bath|ensuite|kitchen|utility|dressing)/.test(i.name)?soft54(o14,"plain",M,-b/2-.03,b/2+.03,.02,.055,s.top-.3,s.top+.05,[15064278,12171182,10133136][t.site.id%3],.008):curtains54(o14,M,b,s,r,t.site.id+i.name.length),1))){let S=t.style.trap?5918533:')
# --- rooms
rep(A,'h?(o14.room(N,"living",0,0,b,v,{floor:D,wall:F,windows:1,cover:r?"boards":null}),o14.room(N,"dining",b+g,0,s,v,{floor:D,wall:["plaster",T],windows:1})):','h?(()=>{const f=o14.flip54=!t.brothersHome&&b<s-b-g,A={floor:D,wall:F,windows:1,cover:r?"boards":null},M={floor:D,wall:["plaster",T],windows:1},X=t.brothersHome||r?null:{name:"study",w:3.4,at:.7,opt:{floor:D,wall:["plaster",Ce(e,pal54.deep)],windows:1}};f?(side54(o14,N,"dining",0,b,0,v,M,true,6.4,null),side54(o14,N,"living",b+g,s,0,v,A,false,6.2,X)):(side54(o14,N,"living",0,b,0,v,A,true,6.2,X),side54(o14,N,"dining",b+g,s,0,v,M,false,6.4,null))})():')
rep(A,':o14.room(N,"kitchen",0,v,s,i,{floor:B,wall:["plaster",T],winW:1.3})',':h&&!t.brothersHome&&!r?kitRooms54(o14,N,s,v,i,b+d+(g-d)/2,B,_?D:["wood",C],["plaster",T]):o14.room(N,"kitchen",0,v,s,i,{floor:B,wall:["plaster",T],winW:1.3,sill:t.brothersHome?void 0:1.06})')
rep(A,'{at:t.brothersHome?.88:h?w/2:ks(1.7,.6,v-.6)}),h&&o14.door(N,"hall","dining",{at:v-1.2})','{at:t.brothersHome?.88:h?o14.flip54?v-1.2:w/2:ks(1.7,.6,v-.6)}),h&&o14.door(N,"hall","dining",{at:o14.flip54?w/2:v-1.2})')
W='const bath54=t.brothersHome||r||t.grow?null:k=>({name:k,w:2.4,at:.5,opt:{floor:["tile",J],wall:["tile",15921644],frosted:true,winW:.6}}),robe54=t.brothersHome||r||t.grow?null:k=>({name:k,w:2.6,at:.5,opt:{floor:et,wall:["plaster",T],windows:0}});'
rep(A,'if(h){o14.room(O,"bed1",0,0,b,v,{floor:et,wall:["plaster",Ce(e,Object.values(ea))]}),o14.room(O,"bed2",b+g,0,s,v,{floor:et,wall:["plaster",Ce(e,Object.values(ea))]});','if(h){'+W+'side54(o14,O,"bed1",0,b,0,v,{floor:et,wall:["plaster",Ce(e,Object.values(ea))]},true,4.6,bath54&&bath54("ensuite")),side54(o14,O,"bed2",b+g,s,0,v,{floor:et,wall:["plaster",Ce(e,Object.values(ea))]},false,4.6,bath54&&bath54("ensuite2"));')
rep(A,'o14.room(O,"bed3",0,v,b,i,{floor:et,wall:["plaster",T]}),o14.room(O,t.brothersHome?"study":"bed4",b+g,v,s,i,{floor:et,wall:["plaster",Ce(e,Object.values(ea))]})','side54(o14,O,"bed3",0,b,v,i,{floor:et,wall:["plaster",T]},true,4.6,robe54&&robe54("dressing")),side54(o14,O,t.brothersHome?"study":"bed4",b+g,s,v,i,{floor:et,wall:["plaster",Ce(e,Object.values(ea))]},false,4.6,robe54&&robe54("dressing2"))')
rep(A,'o14.finish(),Mgt(o14,t),bXt(o14,t)}','o14.finish(),Mgt(o14,t),bXt(o14,t),dress54(o14,t)}')
rep(A,'jG(o14,s,u,p,"units",Math.min(f,a?5:3.6)','jG(o14,s,u,p,"units",Math.min(f,a?5:4.2)')
# --- bungalows: living side is the wide side
rep(A,'let m=o14.level(n-.12),A=i*.55,g=(i-2)/2;','let m=o14.level(n-.12),A=i*.55,g=(i-2)/2,fl54=!t.grow&&a<s-r-.4,[lx54,mx54]=fl54?[r,s]:[0,a],[bx54,cx54]=fl54?[0,a]:[r,s];')
rep(A,'o14.room(m,"living",0,0,a,A,{floor:f,wall:["plaster",l]}),o14.room(m,"kitchen",0,A,a,i,{floor:Ce(e,[["tile",14999768],["tile",13222580],["wood",14270620]]),wall:["plaster",c],winW:1.2}),o14.room(m,"bed1",r,0,s,g,','side54(o14,m,"living",lx54,mx54,0,A,{floor:f,wall:["plaster",l]},!fl54,5.4,{name:"study",w:3.2,at:.6,opt:{floor:f,wall:["plaster",Ce(e,pal54.deep)]}}),side54(o14,m,"kitchen",lx54,mx54,A,i,{group:mx54-lx54>7.3?"kd":null,floor:Ce(e,[["tile",14999768],["tile",13222580],["wood",14270620]]),wall:["plaster",c],winW:1.2,sill:1.06},!fl54,4.3,{name:"family",w:99,group:1,opt:{group:"kd",floor:d?f:["wood",u],wall:["plaster",c]}}),o14.room(m,"bed1",bx54,0,cx54,g,')
rep(A,'o14.room(m,"bath",r,g,s,g+2,','o14.room(m,"bath",bx54,g,cx54,g+2,')
rep(A,'o14.room(m,"bed2",r,g+2,s,i,','o14.room(m,"bed2",bx54,g+2,cx54,i,')
rep(A,'o14.door(m,"living","kitchen",{at:a/2})','o14.door(m,"living","kitchen",{at:fl54?r+a/2+.3:s-r>5?a-1.2:a/2})')
rep(A,'R=Oe(o14,m,_,"x1",C?"bed2":"bed1",C?1.5:.95','R=Oe(o14,m,_,fl54?"x0":"x1",C?"bed2":"bed1",C?1.5:.95')
rep(A,'o14.add(m,"bedside",R.x+(R.d/2-.25),D,','o14.add(m,"bedside",R.x+(fl54?-1:1)*(R.d/2-.25),D,')
rep(A,'Oe(o14,m,S,"x1","bath",Math.min(1.7','Oe(o14,m,S,fl54?"x0":"x1","bath",Math.min(1.7')
rep(A,'Oe(o14,m,o14.find(m,"corridor"),"x0","coathooks",.9,.3,1.7,{at:.08,solid:false})}','Oe(o14,m,o14.find(m,"corridor"),"x0","coathooks",.9,.3,1.7,{at:.08,solid:false}),dress54(o14,t)}')
# --- colours: warm whites, sage, stone and clay instead of lemon, lilac and pink
rep(A,'lilac:13352918','lilac:0xc9d1d6')
rep(A,'lemon:15720616','lemon:0xe8ddc8')
rep(A,'blush:14926518','blush:0xe6dbd0')
rep(A,'mustard:13739338','mustard:0xddd0b8')
rep(A,'y8=[12167567,9211795,7172736,10186332,6122840,13088931,8018532,5200494]','y8=[0xcbbfae,0xa9a6a0,0x8f9398,0xbba992,0x9aa394,0xd8cdbb,0xb3a79a,0x77808c]')
rep(A,'bgt=[16777215,15258290,12950122,10121296,15786956]','bgt=[0xffffff,0xf0e2cc,0xd9c3a4,0xe6d3b6,0xbfa27f]')
rep(A,'ygt=[15987699,10466248,14268336,8228468,4082529,15194552]','ygt=[0xf4f1ea,0xb4c0b4,0xd9b998,0x8b9aa8,0x4a5a70,0xe3d3c4]')
L=src('roomLight.js')+src('homes54.js').replace('const TASTE54','var TASTE54')
L+='''const UI8_54=J6;
function kitRooms54(p,N,s,v,i,dx,tile,wood,wall){
 const left=dx<s/2,kw=ks(s*.42,4,5.6),o={group:'kd',floor:tile,wall,winW:1.3,sill:1.06},f={group:'kd',floor:wood,wall,winW:1.7};
 let a=left?0:Math.min(s-kw,dx-.7),b=left?Math.max(kw,dx+.7):s;p.room(N,'kitchen',a,v,b,i,o);
 let c=left?b:0,d=left?s:a;if(d-c>7.4){const m=left?d-2.4:c+2.4;left?p.room(N,'utility',m,v,d,i,{floor:tile,wall}):p.room(N,'utility',c,v,m,i,{floor:tile,wall});p.door(N,'family','utility',{at:(v+i)/2});left?d=m:c=m}
 p.room(N,'family',c,v,d,i,f)}
'''
rep(A,'var ch=(o14,t)=>{','\n'+L+'\nvar ch=(o14,t)=>{')

# --- kitchens: units only against a real wall, sink under the window
rep(A,'?e.x0:e.x1,d=[];for(let A of t.walls)if(','?e.x0:e.x1,d=[];if(e.group){const q=t.walls.filter(A=>A.o===(r?"h":"v")&&Math.abs(A.c-h)<.03&&A.rooms.includes(e)).sort((a,b)=>a.a-b.a);if(!q.length)return null;let x=l;for(const A of q){A.a>x+.05&&d.push([x-.05,A.a+.05]);x=Math.max(x,A.b)}x<c-.05&&d.push([x-.05,c+.05])}for(let A of t.walls)if(')
rep(A,'if(m&&o14.add(s,"wallunits",m.x,m.y,m.w*.8,.34,.7,{rot:m.rot,base:1.45,col:m.col,solid:false}),','if(m&&(n?o14.add(s,"wallunits",m.x,m.y,m.w*.8,.34,.7,{rot:m.rot,base:1.45,col:m.col,solid:false}):kitWall54(o14,s,u,m,m.col)),')
rep(A,'E&&o14.add(m,"wallunits",E.x,E.y,E.w*.8,.34,.7,{rot:E.rot,base:1.45,col:p[0],solid:false})','E&&kitWall54(o14,m,b,E,p[0])')
rep(A,'{group:U?"kd":"kitchen",floor:B,wall:["plaster",T]}','{group:U?"kd":"kitchen",floor:B,wall:["plaster",T],sill:t.brothersHome?void 0:1.06}')
rep(A,'nicotine:14271631','nicotine:0xdfd5bd')
# --- the seaside hotels, restaurants and homes are laid out in a mirrored frame: turn their signs, menus and screens the right way round
rep(A,'function room49(entry){','''function flip54(e){const s=e.site;if(s.ax[0]*s.ay[1]-s.ax[1]*s.ay[0]>0)return;e.group.traverse(o=>{const m=o.isMesh&&!Array.isArray(o.material)&&o.material.map,g=o.geometry;if(!m?.isCanvasTexture||g.userData.f54||!(g.type==='PlaneGeometry'||m.image?.width===768))return;g.userData.f54=!0;const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,1-u.getX(i));u.needsUpdate=!0})}
function room49(entry){''')
rep(A,'if(t.kind==="bank")vault49(this.bankJobs,e,0);let r=this;','if(t.kind==="bank")vault49(this.bankJobs,e,0);flip54(e);let r=this;')
