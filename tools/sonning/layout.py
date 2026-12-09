"""Sonning House: the plan, shared by the Blender model (model.py) and the game (www/assets/sonning/estate.json,
read by src/sonning.js). Plain Python, no Blender: `python3 tools/sonning/layout.py` writes estate.json on its own.

A contemporary riverside house on the Thames at Sonning, after Gregory Phillips Architects' RIBA-awarded house there:
a long, low house of pale stone and white render under deep flat roofs, a double-height entrance hall holding the
staircase that looks straight through the house, down the garden, to the river; a long walkway from the dining
terrace; six bedrooms, a cinema, a gym and a spa. This one has its pool indoors (a glazed pavilion off the drawing
room), a ten-car garage under the lawn reached down a ramp off the drive, and a gated drive through an avenue of limes.

Frame: metres, x east, z south (as the game's world), y up from the lawn (world height Y0). The local origin is the
entrance hall's centre, at world (ORIGIN). The river runs along the west fence."""
import json, math
from pathlib import Path

NAME = 'Sonning House'
ORIGIN = (-3105.0, -4990.0)
Y0 = 35.0
FL = 0.15                       # the ground floor and the terraces, above the lawn
PRICE = 8750000

RECT = (-77.0, -45.0, 137.0, 53.0)      # inside the fence: x0, z0, x1, z1
APRON = (137.0, -12.0, 162.0, 12.0)     # outside the gate, paved out to the lane
BLEND = 9.0                             # the lawn meets the land outside over this many metres inside the fence
# the outline of the estate and its apron together: the lawn is level this far in from it (the gate's line is inside)
EDGES = [
    (RECT[0], RECT[1], RECT[2], RECT[1]), (RECT[0], RECT[3], RECT[2], RECT[3]), (RECT[0], RECT[1], RECT[0], RECT[3]),
    (RECT[2], RECT[1], RECT[2], APRON[1]), (RECT[2], APRON[3], RECT[2], RECT[3]),
    (APRON[0], APRON[1], APRON[2], APRON[1]), (APRON[0], APRON[3], APRON[2], APRON[3]), (APRON[2], APRON[1], APRON[2], APRON[3]),
]

# ---------------------------------------------------------------------------------------------------- the drive
DRIVE_W = 6.0
DRIVE = [(162.0, -3.0), (150.0, -1.0), (137.0, 0.0), (120.0, 0.0), (37.0, 0.0)]   # gate to the forecourt
COURT = dict(x=24.0, z=0.0, r=13.0, island=4.6)                                    # the turning circle and its fountain
ENTRY = (7.0, -5.0, 11.5, 5.0)                                                       # stone entrance court
GATE = dict(x=137.0, z0=-4.0, z1=4.0, h=2.5, open=1.62)                              # two leaves, hinged on the piers, opening inwards
PIERS = [(137.6, -4.75), (137.6, 4.75)]                                             # 1.1 m stone piers
# ---------------------------------------------------------------------------------------------------- the garage
RAMP = dict(x0=67.0, x1=73.0, z0=3.0, z1=29.0, drop=3.8, ease=4.5)                  # down from the drive's edge, southwards
# (v1.7.7) a car gallery, after the owner's own picture of one: a hall 60 m by 22 m with half-round ends (the cars
# stand round its east end and along its sides, nose out), 3.35 m up to a pale concrete ceiling hung with bands of oak
# baffles, the turntable in the middle under a lit oculus, two mushroom columns; the hall's west end a lounge raised
# behind a glass balustrade, the lift lobby off it up to the house. x0..x1 take in the lobby: the hall itself is
# `hall` (its ends' centres and their radius)
# (v1.7.12) 8 m longer to the east, and the turntable moved out of the way in from the ramp, to the middle of the east
# end's round, where the cars round that end face it: the floor in from the door clear, every bay a car
GARAGE = dict(x0=35.0, x1=108.0, z0=29.0, z1=51.0, floor=-3.8, ceil=-0.45, door=(67.0, 73.0),
              hall=dict(cx0=51.0, cx1=97.0, cz=40.0, r=11.0), turn=(97.0, 40.0, 3.0), cols=[(60.0, 40.0), (84.0, 40.0)], colr=.34)
LOUNGE = dict(x1=47.0, h=.45, z0=37.0, z1=43.0, run=.4)    # the podium: the hall west of x1; its steps down east of x1 between z0 and z1
LOBBY = (35.6, 37.6, 40.265, 42.4)                          # the lift lobby off the lounge, at its level (its east side on the hall's round)
LIFT_G = dict(x=37.2, z=40.0)                                # where the lift's called, up to the house
BAYS = []                                                   # (x, z, heading): nose out to the hall
for x in (53.2, 56.6, 60.0, 80.0, 83.4, 86.8, 90.2, 93.6): BAYS.append((x, 32.0, 1.5708))      # north side, either side of the way in
for k in range(13): BAYS.append((round(53.2 + k * 3.4, 2), 48.0, -1.5708))        # south side
for a in (-60, -30, 0, 30, 60):                                                     # round the east end, facing the turntable
    t = math.radians(a); BAYS.append((round(97.0 + 8.0 * math.cos(t), 2), round(40.0 + 8.0 * math.sin(t), 2), round(t + math.pi, 4)))
assert len(BAYS) == 26

# ---------------------------------------------------------------------------------------------------- the house
HALL = (-6.0, -5.0, 7.0, 5.0)           # double height
NWING = (-9.0, -27.0, 7.0, -5.0)
SWING = (-9.0, 5.0, 7.0, 27.0)
SPA = (-35.0, 11.0, -9.0, 27.0)         # glazed pool pavilion, one tall storey
FF = 3.9                                # first floor level
CEIL = dict(gf=3.6, ff=7.2, hall=8.1, spa=4.7)
TOP = dict(wing=7.9, hall=8.7, spa=5.25)
POOL = (-30.0, 14.0, -12.0, 22.0)       # 18 x 8 m: a diving well 3.4 m deep at the west end, shelving to 1.3 m, steps at the east
# its floor along x: the well's flat to `well`, a slope down from it to `slope`, the shallow end's flat to the steps
POOL_FLOOR = dict(top=-0.1, deep=3.4, well=-24.0, slope=-18.0, shallow=1.3, steps=-15.0, n=5)
# (v1.7.7) the boards at the west end over the well: a firm board at 2 m and the springboard at 1 m, each on a
# travertine stand with a stair up to it. stair: (x0, z_foot, x1, z_head), climbing from its foot to the stand
BOARDS = [
    dict(x0=-33.2, x1=-28.3, z=16.0, w=0.6, h=2.0, stand=(-34.7, 15.3, -33.1, 16.7), stair=(-34.7, 12.9, -33.4, 15.3), steps=8, kind='firm'),
    dict(x0=-33.3, x1=-28.4, z=20.0, w=0.5, h=1.0, stand=(-34.6, 19.5, -33.3, 20.5), stair=(-34.6, 18.3, -33.3, 19.5), steps=4, kind='spring'),
]
BOARD = BOARDS[1]                       # (the springboard: what older code reads)
# (v1.7.7) the hot tub: sunk into the deck inside its raised rim, a bench round it under the water
TUB = dict(x=-12.2, z=24.2, r=1.25, rim=0.55, water=0.45, seat=-0.12, floor=-0.55)
SAUNA = (-35.0, 22.0, -30.5, 27.0)
SAUNA_IN = (-34.79, 22.06, -30.56, 26.79)   # inside its cedar: lined over the spa's glass to the west and south
SAUNA_DOOR = (23.6, 24.6)                   # in its east wall, on to the deck
SAUNA_BENCH = [(-34.79, 25.05, -30.56, 25.85, 0.45), (-34.79, 25.85, -30.56, 26.79, 0.9)]   # (x0, z0, x1, z1, top)
# the loungers along the north deck (x, z): their backs to the glass, facing the pool
LOUNGERS = [(-30.6 + 3.4 * k, 12.4) for k in range(6)]
# (v1.7.12) the stair 2 m wide (it was 1.3), the corridors upstairs 3 m (they were 2): tight, the owner said
STAIR = dict(x0=-3.7, x1=2.5, z0=-4.85, z1=-2.85, steps=22)   # up eastwards along the hall's north wall
CORR = 4.0                              # the corridors upstairs: from here east to the outside wall at 7
LANDING = (2.5, -5.0, 7.0, -2.8)
BRIDGE = (CORR, -2.8, 7.0, 5.0)         # over the front door, from wing to wing
DOOR = dict(x=7.0, z=0.0, w=2.4)        # the front door: an oak pivot door under a canopy
GARDEN_DOOR = dict(x=-6.0, z=0.0, w=2.4)
LIFT_H = dict(x=6.3, z=15.5)            # the lift lobby in the south wing (down to the garage)

# terraces and paths standing FL above the lawn (the game stands you on them)
PADS = [
    (-17.0, -27.0, -9.0, 11.0),          # the west terrace along the garden front
    (-9.0, -5.0, -6.0, 5.0),             # the hall's garden porch
    (-41.0, 9.0, -35.0, 31.0),           # round the spa
    (-35.0, 27.0, -9.0, 31.0),
    (-35.0, 9.0, -17.0, 11.0),
    (7.0, -5.0, 11.5, 5.0),              # the entrance court
    (-62.0, -21.5, -17.0, -18.5),        # the walkway to the summer house
    (-68.0, -27.0, -60.0, -13.0),        # the summer house by the river
]
SUMMER = (-67.0, -25.0, -61.0, -15.0)
FIREPIT = (-60.0, 20.0)                # (v1.6.9) the fire pit's circle by the river, south of the goal
# the helipad on the east lawn, north of the avenue: where your own helicopter waits (sonning.js, flight.js)
HELIPAD = dict(x=100.0, z=-27.0, r=10.0, h=0.12)
# trees: (x, z, trunk radius, kind, size)
TREES = [(float(x), s * 6.8, .32, 'lime', 1.0) for x in range(46, 132, 10) for s in (-1, 1)]
TREES += [(x, z, .7 * k, 'oak', k) for x, z, k in ((-38.0, -36.0, 1.0), (30.0, 38.0, .9), (-48.0, 42.0, 1.1), (100.0, 34.0, .95), (62.0, -33.0, 1.0))]
TREES += [(x, z, .55, 'willow', 1.0) for x, z in ((-71.0, -38.0), (-71.0, 4.0), (-70.0, 40.0))]
TREES += [(-46.0, 22.0, .9, 'cedar', 1.0)]
TREES += [(x, z, .16, 'birch', 1.0) for x, z in ((122.0, 40.0), (125.0, 44.0), (119.0, 46.0), (124.0, -34.0), (120.0, -38.0), (127.0, -40.0), (40.0, -36.0), (44.0, -39.0))]

# ---------------------------------------------------------------------------------------------------- interior walls
# (x0, z0, x1, z1, y0, y1, kind): kind 'ext' outer wall, 'glass' a glazed wall, 'int' a partition, 'rail' a balustrade.
# Door openings are left out of the runs. Heights from the ground floor.
W = []
DOORS = []


def run(x0, z0, x1, z1, y0, y1, kind, gaps=()):
    """A straight run with door openings (along-the-run intervals) cut out of it."""
    horiz = abs(z1 - z0) < 1e-6
    a0, a1 = (x0, x1) if horiz else (z0, z1)
    lo, hi = min(a0, a1), max(a0, a1)
    cur = lo
    for g0, g1 in gaps:              # (v1.7.0) each doorway, with 0.7 m clear either side of it (model.py audit_hung)
        DOORS.append((x0 - .7, g0, x0 + .7, g1, y0) if not horiz else (g0, z0 - .7, g1, z0 + .7, y0))
    for g0, g1 in sorted(gaps):
        if g0 > cur: W.append(seg(horiz, cur, g0, x0, z0, y0, y1, kind))
        cur = max(cur, g1)
    if hi > cur: W.append(seg(horiz, cur, hi, x0, z0, y0, y1, kind))


def seg(horiz, a, b, x0, z0, y0, y1, kind):
    return [round(a, 3), z0, round(b, 3), z0, y0, y1, kind] if horiz else [x0, round(a, 3), x0, round(b, 3), y0, y1, kind]


G0, G1, F1 = 0.0, FF, CEIL['ff']
# the hall
run(-6, -5, 7, -5, G0, FF, 'int', [(-5.6, -4.1), (3.6, 5.1)])          # to the dining room and the utility
run(-6, -5, 7, -5, FF, CEIL['hall'], 'int', [(4.5, 6.5)])               # upstairs: off the landing, north
run(-6, 5, 7, 5, G0, FF, 'int', [(-4.6, -3.0), (3.6, 5.1)])             # to the drawing room and the study
run(-6, 5, 7, 5, FF, CEIL['hall'], 'int', [(4.5, 6.5)])                 # upstairs: off the bridge, south
run(7, -5, 7, 5, G0, CEIL['hall'], 'glass', [(-1.2, 1.2)])
run(-6, -5, -6, 5, G0, CEIL['hall'], 'glass', [(-1.2, 1.2)])
# north wing, ground floor: kitchen and family room, dining, utility
run(-9, -27, 7, -27, G0, G1, 'ext')
run(-9, -27, -9, -5, G0, G1, 'glass')
run(7, -27, 7, -5, G0, G1, 'ext')
run(-9, -5, -6, -5, G0, G1, 'ext')
run(-9, -12, 0, -12, G0, G1, 'int', [(-8.0, -1.6)])
run(0, -12, 0, -5, G0, G1, 'int')
run(0, -12, 7, -12, G0, G1, 'int')
# south wing, ground floor: drawing room, study, lift lobby, cinema, gym
run(-9, 27, 7, 27, G0, G1, 'ext')
run(7, 5, 7, 27, G0, G1, 'ext')
run(-9, 5, -6, 5, G0, G1, 'ext')
run(-9, 5, -9, 11, G0, G1, 'glass')
SPA_DOORS = [(13.4, 15.4), (21.8, 23.8)]     # (v1.7.12) the glass doors to the spa: from the drawing room, from the gym
run(-9, 11, -9, 27, G0, G1, 'glass', SPA_DOORS)
run(0, 5, 0, 18, G0, G1, 'int', [(9.0, 10.6)])
run(0, 13, 7, 13, G0, G1, 'int', [(4.5, 6.1)])
run(-9, 18, 7, 18, G0, G1, 'int', [(-6.2, -4.6), (2.0, 3.6)])
run(-1, 18, -1, 27, G0, G1, 'int', [(24.0, 25.6)])
# the spa
run(-35, 11, -9, 11, G0, CEIL['spa'], 'glass')
run(-35, 11, -35, 27, G0, CEIL['spa'], 'glass')
run(-35, 27, -9, 27, G0, CEIL['spa'], 'glass')
# (v1.7.7) the sauna: cedar, its own kind (no plaster partition: model.py builds it), a glass front to the pool, a door
# on to the deck, lined inside over the spa's glass
run(-30.5, 22, -30.5, 27, G0, 2.5, 'sauna', [SAUNA_DOOR])
run(-35, 22, -30.5, 22, G0, 2.5, 'sauna')
run(SAUNA_IN[0], 22, SAUNA_IN[0], 27, G0, 2.4, 'sauna')
run(-35, SAUNA_IN[3], -30.5, SAUNA_IN[3], G0, 2.4, 'sauna')
run(-30.45, SAUNA_DOOR[0], -29.6, SAUNA_DOOR[0], G0, 2.1, 'glass')     # its glass door, standing open
# first floor: three bedrooms a wing off a corridor along the east side
for z0, z1, s in ((-27, -5, -1), (5, 27, 1)):
    zh = z1 if s < 0 else z0
    run(-9, zh, -6, zh, G1, F1, 'ext')                                  # (over the hall's garden porch)
    run(-9, 27 * s, 7, 27 * s, G1, F1, 'ext')
    run(-9, z0, -9, z1, G1, F1, 'glass')
    run(7, z0, 7, z1, G1, F1, 'ext')
doors_n = [(-6.4, -5.1), (-12.6, -11.3), (-18.8, -17.5)]   # (near each room's south end: the bed's wall stays whole)
doors_s = [(5.1, 6.4), (12.4, 13.7), (19.4, 20.7)]
run(CORR, -27, CORR, -5, G1, F1, 'int', doors_n)
run(CORR, 5, CORR, 27, G1, F1, 'int', doors_s)
for z in (-11.0, -17.0): run(-9, z, CORR, z, G1, F1, 'int')
for z in (12.0, 19.0): run(-9, z, CORR, z, G1, F1, 'int')
# the corridor walls by the hall's upstairs doors (the hall's own north and south walls carry on up)
# balustrades: the stair, the landing, the bridge over the door
run(STAIR['x0'], LANDING[3], STAIR['x1'], LANDING[3], G0, FF + 1.1, 'rail')
run(2.5, LANDING[3], CORR, LANDING[3], G1, G1 + 1.1, 'rail')
run(CORR, LANDING[3], CORR, 5.0, G1, G1 + 1.1, 'rail')
# (v1.7.7) rails round the boards' stands: up there they keep you on (the stair's side and the board's left open)
for B in BOARDS:
    bx0, bz0, bx1, bz1 = B['stand']; sx0, zf, sx1, zh = B['stair']; up = 1 if zh > zf else -1; far = bz1 if up > 0 else bz0
    for a in ((bx0, zh, bx0, far), (bx0, far, bx1, far), (bx1, far, bx1, B['z'] + up * (B['w'] / 2 + .2))):
        W.append([round(a[0], 3), round(a[1], 3), round(a[2], 3), round(a[3], 3), B['h'], B['h'] + 1.0, 'rail'])
    if sx1 < bx1 - .1:
        W.append([sx1, zh, bx1, zh, B['h'], B['h'] + 1.0, 'rail'])
        W.append([bx1, zh, bx1, round(B['z'] - up * (B['w'] / 2 + .2), 3), B['h'], B['h'] + 1.0, 'rail'])
    # the stair's sides, from its second step (the first is low enough to step on to from beside it): from the deck up
    # to the handrails. (Its steps as solids stopped you climbing: you're 30 cm round, a step's run, so the step after
    # next met you before you were on the next)
    zs = round(zf + (zh - zf) / B['steps'], 3)
    for sx in (sx0, sx1):
        W.append([sx, zs, sx, zh, 0.0, B['h'] + 1.0, 'rail'])
WALLS = [w for w in W if not (w[0] == w[2] and w[1] == w[3])]

# floors: (x0, z0, x1, z1, y)
FLOORS = [
    (*HALL, 0.0), (*NWING, 0.0), (*SWING, 0.0), (*SPA, 0.0),
    (-9.0, -27.0, 7.0, -5.0, FF), (-9.0, 5.0, 7.0, 27.0, FF), (*LANDING, FF), (*BRIDGE, FF),
]
# ceilings: (x0, z0, x1, z1, y0 the floor it's over, y)
CEILS = [
    (*HALL, 0.0, CEIL['hall']), (*NWING, 0.0, CEIL['gf']), (*SWING, 0.0, CEIL['gf']), (*SPA, 0.0, CEIL['spa']),
    (-9.0, -27.0, 7.0, -5.0, FF, CEIL['ff']), (-9.0, 5.0, 7.0, 27.0, FF, CEIL['ff']),
    (*SAUNA, 0.0, 2.4),
]
# furniture you walk round: (x, z, half-width, half-depth, y0, y1)
SOLIDS = []
# pool edges: you stand at the side, not in the water
px0, pz0, px1, pz1 = POOL
for a in ((px0, pz0, px1, pz0), (px0, pz1, px1, pz1), (px0, pz0, px0, pz1), (px1, pz0, px1, pz1)):
    WALLS.append([*a, 0.0, 1.0, 'pool'])
SOLIDS.append([TUB['x'], TUB['z'], TUB['r'], TUB['r'], 0.0, 0.6])
# (v1.7.7) the boards' stands (their stairs: the floors climb them, rails along their sides)
for B in BOARDS:
    tx0, tz0, tx1, tz1 = B['stand']
    SOLIDS.append([round((tx0 + tx1) / 2, 3), round((tz0 + tz1) / 2, 3), round((tx1 - tx0) / 2, 3), round((tz1 - tz0) / 2, 3), 0.0, B['h']])
# the boards over the deck (not over the water): you don't walk through the springboard; the firm board's high enough to walk under
for B in BOARDS:
    xe = POOL[0]
    SOLIDS.append([round((B['x0'] + xe) / 2, 3), B['z'], round((xe - B['x0']) / 2, 3), round(B['w'] / 2, 3), round(B['h'] - (.25 if B['kind'] == 'firm' else .4), 3), round(B['h'] + .1, 3)])
# the sauna's benches and its stove
for (bx0, bz0, bx1, bz1, top) in SAUNA_BENCH:
    SOLIDS.append([round((bx0 + bx1) / 2, 3), round((bz0 + bz1) / 2, 3), round((bx1 - bx0) / 2, 3), round((bz1 - bz0) / 2, 3), 0.0, top])
SOLIDS.append([-31.15, 22.67, .32, .32, 0.0, 1.0])
# (v1.7.7) where you sit: the hot tub (round its bench), the sauna's benches, the loungers. (kind, x, z, seat top, facing)
SEATS = [dict(kind='tub', x=TUB['x'], z=TUB['z'], r=TUB['r'] - .3, y=TUB['seat'])]
SEATS += [dict(kind='sauna', x=x, z=25.45, y=0.45, h=-1.5708) for x in (-34.0, -32.7, -31.4)]
SEATS += [dict(kind='sauna', x=x, z=26.3, y=0.9, h=-1.5708) for x in (-33.4, -32.0)]
SEATS += [dict(kind='lounger', x=x, z=z + .25, y=0.36, h=1.5708) for x, z in LOUNGERS]
# (v1.7.12) the cinema's eight recliners, facing the screen (sonning.js plays the owner's episodes on it)
SEATS += [dict(kind='cinema', x=round(.5 + k * 1.6, 2), z=z, y=0.5, h=1.5708) for z in (22.4, 19.8) for k in range(4)]


def solid(x, z, w, d, y0=0.0, h=1.0): SOLIDS.append([round(x, 3), round(z, 3), round(w / 2, 3), round(d / 2, 3), y0, round(y0 + h, 3)])


# the outside walls a walker or a car meets (the house's footprint, as rectangles)
SHELL = [HALL, NWING, SWING, SPA]
FENCE = []          # (x0, z0, x1, z1, height, kind): the estate's boundary
# (v1.6.9) low things outside you walk round, not over: (x0, z0, x1, z1, height): the planters along the front
BLOCKS = [(7.25, -26.2, 8.15, -6.0, .55), (7.25, 6.0, 8.15, 26.2, .55),
          (FIREPIT[0] - .9, FIREPIT[1] - .9, FIREPIT[0] + .9, FIREPIT[1] + .9, .5)]   # and the fire bowl
# (v1.6.9) and in the garage (x0, z0, x1, z1): (v1.7.7) the lounge's sofa and table, the wheels' plinths
SOFA_G = dict(x=43.4, z=45.6, w=2.8, d=1.0)
WHEELS_G = [(44.6, 32.2), (44.6, 33.6), (44.6, 35.0)]
GBLOCKS = [(42.9, 44.2, 43.95, 47.0), (44.85, 44.95, 45.55, 46.25)] + [(round(x - .45, 2), round(z - .45, 2), round(x + .45, 2), round(z + .45, 2)) for x, z in WHEELS_G]


def boundary():
    x0, z0, x1, z1 = RECT
    FENCE.append((x0, z0, x1, z0, 2.4, 'hedge'))                 # north: a yew hedge on an iron estate fence
    FENCE.append((x0, z1, x1, z1, 2.4, 'hedge'))                 # south
    FENCE.append((x0, z0, x0, z1, 1.5, 'glass'))                 # the river side: frameless glass on a stone plinth
    FENCE.append((x1, z0, x1, GATE['z0'] - 1.3, 2.4, 'rail'))    # the lane side: railings on a stone wall, the piers
    FENCE.append((x1, GATE['z1'] + 1.3, x1, z1, 2.4, 'rail'))
    # the bell-mouth: low quadrant walls from the piers out to the apron's corners
    FENCE.append((x1 + 1.2, GATE['z0'] - 0.75, x1 + 9.0, APRON[1] + 2.0, 1.1, 'wall'))
    FENCE.append((x1 + 1.2, GATE['z1'] + 0.75, x1 + 9.0, APRON[3] - 2.0, 1.1, 'wall'))


boundary()


def terrain_grid():
    """The land's heights under and round the estate (terrain.json, from the game's tiles), for the game's lawn."""
    return json.loads((Path(__file__).resolve().parent / 'terrain.json').read_text())


def estate():
    return dict(
        name=NAME, origin=ORIGIN, y0=Y0, fl=FL, price=PRICE, rect=RECT, apron=APRON, blend=BLEND, edges=EDGES,
        drive=dict(w=DRIVE_W, pts=DRIVE), court=COURT, gate=GATE, piers=PIERS, fence=FENCE,
        ramp=RAMP, garage=GARAGE, bays=BAYS, liftG=LIFT_G, lounge=LOUNGE, lobby=LOBBY, wheelsG=WHEELS_G, liftH=LIFT_H, door=DOOR, gardenDoor=GARDEN_DOOR,
        shell=SHELL, blocks=BLOCKS, gblocks=GBLOCKS, pads=PADS, summer=SUMMER, helipad=HELIPAD, trees=[t[:3] for t in TREES], terrain=terrain_grid(),
        house=dict(hall=HALL, nwing=NWING, swing=SWING, spa=SPA, ff=FF, ceil=CEIL, top=TOP, stair=STAIR, landing=LANDING, corr=CORR, spaDoors=SPA_DOORS,
                   bridge=BRIDGE, walls=WALLS, floors=FLOORS, ceils=CEILS, solids=SOLIDS, pool=POOL, poolFloor=POOL_FLOOR, board=BOARD,
                   boards=BOARDS, tub=TUB, sauna=SAUNA, saunaIn=SAUNA_IN, saunaDoor=SAUNA_DOOR, seats=SEATS, doors=DOORS),
    )


def write(out=None):
    out = Path(out or Path(__file__).resolve().parents[2] / 'www/assets/sonning/estate.json')
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(estate(), separators=(',', ':')) + '\n')
    return out


if __name__ == '__main__':
    print(write())
