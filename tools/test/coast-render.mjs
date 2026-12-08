// Compile and draw the game's actual terrain and ocean shaders in headless Chromium.
import fs from 'node:fs';
import {build} from 'esbuild';
import {chromium} from 'playwright';

const entry = `
import * as THREE from 'three/webgpu';
import {IslandModel,IslandOcean,COASTAL_BEACHES} from './src/island.js';
import {terrainMaterial} from './src/materials.js';
import {atlasData,atlasTex,ATLAS_N,U} from './src/env.js';
window.drawCoast = async (manifest,edges) => {
 const renderer=new THREE.WebGPURenderer({forceWebGL:true});
 renderer.setSize(480,270); document.body.appendChild(renderer.domElement);
 await renderer.init();
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,480/270,.3,40000);
 scene.background=new THREE.Color(0xaacbe0);
 scene.add(new THREE.HemisphereLight(0xffffff,0xa3a6a0,2));
 const island=new IslandModel(manifest,edges),tiles={tiles:new Map(),loaded:0};
 const ocean=new IslandOcean({scene,tiles,island});
 const material=terrainMaterial();
 for(const beach of [COASTAL_BEACHES[0],COASTAL_BEACHES.at(-1)]){
  const b=island.sampleBoundary(beach.x,beach.z),q=island.sampleCoast(beach.x,beach.z);
  const x=beach.x+b.nx*(q.shoreDist-10),z=beach.z+b.nz*(q.shoreDist-10);
  const ix=Math.floor(x/256),iz=Math.floor(z/256),d=island.buildTileData(ix,iz,0);
  tiles.tiles.set(d.key,{data:d});tiles.loaded++;
  for(let k=0;k<d.lc.length;k++)atlasData[(k>>7)*ATLAS_N+(k%128)]=d.shoreCover?.[k]||d.lc[k];
  atlasTex.needsUpdate=true;
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(d.terrain.position,3));
  geo.setAttribute('normal',new THREE.BufferAttribute(d.terrain.normal,3));
  geo.setAttribute('aslot',new THREE.BufferAttribute(new Float32Array(d.terrain.position.length/3*2),2));
  geo.setIndex(new THREE.BufferAttribute(d.terrain.index,1));
  const mesh=new THREE.Mesh(geo,material);mesh.position.set(d.ox,0,d.oz);scene.add(mesh);
  camera.position.set(x-b.nx*28,island.seaY+10,z-b.nz*28);
  camera.lookAt(x+b.nx*28,island.seaY,z+b.nz*28);
  for(let j=0;j<12;j++)ocean.update(camera.position);
  await renderer.compileAsync(scene,camera);
  for(let j=0;j<2;j++){U.t.value=j+1;renderer.render(scene,camera);}
  const gl=renderer.backend.gl;gl.finish();
  if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL error at '+beach.name);
  scene.remove(mesh);geo.dispose();
 }
 renderer.dispose();
};
`;
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,write:false,format:'iife',logLevel:'silent'});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.addScriptTag({content:outputFiles[0].text});
 const read=p=>JSON.parse(fs.readFileSync('www/world/'+p,'utf8'));
 await page.evaluate(([m,e])=>window.drawCoast(m,e),[read('manifest.json'),read('coast_edges.json')]);
 if(errors.length)throw Error(errors.join('\n'));
 console.log('Rendered sandy and shingle shoreline with terrain, shallows and moving swell.');
}finally{await browser.close();}
