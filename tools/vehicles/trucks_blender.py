"""Stage 1 of the v0.95 bake (run inside Blender), as sportcars_blender.py does for the sports cars: the Mitsubishi Fuso
Canter (the cash truck's cab and chassis: its roller-shutter box is left off, cashVanModel.js builds the armoured
strongbox in its place) and the Bentley Mulsanne (one textured body, four wheels). Run by tools/vehicles/bake-trucks.sh.

  blender -b --python tools/vehicles/trucks_blender.py -- <unpacked dir> <work dir>

The Canter's parts carry no material names (all three are plain grey), so they're told apart by object: the cab shell
(paint), the window rubbers and mirrors, the seats and dash inside, the chassis, the wheels, the box (dropped).
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sportcars_blender as SB
from sportcars_blender import DARK, BLACK, CHROME

SEAT, DASH, TANK = (0.16, 0.15, 0.14), (0.07, 0.07, 0.075), (0.42, 0.43, 0.45)
CARS = [
    dict(name='cashtruck', file='canter/canter.obj', front='+x', length=0, paint=(0.23, 0.25, 0.28), cutRear=-2.8,
         rules=[(r'^mesh_16_(65|78)\.', 'drop', None),          # the roller-shutter box and its trims
                (r'^mesh_16_(77|84)\.', 'wheel', None),         # tyres, rims, hubs (the game draws its own)
                (r'^mesh_16_79\.', 3, None),                    # the cab shell
                (r'^mesh_16_(75|82)\.', 0, BLACK),              # window rubbers, mirrors
                (r'^mesh_16_(64|73)\.', 0, SEAT),               # seats, the cab's back wall
                (r'^mesh_16_80\.', 0, TANK),                    # the fuel tank and battery boxes
                (r'.', 0, DARK)]),                              # dash, chassis rails, steps, bumper
    dict(name='bentley', file='Bentley_Mulsanne.fbx', front='-y', length=5.58, textured='Bentley/Diffuse.jpg', paintMask='Bentley/Body_Mask.jpg',
         paint=(0.74, 0.6, 0.4), rules=[(r'^(FL|FR|RL|RR)\|', 'wheel', None), (r'.', 0, None)]),
]

if __name__ == '__main__':
    SB.SRC, SB.WORK = sys.argv[sys.argv.index('--') + 1:][:2]
    os.makedirs(SB.WORK, exist_ok=True)
    SB.main(CARS)
