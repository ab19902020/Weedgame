// dents for the detailed cars (BMW, Lamborghini, Bentley ...): the panels fold, scrape and go dull where the car was hit
const dents61=(r,s)=>{const c=Te("iDmg","vec4"),hd=Te("iState","vec4").w,p=Qs,F=(s?.L||4.4)/2,N=(s?.W||1.85)/2,H9=s?.H||1.45,f=K(F-1.15,F-.02,p.x),b=K(-F+1.15,-F+.02,p.x),l=K(-N+.45,-N+.04,p.z),q=K(N-.45,N-.04,p.z),low=K(H9*.98,H9*.62,p.y),
 w1=kt(p.y.mul(9).add(p.z.mul(5.3))).mul(kt(p.z.mul(7.1).add(p.x.mul(4)).add(1.7))),w2=kt(p.x.mul(17).add(p.y.mul(21))).mul(kt(p.z.mul(19).sub(p.y.mul(8)))),n=w1.mul(.42).add(w2.mul(.16)).add(1),
 co=c.w.sub(c.z).mul(p.z.div(N)).clamp(-1,1).mul(.45).add(1),A=c.x.mul(f),B=c.y.mul(b),
 x=B.mul(b).mul(.38).sub(A.mul(f).mul(.44)).mul(n).mul(co),side=c.z.mul(l).mul(l).sub(c.w.mul(q).mul(q)).mul(low).mul(.17).mul(n),
 // the bonnet and boot lid ride up as the end is pushed in
 y=A.mul(z(1).sub(f)).mul(4).mul(.1).add(B.mul(z(1).sub(b)).mul(4).mul(.07)).mul(K(H9*.35,H9*.55,p.y)).add(w2.mul(A.add(B)).mul(.05)),C=Je(hd),S=kt(hd);
 r.positionNode=ws.add(H(x.mul(C).sub(side.mul(S)),y,x.mul(S).add(side.mul(C))));
 const k=A.add(B).add(c.z.mul(l).add(c.w.mul(q)).mul(low)).clamp(0,1);
 r.normalNode=Q(r.normalNode||Tw,alt,k.mul(1.15).clamp(0,.85));
 const g=kt(p.y.mul(31).add(p.x.mul(5))).mul(kt(p.z.mul(23).add(p.x.mul(27)).add(2))),sc=k.mul(K(.05,.5,k)),worn=K(.15,.6,g);
 r.colorNode=Q(Q(r.colorNode,H(.07,.068,.066),sc.mul(worn).mul(.6)),H(.3,.3,.3),sc.mul(K(.55,.8,kt(p.y.mul(64).add(p.x.mul(2.1))).mul(g))).mul(.4));
 r.roughnessNode=Q(r.roughnessNode,z(.62),k.mul(.7));r.clearcoatNode=r.clearcoatNode.mul(z(1).sub(k.mul(.75)));return r};
