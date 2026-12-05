import React, { useState } from 'react';
import { PhotoBackdrop, PhotoPose } from '../types/game';

interface PhotoBoothModalProps {
  open: boolean;
  onClose: () => void;
  onChangePose: (pose: PhotoPose) => void;
  onChangeBackdrop: (backdrop: PhotoBackdrop) => void;
  onCapture: () => string;
}

const POSES: Array<{ id: PhotoPose; label: string; icon: string }> = [
  { id: 'hero', label: 'Hero', icon: '🦸' },
  { id: 'wink', label: 'Wink', icon: '😉' },
  { id: 'silly', label: 'Silly', icon: '🤪' },
  { id: 'surprised', label: 'Whoa', icon: '😲' },
  { id: 'royal', label: 'Royal', icon: '👑' },
];

const BACKDROPS: Array<{ id: PhotoBackdrop; label: string; swatch: string }> = [
  { id: 'room', label: 'Room', swatch: 'bg-amber-300' },
  { id: 'sunset', label: 'Sunset', swatch: 'bg-orange-400' },
  { id: 'neon', label: 'Neon', swatch: 'bg-indigo-700' },
  { id: 'pastel', label: 'Pastel', swatch: 'bg-emerald-300' },
];

export const PhotoBoothModal: React.FC<PhotoBoothModalProps> = ({
  open,
  onClose,
  onChangePose,
  onChangeBackdrop,
  onCapture,
}) => {
  const [pose, setPose] = useState<PhotoPose>('hero');
  const [backdrop, setBackdrop] = useState<PhotoBackdrop>('room');
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [flash, setFlash] = useState(false);

  if (!open) return null;

  const snap = () => {
    setFlash(true);
    setTimeout(() => setFlash(false), 180);
    const url = onCapture();
    setCapturedUrl(url);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-4">
      {flash && <div className="fixed inset-0 bg-white z-50 pointer-events-none opacity-85" />}

      <div className="pointer-events-auto self-center rounded-full bg-indigo-950/85 backdrop-blur-md border-2 border-amber-300/50 px-5 py-2 flex items-center gap-3 shadow-xl">
        <span className="font-black text-amber-200 text-sm">📸 Sam&apos;s Photo Booth!</span>
        <button
          type="button"
          onClick={() => {
            setCapturedUrl(null);
            onClose();
          }}
          className="px-3.5 py-1 rounded-full bg-rose-500 hover:bg-rose-400 text-white text-xs font-black cursor-pointer"
        >
          Done
        </button>
      </div>

      {capturedUrl && (
        <div className="pointer-events-auto self-center max-w-xs bg-indigo-950/95 border-2 border-amber-300/60 rounded-[2rem] p-3.5 shadow-2xl flex flex-col items-center gap-2.5 animate-pop-in">
          <img src={capturedUrl} alt="Sam Snapshot" className="rounded-2xl w-full border-2 border-white/25" />
          <div className="flex gap-2 w-full">
            <a
              href={capturedUrl}
              download={`talking-sam-${Date.now()}.png`}
              className="candy-gloss flex-1 text-center py-2 rounded-2xl bg-gradient-to-b from-emerald-400 to-green-600 border-b-4 border-green-800 text-white text-xs font-black"
            >
              ⬇️ Save PNG
            </a>
            <button
              type="button"
              onClick={() => setCapturedUrl(null)}
              className="px-4 py-2 rounded-2xl bg-white/15 text-white text-xs font-black cursor-pointer"
            >
              Retake
            </button>
          </div>
        </div>
      )}

      <div className="pointer-events-auto self-center w-full max-w-xl rounded-[2rem] bg-indigo-950/85 backdrop-blur-xl border-2 border-white/20 p-3.5 shadow-2xl flex flex-col gap-3">
        <div className="flex items-center justify-center gap-1.5 flex-wrap">
          {POSES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setPose(p.id);
                onChangePose(p.id);
              }}
              className={`candy-gloss px-3.5 py-1.5 rounded-2xl text-xs font-black border-b-4 transition-all cursor-pointer ${
                pose === p.id
                  ? 'bg-gradient-to-b from-amber-300 to-orange-500 border-orange-700 text-amber-950'
                  : 'bg-white/10 border-slate-950/60 text-white hover:bg-white/20'
              }`}
            >
              {p.icon} {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            {BACKDROPS.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setBackdrop(b.id);
                  onChangeBackdrop(b.id);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-2xl text-xs font-black cursor-pointer border-2 ${
                  backdrop === b.id
                    ? 'border-amber-300 bg-white/20 text-white'
                    : 'border-white/15 bg-white/5 text-white/75'
                }`}
              >
                <span className={`w-3.5 h-3.5 rounded-full ${b.swatch}`} />
                {b.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={snap}
            className="candy-gloss px-5 py-2.5 rounded-2xl bg-gradient-to-b from-pink-400 to-rose-600 border-b-4 border-rose-800 text-white font-black text-sm shadow-lg cursor-pointer active:translate-y-0.5"
          >
            📷 SNAP PHOTO!
          </button>
        </div>
      </div>
    </div>
  );
};
