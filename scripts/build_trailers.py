import math
import os
import random
import subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

FFMPEG = "/home/user/talking-sam/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2"
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
OUT_DIR = "public/trailers"
os.makedirs(OUT_DIR, exist_ok=True)

DURATION = 10.0
FPS = 30
TOTAL_FRAMES = int(DURATION * FPS)  # 300 frames

# Beat-synced cut points (132 BPM -> 0.4545s per beat; 3 beats per shot except finale)
CUTS = [
    (0.00, 1.35, 1),  # MEET SAM!
    (1.35, 2.75, 2),  # BONK & PRANK!
    (2.75, 4.20, 3),  # 10 SECRET REACTIONS!
    (4.20, 5.65, 4),  # CHILL BEATS & GUITAR
    (5.65, 7.05, 5),  # ZERO-G WIZARD CHAOS
    (7.05, 8.45, 6),  # EARN COINS & GEMS
    (8.45, 10.00, 7), # HERO FINALE + CTA
]

def build_audio_track(wav_out="/tmp/trailer_audio.wav"):
    # Mix upbeat disco groove + Sam voice & game SFX timed to cuts
    inputs = [
        ("public/sounds/dance_disco.ogg", 0, 0.44),
        ("public/sounds/sam_laugh_clip.ogg", 150, 0.95),
        ("public/sounds/whoosh.wav", 1250, 0.70),
        ("public/sounds/bonk.wav", 1360, 1.05),
        ("public/sounds/real_boing1.ogg", 1520, 0.80),
        ("public/sounds/boom.wav", 2760, 0.95),
        ("public/sounds/real_yelp.ogg", 2900, 0.85),
        ("public/sounds/real_secret.ogg", 3250, 0.80),
        ("public/sounds/real_guitar.ogg", 4220, 0.95),
        ("public/sounds/real_magic.ogg", 5660, 0.95),
        ("public/sounds/real_coin.ogg", 7080, 0.95),
        ("public/sounds/ding.ogg", 7380, 0.85),
        ("public/sounds/confetti.wav", 7600, 0.85),
        ("public/sounds/real_victory.ogg", 8460, 1.00),
        ("public/sounds/applause.wav", 8650, 0.55),
    ]
    cmd = [FFMPEG, "-y"]
    filter_parts = []
    for idx, (path, delay_ms, vol) in enumerate(inputs):
        cmd.extend(["-i", path])
        if idx == 0:
            filter_parts.append(
                f"[0:a]atrim=0:10.0,asetpts=PTS-STARTPTS,volume={vol},afade=t=in:st=0:d=0.12,afade=t=out:st=9.55:d=0.45[a0]"
            )
        else:
            filter_parts.append(
                f"[{idx}:a]adelay={delay_ms}|{delay_ms},volume={vol}[a{idx}]"
            )
    mix_inputs = "".join(f"[a{i}]" for i in range(len(inputs)))
    filter_parts.append(
        f"{mix_inputs}amix=inputs={len(inputs)}:duration=first:normalize=0,alimiter=limit=0.92[aout]"
    )
    cmd.extend([
        "-filter_complex", ";".join(filter_parts),
        "-map", "[aout]",
        "-t", str(DURATION),
        "-ar", "48000",
        "-ac", "2",
        wav_out,
    ])
    subprocess.run(cmd, check=True)
    print("Built synced trailer audio:", wav_out)
    return wav_out

def ease_out_back(t):
    t = max(0.0, min(1.0, t))
    c1 = 1.70158
    c3 = c1 + 1.0
    return 1.0 + c3 * ((t - 1.0) ** 3) + c1 * ((t - 1.0) ** 2)

def ease_out_cubic(t):
    t = max(0.0, min(1.0, t))
    return 1.0 - (1.0 - t) ** 3

# Vector icon helpers (zero font-emoji fallback boxes!)
def draw_coin_icon(draw, cx, cy, r):
    draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(255, 198, 25, 255), outline=(170, 95, 0, 255), width=max(3, r // 7))
    r2 = int(r * 0.72)
    draw.ellipse((cx - r2, cy - r2, cx + r2, cy + r2), fill=(255, 224, 70, 255), outline=(235, 155, 10, 255), width=max(2, r // 10))
    # Star/shine stripe inside coin
    sw = max(3, r // 6)
    draw.rounded_rectangle((cx - sw, cy - int(r * 0.42), cx + sw, cy + int(r * 0.42)), radius=sw, fill=(255, 248, 175, 255))

def draw_diamond_icon(draw, cx, cy, r):
    pts = [
        (cx - int(r * 0.6), cy - int(r * 0.78)),
        (cx + int(r * 0.6), cy - int(r * 0.78)),
        (cx + r, cy - int(r * 0.18)),
        (cx, cy + r),
        (cx - r, cy - int(r * 0.18)),
    ]
    draw.polygon(pts, fill=(38, 225, 255, 255), outline=(10, 110, 175, 255), width=max(3, r // 7))
    # Inner facet highlight
    pts2 = [
        (cx - int(r * 0.35), cy - int(r * 0.68)),
        (cx + int(r * 0.35), cy - int(r * 0.68)),
        (cx + int(r * 0.55), cy - int(r * 0.18)),
        (cx, cy + int(r * 0.72)),
        (cx - int(r * 0.55), cy - int(r * 0.18)),
    ]
    draw.polygon(pts2, fill=(140, 245, 255, 230))
    draw.line([(cx - r, cy - int(r * 0.18)), (cx + r, cy - int(r * 0.18))], fill=(225, 252, 255, 230), width=max(2, r // 9))

def draw_star(draw, cx, cy, r_out, r_in, rot, fill, outline=None):
    pts = []
    for i in range(10):
        ang = rot + i * math.pi / 5.0
        r = r_out if i % 2 == 0 else r_in
        pts.append((cx + math.cos(ang) * r, cy + math.sin(ang) * r))
    draw.polygon(pts, fill=fill, outline=outline)

def draw_note(draw, cx, cy, s, color):
    draw.ellipse((cx - s, cy + int(s * 0.35), cx + int(s * 0.2), cy + int(s * 1.15)), fill=color)
    draw.rectangle((cx + int(s * 0.02), cy - s, cx + int(s * 0.24), cy + int(s * 0.75)), fill=color)
    draw.polygon([
        (cx + int(s * 0.02), cy - s),
        (cx + int(s * 0.85), cy - int(s * 0.6)),
        (cx + int(s * 0.85), cy - int(s * 0.25)),
        (cx + int(s * 0.02), cy - int(s * 0.65)),
    ], fill=color)

def draw_stroked_text(draw, xy, text, font, fill, stroke_fill=(12, 16, 36, 255), stroke_w=12, shadow=True, anchor="mm"):
    x, y = xy
    if shadow:
        draw.text((x + stroke_w * 0.65, y + stroke_w * 0.9), text, font=font, fill=(0, 0, 0, 160), anchor=anchor, stroke_width=stroke_w, stroke_fill=(0, 0, 0, 160))
    draw.text((x, y), text, font=font, fill=fill, anchor=anchor, stroke_width=stroke_w, stroke_fill=stroke_fill)

def load_oversampled_shots(mode, W, H):
    # Pre-upscale Blender shots to 1.18x 4K once so per-frame crop+pan is crisp and fast!
    scale = 1.18
    ow, oh = int(W * scale), int(H * scale)
    shots = {}
    for i in range(1, 8):
        path = f"/tmp/trailer_shots/{mode}/shot_{i}.png"
        im = Image.open(path).convert("RGB")
        im = im.resize((ow, oh), Image.Resampling.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.2, percent=95, threshold=2))
        shots[i] = np.asarray(im, dtype=np.uint8)
    return shots, ow, oh

def generate_particles():
    rng = random.Random(42)
    parts = []
    for i in range(70):
        parts.append({
            "x": rng.uniform(0.05, 0.95),
            "y": rng.uniform(0.05, 0.95),
            "vx": rng.uniform(-0.18, 0.18),
            "vy": rng.uniform(-0.35, -0.08),
            "size": rng.uniform(0.6, 1.45),
            "phase": rng.uniform(0, 6.28),
            "kind": rng.choice(["coin", "diamond", "star", "note", "confetti"]),
            "color": rng.choice([(255, 215, 45, 255), (56, 225, 255, 255), (255, 85, 175, 255), (170, 110, 255, 255), (90, 250, 145, 255)]),
        })
    return parts

def render_trailer(mode, W, H, out_mp4, audio_wav):
    print(f"Rendering 4K trailer [{mode}] {W}x{H} -> {out_mp4}")
    is_mobile = (mode == "mobile")
    shots, ow, oh = load_oversampled_shots(mode, W, H)
    parts = generate_particles()

    # Load scaled fonts for crisp 4K typography
    s = W / 3840.0 if not is_mobile else W / 2160.0
    f_huge = ImageFont.truetype(FONT_BOLD, int((185 if not is_mobile else 160) * s))
    f_big = ImageFont.truetype(FONT_BOLD, int((132 if not is_mobile else 118) * s))
    f_med = ImageFont.truetype(FONT_BOLD, int((76 if not is_mobile else 68) * s))
    f_small = ImageFont.truetype(FONT_BOLD, int((52 if not is_mobile else 48) * s))
    f_hud = ImageFont.truetype(FONT_BOLD, int((54 if not is_mobile else 50) * s))

    # Pre-build subtle vignette mask once
    yy, xx = np.mgrid[0:H:4, 0:W:4]
    nx = (xx / (W / 4.0) - 0.5) * 2.0
    ny = (yy / (H / 4.0) - 0.5) * 2.0
    vig_small = np.clip(1.0 - 0.28 * (nx ** 2 + ny ** 2), 0.58, 1.0).astype(np.float32)
    vig_img = Image.fromarray((vig_small * 255).astype(np.uint8), mode="L").resize((W, H), Image.Resampling.BILINEAR)
    vig = (np.asarray(vig_img, dtype=np.float32) / 255.0)[:, :, None]

    cmd = [
        FFMPEG, "-y",
        "-f", "rawvideo",
        "-vcodec", "rawvideo",
        "-pix_fmt", "rgb24",
        "-s", f"{W}x{H}",
        "-r", str(FPS),
        "-i", "-",
        "-i", audio_wav,
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "18",
        "-pix_fmt", "yuv420p",
        "-profile:v", "high",
        "-c:a", "aac",
        "-b:a", "192k",
        "-movflags", "+faststart",
        "-shortest",
        out_mp4,
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)

    for frame_idx in range(TOTAL_FRAMES):
        t = frame_idx / FPS
        # Find active shot
        shot_idx = 7
        t0, t1 = 8.45, 10.0
        for s0, s1, idx in CUTS:
            if s0 <= t < s1 or (idx == 7 and t >= s0):
                shot_idx = idx
                t0, t1 = s0, s1
                break

        lt = t - t0
        sdur = max(0.01, t1 - t0)
        prog = lt / sdur
        beat_pulse = max(0.0, 1.0 - ((t * 2.2) % 1.0) * 2.2)  # ~132 BPM pulse

        # Camera Ken Burns pan/zoom + beat kick + impact shake
        zoom = 1.0 + 0.08 * prog + 0.022 * beat_pulse
        pan_x = 0.0
        pan_y = 0.0
        shake_x = 0.0
        shake_y = 0.0

        if shot_idx == 1:
            zoom = 1.02 + 0.10 * ease_out_cubic(prog)
            pan_y = -0.02 * prog
        elif shot_idx == 2:
            # Bonk shake right at shot start!
            shake_amp = max(0.0, 1.0 - lt / 0.42) * 0.032
            shake_x = math.sin(lt * 75.0) * shake_amp
            shake_y = math.cos(lt * 92.0) * shake_amp
            zoom = 1.08 + 0.06 * prog
        elif shot_idx == 3:
            # Bomb blast heavy punch + fiery zoom!
            shake_amp = max(0.0, 1.0 - lt / 0.55) * 0.042
            shake_x = math.cos(lt * 85.0) * shake_amp
            shake_y = math.sin(lt * 105.0) * shake_amp
            zoom = 1.12 - 0.08 * ease_out_cubic(prog)
        elif shot_idx == 4:
            pan_x = -0.035 + 0.07 * prog
            zoom = 1.05 + 0.05 * prog
        elif shot_idx == 5:
            pan_y = 0.03 * math.sin(prog * math.pi)
            zoom = 1.03 + 0.09 * prog
        elif shot_idx == 6:
            zoom = 1.05 + 0.05 * math.sin(lt * 13.8)
            pan_x = 0.025 * math.sin(lt * 6.9)
        elif shot_idx == 7:
            zoom = 1.02 + 0.07 * ease_out_cubic(prog) + 0.018 * beat_pulse

        # Compute crop window in oversampled canvas (ow, oh)
        cw = int(ow / zoom)
        ch = int(oh / zoom)
        cx = int(ow * (0.5 + pan_x + shake_x))
        cy = int(oh * (0.5 + pan_y + shake_y))
        x0 = max(0, min(ow - cw, cx - cw // 2))
        y0 = max(0, min(oh - ch, cy - ch // 2))

        crop = shots[shot_idx][y0:y0 + ch, x0:x0 + cw]
        base_img = Image.fromarray(crop, mode="RGB").resize((W, H), Image.Resampling.BILINEAR)
        arr = np.asarray(base_img, dtype=np.float32)

        # Vignette + shot color grading + white transition flash on beat cuts
        arr *= vig
        if shot_idx == 3:
            # Warm explosion edge tint
            arr[:, :, 0] = np.clip(arr[:, :, 0] * 1.12, 0, 255)
        elif shot_idx == 5:
            # Cosmic violet glow
            arr[:, :, 2] = np.clip(arr[:, :, 2] * 1.09, 0, 255)
        elif shot_idx == 6:
            # Disco party contrast pop
            arr = np.clip((arr - 128.0) * 1.08 + 132.0, 0, 255)

        if lt < 0.14 and shot_idx > 1:
            flash = (1.0 - lt / 0.14) ** 2 * 175.0
            arr = np.clip(arr + flash, 0, 255)

        frame_img = Image.fromarray(arr.astype(np.uint8), mode="RGB").convert("RGBA")
        ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(ov)

        # --- TOP LIVE GAME HUD BAR (Coins, Diamonds, Voice Mic Wave) ---
        pad = int(W * 0.032)
        pill_h = int((118 if not is_mobile else 108) * s)
        # Dynamic coin/diamond progression across trailer!
        hud_coins = 40 + (0 if shot_idx == 1 else 10 if shot_idx == 2 else 30 if shot_idx in (3, 4) else 65 if shot_idx == 5 else 145 if shot_idx == 6 else 260)
        hud_gems = 2 + (0 if shot_idx < 3 else 1 if shot_idx < 6 else 4 if shot_idx == 6 else 8)

        pill_w = int((640 if not is_mobile else 610) * s)
        d.rounded_rectangle((pad, pad, pad + pill_w, pad + pill_h), radius=pill_h // 2, fill=(14, 20, 44, 205), outline=(255, 255, 255, 70), width=4)
        draw_coin_icon(d, pad + int(66 * s), pad + pill_h // 2, int(34 * s))
        d.text((pad + int(120 * s), pad + pill_h // 2), f"{hud_coins}", font=f_hud, fill=(255, 226, 95, 255), anchor="lm")
        draw_diamond_icon(d, pad + int(340 * s), pad + pill_h // 2, int(33 * s))
        d.text((pad + int(395 * s), pad + pill_h // 2), f"{hud_gems}", font=f_hud, fill=(100, 238, 255, 255), anchor="lm")

        # Live Voice Waveform badge top-right
        vw = int((510 if not is_mobile else 495) * s)
        vx0 = W - pad - vw
        d.rounded_rectangle((vx0, pad, W - pad, pad + pill_h), radius=pill_h // 2, fill=(14, 20, 44, 205), outline=(92, 235, 165, 160), width=4)
        for bi in range(7):
            bh = int((0.25 + 0.65 * abs(math.sin(t * 14.0 + bi * 0.9))) * pill_h * 0.52)
            bx = vx0 + int((38 + bi * 22) * s)
            by = pad + pill_h // 2
            d.rounded_rectangle((bx, by - bh, bx + int(12 * s), by + bh), radius=6, fill=(88, 245, 165, 255))
        d.text((vx0 + int(218 * s), pad + pill_h // 2), "VOICE ON", font=f_small, fill=(235, 255, 245, 255), anchor="lm")

        # --- SHOT-SPECIFIC KINETIC FX & HEADLINES ---
        if shot_idx == 1:
            # Opening hook
            pop = ease_out_back(min(1.0, lt / 0.28))
            ty = int(H * (0.76 if not is_mobile else 0.16))
            ty2 = ty + int((135 if not is_mobile else 125) * s)
            if is_mobile:
                ty = int(H * 0.17)
                ty2 = int(H * 0.225)
            d.rounded_rectangle((W // 2 - int(840 * s), ty - int(95 * s), W // 2 + int(840 * s), ty2 + int(75 * s)), radius=int(48 * s), fill=(12, 18, 42, 170))
            draw_stroked_text(d, (W // 2, int(ty - 12 * s * (1 - pop))), "MEET SAM!", f_huge, (255, 224, 70, 255), stroke_w=int(18 * s))
            draw_stroked_text(d, (W // 2, ty2), "HE TALKS BACK IN 3D!", f_med, (255, 255, 255, 255), stroke_w=int(10 * s))

        elif shot_idx == 2:
            # Bonk starburst + flying stars
            star_cx, star_cy = int(W * 0.62), int(H * 0.34)
            ring_r = int(lt * 1600 * s)
            if lt < 0.45:
                alpha = int((1.0 - lt / 0.45) * 230)
                d.ellipse((star_cx - ring_r, star_cy - ring_r, star_cx + ring_r, star_cy + ring_r), outline=(255, 220, 45, alpha), width=int(24 * s))
            for k in range(6):
                ang = k * math.pi / 3.0 + lt * 2.2
                dist = (120 + lt * 580) * s
                draw_star(d, star_cx + math.cos(ang) * dist, star_cy + math.sin(ang) * dist, 58 * s, 26 * s, lt * 6 + k, (255, 225, 45, 240), (140, 70, 0, 255))
            draw_stroked_text(d, (star_cx, star_cy - int(40 * s)), "BONK!", f_big, (255, 90, 45, 255), stroke_w=int(16 * s))
            ty = int(H * (0.82 if not is_mobile else 0.80))
            draw_stroked_text(d, (W // 2, ty), "PRANK, POKE & PLAY!", f_huge, (255, 245, 255, 255), stroke_w=int(18 * s))

        elif shot_idx == 3:
            # Explosion shockwave + secret toast
            scx, scy = int(W * 0.42), int(H * 0.60)
            rr = int(lt * 2200 * s)
            if lt < 0.5:
                al = int((1.0 - lt / 0.5) * 220)
                d.ellipse((scx - rr, scy - rr, scx + rr, scy + rr), outline=(255, 130, 35, al), width=int(28 * s))
            # Toast banner
            toast_y = int(H * (0.16 if not is_mobile else 0.14))
            tw = int((1240 if not is_mobile else 1120) * s)
            th = int(120 * s)
            d.rounded_rectangle((W // 2 - tw // 2, toast_y, W // 2 + tw // 2, toast_y + th), radius=th // 2, fill=(255, 195, 25, 240), outline=(255, 255, 255, 255), width=5)
            draw_stroked_text(d, (W // 2, toast_y + th // 2), "SECRET FOUND! +20 COINS  +1 GEM", f_small, (30, 18, 5, 255), stroke_fill=(255, 245, 190, 255), stroke_w=4, shadow=False)
            ty = int(H * (0.83 if not is_mobile else 0.81))
            draw_stroked_text(d, (W // 2, ty), "10 SECRET REACTIONS!", f_big, (255, 165, 45, 255), stroke_w=int(16 * s))

        elif shot_idx == 4:
            # Orbiting music notes
            for ni in range(7):
                nx = W * (0.2 + 0.1 * ni) + math.sin(t * 3.5 + ni) * 45 * s
                ny = H * 0.55 - ((lt * 240 + ni * 90) % 420) * s
                draw_note(d, int(nx), int(ny), int(42 * s), (75, 235, 255, 235) if ni % 2 == 0 else (255, 110, 210, 235))
            ty = int(H * (0.83 if not is_mobile else 0.81))
            draw_stroked_text(d, (W // 2, ty), "JAM TO CHILL BEATS!", f_big, (90, 240, 255, 255), stroke_w=int(16 * s))

        elif shot_idx == 5:
            # Cosmic violet sparkles rising
            for p in parts[:26]:
                px = int(p["x"] * W)
                py = int(((p["y"] - lt * 0.25 * p["size"]) % 1.0) * H)
                draw_star(d, px, py, 28 * p["size"] * s, 11 * p["size"] * s, t * 3 + p["phase"], (195, 145, 255, 220))
            ty = int(H * (0.81 if not is_mobile else 0.79))
            draw_stroked_text(d, (W // 2, ty), "ZERO-G & WIZARD CHAOS!", f_big, (215, 155, 255, 255), stroke_w=int(16 * s))
            draw_stroked_text(d, (W // 2, ty + int(115 * s)), "25+ PROPS, HATS & COSTUMES", f_med, (255, 255, 255, 255), stroke_w=int(10 * s))

        elif shot_idx == 6:
            # Disco spotlights + raining Coins & Diamonds!
            beam_colors = [(255, 65, 195, 75), (45, 235, 255, 75), (255, 220, 55, 70)]
            for bi, bc in enumerate(beam_colors):
                bx = W * (0.25 + bi * 0.25)
                sway = math.sin(t * 7.5 + bi * 2.0) * W * 0.24
                d.polygon([(int(bx), 0), (int(bx + sway - 260 * s), H), (int(bx + sway + 260 * s), H)], fill=bc)
            for idx_p, p in enumerate(parts[:36]):
                px = int(p["x"] * W + math.sin(t * 4 + p["phase"]) * 40 * s)
                py = int(((p["y"] + lt * 0.45 * p["size"]) % 1.0) * H)
                if idx_p % 3 == 0:
                    draw_diamond_icon(d, px, py, int(34 * p["size"] * s))
                else:
                    draw_coin_icon(d, px, py, int(36 * p["size"] * s))
            ty = int(H * (0.82 if not is_mobile else 0.80))
            draw_stroked_text(d, (W // 2, ty), "EARN COINS & GEMS!", f_huge, (255, 228, 65, 255), stroke_w=int(18 * s))

        else:
            # Shot 7: Hero Finale + Confetti + Brand Card + CTA!
            for idx_p, p in enumerate(parts):
                px = int((p["x"] + math.sin(t * 3.2 + p["phase"]) * 0.03) * W)
                py = int(((p["y"] + lt * 0.38 * p["size"]) % 1.0) * H)
                r = int(20 * p["size"] * s)
                d.rectangle((px - r, py - r // 2, px + r, py + r // 2), fill=p["color"])

            # Brand banner & pulsing Play CTA in bottom third
            card_y = int(H * (0.63 if not is_mobile else 0.70))
            cw_box = int((2100 if not is_mobile else 1820) * s)
            ch_box = int((640 if not is_mobile else 670) * s)
            d.rounded_rectangle(
                (W // 2 - cw_box // 2, card_y, W // 2 + cw_box // 2, card_y + ch_box),
                radius=int(64 * s),
                fill=(12, 18, 46, 222),
                outline=(255, 215, 60, 240),
                width=int(10 * s),
            )
            draw_stroked_text(d, (W // 2, card_y + int(150 * s)), "TALKING SAM", f_huge, (255, 220, 60, 255), stroke_w=int(18 * s))
            draw_stroked_text(d, (W // 2, card_y + int(295 * s)), "PLAY FREE IN YOUR BROWSER!", f_med, (255, 255, 255, 255), stroke_w=int(9 * s))

            # Pulsing CTA pill
            cta_scale = 1.0 + 0.045 * math.sin(lt * 14.0)
            cta_w = int((1120 if not is_mobile else 1200) * s * cta_scale)
            cta_h = int(152 * s * cta_scale)
            cta_y = card_y + ch_box - int(155 * s)
            d.rounded_rectangle(
                (W // 2 - cta_w // 2, cta_y - cta_h // 2, W // 2 + cta_w // 2, cta_y + cta_h // 2),
                radius=cta_h // 2,
                fill=(38, 224, 128, 255),
                outline=(255, 255, 255, 255),
                width=int(8 * s),
            )
            # Crisp play triangle with generous clearance left of PLAY NOW!
            tri_x = W // 2 - int((410 if not is_mobile else 400) * s * cta_scale)
            tri_r = int(34 * s * cta_scale)
            d.polygon([
                (tri_x - tri_r // 2, cta_y - tri_r),
                (tri_x - tri_r // 2, cta_y + tri_r),
                (tri_x + tri_r, cta_y),
            ], fill=(10, 32, 24, 255))
            draw_stroked_text(d, (W // 2 + int(55 * s), cta_y), "PLAY NOW!", f_big, (10, 32, 24, 255), stroke_fill=(200, 255, 225, 255), stroke_w=4, shadow=False)

        composed = Image.alpha_composite(frame_img, ov).convert("RGB")
        proc.stdin.write(composed.tobytes())
        if frame_idx % 60 == 0:
            print(f"  [{mode}] frame {frame_idx}/{TOTAL_FRAMES}")

    proc.stdin.close()
    ret = proc.wait()
    if ret != 0:
        raise RuntimeError(f"ffmpeg failed with exit code {ret}")
    print(f"Finished {out_mp4}!")

if __name__ == "__main__":
    audio = build_audio_track()
    render_trailer("laptop", 3840, 2160, f"{OUT_DIR}/talking-sam-trailer-laptop-4k.mp4", audio)
    render_trailer("mobile", 2160, 3840, f"{OUT_DIR}/talking-sam-trailer-mobile-4k.mp4", audio)
