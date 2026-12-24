window.STF=null;const g=GC;if(window.ST){ST.dispose();window.ST=null}
window.ST=new Stage58(g.renderer,'high');await ST.loading;if(window.ZZ)ZZ.dispose();window.ZZ=new Zed58(ST.scene,ST.zedEnv());await ZZ.loading;
g.fight28={frame(dt){if(window.STF)STF(dt)},leave(){g.fight28=null}};
window.STV=(x,y,z,yaw,pitch,fov=74)=>{ST.camera.position.set(x,y,z);ST.camera.rotation.set(pitch,yaw,0);ST.camera.fov=fov;ST.camera.updateProjectionMatrix();ST.camera.updateMatrixWorld(true);ST.scale=1;for(let i=0;i<12;i++)ST.tune(.2);ZZ.step(.016,ST.camera);ST.fx.update(.016);ST.draw()};
return [ST.ready,Object.keys(ZZ.K.kinds)]
