
# dev-69: every car gets real glass, modelled bodies stand in for the code-made ones, light copies of the real shapes further away, wheels flush with the wings
before(A,'// (dev-68) a car from twenty-odd metres away',src('cars92.js')+'\n')
rep(A,'this.make=a,this.shadowsOn=e,this.scene=t,this.loadPack();','this.make=a,this.shadowsOn=e,this.scene=t,this.cars92=new Cars92(this),this.loadPack();')
rep(A,'const q90=x.far?null:low90(v);this.meshes[x.name]=','const J92=await lod92(),L92=J92?.J[x.name];if(L92){this.cars92.build(x.name,b,v,C,L92,J92.B,x.glassMap?M:null);for(const w92 of BODY92[x.name]||[])this.cars92.stand(w92,x.name,b,v,J92.J[w92[0]]||L92,J92.B,C,x.glassMap?M:null);Ba.loaded.add(x.name);continue}const q90=x.far?null:low90(v);this.meshes[x.name]=')
# drawing: glass, third step of the distance, light wheels
rep(A,'const seats=this.seats71??=new Cabins71(this.scene);seats.start();','const seats=this.seats71??=new Cabins71(this.scene);seats.start();const C92=this.cars92,r92=this._c92||={};C92.start();for(const B in this.low92)r92[B]=0;')
rep(A,'O=I.far&&!B.player&&!B.camInside&&this.meshes[I.far]&&N>(U&2?y*.84:y*1.17)','O=I.far&&!this.low92?.[B.model]&&!B.player&&!B.camInside&&this.meshes[I.far]&&N>(U&2?y*.84:y*1.17)')
rep(A,'B._lod=(W?1:0)|(O?2:0)|(et?4:0);let ot=et?J:this.meshes[Y],ht=et?r:a,ct=ht[Y];','const lo92=et&&this.low92?.[Y]&&N>(U&8?3150:3600);B._lod=(W?1:0)|(O?2:0)|(et?4:0)|(lo92?8:0);let ot=lo92?this.low92[Y]:et?J:this.meshes[Y],ht=lo92?r92:et?r:a,ct=ht[Y];')
rep(A,'!B.hasCabin){ht[Y]++,','!B.hasCabin){shown71&&!B.burnt&&!B.camInside&&C92.add(Y,this._m,B);ht[Y]++,')
rep(A,'let pt=Rpt[Y]||=zpt(Y,j),Et=j.wr,','const far92=et&&!j.f1Wheels&&C92.n<1196;let pt=Rpt[Y]||=zpt(Y,j),Et=j.wr,')
rep(A,'qt=B.spin||0,Jt=this.iWheel.array;','qt=B.spin||0,Jt=far92?C92.iW.array:this.iWheel.array;')
rep(A,'let is=Ct[Se],cs=Ct[Se+1],Fs=Ct[Se+2];Jt[h*4]=ce,Jt[h*4+1]=Ee,Jt[h*4+2]=Fs?qt:(B.rear45??qt),Jt[h*4+3]=','let is=Ct[Se],cs=Ct[Se+1],Fs=Ct[Se+2];const h9=far92?C92.n:h;Jt[h9*4]=ce,Jt[h9*4+1]=Ee,Jt[h9*4+2]=Fs?qt:(B.rear45??qt),Jt[h9*4+3]=')
rep(A,'this.wheels.setMatrixAt(h++,this._w)}}}seats.finish();','far92?C92.wm.setMatrixAt(C92.n++,this._w):this.wheels.setMatrixAt(h++,this._w)}}}seats.finish();C92.end();for(const B in this.low92)FZ(this.low92[B],r92[B]);')
# wheels flush with the wing over them
rep(A,'r=t.wheels===2?[i+n,0,1,-i+n,0,0]:[i+n,s,1,i+n,-s,1,-i+n,s,0,-i+n,-s,0];return{sty:a,posts:r}','e92=!t.f1Wheels&&(t.edge92||EDGE92[o14]),f92=e92?e92[0]-.012-(t.tyre||.22)*.51:s,b92=e92?e92[1]-.012-(t.tyre||.22)*.51:s,r=t.wheels===2?[i+n,0,1,-i+n,0,0]:[i+n,f92,1,i+n,-f92,1,-i+n,b92,0,-i+n,-b92,0];return{sty:a,posts:r}')

# the shading painted into the pictures of the small cars counts for half: the sun of the game does the rest
rep(A,'k.mul(S(c).div(z(Ii)).clamp(.38,1.65))','k.mul(S(c).div(z(Ii)).max(1e-4).pow(.5).clamp(.55,1.3))')
rep(A,'k.mul(S(c).div(S(ds).max(.004)).clamp(.35,1.6))','k.mul(s?.masked92?S(c).div(S(ds)).max(1e-4).pow(.4).clamp(.6,1.25):S(c).div(S(ds).max(.004)).clamp(.35,1.6))')
rep(A,'let C=VWt(y,S&&[S.r,S.g,S.b],e,b,_,KF[x.name]','x.masked&&(b.masked92=true);let C=VWt(y,S&&[S.r,S.g,S.b],e||x.masked,b,_,KF[x.name]')
rep(A,'function vK(o14,t,e=null){let s=t.L,i=t.W,n=t.H||1.45,','function vK(o14,t,e=null){let s=t.L,i=t.W,n=t.cabH||t.H||1.45,')

# its wheels fill the arches
rep(A,'renegade:{L:4.24,W:1.94,H:1.93,wb:2.66,wr:.37,','renegade:{L:4.24,W:1.94,H:1.93,wb:2.66,wr:.42,')
# the fire engine: lamps where the new front has them
rep(A,'fire:{h:[[3.359,1.503,.91,3.301,3.387,1.466,1.529,.82,1.018]]','fire:{h:[[3.43,1.15,.895,3.36,3.44,1.07,1.23,.735,1.04]]')
# working vehicles on steel wheels
rep(A,'var _stkRim={porsche911:','var _stkRim={fire:[.60,13,0,0],cashtruck:[.64,13,0,0],policevan:[.70,13,0,0],ambulance:[.70,13,0,0],porsche911:')
# the cash van's cab: panes cut to the openings of the cab, not flat plates in front of them
rep(A,'let I=new oi([new Ut(1.46,1.68),new Ut(2.74,1.68),new Ut(2.56,2.23),new Ut(1.46,2.23)]);for(let W of[-1,1]){let O=new at(new so(I),i.cabGlass);O.position.z=W*.985,e.add(O)}let L=new at(new ne(1.74,Math.hypot(.57,.25)),i.cabGlass);L.rotation.set(0,Math.PI/2,Math.atan2(.25,.57),"ZYX"),L.position.set(2.56,1.965,0),e.add(L);',
 '''let I=(V9,F9)=>{const g=new Zt;g.setAttribute("position",new Pt(V9.flat(),3));g.setIndex(F9);g.computeVertexNormals();const O=new at(g,i.cabGlass);e.add(O)};
 for(let W of[-1,1]){const Zs=y=>W*(y>1.7?.905-(y-1.7)*.19:.942-(y-1.385)*.117)-(W<0?.12:0),Q9=[[1.48,2.23],[2.365,2.23],[2.71,1.70],[2.71,1.375],[2.39,1.375],[2.19,1.64],[2.13,1.685],[1.48,1.685]].map(([x,y])=>[x,y,Zs(y)]);I(Q9,W>0?[0,7,6,0,6,1,1,6,2,6,5,2,5,3,2,5,4,3]:[0,6,7,0,1,6,1,2,6,6,2,5,5,2,3,5,3,4])}
 {const Y9=[[2.29,2.480,-.875,.80],[2.0,2.660,-.96,.85],[1.8,2.760,-.98,.87],[1.58,2.868,-1,.895]],V9=[],F9=[];for(const[y,x,a0,b0]of Y9)for(let k=0;k<7;k++){const t=k/3-1;V9.push([x+.03*(1-t*t),y,(a0+b0)/2+(b0-a0)/2*t])}for(let r9=0;r9<3;r9++)for(let k=0;k<6;k++){const p=r9*7+k;F9.push(p,p+7,p+1,p+1,p+7,p+8)}I(V9,F9)}''')
