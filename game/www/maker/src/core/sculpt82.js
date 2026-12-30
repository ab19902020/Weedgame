// Metres relative to the neutral template eyes. Using the template keeps weights
// stable as the player changes faces, expressions or other sliders.
export const details82 = {
  templeWidth:'Temples',malar:'Cheek projection',hollow:'Cheek hollow',
  jawAngle:'Jaw corners',chinCleft:'Chin cleft',chinRound:'Chin roundness',
  noseRoot:'Bridge width',ala:'Nostril flare',noseShift:'Nose asymmetry',
  philtrum:'Philtrum',lipBow:'Cupid’s bow',mouthCorners:'Mouth corners',
  smileBias:'Uneven smile',browTail:'Outer brow',earLobe:'Earlobes'
};
export function sculpt82(H){
 const s=H.sliders.face;
 if(!Object.keys(details82).some(k=>s[k]))return;
 const P=H.rest,B=H.template,eyes=H.meta.eyes;
 const ex=(eyes[0][0]+eyes[1][0])/2,ey=(eyes[0][1]+eyes[1][1])/2,ez=(eyes[0][2]+eyes[1][2])/2;
 const bell=(x,y)=>{const t=1-x*x-y*y;return t>0?t*t:0};
 for(let i=0;i<H.nHead*3;i+=3){
  const x=(B[i]-ex)*1000,y=(B[i+1]-ey)*1000,z=(B[i+2]-ez)*1000,u=Math.abs(x),sign=Math.sign(x);
  if(z< -128||y>78||y< -145)continue;
  const weight=(a,b,w,h)=>bell((u-a)/w,(y-b)/h);
  const front=Math.min(1,Math.max(0,(z+45)/33));
  const skin=Math.min(1,Math.max(0,(z+9)/14));
  const side=sign*Math.min(1,u/12);
  P[i]+=.001*(side*(s.templeWidth*4*weight(67,16,27,41)+s.jawAngle*5*weight(55,-70,33,38)+
   s.chinRound*3*weight(19,-101,23,21))*front+
   skin*(side*(s.noseRoot*2.1*weight(8,-13,10,23)+s.ala*2.6*weight(15,-37,11,10))+s.noseShift*2.7*weight(0,-30,24,26)));
  P[i+1]+=.001*(front*(s.browTail*3.2*weight(46,19,18,12)+
   (s.mouthCorners*2.8+side*s.smileBias*2)*weight(25,-63,16,14)+
   s.lipBow*1.6*weight(6,-56,6,8)-s.philtrum*2.1*weight(0,-54,28,17))-
   s.earLobe*4*weight(79,-42,14,17)*Math.min(1,Math.max(0,(-z-32)/20)));
  P[i+2]+=.001*(front*(s.malar*4.2*weight(43,-25,24,19)-s.hollow*4*weight(49,-51,23,23)-
    s.chinCleft*2.5*weight(0,-91,7,11)+s.chinRound*2*weight(0,-100,22,16))-
    skin*s.philtrum*1.2*weight(0,-47,5,9));
 }
}
