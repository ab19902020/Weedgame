#!/usr/bin/env python3
"""Loudness calibration of every game sound (v0.72): src/audioCal.json.

The sound banks come from many recordings made at very different levels (the four-cylinder engine bank is 4 dB louder
than the V8's, the wet-road loop 14 dB louder than the gravel loop, several one-shots peak over full scale). This
measures every cue the game plays, the way a mastering engineer would meter it, and works out the gain that brings it
to a common level within its family, so the levels written in audio.js mean the same thing for every sound of a kind:

  loops (engines, tyres, rain, wind, beds): the K-weighted level over the loop (as LUFS)
  one-shots (steps, doors, crashes, blasts): the loudest 100 ms, K-weighted (momentary-ish)

Levelling is relative, not to one global target: the variants of a cue (nine boot steps) are brought to their mean,
and the cues of a family (every car engine bank; every tyre and road loop; every ambient bed) to the family's mean.
So the balance between families that audio.js and its bus levels set is kept, and only the inconsistency inside a
family goes. An engine bank is moved as a whole (its loops keep their natural rise with the revs). The correction is
held to +-MAX_DB, so a near-silent recording isn't blown up into hiss. audio.js applies it as the cue plays
(Audio.calGain).

  python3 tools/audio/calibrate.py        # writes src/audioCal.json and prints the biggest corrections
"""
import json, os, subprocess
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SR = 48000
MAX_DB = 9.0
# K-weighting (ITU-R BS.1770): the high-pass at 38 Hz and the +4 dB shelf from about 1.7 kHz, as ffmpeg filters
KW = 'highpass=f=38:poles=2,treble=g=4:f=1681:t=s:w=0.7'
_pcm = {}


def pcm(path):
    if path not in _pcm:
        raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', os.path.join(ROOT, path), '-af', KW, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                             capture_output=True, check=True).stdout
        _pcm[path] = np.frombuffer(raw, np.float32)
    return _pcm[path]


def seg(path, start=0.0, length=None):
    a = pcm(path); i = int(start * SR); j = len(a) if length is None else min(len(a), i + max(1, int(length * SR)))
    return a[i:j]


def lufs(x): return -0.691 + 10 * np.log10(np.mean(x.astype(np.float64) ** 2) + 1e-12)


def peak100(x):
    w = int(0.1 * SR)
    if len(x) <= w: return lufs(x)
    p = np.convolve(x.astype(np.float64) ** 2, np.ones(w) / w, 'valid')
    return -0.691 + 10 * np.log10(p.max() + 1e-12)


def clampdb(x): return round(float(np.clip(x, -MAX_DB, MAX_DB)), 2)
J = lambda p: json.load(open(os.path.join(ROOT, p)))
ENGINES = [('v8', 'rangeroverCues', 'rangerover'), ('i4', 'inline4Cues', 'inline4'), ('sport4', 'sport4Cues', 'sport4'), ('v8s', 'v8sCues', 'v8s'),
           ('dirtbike', 'dirtbikeCues', 'dirtbike'), ('motorcycle', 'motorcycleCues', 'motorcycle')]
PACK_LOOPS = {'wetroad', 'gravel', 'gasstation', 'crowd'}
BERK_LOOPS = {'pedestrians', 'engine', 'Car_Engine_Loop', 'Car_Engine_Loop_2'}
FILE_LOOPS = {'room-tone', 'passing-engine', 'drone', 'fire'}


def measure():
    """every cue: (path in the output, [raw level of each option], loop?)"""
    R = {}
    def put(key, path, cues, is_loop):
        R[key] = ([(lufs if is_loop else peak100)(seg(path, c[0], c[1])) for c in cues], is_loop)
    sc = J('src/soundCues.json')
    for k, v in sc.items(): put(('berkshire', k), 'www/sfx/berkshire.ogg', v, k in BERK_LOOPS)
    wc = J('src/worldCues.json')
    for k, c in wc['loops'].items(): put(('world', 'loops', k), 'www/sfx/world.ogg', [c], True)
    for k, v in wc['shots'].items(): put(('world', 'shots', k), 'www/sfx/world.ogg', v, False)
    for k, c in wc.get('sustain', {}).items(): put(('world', 'sustain', k), 'www/sfx/world.ogg', [[c[2], c[3] - c[2]]], True)
    for k, c in J('src/fleetCues.json').items(): put(('fleet', k), 'www/sfx/fleet.ogg', [c], k in ('dieselIdle', 'railRoll', 'carCabin'))
    for k, c in J('src/streetCues.json').items():
        if k != 'ir': put(('street', k), 'www/sfx/street.ogg', [c], k == 'evWhine')
    fi = J('src/fishingCues.json')
    for k, c in fi['loops'].items(): put(('fishing', 'loops', k), 'www/sfx/fishing.ogg', [c], True)
    for k, v in fi['shots'].items(): put(('fishing', 'shots', k), 'www/sfx/fishing.ogg', v, False)
    put(('explosion', 'blasts'), 'www/sfx/explosion.ogg', J('src/explosionCues.json')['blasts'], False)
    for name, cues, file in ENGINES:
        for k, c in J(f'src/{cues}.json')['cues'].items():
            put(('engine:' + name, k), f'www/sfx/{file}.ogg', [c], k.startswith('r') and k[1:].isdigit())
    for n in sorted(os.listdir(os.path.join(ROOT, 'www/sfx/pack'))):
        if n.endswith('.ogg'): put(('pack', n[:-4]), f'www/sfx/pack/{n}', [[0, None]], n[:-4] in PACK_LOOPS)
    for n in ('garden-bird', 'room-tone', 'passing-engine', 'drone', 'fire'): put(('file', n), f'www/sfx/{n}.ogg', [[0, None]], n in FILE_LOOPS)
    return R


# families: cues levelled to each other (as groups); engine banks are a family of whole banks
FAMILIES = {
    'tyres': [('world', 'loops', k) for k in ('squeal', 'screech', 'road', 'scrape', 'gravel')] + [('pack', 'wetroad'), ('pack', 'gravel')],
    # (the ambient beds aren't levelled against each other: each bed's level in audio.js was set by ear against the
    # others, and the ambience as a whole is balanced by its bus)
    'trafficEngines': [('berkshire', 'engine'), ('file', 'passing-engine')],
    'steps': [('berkshire', k) for k in ('boots', 'grass', 'gravel', 'water', 'wood', 'metal', 'tile', 'run')],
    'hits': [('berkshire', 'punch'), ('berkshire', 'kick')],
    'impacts': [('world', 'shots', k) for k in ('lamp', 'clang', 'iron', 'can', 'wood', 'pole', 'tree', 'treefall', 'bin', 'thud', 'brick', 'glass', 'skid')] + [('pack', 'collision'), ('berkshire', 'crash')],
    'carShots': [('world', 'shots', k) for k in ('doorOpen', 'doorClose', 'handbrake', 'start', 'stop')] + [('pack', k) for k in ('door', 'handbrake', 'ignition', 'startfail', 'stall', 'rev', 'screech', 'coldstart', 'rev2', 'rev3', 'screech2')] ,
    'horns': [('world', 'sustain', 'horn'), ('pack', 'horn')],
    'passes': [('street', k) for k in ('passA', 'passB', 'passWet', 'passFast')],
    'signals': [('world', 'loops', k) for k in ('crossing', 'crossing2')],
}


def corrections(R):
    corr = {k: [0.0] * len(v[0]) for k, v in R.items()}
    # 1. the variants of every cue to their mean (in power)
    mean = lambda xs: 10 * np.log10(np.mean([10 ** (x / 10) for x in xs]))
    gmean = {}
    for k, (lv, _) in R.items():
        m = mean(lv); gmean[k] = m
        for i, x in enumerate(lv): corr[k][i] += m - x
    # 2. the cues of a family to the family's mean
    for fam, keys in FAMILIES.items():
        keys = [k for k in keys if k in R]; m = mean([gmean[k] for k in keys])
        for k in keys: corr[k] = [c + m - gmean[k] for c in corr[k]]
    # 3. the car engine banks (and, separately, the two motorbikes) as whole banks: their rpm loops keep their rise
    for group in (('v8', 'i4', 'sport4', 'v8s'), ('dirtbike', 'motorcycle')):
        bm = {}
        for name in group:
            loops = [k for k in R if k[0] == 'engine:' + name and R[k][1]]
            bm[name] = mean([R[k][0][0] for k in loops])
            for k in loops: corr[k] = [0.0]
        m = mean(list(bm.values()))
        for name in group:
            for k in R:
                if k[0] == 'engine:' + name and R[k][1]: corr[k] = [m - bm[name]]
    return corr


def main():
    R = measure(); C = corrections(R)
    out = {'_max': MAX_DB}
    for k, v in C.items():
        d = out
        for part in k[:-1]: d = d.setdefault(part, {})
        v = [clampdb(x) for x in v]
        d[k[-1]] = v if len(v) > 1 or k[0] in ('berkshire',) or k[-1] in ('shots',) or (len(k) == 3 and k[1] == 'shots') or k == ('explosion', 'blasts') else v[0]
    json.dump(out, open(os.path.join(ROOT, 'src/audioCal.json'), 'w'), separators=(',', ':'))
    flat = sorted(((k, i, c) for k, v in C.items() for i, c in enumerate(v)), key=lambda a: -abs(a[2]))
    print(sum(len(v) for v in C.values()), 'cues calibrated; biggest corrections (dB):')
    for k, i, c in flat[:20]: print(f'  {clampdb(c):+6.1f}  {".".join(k)}[{i}]')


if __name__ == '__main__':
    main()
