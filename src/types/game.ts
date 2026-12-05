export type MoodType =
  | 'happy'
  | 'angry'
  | 'confused'
  | 'sleepy'
  | 'excited'
  | 'scared'
  | 'playful';

export type ToolbarCategory =
  | 'pranks'
  | 'interactions'
  | 'toys'
  | 'food'
  | 'dance'
  | 'dressup'
  | 'camera';

export type ActivityId =
  | 'bomb'
  | 'slingshot'
  | 'hammer'
  | 'tickle'
  | 'bubbles'
  | 'air_blower'
  | 'water_splash'
  | 'paint_cannon'
  | 'giant_fan'
  | 'spring_punch'
  | 'face_distortion'
  | 'ear_pull'
  | 'nose_boop'
  | 'head_pat'
  | 'spin_around'
  | 'freeze_ray'
  | 'gravity_switch'
  | 'electric_shock'
  | 'dance_battle'
  | 'mirror_mode'
  | 'instruments'
  | 'food_feeding'
  | 'photo_booth'
  | 'costume_studio'
  | 'voice_mimic'
  | 'super_jump'
  | 'ninja_mode'
  | 'party_popper'
  | 'rocket_boots'
  | 'lullaby'
  | 'belly_poke'
  | 'pillow_fight'
  | 'magic_potion'
  | 'laser_pointer'
  | 'fireworks_show'
  | 'disco_ball'
  // 8 New Slapstick Pranks!
  | 'pie_splat'
  | 'whoopee'
  | 'helium'
  | 'spider'
  | 'banana'
  | 'jackbox'
  | 'bubblegum'
  | 'bucket_trap';

export type PointerToolMode =
  | 'interact'
  | 'tickle'
  | 'face_distort'
  | 'slingshot'
  | 'air_blower'
  | 'paint_cannon'
  | 'bomb_drop'
  | 'mirror'
  | 'laser';

export type DanceStyle = 'hiphop' | 'disco' | 'ballet' | 'breakdance';

export type InstrumentType = 'none' | 'guitar' | 'drum' | 'microphone';

export type FoodType = 'pizza' | 'donut' | 'chili' | 'icecream' | 'apple';

export type HatType = 'none' | 'crown' | 'wizard' | 'propeller';
export type GlassesType = 'none' | 'cool' | 'nerd';
export type AccessoryType = 'none' | 'bowtie' | 'cape';

export interface CostumeState {
  hat: HatType;
  glasses: GlassesType;
  accessory: AccessoryType;
}

export type PhotoPose = 'hero' | 'wink' | 'silly' | 'surprised' | 'royal';
export type PhotoBackdrop = 'room' | 'sunset' | 'neon' | 'pastel';

export interface SamReactionBubble {
  id: number;
  text: string;
  mood: MoodType;
}

export interface SecretToast {
  id: number;
  title: string;
  count: number;
  total: number;
}

export type CurrencyType = 'coins' | 'diamonds';

export type ShopItemId =
  // 7 Starter Unlocks
  | 'mode_interact'
  | 'act_boop'
  | 'mode_tickle'
  | 'food_apple'
  | 'food_pizza'
  | 'act_bubbles'
  | 'cat_camera'
  // Coin Unlocks
  | 'mode_face_distort'
  | 'food_donut'
  | 'act_whoopee'
  | 'dance_hiphop'
  | 'act_lullaby'
  | 'act_pie_splat'
  | 'act_water'
  | 'mode_slingshot'
  | 'act_banana'
  | 'act_super_jump'
  | 'inst_drum'
  | 'food_icecream'
  | 'costume_shades'
  | 'act_party_popper'
  | 'act_pillow_fight'
  | 'act_bubblegum'
  | 'mode_laser'
  | 'mode_air_blower'
  | 'food_chili'
  | 'dance_disco'
  | 'costume_bowtie'
  | 'mode_paint_cannon'
  | 'act_bucket_trap'
  | 'inst_guitar'
  | 'dance_ballet'
  | 'costume_specs'
  | 'act_fan'
  | 'costume_crown'
  | 'inst_mic'
  | 'dance_breakdance'
  // Diamond Unlocks
  | 'mode_mirror'
  | 'act_hammer'
  | 'act_helium'
  | 'costume_propeller'
  | 'act_spider'
  | 'act_punch'
  | 'act_magic_potion'
  | 'act_jackbox'
  | 'act_ninja'
  | 'act_freeze'
  | 'act_shock'
  | 'act_disco_ball'
  | 'costume_wizard'
  | 'mode_bomb'
  | 'act_gravity'
  | 'act_fireworks'
  | 'act_rocket'
  | 'costume_cape'
  // Permanent Upgrades
  | 'upg_coin_magnet'
  | 'upg_mega_knockback'
  | 'upg_diamond_luck'
  | 'upg_party_fever';

export interface ShopItemDef {
  id: ShopItemId;
  label: string;
  category: ToolbarCategory | 'upgrades';
  currency: CurrencyType;
  price: number;
  description: string;
  isUpgrade?: boolean;
}

export interface PlayerTask {
  id: string;
  title: string;
  trackingKey: string;
  target: number;
  progress: number;
  coinReward: number;
  diamondReward: number;
}

export interface RewardToast {
  id: number;
  title: string;
  coins: number;
  diamonds: number;
}

export interface SpinSliceDef {
  index: number;
  label: string;
  shortLabel: string;
  color: string;
  accent: string;
  kind: 'coins' | 'diamonds' | 'jackpot' | 'unlock';
  coins: number;
  diamonds: number;
  weight: number;
}

export interface GameSnapshot {
  mood: MoodType;
  annoyance: number;
  affection: number;
  energy: number;
  recentHistory: string[];
  activeMode: PointerToolMode;
  fanActive: boolean;
  lowGravity: boolean;
  mirrorMode: boolean;
  activeDance: DanceStyle | null;
  activeInstrument: InstrumentType;
  costume: CostumeState;
  isFrozen: boolean;
  hasSoot: boolean;
  hasPaint: boolean;
  isWet: boolean;
  voiceState: 'idle' | 'recording' | 'mimicking';
  secretsFound: number;
  totalSecrets: number;
  // Progression, Spin Wheel & Retention
  coins: number;
  diamonds: number;
  unlockedItems: ShopItemId[];
  upgrades: ShopItemId[];
  playtimeSeconds: number;
  nextGiftInSec: number;
  giftReady: boolean;
  giftStreak: number;
  activeTasks: PlayerTask[];
  completedTasksCount: number;
  dailyDay: number;
  dailyClaimedToday: boolean;
  freeSpinReady: boolean;
  nextSpinInSec: number;
  bgmTrackName: string;
  musicMuted: boolean;
}
