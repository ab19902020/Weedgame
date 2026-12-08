#!/usr/bin/env python3
"""Voice lines from Fish Audio (v0.69): every recorded line in the game, made with Fish Audio's text-to-speech
(model s2.1-pro-free) from a manifest, then levelled, trimmed and given a lip-sync track.

  python3 tools/audio/fish_vo.py radio         # United Road FM's presenter (www/data/vo/radio_dj.json)
  python3 tools/audio/fish_vo.py barks         # people in the street, the police (www/data/vo/barks.json)
  python3 tools/audio/fish_vo.py news          # Green County News: bulletins, crime desk (www/data/vo/news.json)
  python3 tools/audio/fish_vo.py cal           # Cal's own lines in free roam (www/data/vo/cal.json)
  python3 tools/audio/fish_vo.py ep1           # Episode 1, "Cuz": the call, the chase, the boot, the drive home (www/data/vo/ep1.json)
  python3 tools/audio/fish_vo.py history       # Talking History's episodes (www/data/vo/history.json -> www/radio/history)
  python3 tools/audio/fish_vo.py shart_dj      # Shart Berkshire's presenters, Kev and Tash (www/data/vo/shart_dj.json)
  python3 tools/audio/fish_vo.py blc           # BLC Berkshire's talk show (tools/audio/scripts/blc_ep*.py -> www/radio/blc)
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
    # (v0.72) more of them: a young Englishman, an older Scot, a Scottish woman, an Irish woman, a Northern woman
    'M6': '08b4100b4c3747fe84ed8b57d26a95ba', 'M7': '18906fd799f542e588f2212f0fd863d0',
    'F4': '7953996f0a7b49d8b1d1877d715f22bb', 'F5': '29509e20f1a14a8698ffb42134fc944d', 'F6': '7c578481c20447d988ef91b2bd3fef56',
    # (v0.72) the talk radio: Green County News's anchor and crime reporter, Talking History's host
    # (v0.93) Cal Ward, the playable brother: a young London street (MLE) voice
    'CAL': 'fa0e8bf1078d4e86bc86f18a2f32bb41',
    # (v1.7.5) Episode 1: Ollie, Cal's cousin (a young London roadman, scared), and the two men who took him
    'OLLIE': 'c6c73aec89ea4058811fa2d48240eaf3', 'GOON1': '12b9cf3b5adf4071a123c19cba476437', 'GOON2': 'd33bd87d47a04c2eada3c5438047e32d',
    # (v0.99.4) Shart Berkshire's breakfast pair
    'KEV': '3a53a827d801434cb1505de0121b8e01', 'TASH': 'a30df91a10b346b9bcb2512010d2cb44',
    'ANCHOR': '8e56534cac26482d8ed5d5438ebb7b94', 'CRIME': '3d6726fccf56495a985bd0ce3686509e', 'HISTORY': '1c591f7947194c7da9f0fc76ea924bc0',
}


def tts(text, ref, out, temp=0.75, model=None):
    body = json.dumps({'text': text, 'reference_id': ref, 'format': 'mp3', 'mp3_bitrate': 128, 'normalize': True,
                       'temperature': temp, 'top_p': 0.8, 'latency': 'normal'}).encode()
    for a in range(5):
        try:
            r = urllib.request.Request(API, data=body, headers={'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json', 'model': model or MODEL})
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
    if fx == 'call':   # (v1.7.5) a mobile call: a narrow band, a touch of compression and crunch
        chain += ['highpass=f=320', 'lowpass=f=3400', 'acompressor=threshold=-24dB:ratio=5:attack=4:release=70', 'acrusher=bits=11:mix=0.25']
    if fx == 'boot':   # (v1.7.5) shouted from inside a closed car boot: muffled, boxy
        chain += ['lowpass=f=900', 'aecho=0.6:0.4:9:0.35', 'volume=0.8']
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
    d = json.load(open(os.path.join(ROOT, f'www/data/vo/{"radio_dj" if which == "radio" else which}.json')))
    return d['outDir'], [{'id': l['id'], 'voice': l['voice'], 'text': (f"[{l['tag']}] " if l.get('tag') else '') + l['text'], 'fx': l.get('fx')} for l in d['lines']], d.get('model')


def history(force, only):
    """Talking History: each episode spoken a paragraph at a time, joined with a pause, levelled as one programme"""
    d = json.load(open(os.path.join(ROOT, 'www/data/vo/history.json')))
    od = os.path.join(ROOT, d['outDir']); tmp = os.path.join(od, '.raw'); os.makedirs(tmp, exist_ok=True)
    gap = os.path.join(tmp, 'gap.wav')
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', '0.7', gap], check=True)
    for ep in d['episodes']:
        out = os.path.join(od, ep['id'] + '.mp3')
        if (only and ep['id'] not in only) or (os.path.exists(out) and not force): continue
        parts = [os.path.join(tmp, f"{ep['id']}_{i:02d}") for i in range(len(ep['paragraphs']))]
        def one(a):
            i, text = a; raw = parts[i] + '.mp3'
            if not tts(text, VOICES[d['voice']], raw, temp=0.7, model=d.get('model')): raise SystemExit('FAILED ' + ep['id'] + ' paragraph ' + str(i))
            # each paragraph trimmed and brought to one level before they're joined
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', raw, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse,loudnorm=I=-16:TP=-1.5:LRA=9',
                            '-ar', '44100', '-ac', '1', parts[i] + '.wav'], check=True); os.remove(raw)
        with ThreadPoolExecutor(4) as ex: list(ex.map(one, enumerate(ep['paragraphs'])))
        lst = os.path.join(tmp, ep['id'] + '.txt')
        open(lst, 'w').write(''.join(f"file '{p}.wav'\nfile '{gap}'\n" for p in parts))
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=9', '-ar', '44100', '-ac', '1', '-b:a', '64k',
                        '-metadata', 'title=' + ep['title'], '-metadata', 'artist=' + d['show'] + ' with ' + d['host'], out], check=True)
        for p in parts: os.remove(p + '.wav')
        os.remove(lst); print(' ', ep['id'], ep['title'])
    os.remove(gap)
    try: os.rmdir(tmp)
    except OSError: pass


def sting(path):
    """BLC's jingle: a bright three-note chime over a short swell, made here (no samples)"""
    notes = [(0.0, 659.25), (0.16, 830.61), (0.32, 987.77)]
    src = ';'.join(f"sine=f={f}:d=0.9,volume=0.35,afade=t=out:st=0.25:d=0.6,adelay={int(t*1000)}[n{i}]" for i, (t, f) in enumerate(notes))
    src += ';anoisesrc=d=1.2:c=pink:a=0.06,lowpass=f=1800,afade=t=in:d=0.5,afade=t=out:st=0.6:d=0.6[sw]'
    src += ';[n0][n1][n2][sw]amix=inputs=4:normalize=0,aecho=0.8:0.7:120:0.25,loudnorm=I=-18:TP=-2'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-filter_complex', src, '-ar', '44100', '-ac', '1', '-t', '1.5', path], check=True)


def blc(force, only):
    """BLC Berkshire's 'Two Sides, No Middle': each episode's lines voiced one at a time (the phone-in callers through
    a telephone band), each line trimmed and levelled, joined with the short gaps of a real conversation (a jingle at
    the stings, a longer pause into and out of the ad breaks), then levelled as one programme"""
    import importlib.util
    sd = os.path.join(ROOT, 'tools/audio/scripts')
    spec = importlib.util.spec_from_file_location('blc_cast', os.path.join(sd, 'blc_cast.py')); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); CAST = m.CAST
    od = os.path.join(ROOT, 'www/radio/blc'); os.makedirs(od, exist_ok=True)
    work = os.path.join(os.path.expanduser('~'), '.cache', 'greencounty-blc'); os.makedirs(work, exist_ok=True)
    gaps = {}
    for k, t in (('line', 0.28), ('break', 0.9)):
        gaps[k] = os.path.join(work, f'gap_{k}.wav')
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', str(t), gaps[k]], check=True)
    st = os.path.join(work, 'sting.wav'); sting(st)
    eps = sorted(f[:-3] for f in os.listdir(sd) if f.startswith('blc_ep') and f.endswith('.py'))
    for e in eps:
        eid = e.replace('blc_', ''); out = os.path.join(od, eid + '.mp3')
        if (only and eid not in only) or (os.path.exists(out) and not force): continue
        spec = importlib.util.spec_from_file_location(e, os.path.join(sd, e + '.py')); mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
        jobs = []
        for i, l in enumerate(mod.LINES):
            if len(l) < 3: continue
            who, tag, text = l; c = CAST[who]
            key = f"{eid}_{i:03d}_{who}"
            jobs.append((key, c, (f'[{tag}] ' if tag else '') + text))
        def one(j):
            key, c, text = j; wav = os.path.join(work, key + '.wav')
            if os.path.exists(wav) and not force: return
            raw = os.path.join(work, key + '.mp3')
            if not tts(text, c['voice'], raw, temp=0.8): raise SystemExit('FAILED ' + key)
            chain = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse'
            if c.get('phone'): chain += ',highpass=f=300,lowpass=f=3400,acompressor=threshold=-22dB:ratio=4:attack=4:release=80'
            chain += ',loudnorm=I=-16:TP=-1.5:LRA=9'
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', raw, '-af', chain, '-ar', '44100', '-ac', '1', wav], check=True); os.remove(raw)
        with ThreadPoolExecutor(6) as ex: list(ex.map(one, jobs))
        seq, n = [], 0
        for i, l in enumerate(mod.LINES):
            if l[0] == 'STING': seq += [gaps['break'], st, gaps['line']]
            elif l[0] == 'BREAK': seq += [gaps['break']]
            else: seq += [os.path.join(work, f"{eid}_{i:03d}_{l[0]}.wav"), gaps['line']]; n += 1
        lst = os.path.join(work, eid + '.txt'); open(lst, 'w').write(''.join(f"file '{p}'\n" for p in seq))
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '44100', '-ac', '1', '-b:a', '64k',
                        '-metadata', 'title=' + mod.TITLE, '-metadata', 'artist=BLC Berkshire: Two Sides, No Middle with Clive Thorncroft and Fliss Barnaby', out], check=True)
        print(' ', eid, mod.TITLE, n, 'lines')


def main():
    args = sys.argv[1:]; which = args[0]; force = '--force' in args
    only = set(args[args.index('--only') + 1].split(',')) if '--only' in args else None
    if which == 'history': return history(force, only)
    if which == 'blc': return blc(force, only)
    outDir, lines, model = manifest(which)
    od = os.path.join(ROOT, outDir); tmp = os.path.join(od, '.raw'); os.makedirs(tmp, exist_ok=True)
    todo = [l for l in lines if (only is None or l['id'] in only) and (force or not os.path.exists(os.path.join(od, l['id'] + '.mp3')))]
    print(which, len(lines), 'lines,', len(todo), 'to make')

    def one(l):
        raw = os.path.join(tmp, l['id'] + '.mp3')
        if not tts(l['text'], VOICES[l['voice']], raw, model=model): print('FAILED', l['id']); return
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
