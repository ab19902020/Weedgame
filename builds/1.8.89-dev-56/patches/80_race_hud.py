# the Grand Prix panels on a phone held sideways: nothing sits on top of a button
F['hud.css']+="""
/* (dev-55) short screens: the order goes beside the map, the battery and the DRS button beside the times, clear of Exit and Focus */
@media (max-height: 520px) {
 #race.gp .gpTower { left: calc(max(10px, env(safe-area-inset-left)) + var(--mini-size, 150px) + 12px); top: calc(48px + env(safe-area-inset-top)); width: 132px; background: rgba(10,12,18,.74); }
 #race.gp .gpTower header { padding: 3px 6px; }
 #race.gp .gpTower li { grid-template-columns: 13px 3px 30px 1fr 12px; gap: 4px; height: 15px; padding-right: 4px; font-size: 10px; }
 #race.gp .gpTower li b { font-size: 9px; }
 #race.gp .gpTower li u { width: 12px; height: 12px; font-size: 7px; border-width: 1.5px; }
 #race.gp .gpErs { right: calc(max(12px, env(safe-area-inset-right)) + 204px); top: calc(118px + env(safe-area-inset-top)); width: 150px; }
 body:not(.padMode) #race.gp .rcNitro { right: calc(max(12px, env(safe-area-inset-right)) + 210px); }
}
"""
