# the race result card with the controller: left/right or up/down to choose, cross to press, circle for Done (before, it only answered to a finger)
A='app.js'
rep(A,'<div class="rcResults" hidden></div>','<div class="rcResults" data-pad="menu" hidden></div>')
rep(A,'<button class="rcDone" data-pad>Done</button>','<button class="rcDone" data-pad data-x63>Done</button>')
