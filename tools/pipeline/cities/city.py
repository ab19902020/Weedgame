"""The city islands: where each real city sits in the game's world, and what is cut out of the real map.

Every city keeps its real size, shape and compass directions. It is only moved: `at` is the world position (x, z) of
the British-grid point `anchor`, and `lift` is added to every real height (metres above Ordnance Datum) so that the
real river, docks and streets stand the right height above the game's sea, which is 12 m up.
"""
import os
SEA = 12.0
CITIES = {
    'liverpool': dict(
        name='Liverpool', osm='liv.osm.pbf', dtm='liv_dtm4.npy', dtm_box=(331500, 387600, 338000, 394600),
        anchor=(334800, 391000), at=(-10200.0, -12500.0), lift=9.0,
        cover=[(331600, 388610), (336820, 388610), (336820, 393450), (331600, 393450)],
        coastline=True,                        # the real river wall is the island's west shore
        dock_level=14.0,                       # the old docks stand 2 m above the river, behind their gates
        land_point=(334500, 390450),           # (the Town Hall: this side of the coastline is land)
        airport=dict(e=(335010, 336190), n=(388090, 388470), y=33.0, name='Liverpool Island Airport'),
        fringe=(230, 330), ring='Liverpool Coast Road',
        landings=[('mersey', (336880, 388395)), ('lancs', (337190, 391400))],
        districts=[('Liverpool city centre', 334700, 390450, 900), ('Pier Head', 333900, 390350, 380), ('Royal Albert Dock', 334100, 389750, 420),
                   ('Ropewalks', 334850, 389900, 380), ('Chinatown', 335000, 389500, 330), ('Baltic Triangle', 334750, 389250, 480),
                   ('Georgian Quarter', 335650, 389750, 520), ('Knowledge Quarter', 335750, 390450, 560), ('Toxteth', 335700, 388900, 700),
                   ('Vauxhall', 334300, 391900, 750), ('Bramley-Moore Dock', 333550, 392300, 450), ('Everton', 335400, 391900, 800),
                   ('Kensington', 336500, 390900, 700), ('Anfield', 336150, 393000, 650), ('Kirkdale', 334700, 393000, 750), ('Edge Hill', 336500, 389800, 700)],
        paved=[(333900, 390350, 330), (334050, 389800, 420), (334250, 389350, 300), (333700, 392550, 420), (333650, 391700, 350)],
        cores=[(334500, 390450, 620, 5), (334900, 389900, 450, 4), (335600, 390300, 500, 3), (334300, 391100, 420, 3)],
        source='north_west (download.openstreetmap.fr)'),
    'manchester': dict(
        name='Manchester', osm='man.osm.pbf', dtm='man_dtm4.npy', dtm_box=(379400, 394700, 388700, 401000),
        anchor=(383900, 398100), at=(-2100.0, -13900.0), lift=-6.0,
        cover=[(380330, 395780), (382650, 395780), (382650, 396270), (387230, 396270), (387230, 399680), (382300, 399680), (382300, 398350), (380330, 398350)],
        coastline=False, dock_level=None, land_point=None,
        airport=dict(e=(383500, 384680), n=(395480, 395990), y=24.0, name='Manchester Island Airport'),
        fringe=(230, 330), ring='Manchester Coast Road',
        landings=[('lancs', (380090, 396900)), ('cheshire', (385900, 395985))],
        districts=[('Manchester city centre', 383900, 398050, 900), ('Northern Quarter', 384500, 398400, 420), ('Castlefield', 383100, 397600, 420),
                   ('Deansgate', 383350, 397900, 360), ('Spinningfields', 383300, 398300, 280), ('Chinatown', 384150, 397950, 240), ('The Village', 384400, 397800, 260),
                   ('Ancoats', 385050, 398600, 480), ('New Islington', 385350, 398350, 330), ('Piccadilly', 384800, 397800, 380), ('Oxford Road', 384200, 397200, 500),
                   ('Hulme', 383300, 396750, 650), ('Ardwick', 385500, 397200, 700), ('Beswick', 386400, 397900, 650), ('Etihad Campus', 386500, 398500, 520),
                   ('Salford', 382800, 398600, 650), ('Ordsall', 382000, 397300, 650), ('Salford Quays', 380900, 397300, 650), ('Old Trafford', 381000, 396200, 650),
                   ('Cheetham Hill', 384200, 399500, 600), ('Collyhurst', 385400, 399400, 650), ('Strangeways', 383700, 399200, 420)],
        paved=[(380700, 397150, 420), (386350, 398400, 260), (380800, 396250, 230)],
        cores=[(383900, 398150, 700, 5), (384500, 398350, 400, 4), (383200, 397700, 450, 4), (384900, 398400, 420, 4), (384200, 397200, 450, 3), (380900, 397300, 420, 3)],
        source='north_west (download.openstreetmap.fr)'),
}
K = 0.9996770

def origin(c):
    """(E0, N0) for geo.py: the same projection as the county, shifted so the anchor lands on `at`."""
    (e, n), (x, z) = c['anchor'], c['at']
    return e - x * K, n + z * K
