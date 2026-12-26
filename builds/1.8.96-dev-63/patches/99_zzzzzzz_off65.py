# nobody speaks from a place that is not a place (the sound would fail and the speaker stay marked as talking)
A='app.js'
rep(A,'if(r&&Math.hypot(t.x-r.x,t.z-r.z)>45)return false;let l=this.pick(t,e)','if(r&&!(Math.hypot(t.x-r.x,t.z-r.z)<=45))return false;let l=this.pick(t,e)')
