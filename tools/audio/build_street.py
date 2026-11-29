"""The street bank (www/sfx/street.ogg + src/streetCues.json, src/audio.js): cars passing you, an electric car's
motor, and the acoustic of a street to put everything in.

  passA-D  real pass-bys, trimmed round the moment the car is level with the microphone (cue: start, length and
           where in it that moment falls), so the game can line it up with a car passing you
  evWhine  an electric car's motor and inverter whine under acceleration, looped (pitched with the speed)
  ir       an impulse response recorded among five-storey residential buildings: the game's reverb (a send from
           everything outdoors through a convolver), so a shot, a horn or an engine rings off the houses

Sources (Freesound, CC0 1.0; www/sfx/CREDITS.txt):
  171447 "Car passing by.wav" by hinzebeat; 465397 "One car passing by" by JPBILLINGSLEYJR;
  462862 "Passing Car (Wet road)" by Breviceps; 152660 "Car Acceleration Drive By.wav" by alexftw123;
  761685 "Acceleration of an electric car" by justVova;
  816877 "IR_Residential Area.5-Storey Residential Buildings 2_EM" by newlocknew

  python3 tools/audio/build_street.py <raw dir> www/sfx/street.ogg src/streetCues.json
"""
import sys, os, json, subprocess, tempfile
import numpy as np

SR = 44100


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def env_peak(x, w=0.05):
    n = int(w * SR); e = np.array([np.sqrt(np.mean(x[i:i + n] ** 2)) for i in range(0, len(x) - n, n)])
    return int(np.argmax(e)) * n + n // 2


def fade(x, i=0.02, o=0.25):
    n, m = int(i * SR), int(o * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x


def main(raw, out_ogg, out_json):
    get = lambda s: load(os.path.join(raw, f'{s}.mp3'))
    parts, cues, pos = [], {}, 0.0
    gap = np.zeros(int(0.05 * SR), dtype=np.float32)
    def add(name, x, extra=None):
        nonlocal pos
        cues[name] = [round(pos, 5), round(len(x) / SR, 5)] + (extra or [])
        parts.extend([x.astype(np.float32), gap]); pos += (len(x) + len(gap)) / SR
    # pass-bys: 2.2 s before the car is level, 2.8 s after; levels matched at the peak
    for name, sid in [('passA', 171447), ('passB', 465397), ('passWet', 462862), ('passFast', 152660)]:
        x = get(sid); p = env_peak(x)
        a = max(0, p - int(2.2 * SR)); b = min(len(x), p + int(2.8 * SR)); y = fade(x[a:b].copy(), 0.3, 0.6)
        y = y / (np.max(np.abs(y)) + 1e-9) * 0.9
        add(name, y, [round((p - a) / SR, 4)])
    # the motor whine: a steady stretch under acceleration, crossfaded into a loop
    x = get(761685); a, L, X = int(1.4 * SR), int(1.6 * SR), int(0.12 * SR)
    body = x[a:a + L].copy(); tail = x[a + L:a + L + X]; k = np.linspace(0, np.pi / 2, X)
    body[:X] = body[:X] * np.sin(k) + tail * np.cos(k)
    body = body / (np.sqrt(np.mean(body ** 2)) + 1e-9) * 0.16
    pad = int(0.04 * SR); cues['evWhine'] = [round(pos + pad / SR, 6), round(L / SR, 6)]
    parts.extend([body[-pad:], body, body[:pad], gap]); pos += (L + 2 * pad + len(gap)) / SR
    # the street's acoustic: the impulse response, trimmed where it has died away
    ir = get(816877); st = int(np.argmax(np.abs(ir[:int(0.2 * SR)])))
    ir = ir[st:st + int(2.2 * SR)].copy(); ir = fade(ir, 0.0005, 0.4); ir = ir / (np.max(np.abs(ir)) + 1e-9) * 0.9
    add('ir', ir)
    y = np.concatenate(parts)
    with tempfile.NamedTemporaryFile(suffix='.f32') as f:
        f.write(y.astype(np.float32).tobytes()); f.flush()
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', f.name, '-c:a', 'libvorbis', '-q:a', '4', out_ogg], check=True)
    json.dump(cues, open(out_json, 'w'), indent=1)
    print('wrote', out_ogg, f'{os.path.getsize(out_ogg) / 1024:.0f} KB', json.dumps(cues))


if __name__ == '__main__':
    main(*sys.argv[1:4])
