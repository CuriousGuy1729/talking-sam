import React, { useState } from 'react';
import {
  Guitar,
  Drum,
  Mic,
  ChevronDown,
  Lock,
  Rocket,
  PartyPopper,
  Swords,
  Moon,
  ArrowUpCircle,
  FlaskConical,
  Feather,
  Crosshair,
  Sparkles,
  Disc3,
} from 'lucide-react';
import {
  CostumeState,
  DanceStyle,
  FoodType,
  GameSnapshot,
  InstrumentType,
  PointerToolMode,
  ShopItemId,
  ToolbarCategory,
} from '../types/game';
import { SHOP_ITEMS } from '../engine/ProgressionStore';
import { HubTab } from './ShopTasksModal';
import {
  AppleIcon,
  BalletIcon,
  BombIcon,
  BoopIcon,
  BowtieIcon,
  BreakdanceIcon,
  BubbleIcon,
  CameraIcon,
  CapeIcon,
  ChiliIcon,
  DiscoIcon,
  DonutIcon,
  DressIcon,
  FaceIcon,
  FanIcon,
  FoodIcon,
  FreezeIcon,
  GelatoIcon,
  GravityIcon,
  HammerIcon,
  HipHopIcon,
  MirrorIcon,
  MusicIcon,
  PaintIcon,
  PropellerCapIcon,
  PunchIcon,
  ShadesIcon,
  SlingshotIcon,
  SpecsIcon,
  TickleIcon,
  TouchIcon,
  WaterIcon,
  WindIcon,
  WizardIcon,
  ZapIcon,
} from './GameIcons';

export interface DragPayload {
  kind: 'bomb' | 'hammer' | 'water' | 'bubbles' | 'punch' | 'freeze' | 'shock' | 'food';
  food?: FoodType;
}

interface ToolbarProps {
  snapshot: GameSnapshot;
  onSelectMode: (mode: PointerToolMode) => void;
  onTriggerBomb: () => void;
  onTriggerHammer: () => void;
  onTriggerBubbles: () => void;
  onTriggerWater: () => void;
  onToggleFan: () => void;
  onTriggerSpringPunch: () => void;
  onTriggerNoseBoop: () => void;
  onTriggerFreeze: () => void;
  onToggleGravity: () => void;
  onTriggerShock: () => void;
  onStartDance: (style: DanceStyle) => void;
  onToggleInstrument: (inst: InstrumentType) => void;
  onTossFood: (food: FoodType) => void;
  onSetCostume: (next: Partial<CostumeState>) => void;
  onOpenPhotoBooth: () => void;
  onTriggerSuperJump: () => void;
  onTriggerNinjaMode: () => void;
  onTriggerPartyPopper: () => void;
  onTriggerRocketBoots: () => void;
  onTriggerLullaby: () => void;
  onTriggerPillowFight: () => void;
  onTriggerMagicPotion: () => void;
  onTriggerFireworks: () => void;
  onTriggerDiscoBall: () => void;
  onTriggerPieSplat: () => void;
  onTriggerWhoopee: () => void;
  onTriggerHelium: () => void;
  onTriggerSpider: () => void;
  onTriggerBanana: () => void;
  onTriggerJackBox: () => void;
  onTriggerBubblegum: () => void;
  onTriggerBucketTrap: () => void;
  onPurchaseItem: (id: ShopItemId) => { ok: boolean; reason?: string };
  onOpenShopTasks: (tab?: HubTab) => void;
}

const CATEGORIES: Array<{
  id: ToolbarCategory;
  label: string;
  activeCls: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'interactions',
    label: 'Touch',
    activeCls: 'from-amber-400 to-orange-500 border-b-orange-800 text-white',
    icon: <TouchIcon className="w-5 h-5" />,
  },
  {
    id: 'pranks',
    label: 'Pranks',
    activeCls: 'from-rose-400 to-red-500 border-b-red-800 text-white',
    icon: <BombIcon className="w-5 h-5" />,
  },
  {
    id: 'toys',
    label: 'Toys',
    activeCls: 'from-sky-400 to-blue-500 border-b-blue-800 text-white',
    icon: <BubbleIcon className="w-5 h-5" />,
  },
  {
    id: 'food',
    label: 'Food',
    activeCls: 'from-emerald-400 to-green-500 border-b-green-800 text-white',
    icon: <FoodIcon className="w-5 h-5" />,
  },
  {
    id: 'dance',
    label: 'Dance',
    activeCls: 'from-pink-400 to-fuchsia-500 border-b-fuchsia-800 text-white',
    icon: <MusicIcon className="w-5 h-5" />,
  },
  {
    id: 'dressup',
    label: 'Dress',
    activeCls: 'from-violet-400 to-purple-500 border-b-purple-800 text-white',
    icon: <DressIcon className="w-5 h-5" />,
  },
  {
    id: 'camera',
    label: 'Photo',
    activeCls: 'from-teal-400 to-emerald-500 border-b-emerald-800 text-white',
    icon: <CameraIcon className="w-5 h-5" />,
  },
];

export const Toolbar: React.FC<ToolbarProps> = ({
  snapshot,
  onSelectMode,
  onTriggerBomb,
  onTriggerHammer,
  onTriggerBubbles,
  onTriggerWater,
  onToggleFan,
  onTriggerSpringPunch,
  onTriggerNoseBoop,
  onTriggerFreeze,
  onToggleGravity,
  onTriggerShock,
  onStartDance,
  onToggleInstrument,
  onTossFood,
  onSetCostume,
  onOpenPhotoBooth,
  onTriggerSuperJump,
  onTriggerNinjaMode,
  onTriggerPartyPopper,
  onTriggerRocketBoots,
  onTriggerLullaby,
  onTriggerPillowFight,
  onTriggerMagicPotion,
  onTriggerFireworks,
  onTriggerDiscoBall,
  onTriggerPieSplat,
  onTriggerWhoopee,
  onTriggerHelium,
  onTriggerSpider,
  onTriggerBanana,
  onTriggerJackBox,
  onTriggerBubblegum,
  onTriggerBucketTrap,
  onPurchaseItem,
  onOpenShopTasks,
}) => {
  const [openTab, setOpenTab] = useState<ToolbarCategory | null>('interactions');
  const [promptItem, setPromptItem] = useState<{ id: ShopItemId; action: () => void } | null>(null);
  const [buyFeedback, setBuyFeedback] = useState<string | null>(null);

  const unlocked = new Set(snapshot.unlockedItems);

  const handleDragStart = (e: React.DragEvent, shopId: ShopItemId, payload: DragPayload) => {
    if (!unlocked.has(shopId)) {
      e.preventDefault();
      return;
    }
    e.dataTransfer.setData('application/json', JSON.stringify(payload));
    e.dataTransfer.effectAllowed = 'copy';
  };

  const guardAction = (shopId: ShopItemId, action: () => void) => {
    if (unlocked.has(shopId)) {
      setPromptItem(null);
      action();
    } else {
      setPromptItem({ id: shopId, action });
      setBuyFeedback(null);
    }
  };

  const renderTile = (
    shopId: ShopItemId,
    icon: React.ReactNode,
    active: boolean,
    onAction: () => void,
    dragPayload?: DragPayload
  ) => {
    const def = SHOP_ITEMS[shopId];
    const isUnlocked = unlocked.has(shopId);
    return (
      <ToyTile
        key={shopId}
        icon={icon}
        label={def.label}
        active={isUnlocked && active}
        locked={!isUnlocked}
        currency={def.currency}
        price={def.price}
        draggable={isUnlocked && Boolean(dragPayload)}
        onDragStart={dragPayload ? (e) => handleDragStart(e, shopId, dragPayload) : undefined}
        onClick={() => guardAction(shopId, onAction)}
      />
    );
  };

  const renderTray = () => {
    if (!openTab) return null;
    switch (openTab) {
      case 'interactions':
        return (
          <>
            {renderTile('mode_interact', <TouchIcon className="w-7 h-7" />, snapshot.activeMode === 'interact', () =>
              onSelectMode('interact')
            )}
            {renderTile('act_boop', <BoopIcon className="w-7 h-7" />, false, onTriggerNoseBoop)}
            {renderTile('mode_tickle', <TickleIcon className="w-7 h-7" />, snapshot.activeMode === 'tickle', () =>
              onSelectMode(snapshot.activeMode === 'tickle' ? 'interact' : 'tickle')
            )}
            {renderTile(
              'mode_face_distort',
              <FaceIcon className="w-7 h-7" />,
              snapshot.activeMode === 'face_distort',
              () => onSelectMode(snapshot.activeMode === 'face_distort' ? 'interact' : 'face_distort')
            )}
            {renderTile('act_lullaby', <Moon className="w-6 h-6 text-indigo-500" />, false, onTriggerLullaby)}
            {renderTile('act_magic_potion', <FlaskConical className="w-6 h-6 text-purple-500" />, false, onTriggerMagicPotion)}
            {renderTile('mode_mirror', <MirrorIcon className="w-7 h-7" />, snapshot.mirrorMode, () =>
              onSelectMode(snapshot.mirrorMode ? 'interact' : 'mirror')
            )}
            {renderTile('act_ninja', <Swords className="w-6 h-6 text-rose-600" />, false, onTriggerNinjaMode)}
            {renderTile('act_gravity', <GravityIcon className="w-7 h-7" />, snapshot.lowGravity, onToggleGravity)}
          </>
        );

      case 'pranks':
        return (
          <>
            {renderTile('act_whoopee', <span className="text-2xl leading-none">💨</span>, false, onTriggerWhoopee)}
            {renderTile('act_pie_splat', <span className="text-2xl leading-none">🥧</span>, false, onTriggerPieSplat)}
            {renderTile('act_banana', <span className="text-2xl leading-none">🍌</span>, false, onTriggerBanana)}
            {renderTile('act_bubblegum', <span className="text-2xl leading-none">🫧</span>, false, onTriggerBubblegum)}
            {renderTile('act_bucket_trap', <span className="text-2xl leading-none">🪣</span>, false, onTriggerBucketTrap)}
            {renderTile('act_helium', <span className="text-2xl leading-none">🎈</span>, false, onTriggerHelium)}
            {renderTile('act_spider', <span className="text-2xl leading-none">🕷️</span>, false, onTriggerSpider)}
            {renderTile('act_jackbox', <span className="text-2xl leading-none">🤡</span>, false, onTriggerJackBox)}
            {renderTile(
              'mode_slingshot',
              <SlingshotIcon className="w-7 h-7" />,
              snapshot.activeMode === 'slingshot',
              () => onSelectMode(snapshot.activeMode === 'slingshot' ? 'interact' : 'slingshot')
            )}
            {renderTile(
              'mode_paint_cannon',
              <PaintIcon className="w-7 h-7" />,
              snapshot.activeMode === 'paint_cannon',
              () => onSelectMode(snapshot.activeMode === 'paint_cannon' ? 'interact' : 'paint_cannon')
            )}
            {renderTile('act_hammer', <HammerIcon className="w-7 h-7" />, false, onTriggerHammer, { kind: 'hammer' })}
            {renderTile('act_pillow_fight', <Feather className="w-6 h-6 text-pink-500" />, false, onTriggerPillowFight)}
            {renderTile('act_punch', <PunchIcon className="w-7 h-7" />, false, onTriggerSpringPunch, { kind: 'punch' })}
            {renderTile('act_freeze', <FreezeIcon className="w-7 h-7" />, snapshot.isFrozen, onTriggerFreeze, {
              kind: 'freeze',
            })}
            {renderTile('act_shock', <ZapIcon className="w-7 h-7" />, false, onTriggerShock, { kind: 'shock' })}
            {renderTile('mode_bomb', <BombIcon className="w-7 h-7" />, snapshot.activeMode === 'bomb_drop', onTriggerBomb, {
              kind: 'bomb',
            })}
          </>
        );

      case 'toys':
        return (
          <>
            {renderTile('act_bubbles', <BubbleIcon className="w-7 h-7" />, false, onTriggerBubbles, { kind: 'bubbles' })}
            {renderTile('act_water', <WaterIcon className="w-7 h-7" />, false, onTriggerWater, { kind: 'water' })}
            {renderTile('act_super_jump', <ArrowUpCircle className="w-6 h-6 text-emerald-500" />, false, onTriggerSuperJump)}
            {renderTile('inst_drum', <Drum className="w-6 h-6 text-sky-500" />, snapshot.activeInstrument === 'drum', () =>
              onToggleInstrument('drum')
            )}
            {renderTile('act_party_popper', <PartyPopper className="w-6 h-6 text-pink-500" />, false, onTriggerPartyPopper)}
            {renderTile('mode_laser', <Crosshair className="w-6 h-6 text-rose-500" />, snapshot.activeMode === 'laser', () =>
              onSelectMode(snapshot.activeMode === 'laser' ? 'interact' : 'laser')
            )}
            {renderTile('act_fireworks', <Sparkles className="w-6 h-6 text-amber-500" />, false, onTriggerFireworks)}
            {renderTile('mode_air_blower', <WindIcon className="w-7 h-7" />, snapshot.activeMode === 'air_blower', () =>
              onSelectMode(snapshot.activeMode === 'air_blower' ? 'interact' : 'air_blower')
            )}
            {renderTile('inst_guitar', <Guitar className="w-6 h-6 text-rose-500" />, snapshot.activeInstrument === 'guitar', () =>
              onToggleInstrument('guitar')
            )}
            {renderTile('act_fan', <FanIcon className="w-7 h-7" />, snapshot.fanActive, onToggleFan)}
            {renderTile('inst_mic', <Mic className="w-6 h-6 text-amber-500" />, snapshot.activeInstrument === 'microphone', () =>
              onToggleInstrument('microphone')
            )}
            {renderTile('act_rocket', <Rocket className="w-6 h-6 text-orange-500" />, false, onTriggerRocketBoots)}
          </>
        );

      case 'food':
        return (
          <>
            {renderTile('food_apple', <AppleIcon className="w-7 h-7" />, false, () => onTossFood('apple'), {
              kind: 'food',
              food: 'apple',
            })}
            {renderTile('food_pizza', <FoodIcon className="w-7 h-7" />, false, () => onTossFood('pizza'), {
              kind: 'food',
              food: 'pizza',
            })}
            {renderTile('food_donut', <DonutIcon className="w-7 h-7" />, false, () => onTossFood('donut'), {
              kind: 'food',
              food: 'donut',
            })}
            {renderTile('food_icecream', <GelatoIcon className="w-7 h-7" />, false, () => onTossFood('icecream'), {
              kind: 'food',
              food: 'icecream',
            })}
            {renderTile('food_chili', <ChiliIcon className="w-7 h-7" />, false, () => onTossFood('chili'), {
              kind: 'food',
              food: 'chili',
            })}
          </>
        );

      case 'dance':
        return (
          <>
            {renderTile('dance_hiphop', <HipHopIcon className="w-7 h-7" />, snapshot.activeDance === 'hiphop', () =>
              onStartDance('hiphop')
            )}
            {renderTile('dance_disco', <DiscoIcon className="w-7 h-7" />, snapshot.activeDance === 'disco', () =>
              onStartDance('disco')
            )}
            {renderTile('dance_ballet', <BalletIcon className="w-7 h-7" />, snapshot.activeDance === 'ballet', () =>
              onStartDance('ballet')
            )}
            {renderTile(
              'dance_breakdance',
              <BreakdanceIcon className="w-7 h-7" />,
              snapshot.activeDance === 'breakdance',
              () => onStartDance('breakdance')
            )}
            {renderTile('act_disco_ball', <Disc3 className="w-6 h-6 text-fuchsia-500" />, false, onTriggerDiscoBall)}
          </>
        );

      case 'dressup':
        return (
          <>
            {renderTile('costume_shades', <ShadesIcon className="w-7 h-7" />, snapshot.costume.glasses === 'cool', () =>
              onSetCostume({ glasses: snapshot.costume.glasses === 'cool' ? 'none' : 'cool' })
            )}
            {renderTile('costume_bowtie', <BowtieIcon className="w-7 h-7" />, snapshot.costume.accessory === 'bowtie', () =>
              onSetCostume({ accessory: snapshot.costume.accessory === 'bowtie' ? 'none' : 'bowtie' })
            )}
            {renderTile('costume_specs', <SpecsIcon className="w-7 h-7" />, snapshot.costume.glasses === 'nerd', () =>
              onSetCostume({ glasses: snapshot.costume.glasses === 'nerd' ? 'none' : 'nerd' })
            )}
            {renderTile('costume_crown', <DressIcon className="w-7 h-7" />, snapshot.costume.hat === 'crown', () =>
              onSetCostume({ hat: snapshot.costume.hat === 'crown' ? 'none' : 'crown' })
            )}
            {renderTile(
              'costume_propeller',
              <PropellerCapIcon className="w-7 h-7" />,
              snapshot.costume.hat === 'propeller',
              () => onSetCostume({ hat: snapshot.costume.hat === 'propeller' ? 'none' : 'propeller' })
            )}
            {renderTile('costume_wizard', <WizardIcon className="w-7 h-7" />, snapshot.costume.hat === 'wizard', () =>
              onSetCostume({ hat: snapshot.costume.hat === 'wizard' ? 'none' : 'wizard' })
            )}
            {renderTile('costume_cape', <CapeIcon className="w-7 h-7" />, snapshot.costume.accessory === 'cape', () =>
              onSetCostume({ accessory: snapshot.costume.accessory === 'cape' ? 'none' : 'cape' })
            )}
          </>
        );

      case 'camera':
        return null;
    }
  };

  const promptDef = promptItem ? SHOP_ITEMS[promptItem.id] : null;
  const canAffordPrompt = promptDef
    ? promptDef.currency === 'coins'
      ? snapshot.coins >= promptDef.price
      : snapshot.diamonds >= promptDef.price
    : false;

  return (
    <div className="pointer-events-none fixed bottom-0 left-0 right-0 z-20 flex flex-col items-center pb-3 sm:pb-4 px-3 gap-2">
      {/* Quick-Unlock Popup when clicking a locked toy */}
      {promptItem && promptDef && (
        <div className="pointer-events-auto max-w-md w-full rounded-3xl bg-slate-900/95 backdrop-blur-2xl border-2 border-amber-300 px-4 py-2.5 shadow-2xl animate-pop-in flex items-center justify-between gap-3 text-white">
          <div className="min-w-0">
            <p className="text-xs font-black text-amber-300 flex items-center gap-1">
              <Lock className="w-3.5 h-3.5" />
              Unlock {promptDef.label}!
            </p>
            <p className="text-[11px] text-slate-200 truncate">{buyFeedback || promptDef.description}</p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {canAffordPrompt ? (
              <button
                onClick={() => {
                  const res = onPurchaseItem(promptItem.id);
                  if (res.ok) {
                    const fn = promptItem.action;
                    setPromptItem(null);
                    fn();
                  } else if (res.reason) {
                    setBuyFeedback(res.reason);
                  }
                }}
                className="rounded-full bg-gradient-to-b from-amber-300 to-orange-400 border-2 border-white border-b-4 border-b-orange-700 px-3.5 py-1.5 text-xs font-black text-slate-950 cursor-pointer"
              >
                Buy {promptDef.currency === 'coins' ? `🪙 ${promptDef.price}` : `💎 ${promptDef.price}`}
              </button>
            ) : (
              <button
                onClick={() => {
                  setPromptItem(null);
                  onOpenShopTasks('quests');
                }}
                className="candy-gloss rounded-full bg-gradient-to-b from-emerald-300 to-teal-400 border-2 border-white border-b-4 border-b-teal-700 px-3 py-1.5 text-[11px] font-black text-slate-950 cursor-pointer"
              >
                Need {promptDef.currency === 'coins' ? `🪙 ${promptDef.price}` : `💎 ${promptDef.price}`} · Quests!
              </button>
            )}
            <button
              onClick={() => setPromptItem(null)}
              className="rounded-full bg-white/15 hover:bg-white/25 px-2.5 py-1.5 text-[11px] font-bold cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Chunky Kids Toybox Tray */}
      {openTab && openTab !== 'camera' && (
        <div className="pointer-events-auto relative max-w-full rounded-3xl bg-slate-900/75 backdrop-blur-2xl border-2 border-white/25 p-2 shadow-2xl animate-pop-in flex items-center gap-1.5">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pr-0.5">{renderTray()}</div>
          <button
            onClick={() => setOpenTab(null)}
            title="Hide tray"
            className="hidden sm:flex h-14 w-8 items-center justify-center rounded-2xl bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition cursor-pointer shrink-0"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Bouncy Kids Toybox 7-Category Dock */}
      <div className="pointer-events-auto max-w-full overflow-x-auto no-scrollbar rounded-full bg-slate-900/85 backdrop-blur-2xl border-2 border-white/25 p-1.5 shadow-2xl">
        <div className="flex items-center gap-1.5">
          {CATEGORIES.map((cat) => {
            const isActive = openTab === cat.id;
            return (
              <button
                key={cat.id}
                title={cat.label}
                onClick={() => {
                  setPromptItem(null);
                  if (cat.id === 'camera') {
                    onOpenPhotoBooth();
                  } else {
                    setOpenTab(isActive ? null : cat.id);
                  }
                }}
                className={`candy-gloss flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-extrabold whitespace-nowrap transition-all active:translate-y-0.5 cursor-pointer border-2 ${
                  isActive
                    ? `bg-gradient-to-b ${cat.activeCls} border-white border-b-4 shadow-lg scale-[1.03]`
                    : 'bg-white/10 hover:bg-white/20 border-transparent text-white/90'
                }`}
              >
                {cat.icon}
                <span className="hidden sm:inline text-xs">{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface ToyTileProps {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  locked?: boolean;
  currency?: 'coins' | 'diamonds';
  price?: number;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  onClick: () => void;
}

const ToyTile: React.FC<ToyTileProps> = ({
  icon,
  label,
  active,
  locked,
  currency,
  price,
  draggable,
  onDragStart,
  onClick,
}) => (
  <button
    draggable={draggable}
    onDragStart={onDragStart}
    onClick={onClick}
    title={
      locked
        ? `Unlock ${label} for ${price} ${currency}`
        : draggable
          ? `${label} (Tap or Drag onto Sam!)`
          : label
    }
    className={`candy-gloss relative group flex flex-col items-center justify-center w-16 h-16 rounded-2xl transition-all active:translate-y-0.5 active:border-b-2 cursor-pointer border-2 border-b-4 shrink-0 ${
      locked
        ? 'bg-slate-800/85 hover:bg-slate-700/90 border-white/30 border-b-slate-950 text-white/90 shadow-md'
        : active
          ? 'bg-gradient-to-b from-amber-300 to-orange-400 border-white border-b-orange-700 text-slate-950 shadow-lg'
          : 'bg-gradient-to-b from-white/95 to-slate-100/95 hover:from-white hover:to-amber-50 border-white border-b-slate-300 text-slate-800 shadow-md'
    }`}
  >
    {draggable && !locked && (
      <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-orange-400 ring-1 ring-white" />
    )}
    {locked && (
      <span
        className={`absolute -top-1.5 left-1/2 -translate-x-1/2 rounded-full px-1.5 py-0.5 text-[9px] font-black border border-white shadow whitespace-nowrap ${
          currency === 'diamonds' ? 'bg-cyan-400 text-slate-950' : 'bg-amber-300 text-slate-950'
        }`}
      >
        {currency === 'diamonds' ? `💎${price}` : `🪙${price}`}
      </span>
    )}
    <span
      className={`flex items-center justify-center h-8 w-8 group-hover:scale-110 transition-transform ${
        locked ? 'opacity-50 grayscale-[40%]' : ''
      }`}
    >
      {icon}
    </span>
    <span className="text-[10px] font-black leading-none mt-1 tracking-tight flex items-center gap-0.5">
      {locked && <Lock className="w-2.5 h-2.5 inline" />}
      {label}
    </span>
  </button>
);
