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
        anchor=(334800, 391000), at=(-11224.0, -11220.0), tiles=[(-52, -59, -35, -32)], lift=9.0,
        cover=[(331600, 388610), (336820, 388610), (336820, 393450), (331600, 393450)],
        coastline=True,                        # the real river wall is the island's west shore
        dock_level=14.0,                       # the old docks stand 2 m above the river, behind their gates
        land_point=(334500, 390450),           # (the Town Hall: this side of the coastline is land)
        airport=dict(e=(335010, 336190), n=(388090, 388470), y=33.0, name='Liverpool Island Airport'),
        fringe=(230, 330), ring='Liverpool Coast Road',
        landings=[('severn', (334836, 388610), 'A5036', 'Severn Bridge'), ('westway', (336820, 389504), 'A562', 'Westway Bridge'), ('lancs', (336820, 392569), 'A580', 'East Lancs Bridge'),
                  ('kfoot', (336820, 390780), None, 'Kensington Footbridge'), ('sfoot', (335500, 388610), None, 'Quayside Footbridge')],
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
        anchor=(383900, 398100), at=(-2100.0, -15566.0), tiles=[(-24, -71, 8, -51), (-12, -50, 8, -50)], lift=-6.0,
        cover=[(380330, 395780), (382650, 395780), (382650, 396270), (387230, 396270), (387230, 399680), (382300, 399680), (382300, 398350), (380330, 398350)],
        coastline=False, dock_level=None, land_point=None,
        airport=dict(e=(383500, 384680), n=(395480, 395990), y=24.0, name='Manchester Island Airport'),
        fringe=(230, 330), ring='Manchester Coast Road',
        landings=[('lancs', (380330, 396630), '', 'East Lancs Bridge'), ('north', (385191, 396270), 'A34', 'Great North Bridge'), ('nfoot', (381500, 395780), None, 'King\'s Cross Footbridge')],
        districts=[('Manchester city centre', 383900, 398050, 900), ('Northern Quarter', 384500, 398400, 420), ('Castlefield', 383100, 397600, 420),
                   ('Deansgate', 383350, 397900, 360), ('Spinningfields', 383300, 398300, 280), ('Chinatown', 384150, 397950, 240), ('The Village', 384400, 397800, 260),
                   ('Ancoats', 385050, 398600, 480), ('New Islington', 385350, 398350, 330), ('Piccadilly', 384800, 397800, 380), ('Oxford Road', 384200, 397200, 500),
                   ('Hulme', 383300, 396750, 650), ('Ardwick', 385500, 397200, 700), ('Beswick', 386400, 397900, 650), ('Etihad Campus', 386500, 398500, 520),
                   ('Salford', 382800, 398600, 650), ('Ordsall', 382000, 397300, 650), ('Salford Quays', 380900, 397300, 650), ('Old Trafford', 381000, 396200, 650),
                   ('Cheetham Hill', 384200, 399500, 600), ('Collyhurst', 385400, 399400, 650), ('Strangeways', 383700, 399200, 420)],
        paved=[(380700, 397150, 420), (386350, 398400, 260), (380800, 396250, 230)],
        cores=[(383900, 398150, 700, 5), (384500, 398350, 400, 4), (383200, 397700, 450, 4), (384900, 398400, 420, 4), (384200, 397200, 450, 3), (380900, 397300, 420, 3)],
        source='north_west (download.openstreetmap.fr)'),
    'london': dict(
        name='London', osm='lon.osm.pbf', dtm='lon_dtm4.npy', dtm_box=(524800, 176000, 541000, 184600),
        anchor=(532000, 180500), at=(-2594.0, -9525.0), lift=11.5, tiles=[(-34, -49, 24, -24), (-22, -50, -13, -50)],
        # the West End, the City, the South Bank and Vauxhall, King's Cross, and the river out to Canary Wharf and the Dome
        cover=[(526300, 178900), (528350, 178900), (528350, 177300), (531000, 177300), (531000, 178900), (534300, 178900), (534300, 179500), (539650, 179500), (539650, 180950), (534300, 180950),
               (534300, 182250), (530750, 182250), (530750, 183400), (529650, 183400), (529650, 182250), (526300, 182250)],
        coastline=False, dock_level=None, land_point=None, rivers=('r28934', 'w199827370', 'r70347'), river_lines=(837647356,), river_at=((538450, 179700), (539450, 180300), (539900, 179500)),     # (the Thames is the sea itself, open at both ends)
        airport=dict(e=(531330, 532510), n=(178370, 178750), y=20.0, name='London Island Airport'),
        fringe=(230, 330), ring='London Coast Road',
        landings=[('westway', (526300, 180661), 'A402', 'Westway Bridge'), ('thames', (533080, 178900), 'A2', 'Thames Gateway Bridge'), ('wandsworth', (530067, 177300), 'A3036', 'Wandsworth Bridge'),
                  ('dartford', (539650, 180855), 'A1026', 'Queen Elizabeth Bridge'), ('north', (533480, 182250), 'A10', 'Great North Bridge'),
                  ('tfoot', (529050, 177300), None, 'Thames Path Footbridge'), ('kfoot', (526300, 181975), None, 'Kensington Footbridge'), ('nfoot', (530050, 183400), None, 'King\'s Cross Footbridge')],
        districts=[('City of London', 532700, 181200, 700), ('Westminster', 529900, 179700, 600), ('Soho', 529500, 181000, 380), ('Covent Garden', 530300, 180950, 380), ('Mayfair', 528700, 180700, 560), ('Marylebone', 528400, 181600, 560),
                   ('Bloomsbury', 530000, 181800, 520), ("King's Cross", 530250, 183000, 420), ('Holborn', 530900, 181500, 420), ('Clerkenwell', 531500, 182000, 420), ('Shoreditch', 533300, 182150, 420), ('Whitechapel', 534000, 181500, 420),
                   ('South Bank', 530900, 180200, 420), ('Bankside', 532200, 180300, 420), ('Bermondsey', 533500, 179600, 560), ('Elephant and Castle', 531900, 179000, 420), ('Lambeth', 530900, 179000, 520), ('Vauxhall', 530300, 178000, 460),
                   ('Battersea', 528900, 177500, 460), ('Pimlico', 529500, 178400, 460), ('Belgravia', 528300, 179300, 460), ('Knightsbridge', 527600, 179600, 460), ('South Kensington', 526800, 179000, 520), ('Hyde Park', 527300, 180300, 620),
                   ('Paddington', 526700, 181400, 460), ('Wapping', 534700, 180400, 460), ('Rotherhithe', 535500, 179900, 560), ('Limehouse', 536500, 180800, 420), ('Canary Wharf', 537600, 180200, 620), ('Greenwich Peninsula', 539200, 179900, 520)],
        paved=[(530050, 180450, 260), (530100, 179650, 300), (532050, 181150, 260), (533600, 180450, 260), (537600, 180250, 520), (539150, 180150, 320), (530200, 183000, 260), (532050, 180400, 260), (530700, 180150, 300)],
        cores=[(532700, 181150, 900, 6), (529700, 180850, 900, 5), (530900, 181300, 700, 5), (528500, 181300, 700, 4), (529800, 179600, 600, 4), (532300, 180200, 600, 4), (533300, 181900, 500, 4), (527500, 179500, 500, 4), (537600, 180250, 620, 8)],
        source='greater_london (download.openstreetmap.fr)'),
    'bristol': dict(
        name='Bristol', osm='bri.osm.pbf', dtm='bri_dtm4.npy', dtm_box=(354400, 169800, 361900, 176200),
        anchor=(358500, 172800), at=(-12500.0, -5080.0), lift=8.0, tiles=[(-61, -31, -40, -10)],
        cover=[(355800, 171000), (360600, 171000), (360600, 175000), (355800, 175000)],
        coastline=False, dock_level=14.0, docks=('Floating Harbour', 'Cumberland Basin', 'Bathurst Basin', 'Feeder Canal', 'Totterdown Basin'), land_point=None,
        rivers=('w164062056', 'w42682107', 'w42681310'),          # (the Avon and the New Cut are tidal: the sea comes up them)
        airport=dict(e=(358330, 359510), n=(170480, 170860), y=26.0, name='Bristol Island Airport'),
        fringe=(230, 330), ring='Bristol Coast Road',
        landings=[('severn', (359019, 175000), 'A38', 'Severn Bridge'), ('m32', (360600, 174554), 'M32', 'M32 Bridge'), ('bath', (360600, 171690), 'A4', 'Bath Road Bridge'), ('theale', (358001, 171000), 'A38', 'Theale Bridge'),
                  ('sfoot', (359700, 175000), None, 'Quayside Footbridge'), ('pfoot', (360600, 171510), None, 'Purley Footbridge')],
        districts=[('Bristol city centre', 358800, 173000, 620), ('Harbourside', 358400, 172500, 460), ('Clifton', 356900, 173200, 700), ('Clifton Village', 356700, 173000, 380), ('Hotwells', 357100, 172500, 420), ('Stokes Croft', 359100, 173950, 360),
                   ('Montpelier', 359500, 174500, 420), ('St Pauls', 359700, 173900, 420), ('Redland', 358100, 174600, 560), ('Cotham', 358500, 174000, 420), ('Old Market', 359800, 173200, 380), ('Temple Quay', 359700, 172600, 420), ('Redcliffe', 359200, 172350, 420),
                   ('Spike Island', 357800, 172200, 460), ('Southville', 358000, 171800, 420), ('Bedminster', 358300, 171400, 460), ('Totterdown', 359900, 171500, 460), ('Easton', 360400, 173900, 520), ('Leigh Woods', 356100, 173200, 420)],
        paved=[(358500, 172550, 300), (358800, 172950, 260), (359700, 172450, 260), (357800, 172350, 260)],
        cores=[(358900, 173050, 560, 5), (359300, 173450, 380, 4), (359500, 172500, 420, 4), (358100, 173150, 380, 3), (356950, 173000, 380, 3), (359100, 173900, 300, 3)],
        source='south_west (download.openstreetmap.fr)'),
}
K = 0.9996770

def origin(c):
    """(E0, N0) for geo.py: the same projection as the county, shifted so the anchor lands on `at`."""
    (e, n), (x, z) = c['anchor'], c['at']
    return e - x * K, n + z * K
