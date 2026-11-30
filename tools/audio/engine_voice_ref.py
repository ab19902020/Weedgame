# The engine sound's rpm and pitch mapping, mirrored from src/engineVoice.js for tools/audio/engine_sim.py.
def sound_rpm(rpm, mapping):
    if mapping == 'linear': return rpm
    return 800 + (rpm - 800) * 0.62 if rpm > 800 else rpm

def rate_for(rpm, srpm, loop_rpm, pf, mapping):
    if mapping == 'linear': return max(0.55, min(2.1, rpm / loop_rpm * pf))
    return max(0.6, min(1.45, (srpm / loop_rpm) ** 0.85 * pf))
