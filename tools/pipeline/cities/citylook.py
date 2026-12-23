"""Each city's own proportions of brick, stone, render and glass, for the buildings whose finish the map leaves out,
and the buildings modelled by hand (src/cityLandmarks.js), matched by the name the real map gives them.

Finish codes (building_finish.py): walls 1 red brick, 2 dark brick, 3 render, 4 pebbledash, 5 buff brick, 6 stone, 7 concrete, 8 metal; roof 1 slate << 5"""
HAND = {
    'liverpool': {'w24611033': 'liver', 'w24611026': 'cunard', 'r6524513': 'portofliv', 'w263988289': 'anglican', 'w44722328': 'metcath', 'w5099086': 'georges', 'w5099098': 'limestreet', 'w204479301': 'beacon',
                  'w84758669': 'museum', 'w60261716': 'ltownhall', 'w656966990': 'arena', 'w333215450': 'wheel', 'w188699281': 'stand', 'w188699282': 'stand', 'w188699283': 'stand', 'w188699284': 'stand', 'r18827599': 'dockstadium',
                  'w157514651': 'dockwh', 'w157514652': 'dockwh', 'w155196214': 'dockwh', 'w155196209': 'dockwh', 'w155196210': 'dockwh', 'w25695226': 'dockwh', 'r15618328': 'tobacco', 'r6730964': 'titanic', 'r9297536': 'stlukes',
                  'w31294107': 'stnicholas', 'w974801231': 'wbrown', 'r13108505': 'wbrown', 'r9074112': 'venttower'},
    'manchester': {'r5409378': 'mtownhall', 'w570282715': 'mlibrary', 'r13431629': 'midland', 'w29461262': 'beetham', 'w605806360': 'dsq', 'w647012954': 'dsq', 'w647012955': 'dsq', 'w605806361': 'dsq', 'w1301001892': 'viadux',
                   'w132090416': 'citytower', 'w353071410': 'cis', 'w143947389': 'angelsq', 'w102044719': 'justice', 'w96396472': 'urbis', 'w130040953': 'mcathedral', 'w4947738': 'cornex', 'w136038229': 'royalex', 'w29460499': 'rylands',
                   'w23112318': 'gmex', 'w114603870': 'kimpton', 'w193811663': 'bowl', 'w193811664': 'bowl', 'w193811665': 'bowl', 'w193811666': 'bowl', 'w351220227': 'stand', 'w351220229': 'stand', 'w351220231': 'stand', 'w351220232': 'stand',
                   'w1216848400': 'cooplive', 'w167790342': 'velodrome', 'w286457355': 'lowry', 'w187293587': 'iwm', 'w353455890': 'victoria', 'w137862338': 'shed', 'w137862300': 'shed', 'w137862320': 'shed'},
    'london': {}, 'bristol': {},
}
# real heights of the towers and landmarks (metres), where the open map has none or reads them low
TALL = {
    'liverpool': {'Royal Liver Building': 52, 'Cunard Building': 36, 'Port of Liverpool Building': 34, 'West Tower': 140, 'Beetham Tower': 90, 'Alexandra Tower': 88, 'The Lexington': 107, 'The Plaza': 65,
                  'Unity Residential': 86, 'Unity Commercial': 64, 'One Park West': 56, 'The Capital': 52, 'Hilton Liverpool City Centre': 42, 'The Queen Elizabeth II Law Courts': 45, 'The Shankly Hotel': 30, 'Municipal Buildings': 26,
                  'Royal Liverpool University Hospital': 48, 'Oriel Chambers': 21, 'Tower Building': 34, 'Martins Bank Building': 42, 'India Buildings': 45, 'Hotel Indigo': 24, 'Innside': 47, 'Graeme House': 30, 'Strand Plaza': 34, 'Beetham Plaza': 26,
                  'One Derby Square': 24, "Saint George's Hall": 28, 'The Adelphi': 34, 'Liverpool Lime Street Railway Station': 24, 'Saint Luke': 14, 'The Capital Building': 52, 'Titanic Hotel': 30, 'Tobacco Warehouse': 38, 'Radisson RED': 26, 'Britannia Adelphi Hotel': 32, 'Lewis\'s Building': 32, 'Albion House': 32},
    'manchester': {'Beetham Tower': 169, 'South Tower': 201, 'West Tower': 180, 'East Tower': 158, 'North Tower': 122, 'CIS Tower': 118, 'City Tower': 107, 'Arndale House': 90, 'Arndale Tower': 90, 'AXIS Tower': 93, 'Axis Tower': 93, 'Viadux': 136,
                   'Manchester Central Library': 27, 'Midland Hotel': 34, 'The Midland': 34, "One St Peter's Square": 62, "Two St Peter's Square": 54, 'Kimpton Clocktower Hotel': 36, 'Manchester Town Hall': 30, 'Manchester Cathedral': 18, 'The Royal Exchange': 32,
                   '101 Barbirolli Square': 30, '100 Barbirolli Square': 30, 'The Britannia Hotel': 34, 'Sunlight House': 42, 'Albert Hall': 22, 'Manchester Opera House': 20, 'Angel Gardens': 107, 'Colliers Yard': 159, 'Anaconda Cut': 131, 'The Edge': 44},
    'london': {}, 'bristol': {},
}
def pick(r, table):
    for p, v in table:
        if r < p: return v
        r -= p
    return table[-1][1]
def look(city, rec, t, h32, C):
    r = (h32(rec['oid'] + 'wall') % 1000) / 1000.0; f = rec['finish']; lv = rec['lv']; k = rec['cls']; old = k in (6, 7, 3) and lv <= 7
    if not f & 31:
        if city == 'liverpool':      # Portland and red sandstone round the Exchange and the waterfront, red-brown brick warehouses, brick terraces
            cx, cz = rec['poly'].centroid.x, rec['poly'].centroid.y; e, n = C['anchor'][0] + (cx - C['at'][0]) * .999677, C['anchor'][1] - (cz - C['at'][1]) * .999677
            core = (e - 334200) ** 2 + (n - 390500) ** 2 < 520 ** 2
            tab = [(.66, 1), (.12, 2), (.12, 3), (.10, 5)] if k in (1, 2, 4, 5) else [(.55, 2), (.30, 1), (.15, 8)] if k == 8 else \
                [(.50, 6), (.24, 1), (.10, 2), (.10, 5), (.06, 7)] if core and old else [(.42, 1), (.16, 2), (.14, 5), (.12, 6), (.10, 3), (.06, 7)] if old else [(.35, 0), (.25, 8), (.2, 7), (.2, 5)]
        elif city == 'london':       # Portland stone and glass in the middle, yellow stock brick everywhere, white stucco out west
            cx, cz = rec['poly'].centroid.x, rec['poly'].centroid.y; e, n = C['anchor'][0] + (cx - C['at'][0]) * .999677, C['anchor'][1] - (cz - C['at'][1]) * .999677
            west = e < 529400 and n < 181300; end_ = e > 533600; wharf = e > 536900
            tab = [(.62, 3), (.24, 5), (.14, 1)] if west and k in (1, 2, 4, 5, 9) else [(.66, 5), (.16, 1), (.10, 2), (.08, 3)] if k in (1, 2, 4, 5) else [(.45, 5), (.35, 2), (.20, 8)] if k == 8 else [(.7, 0), (.2, 8), (.1, 7)] if wharf else \
                [(.40, 5), (.22, 2), (.14, 1), (.12, 3), (.12, 7)] if end_ else [(.40, 6), (.22, 5), (.16, 1), (.12, 3), (.10, 7)] if old else [(.45, 0), (.25, 6), (.18, 7), (.12, 8)]
        elif city == 'bristol':      # painted render in every colour on the terraces, Bath and Pennant stone, red brick warehouses by the water
            tab = [(.58, 3), (.18, 6), (.16, 1), (.08, 4)] if k in (1, 2, 4, 5, 9) else [(.55, 1), (.25, 2), (.20, 8)] if k == 8 else [(.30, 6), (.30, 3), (.22, 1), (.10, 5), (.08, 7)] if old else [(.4, 0), (.25, 1), (.2, 7), (.15, 8)]
        else:                        # Manchester: red brick nearly everywhere, soot-dark mills and warehouses, glass towers
            tab = [(.86, 1), (.08, 2), (.06, 3)] if k in (1, 2, 4, 5) else [(.46, 1), (.34, 2), (.20, 8)] if k == 8 else [(.52, 1), (.20, 2), (.12, 6), (.08, 5), (.08, 7)] if old else [(.55, 0), (.30, 8), (.15, 7)]
        f |= pick(r, tab)
    if not f >> 5 and k in (1, 2, 9) : f |= 1 << 5      # Welsh slate on nearly every old roof in both
    rec['finish'] = f
    q = HAND[city].get(t.get('name', '')) or HAND[city].get(rec['oid'])
    if q: rec['landmark'] = True; rec['hand'] = q
