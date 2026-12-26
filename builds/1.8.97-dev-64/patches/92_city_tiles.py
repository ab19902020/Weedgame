# city tiles in the worker: tracks without a fitted profile follow the ground, or the bridge they're on
W='worker.js'
rep(W,'paths66=rails66[tile66],add66','paths66=rails66[tile66]||{},add66')
rep(W,'if(R===2){O=paths66[z];E=O.length}','if(R===2){O=paths66[z]||O;E=O.length}')
rep(W,'let line=paths66[~E],bridge','let line=paths66[~E]||R.map(([a,b],I)=>[a,e.railY?e.railY[E-D+I]:x(a,b)+.32,b]),bridge')
# no telegraph poles and wires over a city's centre
rep(W,'if(/^(residential|unclassified|living_street)$/.test(I)&&W%5<3){let N=W&1','if(/^(residential|unclassified|living_street)$/.test(I)&&W%5<3&&!(isle57(t.ix,t.iz)&&(t.core||E.length<6))){let N=W&1')

# Liverpool's wheelie bins are purple
rep('worker.js','d(ne.body,a===17?17:10)','d(ne.body,a===17||a===23?a:10)')
rep('worker.js','Ct?[11,12][_%2]:_%4?10:17','isle57(oe[0]>>8,oe[1]>>8)==="liverpool"?Ct?11:23:Ct?[11,12][_%2]:_%4?10:17')

# tram rails set flush in the street, and level crossings
before(W,'function track66(',"function tram56(dt,p,ground){for(let i=0;i+1<p.length;i++){const[a,ya,b]=p[i],[c,yc,d]=p[i+1],l=Math.hypot(c-a,d-b);if(l<.05)continue;const ux=(c-a)/l,uz=(d-b)/l,lv=(y,g)=>(g>y&&g-y<.2?g:y)+.062,A=lv(ya,ground(a,b)),B=lv(yc,ground(c,d));for(const h of[-.7175,.7175])for(const[o,w,s,e]of[[h,.05,6,0],[h+(h>0?-.085:.085),.035,10,0]]){const q=(x,y,z,v)=>[x-uz*(o+v),y,z+ux*(o+v)];It(dt,q(a,A+e,b,w),q(c,B+e,d,w),q(c,B+e,d,-w),q(a,A+e,b,-w),[0,1,0],null,[s])}}}\n")
rep(W,'}else track66(dt,tt,line,x)\n}}','}else track66(dt,tt,line,x)\n}if(e.tramN){const Q=e.tramC;let M=0;for(const D of e.tramN){const R=[];for(let I=0;I<D;I++)R.push([Q[(M+I)*2]/10,e.tramY[M+I],Q[(M+I)*2+1]/10]);M+=D;tram56(dt,R,x)}}}')
