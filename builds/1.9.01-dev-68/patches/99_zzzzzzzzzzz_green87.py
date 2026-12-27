# (dev-67) real plants in troughs and beds, round leafy shrubs
import re
w=F[W]
for name in('To','hs'):
    m=re.search(r'function %s\(t,e,n,o,s,a,r\)\{'%name,w);assert m,name
    i=m.end();d=1
    while d:
        d+={'{':1,'}':-1}.get(w[i],0);i+=1
    w=w[:m.start()]+w[i:]
F[W]=w
before(W,'function Jo(t,e,n,o,s){',src('green87.js'))
# troughs stand on the pavement; the material is wood, black metal or stone
rep(W,'To(dt,Ct,x(Ct,St),St,Math.atan2(q,N),U?.75:1.2,[19,20,21][_%3])','To(dt,Ct,x(Ct,St),St,Math.atan2(q,N),U?.75:1.2,[19,20,21][_%3],[17,1,11][_%5%3])')
rep(W,'To(dt,Z,x(Z,J),J,q,.85,[19,21,20][X%3])','To(dt,Z,ht(Z,J,.03),J,q,.85,[19,21,20][X%3],[17,11,1][X%4%3])')
