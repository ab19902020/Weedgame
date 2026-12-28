# Bounds from the neighbouring terrain, sampled with game/tools/world-audit.cjs.
before('worker.js','function lift58(',src('edges67.js')+'\n')
before('worker.js','let J0=Hn({cls:Rt,','''if(qt?.length&&!(ft[14]>.5)){
 const edge67=limits67[t.ix+"_"+t.iz]
 if(edge67&&Math.round(qt[0][0]*10)===edge67[0]&&Math.round(qt[0][1]*10)===edge67[1]&&Rt===edge67[4]){
  gt=Math.min(gt,edge67[2]/10-.6)
  if(ho<=edge67[3]/10+.2){
   ho=edge67[3]/10+2.5
   Mt=ft[2]=ho-tt
  }
 }
}
''')
# A sloping pavement can leave the outer ends of the stairs in mid-air.
rep('worker.js','A=mid-w,C=mid+w,foot=lo-gap-.25','''A=mid-w,C=mid+w
        let foot=lo-gap-.25
        for(const u of [A,C])for(const d of [d0,d1]){
         const p=point(u,0,d),ground=emit.ground(p[0],p[2])
         if(Number.isFinite(ground))foot=Math.min(foot,ground-base-.18)
        }''')
# Handles follow the actual door frame on a stepped street.
rep('worker.js','mid+s*.105+.016,.78,1.42,24,depth+.075','mid+s*.105+.016,B+.78,Math.min(T-.05,B+1.42),24,depth+.075')
# County stadium plinth, trim and canopy lighting.
before('app.js','segment(brick,pos,2,-.4,W,4,.8);','''segment(0x655f59,pos,-.84,-.4,W,1.8,.94)
 segment(navy,pos,4.12,-.3,W,.24,1.38)
 segment(white,pos,16.88,-.24,W,.19,1.36)
 ''')
before('app.js','b(navy,3.3,4.38,z,7,.57,14.6);','''for(let j=-3;j<=3;j++){
 const bay=z+j*1.76
 b(silver,3.38,4.71,bay,6.88,.15,.14)
 b(0xfff3cb,5.4,4.06,bay,1.14,.09,.26)
 }
 ''')
