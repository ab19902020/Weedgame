const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const smoothCoast=(a,b,x)=>{const t=clamp((x-a)/Math.max(.00001,b-a),0,1);return t*t*(3-2*t);};
export function coastSection({sea,shore,width,base,inland,rocky,fine=.5,crag=.5,cove=0}){
  const blend=smoothCoast(.35,.88,rocky)*(1-.95*cove);
  const bandS=Math.min(width*.90,base*.88+45),bandR=Math.min(width*.68,Math.max(34,Math.min(112,Math.max(0,inland-sea)*.9+24)));
  const band=bandS*(1-blend)+bandR*blend;
  if(shore<=0){const off=-shore,depth=off<12?off*.075:.9+(off-12)*(.034+.045*blend)+smoothCoast(65,420,off)*18;return {y:sea-Math.min(65,Math.max(0,depth)),band,bandS,bandR};}
  const tS=clamp(shore/bandS,0,1),tR=clamp(shore/bandR,0,1);
  // Low berm above the swash zone, tapering into dry upper beach and dune.
  const berm=smoothCoast(8,30,shore)*(1-smoothCoast(31,68,shore))*(.26+.24*fine);
  const beachY=sea+.025+Math.min(shore*.035,2.7)+berm;
  // (in a named rocky cove the shingle floor runs further back, low, before the crags rise behind it)
  const sandY=beachY+(Math.max(inland,beachY)-beachY)*smoothCoast(.37+.33*cove,1,tS);
  const toe=sea+.025+Math.min(shore*.10,1.8);
  const strata=(Math.sin(shore*.17+fine*3.5)*.66+(crag-.5)*2.6)*smoothCoast(3,15,shore)*(1-smoothCoast(.78,1,tR));
  // A wave-cut bench at the base gives the cliff a shelf before the face rises.
  const bench=(.3+.42*crag)*smoothCoast(.04,.10,tR)*(1-smoothCoast(.18,.29,tR));
  const rockY=toe+bench+(Math.max(toe,inland)-toe)*smoothCoast(.13,.82,tR)+strata;
  const dune=(fine-.5)*1.15*smoothCoast(.33,.55,tS)*(1-smoothCoast(.75,1,tS));
  // (v1.3.9) in a named cove the crags lend the shingle their texture (bench and strata) but not their height: a
  // sixth of a 60 m clifftop had lifted Caversham Shingle Cove into a terrace 11 m above the sea, a step down to it
  const rockC=cove>0?rockY+(Math.min(rockY,sandY+1.5)-rockY)*Math.min(1,cove):rockY;
  return {y:Math.max(sea+.025+Math.min(shore*.018,.24),sandY*(1-blend)+rockC*blend+dune*(1-blend)),band,bandS,bandR};
}
