import React from 'react';
import { GameSnapshot, MoodType, RewardToast, SamReactionBubble, SecretToast } from '../types/game';
import { HubTab } from './ShopTasksModal';

interface MoodHUDProps {
  snapshot: GameSnapshot;
  bubble: SamReactionBubble | null;
  secretToast: SecretToast | null;
  rewardToast: RewardToast | null;
  muted: boolean;
  onToggleMute: () => void;
  onCycleMusic: () => void;
  onToggleVoiceMimic: () => void;
  onWashClean: () => void;
  onResetInteract: () => void;
  onClaimGift: () => void;
  onOpenShopTasks: (tab?: HubTab) => void;
}

const MOOD_BADGE: Record<MoodType, { emoji: string; label: string; bg: string }> = {
  happy: { emoji: '😄', label: 'Happy', bg: 'from-emerald-400 to-green-500 border-green-700' },
  angry: { emoji: '😠', label: 'Grumpy', bg: 'from-rose-400 to-red-600 border-red-800' },
  confused: { emoji: '😵', label: 'Dizzy', bg: 'from-amber-300 to-orange-500 border-orange-700' },
  sleepy: { emoji: '😴', label: 'Sleepy', bg: 'from-indigo-400 to-violet-600 border-violet-800' },
  excited: { emoji: '🤩', label: 'Hyped!', bg: 'from-pink-400 to-fuchsia-600 border-fuchsia-800' },
  scared: { emoji: '😱', label: 'Spooked', bg: 'from-sky-400 to-blue-600 border-blue-800' },
  playful: { emoji: '😜', label: 'Playful', bg: 'from-orange-300 to-amber-500 border-amber-700' },
};

export const MoodHUD: React.FC<MoodHUDProps> = ({
  snapshot,
  bubble,
  secretToast,
  rewardToast,
  muted,
  onToggleMute,
  onCycleMusic,
  onToggleVoiceMimic,
  onWashClean,
  onResetInteract,
  onClaimGift,
  onOpenShopTasks,
}) => {
  const m = MOOD_BADGE[snapshot.mood];

  return (
    <>
      <div className="pointer-events-none fixed top-0 left-0 right-0 z-20 p-3 flex items-start justify-between gap-2">
        {/* Top-Left: Sam Mood & Playtime Gift */}
        <div className="pointer-events-auto flex flex-col gap-2 items-start">
          <div
            className={`candy-gloss flex items-center gap-2 rounded-full bg-gradient-to-b ${m.bg} border-b-4 px-3.5 py-1.5 shadow-lg text-white`}
          >
            <span className="text-lg leading-none">{m.emoji}</span>
            <span className="font-black text-xs sm:text-sm tracking-wide drop-shadow">{m.label}</span>
          </div>

          <button
            type="button"
            onClick={() => (snapshot.giftReady ? onClaimGift() : onOpenShopTasks('quests'))}
            className={`candy-gloss flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black border-b-4 shadow-lg transition-all cursor-pointer active:translate-y-0.5 ${
              snapshot.giftReady
                ? 'bg-gradient-to-b from-amber-300 to-orange-500 border-orange-700 text-amber-950 animate-bounce'
                : 'bg-slate-900/75 hover:bg-slate-900/90 border-slate-950 text-white backdrop-blur-md'
            }`}
          >
            <span className="text-sm">🎁</span>
            <span>{snapshot.giftReady ? 'OPEN GIFT!' : `Gift ${snapshot.nextGiftInSec}s`}</span>
          </button>

          {snapshot.lowGravity && (
            <div className="px-3 py-1 rounded-full bg-violet-600/85 border-2 border-violet-300/60 text-xs font-black text-white shadow">
              🚀 Zero-G On!
            </div>
          )}
        </div>

        {/* Top-Center: Currency + Spin + Quests + Shop */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => onOpenShopTasks('shop')}
            className="candy-gloss flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-b from-amber-300 to-amber-500 border-b-4 border-amber-700 text-amber-950 font-black text-xs shadow-lg cursor-pointer hover:brightness-105 active:translate-y-0.5"
            title="Open Toy Shop"
          >
            <span>🪙</span>
            <span>{snapshot.coins}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenShopTasks('shop')}
            className="candy-gloss flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-b from-cyan-300 to-sky-500 border-b-4 border-sky-700 text-sky-950 font-black text-xs shadow-lg cursor-pointer hover:brightness-105 active:translate-y-0.5"
            title="Open Toy Shop"
          >
            <span>💎</span>
            <span>{snapshot.diamonds}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenShopTasks('spin')}
            className={`candy-gloss relative flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black border-b-4 shadow-lg cursor-pointer transition-all active:translate-y-0.5 ${
              snapshot.freeSpinReady || !snapshot.dailyClaimedToday
                ? 'bg-gradient-to-b from-pink-400 to-rose-600 border-rose-800 text-white animate-wiggle'
                : 'bg-gradient-to-b from-indigo-500 to-purple-700 border-purple-900 text-white'
            }`}
          >
            <span>🎡</span>
            <span className="hidden sm:inline">Lucky Spin</span>
            {(snapshot.freeSpinReady || !snapshot.dailyClaimedToday) && (
              <span className="w-2.5 h-2.5 rounded-full bg-yellow-300 border border-rose-900 animate-ping" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onOpenShopTasks('quests')}
            className="candy-gloss flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-b from-emerald-400 to-teal-600 border-b-4 border-teal-800 text-white font-black text-xs shadow-lg cursor-pointer hover:brightness-110 active:translate-y-0.5"
          >
            <span>🎯</span>
            <span className="hidden sm:inline">Quests</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenShopTasks('shop')}
            className="candy-gloss flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-b from-violet-400 to-indigo-600 border-b-4 border-indigo-800 text-white font-black text-xs shadow-lg cursor-pointer hover:brightness-110 active:translate-y-0.5"
          >
            <span>🧸</span>
            <span className="hidden sm:inline">Shop</span>
          </button>
        </div>

        {/* Top-Right: Secrets, Music, Voice Mimic, Wash/Reset */}
        <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap justify-end">
          <div
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-slate-900/75 backdrop-blur-md border border-amber-300/40 text-amber-200 font-black text-xs shadow-lg"
            title="Discover hidden interactive secrets!"
          >
            <span>⭐</span>
            <span>
              {snapshot.secretsFound}/{snapshot.totalSecrets}
            </span>
          </div>

          <button
            type="button"
            onClick={onCycleMusic}
            className="hidden md:flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-slate-900/75 hover:bg-slate-900/90 backdrop-blur-md border border-white/20 text-white font-extrabold text-xs shadow-lg cursor-pointer"
            title="Switch chill background track"
          >
            <span>🎵</span>
            <span className="max-w-[92px] truncate">{snapshot.bgmTrackName}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className={`w-9 h-9 rounded-full border-b-4 text-sm font-black shadow-lg flex items-center justify-center cursor-pointer active:translate-y-0.5 ${
              muted
                ? 'bg-slate-700 border-slate-900 text-white/60'
                : 'bg-gradient-to-b from-sky-400 to-blue-600 border-blue-800 text-white'
            }`}
            title={muted ? 'Unmute sounds' : 'Mute sounds'}
          >
            {muted ? '🔇' : '🔊'}
          </button>

          {(snapshot.hasSoot || snapshot.hasPaint) && (
            <button
              type="button"
              onClick={onWashClean}
              className="candy-gloss px-3 py-1.5 rounded-full bg-gradient-to-b from-sky-400 to-cyan-600 border-b-4 border-cyan-800 text-white text-xs font-black shadow-lg cursor-pointer animate-bounce"
            >
              🚿 Wash!
            </button>
          )}

          <button
            type="button"
            onClick={onToggleVoiceMimic}
            className={`candy-gloss flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black border-b-4 shadow-lg cursor-pointer transition-all active:translate-y-0.5 ${
              snapshot.voiceState === 'recording'
                ? 'bg-gradient-to-b from-rose-400 to-red-600 border-red-800 text-white animate-pulse'
                : snapshot.voiceState === 'mimicking'
                  ? 'bg-gradient-to-b from-emerald-400 to-green-600 border-green-800 text-white'
                  : 'bg-gradient-to-b from-fuchsia-400 to-purple-600 border-purple-800 text-white hover:brightness-110'
            }`}
          >
            <span>{snapshot.voiceState === 'recording' ? '⏹️' : snapshot.voiceState === 'mimicking' ? '🗣️' : '🎙️'}</span>
            <span className="hidden sm:inline">
              {snapshot.voiceState === 'recording'
                ? 'Stop'
                : snapshot.voiceState === 'mimicking'
                  ? 'Talking!'
                  : 'Talk'}
            </span>
          </button>

          <button
            type="button"
            onClick={onResetInteract}
            className="px-2.5 py-1.5 rounded-full bg-slate-900/75 hover:bg-slate-900/90 backdrop-blur-md border border-white/20 text-white/90 text-xs font-extrabold shadow-lg cursor-pointer"
            title="Reset pointer mode to Touch"
          >
            ↺
          </button>
        </div>
      </div>

      {/* Sam's Comic Speech Bubble */}
      {bubble && (
        <div
          key={bubble.id}
          className="pointer-events-none fixed top-20 sm:top-16 left-1/2 -translate-x-1/2 z-20 animate-pop-in"
        >
          <div className="relative rounded-3xl bg-white text-slate-900 border-4 border-amber-400 px-5 py-2 shadow-[0_12px_28px_rgba(0,0,0,0.45)] max-w-xs sm:max-w-sm text-center">
            <p className="text-xs sm:text-sm font-black leading-snug">{bubble.text}</p>
            <div className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 w-4 h-4 bg-white border-r-4 border-b-4 border-amber-400 rotate-45" />
          </div>
        </div>
      )}

      {/* Secret Unlocked Toast */}
      {secretToast && (
        <div
          key={secretToast.id}
          className="pointer-events-none fixed top-32 left-1/2 -translate-x-1/2 z-30 animate-pop-in"
        >
          <div className="rounded-full bg-gradient-to-r from-amber-300 via-yellow-300 to-orange-400 text-amber-950 border-2 border-white px-5 py-2 shadow-2xl font-black text-xs flex items-center gap-2">
            <span>⭐ SECRET FOUND ({secretToast.count}/{secretToast.total}):</span>
            <span>{secretToast.title}</span>
          </div>
        </div>
      )}

      {/* Reward / Quest Toast */}
      {rewardToast && (
        <div
          key={rewardToast.id}
          className="pointer-events-none fixed top-24 right-4 z-30 animate-pop-in"
        >
          <div className="rounded-2xl bg-gradient-to-b from-emerald-400 to-teal-600 text-white border-2 border-white px-4 py-2 shadow-2xl font-black text-xs">
            <div>🎉 {rewardToast.title}</div>
            <div className="text-amber-200 mt-0.5">
              +{rewardToast.coins} 🪙 {rewardToast.diamonds > 0 ? `+${rewardToast.diamonds} 💎` : ''}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
