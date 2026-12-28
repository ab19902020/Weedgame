# (dev-67) where the map says "paved" but no paving shape is drawn, the ground used to be 25 to 40 cm lower than where people and things stand
before(W,'function zr(t,e,n){let tile66=','''// w: the drawn ground (sunk under paving), r: the real height; put it back up where nothing lies over it
function settle88(g,w,r,cls){
 const N=P,cov=new Uint8Array(N*N),near=new Uint8Array(N*N),p=g.position,nn=g.normal;
 for(let i=0;i<p.length;i+=9){
  if(nn[i+1]<.3)continue;
  const ax=p[i]/kt,az=p[i+2]/kt,bx=p[i+3]/kt,bz=p[i+5]/kt,cx=p[i+6]/kt,cz=p[i+8]/kt;
  const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(N-1,Math.ceil(Math.max(ax,bx,cx))),z0=Math.max(0,Math.floor(Math.min(az,bz,cz))),z1=Math.min(N-1,Math.ceil(Math.max(az,bz,cz)));
  const d=(bx-ax)*(cz-az)-(cx-ax)*(bz-az);
  for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){const k=z*N+x;near[k]=1;if(cov[k]||Math.abs(d)<1e-7)continue;
   const u=((bx-x)*(cz-z)-(cx-x)*(bz-z))/d,v=((cx-x)*(az-z)-(ax-x)*(cz-z))/d;if(u>=-.02&&v>=-.02&&1-u-v>=-.02)cov[k]=1}
 }
 for(let k=0;k<N*N;k++){const y=r[k];if(Math.abs(y-w[k*3+1]-.25)>.02||cov[k])continue;
  const q=cls(k%N*kt,Math.floor(k/N)*kt);w[k*3+1]=near[k]?y-.03:y+(q===2||q===12?.155:q===1?.04:q===10?.055:0)}
}
''')
rep(W,'entries63(h,tt,x,l);h.ground=tt.pack(),','entries63(h,tt,x,l);h.ground=tt.pack(),settle88(h.ground,w,r,l),')
