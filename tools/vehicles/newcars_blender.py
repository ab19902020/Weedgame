"""Stage 1 of the v0.65 car bake (run inside Blender 5.1), as sportcars_blender.py does for the sports cars: the
Ferrari F40, the Lamborghini-style "Lambo Car" and the Jeep Renegade (converted from its ASCII FBX by
fbxascii2obj.py) into one array file per car. Run by tools/vehicles/bake-new-cars.sh.

  blender -b --python tools/vehicles/newcars_blender.py -- <unpacked dir> <work dir>
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sportcars_blender as SB
from sportcars_blender import DARK, BLACK, CHROME, GRILLE

CARS = [
    # the F40: one body mesh (its materials named in Turkish: cam glass, ön far headlamps, plastik and dark trim), the
    # wheels as two axle objects, a showroom stand and backdrop and a camera rig's widgets (dropped)
    dict(name='f40', file='ferrarif40.fbx', front='-y', length=4.36, paint=(0.62, 0.03, 0.03),
         rules=[(r'^(Stand|Background|WGT-)', 'drop', None),
                (r'^Forward left tire', 'wheel', None),
                (r'\|cam$', 1, None),
                (r'\|ön far$', 2, 'lamp'),
                (r'^Cylinder\|Material\.00[45]$', 2, 'lamp'),
                (r'^Left mirror\|Mirror$', 0, CHROME),
                (r'\|Body$', 3, None),
                (r'\|(logo|Ferrari-Logo)', 0, (0.92, 0.78, 0.1)),
                (r'^Cylinder\.002', 0, CHROME),
                (r'.', 0, DARK)]),
    # the Lambo: in centimetres along x; four tyres and four rims (the yellow Circle.00n), dark glass, yellow body
    dict(name='lambo', file='LowPolyCarFBX/Lambo Car.fbx', front='-x', length=4.14, paint=(0.95, 0.68, 0.02),
         rules=[(r'^Circle', 'wheel', None),
                (r'\|Glass Dark$', 1, None),
                (r'\|Lambo yellow$', 3, None),
                (r'.', 0, BLACK)]),
    # the Renegade: one texture for everything; its four wheels are Mesh3 to Mesh6
    dict(name='renegade', file='Jeep_Renegade_2016_fbx/jeep.obj', front='-y', length=4.24, textured='Jeep_Renegade_2016_fbx/Jeep_Renegade_2016/car_jeep_ren.jpg',
         rules=[(r'^Mesh[3-6]_', 'wheel', None), (r'.', 0, None)]),
]

if __name__ == '__main__':
    SB.SRC, SB.WORK = sys.argv[sys.argv.index('--') + 1:][:2]
    os.makedirs(SB.WORK, exist_ok=True)
    SB.main(CARS)
