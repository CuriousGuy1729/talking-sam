import os
import wave
import numpy as np

os.makedirs("public/sounds", exist_ok=True)
SR = 22050


def save_wav(name, samples):
    samples = np.asarray(samples, dtype=np.float32)
    peak = np.max(np.abs(samples))
    if peak > 0.95:
        samples = samples * (0.92 / peak)
    pcm = np.clip(samples * 32767.0, -32767, 32767).astype(np.int16)
    path = os.path.join("public/sounds", name)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def env(n, attack_s=0.01, release_s=0.05):
    a = min(n, max(1, int(attack_s * SR)))
    r = min(n, max(1, int(release_s * SR)))
    e = np.ones(n, dtype=np.float32)
    e[:a] = np.linspace(0, 1, a)
    e[-r:] = np.linspace(1, 0, r)
    return e


def bandpass_noise(n, low_hz, high_hz, seed=0):
    rng = np.random.default_rng(seed)
    noise = rng.normal(0, 1, n).astype(np.float32)
    spec = np.fft.rfft(noise)
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    mask = (freqs >= low_hz) & (freqs <= high_hz)
    spec *= mask
    out = np.fft.irfft(spec, n=n)
    return out / (np.max(np.abs(out)) + 1e-6)


def formant_voice(dur_s, f0_curve, f1=750, f2=1600):
    n = int(dur_s * SR)
    t = np.linspace(0, dur_s, n, endpoint=False)
    phase = 2 * np.pi * np.cumsum(f0_curve) / SR
    # Rich glottal-like pulse wave + harmonics
    glottal = (
        0.55 * np.sin(phase)
        + 0.30 * np.sin(2 * phase)
        + 0.18 * np.sin(3 * phase)
        + 0.10 * np.sin(4 * phase)
    )
    # Apply formant shaping via FFT
    spec = np.fft.rfft(glottal)
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    res1 = np.exp(-0.5 * ((freqs - f1) / 190.0) ** 2)
    res2 = 0.65 * np.exp(-0.5 * ((freqs - f2) / 280.0) ** 2)
    low_body = 0.45 * np.exp(-0.5 * ((freqs - 360.0) / 160.0) ** 2)
    spec *= (0.15 + res1 + res2 + low_body)
    out = np.fft.irfft(spec, n=n)
    return out / (np.max(np.abs(out)) + 1e-6)


def add_reverb(sig, delay_ms=32, decay=0.22):
    d = int(delay_ms * SR / 1000)
    out = np.pad(sig, (0, d * 3))
    out[d:d + len(sig)] += sig * decay
    out[d * 2:d * 2 + len(sig)] += sig * (decay * 0.45)
    return out


# 1. Giggle ("hee-hee-heee!")
g_parts = []
for idx, base in enumerate([540, 620, 580, 690, 740]):
    dur = 0.095 if idx < 4 else 0.16
    n = int(dur * SR)
    f0 = np.linspace(base, base * 1.18, n)
    v = formant_voice(dur, f0, f1=900, f2=2200) * env(n, 0.01, 0.03)
    g_parts.append(np.pad(v, (0, int(0.025 * SR))))
save_wav("giggle.wav", add_reverb(np.concatenate(g_parts)))

# 2. Sneeze ("aaah-CHOO!")
n_in = int(0.32 * SR)
inhale = formant_voice(0.32, np.linspace(380, 640, n_in), 700, 1400) * env(n_in, 0.05, 0.04) * 0.55
n_gap = np.zeros(int(0.06 * SR), dtype=np.float32)
n_choo = int(0.34 * SR)
burst = bandpass_noise(n_choo, 900, 5200, 1) * np.exp(-np.linspace(0, 5.5, n_choo))
vox = formant_voice(0.34, np.linspace(620, 260, n_choo), 950, 1900) * np.exp(-np.linspace(0, 4.0, n_choo))
save_wav("sneeze.wav", add_reverb(np.concatenate([inhale, n_gap, burst * 0.75 + vox * 0.45])))

# 3. Nose Boop
n = int(0.14 * SR)
t = np.linspace(0, 0.14, n)
f0 = 420 + 520 * np.sin(np.linspace(0, np.pi * 0.85, n))
boop = np.sin(2 * np.pi * np.cumsum(f0) / SR) * env(n, 0.005, 0.06)
save_wav("boop.wav", add_reverb(boop, 18, 0.15))

# 4. Purr (warm modulated purr)
dur = 0.55
n = int(dur * SR)
t = np.linspace(0, dur, n)
lfo = 0.5 + 0.5 * np.sin(2 * np.pi * 24 * t)
purr = formant_voice(dur, np.full(n, 105.0) + 12 * np.sin(2 * np.pi * 24 * t), 360, 780) * (0.45 + 0.55 * lfo) * env(n, 0.06, 0.12)
save_wav("purr.wav", purr)

# 5. Ear Yelp ("ow-hey!")
n1 = int(0.18 * SR)
y1 = formant_voice(0.18, np.concatenate([np.linspace(460, 820, n1 // 2), np.linspace(820, 520, n1 - n1 // 2)]), 920, 1950) * env(n1, 0.01, 0.05)
save_wav("yelp.wav", add_reverb(y1))

# 6. Cough ("kh-kh!")
c_parts = []
for i in range(2):
    nc = int(0.14 * SR)
    c_noise = bandpass_noise(nc, 450, 2200, i + 5) * np.exp(-np.linspace(0, 6, nc))
    c_vox = formant_voice(0.14, np.linspace(280, 170, nc), 600, 1200) * np.exp(-np.linspace(0, 5, nc))
    c_parts.append(np.pad(c_noise * 0.65 + c_vox * 0.5, (0, int(0.08 * SR))))
save_wav("cough.wav", add_reverb(np.concatenate(c_parts)))

# 7. Yawn ("yaaaawn")
dur = 0.92
n = int(dur * SR)
f0 = np.concatenate([np.linspace(330, 480, n // 3), np.linspace(480, 210, n - n // 3)])
yawn = formant_voice(dur, f0, 620, 1150) * env(n, 0.12, 0.28)
save_wav("yawn.wav", add_reverb(yawn))

# 8. Fuse Sizzle
n = int(0.95 * SR)
t = np.linspace(0, 0.95, n)
sizzle = bandpass_noise(n, 2400, 7500, 9) * (0.4 + 0.6 * (0.5 + 0.5 * np.sin(2 * np.pi * 18 * t))) * env(n, 0.04, 0.05)
save_wav("fuse.wav", sizzle * 0.55)

# 9. Cartoon Explosion Boom!
n = int(0.95 * SR)
t = np.linspace(0, 0.95, n)
sub = np.sin(2 * np.pi * np.cumsum(np.linspace(150, 28, n)) / SR) * np.exp(-t * 4.5)
crackle = bandpass_noise(n, 120, 2600, 12) * np.exp(-t * 3.8)
boom = np.tanh((sub * 1.4 + crackle * 0.9) * 1.3) * env(n, 0.004, 0.15)
save_wav("boom.wav", add_reverb(boom, 45, 0.25))

# 10. Giant Hammer Bonk + Spring Boing
n1 = int(0.24 * SR)
t1 = np.linspace(0, 0.24, n1)
bonk = np.sin(2 * np.pi * np.cumsum(np.linspace(320, 75, n1)) / SR) * np.exp(-t1 * 12)
n2 = int(0.42 * SR)
t2 = np.linspace(0, 0.42, n2)
boing = np.sin(2 * np.pi * np.cumsum(210 + 380 * np.sin(np.linspace(0, np.pi * 0.7, n2))) / SR) * np.exp(-t2 * 4.5)
save_wav("bonk.wav", add_reverb(np.concatenate([bonk, np.zeros(int(0.32 * SR)), boing * 0.75])))

# 11. Water Splash
n = int(0.75 * SR)
t = np.linspace(0, 0.75, n)
splash = bandpass_noise(n, 450, 4800, 18) * np.exp(-t * 4.0)
save_wav("splash.wav", add_reverb(splash, 28, 0.22))

# 12. Paint Splat
n = int(0.22 * SR)
t = np.linspace(0, 0.22, n)
splat_thump = np.sin(2 * np.pi * np.cumsum(np.linspace(360, 95, n)) / SR) * np.exp(-t * 14)
splat_wet = bandpass_noise(n, 300, 1900, 22) * np.exp(-t * 11)
save_wav("splat.wav", splat_thump * 0.6 + splat_wet * 0.65)

# 13. Electric Zap
n = int(0.60 * SR)
t = np.linspace(0, 0.60, n)
mod = 160 + 280 * np.sign(np.sin(2 * np.pi * 46 * t))
zap_osc = np.sin(2 * np.pi * np.cumsum(mod) / SR)
zap = (zap_osc * 0.55 + bandpass_noise(n, 1200, 6500, 31) * 0.55) * env(n, 0.005, 0.12)
save_wav("zap.wav", zap)

# 14. Freeze Ray & Ice Shatter
n = int(0.65 * SR)
t = np.linspace(0, 0.65, n)
ice = sum(np.sin(2 * np.pi * (1200 + i * 430) * t) * np.exp(-t * (3.5 + i)) for i in range(4))
save_wav("freeze.wav", add_reverb(ice * 0.25, 40, 0.35))

n_sh = int(0.45 * SR)
sh = np.zeros(n_sh, dtype=np.float32)
for i in range(6):
    pos = int(i * 0.045 * SR)
    ln = min(n_sh - pos, int(0.14 * SR))
    tt = np.linspace(0, ln / SR, ln)
    f = 1600 + i * 390
    sh[pos:pos + ln] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 18) * 0.35
save_wav("shatter.wav", add_reverb(sh, 25, 0.25))

# 15. Spring Punch
n = int(0.45 * SR)
t = np.linspace(0, 0.45, n)
coil = np.sin(2 * np.pi * np.cumsum(np.linspace(180, 620, n // 2)) / SR) * env(n // 2, 0.01, 0.05)
pow_hit = np.sin(2 * np.pi * np.cumsum(np.linspace(190, 45, n - n // 2)) / SR) * np.exp(-np.linspace(0, 8, n - n // 2))
save_wav("punch.wav", add_reverb(np.concatenate([coil * 0.6, pow_hit])))

# 16. Bubble Pop
n = int(0.08 * SR)
f0 = np.linspace(480, 1380, n)
pop = np.sin(2 * np.pi * np.cumsum(f0) / SR) * env(n, 0.002, 0.03)
save_wav("bubble_pop.wav", pop)

# 17. Food Chomp ("nom-nom-nom!")
ch_parts = []
for i in range(3):
    nc = int(0.11 * SR)
    c = bandpass_noise(nc, 550, 2600, 40 + i) * np.exp(-np.linspace(0, 11, nc))
    v = formant_voice(0.11, np.full(nc, 340.0 + i * 35), 720, 1300) * env(nc, 0.01, 0.04) * 0.45
    ch_parts.append(np.pad(c * 0.7 + v, (0, int(0.08 * SR))))
save_wav("chomp.wav", np.concatenate(ch_parts))

# 18. Chili Fire Breath!
n_scream = int(0.30 * SR)
sc = formant_voice(0.30, np.linspace(520, 880, n_scream), 980, 2100) * env(n_scream, 0.01, 0.05)
n_fire = int(0.65 * SR)
fire = bandpass_noise(n_fire, 180, 2200, 55) * env(n_fire, 0.04, 0.25)
save_wav("chili_fire.wav", add_reverb(np.concatenate([sc * 0.7, fire * 0.85])))

# 19. Camera Shutter & UI Pop
n_shutter = int(0.11 * SR)
shutter = bandpass_noise(n_shutter, 1400, 7200, 61) * np.exp(-np.linspace(0, 14, n_shutter))
save_wav("shutter.wav", shutter)

n_ui = int(0.065 * SR)
ui = np.sin(2 * np.pi * np.cumsum(np.linspace(620, 980, n_ui)) / SR) * env(n_ui, 0.003, 0.035)
save_wav("ui_pop.wav", ui * 0.55)

print("Generated all", len(os.listdir("public/sounds")), "WAV sound files!")
