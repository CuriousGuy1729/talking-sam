import React, { Component, useEffect, useRef, useState } from 'react';
import { GameEngine } from './engine/GameEngine';
import { GameSnapshot, RewardToast, SamReactionBubble, SecretToast } from './types/game';
import { STARTER_UNLOCKS } from './engine/ProgressionStore';
import { MoodHUD } from './components/MoodHUD';
import { DragPayload, Toolbar } from './components/Toolbar';
import { PhotoBoothModal } from './components/PhotoBoothModal';
import { HubTab, ShopTasksModal } from './components/ShopTasksModal';
import { soundEngine } from './audio/SoundEngine';

const INITIAL_SNAPSHOT: GameSnapshot = {
  mood: 'playful',
  annoyance: 10,
  affection: 55,
  energy: 85,
  recentHistory: [],
  activeMode: 'interact',
  fanActive: false,
  lowGravity: false,
  mirrorMode: false,
  activeDance: null,
  activeInstrument: 'none',
  costume: { hat: 'none', glasses: 'none', accessory: 'none' },
  isFrozen: false,
  hasSoot: false,
  hasPaint: false,
  isWet: false,
  voiceState: 'idle',
  secretsFound: 0,
  totalSecrets: 10,
  coins: 40,
  diamonds: 2,
  unlockedItems: [...STARTER_UNLOCKS],
  upgrades: [],
  playtimeSeconds: 0,
  nextGiftInSec: 60,
  giftReady: false,
  giftStreak: 0,
  activeTasks: [],
  completedTasksCount: 0,
  dailyDay: 1,
  dailyClaimedToday: false,
  freeSpinReady: true,
  nextSpinInSec: 0,
  bgmTrackName: 'Sunny Chill',
  musicMuted: false,
};

class GameErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || 'Unexpected rendering error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen w-screen flex-col items-center justify-center bg-slate-950 p-6 text-center text-white">
          <div className="max-w-sm rounded-3xl border-2 border-white/25 bg-slate-900 p-6 shadow-2xl">
            <h2 className="text-lg font-black text-orange-400">Talking Sam Hit a Snag</h2>
            <p className="mt-2 text-xs text-slate-300">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 rounded-full bg-orange-400 border-2 border-white border-b-4 border-b-orange-700 px-5 py-2 text-xs font-black text-slate-950 hover:brightness-105 cursor-pointer"
            >
              Reload Studio
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [loading, setLoading] = useState(true);
  const [fadeOutLoader, setFadeOutLoader] = useState(false);
  const [loadProgress, setLoadProgress] = useState({ pct: 15, label: 'Waking up Sam...' });
  const [engineError, setEngineError] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<GameSnapshot>(INITIAL_SNAPSHOT);
  const [bubble, setBubble] = useState<SamReactionBubble | null>(null);
  const [secretToast, setSecretToast] = useState<SecretToast | null>(null);
  const [rewardToast, setRewardToast] = useState<RewardToast | null>(null);
  const [muted, setMuted] = useState(false);
  const [photoBoothOpen, setPhotoBoothOpen] = useState(false);
  const [shopModalTab, setShopModalTab] = useState<HubTab | null>(null);

  const bubbleTimeoutRef = useRef<number | null>(null);
  const secretTimeoutRef = useRef<number | null>(null);
  const rewardTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    if (!mountRef.current) return;

    const finishLoading = () => {
      setLoadProgress({ pct: 100, label: 'Ready to Play!' });
      setFadeOutLoader(true);
      window.setTimeout(() => setLoading(false), 260);
    };

    try {
      const engine = new GameEngine(
        mountRef.current,
        (snap) => setSnapshot(snap),
        (b) => {
          setBubble(b);
          if (bubbleTimeoutRef.current) clearTimeout(bubbleTimeoutRef.current);
          bubbleTimeoutRef.current = window.setTimeout(() => setBubble(null), 3000);
        },
        (pct, label) => setLoadProgress({ pct, label }),
        finishLoading,
        (errMsg) => {
          setEngineError(errMsg);
          setLoading(false);
        },
        (toast) => {
          setSecretToast(toast);
          if (secretTimeoutRef.current) clearTimeout(secretTimeoutRef.current);
          secretTimeoutRef.current = window.setTimeout(() => setSecretToast(null), 3600);
        },
        (reward) => {
          setRewardToast(reward);
          if (rewardTimeoutRef.current) clearTimeout(rewardTimeoutRef.current);
          rewardTimeoutRef.current = window.setTimeout(() => setRewardToast(null), 3400);
        }
      );
      engineRef.current = engine;

      return () => {
        if (bubbleTimeoutRef.current) clearTimeout(bubbleTimeoutRef.current);
        if (secretTimeoutRef.current) clearTimeout(secretTimeoutRef.current);
        if (rewardTimeoutRef.current) clearTimeout(rewardTimeoutRef.current);
        engine.dispose();
        engineRef.current = null;
      };
    } catch (err) {
      setEngineError(
        err instanceof Error ? err.message : 'Unable to start 3D graphics in this browser.'
      );
      setLoading(false);
    }
  }, []);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleDropOnCanvas = (e: React.DragEvent) => {
    e.preventDefault();
    soundEngine.unlock();
    const raw = e.dataTransfer.getData('application/json');
    if (!raw || !engineRef.current || !mountRef.current) return;
    try {
      const payload: DragPayload = JSON.parse(raw);
      const rect = mountRef.current.getBoundingClientRect();
      const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const eng = engineRef.current;

      if (payload.kind === 'bomb') eng.triggerBombAtRay(ndcX * 0.65);
      else if (payload.kind === 'hammer') eng.triggerGiantHammer();
      else if (payload.kind === 'water') eng.triggerWaterSplash();
      else if (payload.kind === 'bubbles') eng.triggerBubbleMachine();
      else if (payload.kind === 'punch') eng.triggerSpringPunch();
      else if (payload.kind === 'freeze') eng.triggerFreezeRay();
      else if (payload.kind === 'shock') eng.triggerElectricShock();
      else if (payload.kind === 'food' && payload.food) eng.tossFood(payload.food);
    } catch {}
  };

  const openPhotoBooth = () => {
    setPhotoBoothOpen(true);
    engineRef.current?.setPhotoBooth(true, 'hero', 'room');
  };

  const closePhotoBooth = () => {
    setPhotoBoothOpen(false);
    engineRef.current?.setPhotoBooth(false);
  };

  return (
    <GameErrorBoundary>
      <div
        className="relative w-screen h-screen overflow-hidden bg-[#070a12]"
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDropOnCanvas}
      >
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {loading && (
          <div
            className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-b from-sky-500 via-indigo-600 to-purple-700 transition-opacity duration-250 ${
              fadeOutLoader ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
          >
            <div className="relative flex items-center justify-center mb-5">
              <div className="absolute h-28 w-28 rounded-full bg-yellow-300/40 blur-2xl animate-pulse" />
              <div className="relative h-20 w-20 rounded-3xl bg-gradient-to-br from-amber-300 to-orange-500 border-4 border-white shadow-2xl flex items-center justify-center animate-bounce">
                <svg viewBox="0 0 36 36" className="w-12 h-12" fill="none">
                  <path d="M7 10L12 16L18 14L24 16L29 10L27 23C25 27 22 29 18 29C14 29 11 27 9 23L7 10Z" fill="#7C2D12" />
                  <path d="M10 21C12 25 14.5 28 18 28C21.5 28 24 25 26 21C23 20 20 21 18 22C16 21 13 20 10 21Z" fill="#FFF7ED" />
                  <circle cx="14" cy="19" r="1.8" fill="#10B981" />
                  <circle cx="22" cy="19" r="1.8" fill="#10B981" />
                  <ellipse cx="18" cy="22.5" rx="2" ry="1.4" fill="#1E1B18" />
                </svg>
              </div>
            </div>

            <h1 className="text-2xl font-black tracking-wide text-white drop-shadow-md">TALKING SAM!</h1>
            <p className="text-xs font-bold text-sky-100 mt-1 mb-4">{loadProgress.label}</p>

            <div className="w-60 h-4 rounded-full bg-black/25 border-2 border-white/60 p-0.5 overflow-hidden shadow-inner">
              <div
                className="h-full rounded-full bg-gradient-to-r from-yellow-300 via-amber-400 to-emerald-400 transition-all duration-200"
                style={{ width: `${loadProgress.pct}%` }}
              />
            </div>
            <span className="text-xs font-black text-yellow-200 mt-2">{loadProgress.pct}%</span>
          </div>
        )}

        {engineError && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-6 text-center">
            <div className="max-w-sm rounded-3xl border-2 border-white/20 bg-slate-900 p-6 shadow-2xl">
              <h2 className="text-base font-black text-orange-400">3D Graphics Unavailable</h2>
              <p className="mt-2 text-xs text-slate-300 leading-relaxed">{engineError}</p>
              <button
                onClick={() => window.location.reload()}
                className="mt-4 rounded-full bg-orange-400 border-2 border-white border-b-4 border-b-orange-700 px-5 py-2 text-xs font-black text-slate-950 hover:brightness-105 cursor-pointer"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {!photoBoothOpen && !engineError && (
          <>
            <MoodHUD
              snapshot={snapshot}
              bubble={bubble}
              secretToast={secretToast}
              rewardToast={rewardToast}
              muted={muted}
              onToggleMute={handleToggleMute}
              onCycleMusic={() => engineRef.current?.cycleMusicTrack()}
              onToggleVoiceMimic={() => engineRef.current?.toggleVoiceMimic()}
              onWashClean={() => engineRef.current?.washSamClean()}
              onResetInteract={() => engineRef.current?.setToolMode('interact')}
              onClaimGift={() => engineRef.current?.claimPlaytimeGift()}
              onOpenShopTasks={(tab = 'quests') => setShopModalTab(tab)}
            />

            <Toolbar
              snapshot={snapshot}
              onSelectMode={(m) => engineRef.current?.setToolMode(m)}
              onTriggerBomb={() => engineRef.current?.triggerBombAtRay()}
              onTriggerHammer={() => engineRef.current?.triggerGiantHammer()}
              onTriggerBubbles={() => engineRef.current?.triggerBubbleMachine()}
              onTriggerWater={() => engineRef.current?.triggerWaterSplash()}
              onToggleFan={() => engineRef.current?.toggleGiantFan()}
              onTriggerSpringPunch={() => engineRef.current?.triggerSpringPunch()}
              onTriggerNoseBoop={() => engineRef.current?.triggerNoseBoop()}
              onTriggerFreeze={() => engineRef.current?.triggerFreezeRay()}
              onToggleGravity={() => engineRef.current?.toggleGravitySwitch()}
              onTriggerShock={() => engineRef.current?.triggerElectricShock()}
              onStartDance={(s) => engineRef.current?.startDance(s)}
              onToggleInstrument={(i) => engineRef.current?.toggleInstrument(i)}
              onTossFood={(f) => engineRef.current?.tossFood(f)}
              onSetCostume={(c) => engineRef.current?.setCostume(c)}
              onOpenPhotoBooth={openPhotoBooth}
              onTriggerSuperJump={() => engineRef.current?.triggerSuperJump()}
              onTriggerNinjaMode={() => engineRef.current?.triggerNinjaMode()}
              onTriggerPartyPopper={() => engineRef.current?.triggerPartyPopper()}
              onTriggerRocketBoots={() => engineRef.current?.triggerRocketBoots()}
              onTriggerLullaby={() => engineRef.current?.triggerLullaby()}
              onTriggerPillowFight={() => engineRef.current?.triggerPillowFight()}
              onTriggerMagicPotion={() => engineRef.current?.triggerMagicPotion()}
              onTriggerFireworks={() => engineRef.current?.triggerFireworksShow()}
              onTriggerDiscoBall={() => engineRef.current?.triggerDiscoBall()}
              onTriggerPieSplat={() => engineRef.current?.triggerPieSplat()}
              onTriggerWhoopee={() => engineRef.current?.triggerWhoopee()}
              onTriggerHelium={() => engineRef.current?.triggerHelium()}
              onTriggerSpider={() => engineRef.current?.triggerSpider()}
              onTriggerBanana={() => engineRef.current?.triggerBanana()}
              onTriggerJackBox={() => engineRef.current?.triggerJackBox()}
              onTriggerBubblegum={() => engineRef.current?.triggerBubblegum()}
              onTriggerBucketTrap={() => engineRef.current?.triggerBucketTrap()}
              onPurchaseItem={(id) =>
                engineRef.current?.purchaseShopItem(id) ?? { ok: false, reason: 'Engine loading' }
              }
              onOpenShopTasks={(tab = 'quests') => setShopModalTab(tab)}
            />
          </>
        )}

        <ShopTasksModal
          open={Boolean(shopModalTab)}
          snapshot={snapshot}
          initialTab={shopModalTab ?? 'quests'}
          onClose={() => setShopModalTab(null)}
          onClaimGift={() => engineRef.current?.claimPlaytimeGift()}
          onClaimDaily={() => engineRef.current?.claimDailyReward()}
          onSpinWheel={(mode) =>
            engineRef.current?.spinLuckyWheel(mode) ?? {
              ok: false,
              reason: 'Engine loading',
              coins: 0,
              diamonds: 0,
            }
          }
          onPurchase={(id) =>
            engineRef.current?.purchaseShopItem(id) ?? { ok: false, reason: 'Engine loading' }
          }
        />

        <PhotoBoothModal
          open={photoBoothOpen}
          onClose={closePhotoBooth}
          onChangePose={(pose) => engineRef.current?.setPhotoBooth(true, pose)}
          onChangeBackdrop={(bg) => engineRef.current?.setBackdrop(bg)}
          onCapture={() => engineRef.current?.capturePhotoDataUrl() ?? ''}
        />
      </div>
    </GameErrorBoundary>
  );
}

export default App;
