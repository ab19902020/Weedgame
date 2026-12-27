# dev-69: own faces: the main character and people in the street with heads from the character maker
before(A,'var CG=class{constructor(t){this.G=t,this.byKey=new Map,t.tiles.listeners.push(',src('faces92.js')+'\n')
rep(A,'d.hero&&(l.net63?l.net63.fit:this.outfits)?.apply(u);','if(d.hero){(l.net63?l.net63.fit:this.outfits)?.apply(u);l.net63||hero92(u,l)}')
rep(A,'skin=rig.skin79??b?.lookFor?.(b.active)?.skin??11829861','skin=rig.skin79??FC92.hero?.hex??b?.lookFor?.(b.active)?.skin??11829861')
# the crowd: a body whose head is somebody else's keeps its own out of sight
rep(A,'M0(this.group);this.ready=true;PPL58=this}','M0(this.group);this.ready=true;PPL58=this;this.faces=new Faces92(this);faces92().catch(()=>{}).then(()=>this.faces.load()).catch(e=>console.warn("faces92",e))}')
rep(A,"const one=(b,w,acc,nac)=>{const q=px(b.mul(2)).toVar(),tr=px(b.mul(2).add(1)).toVar();rw.addAssign(tr.w.mul(w));acc.addAssign(qr(q,rest).mul(z(1).sub(tr.w)).add(tr.xyz).mul(w));nac.addAssign(qr(q,nn).mul(w))};",
 "const hid92=far?null:(()=>{const w=px(z(9)).w;return V(.25,w).mul(V(w,.75)).toVar()})();if(!far){const own=yt(V(3.5,b0).mul(V(b0,4.5)),V(3.5,reg).mul(V(reg,4.5))).mul(hid92),nk=V(reg,.5).mul(V(1.485,rest.y)).mul(hid92).mul(.24);rest.assign(Q(rest,H(px(z(58)).x,1.53,-.012),own));rest.x.assign(Q(rest.x,px(z(58)).x,nk.mul(z(1).sub(own))));rest.z.assign(Q(rest.z,z(-.004),nk.mul(z(1).sub(own))))}\n   const one=(b,w,acc,nac)=>{const q=px(b.mul(2)).toVar(),tr=px(b.mul(2).add(1)).toVar(),gone=V(.75,tr.w).toVar();rw.addAssign(gone.mul(w));acc.addAssign(qr(q,rest).mul(z(1).sub(gone)).add(tr.xyz).mul(w));nac.addAssign(qr(q,nn).mul(w))};")
rep(A,'for(const g of this.near)g&&(g.n=0);this.nf=0;','for(const g of this.near)g&&(g.n=0);this.nf=0;this.faces?.begin();')
rep(A,'this.stats.near++}else g=null}','this.stats.near++}else g=null}{const k=o+39;if(D[k]!==1)D[k]=g&&this.faces?.take(e,s)?.5:0}')
rep(A,'this.fly92(Math.min(.05,this.dt||.016));','this.fly92(Math.min(.05,this.dt||.016));this.faces?.end();')

# the way into the character maker: title page, wardrobe and phone
rep(A,'row.append(set,fs);box.append(row);','row.append(set,fs);box.append(row);title92(menu,n);')
rep(A,'case"wardrobe40":return this.go("wardrobe40");','case"wardrobe40":return this.go("wardrobe40");case"maker92":return maker92(s,true);')
rep(A,'Mix &amp; Match</span></div>${bar}','Mix &amp; Match</span></div>${ward92()}${bar}')
F['hud.css']+=src('faces92.css')
# a woman as main character does not speak with Cal's voice
rep(A,'isCal(){return(this.G.brothers?.me?.short||"Cal")==="Cal"}','isCal(){return(this.G.brothers?.me?.short||"Cal")==="Cal"&&FC92.hero?.p.body!=="f"}')
# the game's own texts call the player by the name of the character they made
rep(A,'this.b=e?.brothers?.length?[e.brothers[0]]:[{...cg,x:0,y:0,z:0,heading:0,vehicle:null}],','this.b=[named92(e?.brothers?.length?e.brothers[0]:{...cg,x:0,y:0,z:0,heading:0,vehicle:null})],')
rep(A,'isCal(){return(this.G.brothers?.me?.short||"Cal")==="Cal"&&FC92.hero?.p.body!=="f"}','isCal(){return FC92.hero?.p.body!=="f"}')
