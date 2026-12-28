# (dev-72) the cities from the air; no old county ground over the islands
before(A,'class CityFars56{',src('air96.js')+'\n')
rep(A,'let n=this.G.island,a=n?.seaY??12,r=e.gx,l=e.gz,','let n=this.G.island,a=n?.seaY??12,r=e.gx,l=e.gz,own96=new Set(this.G.manifest.countyTiles?this.G.manifest.tiles.slice(0,this.G.manifest.countyTiles):this.G.manifest.tiles),dry96=new Uint8Array(r*l),near96=(w,M)=>{let o=false;for(let q=-1;q<=1;q++)for(let e=-1;e<=1;e++){const v=(w+q)+"_"+(M+e);if(own96.has(v))o=true;else if(n.hasLand(w+q,M+e))return false}return o},')
rep(A,'if(!n.hasLand(w,M)){let v=`${w}_${M}`;y=n.isCoastTile(v)?n.sampleCoast(x,b).y-.8:a-10}}','const v=`${w}_${M}`;if(!own96.has(v)){const city96=n.hasLand(w,M);y=!city96&&n.isCoastTile(v)&&near96(w,M)?n.sampleCoast(x,b).y-.8:a-10;if(y<a-6)dry96[g]=1}}')
rep(A,'g=m*r+A,x=g+1,b=g+r,y=b+1;d[u++]=g,','g=m*r+A,x=g+1,b=g+r,y=b+1;if(dry96[g]&dry96[x]&dry96[b]&dry96[y])continue;d[u++]=g,')
rep(A,'f.setIndex(new ee(d,1)),f.computeVertexNormals(),f.computeBoundingSphere();let p=new _w({polygonOffset:true','f.setIndex(new ee(d.slice(0,u),1)),f.computeVertexNormals(),f.computeBoundingSphere();let p=new _w({polygonOffset:true')
# haze: the band that hides the end of the streets from the ground, and the milk over the sea, go as you climb
rep(A,'uwTop:zu54(12),','uwTop:zu54(12),airK:zu54(1),')
rep(A,'.mul(.94*EDGE58)','.mul(z(.94*EDGE58).mul(Z.airK))')
rep(A,'Z.fogDensity.add(14e-5)','Z.fogDensity.mul(Z.airK.mul(.7).add(.3)).add(Z.airK.mul(12e-5).add(2e-5))',2)
rep(A,'this.far=new at(f,p),this.far.name="farTerrain"','this.far=new at(f,haze56(p,.42)),this.far.name="farTerrain"')
rep(A,'C=this._buildingMaterial(null),R=this._buildingMaterial(this.uHouseR),B=this._treeMaterial()','C=haze56(this._buildingMaterial(null),.42),R=haze56(this._buildingMaterial(this.uHouseR),.42),B=haze56(this._treeMaterial(),.42)')
# the shallow-water detail is known only in a square around you: its edge is soft now, and from the air the whole sea is one
rep(A,'p=Q(z(20),f.r.mul(255*256).add(f.b.mul(255)).mul(22/65535).sub(2),l),m=fe(a.sub(qe.xz))','p=Q(z(20),f.r.mul(255*256).add(f.b.mul(255)).mul(22/65535).sub(2),l.mul(K(0,.09,Ve(Ve(r.x,z(1).sub(r.x)),Ve(r.y,z(1).sub(r.y))))).mul(Z.airK)),m=fe(a.sub(qe.xz))')
# the county from the air: its aerial picture was nearly black in the towns and its trees neon
rep(A,'p.colorNode=m.rgb.add(m.rgb.sub(A.rgb).mul(.4)).clamp(0,1);','const c96=m.rgb.add(m.rgb.sub(A.rgb).mul(.4)).clamp(0,1);p.colorNode=Q(H($t(c96,H(.3,.59,.11))),c96,.74).mul(1.32).add(H(.016,.017,.014)).mul(Q(H(1),H(.3,.34,.42),Z.night));')
rep(A,'B=haze56(this._treeMaterial(),.42)','B=haze56(this._treeMaterial(),.42);B.colorNode=B.colorNode.mul(H(.72,.62,.56))')
# grass seen from above: the light and dark bands of its 41 m pattern go flat with height
rep(A,'dt = K(0.39, 0.76, Y.mul(0.55).add(ct.mul(0.45))).mul(z(1).sub(Z.wet.mul(0.16)))','dt = Q(z(.52), K(0.39, 0.76, Y.mul(0.55).add(ct.mul(0.45))), Z.airK.mul(.8).add(.2)).mul(z(1).sub(Z.wet.mul(0.16)))')
# at night the eye up there settles on the lights, not on the grass
rep(A,'T.toneMappingExposure=Cft(Z.night.value,Z.cover.value,T.toneMapping===kf);','T.toneMappingExposure=Cft(Z.night.value,Z.cover.value,T.toneMapping===kf)*(1-.42*(1-Z.airK.value)*Z.night.value);')
# windows of the far county: some houses lit, some not
rep(A,'B.colorNode=B.colorNode.mul(H(.72,.62,.56));','B.colorNode=B.colorNode.mul(H(.72,.62,.56)).mul(Q(z(1),z(.45),Z.night));for(const m of[C,R])m.emissiveNode=lit96(m.emissiveNode);')
# the near streets at night: the pools of their lamps seen from above
rep(A,'.add(gate62(mir.greaterThan(0.003), 3, () => Hdt(e, up, mir, L)))),','.add(gate62(mir.greaterThan(0.003), 3, () => Hdt(e, up, mir, L))).add(gate62(z(1).sub(Z.airK).mul(Z.night).greaterThan(.01), 3, () => airLamp96(e.xz).mul(z(1).sub(Z.airK)).mul(Z.night)))),')
# the switch for the edge haze sits with the shared values, so that every kind of graphics sees it change; from the air the sea is not see-through
rep(A,'let C=new bl,R=Bt(1);{let Et=de.sub(qe)','let C=new bl,R=zu54(1);{let Et=de.sub(qe)')
rep(A,'js=Q(z(.2),z(.985),K(0,5.4,p));','js=yt(Q(z(.2),z(.985),K(0,5.4,p)),z(1).sub(Z.airK));')
# the sea from above mirrors the upper sky as well as the glow at the horizon: blue-grey under a sunset, not mud
rep(A,'Ai.z))).mul(z(1).sub(Z.night.mul(.75))).mul(.9),vs=','Ai.z))).mul(z(1).sub(Z.night.mul(.75))).mul(.9).toVar(),re96=Q(Re,H(Z.zenith).mul(z(1).sub(Z.night.mul(.8))).mul(1.15),z(1).sub(Z.airK).mul(K(.02,.3,tt.y)).mul(.78)),vs=')
rep(A,'add(Re.mul(We)).add(vs.mul(z(1).sub(Ii))),Zs=','add(re96.mul(We)).add(vs.mul(z(1).sub(Ii))),Zs=')
# haze over the water from the air gathers with distance, like the haze over the land
rep(A,'ti=z(1).sub(Cs(m.mul(Z.fogDensity.mul(Z.airK.mul(.7).add(.3)).add(Z.airK.mul(12e-5).add(2e-5))).negate()))','tq96=m.mul(Z.fogDensity.mul(.42).add(1.2e-5)),ti=Q(z(1).sub(Cs(tq96.mul(tq96).negate())),z(1).sub(Cs(m.mul(Z.fogDensity.add(14e-5)).negate())),Z.airK)')
# a river seen from above shows more sky than mud
rep(A,'We=it.mul(z(1).sub(Ii.mul(.92)))','We=it.add(z(1).sub(Z.airK).mul(.2)).mul(z(1).sub(Ii.mul(.92)))')
