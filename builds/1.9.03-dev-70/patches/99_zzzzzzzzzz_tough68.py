# 1.8.99: the player's own cars take 500% more impact (six times) before anything dents, inside or outside a race
A='app.js'
rep(A,'damage(t,e,s,i,n){if(n<2.2)return;','damage(t,e,s,i,n){mine68(t)&&(n/=TOUGH68);if(n<2.2)return;')
