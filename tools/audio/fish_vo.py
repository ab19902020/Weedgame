#!/usr/bin/env python3
"""Voice lines from Fish Audio (v0.69): every recorded line in the game, made with Fish Audio's text-to-speech
(model s2.1-pro-free) from a manifest, then levelled, trimmed and given a lip-sync track.

  python3 tools/audio/fish_vo.py chapter1      # the Chapter 1 opening (www/data/vo/chapter1_opening.json)
  python3 tools/audio/fish_vo.py radio         # United Road FM's presenter (www/data/vo/radio_dj.json)
  python3 tools/audio/fish_vo.py barks         # people in the street, the police (www/data/vo/barks.json)
  add --force to make lines again that already exist, --only ID[,ID] for some lines

The key: Authorization: Bearer $FISH_API_KEY (or a proxy that adds it). Each line's text goes to the API with its
delivery as an S2 expression tag in square brackets at the front ("[flustered, cheerful] Coming, Brian!"), which
steers the performance without being spoken; tags inside the text ([laughs], [sighs], [whispers]) work the same.
Afterwards each file is: trimmed of silence, loudness-matched (EBU R128, -16 LUFS; the police radio band-passed and
lightly crushed), saved as mono 64 kb/s MP3, and measured for lip sync: the mouth opening 25 times a second, from the
speech band's level, one digit (0 shut .. 9 wide) a frame, in <outDir>/lipsync.json. <outDir>/index.json lists the
lines there are (vo.js plays a line's recording only when it's listed).
"""
import json, os, subprocess, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
API = 'https://api.fish.audio/v1/tts'
MODEL = 's2.1-pro-free'
KEY = os.environ.get('FISH_API_KEY', 'proxy-injected')

# the cast's voices (Fish Audio voice-library models, chosen for the accents in the script's profiles)
VOICES = {
    'DEZ': '2dce723ccdb24788a6b982cac31f0ff1',      # young, cheeky South-East / Cockney
    'KEZ': 'fa0e8bf1078d4e86bc86f18a2f32bb41',      # young urban London (MLE)
    'BRIAN': '12b9cf3b5adf4071a123c19cba476437',    # gritty middle-aged Cockney
    'SMUDGE': 'd33bd87d47a04c2eada3c5438047e32d',   # deep, calm, low
    'POLICE': '3a0ee8957c9340b1bdeea180d72692a4',   # clear, procedural
    'R1': 'bebd3797a58b4b3d9934bf86776b7d2b',       # a friendly woman
    'R2': '704c5fae399d423ab34cddfef5730b6f',       # a young man
    'R3': '7c071b6011834577bd104f3ee8127011',       # an older woman
    'R4': '8edb4df634734ed9aaf6eedb96f50879',       # an older man
    'R5': 'c6c73aec89ea4058811fa2d48240eaf3',       # Jase: a young man, street
    'R6': '6d5bb0acab55498783ab00bacef0c700',       # a young woman
    'DJ': 'ad23ebb32d354adb86ce1cdeac331292',       # United Road FM's presenter: bright, quick
    # people in the street
    'M1': '704c5fae399d423ab34cddfef5730b6f', 'M2': 'a458fc6851c740308317659373976025', 'M3': '8edb4df634734ed9aaf6eedb96f50879',
    'M4': 'c6c73aec89ea4058811fa2d48240eaf3', 'M5': 'b5106807aff24e78b870598961af8e93',
    'F1': '6d5bb0acab55498783ab00bacef0c700', 'F2': 'bebd3797a58b4b3d9934bf86776b7d2b', 'F3': '7c071b6011834577bd104f3ee8127011',
}


def tts(text, ref, out, temp=0.75):
    body = json.dumps({'text': text, 'reference_id': ref, 'format': 'mp3', 'mp3_bitrate': 128, 'normalize': True,
                       'temperature': temp, 'top_p': 0.8, 'latency': 'normal'}).encode()
    for a in range(5):
        try:
            r = urllib.request.Request(API, data=body, headers={'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json', 'model': MODEL})
            d = urllib.request.urlopen(r, timeout=180).read()
            if len(d) > 2000: open(out, 'wb').write(d); return True
        except Exception as e:
            print('  retry', os.path.basename(out), e, file=sys.stderr); time.sleep(4 * (a + 1))
    return False


def finish(raw, out, fx):
    """trim, level, effects, mono 64 kb/s"""
    chain = ['silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05',
             'areverse', 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12', 'areverse']
    if fx == 'radio':
        chain += ['highpass=f=420', 'lowpass=f=3200', 'acompressor=threshold=-20dB:ratio=6:attack=5:release=60', 'volume=2.2', 'alimiter=limit=0.8']
    if fx == 'phone':
        chain += ['highpass=f=280', 'lowpass=f=3800']
    chain += ['loudnorm=I=-16:TP=-1.5:LRA=9']
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', raw, '-af', ','.join(chain), '-ar', '44100', '-ac', '1', '-b:a', '64k', out], check=True)


def lipsync(path, fps=25):
    import numpy as np
    pcm = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-af', 'highpass=f=250,lowpass=f=3500', '-ar', '8000', '-ac', '1', '-f', 's16le', '-'],
                         capture_output=True, check=True).stdout
    a = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768
    hop = 8000 // fps; n = max(1, len(a) // hop)
    rms = np.array([np.sqrt(np.mean(a[i * hop:(i + 1) * hop] ** 2) + 1e-9) for i in range(n)])
    db = 20 * np.log10(rms); top = np.percentile(db, 95)
    v = np.clip((db - (top - 30)) / 30, 0, 1) ** 1.4          # 30 dB of range under the loud parts
    # a mouth can't snap: open fast, close a touch slower
    s, o = 0.0, []
    for x in v: s = s + (x - s) * (0.75 if x > s else 0.5); o.append(s)
    return ''.join(str(min(9, int(round(x * 9)))) for x in o)


def manifest(which):
    if which == 'chapter1':
        d = json.load(open(os.path.join(ROOT, 'www/data/vo/chapter1_opening.json')))
        out = []
        for l in d['lines']:
            tag = l.get('tag') or l.get('delivery') or ''
            fx = 'radio' if l['speaker'] == 'POLICE' and 'loudhailer' not in tag else None
            out.append({'id': l['id'], 'voice': l['speaker'], 'text': (f'[{tag}] ' if tag else '') + l.get('say', l['text']), 'fx': fx})
        return 'www/audio/vo', out
    d = json.load(open(os.path.join(ROOT, f'www/data/vo/{"radio_dj" if which == "radio" else which}.json')))
    return d['outDir'], [{'id': l['id'], 'voice': l['voice'], 'text': (f"[{l['tag']}] " if l.get('tag') else '') + l['text'], 'fx': l.get('fx')} for l in d['lines']]


def main():
    args = sys.argv[1:]; which = args[0]; force = '--force' in args
    only = set(args[args.index('--only') + 1].split(',')) if '--only' in args else None
    outDir, lines = manifest(which)
    od = os.path.join(ROOT, outDir); tmp = os.path.join(od, '.raw'); os.makedirs(tmp, exist_ok=True)
    todo = [l for l in lines if (only is None or l['id'] in only) and (force or not os.path.exists(os.path.join(od, l['id'] + '.mp3')))]
    print(which, len(lines), 'lines,', len(todo), 'to make')

    def one(l):
        raw = os.path.join(tmp, l['id'] + '.mp3')
        if not tts(l['text'], VOICES[l['voice']], raw): print('FAILED', l['id']); return
        finish(raw, os.path.join(od, l['id'] + '.mp3'), l.get('fx')); os.remove(raw); print(' ', l['id'])
    with ThreadPoolExecutor(6) as ex: list(ex.map(one, todo))
    try: os.rmdir(tmp)
    except OSError: pass
    have = sorted(f[:-4] for f in os.listdir(od) if f.endswith('.mp3'))
    ids = [l['id'] for l in lines if l['id'] in have]
    json.dump(ids, open(os.path.join(od, 'index.json'), 'w'))
    lp = os.path.join(od, 'lipsync.json')
    L = json.load(open(lp)) if os.path.exists(lp) and not force else {}
    for i in ids:
        if i not in L or (only is None or i in only) and i in {l['id'] for l in todo}: L[i] = lipsync(os.path.join(od, i + '.mp3'))
    json.dump({k: L[k] for k in ids}, open(lp, 'w'), separators=(',', ':'))
    print('done:', len(ids), 'recordings in', outDir)


if __name__ == '__main__':
    main()
