// The console's materials (src/surfaces.cpp) in the game's own shaders: colour of 2048 a side, relief of 1024 with a height, joints of the brick that are really deep, and roofs of single slates.
module.exports=src=>{
 const put=(from,to)=>{const n=src.split(from).length-1;if(n!==1)throw Error('dev-87 surfaces mismatch ('+n+'): '+from.slice(0,70));src=src.replace(from,()=>to)}
 const between=(from,to,rep)=>{const i=src.indexOf(from),j=src.indexOf(to,i);if(i<0||j<0||src.indexOf(from,i+1)>=0)throw Error('dev-87 surfaces mismatch: '+from);src=src.slice(0,i)+rep+src.slice(j)}
 // the two arrays: BC7 with its smaller sizes ready made, and plain bytes for the relief
 between('function Adt(o14){','async function mdt(',`function Adt(o14){let t;if(o14){const M=[];for(let w=2048;w;w>>=1){const b=w+3>>2;M.push({data:new Uint8Array(b*b*16*$j),width:w,height:w})}t=new nv(M,2048,2048,$j,G5,Fn);t.minFilter=sn}
  else{t=new cp(new Uint8Array(4194304*$j).fill(128),1024,1024,$j);t.format=Ci;t.type=Fn;t.minFilter=sn;t.generateMipmaps=true}
  t.wrapS=t.wrapT=Ss;t.magFilter=fs;t.anisotropy=8;t.colorSpace=o14?ie:Zn;return t}`)
 between('async function Zj(','var $Ot,Ke,$j',`async function Zj(){const made=i=>new Promise(ok=>surfaceAsync('www/assets/tex/'+i,i,b=>{if(!b){console.warn('surface '+i);return ok()}let o=0;for(const m of Fb.mipmaps){const n=m.data.length/$j;m.data.set(new Uint8Array(b,o,n),n*i);o+=n}MD.image.data.set(new Uint8Array(b,o),4194304*i);ok()}));
  await Promise.all([5,6,7,0,1,2,3,4,8,9,10,11,12,13,14,15,16,17,18,19].map(made));Fb.needsUpdate=true;MD.needsUpdate=true;gdt.value=true}`)
 put('XOt=[3,1.8,2,4,2,1,1.05,1.5,','XOt=[3,1.8,2,4,2,1.8,1.8,1.8,')
 // Brick near by: the eye goes on into the wall until it meets the material, so a joint is hidden by the brick in front of it
 put('    ft = It(T.x, T.y),\n',`    brk14 = ge(ut.greaterThan(4).and(ut.lessThan(8)), B, z(0)).toVar(),
    fine14 = z(1).sub(K(0.004, 0.011, yt(px5, py5))).mul(brk14).toVar(),
    ft = globalThis.shafts14 ? It(T.x, T.y).add(deep14(MD, It(T.x, T.y), ut, fine14, It($t(v5, t5).mul(sg5), v5.y).div(yt($t(v5, N62).negate(), 0.2)), px5)).toVar() : It(T.x, T.y),\n`)
 put('function qdt() {',`// how far the look at a wall goes sideways before it meets the material 0 to 11 mm below the face of the brick
function deep14(tex, uv, layer, on, slope, px) {
  const S = ae.TSL;
  return S.Fn(() => {
    const o = S.vec2(0).toVar(), lod = S.log2(px.mul(1024 / 1.8).max(1)).toVar();
    S.If(on.greaterThan(0.01), () => {
      const N = 10, st = slope.clamp(-4, 4).mul(0.011 / N).mul(on).toVar(), last = S.float(1).toVar(), done = S.float(0).toVar();
      for (let i = 1; i <= N; i++) {
        const ray = 1 - i / N, p = o.add(st).toVar(), h = S.texture(tex, uv.add(p).div(1.8)).depth(layer).level(lod).a.toVar();
        S.If(done.lessThan(0.5), () => {
          S.If(h.greaterThanEqual(ray), () => {
            const a = h.sub(ray), b = last.sub(h).add(1 / N).sub(a).max(0.0001);
            o.assign(p.sub(st.mul(a.div(a.add(b.abs())).clamp(0, 1))));
            done.assign(1);
          }).Else(() => { o.assign(p); last.assign(h); });
        });
      }
    });
    return o;
  })();
}
// the brick above and beside a joint keeps the sun out of it
function lit14(tex, uv, layer, on, N62, t5, sg5, px) {
  const S = ae.TSL;
  return S.Fn(() => {
    const r = S.float(1).toVar();
    S.If(on.greaterThan(0.01), () => {
      const L = Z.sunDir, n = S.dot(L, N62).max(0.12), s = S.vec2(S.dot(L, t5).mul(sg5), L.y).div(n).clamp(-4, 4).mul(0.011), lod = S.log2(px.mul(1024 / 1.8).max(1)).toVar(),
        at = (p) => S.texture(tex, p.div(1.8)).depth(layer).level(lod).a, h = at(uv).toVar(), c = S.float(0).toVar();
      for (const q of [0.2, 0.45, 0.7]) c.assign(c.max(at(uv.add(s.mul(q))).sub(h).sub(q)));
      r.assign(S.float(1).sub(c.mul(5).clamp(0, 0.85).mul(on)));
    });
    return r;
  })();
}
function qdt() {`)
 // the mortar is in the material itself now
 put('Se.mul(is).mul(0.75)','Se.mul(is).mul(globalThis.shafts14 ? 0 : 0.75)')
 put('  t.receivedShadowNode = (s80) => s80.mul(f80.sun);','  const joint14 = globalThis.shafts14 ? lit14(MD, ft, ut, fine14.mul(z(1).sub(x62.x.add(x62.y).add(x62.w).min(1))), N62, t5, sg5, px5).toVar() : z(1);\n  t.receivedShadowNode = (s80) => s80.mul(f80.sun).mul(joint14);')
 // Roofs: every slate lies a little steeper than the roof and ends in an edge; pantiles are waves
 put('  const nb80 = (gi, cit, s80) =>',`  const along14 = Ie(H(N62.z.negate(), 0, N62.x).add(H(1e-4, 0, 1e-4))).mul(sg5), up14 = Ie(Ta(N62, H(N62.z, 0, N62.x.negate())).add(H(0, 1e-4, 0))),
    lip14 = z(1).sub(K(0.02, 0.075, Qst)), side14 = z(1).sub(K(0.0, 0.05, mO)).sub(K(0.95, 1, mO)),
    roof14 = along14.mul(side14.mul(0.5).mul(z(1).sub(l2)).add(l2.mul(ae.TSL.cos(mO.mul(6.2832)).mul(0.62))).add(NS.sub(0.5).mul(0.1))).add(up14.mul(lip14.mul(-0.95).add(0.07).add(Dt(NS.mul(7)).sub(0.5).mul(0.08)))).mul(IS).mul(m(2)),
    turn14 = (c) => ke(ae.TSL.mix(c.r, z(0.5).sub(c.r.sub(0.5).mul(sg5)), brk14), c.g, c.b, c.a);
  const nb80 = (gi, cit, s80) =>`)
 put('        uk(gi, cit, s80)\n','        uk(gi, turn14(cit), s80)\n          .add(roof14)\n')
 // The modelled houses, garages and the casino's front were plain paint. Their named materials get the same surfaces, tinted to the colour the model asks for
 put('function qdt() {',`const plain14 = { brick: [5, 1], slate: [11, 1], terracotta: [10, 1], cedar: [13, 0.8], stucco: [8, 0.9], plaster: [8, 0.6], stone: [17, 0.8], concrete: [18, 0.9] };
function paint14(m, path) {
  if (m.name === "glass") { const S = ae.TSL; m.emissiveNode = H(Z.horizon).mul(S.float(1).sub(S.normalView.dot(S.positionViewDirection).abs()).pow(3).mul(0.5).add(0.07)).mul(S.reflectVector.y.mul(0.5).add(0.75).clamp(0.3, 1.1)); return m; }
  const P = /assets\\/(homes|sonning|casino)\\//.test(path || "") && !m.map && plain14[m.name];
  if (!P) return m;
  const S = ae.TSL, N = S.normalWorldGeometry, flat = N.y.abs().greaterThan(0.98), t = S.select(flat, S.vec3(1, 0, 0), S.cross(S.vec3(0, 1, 0), N).add(S.vec3(1e-6, 0, 0)).normalize()), b = S.select(flat, S.vec3(0, 0, -1), S.cross(N, t)),
    p = S.positionWorld.sub(S.modelWorldMatrix.mul(S.vec4(0, 0, 0, 1)).xyz), uv = S.vec2(S.dot(p, t), S.dot(p, b)).div(XOt[P[0]]), c = S.texture(Fb, uv).depth(P[0]).rgb, mean = S.texture(Fb, S.vec2(0.5)).depth(P[0]).level(12).rgb, n = S.texture(MD, uv).depth(P[0]);
  m.colorNode = S.vec4(S.mix(S.materialColor.mul(S.mix(S.vec3(1), c.div(mean.max(0.02)), P[1])), c, P[0] === 5 ? 0.6 : 0), S.materialOpacity);
  m.normalNode = S.cameraViewMatrix.mul(S.vec4(S.normalWorld.add(t.mul(n.x.sub(0.5).mul(1.6))).add(b.mul(n.y.sub(0.5).mul(1.6))).normalize(), 0)).xyz.normalize();
  m.roughnessNode = S.materialRoughness.mul(n.b.mul(0.6).add(0.62)).clamp(0.2, 1);
  return m;
}
function qdt() {`)
 put('e.associations.set(d,{materials:t}),n.extensions&&Pb(i,d,n),d','e.associations.set(d,{materials:t}),n.extensions&&Pb(i,d,n),paint14(d,e.options.path)')
 // Glass let the wall behind it through: brown boards in the panes
 put('color:1715256,roughness:.08,metalness:.8,transparent:true,depthWrite:false,opacity:.62,side:Ot','color:1579806,roughness:.1,metalness:.2,side:Ot')
 // A buyable house stood round the map's own house on that plot, and the two came out through one another: half a window frame here, a ledge there. The map's is put away while
 // the other is drawn, with the same hide and show that falling buildings use
 put('_despawnInstance(t){let e=this.instances.get(t);',`hide14(t,n,on){const c=this.G.crumble,T=this.G.tiles;if(!c||!T?.buildingsNear)return;const L=n.put14||=[];
  for(let k=L.length-1;k>=0;k--){const q=L[k],live=q.saved&&T.tiles.get(q.tile.key)===q.tile&&q.tile.buildingGeo===q.geo;if(!live)L.splice(k,1);else if(!on){c.show(q);L.splice(k,1)}}
  if(!on||!n.shell||t.coastal)return;
  T.buildingsNear(t.x,t.z,Math.max(t.W,t.D)/2+2,(P,u,f)=>{if(f<3||L.some(q=>q.P===P&&q.s===u)||c.of(P,u))return;let x=0,z=0;for(let b=0;b<f;b++)x+=P[(u+b)*2],z+=P[(u+b)*2+1];x=x/f-t.x;z=z/f-t.z;
   if(Math.abs(x*t.ax[0]+z*t.ax[1])>t.W*.45||Math.abs(x*t.ay[0]+z*t.ay[1])>t.D*.45)return;const q=c.part(P,u);if(!q)return;q.geo=q.tile.buildingGeo;c.hide(q);L.push(q)})}
_despawnInstance(t){let e=this.instances.get(t);e&&this.hide14(UA(t),e,false);`)
 put('n<xKt?this._spawnInstance(i):','n<xKt?(this._spawnInstance(i),this.instances.has(i.id)&&this.hide14(i,this.instances.get(i.id),!this.G.interiors?.byId?.get(i.siteId)?.razed)):')
 put('raze(t,e,at58){let s=this.G,','raze(t,e,at58){const h14=this.G.homes14;if(h14)for(const[k,v]of h14.instances)if(v.put14?.some(q=>q.P===t.P&&q.s===t.s))h14.hide14(UA(k),v,false);let s=this.G,')
 put('this.homes=Vk.map(e=>({...e}))','t.homes14=this,this.homes=Vk.map(e=>({...e}))')
 put('function wKt(o14){','function wKt(o14){return paint14(wKt14(o14),"assets/homes/")}function wKt14(o14){')
 return src}
