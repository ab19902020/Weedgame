# 1.8.95: the same picture for less work on the graphics chip (gpu62.js)
def fnspan(t,n):
    i=t.index('function '+n+'(');k=t.index('{',t.index(')',i));d=0
    while True:
        c=t[k]
        if c in '"\'`':
            q=c;k+=1
            while t[k]!=q:k+=2 if t[k]=='\\' else 1
        elif t.startswith('//',k):k=t.index('\n',k)
        elif c=='{':d+=1
        elif c=='}':
            d-=1
            if d==0:return i,k+1
        k+=1
g62=src('gpu62.js');a62=g62.index('function qdt()');b62=g62.index('function Vdt()');c62=g62.index('function Odt()')
for n62,t62 in(('qdt',g62[a62:b62]),('Vdt',g62[b62:c62]),('Odt',g62[c62:])):
    i,j=fnspan(F[A],n62);F[A]=F[A][:i]+t62.strip()+F[A][j:]
before(A,'function qdt()',g62[:a62])
# near before far, the sky last and only where nothing stands before it
rep(A,'await T.init(),Ght(T)','await T.init(),T.setOpaqueSort(order62),Ght(T)')
rep(A,'x.depthTest=false,x.depthWrite=false,x.allowOverride=false,x.fog=false,x.lights=false','x.depthTest=true,x.depthWrite=false,x.allowOverride=false,x.fog=false,x.lights=false')
rep(A,'e.unshift(h,h.geometry,h.material,0,0,null,null)','e.push(h,h.geometry,h.material,0,0,null,null)')
# the shadow pass only needs to know where a leaf has holes; it used to work out the paint of every wall and coat as well
rep(A,'let i=t.map&&t.map.isTexture,n=t.colorNode&&t.colorNode.isNode,a=t.castShadowNode','let o62=t.alphaTest>0||t.transparent===true||t.alphaHash===true,i=o62&&t.map&&t.map.isTexture,n=o62&&t.colorNode&&t.colorNode.isNode,a=t.castShadowNode')
rep(A,'n&&(u=u.mul(t.colorNode.a))','n&&(u=u.mul(t.alpha62||t.colorNode.a))')
# leaves: the holes are cut before anything else is worked out, and the light on them is simpler
rep(A,'t.colorNode=ke(m.mul(Sa(e)),f);t.maskNode=i$(u).greaterThan(.5),','t.colorNode=ke(m.mul(Sa(e)),f);leaf62(t,f),t.maskNode=i$(u).greaterThan(.5).and(f.greaterThan(.35)),')
rep(A,'t.colorNode=ke(v.mul(Sa(r)),E);let T=Ie(r.sub(qe))','t.colorNode=ke(v.mul(Sa(r)),E);leaf62(t,E),t.maskNode=E.greaterThan(.35),t.maskShadowNode=ae.TSL.bool(true);let T=Ie(r.sub(qe))')
