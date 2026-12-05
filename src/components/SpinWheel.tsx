import React, { useEffect, useRef, useState } from 'react';
import { SPIN_SLICES } from '../engine/ProgressionStore';
import { soundEngine } from '../audio/SoundEngine';

interface SpinWheelProps {
  coins: number;
  diamonds: number;
  freeSpinReady: boolean;
  nextSpinInSec: number;
  onSpin: (mode: 'free' | 'coins' | 'diamonds') => {
    ok: boolean;
    reason?: string;
    label?: string;
    sliceIndex?: number;
    coins: number;
    diamonds: number;
    unlockedItem?: { label: string };
  } | null;
}

const SLICE_COUNT = SPIN_SLICES.length;
const SLICE_DEG = 360 / SLICE_COUNT;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export const SpinWheel: React.FC<SpinWheelProps> = ({
  coins,
  diamonds,
  freeSpinReady,
  nextSpinInSec,
  onSpin,
}) => {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [tickerBounce, setTickerBounce] = useState(false);
  const [prizeBanner, setPrizeBanner] = useState<{
    label: string;
    coins: number;
    diamonds: number;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const triggerSpin = (mode: 'free' | 'coins' | 'diamonds') => {
    if (spinning) return;
    setErrorMsg(null);
    const res = onSpin(mode);
    if (!res) return;
    if (!res.ok) {
      setErrorMsg(res.reason || 'Not enough currency!');
      return;
    }

    const idx = res.sliceIndex ?? 0;
    // Slice idx center sits at (idx + 0.5) * SLICE_DEG clockwise from top (0deg).
    // Rotating wheel clockwise by R puts slice idx at top when (R + center) % 360 === 0.
    const centerDeg = (idx + 0.5) * SLICE_DEG;
    const jitter = (Math.random() - 0.5) * (SLICE_DEG * 0.45);
    const currentMod = ((rotation % 360) + 360) % 360;
    const targetMod = (360 - centerDeg + jitter + 360) % 360;
    const deltaMod = (targetMod - currentMod + 360) % 360;
    const nextRot = rotation + 360 * 5 + deltaMod;

    setPrizeBanner(null);
    setSpinning(true);
    setRotation(nextRot);

    // Subtle peg ticks along the 3.2s spin deceleration
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
    const tickTimes = [120, 260, 420, 600, 800, 1020, 1280, 1580, 1920, 2320, 2750];
    tickTimes.forEach((ms, i) => {
      const tid = window.setTimeout(() => {
        soundEngine.playUIClick(760 + (i % 2) * 140);
        setTickerBounce(true);
        window.setTimeout(() => setTickerBounce(false), 90);
      }, ms);
      timersRef.current.push(tid);
    });

    const endTid = window.setTimeout(() => {
      setSpinning(false);
      setPrizeBanner({
        label: res.label || 'Lucky Prize!',
        coins: res.coins,
        diamonds: res.diamonds,
      });
    }, 3250);
    timersRef.current.push(endTid);
  };

  const pegs = Array.from({ length: 16 }, (_, i) => {
    const pos = polarToCartesian(150, 150, 139, i * (360 / 16));
    return { ...pos, lit: i % 2 === 0 };
  });

  return (
    <div className="rounded-3xl bg-gradient-to-b from-indigo-950/90 via-purple-950/90 to-slate-900/95 border-2 border-amber-300/40 p-4 shadow-2xl flex flex-col items-center gap-3">
      <div className="text-center">
        <div className="text-xl font-extrabold text-amber-200 tracking-wide drop-shadow">
          🎡 Sam&apos;s Lucky Prize Wheel!
        </div>
        <div className="text-xs font-bold text-indigo-200/80">
          Spin for Coins, Diamonds, Jackpots, or a FREE Toybox Unlock!
        </div>
      </div>

      {/* Wheel Container */}
      <div className="relative w-[264px] h-[264px] sm:w-[290px] sm:h-[290px] flex items-center justify-center">
        {/* Glow ring */}
        <div className="absolute inset-2 rounded-full bg-amber-400/20 blur-xl pointer-events-none" />

        {/* Top Pointer Flapper */}
        <div
          className={`absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 transition-transform duration-75 origin-top ${
            tickerBounce ? '-rotate-12 scale-110' : 'rotate-0'
          }`}
        >
          <svg width="36" height="40" viewBox="0 0 36 40" className="drop-shadow-[0_4px_6px_rgba(0,0,0,0.65)]">
            <path
              d="M18 38 L4 8 Q18 0 32 8 Z"
              fill="#FF2E63"
              stroke="#FFF7ED"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <circle cx="18" cy="10" r="4.5" fill="#FDE047" />
          </svg>
        </div>

        {/* Rotating SVG Wheel */}
        <svg
          viewBox="0 0 300 300"
          className="w-full h-full drop-shadow-[0_12px_24px_rgba(0,0,0,0.6)]"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: spinning ? 'transform 3.2s cubic-bezier(0.12, 0.85, 0.16, 1)' : 'none',
          }}
        >
          {/* Outer carnival rim */}
          <circle cx="150" cy="150" r="147" fill="#92400E" stroke="#FDE047" strokeWidth="5" />
          <circle cx="150" cy="150" r="131" fill="#1E1B4B" />

          {/* 8 Slices */}
          {SPIN_SLICES.map((slice, idx) => {
            const startAngle = idx * SLICE_DEG;
            const endAngle = startAngle + SLICE_DEG;
            const midAngle = startAngle + SLICE_DEG / 2;
            const textPos = polarToCartesian(150, 150, 92, midAngle);
            const iconPos = polarToCartesian(150, 150, 62, midAngle);
            const icon =
              slice.kind === 'diamonds'
                ? '💎'
                : slice.kind === 'unlock'
                  ? '🎁'
                  : slice.kind === 'jackpot'
                    ? '🏆'
                    : '🪙';
            return (
              <g key={slice.index}>
                <path
                  d={describeSlice(150, 150, 129, startAngle, endAngle)}
                  fill={slice.color}
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                />
                <text
                  x={textPos.x}
                  y={textPos.y}
                  fill={slice.accent}
                  fontSize="15"
                  fontWeight="900"
                  textAnchor="middle"
                  dominantBaseline="central"
                  transform={`rotate(${midAngle}, ${textPos.x}, ${textPos.y})`}
                >
                  {slice.shortLabel}
                </text>
                <text
                  x={iconPos.x}
                  y={iconPos.y}
                  fontSize="18"
                  textAnchor="middle"
                  dominantBaseline="central"
                  transform={`rotate(${midAngle}, ${iconPos.x}, ${iconPos.y})`}
                >
                  {icon}
                </text>
              </g>
            );
          })}

          {/* Rim pegs */}
          {pegs.map((p, i) => (
            <circle
              key={i}
              cx={p.x}
              cy={p.y}
              r="4.2"
              fill={p.lit ? '#FEF08A' : '#FB923C'}
              stroke="#78350F"
              strokeWidth="1.2"
            />
          ))}
        </svg>

        {/* Center Spin Hub */}
        <button
          type="button"
          disabled={spinning || !freeSpinReady}
          onClick={() => triggerSpin('free')}
          className={`absolute z-10 w-16 h-16 rounded-full border-4 border-white shadow-xl flex flex-col items-center justify-center font-black text-xs transition-transform active:scale-90 ${
            freeSpinReady && !spinning
              ? 'bg-gradient-to-b from-amber-300 to-orange-500 text-amber-950 cursor-pointer animate-pulse'
              : 'bg-gradient-to-b from-slate-600 to-slate-800 text-white/80 cursor-default'
          }`}
        >
          <span className="text-base leading-none">{spinning ? '🌀' : '⭐'}</span>
          <span className="text-[10px] leading-tight mt-0.5">{spinning ? 'SPIN!' : freeSpinReady ? 'GO!' : `${nextSpinInSec}s`}</span>
        </button>
      </div>

      {/* Prize Banner / Error */}
      {prizeBanner && (
        <div className="w-full rounded-2xl bg-gradient-to-r from-emerald-500/25 via-amber-400/25 to-emerald-500/25 border border-emerald-300/50 px-3 py-2 text-center animate-pop-in">
          <div className="text-sm font-black text-amber-200">🎉 {prizeBanner.label}</div>
          <div className="text-xs font-extrabold text-emerald-200">
            +{prizeBanner.coins} 🪙 Coins {prizeBanner.diamonds > 0 ? `• +${prizeBanner.diamonds} 💎 Diamonds` : ''}
          </div>
        </div>
      )}
      {errorMsg && (
        <div className="text-xs font-extrabold text-rose-300 bg-rose-500/20 border border-rose-400/40 rounded-xl px-3 py-1.5">
          {errorMsg}
        </div>
      )}

      {/* Spin Action Buttons */}
      <div className="grid grid-cols-3 gap-2 w-full">
        <button
          type="button"
          disabled={spinning || !freeSpinReady}
          onClick={() => triggerSpin('free')}
          className={`candy-gloss py-2.5 px-2 rounded-2xl font-black text-xs transition-all border-b-4 cursor-pointer active:translate-y-0.5 ${
            freeSpinReady && !spinning
              ? 'bg-gradient-to-b from-emerald-400 to-green-600 border-green-800 text-white shadow-lg shadow-emerald-500/30 hover:brightness-110'
              : 'bg-slate-800 border-slate-950 text-white/45 cursor-not-allowed'
          }`}
        >
          {freeSpinReady ? '🎡 FREE SPIN!' : `⏳ ${nextSpinInSec}s`}
        </button>

        <button
          type="button"
          disabled={spinning || coins < 75}
          onClick={() => triggerSpin('coins')}
          className={`candy-gloss py-2.5 px-2 rounded-2xl font-black text-xs transition-all border-b-4 cursor-pointer active:translate-y-0.5 ${
            !spinning && coins >= 75
              ? 'bg-gradient-to-b from-amber-300 to-orange-500 border-orange-700 text-amber-950 shadow-lg shadow-amber-500/30 hover:brightness-110'
              : 'bg-slate-800 border-slate-950 text-white/45 cursor-not-allowed'
          }`}
        >
          🪙 75 Spin
        </button>

        <button
          type="button"
          disabled={spinning || diamonds < 3}
          onClick={() => triggerSpin('diamonds')}
          className={`candy-gloss py-2.5 px-2 rounded-2xl font-black text-xs transition-all border-b-4 cursor-pointer active:translate-y-0.5 ${
            !spinning && diamonds >= 3
              ? 'bg-gradient-to-b from-cyan-300 to-blue-600 border-blue-800 text-white shadow-lg shadow-cyan-500/30 hover:brightness-110'
              : 'bg-slate-800 border-slate-950 text-white/45 cursor-not-allowed'
          }`}
        >
          💎 3 Mega
        </button>
      </div>
    </div>
  );
};
