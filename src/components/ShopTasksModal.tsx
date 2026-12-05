import React, { useMemo, useState } from 'react';
import { DAILY_REWARDS, SHOP_ITEMS } from '../engine/ProgressionStore';
import { DISCORD_INVITE_URL } from '../constants/links';
import { GameSnapshot, ShopItemDef, ShopItemId } from '../types/game';
import { SpinWheel } from './SpinWheel';

export type HubTab = 'quests' | 'spin' | 'upgrades' | 'shop';

interface ShopTasksModalProps {
  open: boolean;
  initialTab: HubTab;
  snapshot: GameSnapshot;
  onClose: () => void;
  onPurchase: (id: ShopItemId) => { ok: boolean; reason?: string };
  onClaimGift: () => void;
  onClaimDaily: () => void;
  onSpinWheel: (mode: 'free' | 'coins' | 'diamonds') => {
    ok: boolean;
    reason?: string;
    label?: string;
    sliceIndex?: number;
    coins: number;
    diamonds: number;
    unlockedItem?: { label: string };
  } | null;
}

export const ShopTasksModal: React.FC<ShopTasksModalProps> = ({
  open,
  initialTab,
  snapshot,
  onClose,
  onPurchase,
  onClaimGift,
  onClaimDaily,
  onSpinWheel,
}) => {
  const [tab, setTab] = useState<HubTab>(initialTab);
  const [feedback, setFeedback] = useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setTab(initialTab);
      setFeedback(null);
    }
  }, [open, initialTab]);

  const unlockedSet = useMemo(() => new Set(snapshot.unlockedItems), [snapshot.unlockedItems]);
  const upgradeSet = useMemo(() => new Set(snapshot.upgrades), [snapshot.upgrades]);

  const upgradeItems = useMemo(
    () => Object.values(SHOP_ITEMS).filter((it) => it.isUpgrade),
    []
  );

  const catalogItems = useMemo(
    () =>
      Object.values(SHOP_ITEMS)
        .filter((it) => !it.isUpgrade && it.price > 0)
        .sort((a, b) => {
          const aOwned = unlockedSet.has(a.id) ? 1 : 0;
          const bOwned = unlockedSet.has(b.id) ? 1 : 0;
          if (aOwned !== bOwned) return aOwned - bOwned;
          if (a.currency !== b.currency) return a.currency === 'coins' ? -1 : 1;
          return a.price - b.price;
        }),
    [unlockedSet]
  );

  if (!open) return null;

  const tryBuy = (item: ShopItemDef) => {
    const res = onPurchase(item.id);
    if (!res.ok) {
      setFeedback(res.reason || 'Not enough currency!');
    } else {
      setFeedback(`🎉 Unlocked ${item.label}!`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-3">
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-[2rem] bg-gradient-to-b from-indigo-950 via-slate-900 to-slate-950 border-2 border-amber-300/35 shadow-[0_24px_60px_rgba(0,0,0,0.75)] overflow-hidden animate-pop-in">
        {/* Header */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-fuchsia-600/30 via-indigo-600/30 to-cyan-500/30 border-b border-white/15 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-amber-200 tracking-wide flex items-center gap-2">
              <span>🎪</span>
              <span>Sam&apos;s Toybox Hub</span>
            </h2>
            <p className="text-xs font-bold text-indigo-100/80">
              {snapshot.unlockedItems.length}/{Object.values(SHOP_ITEMS).filter((i) => !i.isUpgrade).length} Toys Unlocked • {snapshot.completedTasksCount} Quests Done
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="px-3 py-1 rounded-full bg-amber-400/20 border-2 border-amber-300/50 text-amber-200 font-black text-xs shadow">
              🪙 {snapshot.coins}
            </div>
            <div className="px-3 py-1 rounded-full bg-cyan-400/20 border-2 border-cyan-300/50 text-cyan-200 font-black text-xs shadow">
              💎 {snapshot.diamonds}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-rose-500/25 hover:bg-rose-500/45 border border-rose-300/40 text-white font-black text-sm flex items-center justify-center cursor-pointer transition-transform active:scale-90"
            >
              ✕
            </button>
          </div>
        </div>

        {/* 4 Kid-Friendly Chunky Tabs */}
        <div className="grid grid-cols-4 gap-1.5 px-4 pt-3 pb-2 bg-slate-900/70">
          {(
            [
              { id: 'quests', label: 'Quests', icon: '🎯', badge: snapshot.giftReady },
              { id: 'spin', label: 'Lucky Spin', icon: '🎡', badge: snapshot.freeSpinReady || !snapshot.dailyClaimedToday },
              { id: 'shop', label: 'Toy Shop', icon: '🧸', badge: false },
              { id: 'upgrades', label: 'Power-Ups', icon: '⚡', badge: false },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setFeedback(null);
              }}
              className={`relative candy-gloss py-2 px-2 rounded-2xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer border-b-4 ${
                tab === t.id
                  ? 'bg-gradient-to-b from-amber-300 to-orange-500 border-orange-700 text-amber-950 shadow-lg'
                  : 'bg-white/10 border-slate-950/60 text-white/85 hover:bg-white/15'
              }`}
            >
              <span className="text-sm">{t.icon}</span>
              <span className="truncate">{t.label}</span>
              {t.badge && (
                <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-rose-500 border-2 border-white animate-bounce" />
              )}
            </button>
          ))}
        </div>

        {feedback && (
          <div className="mx-4 mt-1 px-3 py-2 rounded-2xl bg-amber-400/20 border border-amber-300/50 text-amber-100 text-xs font-black text-center">
            {feedback}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {tab === 'quests' && (
            <>
              {/* Playtime Gift Box */}
              <div className="rounded-3xl bg-gradient-to-r from-amber-500/25 via-orange-500/20 to-pink-500/25 border-2 border-amber-300/45 p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-amber-400/25 border border-amber-300/50 flex items-center justify-center text-2xl">
                    🎁
                  </div>
                  <div>
                    <div className="text-sm font-black text-amber-200">
                      Playtime Gift Chest (Streak #{snapshot.giftStreak + 1})
                    </div>
                    <div className="text-xs font-bold text-white/80">
                      {snapshot.giftReady
                        ? 'Your surprise chest is glowing & ready!'
                        : `Next surprise chest unlocks in ${snapshot.nextGiftInSec}s`}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!snapshot.giftReady}
                  onClick={onClaimGift}
                  className={`candy-gloss px-4 py-2.5 rounded-2xl font-black text-xs transition-all border-b-4 cursor-pointer ${
                    snapshot.giftReady
                      ? 'bg-gradient-to-b from-amber-300 to-orange-500 border-orange-700 text-amber-950 animate-bounce shadow-lg'
                      : 'bg-slate-800 border-slate-950 text-white/40 cursor-not-allowed'
                  }`}
                >
                  {snapshot.giftReady ? 'OPEN GIFT!' : `${snapshot.nextGiftInSec}s`}
                </button>
              </div>

              {/* Active Quests */}
              <div className="space-y-2.5">
                <div className="text-xs font-black uppercase tracking-wider text-indigo-200/80 px-1">
                  Active Toybox Quests
                </div>
                {snapshot.activeTasks.map((task) => {
                  const pct = Math.min(100, Math.round((task.progress / task.target) * 100));
                  return (
                    <div
                      key={task.id}
                      className="rounded-2xl bg-white/10 border border-white/15 p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-extrabold text-white">{task.title}</span>
                        <span className="text-xs font-black text-amber-200 shrink-0 bg-amber-400/15 px-2.5 py-0.5 rounded-full border border-amber-300/30">
                          +{task.coinReward} 🪙 +{task.diamondReward} 💎
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <div className="flex-1 h-3 rounded-full bg-slate-950/80 overflow-hidden p-0.5 border border-white/10">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-xs font-black text-emerald-300 w-10 text-right">
                          {task.progress}/{task.target}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'spin' && (
            <>
              <SpinWheel
                coins={snapshot.coins}
                diamonds={snapshot.diamonds}
                freeSpinReady={snapshot.freeSpinReady}
                nextSpinInSec={snapshot.nextSpinInSec}
                onSpin={onSpinWheel}
              />

              {/* 7-Day Daily Streak */}
              <div className="rounded-3xl bg-white/10 border border-white/15 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-black text-cyan-200">📅 7-Day Daily Bonus</div>
                    <div className="text-[11px] font-bold text-white/75">
                      Come back every day for bigger Coins &amp; Diamonds!
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={snapshot.dailyClaimedToday}
                    onClick={onClaimDaily}
                    className={`candy-gloss px-4 py-2 rounded-2xl text-xs font-black border-b-4 transition-all cursor-pointer ${
                      snapshot.dailyClaimedToday
                        ? 'bg-slate-800 border-slate-950 text-white/40 cursor-not-allowed'
                        : 'bg-gradient-to-b from-cyan-300 to-blue-600 border-blue-800 text-white hover:brightness-110 shadow-lg'
                    }`}
                  >
                    {snapshot.dailyClaimedToday ? 'Claimed ✓' : `Claim Day ${snapshot.dailyDay}!`}
                  </button>
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {DAILY_REWARDS.map((d) => {
                    const isCurrent = d.day === snapshot.dailyDay && !snapshot.dailyClaimedToday;
                    const isPast = d.day < snapshot.dailyDay || (d.day === snapshot.dailyDay && snapshot.dailyClaimedToday);
                    return (
                      <div
                        key={d.day}
                        className={`rounded-2xl p-1.5 text-center border-2 ${
                          isCurrent
                            ? 'bg-cyan-400/25 border-cyan-300 text-white shadow'
                            : isPast
                              ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                              : 'bg-slate-900/60 border-white/10 text-white/60'
                        }`}
                      >
                        <div className="text-[10px] font-black">D{d.day}</div>
                        <div className="text-[10px] font-extrabold">🪙{d.coins}</div>
                        <div className="text-[10px] font-extrabold">💎{d.diamonds}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'shop' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {catalogItems.map((item) => {
                const owned = unlockedSet.has(item.id);
                const canAfford =
                  item.currency === 'coins' ? snapshot.coins >= item.price : snapshot.diamonds >= item.price;
                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl p-3 border-2 flex flex-col justify-between gap-2 transition-all ${
                      owned
                        ? 'bg-emerald-500/15 border-emerald-400/40'
                        : 'bg-white/10 border-white/15 hover:border-amber-300/40'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-sm font-black text-white">{item.label}</span>
                        <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded-full bg-white/10 text-indigo-200">
                          {item.category}
                        </span>
                      </div>
                      <p className="text-[11px] font-bold text-white/70 mt-1 leading-snug">{item.description}</p>
                    </div>
                    {owned ? (
                      <div className="text-center py-1.5 rounded-xl bg-emerald-500/25 text-emerald-200 text-xs font-black">
                        ✓ Owned
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => tryBuy(item)}
                        className={`candy-gloss w-full py-2 rounded-xl text-xs font-black border-b-4 transition-all cursor-pointer active:translate-y-0.5 ${
                          canAfford
                            ? item.currency === 'coins'
                              ? 'bg-gradient-to-b from-amber-300 to-orange-500 border-orange-700 text-amber-950 hover:brightness-110'
                              : 'bg-gradient-to-b from-cyan-300 to-blue-600 border-blue-800 text-white hover:brightness-110'
                            : 'bg-slate-800 border-slate-950 text-white/45'
                        }`}
                      >
                        {item.currency === 'coins' ? `🪙 ${item.price}` : `💎 ${item.price}`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'upgrades' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {upgradeItems.map((upg) => {
                const owned = upgradeSet.has(upg.id);
                const canAfford =
                  upg.currency === 'coins' ? snapshot.coins >= upg.price : snapshot.diamonds >= upg.price;
                return (
                  <div
                    key={upg.id}
                    className={`rounded-3xl p-4 border-2 flex flex-col justify-between gap-3 ${
                      owned
                        ? 'bg-emerald-500/15 border-emerald-400/45'
                        : 'bg-white/10 border-white/15'
                    }`}
                  >
                    <div>
                      <div className="text-base font-black text-amber-200">⚡ {upg.label}</div>
                      <p className="text-xs font-bold text-white/80 mt-1">{upg.description}</p>
                    </div>
                    {owned ? (
                      <div className="text-center py-2 rounded-2xl bg-emerald-500/25 text-emerald-200 text-xs font-black">
                        ✓ Active Forever
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => tryBuy(upg)}
                        className={`candy-gloss py-2.5 rounded-2xl text-xs font-black border-b-4 transition-all cursor-pointer ${
                          canAfford
                            ? upg.currency === 'coins'
                              ? 'bg-gradient-to-b from-amber-300 to-orange-500 border-orange-700 text-amber-950 hover:brightness-110'
                              : 'bg-gradient-to-b from-cyan-300 to-blue-600 border-blue-800 text-white hover:brightness-110'
                            : 'bg-slate-800 border-slate-950 text-white/45'
                        }`}
                      >
                        Unlock for {upg.currency === 'coins' ? `🪙 ${upg.price}` : `💎 ${upg.price}`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Discord Community Footer */}
        <div className="px-4 py-2.5 bg-indigo-950/90 border-t border-white/15 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-black text-indigo-100">💬 Join Sam&apos;s Discord Community!</div>
            <div className="text-[11px] font-bold text-indigo-300/80 truncate">
              Share funny pranks, photo booth snaps &amp; prank ideas!
            </div>
          </div>
          <a
            href={DISCORD_INVITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="candy-gloss shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-gradient-to-b from-[#6C77FF] to-[#5865F2] border-b-4 border-[#3B44AD] text-white text-xs font-black shadow-lg hover:brightness-110 active:translate-y-0.5"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current shrink-0" aria-hidden="true">
              <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
            </svg>
            <span>Join Discord</span>
          </a>
        </div>
      </div>
    </div>
  );
};
