// Exercise the normal game-world entrance against the exported frontage before packaging.
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {writeFileSync,rmSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir='www/__kiln-entrance';
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  await build({stdin:{resolveDir:process.cwd(),contents:`
    import * as T from 'three/webgpu';import {Casino,CASINO} from './src/casino.js';
    const renderer=new T.WebGPURenderer({forceWebGL:true,antialias:true});await renderer.init();
    renderer.setSize(innerWidth,innerHeight);document.body.style.margin=0;document.body.append(renderer.domElement);
    const p={x:CASINO.x,z:CASINO.z};const G={brothers:{me:p},renderer,input:{pressed:new Set(),consume(){}}};
    const casino=new Casino(G),group=casino.frontage({base:0}),scene=new T.Scene();scene.add(group);
    scene.background=new T.Color(0x677487);scene.add(new T.HemisphereLight(0xffecd8,0x957c71,2.2));
    const sun=new T.DirectionalLight(0xffe2bc,2.4);sun.position.set(15,30,12);scene.add(sun);
    const plane=new T.Mesh(new T.PlaneGeometry(300,300),new T.MeshStandardMaterial({color:0x474349}));plane.rotation.x=-Math.PI/2;plane.position.set(group.position.x,-.06,group.position.z);scene.add(plane);
    const cam=new T.PerspectiveCamera(48,innerWidth/innerHeight,.1,200);
    cam.position.copy(group.localToWorld(new T.Vector3(23,6.5,65)));
    cam.lookAt(group.localToWorld(new T.Vector3(0,3.6,14)));casino.approach();
    renderer.setAnimationLoop(()=>{renderer.render(scene,cam);if(group.children[0]?.isGroup)document.body.dataset.ready='yes';});
  `},bundle:true,format:'esm',outfile:dir+'.js',logLevel:'warning'});
  writeFileSync(dir+'.html','<meta name="viewport" content="width=device-width"><body><script type="module" src="__kiln-entrance.js"></script></body>');
  const page=await browser.newPage({viewport:{width:960,height:540}});
  await page.goto('http://localhost:8080/__kiln-entrance.html');
  await page.waitForSelector('body[data-ready="yes"]',{timeout:90000});
  await page.screenshot({path:'/tmp/kiln-frontage.png'});
  await page.getByRole('button',{name:'Enter Kiln & Crown'}).click();
  const hall=page.frameLocator('iframe');
  await hall.locator('#loading[hidden]').waitFor({state:'attached',timeout:90000});
  await hall.getByRole('button',{name:'Leave casino'}).click();
  await page.locator('iframe').waitFor({state:'detached'});
  assert.equal(await page.locator('iframe').count(),0);
}finally{await browser.close();rmSync(dir+'.html',{force:true});rmSync(dir+'.js',{force:true});}
