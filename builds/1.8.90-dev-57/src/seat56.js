// (dev-57) every building stands level with the pavement at its own front door. On a hill the door goes where the street is nearest the
// height of the rest of the plot, the uphill windows that would be under the ground are plain wall, and the downhill side gets a lower ground floor.
const at57=(g,x,z)=>{const y=g(Math.max(0,Math.min(256,x)),Math.max(0,Math.min(256,z)));return Number.isFinite(y)&&y>-1e4?y:null};
function seat57(ring,W,shop,kind,seed,height,storey,g){
 const S=Nn(ring,g,256);if(!S)return null;S.sort((a,b)=>a-b)
 const work=shop||kind===6||kind===7||kind===8,d=door54(null,shop,kind,W.L,seed,height,storey),at=u=>at57(g,W.x0+(W.x1-W.x0)*u+W.nx*.75,W.z0+(W.z1-W.z0)*u+W.nz*.75)
 let u=d,y=at(d);if(y==null)return null
 const spread=S[S.length-1]-S[0],m=Math.min(.5,(work?2.3:1.15)/W.L)
 if(spread>.45&&W.L>4.6){const want=S[Math.floor((S.length-1)*(work?.5:.62))];let best=Math.abs(y-want);for(let k=0;k<=12;k++){const v=m+(1-2*m)*k/12,h=at(v);if(h==null)continue;const c=Math.abs(h-want)+.12*Math.abs(v-d);if(c<best-.05){best=c;u=v;y=h}}}
 return{u,y:y+(work?.035:.06+(seed%3)*.055),low:S[0]-.6}
}
// the stretch of a shop's wall, round its door, where the pavement is level enough for a sign and a window
function level57(g,x0,z0,ux,uz,nx,nz,len,door,base){
 const ok=t=>{const y=at57(g,x0+ux*t+nx*.6,z0+uz*t+nz*.6);return y==null||y-base<.13&&y-base>-1.15}
 let a=Math.max(0,Math.min(len,door)),b=a;while(b+.6<=len&&ok(b+.6))b+=.6;while(a-.6>=0&&ok(a-.6))a-=.6
 return[a<.6?0:a,len-b<.6?len:b]
}
