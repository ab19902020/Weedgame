// Visible track and tyre contact share the same sampled ribbon. No race required to ride it.
import * as THREE from 'three/webgpu';
import {MX_SITE as S,MX_ROWS,MX_LENGTH,mxNearest,mxJump,mxBank,mxVenue} from './mxCourse.js';
import {prepare} from './racing.js';
const OFF=[-4.7,-3.7,-2.4,-1.1,0,1.1,2.4,3.7,4.7];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function mix(a,b,t){return a+(b-a)*t;}
export class Motocross {
  constructor(G){
    this.G=G;this.venue=prepare(mxVenue());this.group=null;this.rows=null;
    G.tiles.addDecks?.((x,z,out)=>{const y=this.heightAt(x,z);if(y!=null)out.push(y);});
  }
  update(){
    const G=this.G, p=G.brothers?.me;if(!p)return;const d=Math.hypot(p.x-S.x,p.z-S.z);
    if(d<550&&!this.group){if(!MX_ROWS.every(q=>G.tiles.tileAt(q.x,q.z)?.lod===0))return;this.build();}
    else if(d>800&&this.group&&!G.racing?.race?.V?.mx){this.dispose();}
  }
  build(){
    const G=this.G,rows=[],verts=[],colors=[],uvs=[],indices=[];
    const n=MX_ROWS.length,w=OFF.length;
    for(let i=0;i<=n;i++){
      const q=MX_ROWS[i%n],nx=-Math.sin(q.heading),nz=Math.cos(q.heading),row=[];
      const jump=mxJump(q.s),bank=mxBank(q.s);
      for(let k=0;k<w;k++){
        const o=OFF[k],x=q.x+nx*o,z=q.z+nz*o,base=G.tiles.terrain(x,z)??47.4;
        const taper=clamp((S.edge-Math.abs(o))/(S.edge-S.half),0,1);
        const outer=Math.max(0,-Math.sign(bank)*o)/S.half;
        const berm=Math.abs(bank)*outer*outer*taper;
        const rut=(Math.cos(o*5.5)*.018+Math.sin(q.s*2.2+o*2)*.009)*taper;
        const y=base+.025+taper*(jump+.035)+berm+rut;row.push(y);
        verts.push(x-S.x,y,z-S.z);uvs.push(o*.22,i*MX_LENGTH/n*.25);
        const shade=.89+.07*Math.sin(q.s*1.91+o*4.1)-.06*(Math.abs(o)>.8&&Math.abs(o)<1.5?1:0);
        colors.push(.40*shade,.235*shade,.105*shade);
      }
      if(i<n)rows.push(row);
    }
    for(let i=0;i<n;i++)for(let k=0;k<w-1;k++){const a=i*w+k,b=a+w;indices.push(a,a+1,b,a+1,b+1,b);}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeVertexNormals();
    const group=new THREE.Group();group.name=S.name;group.position.set(S.x,0,S.z);
    const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.97,side:THREE.DoubleSide});
    const dirt=new THREE.Mesh(geo,mat);dirt.receiveShadow=true;group.add(dirt);this.rows=rows;
    // Shared instanced track-edge stakes: orange caps visible in the woods, never on the racing line.
    const g=new THREE.CylinderGeometry(.055,.075,.68,7),m=new THREE.MeshStandardMaterial({color:0xe9a329,roughness:.75});
    const count=Math.ceil(n/13)*2,posts=new THREE.InstancedMesh(g,m,count);posts.userData.attrInstancing=true;
    const matrix=new THREE.Matrix4();let j=0;
    for(let i=0;i<n;i+=13){const p=MX_ROWS[i];for(const s of [-1,1]){
      const o=s*4.35,x=p.x-Math.sin(p.heading)*o,z=p.z+Math.cos(p.heading)*o,y=this.heightAt(x,z)??G.tiles.terrain(x,z)??47.4;
      matrix.makeTranslation(x-S.x,y+.34,z-S.z);posts.setMatrixAt(j++,matrix);
    }}
    posts.count=j;posts.instanceMatrix.needsUpdate=true;posts.computeBoundingSphere();group.add(posts);
    this.group=group;G.scene.add(group);
    // Keep the same venue object (phone/map and racing hold references to it).
    const V=prepare(mxVenue((x,z)=>this.heightAt(x,z)));Object.assign(this.venue,V);this.venue._gy=null;
  }
  dispose(){if(!this.group)return;this.G.scene.remove(this.group);this.group.traverse(n=>{n.geometry?.dispose();n.material?.dispose();});this.group=null;this.rows=null;}
  heightAt(x,z){
    if(!this.rows)return null;const p=mxNearest(x,z);if(!p||p.d>S.edge||Math.abs(p.off)>S.edge)return null;
    let k=0;while(k<OFF.length-2&&p.off>OFF[k+1])k++;
    const t=clamp((p.off-OFF[k])/(OFF[k+1]-OFF[k]),0,1),a=this.rows[p.i],b=this.rows[(p.i+1)%this.rows.length];
    return mix(mix(a[k],a[k+1],t),mix(b[k],b[k+1],t),p.t);
  }
  surface(v,ph){
    if(!this.rows)return false;const q=mxNearest(v.x,v.z);if(!q||q.d>S.edge)return false;
    const wet=this.G.world?.s?.wet||0,snow=this.G.world?.s?.snowCover||0;
    ph.surf=(v.model==='dirtbike'?.84:.59)*(1-.32*wet)*(1-.36*snow);ph.crr=v.model==='dirtbike'?.035:.065;ph.soft=true;ph.water=0;return true;
  }
}
