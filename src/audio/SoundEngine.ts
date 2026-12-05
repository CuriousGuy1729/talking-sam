import { DanceStyle, FoodType, InstrumentType } from '../types/game';

const SOUND_FILES = {
  // Real recorded Meta Open Sound CC0 vocal & character clips (.ogg)
  real_laugh1: '/sounds/real_laugh1.ogg',
  real_laugh2: '/sounds/real_laugh2.ogg',
  real_laugh3: '/sounds/real_laugh3.ogg',
  sam_laugh_clip: '/sounds/sam_laugh_clip.ogg',
  real_yelp: '/sounds/real_yelp.ogg',
  real_yelp2: '/sounds/real_yelp2.ogg',
  real_yelp3: '/sounds/real_yelp3.ogg',
  real_effort: '/sounds/real_effort.ogg',
  real_grunt: '/sounds/real_grunt.ogg',
  real_breath: '/sounds/real_breath.ogg',
  real_boing1: '/sounds/real_boing1.ogg',
  real_boing2: '/sounds/real_boing2.ogg',
  real_boing3: '/sounds/real_boing3.ogg',
  real_boing4: '/sounds/real_boing4.ogg',
  real_guitar: '/sounds/real_guitar.ogg',
  real_guitar2: '/sounds/real_guitar2.ogg',
  real_acoustic: '/sounds/real_acoustic.ogg',
  real_banjo: '/sounds/real_banjo.ogg',
  real_drum: '/sounds/real_drum.ogg',
  real_drum2: '/sounds/real_drum2.ogg',
  real_laser: '/sounds/real_laser.ogg',
  real_powerup: '/sounds/real_powerup.ogg',
  real_ui: '/sounds/real_ui.ogg',
  real_secret: '/sounds/real_secret.ogg',
  real_victory: '/sounds/real_victory.ogg',
  real_magic: '/sounds/real_magic.ogg',
  real_belltree: '/sounds/real_belltree.ogg',
  real_coin: '/sounds/real_coin.ogg',

  // Real studio CC0 foley clips (.wav / .ogg / .mp3)
  boom: '/sounds/boom.wav',
  bonk: '/sounds/bonk.wav',
  splash: '/sounds/splash.wav',
  splat: '/sounds/splat.wav',
  bubble_pop: '/sounds/bubble_pop.wav',
  shutter: '/sounds/shutter.wav',
  zap: '/sounds/zap.wav',
  freeze: '/sounds/freeze.wav',
  stretch: '/sounds/stretch.wav',
  whoosh: '/sounds/whoosh.wav',
  punch: '/sounds/punch.wav',
  spin: '/sounds/spin.wav',
  confetti: '/sounds/confetti.wav',
  wobble: '/sounds/wobble.wav',
  fireworks: '/sounds/fireworks.wav',
  applause: '/sounds/applause.wav',
  poof: '/sounds/poof.wav',
  shopbell: '/sounds/shopbell.wav',
  fall_thud: '/sounds/fall_thud.wav',
  ding: '/sounds/ding.ogg',
  foghorn: '/sounds/foghorn.mp3',
  sad_trumpet: '/sounds/sad_trumpet.ogg',
  magic_potion: '/sounds/magic_potion.ogg',
  laser1: '/sounds/laser1.mp3',
  laser2: '/sounds/laser2.mp3',
  fanfare: '/sounds/fanfare.mp3',
  ninja_cry1: '/sounds/ninja_cry1.ogg',
  ninja_cry2: '/sounds/ninja_cry2.ogg',
  twang1: '/sounds/twang1.mp3',
  twang2: '/sounds/twang2.mp3',

  // Character reaction extras
  fuse: '/sounds/fuse.wav',
  cough: '/sounds/cough.wav',
  sneeze: '/sounds/sneeze.wav',
  purr: '/sounds/purr.wav',
  chomp: '/sounds/chomp.wav',
  chili_fire: '/sounds/chili_fire.wav',
  shatter: '/sounds/shatter.wav',
  yawn: '/sounds/yawn.wav',
} as const;

const BGM_TRACKS = [
  { name: 'Sunny Chill', url: '/sounds/bgm_chill_island.ogg' },
  { name: 'Cozy Lounge', url: '/sounds/bgm_chill_lounge.ogg' },
  { name: 'Chill Vibes', url: '/sounds/bgm_vibraphone.ogg' },
];

const DANCE_TRACKS: Record<DanceStyle, string> = {
  hiphop: '/sounds/dance_hiphop.ogg',
  disco: '/sounds/dance_disco.ogg',
  ballet: '/sounds/dance_ballet.ogg',
  breakdance: '/sounds/dance_breakdance.ogg',
};

type SoundKey = keyof typeof SOUND_FILES;

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicMuted = false;
  private fanGain: GainNode | null = null;
  private fanSrc: AudioBufferSourceNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private buffers = new Map<SoundKey, AudioBuffer>();
  private loading = new Map<SoundKey, Promise<AudioBuffer | null>>();
  private preloadStarted = false;

  // Background Chill Soundtrack + Dance Music Audio elements
  private bgmAudio: HTMLAudioElement | null = null;
  private bgmIndex = 0;
  private bgmStarted = false;
  private danceAudio: HTMLAudioElement | null = null;
  private readonly bgmBaseVol = 0.13; // Hooky, pleasant, non-intrusive low volume!

  // Voice mimic state
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  private mimicRaf = 0;

  private ensureCtx(): AudioContext {
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.noiseBuffer) {
      const sr = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, sr * 2, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;
    }
    if (!this.preloadStarted) {
      this.preloadStarted = true;
      this.preloadPrioritySounds();
    }
    return this.ctx;
  }

  private async loadSound(key: SoundKey): Promise<AudioBuffer | null> {
    const cached = this.buffers.get(key);
    if (cached) return cached;
    const inflight = this.loading.get(key);
    if (inflight) return inflight;

    const p = (async () => {
      try {
        const ctx = this.ctx;
        if (!ctx) return null;
        const res = await fetch(SOUND_FILES[key]);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arr);
        this.buffers.set(key, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.loading.delete(key);
      }
    })();

    this.loading.set(key, p);
    return p;
  }

  private preloadPrioritySounds() {
    const priority: SoundKey[] = [
      'real_ui',
      'real_laugh1',
      'real_laugh2',
      'real_laugh3',
      'sam_laugh_clip',
      'real_yelp',
      'real_yelp2',
      'real_effort',
      'real_boing1',
      'real_boing2',
      'boom',
      'bonk',
      'fall_thud',
      'splash',
      'splat',
      'bubble_pop',
      'real_secret',
      'ding',
      'fanfare',
    ];
    const rest = (Object.keys(SOUND_FILES) as SoundKey[]).filter((k) => !priority.includes(k));

    Promise.all(priority.map((k) => this.loadSound(k))).then(() => {
      setTimeout(() => {
        rest.forEach((k, idx) => {
          setTimeout(() => void this.loadSound(k), idx * 30);
        });
      }, 220);
    });
  }

  public unlock() {
    this.ensureCtx();
    if (!this.bgmStarted && !this.muted && !this.musicMuted) {
      this.startAmbientMusic();
    }
  }

  public startAmbientMusic() {
    if (this.muted || this.musicMuted) return;
    if (!this.bgmAudio) {
      const a = new Audio(BGM_TRACKS[this.bgmIndex].url);
      a.loop = true;
      a.volume = this.bgmBaseVol;
      this.bgmAudio = a;
    }
    this.bgmStarted = true;
    this.bgmAudio.volume = this.danceAudio ? 0.02 : this.bgmBaseVol;
    this.bgmAudio.play().catch(() => {
      this.bgmStarted = false;
    });
  }

  public cycleAmbientTrack(): string {
    this.bgmIndex = (this.bgmIndex + 1) % BGM_TRACKS.length;
    if (this.bgmAudio) {
      this.bgmAudio.pause();
      this.bgmAudio = null;
    }
    this.bgmStarted = false;
    this.startAmbientMusic();
    return BGM_TRACKS[this.bgmIndex].name;
  }

  public getAmbientTrackName(): string {
    return BGM_TRACKS[this.bgmIndex].name;
  }

  public setMusicMuted(m: boolean) {
    this.musicMuted = m;
    if (m) {
      if (this.bgmAudio) this.bgmAudio.pause();
    } else if (!this.muted) {
      this.startAmbientMusic();
    }
  }

  public isMusicMuted() {
    return this.musicMuted;
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (m) {
      this.stopFanHum();
      this.stopMusicLoop();
      if (this.bgmAudio) this.bgmAudio.pause();
    } else if (!this.musicMuted) {
      this.startAmbientMusic();
    }
  }

  public isMuted() {
    return this.muted;
  }

  private playClip(
    key: SoundKey,
    volume = 0.75,
    baseRate = 1.0,
    rateJitter = 0.05,
    delaySec = 0
  ) {
    if (this.muted) return;
    const ctx = this.ensureCtx();

    const trigger = (buf: AudioBuffer) => {
      if (this.muted) return;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = Math.max(
        0.5,
        baseRate + (Math.random() * 2 - 1) * rateJitter
      );
      const g = ctx.createGain();
      g.gain.value = volume;
      src.connect(g).connect(ctx.destination);
      src.start(ctx.currentTime + delaySec);
    };

    const cached = this.buffers.get(key);
    if (cached) {
      trigger(cached);
    } else {
      void this.loadSound(key).then((buf) => {
        if (buf) trigger(buf);
      });
    }
  }

  private envGain(
    ctx: AudioContext,
    peak: number,
    attack: number,
    decay: number,
    startTime = ctx.currentTime
  ): GainNode {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), startTime + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + attack + decay);
    g.connect(ctx.destination);
    return g;
  }

  public playUIClick(pitch = 680) {
    const rate = Math.max(0.85, Math.min(1.25, 1.0 + (pitch - 680) / 1500));
    this.playClip('real_ui', 0.52, rate, 0.06);
  }

  public playBombFuse() {
    this.playClip('fuse', 0.65, 1.0, 0.04);
  }

  public playExplosion() {
    this.playClip('boom', 0.9, 1.0, 0.04);
    this.playClip(pick(['real_yelp', 'real_yelp2', 'real_yelp3']), 0.6, 1.24, 0.06, 0.14);
    this.playClip('cough', 0.72, 1.0, 0.06, 0.85);
  }

  public playCough() {
    this.playClip('cough', 0.75, 1.0, 0.08);
  }

  public playSlingshotStretch(pull = 0.5) {
    this.playClip('stretch', 0.35, 0.8 + pull * 0.45, 0.04);
  }

  public playSlingshotLaunch() {
    this.playClip(pick(['twang1', 'twang2', 'real_boing3']), 0.68, 1.12, 0.08);
    this.playClip('whoosh', 0.68, 1.18, 0.08, 0.03);
  }

  public playBoingHit() {
    this.playClip(pick(['real_boing1', 'real_boing2', 'real_boing3', 'real_boing4', 'twang1', 'twang2']), 0.8, 1.06, 0.08);
    this.playClip(pick(['real_effort', 'real_grunt']), 0.62, 1.22, 0.07, 0.08);
  }

  public playHammerBonk() {
    this.playClip('bonk', 0.88, 1.0, 0.05);
    this.playClip(pick(['real_yelp', 'real_yelp2']), 0.68, 1.28, 0.08, 0.08);
    this.playClip('real_boing2', 0.52, 0.92, 0.06, 0.18);
  }

  public playFallThud() {
    this.playClip('fall_thud', 0.76, 1.05, 0.05);
    this.playClip(pick(['real_grunt', 'real_effort']), 0.6, 1.15, 0.08, 0.06);
    if (Math.random() < 0.45) {
      this.playClip('sad_trumpet', 0.55, 1.05, 0.04, 0.18);
    }
  }

  public playGiggle() {
    this.playClip(pick(['real_laugh1', 'real_laugh2', 'real_laugh3', 'sam_laugh_clip']), 0.78, 1.26, 0.08);
  }

  public playBubblePop() {
    this.playClip('bubble_pop', 0.72, 1.05, 0.18);
  }

  public playWindBurst() {
    this.playClip('whoosh', 0.68, 0.94, 0.08);
  }

  public startFanHum() {
    if (this.muted || this.fanSrc) return;
    const ctx = this.ensureCtx();
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer!;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 320;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.09, ctx.currentTime + 0.35);
    src.connect(lp).connect(g).connect(ctx.destination);
    src.start();
    this.fanSrc = src;
    this.fanGain = g;
  }

  public stopFanHum() {
    if (this.fanSrc && this.ctx && this.fanGain) {
      const t = this.ctx.currentTime;
      this.fanGain.gain.linearRampToValueAtTime(0.0001, t + 0.15);
      try {
        this.fanSrc.stop(t + 0.18);
      } catch {}
    }
    this.fanSrc = null;
    this.fanGain = null;
  }

  public playWaterSplash() {
    this.playClip('splash', 0.86, 1.0, 0.06);
    this.playClip('real_effort', 0.52, 1.28, 0.06, 0.14);
  }

  public playPaintSplat() {
    this.playClip('splat', 0.82, 1.02, 0.1);
    this.playClip('poof', 0.45, 1.15, 0.08, 0.04);
  }

  public playSpringPunch() {
    this.playClip('punch', 0.86, 1.0, 0.05);
    this.playClip(pick(['real_boing2', 'real_boing4']), 0.74, 1.05, 0.06, 0.04);
    this.playClip(pick(['real_yelp', 'real_yelp3']), 0.68, 1.24, 0.08, 0.16);
  }

  public playFaceStretch(amount = 0.5) {
    this.playClip(pick(['stretch', 'twang1']), 0.45, 0.85 + amount * 0.45, 0.05);
  }

  public playEarYelp() {
    this.playClip(pick(['real_yelp', 'real_yelp2', 'real_yelp3']), 0.72, 1.32, 0.08);
  }

  public playNoseBoop() {
    if (Math.random() < 0.25) {
      this.playClip('foghorn', 0.55, 1.15, 0.06);
    } else {
      this.playClip(pick(['real_boing1', 'real_boing3', 'twang2']), 0.76, 1.25, 0.08);
    }
  }

  public playSneeze() {
    this.playClip('sneeze', 0.88, 1.05, 0.05);
  }

  public playPurr() {
    this.playClip('purr', 0.75, 1.0, 0.05);
  }

  public playDizzySpin() {
    this.playClip('spin', 0.78, 1.0, 0.05);
    this.playClip('wobble', 0.6, 1.05, 0.06, 0.42);
  }

  public playFreezeRay() {
    this.playClip('real_laser', 0.65, 1.05, 0.04);
    this.playClip('freeze', 0.82, 1.0, 0.04, 0.08);
  }

  public playIceShatter() {
    this.playClip('shatter', 0.82, 1.0, 0.06);
    this.playClip(pick(['real_laugh1', 'real_laugh3']), 0.6, 1.32, 0.06, 0.12);
  }

  public playGravityToggle(low: boolean) {
    this.playClip('real_powerup', 0.76, low ? 1.15 : 0.78, 0.04);
  }

  public playElectricZap() {
    this.playClip('zap', 0.86, 1.0, 0.06);
    this.playClip(pick(['real_yelp', 'real_yelp2']), 0.64, 1.35, 0.08, 0.08);
  }

  public playYawn() {
    this.playClip('real_breath', 0.62, 0.88, 0.04);
    this.playClip('yawn', 0.55, 1.0, 0.04, 0.12);
  }

  public playSecretUnlock() {
    this.playClip('real_secret', 0.82, 1.0, 0.02);
    this.playClip('real_belltree', 0.6, 1.05, 0.04, 0.15);
  }

  public playMagicFireworks() {
    this.playClip('real_magic', 0.8, 1.0, 0.04);
    this.playClip('fireworks', 0.82, 1.0, 0.05, 0.12);
  }

  public playCoinRain() {
    this.playClip('real_magic', 0.7, 1.05, 0.05);
    this.playClip('real_coin', 0.75, 1.0, 0.06, 0.08);
    this.playClip('real_coin', 0.65, 1.15, 0.06, 0.24);
  }

  public playApplause() {
    this.playClip('applause', 0.82, 1.0, 0.04);
    this.playClip('real_victory', 0.65, 1.0, 0.02, 0.1);
  }

  public playShopBell() {
    this.playClip('shopbell', 0.72, 1.0, 0.05);
  }

  public playPoof() {
    this.playClip('poof', 0.75, 1.0, 0.06);
  }

  public playNinjaCry() {
    this.playClip(pick(['ninja_cry1', 'ninja_cry2']), 0.78, 1.15, 0.08);
    this.playClip('whoosh', 0.65, 1.25, 0.06, 0.05);
  }

  public playMagicPotion() {
    this.playClip('magic_potion', 0.78, 1.0, 0.05);
    this.playClip('real_belltree', 0.55, 1.1, 0.04, 0.18);
  }

  public playLaser() {
    this.playClip(pick(['laser1', 'laser2']), 0.55, 1.08, 0.12);
  }

  public playFanfare() {
    this.playClip('fanfare', 0.8, 1.0, 0.03);
  }

  public playDing() {
    this.playClip('ding', 0.68, 1.02, 0.04);
  }

  public playSadTrumpet() {
    this.playClip('sad_trumpet', 0.7, 1.0, 0.04);
  }

  public playFoghorn() {
    this.playClip('foghorn', 0.72, 1.0, 0.05);
  }

  public playTwang() {
    this.playClip(pick(['twang1', 'twang2']), 0.72, 1.05, 0.08);
  }

  public playPieSplat() {
    this.playClip('whoosh', 0.65, 1.25, 0.05);
    this.playClip('splat', 0.92, 0.88, 0.06, 0.16);
    this.playClip(pick(['real_yelp', 'real_yelp2']), 0.55, 1.25, 0.08, 0.25);
  }

  public playWhoopee() {
    const ctx = this.ensureCtx();
    if (ctx && !this.muted) {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(118, t);
      osc.frequency.exponentialRampToValueAtTime(52, t + 0.58);
      lfo.frequency.setValueAtTime(28, t);
      lfo.frequency.linearRampToValueAtTime(14, t + 0.58);
      lfoGain.gain.value = 32;
      lfo.connect(lfoGain).connect(osc.frequency);
      filter.type = 'lowpass';
      filter.frequency.value = 460;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.32, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start(t);
      lfo.start(t);
      osc.stop(t + 0.64);
      lfo.stop(t + 0.64);
    }
    this.playClip(pick(['real_laugh1', 'real_laugh2']), 0.55, 1.35, 0.06, 0.52);
  }

  public playHeliumSqueak() {
    this.playClip('poof', 0.5, 1.45, 0.05);
    this.playClip(pick(['real_laugh1', 'real_laugh2']), 0.78, 1.88, 0.06, 0.14);
    this.playClip(pick(['real_laugh3', 'sam_laugh_clip']), 0.72, 1.96, 0.06, 0.78);
  }

  public playSpiderScare() {
    this.playClip('whoosh', 0.5, 1.4, 0.04);
    this.playClip(pick(['real_yelp', 'real_yelp2', 'real_yelp3']), 0.85, 1.52, 0.05, 0.15);
    this.playClip('real_boing2', 0.55, 1.3, 0.05, 0.2);
  }

  public playBananaSlip() {
    this.playClip('whoosh', 0.72, 1.35, 0.05);
    this.playClip('bonk', 0.86, 0.92, 0.06, 0.34);
    this.playClip('sad_trumpet', 0.45, 1.05, 0.04, 0.58);
  }

  public playJackBox() {
    this.playClip('real_belltree', 0.55, 1.1, 0.04);
    this.playClip(pick(['real_boing1', 'real_boing4']), 0.88, 1.12, 0.04, 0.56);
    this.playClip(pick(['real_yelp', 'real_yelp3']), 0.72, 1.42, 0.06, 0.62);
  }

  public playBubblegumPop() {
    this.playClip('stretch', 0.55, 1.25, 0.04);
    this.playClip('bubble_pop', 0.96, 0.85, 0.04, 1.28);
    this.playClip('splat', 0.5, 1.3, 0.06, 1.32);
  }

  public playBucketTrap() {
    this.playClip('bonk', 0.52, 1.35, 0.05, 0.25);
    this.playClip('splash', 0.92, 0.96, 0.06, 0.38);
    this.playClip(pick(['real_yelp2', 'real_effort']), 0.6, 1.35, 0.06, 0.55);
  }

  public playFoodEat(food: FoodType) {
    this.playClip('chomp', 0.82, 1.02, 0.08);
    if (food === 'chili') {
      this.playClip('chili_fire', 0.86, 1.0, 0.04, 0.55);
      this.playClip('real_yelp2', 0.64, 1.35, 0.06, 0.62);
    } else if (food === 'icecream') {
      this.playClip('freeze', 0.72, 1.08, 0.05, 0.6);
    } else {
      this.playClip(pick(['real_laugh2', 'real_laugh3', 'sam_laugh_clip']), 0.58, 1.28, 0.06, 0.62);
    }
  }

  public playInstrument(inst: InstrumentType) {
    if (this.muted || inst === 'none') return;
    if (inst === 'guitar') {
      this.playClip(pick(['real_guitar', 'real_guitar2', 'real_acoustic', 'real_banjo']), 0.82, 1.0, 0.03);
      return;
    }
    if (inst === 'drum') {
      this.playClip(pick(['real_drum', 'real_drum2']), 0.84, 1.0, 0.04);
      this.playClip('confetti', 0.45, 1.1, 0.05, 0.35);
      return;
    }
    if (inst === 'microphone') {
      this.playClip(pick(['real_laugh1', 'real_laugh3']), 0.6, 1.25, 0.06);
      const ctx = this.ensureCtx();
      const t = ctx.currentTime;
      const mel = [440, 493.9, 587.3, 659.2, 587.3, 493.9, 523.2];
      mel.forEach((f, idx) => {
        const dt = t + 0.15 + idx * 0.19;
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, dt);
        osc.connect(this.envGain(ctx, 0.16, 0.02, 0.18, dt));
        osc.start(dt);
        osc.stop(dt + 0.2);
      });
    }
  }

  public startMusicLoop(style: DanceStyle) {
    this.stopMusicLoop();
    if (this.muted) return;
    this.playClip('confetti', 0.52, 1.05, 0.05);

    // Duck background chill track while dance track plays
    if (this.bgmAudio) this.bgmAudio.volume = 0.02;

    const a = new Audio(DANCE_TRACKS[style]);
    a.loop = true;
    a.volume = 0.38;
    this.danceAudio = a;
    a.play().catch(() => {});
  }

  public stopMusicLoop() {
    if (this.danceAudio) {
      this.danceAudio.pause();
      this.danceAudio.currentTime = 0;
      this.danceAudio = null;
    }
    if (this.bgmAudio && !this.muted && !this.musicMuted) {
      this.bgmAudio.volume = this.bgmBaseVol;
    }
  }

  public playCameraShutter() {
    this.playClip('shutter', 0.82, 1.0, 0.04);
  }

  public async startVoiceRecording(): Promise<boolean> {
    this.ensureCtx();
    if (this.bgmAudio) this.bgmAudio.volume = 0.02;
    this.recordedChunks = [];
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        return false;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) this.recordedChunks.push(e.data);
      };
      this.mediaRecorder = mr;
      mr.start();
      return true;
    } catch {
      this.mediaRecorder = null;
      return false;
    }
  }

  public stopVoiceRecordingAndMimic(
    onAmplitude: (amp: number) => void,
    onDone: () => void,
    usedRealMic: boolean
  ) {
    cancelAnimationFrame(this.mimicRaf);

    const restoreBgm = () => {
      if (this.bgmAudio && !this.muted && !this.musicMuted && !this.danceAudio) {
        this.bgmAudio.volume = this.bgmBaseVol;
      }
    };

    if (!usedRealMic || !this.mediaRecorder) {
      this.playFallbackMimic(onAmplitude, () => {
        restoreBgm();
        onDone();
      });
      return;
    }

    const mr = this.mediaRecorder;
    this.mediaRecorder = null;

    mr.onstop = async () => {
      mr.stream.getTracks().forEach((tr) => tr.stop());
      if (this.recordedChunks.length === 0) {
        this.playFallbackMimic(onAmplitude, () => {
          restoreBgm();
          onDone();
        });
        return;
      }
      try {
        const blob = new Blob(this.recordedChunks, { type: mr.mimeType || 'audio/webm' });
        const buf = await blob.arrayBuffer();
        const ctx = this.ensureCtx();
        const audioBuf = await ctx.decodeAudioData(buf);

        const src = ctx.createBufferSource();
        src.buffer = audioBuf;
        src.playbackRate.value = 1.38;

        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        const data = new Uint8Array(analyser.frequencyBinCount);

        src.connect(analyser);
        if (!this.muted) analyser.connect(ctx.destination);

        let finished = false;
        src.onended = () => {
          finished = true;
          cancelAnimationFrame(this.mimicRaf);
          onAmplitude(0);
          restoreBgm();
          onDone();
        };
        src.start();

        const loop = () => {
          if (finished) return;
          analyser.getByteTimeDomainData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) {
            const v = (data[i] - 128) / 128;
            sum += v * v;
          }
          onAmplitude(Math.min(1, Math.sqrt(sum / data.length) * 4.5));
          this.mimicRaf = requestAnimationFrame(loop);
        };
        this.mimicRaf = requestAnimationFrame(loop);
      } catch {
        this.playFallbackMimic(onAmplitude, () => {
          restoreBgm();
          onDone();
        });
      }
    };

    try {
      mr.stop();
    } catch {
      this.playFallbackMimic(onAmplitude, () => {
        restoreBgm();
        onDone();
      });
    }
  }

  private playFallbackMimic(onAmplitude: (amp: number) => void, onDone: () => void) {
    this.playClip(pick(['real_laugh1', 'real_laugh2', 'real_laugh3']), 0.72, 1.32, 0.05);
    const start = performance.now();
    const totalMs = 1150;

    const tick = () => {
      const elapsed = performance.now() - start;
      if (elapsed >= totalMs) {
        onAmplitude(0);
        onDone();
        return;
      }
      const phase = (elapsed % 160) / 160;
      const amp = Math.sin(phase * Math.PI) * (0.65 + 0.35 * Math.sin(elapsed * 0.03));
      onAmplitude(Math.max(0, Math.min(1, amp)));
      this.mimicRaf = requestAnimationFrame(tick);
    };
    this.mimicRaf = requestAnimationFrame(tick);
  }
}

export const soundEngine = new SoundEngine();
