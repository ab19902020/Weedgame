// CPU counterpart of dev-87 near crowd skinning. Only the local QuickJS module
// receives access to these rows. Do not treat arbitrary vec4 data as XYZ.
function crowd87(obj,submit){
 const g=obj.geometry,{position:p,bone:b,wt:w,iH,iRow}=g.attributes
 const D=obj.poseTable87,faces=!!iH,I=iH||iRow
 if(!D||!I||!b||!p||p.itemSize!==4||(!faces&&!w)||!g.index)return false
 if(!Number.isInteger(g.instanceCount)||g.instanceCount<0||g.instanceCount>I.count)throw Error('invalid crowd count')
 const v=new Float32Array(3*p.count),colors=new Uint32Array(p.count)
 const srgb=x=>Math.round(255*Math.sqrt(Math.max(0,Math.min(1,x))))
 for(let h=0;h<g.instanceCount;h++){
  const row=I.getX(h)
  if(!Number.isInteger(row)||row<0||row>=256||D.length!==256*72*4)throw Error('invalid crowd row')
  const base=row*72*4,o=base+42*4,s=o+4
  const c=Math.cos(D[o+3])*D[s],sn=Math.sin(D[o+3])*D[s]
  for(let i=0;i<p.count;i++){
   const f=32767/16000*(faces ? .965 : 1)
   let x=p.getX(i)*f,y=p.getY(i)*f,z=p.getZ(i)*f
   const reg=faces?4:Math.round(p.getW(i)*32767/4000)
   if(faces){x+=iH.getY(h);y+=1.662;z+=iH.getZ(h)}
   else{
    if(y<1.5){x*=D[s+2];z*=D[s+2]}
    if(D[base+39]>.25&&D[base+39]<.75&&(reg===4||Math.round(b.getX(i)*255)===4)){
     x=D[base+232];y=1.53;z=-.012
    }
   }
   let X=0,Y=0,Z=0
   function apply(bone,weight){
    if(weight<=0)return
    if(bone<0||bone>=21)throw Error('crowd joint out of range')
    const j=base+8*bone,a=D[j],r=D[j+1],u=D[j+2],k=D[j+3]
    const tx=2*(r*z-u*y),ty=2*(u*x-a*z),tz=2*(a*y-r*x)
    const active=faces||D[j+7]<.75?1:0
    X+=weight*(D[j+4]+active*(x+k*tx+r*tz-u*ty))
    Y+=weight*(D[j+5]+active*(y+k*ty+u*tx-a*tz))
    Z+=weight*(D[j+6]+active*(z+k*tz+a*ty-r*tx))
   }
   if(faces){
    apply(4,b.getX(i));apply(3,b.getY(i));apply(2,Math.max(0,1-b.getX(i)-b.getY(i)))
   }else{
    apply(Math.round(b.getX(i)*255),w.getX(i))
    apply(Math.round(b.getY(i)*255),w.getY(i))
    apply(Math.round(b.getZ(i)*255),w.getZ(i))
   }
   v[3*i]=D[o]+c*X+sn*Z;v[3*i+1]=D[o+1]+D[s]*Y;v[3*i+2]=D[o+2]+c*Z-sn*X
   const tint=base+4*(51+reg)
   colors[i]=srgb(D[tint])*65536+srgb(D[tint+1])*256+srgb(D[tint+2])
  }
  submit(v,colors)
 }
 return true
}
