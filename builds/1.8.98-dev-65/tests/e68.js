const A=AR,m=GC.brothers.me,X=m.x,Z=m.z,y=m.y,L=[['one two',-5.8],['three four',-2.9],['five six',0],['seven eight',2.9],['nine ten',5.8]];
for(const[n,d]of L)await A.pic(n,[X+4.6,y+1.6,Z+d-1.2],[X+8,y+.98,Z+d],50);return A.err.slice(0,3).join('|')
