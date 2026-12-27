// how the windows of a burning building look at four moments (the state is set by hand)
TR.F=[];const g=GC,Z=g.buildingDamage;g.renderer.setAnimationLoop(null);await TR.go(-4700,-10050,7000);let q=0,w=0;while(q<4&&w++<40){for(let k=0;k<6;k++)MY(1/20,false);await PF.wait(120);q=g.tiles.pending.size?0:q+1}
Z.blast(-4699.6-.6*NX,36.7,-10039.4-.6*NZ,1.2);for(let i=0;i<60;i++)MY(1/30,false);const f=Z.fires[0];if(!f)return'no fire';TR.cam=()=>({e:VW9[0],a:VW9[1],fov:VW9[2]});
for(const c of CH){f.char=c;f.put=false;for(const s of f.spots)if(s.heat>.05)s.heat=1;for(let i=0;i<9;i++)MY(1/30,false);f.char=c;MY(1/60,false);await TR.pic('charred '+c,2)}AR.F=TR.F;return f.spots.length
