# No tree stands in the road on a bridge's approach, or pokes up through a low deck, on the islands and along the county's shore.
A='app.js'
rep(A,'''if(t.trees&&t.lc)for(let k=0;k<t.trees.length;k+=4){
 let x=t.trees[k],z=t.trees[k+2]''','''if(t.trees&&t.trees.length&&this.net&&(t.coastal||t.oz<(this.island?.zTop??-1e9)))t.trees=clearTrees58(t,this.net);
if(t.trees&&t.lc)for(let k=0;k<t.trees.length;k+=4){
 let x=t.trees[k],z=t.trees[k+2]''')
before(A,'function PD(','''function clearTrees58(t,net){const T=t.trees,o=[],d=[];next:for(let k=0;k<T.length;k+=4){const x=T[k]+t.ox,z=T[k+2]+t.oz,y=PD(t.terrain,T[k],T[k+2])??T[k+1];
 for(const[a,b]of[[0,0],[3.2,0],[-3.2,0],[0,3.2],[0,-3.2]]){net.decks(x+a,z+b,d);for(const h of d)if(h>y-2&&h<y+8.5)continue next}o.push(T[k],T[k+1],T[k+2],T[k+3])}
 return o.length===T.length?T:new Float32Array(o)}
''')
