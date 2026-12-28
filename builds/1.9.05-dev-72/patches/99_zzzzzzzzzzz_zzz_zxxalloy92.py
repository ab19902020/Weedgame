# dev-69: alloy wheels as real shapes with cut faces, bolts, drilled discs and coloured calipers; the same designs as pictures further away; caliper colours in the garage
before(A,'// ---- (dev-69) every car: real panes of glass',src('alloy92.js')+'\n')
rep(A,'this.cars92=new Cars92(this),this.loadPack();','this.cars92=new Cars92(this),this.loadPack();')
# the wheel shader further away reads the pictures of the real shapes
rep(A,'function bpt(){let o14=new vt({roughness:.85}),t=Te("iWheel","vec4"),e=Qs,s=fe(e.xy),i=t.x,n=le(t.y.add(.5)),','function bpt(m92){let o14=new vt({roughness:.85}),t=Te("iWheel","vec4"),e=Qs,s=fe(e.xy),i=t.x,n=le(t.y.add(.5)),c92=Yr(rN.map((q,k)=>new De(AL92.indexOf(RN92[k]),0,0,0)),"vec4").element(_e(n.clamp(0,rN.length-1))).x,is92=V(-.5,c92),t92=pe(m92,It(Dt(c92.div(5)).mul(5).add(.5),le(c92.div(5)).add(.5)).add(e.xy.div(i.max(.05)).mul(.485).clamp(-.499,.499)).div(5)),w92=t92.a.max(.12),')
rep(A,'S=Q(Q(V(y,x),v,p.y).mul(z(1).sub(M)),z(1).sub(T),k),_=','S=Q(Q(Q(V(y,x),v,p.y).mul(z(1).sub(M)),z(1).sub(T),k),t92.a,is92),_=')
rep(A,'st=Q(z(1).sub(K(x.mul(.45),x.mul(.75),y)),z(1),k).mul(V(i.mul(.12),s)),','st=Q(Q(z(1).sub(K(x.mul(.45),x.mul(.75),y)),z(1),k).mul(V(i.mul(.12),s)),t92.r.div(w92),is92),')
rep(A,'At=Q(z(1),K(.08,.96,g).mul(.52).add(.48),m.w.max(.28)).mul(z(1).sub(K(x.mul(.76),x,y).mul(m.w.max(.35)).mul(.42).mul(z(1).sub(k)))).add(bev.mul(.32)),','At=Q(Q(z(1),K(.08,.96,g).mul(.52).add(.48),m.w.max(.28)).mul(z(1).sub(K(x.mul(.76),x,y).mul(m.w.max(.35)).mul(.42).mul(z(1).sub(k)))).add(bev.mul(.32)),t92.g.div(w92).mul(.95).add(.1),is92),')
rep(A,'.mul(z(1).sub(F)).mul(z(1).sub(qo(n,4))),Ht=','.mul(z(1).sub(F)).mul(z(1).sub(qo(n,4))).mul(z(1).sub(is92)).add(t92.b.mul(is92).mul(V(i.mul(.13),s))),Ht=')
rep(A,'let n=bpt();this.wheels=new we(i,n,1500)','const a92=this.alloy92=new Alloy92(this);let n=bpt(a92.map);this.wheels=new we(i,n,1500)')
# new rows of designs, at the end
rep(A,'[5,.36,0,.82,0,0,0,0,.25,24,1,.72]],BZ=28;','[5,.36,0,.82,0,0,0,0,.25,24,1,.72],[10,.4,0,1,0,0,0,0],[10,.4,0,1,0,0,0,0],[15,.3,0,1,0,0,0,0],[10,.3,0,1,0,1,0,0],[10,.5,0,1,0,0,0,0],[10,.3,0,.8,0,0,0,0],[10,.3,.5,.8,0,0,0,0],[10,.3,.6,.8,0,0,0,0]],BZ=28;')
rep(A,'{id:40,name:"VIP Chrome Deep-Lip 5",design:40,rim:.80,cost:1150}],','{id:40,name:"VIP Chrome Deep-Lip 5",design:40,rim:.80,cost:1150},{id:41,name:"Tulip 20 Diamond Cut",design:41,rim:.84,cost:1240},{id:42,name:"Petal 10 Forged",design:42,rim:.83,cost:1200},{id:43,name:"Goldwave 15",design:43,rim:.83,cost:1160},{id:44,name:"Crossfire 20",design:44,rim:.83,cost:1180},{id:45,name:"Hexa 5 Monoblock",design:45,rim:.84,cost:1220},{id:46,name:"Razor 10",design:46,rim:.84,cost:1260},{id:47,name:"Twister 10",design:47,rim:.83,cost:1190},{id:48,name:"Cyclone 10 Diamond Cut",design:48,rim:.84,cost:1300}],')
rep(A,'{id:5,name:"Multi-Spoke Drift",design:4,','{id:5,name:"Multi-Spoke Drift",design:43,')
for a,b in [("BBS RS Deep-Dish Mesh","Big Ben RS Deep-Dish Mesh"),("TE37 Concave 6-Spoke","Tea-37 Concave 6-Spoke"),("RS6 Rotor Blade 5","Rotor Blade 5"),("AMG Monoblock Aero","Monoblock 5"),("M-Sport 666M Star Mesh","Star Mesh 20"),("Vossen HF-5 Split Y","Fossen Split Y"),('Range Rover Turbine 22\\"','Rover Razor 22\\"'),("Rotiform LAS-R Aero","Rotaform Aero"),("HRE P101 Forged 5-Y","H-Are-E Forged 5-Y"),("Brabus Monoblock Z 10","Barbus Split Z 10")]:
    rep(A,'name:"%s"'%a,'name:"%s"'%b)
rep(A,'{id:0,name:"Stock Silver",hex:12764876','{id:0,name:"Stock Finish",hex:12764876')
# drawing
rep(A,'let Wt=(B.custom?.wheel||0)*4+','let Wt=(B.custom?.wheel||(j.f1Wheels||j.wheels===2?0:stockFin92(Y,B)))*4+')
rep(A,'const far92=et&&!j.f1Wheels&&C92.n<1196;','const far92=et&&!j.f1Wheels&&C92.n<1196,al92=!j.f1Wheels&&j.wheels!==2&&!B.burnt&&(N<al92R||B.player&&N<900)&&L>.98;')
rep(A,'let is=Ct[Se],cs=Ct[Se+1],Fs=Ct[Se+2];const h9=','let is=Ct[Se],cs=Ct[Se+1],Fs=Ct[Se+2];if(al92&&this.alloy92.put(B,j,Y,ce,Ee,is,cs,Fs,Se/3,this._g,Fs?qt:(B.rear45??qt),N))continue;const h9=')
rep(A,'const C92=this.cars92,r92=this._c92||={};C92.start();','const C92=this.cars92,r92=this._c92||={};C92.start();this.alloy92.start(e);const al92R=s<=300?100:s<=420?196:324;')
rep(A,'seats.finish();C92.end();','seats.finish();C92.end();this.alloy92.end();')
# caliper colours: a new choice in the garage, kept with the other choices of the car
rep(A,'rimLip:0,smoke:0,horn:0}}function cpt(','rimLip:0,smoke:0,horn:0,caliper:0}}function cpt(')
rep(A,'horn:Math.max(0,Math.min(s3.length-1,e(o14.horn,0)|0))}}var','horn:Math.max(0,Math.min(s3.length-1,e(o14.horn,0)|0)),caliper:Math.max(0,Math.min(CP92.length-1,e(o14.caliper,0)|0))}}var')
rep(A,'(this.draft.rimLip||0)!==(t.rimLip||0)&&(s+=iN[this.draft.rimLip]?.cost||0),','(this.draft.rimLip||0)!==(t.rimLip||0)&&(s+=iN[this.draft.rimLip]?.cost||0),(this.draft.caliper||0)!==(t.caliper||0)&&(s+=CP92[this.draft.caliper]?.cost||0),')
rep(A,'{label:"Rim Lip",enter:"rimlip",desc:"Finish the outer lip on its own: polished, black, gold, chrome or body colour."}],{cam:4});','{label:"Rim Lip",enter:"rimlip",desc:"Finish the outer lip on its own: polished, black, gold, chrome or body colour."},{label:"Brake Calipers",enter:"caliper",desc:"Caliper colour behind the spokes. Bigger drilled and carbon discs come with the Brakes upgrade."}],{cam:4});if(t==="caliper")return h("Brake Calipers",CP92.map(d=>c(d.name,(i.caliper||0)===d.id,d.cost,()=>{e.caliper=d.id},{swatch:d.id?"rgb("+d.rgb.map(q=>Math.round(255*Math.pow(q,1/2.2)))+")":null})),{grid:true,cam:4});')
