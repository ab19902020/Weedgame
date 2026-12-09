"""Sonning House materials, shared by model.py and preview.py."""
# materials: (base colour, metallic, roughness, emission colour, emission strength, texture, tile metres (u, v))

SPEC = {
    'lawn':     ((1, 1, 1), 0, .95, None, 0, 'lawn.jpg', (6, 6)),
    'gravel':   ((1, 1, 1), 0, .9, None, 0, 'gravel.jpg', (3, 3)),
    'setts':    ((1, 1, 1), 0, .7, None, 0, 'setts.jpg', (2.4, 2.4)),
    'portland': ((1, 1, 1), 0, .8, None, 0, 'portland.jpg', (2.4, 1.6)),
    'travertine': ((1, 1, 1), 0, .5, None, 0, 'travertine.jpg', (2.4, 2.4)),
    'render':   ((1, 1, 1), 0, .9, None, 0, 'render.jpg', (3, 3)),
    'oak':      ((1, 1, 1), 0, .45, None, 0, 'oak.jpg', (2.2, 1.1)),
    'walnut':   ((1, 1, 1), 0, .4, None, 0, 'walnut.jpg', (1.6, 1.0)),
    'marble':   ((1, 1, 1), 0, .2, None, 0, 'marble.jpg', (1.6, 1.6)),
    'nero':     ((1, 1, 1), 0, .18, None, 0, 'nero.jpg', (1.4, 1.4)),
    'mosaic':   ((1, 1, 1), 0, .25, None, 0, 'mosaic.jpg', (1.2, 1.2)),
    'concrete': ((1, 1, 1), 0, .35, None, 0, 'concrete.jpg', (4, 4)),
    'slats':    ((1, 1, 1), 0, .6, None, 0, 'slats.jpg', (1.2, 1.2)),
    'cedar':    ((1, 1, 1), 0, .8, None, 0, 'cedar.jpg', (1.5, 1.5)),
    'wool':     ((1, 1, 1), 0, .95, None, 0, 'wool.jpg', (.8, .8)),
    'linen':    ((1, 1, 1), 0, .9, None, 0, 'linen.jpg', (.6, .6)),
    'zinc':     ((1, 1, 1), .6, .45, None, 0, 'zinc.jpg', (2, 2)),
    'soil':     ((1, 1, 1), 0, 1, None, 0, 'soil.jpg', (2, 2)),
    'bronze':   ((.27, .19, .12), 1, .35, None, 0, None, None),
    'brass':    ((.78, .58, .3), 1, .25, None, 0, None, None),
    'steel':    ((.6, .62, .64), 1, .3, None, 0, None, None),
    'black':    ((.025, .025, .028), .3, .4, None, 0, None, None),
    'iron':     ((.04, .04, .045), .7, .5, None, 0, None, None),
    'white':    ((.86, .85, .82), 0, .5, None, 0, None, None),
    'plaster':  ((.9, .88, .84), 0, .9, None, 0, None, None),
    'greige':   ((.62, .58, .52), 0, .85, None, 0, None, None),
    'charcoal': ((.11, .11, .12), 0, .8, None, 0, None, None),
    'navy':     ((.05, .08, .15), 0, .8, None, 0, None, None),
    'velvet':   ((.13, .22, .2), 0, .85, None, 0, None, None),
    'blush':    ((.62, .42, .38), 0, .85, None, 0, None, None),
    'leather':  ((.24, .13, .07), 0, .45, None, 0, None, None),
    'cream':    ((.82, .77, .66), 0, .8, None, 0, None, None),
    'rubber':   ((.06, .06, .065), 0, .9, None, 0, None, None),
    'glass':    ((.55, .66, .68), 0, .04, None, 0, None, None),
    'mirror':   ((.8, .82, .84), 1, .03, None, 0, None, None),
    'water':    ((.2, .62, .72), 0, .03, (.12, .55, .7), .5, None, None),
    'leaf':     ((.1, .24, .08), 0, .7, None, 0, None, None),
    'leaf2':    ((.16, .3, .1), 0, .7, None, 0, None, None),
    'grass':    ((.42, .44, .22), 0, .85, None, 0, None, None),         # (v1.6.9) ornamental grasses, straw-green
    'spray':    ((.85, .93, .97), 0, .05, (.6, .8, .9), .25, None, None),   # (v1.6.9) the fountain's jets
    'redpaint': ((.55, .04, .04), .3, .3, None, 0, None, None),        # (v1.6.9) the garage's tool chests
    'leaf3':    ((.24, .36, .12), 0, .7, None, 0, None, None),          # (v1.6.9) sunlit leaves, for the crowns' tops
    'olivel':   ((.36, .42, .3), 0, .55, None, 0, None, None),         # (v1.7.0) an olive's silvery leaves
    'resin':    ((1, 1, 1), 0, .15, None, 0, 'resin.jpg', (2.4, 2.4)),      # (v1.7.0) the garage floor
    'baypaint': ((.36, .37, .39), 0, .2, None, 0, None, None),
    'yew':      ((.05, .14, .05), 0, .8, None, 0, 'yewleaf.jpg', (.7, .7)),    # (v1.7.0) leafy, not plastic
    'box':      ((.09, .2, .07), 0, .8, None, 0, 'boxleaf.jpg', (.5, .5)),
    'bark':     ((.2, .16, .12), 0, .95, None, 0, None, None),
    'birch':    ((.82, .8, .76), 0, .8, None, 0, None, None),
    'lavender': ((.42, .34, .66), 0, .8, None, 0, None, None),
    'rose':     ((.78, .2, .3), 0, .7, None, 0, None, None),
    'blossom':  ((.95, .93, .9), 0, .7, None, 0, None, None),
    'hydrangea': ((.5, .62, .9), 0, .7, None, 0, None, None),
    'terracotta': ((.55, .3, .2), 0, .9, None, 0, None, None),
    'lane':     ((.03, .07, .2), 0, .25, None, 0, None, None),          # the pool's dark-blue lane tiles
    'paint':    ((.9, .9, .88), 0, .6, None, 0, None, None),            # the helipad's markings
    'paintY':   ((.95, .72, .08), 0, .6, None, 0, None, None),
    'sock':     ((.98, .38, .06), 0, .8, None, 0, None, None),          # the windsock
    'padlight': ((.4, 1, .5), 0, .4, (.3, 1, .45), 7, None, None),     # the helipad's edge lights
    # light: the game draws these lit from within (and the bake takes them as lamps)
    'lamp':     ((1, .86, .66), 0, .5, (1, .82, .6), 8, None, None),
    'glow':     ((1, .9, .75), 0, .5, (1, .88, .7), 3, None, None),
    'cove':     ((1, .85, .65), 0, .5, (1, .8, .58), 5, None, None),
    'poolglow': ((.4, .9, 1), 0, .5, (.3, .85, 1), 6, None, None),
    'fire':     ((1, .5, .15), 0, .5, (1, .45, .12), 10, None, None),
    'screen':   ((.15, .2, .3), 0, .1, (.5, .6, .8), 2.5, None, None),
    'stars':    ((1, .95, .85), 0, .5, (1, .95, .85), 12, None, None),
    'sign':     ((1, .9, .7), 0, .5, (1, .85, .6), 4, None, None),
}
# (v1.7.7) the car gallery under the lawn
SPEC.update({
    'epoxy':    ((1, 1, 1), 0, .12, None, 0, 'epoxy.jpg', (3, 3)),            # the pale poured floor
    'formwork': ((1, 1, 1), 0, .75, None, 0, 'formwork.jpg', (2.4, 1.2)),     # pale board-formed concrete
    'timber':   ((1, 1, 1), 0, .55, None, 0, 'timber.jpg', (.6, 2.4)),        # pale oak: the slats and baffles
    'tread':    ((1, 1, 1), .8, .35, None, 0, 'tread.jpg', (1.2, 1.2)),       # the turntable's plate
    'skylight': ((1, .97, .92), 0, .5, (1, .96, .9), 5, None, None),          # the oculi's lit tops
})
for i in range(3): SPEC[f'gart{i}'] = ((1, 1, 1), 0, .6, None, 0, f'gart{i}.jpg', None)
for i in range(4): SPEC[f'art{i}'] = ((1, 1, 1), 0, .7, None, 0, f'art{i}.jpg', None)
TRANSPARENT = {'glass': .25, 'water': .72, 'spray': .45}
