"""The gun bank (www/sfx/gunbank.ogg + src/gunCues.json), for src/combat.js (v1.2.5).

Every weapon gets its own real firearm recordings, several takes each so no two shots in a row are the same, cut from
Freesound (CC0 1.0, www/sfx/CREDITS.txt). Each take is cut to start right on its transient (1.5 ms of lead-in, no
dead air before the bang, so the report lands on the frame the muzzle flashes), keeps its own natural tail (the
crack off the trees and buildings), and is faded out at the end. Takes of one weapon are evened out to each other
by the loudness of their first 200 ms (the punch, all to -11 dB less the family's offset, the peaks of a take brought up rounded off); the game sets each weapon's level (weaponsData.js).

Also: brass casings bouncing on concrete and spent shotgun shells (played as each casing lands, fx.js), rounds
ricocheting and striking metal.

  python3 tools/audio/build_guns.py <raw dir> www/sfx/gunbank.ogg src/gunCues.json
Sources (Freesound, CC0 1.0), by sound id:
  serøutōnin--deprivəd: 855652 Glock (3 shots), 883069 9mm, 883068 1911 (5 shots), 855841/855842/855843 AK-47,
    881733/882374 M16, 855654/855655 automatic rifle, 883066/883067 M1 Garand, 882375 SPAS-12, 855656 suppressed pistol
  15072041: 828786 Glock 19X, 693855 FN FNX .45 suppressed     71257: 740120 silenced SMG burst
  653402: 252063 uzi_fire      15468302: 773873 shotgun      2524442: 675673 western shotgun blasts
  181941: 249298 RPG launcher (3 shots)      16571147: 812210/812211 Kalashnikov (indoor)
  3278936: 210102 brass casings on concrete      6493174: 620929 shotgun shells bouncing
  15696: 30932 ricochets      4657534: 267893 bullet hitting metal      3223478: 399550 bullets hitting a car
"""
import sys, os, json, subprocess, tempfile
import numpy as np

SR = 44100

# name: [(source id, roughly where the take starts s, length s)]
CUES = {
    'pistol': [('855652', 0.06, 1.2), ('855652', 1.6, 1.2), ('855652', 3.17, 1.3), ('883069', 0.0, 0.95), ('828786', 0.0, 1.35)],
    'heavy': [('883068', 0.0, 1.5), ('883068', 1.62, 1.5), ('883068', 3.58, 1.6), ('883068', 5.8, 1.6), ('883068', 8.02, 1.5)],
    'uzi': [('252063', 0.42, 0.2), ('252063', 0.63, 0.48), ('855654', 0.0, 0.75)],
    'smg': [('855656', 0.04, 0.5), ('693855', 0.0, 0.22), ('740120', 0.0, 0.13), ('740120', 0.13, 0.13), ('740120', 0.27, 0.17)],
    'shotgun': [('882375', 0.0, 1.5), ('773873', 0.0, 1.15)],
    'sawnoff': [('675673', 2.17, 1.6), ('675673', 6.49, 1.4), ('675673', 9.51, 1.5)],
    'ak': [('855841', 0.0, 1.15), ('855842', 0.0, 1.5), ('855843', 0.0, 2.2)],
    'akIn': [('812210', 0.0, 2.3), ('812211', 0.0, 2.3)],
    'carbine': [('881733', 0.0, 1.38), ('882374', 0.0, 1.5), ('855655', 0.0, 1.6)],
    'sniper': [('883066', 0.0, 3.1), ('883067', 0.0, 2.2)],
    'rpg': [('249298', 0.09, 3.6), ('249298', 3.94, 3.6), ('249298', 7.85, 3.4)],
    'brass': [('210102', 0.05, 0.35), ('210102', 2.31, 0.2), ('210102', 4.08, 0.5), ('210102', 5.43, 0.3), ('210102', 7.6, 0.35), ('210102', 9.91, 0.25), ('210102', 10.17, 0.25), ('210102', 10.41, 0.3)],
    'shell': [('620929', 0.05, 0.25), ('620929', 0.33, 0.18), ('620929', 0.51, 0.3)],
    'ricochet': [('30932', 0.52, 0.4), ('30932', 0.97, 0.6), ('30932', 1.6, 0.7)],
    'hitMetal': [('267893', 0.23, 0.7), ('399550', 0.1, 0.9)],
}
# (the punch of each family relative to the loudest: the casings and the strikes sit under the shots)
FAMILY_DB = {'brass': -16, 'shell': -14, 'ricochet': -9, 'hitMetal': -5, 'smg': -5}


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def cut(x, t, length):
    """the take from its transient: the first sample over a quarter of the take's peak, 1.5 ms before it"""
    a = max(0, int((t - 0.03) * SR)); w = x[a:a + int(0.45 * SR)]
    pk = np.max(np.abs(w)) + 1e-9
    i = a + int(np.argmax(np.abs(w) > pk * 0.25)) - int(0.0015 * SR)
    i = max(0, i)
    y = x[i:i + int(length * SR)].copy()
    n = len(y); f = int(min(0.25 * n, 0.3 * SR))
    y[-f:] *= np.cos(np.linspace(0, np.pi / 2, f)) ** 2                     # (fade out the last quarter, at most 0.3 s)
    y[:16] *= np.linspace(0, 1, 16)
    return y, i / SR


def main(raw, out_ogg, out_json):
    files = {f.split('_')[0]: os.path.join(raw, f) for f in os.listdir(raw)}
    src = {}
    get = lambda s: src.setdefault(s, load(files[s]))
    parts, cues, pos = [], {}, 0.0
    gap = np.zeros(int(0.05 * SR), dtype=np.float32)
    for name, takes in CUES.items():
        cut_takes = []
        for s, t, ln in takes:
            y, at = cut(get(s), t, ln)
            y = y / (np.max(np.abs(y)) + 1e-9) * 0.89
            cut_takes.append((y, s, at))
        punch = [np.sqrt(np.mean(y[:int(0.2 * SR)] ** 2)) for y, _, _ in cut_takes]
        lo = 10 ** (-11 / 20); fam = 10 ** (FAMILY_DB.get(name, 0) / 20)   # (every take's punch to -11 dB, then its family's offset)
        cues[name] = []
        for (y, s, at), p in zip(cut_takes, punch):
            # (each take to the family's middle punch; a quiet take brought up has its peaks rounded off, as a
            # limiter would, rather than clipping)
            y = y * (lo / p)
            y = np.where(np.abs(y) > 0.7, np.sign(y) * (0.7 + 0.25 * np.tanh((np.abs(y) - 0.7) / 0.25)), y) * fam
            cues[name].append([round(pos, 5), round(len(y) / SR, 5)])
            parts += [y, gap]; pos += (len(y) + len(gap)) / SR
            print(f'{name:9} {s} at {at:6.3f} s  {len(y) / SR:.2f} s  punch {20 * np.log10(p):.1f} dB')
    y = np.concatenate(parts)
    with tempfile.NamedTemporaryFile(suffix='.f32') as f:
        f.write(y.astype(np.float32).tobytes()); f.flush()
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', f.name, '-c:a', 'libvorbis', '-q:a', '6', out_ogg], check=True)
    json.dump(cues, open(out_json, 'w'), indent=1)
    print('wrote', out_ogg, f'{os.path.getsize(out_ogg) / 1024:.0f} KB', f'{pos:.1f} s', out_json)


if __name__ == '__main__':
    main(*sys.argv[1:4])
