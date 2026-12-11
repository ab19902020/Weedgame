import * as THREE from 'three/webgpu';

// Reuse the loaded tree positions. Only refresh emitters as the neighbourhood streams in.
const palettes={
  spring:[0xffd4da,0xfff3e3,0xf6aabd], summer:[0x9ba543,0xabb75d,0xc1ad57],
  autumn:[0xcc6130,0xe5a631,0xa74020], winter:[0x92623c,0x795331,0xab7947]
};
export class SeasonalDrift {
  constructor(G){
    this.G=G;this.time=0;this.search=0;this.sources=[];this.particles=[];
    this.tmp=new THREE.Object3D();this.tint=new THREE.Color();
    const shape=new THREE.BufferGeometry();
    shape.setAttribute('position',new THREE.Float32BufferAttribute([
      -.07,0,0,0,.018,-.036,.08,0,0, -.07,0,0,.08,0,0,0,.014,.036
    ],3));
    shape.computeVertexNormals();
    const mat=new THREE.MeshStandardNodeMaterial({side:THREE.DoubleSide,roughness:.84});
    this.mesh=new THREE.InstancedMesh(shape,mat,48);
    this.mesh.userData.attrInstancing=true;
    this.mesh.count=0;this.mesh.frustumCulled=false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    G.scene.add(this.mesh);
  }
  scan(cam){
    this.sources.length=0;
    this.season=this.G.world.seasonName();
    for(const t of this.G.tiles.tiles.values()){
      if(!t.trees?.length||Math.abs(t.data.ox+128-cam.x)>166||Math.abs(t.data.oz+128-cam.z)>166)continue;
      for(const tree of t.trees){
        if(!tree)continue;
        const [x,z,h]=tree;
        if(h<2||!Number.isFinite(h)||(x-cam.x)**2+(z-cam.z)**2>35**2)continue;
        const y=this.G.tiles.terrain(x,z);
        if(Number.isFinite(y))this.sources.push({x,y,z,h});
        if(this.sources.length>=52)return;
      }
    }
  }
  update(dt){
    const G=this.G,cam=G.camera.position,M=this.mesh;
    M.visible=!G.brothers.me.inside && !G.flight.active && !G._needGround && G.world.s.snowCover<.2;
    if(!M.visible)return;
    if((this.search-=dt)<=0){this.scan(cam);this.search=1.25;}
    const season=this.season,wind=G.world.wind,items=this.particles;
    const limit=season==='autumn'?48:season==='spring'?30:season==='winter'?6:14;
    this.time+=dt;
    this.credit=Math.min(2,(this.credit||0)+dt*limit/5);
    while(this.credit>=1&&this.sources.length&&items.length<limit){
      const a=this.sources[Math.floor(Math.random()*this.sources.length)];
      const phase=Math.random()*6.28;
      items.push({x:a.x+Math.sin(phase)*1.65,z:a.z+Math.cos(phase)*1.65,
        y:a.y+Math.min(9,a.h*.72),floor:a.y,phase,age:0,
        col:palettes[season][Math.floor(Math.random()*3)]});
      this.credit--;
    }
    let count=0;
    for(let i=items.length-1;i>=0;i--){
      const a=items[i],t=(a.age+=dt),angle=t*3+a.phase;
      a.x+=dt*(wind[0]*.22+.62*Math.cos(angle));
      a.z+=dt*(wind[1]*.22+.45*Math.sin(angle));
      a.y-=dt*(1.08+.38*Math.sin(angle*1.3));
      if(t>10 || a.y<=a.floor || (a.x-cam.x)**2+(a.z-cam.z)**2>42**2){items.splice(i,1);continue;}
      const o=this.tmp;
      o.position.set(a.x,a.y,a.z);o.rotation.set(angle,angle*.53,Math.cos(angle)*.87);
      o.scale.setScalar(Math.min(1,t*3,(a.y-a.floor)*2)*(season==='spring'?.58:1));
      o.updateMatrix();M.setMatrixAt(count,o.matrix);M.setColorAt(count++,this.tint.setHex(a.col));
    }
    M.count=count; M.visible=count>0;
    if(count){M.instanceMatrix.needsUpdate=true;M.instanceColor.needsUpdate=true;}
  }
}
