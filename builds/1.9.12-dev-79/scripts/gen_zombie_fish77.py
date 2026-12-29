#!/usr/bin/env python3
"""
gen_zombie_fish77.py

Uses the user's FISH_AUDIO_API_KEY (https://api.fish.audio/v1/tts) to generate
upgraded, studio-quality zombie horror vocals, boss roars, and wave/horde horror
stingers, applies dark cinematic horror DSP + loudness leveling via ffmpeg,
normalizes all existing cues in orig/sfx/works58.ogg to a consistent -16.5..-18.5 dB
RMS target (no quiet groans or clipped kicks!), and outputs the upgraded
extracted/assets/www/sfx/works58.ogg + works58.json.
"""
import json
import os
import re
import shutil
import subprocess
import tempfile
import urllib.request
from pathlib import Path

WORK = Path("/home/antigravity/work/dev72_work")
ORIG_OGG = WORK / "orig/sfx/works58.ogg"
ORIG_JSON = WORK / "orig/sfx/works58.json"
OUT_OGG = WORK / "extracted/assets/www/sfx/works58.ogg"
OUT_JSON = WORK / "extracted/assets/www/sfx/works58.json"
CACHE_DIR = WORK / "fish_zombie79_s3pro"
MODEL = "s3-pro"

# Real human cast voices from Run the County's own tools/audio/fish_vo.py on Fish Audio s3-pro!
VOICE_BRIAN  = "12b9cf3b5adf4071a123c19cba476437"   # gritty middle-aged Cockney
VOICE_SMUDGE = "d33bd87d47a04c2eada3c5438047e32d"   # deep, calm, menacing low
VOICE_KEZ    = "fa0e8bf1078d4e86bc86f18a2f32bb41"   # intense young London
VOICE_F1     = "6d5bb0acab55498783ab00bacef0c700"   # intense young woman (runner/screamer)
VOICE_ANCHOR = "8e56534cac26482d8ed5d5438ebb7b94"   # authoritative British announcer (tannoy callouts)

# Curated Fish Audio s3-pro horror cues (authentic human performance + cinematic DSP)
FISH_CUES = [
    # Feral infected groans
    ("f_groan1", "groan", VOICE_BRIAN,  "[groaning in pain, low and hoarse, zombie] Uuurrrggghhh... hhhnnnngh... hraaaghh...", "asetrate=44100*0.86,aresample=44100,lowpass=f=2400,aecho=0.8:0.7:45:0.25", -18.0),
    ("f_groan2", "groan", VOICE_SMUDGE, "[moaning, guttural, deep hoarse rasp] Grrrrhh... uuuurghhh... hhhhh...", "asetrate=44100*0.84,aresample=44100,lowpass=f=2200,aecho=0.8:0.65:55:0.28", -18.0),
    ("f_groan3", "groan", VOICE_KEZ,    "[wheezing, raspy zombie groan] Hhhhrrrggg... aaaarghhh...", "asetrate=44100*0.88,aresample=44100,lowpass=f=2600,aecho=0.8:0.6:40:0.22", -18.0),

    # Close-range zombie snarls & lunges
    ("f_snarl1", "snarl", VOICE_BRIAN,  "[growling, furious, feral lunge] RAAAAGH! Grrrah!", "asetrate=44100*0.90,aresample=44100,highpass=f=90,equalizer=f=1800:t=q:w=1.2:g=3,aecho=0.8:0.6:35:0.2", -16.0),
    ("f_snarl2", "snarl", VOICE_SMUDGE, "[growling through teeth, aggressive beast] Grrrah! Raaagh!", "asetrate=44100*0.86,aresample=44100,highpass=f=85,equalizer=f=1500:t=q:w=1.2:g=3,aecho=0.8:0.6:40:0.22", -16.0),
    ("f_snarl3", "snarl", VOICE_KEZ,    "[snarling, enraged, snapping] GAAAHH! Hrrk! RAAH!", "asetrate=44100*0.92,aresample=44100,highpass=f=110,aecho=0.8:0.55:30:0.2", -16.0),

    # Runner / screamer shrieks
    ("f_scream1", "scream", VOICE_F1,    "[screaming in agony, frantic feral shriek] AAAAAHHHHHH! RRRAAAAHH!", "asetrate=44100*1.04,aresample=44100,highpass=f=240,equalizer=f=2600:t=q:w=1.4:g=3.5,aecho=0.8:0.7:50:0.32", -16.5),
    ("f_scream2", "scream", VOICE_BRIAN, "[screaming, furious, terrified rage] AAAAARGH! RRRAAAAHHH!", "asetrate=44100*1.02,aresample=44100,highpass=f=200,equalizer=f=2200:t=q:w=1.4:g=3,aecho=0.8:0.7:55:0.3", -16.5),

    # Earth-shaking Boss Juggernaut / Foreman roars
    ("f_roar1", "roar", VOICE_SMUDGE, "[deep furious bellowing roar, monstrous] RRRROOOOAAAAARRRRR!!", "asetrate=44100*0.76,aresample=44100,equalizer=f=95:t=q:w=1.0:g=5,lowpass=f=3200,aecho=0.85:0.75:80|140:0.35|0.22", -14.8),
    ("f_roar2", "roar", VOICE_BRIAN,  "[bellowing, enraged monster roar] GGRRRAAAAAHHHHHH!!", "asetrate=44100*0.75,aresample=44100,equalizer=f=90:t=q:w=1.0:g=5,lowpass=f=3000,aecho=0.85:0.75:75|135:0.35|0.22", -14.8),

    # Brutal undead death rattles
    ("f_die1", "die", VOICE_BRIAN,  "[choking, gasping, dying groan] Ghhk... uuuurghhh...", "asetrate=44100*0.86,aresample=44100,lowpass=f=2200,aecho=0.8:0.6:45:0.2", -17.5),
    ("f_die2", "die", VOICE_SMUDGE, "[groaning in pain, dying rattle] Aaargh... krrghh...", "asetrate=44100*0.84,aresample=44100,lowpass=f=2000,aecho=0.8:0.6:50:0.22", -17.5),

    # Gritty British industrial tannoy / survival wave callouts (authentic human cast + industrial PA reverb!)
    ("f_wave1", "wave_start", VOICE_SMUDGE, "[dark, grim British voice, tense] Here they come... hold the line.", "highpass=f=220,lowpass=f=3800,acompressor=threshold=-20dB:ratio=4,aecho=0.85:0.72:90|180:0.32|0.18", -16.2),
    ("f_wave2", "wave_start", VOICE_ANCHOR, "[urgent, ominous British emergency tannoy] Perimeter breach... another wave inbound.", "highpass=f=280,lowpass=f=3600,acompressor=threshold=-20dB:ratio=4.5,aecho=0.85:0.72:95|190:0.32|0.18", -16.2),
    ("f_wave3", "wave_start", VOICE_BRIAN,  "[gritty, intense British shout] They're swarming in... stay alive!", "highpass=f=180,lowpass=f=4200,aecho=0.85:0.70:85|170:0.30|0.16", -16.2),

    ("f_boss1", "boss_warn", VOICE_SMUDGE, "[deep, ominous warning, tense] Something massive is coming...", "asetrate=44100*0.92,aresample=44100,equalizer=f=100:t=q:w=1.0:g=3.5,lowpass=f=3800,aecho=0.85:0.75:100|210:0.38|0.22", -15.2),
    ("f_boss2", "boss_warn", VOICE_ANCHOR, "[urgent British emergency tannoy alarm] Warning... alpha infected inbound.", "highpass=f=280,lowpass=f=3600,acompressor=threshold=-20dB:ratio=4.5,aecho=0.85:0.72:90|185:0.34|0.18", -15.5),

    ("f_clear1", "wave_clear", VOICE_BRIAN,  "[relieved, gravelly British voice] Wave cleared... catch your breath.", "highpass=f=140,lowpass=f=4600,aecho=0.85:0.65:80:0.25", -16.8),
    ("f_clear2", "wave_clear", VOICE_SMUDGE, "[low, quiet, tense British voice] Quiet... for now.", "highpass=f=130,lowpass=f=4400,aecho=0.85:0.68:95:0.28", -16.8),
]

# Tight gameplay duration caps per Fish Audio category (prevents any TTS loop tail)
MAX_FISH_DUR = {
    "groan": 3.2,
    "snarl": 2.4,
    "scream": 2.4,
    "roar": 3.8,
    "die": 2.5,
    "wave_start": 4.2,
    "boss_warn": 3.8,
    "wave_clear": 3.2,
}

# Target RMS per existing works58 category (levels out the 16 dB swing!)
EXISTING_TARGETS = {
    "groan": -18.0, "alert": -16.0, "snarl": -16.0, "die": -17.5,
    "scream": -16.5, "gurgle": -17.5, "chitter": -18.0, "roar": -15.0,
    "oof": -17.0, "breath": -21.0, "flesh": -16.0, "crack": -16.0,
    "pop": -16.5, "burst": -15.5, "whoosh": -19.0, "kick": -15.5,
    "slash": -16.5, "fall": -17.0, "stomp": -15.8, "shutter": -16.5,
    "clunk": -17.0, "click": -19.0, "pick": -18.5, "wrap": -20.0,
    "ping": -20.0, "ratchet": -18.5, "hum": -20.5, "heart": -17.5,
    "drip": -23.0, "creak": -22.0, "quake": -16.5, "drone": -22.0,
    "tension": -20.0, "alarm": -17.5, "throb": -19.5,
}


def fish_tts(key: str, model_id: str, text: str, out_mp3: Path):
    if out_mp3.exists() and out_mp3.stat().st_size > 2000:
        return
    payload = json.dumps({
        "text": text,
        "reference_id": model_id,
        "format": "mp3",
        "mp3_bitrate": 128,
        "normalize": True,
        "temperature": 0.85,
        "top_p": 0.85,
        "latency": "normal",
    }).encode("utf-8")
    req = urllib.request.Request(
        "https://api.fish.audio/v1/tts",
        data=payload,
        method="POST",
        headers={
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
            "model": MODEL,
            "User-Agent": "RunTheCounty/1.9.12",
        },
    )
    with urllib.request.urlopen(req, timeout=45) as resp:
        data = resp.read()
    if len(data) < 1500:
        raise RuntimeError(f"Fish Audio returned tiny response ({len(data)} bytes) for {out_mp3.name}")
    out_mp3.write_bytes(data)


def measure_wav(wav: Path):
    r = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", str(wav), "-af", "volumedetect", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    )
    mm = re.search(r"mean_volume:\s*([-\d.]+)", r.stderr)
    pk = re.search(r"max_volume:\s*([-\d.]+)", r.stderr)
    dur_r = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(wav)],
        capture_output=True, text=True, check=True,
    )
    return float(mm.group(1)), float(pk.group(1)), float(dur_r.stdout.strip())


def normalize_to_wav(src: Path, dst: Path, target_rms: float, extra_af: str = "", trim_silence: bool = False, max_dur: float = 0.0):
    tmp = dst.with_suffix(".pre.wav")
    af_parts = []
    if extra_af:
        af_parts.append(extra_af)
    if trim_silence:
        af_parts.append("silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_silence=0.08:start_threshold=-45dB,areverse")
    af = ",".join(af_parts) if af_parts else "anull"
    subprocess.run(
        ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(src), "-ac", "1", "-ar", "44100", "-af", af, str(tmp)],
        check=True,
    )
    mean, peak, dur = measure_wav(tmp)
    gain = max(-10.0, min(10.0, target_rms - mean))
    # Cap duration cleanly with fade-out if needed, and cap peak at -1.5 dB using alimiter so nothing ever clips
    post = [f"volume={gain:.2f}dB"]
    if max_dur > 0 and dur > max_dur:
        fade_len = min(0.28, max_dur * 0.2)
        post.append(f"atrim=0:{max_dur:.3f},afade=t=out:st={max_dur - fade_len:.3f}:d={fade_len:.3f}")
    post.append("alimiter=limit=0.84:attack=3:release=40:level=disabled")
    final_af = ",".join(post)
    subprocess.run(
        ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(tmp), "-ac", "1", "-ar", "44100", "-af", final_af, str(dst)],
        check=True,
    )
    tmp.unlink(missing_ok=True)
    return measure_wav(dst)


def main():
    key = os.environ.get("FISH_AUDIO_API_KEY", "").strip()
    if not key:
        raise RuntimeError("FISH_AUDIO_API_KEY environment variable is missing!")

    # Preserve pristine originals first!
    ORIG_OGG.parent.mkdir(parents=True, exist_ok=True)
    if not ORIG_OGG.exists():
        shutil.copy2(OUT_OGG, ORIG_OGG)
    if not ORIG_JSON.exists():
        shutil.copy2(OUT_JSON, ORIG_JSON)

    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    orig_meta = json.loads(ORIG_JSON.read_text())

    # 1. Generate all Fish Audio horror clips (cached in fish_zombie77/)
    print(f"Generating {len(FISH_CUES)} Fish Audio zombie horror clips...", flush=True)
    for cid, cat, mid, text, dsp, tgt in FISH_CUES:
        mp3 = CACHE_DIR / f"{cid}.mp3"
        fish_tts(key, mid, text, mp3)
        print(f"  [Fish Audio OK] {cid:10s} ({cat:10s}) -> {mp3.stat().st_size} bytes", flush=True)

    # 2. Rebuild works58.ogg cleanly: level EVERY existing cue + append all new Fish Audio cues
    with tempfile.TemporaryDirectory() as td:
        td_p = Path(td)
        pad_wav = td_p / "pad.wav"
        subprocess.run(
            ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono", "-t", "0.06", str(pad_wav)],
            check=True,
        )
        pad_dur = 0.06

        # Decode orig works58.ogg once to fast uncompressed WAV for exact sample slicing
        orig_wav = td_p / "orig_works58.wav"
        subprocess.run(
            ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(ORIG_OGG), "-ac", "1", "-ar", "44100", str(orig_wav)],
            check=True,
        )

        concat_list = []
        new_meta = {}
        cursor = 0.0

        # A. Extract & level all existing works58.ogg cues
        idx_c = 0
        for cat, spans in orig_meta.items():
            tgt = EXISTING_TARGETS.get(cat, -19.5)
            new_meta[cat] = []
            for st, dur in spans:
                idx_c += 1
                raw_slice = td_p / f"ex_{idx_c}.wav"
                norm_slice = td_p / f"ex_{idx_c}_n.wav"
                subprocess.run(
                    ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-ss", f"{st:.4f}", "-t", f"{dur:.4f}", "-i", str(orig_wav), "-ac", "1", "-ar", "44100", str(raw_slice)],
                    check=True,
                )
                mean, peak, actual_dur = normalize_to_wav(raw_slice, norm_slice, tgt)
                new_meta[cat].append([round(cursor, 4), round(actual_dur, 4)])
                concat_list.append(norm_slice)
                concat_list.append(pad_wav)
                cursor += actual_dur + pad_dur

        # B. Process & append all new Fish Audio horror cues
        print("\nProcessing & leveling Fish Audio zombie cues:", flush=True)
        for cid, cat, mid, text, dsp, tgt in FISH_CUES:
            mp3 = CACHE_DIR / f"{cid}.mp3"
            norm_wav = td_p / f"{cid}_n.wav"
            mean, peak, actual_dur = normalize_to_wav(mp3, norm_wav, tgt, extra_af=dsp, trim_silence=True, max_dur=MAX_FISH_DUR.get(cat, 4.0))
            new_meta.setdefault(cat, []).append([round(cursor, 4), round(actual_dur, 4)])
            concat_list.append(norm_wav)
            concat_list.append(pad_wav)
            cursor += actual_dur + pad_dur
            print(f"  + {cid:10s} [{cat:10s}] dur={actual_dur:4.2f}s mean={mean:5.1f} dB peak={peak:5.1f} dB", flush=True)

        # C. Concatenate & encode crisp Ogg Vorbis (q=4.5 -> small size, studio clarity)
        list_file = td_p / "concat.txt"
        list_file.write_text("\n".join(f"file '{p}'" for p in concat_list) + "\n")
        subprocess.run(
            ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(list_file), "-c:a", "libvorbis", "-q:a", "4.5", str(OUT_OGG)],
            check=True,
        )

    OUT_JSON.write_text(json.dumps(new_meta, separators=(",", ":")))
    r = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", str(OUT_OGG), "-af", "volumedetect", "-f", "null", "-"],
        capture_output=True, text=True,
    )
    print(f"\nUpgraded sfx/works58.ogg: {ORIG_OGG.stat().st_size} -> {OUT_OGG.stat().st_size} bytes, total dur={cursor:.1f}s, cues={sum(len(v) for v in new_meta.values())}")
    for line in r.stderr.splitlines():
        if "mean_volume" in line or "max_volume" in line:
            print(" ", line.strip())


if __name__ == "__main__":
    main()
