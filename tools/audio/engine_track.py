"""Engine recordings: the firing frequency through a recording (and so the rpm), for choosing where to cut the
loops of an engine bank (tools/audio/build_engines.py).

The tracker: a long-window spectrum every 10 ms, scored at each candidate fundamental by the sum of its first
harmonics (subharmonic summation, which a single strong overtone can't fool as easily as a peak picker), then the
smoothest strong path through time (Viterbi, a penalty for every semitone jumped between frames), refined by
interpolation between the grid points.

  python3 tools/audio/engine_track.py recording.mp3 [cylinders] [fmin] [fmax]
prints time, firing frequency, rpm (four-stroke: rpm = f * 120 / cylinders), level and how clearly pitched it is.
"""
import sys, subprocess
import numpy as np

SR = 22050


def load(path, sr=SR):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def track(x, sr=SR, fmin=20.0, fmax=480.0, hop=0.01, win=0.16, harmonics=6, jump=0.9):
    """(times, f0, rms dB, clarity) for a mono signal"""
    n = int(win * sr); h = int(hop * sr); nfft = 1 << int(np.ceil(np.log2(n * 4)))
    w = np.hanning(n)
    frames = range(0, max(1, len(x) - n), h)
    cents = np.arange(0, 1200 * np.log2(fmax / fmin), 10.0)          # 10-cent grid
    grid = fmin * 2 ** (cents / 1200)
    fr = np.fft.rfftfreq(nfft, 1 / sr)
    S, R = [], []
    for i in frames:
        seg = x[i:i + n] * w
        mag = np.abs(np.fft.rfft(seg, nfft))
        mag = np.log1p(mag / (np.median(mag) + 1e-9))                  # (compressed: no one partial dominates)
        sc = np.zeros(len(grid))
        for k in range(1, harmonics + 1):
            sc += np.interp(grid * k, fr, mag) * (0.86 ** (k - 1))
        # a subharmonic that only scores from the even harmonics is an octave too low: favour the true one
        S.append(sc); R.append(20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-9))
    S = np.array(S); R = np.array(R)
    # Viterbi: maximise score minus a penalty per semitone moved between frames
    T, K = S.shape
    Sn = (S - S.mean(1, keepdims=True)) / (S.std(1, keepdims=True) + 1e-9)
    pen = jump / 10.0                                                  # (per 10-cent step)
    best = Sn[0].copy(); back = np.zeros((T, K), dtype=np.int32)
    idx = np.arange(K)
    span = 30                                                          # (at most 300 cents a frame)
    for t in range(1, T):
        nb = np.full(K, -1e9); arg = np.zeros(K, dtype=np.int32)
        for d in range(-span, span + 1):
            src = np.clip(idx - d, 0, K - 1)
            cand = best[src] - pen * abs(d)
            better = cand > nb; nb[better] = cand[better]; arg[better] = src[better]
        best = nb + Sn[t]; back[t] = arg
    path = np.zeros(T, dtype=np.int32); path[-1] = int(np.argmax(best))
    for t in range(T - 1, 0, -1): path[t - 1] = back[t, path[t]]
    f0 = grid[path]
    clarity = Sn[np.arange(T), path]
    times = np.array(list(frames)) / sr + win / 2
    return times, f0, R, clarity


if __name__ == '__main__':
    path = sys.argv[1]; cyl = float(sys.argv[2]) if len(sys.argv) > 2 else 4
    fmin = float(sys.argv[3]) if len(sys.argv) > 3 else 20; fmax = float(sys.argv[4]) if len(sys.argv) > 4 else 480
    x = load(path)
    t, f, r, c = track(x, fmin=fmin, fmax=fmax)
    step = max(1, int(0.25 / 0.01))
    for i in range(0, len(t), step):
        print(f'{t[i]:6.2f}s  {f[i]:6.1f} Hz  {f[i] * 120 / cyl:6.0f} rpm  {r[i]:6.1f} dB  clarity {c[i]:4.1f}')
