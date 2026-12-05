import { PlayerTask, ShopItemDef, ShopItemId, SpinSliceDef } from '../types/game';

const STORAGE_KEY = 'talking_sam_save_v1';
export const PLAYTIME_GIFT_INTERVAL_SEC = 60;
export const FREE_SPIN_INTERVAL_SEC = 180;

export const STARTER_UNLOCKS: ShopItemId[] = [
  'mode_interact',
  'act_boop',
  'mode_tickle',
  'food_apple',
  'food_pizza',
  'act_bubbles',
  'cat_camera',
];

export const DAILY_REWARDS: Array<{ day: number; coins: number; diamonds: number; label: string }> = [
  { day: 1, coins: 40, diamonds: 1, label: 'Day 1 Welcome' },
  { day: 2, coins: 55, diamonds: 2, label: 'Day 2 Streak' },
  { day: 3, coins: 75, diamonds: 2, label: 'Day 3 Streak' },
  { day: 4, coins: 100, diamonds: 3, label: 'Day 4 Streak' },
  { day: 5, coins: 135, diamonds: 4, label: 'Day 5 Streak' },
  { day: 6, coins: 175, diamonds: 5, label: 'Day 6 Streak' },
  { day: 7, coins: 260, diamonds: 8, label: 'Day 7 Jackpot!' },
];

export const SPIN_SLICES: SpinSliceDef[] = [
  { index: 0, label: '35 Coins', shortLabel: '35', color: '#FBBF24', accent: '#78350F', kind: 'coins', coins: 35, diamonds: 0, weight: 22 },
  { index: 1, label: '2 Diamonds', shortLabel: '2', color: '#22D3EE', accent: '#083344', kind: 'diamonds', coins: 15, diamonds: 2, weight: 16 },
  { index: 2, label: 'Free Toy!', shortLabel: 'TOY!', color: '#F472B6', accent: '#500724', kind: 'unlock', coins: 20, diamonds: 0, weight: 10 },
  { index: 3, label: '65 Coins', shortLabel: '65', color: '#34D399', accent: '#022C22', kind: 'coins', coins: 65, diamonds: 1, weight: 16 },
  { index: 4, label: '3 Diamonds', shortLabel: '3', color: '#818CF8', accent: '#1E1B4B', kind: 'diamonds', coins: 20, diamonds: 3, weight: 12 },
  { index: 5, label: '50 Coins', shortLabel: '50', color: '#FB923C', accent: '#431407', kind: 'coins', coins: 50, diamonds: 1, weight: 14 },
  { index: 6, label: 'MEGA JACKPOT!', shortLabel: '150!', color: '#FACC15', accent: '#713F12', kind: 'jackpot', coins: 150, diamonds: 4, weight: 6 },
  { index: 7, label: 'Mystery Box', shortLabel: 'GIFT', color: '#A855F7', accent: '#2E1065', kind: 'coins', coins: 85, diamonds: 2, weight: 10 },
];

export const SHOP_ITEMS: Record<ShopItemId, ShopItemDef> = {
  // Starter 7
  mode_interact: { id: 'mode_interact', label: 'Touch', category: 'interactions', currency: 'coins', price: 0, description: 'Pat, spin, and poke Sam!' },
  act_boop: { id: 'act_boop', label: 'Boop', category: 'interactions', currency: 'coins', price: 0, description: 'Boop Sam on the nose!' },
  mode_tickle: { id: 'mode_tickle', label: 'Tickle', category: 'interactions', currency: 'coins', price: 0, description: 'Tickle Sam until he giggles!' },
  food_apple: { id: 'food_apple', label: 'Apple', category: 'food', currency: 'coins', price: 0, description: 'Crispy fresh apple snack.' },
  food_pizza: { id: 'food_pizza', label: 'Pizza', category: 'food', currency: 'coins', price: 0, description: 'Cheesy slice for Sam!' },
  act_bubbles: { id: 'act_bubbles', label: 'Bubbles', category: 'toys', currency: 'coins', price: 0, description: 'Pop floating soap bubbles!' },
  cat_camera: { id: 'cat_camera', label: 'Photo', category: 'camera', currency: 'coins', price: 0, description: 'Strike poses in Photo Booth!' },

  // Coin Unlocks (🪙)
  mode_face_distort: { id: 'mode_face_distort', label: 'Stretch', category: 'interactions', currency: 'coins', price: 35, description: 'Squish and stretch Sam cheeks & snout!' },
  food_donut: { id: 'food_donut', label: 'Donut', category: 'food', currency: 'coins', price: 45, description: 'Sweet frosted ring donut.' },
  act_whoopee: { id: 'act_whoopee', label: 'Whoopee!', category: 'pranks', currency: 'coins', price: 50, description: 'Sneaky pink whoopee cushion prank!' },
  dance_hiphop: { id: 'dance_hiphop', label: 'HipHop', category: 'dance', currency: 'coins', price: 55, description: 'Groove to chill Hip-Hop music!' },
  act_lullaby: { id: 'act_lullaby', label: 'Nap Time', category: 'interactions', currency: 'coins', price: 65, description: 'Cozy snooze & snore animation!' },
  act_pie_splat: { id: 'act_pie_splat', label: 'Pie Face!', category: 'pranks', currency: 'coins', price: 70, description: 'Splat a whipped-cream pie right in Sam face!' },
  act_water: { id: 'act_water', label: 'Splash', category: 'toys', currency: 'coins', price: 70, description: 'Soak Sam & wash away messes!' },
  mode_slingshot: { id: 'mode_slingshot', label: 'Sling', category: 'pranks', currency: 'coins', price: 85, description: 'Pull elastic rubber bands & launch!' },
  act_banana: { id: 'act_banana', label: 'Banana!', category: 'pranks', currency: 'coins', price: 90, description: 'Banana peel slip-and-slide wipeout!' },
  act_super_jump: { id: 'act_super_jump', label: 'Jump!', category: 'toys', currency: 'coins', price: 95, description: 'Acrobatic flip & bounce jump!' },
  inst_drum: { id: 'inst_drum', label: 'Drum', category: 'toys', currency: 'coins', price: 100, description: 'Play upbeat drum beats!' },
  food_icecream: { id: 'food_icecream', label: 'Gelato', category: 'food', currency: 'coins', price: 110, description: 'Brain-freeze frosty gelato!' },
  costume_shades: { id: 'costume_shades', label: 'Shades', category: 'dressup', currency: 'coins', price: 110, description: 'Cool dark sunglasses.' },
  act_party_popper: { id: 'act_party_popper', label: 'Party!', category: 'toys', currency: 'coins', price: 120, description: 'Confetti cannon celebration!' },
  act_pillow_fight: { id: 'act_pillow_fight', label: 'Pillow', category: 'pranks', currency: 'coins', price: 125, description: 'Fluffy pillow-whack feather storm!' },
  act_bubblegum: { id: 'act_bubblegum', label: 'Gum Pop!', category: 'pranks', currency: 'coins', price: 130, description: 'Blow a huge pink bubble until it POPs!' },
  mode_laser: { id: 'mode_laser', label: 'Laser', category: 'toys', currency: 'coins', price: 135, description: 'Sam chases a glowing red laser dot!' },
  mode_air_blower: { id: 'mode_air_blower', label: 'Blower', category: 'toys', currency: 'coins', price: 140, description: 'Blast Sam ears with turbo air!' },
  food_chili: { id: 'food_chili', label: 'Chili', category: 'food', currency: 'coins', price: 145, description: 'Fire-breathing spicy chili!' },
  dance_disco: { id: 'dance_disco', label: 'Disco', category: 'dance', currency: 'coins', price: 150, description: 'Groovy jazz-funk disco moves!' },
  costume_bowtie: { id: 'costume_bowtie', label: 'Bowtie', category: 'dressup', currency: 'coins', price: 155, description: 'Dapper red studio bowtie.' },
  mode_paint_cannon: { id: 'mode_paint_cannon', label: 'Paint', category: 'pranks', currency: 'coins', price: 165, description: 'Splat colorful paint on Sam!' },
  act_bucket_trap: { id: 'act_bucket_trap', label: 'Bucket!', category: 'pranks', currency: 'coins', price: 170, description: 'Tip an icy splash bucket onto Sam head!' },
  inst_guitar: { id: 'inst_guitar', label: 'Guitar', category: 'toys', currency: 'coins', price: 175, description: 'Strum the acoustic guitar!' },
  dance_ballet: { id: 'dance_ballet', label: 'Ballet', category: 'dance', currency: 'coins', price: 185, description: 'Graceful waltz piano ballet!' },
  costume_specs: { id: 'costume_specs', label: 'Specs', category: 'dressup', currency: 'coins', price: 190, description: 'Smart round glasses.' },
  act_fan: { id: 'act_fan', label: 'Fan', category: 'toys', currency: 'coins', price: 200, description: 'Giant oscillating wind fan!' },
  costume_crown: { id: 'costume_crown', label: 'Crown', category: 'dressup', currency: 'coins', price: 240, description: 'Golden royal crown.' },
  inst_mic: { id: 'inst_mic', label: 'Sing', category: 'toys', currency: 'coins', price: 250, description: 'Rockstar karaoke mic!' },
  dance_breakdance: { id: 'dance_breakdance', label: 'Break', category: 'dance', currency: 'coins', price: 280, description: 'Wild floor-spinning breakdance!' },

  // Diamond Unlocks (💎)
  mode_mirror: { id: 'mode_mirror', label: 'Mirror', category: 'interactions', currency: 'diamonds', price: 3, description: 'Sam copies your cursor moves!' },
  act_hammer: { id: 'act_hammer', label: 'Hammer', category: 'pranks', currency: 'diamonds', price: 4, description: 'Giant mallet squash & knockout!' },
  act_helium: { id: 'act_helium', label: 'Helium!', category: 'pranks', currency: 'diamonds', price: 4, description: 'Floating balloon + high-pitch chipmunk squeaks!' },
  costume_propeller: { id: 'costume_propeller', label: 'SpinCap', category: 'dressup', currency: 'diamonds', price: 5, description: 'Rainbow spinning propeller cap!' },
  act_spider: { id: 'act_spider', label: 'Spider!', category: 'pranks', currency: 'diamonds', price: 5, description: 'Drop a fuzzy toy spider in front of Sam nose!' },
  act_punch: { id: 'act_punch', label: 'Punch', category: 'pranks', currency: 'diamonds', price: 6, description: 'Spring-loaded boxing glove!' },
  act_magic_potion: { id: 'act_magic_potion', label: 'Potion', category: 'interactions', currency: 'diamonds', price: 6, description: 'Shrink Sam tiny or grow him GIANT!' },
  act_jackbox: { id: 'act_jackbox', label: 'JackBox!', category: 'pranks', currency: 'diamonds', price: 7, description: 'Crank-a-crank surprise clown BOING!' },
  act_ninja: { id: 'act_ninja', label: 'Ninja!', category: 'interactions', currency: 'diamonds', price: 7, description: 'Karate chops & aerial spin kick!' },
  act_freeze: { id: 'act_freeze', label: 'Freeze', category: 'pranks', currency: 'diamonds', price: 8, description: 'Turn Sam into a solid ice block!' },
  act_shock: { id: 'act_shock', label: 'Zap', category: 'pranks', currency: 'diamonds', price: 9, description: 'Spiky fur electric zap!' },
  act_disco_ball: { id: 'act_disco_ball', label: 'DiscoBall', category: 'dance', currency: 'diamonds', price: 9, description: 'Instant rainbow disco ball groove!' },
  costume_wizard: { id: 'costume_wizard', label: 'Wizard', category: 'dressup', currency: 'diamonds', price: 10, description: 'Starry magical wizard hat!' },
  mode_bomb: { id: 'mode_bomb', label: 'Bomb', category: 'pranks', currency: 'diamonds', price: 11, description: 'Explosive cartoon soot blast!' },
  act_gravity: { id: 'act_gravity', label: 'Zero-G', category: 'interactions', currency: 'diamonds', price: 12, description: 'Float weightlessly in space!' },
  act_fireworks: { id: 'act_fireworks', label: 'Fireworks', category: 'toys', currency: 'diamonds', price: 13, description: 'Launch a giant room fireworks show!' },
  act_rocket: { id: 'act_rocket', label: 'Rocket!', category: 'toys', currency: 'diamonds', price: 14, description: 'Blast off hovering with fire boots!' },
  costume_cape: { id: 'costume_cape', label: 'Cape', category: 'dressup', currency: 'diamonds', price: 15, description: 'Epic red superhero cape!' },

  // Permanent Upgrades
  upg_coin_magnet: {
    id: 'upg_coin_magnet',
    label: 'Coin Magnet',
    category: 'upgrades',
    currency: 'coins',
    price: 160,
    description: '+50% more Coins from playtime & actions!',
    isUpgrade: true,
  },
  upg_mega_knockback: {
    id: 'upg_mega_knockback',
    label: 'Mega Knockback',
    category: 'upgrades',
    currency: 'diamonds',
    price: 8,
    description: 'Pranks launch Sam 50% higher with extra flips!',
    isUpgrade: true,
  },
  upg_diamond_luck: {
    id: 'upg_diamond_luck',
    label: 'Lucky Diamonds',
    category: 'upgrades',
    currency: 'coins',
    price: 220,
    description: 'Playtime Gift Chest gives +1 extra Diamond!',
    isUpgrade: true,
  },
  upg_party_fever: {
    id: 'upg_party_fever',
    label: 'Party Fever',
    category: 'upgrades',
    currency: 'diamonds',
    price: 10,
    description: 'Every dance & music toy bursts extra confetti!',
    isUpgrade: true,
  },
};

interface TaskTemplate {
  id: string;
  title: string;
  trackingKey: string;
  target: number;
  coinReward: number;
  diamondReward: number;
}

const TASK_POOL: TaskTemplate[] = [
  { id: 't_boop_5', title: "Boop Sam's nose 5 times", trackingKey: 'nose_boop', target: 5, coinReward: 30, diamondReward: 1 },
  { id: 't_tickle_5', title: 'Tickle Sam 5 times', trackingKey: 'tickle', target: 5, coinReward: 35, diamondReward: 1 },
  { id: 't_feed_4', title: 'Feed Sam 4 snacks', trackingKey: 'food_feeding', target: 4, coinReward: 32, diamondReward: 1 },
  { id: 't_bubbles_4', title: 'Spawn Bubbles 4 times', trackingKey: 'bubbles', target: 4, coinReward: 28, diamondReward: 1 },
  { id: 't_spin_3', title: 'Spin Sam dizzy 3 times!', trackingKey: 'spin_around', target: 3, coinReward: 40, diamondReward: 2 },
  { id: 't_pat_5', title: 'Give Sam 5 head pats', trackingKey: 'head_pat', target: 5, coinReward: 35, diamondReward: 1 },
  { id: 't_unlock_1', title: 'Unlock any new Toybox item', trackingKey: 'item_unlocked', target: 1, coinReward: 40, diamondReward: 2 },
  { id: 't_fall_2', title: 'Make Sam fall down twice!', trackingKey: 'sam_fell', target: 2, coinReward: 45, diamondReward: 2 },
  { id: 't_secret_1', title: 'Discover a hidden Secret', trackingKey: 'secret_found', target: 1, coinReward: 55, diamondReward: 3 },
  { id: 't_room_4', title: 'Tap 4 interactive room props', trackingKey: 'room_tap', target: 4, coinReward: 35, diamondReward: 1 },
  { id: 't_photo_2', title: 'Snap 2 Photo Booth pictures', trackingKey: 'photo_booth', target: 2, coinReward: 35, diamondReward: 1 },
  { id: 't_prank_5', title: 'Pull 5 pranks on Sam', trackingKey: 'prank_any', target: 5, coinReward: 50, diamondReward: 2 },
  { id: 't_dance_3', title: 'Start 3 Dance Battles', trackingKey: 'dance_battle', target: 3, coinReward: 40, diamondReward: 2 },
  { id: 't_costume_3', title: 'Try on 3 Costume pieces', trackingKey: 'costume_studio', target: 3, coinReward: 38, diamondReward: 1 },
  { id: 't_voice_2', title: 'Talk to Sam twice with Mic!', trackingKey: 'voice_mimic', target: 2, coinReward: 40, diamondReward: 2 },
  { id: 't_ear_4', title: 'Pull Sam ears 4 times', trackingKey: 'ear_pull', target: 4, coinReward: 32, diamondReward: 1 },
];

interface SaveData {
  coins: number;
  diamonds: number;
  unlockedItems: ShopItemId[];
  upgrades: ShopItemId[];
  playtimeSeconds: number;
  lastGiftClaimPlaytime: number;
  giftStreak: number;
  lastSpinPlaytime: number;
  dailyDay: number;
  lastDailyDate: string;
  activeTasks: PlayerTask[];
  completedTasksCount: number;
  secrets: string[];
}

export class ProgressionStore {
  public coins = 40;
  public diamonds = 2;
  public unlockedSet = new Set<ShopItemId>(STARTER_UNLOCKS);
  public upgradeSet = new Set<ShopItemId>();
  public playtimeSeconds = 0;
  private lastGiftClaimPlaytime = 0;
  public giftStreak = 0;
  private lastSpinPlaytime = -FREE_SPIN_INTERVAL_SEC;
  public dailyDay = 1;
  private lastDailyDate = '';
  public activeTasks: PlayerTask[] = [];
  public completedTasksCount = 0;
  public discoveredSecrets = new Set<string>();
  private taskCursor = 0;
  private lastActiveCoinMs = 0;

  constructor() {
    this.load();
    this.ensureThreeTasks();
  }

  private todayStr(): string {
    return new Date().toISOString().slice(0, 10);
  }

  public get dailyClaimedToday(): boolean {
    return this.lastDailyDate === this.todayStr();
  }

  public isUnlocked(id: ShopItemId): boolean {
    return this.unlockedSet.has(id) || this.upgradeSet.has(id);
  }

  public hasUpgrade(id: ShopItemId): boolean {
    return this.upgradeSet.has(id);
  }

  public get coinMultiplier(): number {
    return this.hasUpgrade('upg_coin_magnet') ? 1.5 : 1.0;
  }

  public get nextGiftInSec(): number {
    const elapsedSince = this.playtimeSeconds - this.lastGiftClaimPlaytime;
    return Math.max(0, Math.ceil(PLAYTIME_GIFT_INTERVAL_SEC - elapsedSince));
  }

  public get giftReady(): boolean {
    return this.nextGiftInSec <= 0;
  }

  public get nextSpinInSec(): number {
    const elapsed = this.playtimeSeconds - this.lastSpinPlaytime;
    return Math.max(0, Math.ceil(FREE_SPIN_INTERVAL_SEC - elapsed));
  }

  public get freeSpinReady(): boolean {
    return this.nextSpinInSec <= 0;
  }

  public tickPlaytime(dtSec: number): boolean {
    const prevReady = this.giftReady;
    this.playtimeSeconds += dtSec;
    if (Math.floor(this.playtimeSeconds) !== Math.floor(this.playtimeSeconds - dtSec)) {
      this.save();
    }
    return !prevReady && this.giftReady;
  }

  public claimPlaytimeGift(): { coins: number; diamonds: number; streak: number } | null {
    if (!this.giftReady) return null;
    this.giftStreak++;
    this.lastGiftClaimPlaytime = this.playtimeSeconds;
    const coinBase = 25 + Math.min(35, this.giftStreak * 4);
    const coinsAward = Math.round(coinBase * this.coinMultiplier);
    const diamondsAward =
      1 + (this.giftStreak % 3 === 0 ? 1 : 0) + (this.hasUpgrade('upg_diamond_luck') ? 1 : 0);
    this.coins += coinsAward;
    this.diamonds += diamondsAward;
    this.save();
    return { coins: coinsAward, diamonds: diamondsAward, streak: this.giftStreak };
  }

  public claimDailyReward(): { day: number; coins: number; diamonds: number } | null {
    if (this.dailyClaimedToday) return null;
    const reward = DAILY_REWARDS[(this.dailyDay - 1) % DAILY_REWARDS.length];
    const coinsAward = Math.round(reward.coins * this.coinMultiplier);
    const diamondsAward = reward.diamonds;
    this.coins += coinsAward;
    this.diamonds += diamondsAward;
    const claimedDay = this.dailyDay;
    this.dailyDay = (this.dailyDay % 7) + 1;
    this.lastDailyDate = this.todayStr();
    this.save();
    return { day: claimedDay, coins: coinsAward, diamonds: diamondsAward };
  }

  public spinLuckyWheel(mode: 'free' | 'coins' | 'diamonds'): {
    ok: boolean;
    reason?: string;
    label?: string;
    sliceIndex?: number;
    coins: number;
    diamonds: number;
    unlockedItem?: ShopItemDef;
  } {
    if (mode === 'free') {
      if (!this.freeSpinReady) return { ok: false, reason: `Free spin ready in ${this.nextSpinInSec}s`, coins: 0, diamonds: 0 };
      this.lastSpinPlaytime = this.playtimeSeconds;
    } else if (mode === 'coins') {
      if (this.coins < 75) return { ok: false, reason: 'Need 75 Coins to spin!', coins: 0, diamonds: 0 };
      this.coins -= 75;
    } else {
      if (this.diamonds < 3) return { ok: false, reason: 'Need 3 Diamonds to spin!', coins: 0, diamonds: 0 };
      this.diamonds -= 3;
    }

    const lockedPool = Object.values(SHOP_ITEMS).filter((it) => !it.isUpgrade && !this.isUnlocked(it.id));
    const eligible = SPIN_SLICES.map((s) => ({
      slice: s,
      w: s.kind === 'unlock' && lockedPool.length === 0 ? 0 : mode === 'diamonds' && s.kind === 'diamonds' ? s.weight * 1.4 : s.weight,
    }));
    const totalW = eligible.reduce((acc, x) => acc + x.w, 0);
    let r = Math.random() * totalW;
    let chosen = eligible[0].slice;
    for (const item of eligible) {
      r -= item.w;
      if (r <= 0) {
        chosen = item.slice;
        break;
      }
    }

    let coinsAward = Math.round(chosen.coins * this.coinMultiplier);
    let diamondsAward = chosen.diamonds + (mode === 'diamonds' ? 1 : 0);
    let label = chosen.label;
    let unlockedItem: ShopItemDef | undefined;

    if (chosen.kind === 'unlock' && lockedPool.length > 0) {
      const picked = lockedPool[Math.floor(Math.random() * lockedPool.length)];
      this.unlockedSet.add(picked.id);
      unlockedItem = picked;
      label = `FREE TOY: ${picked.label}!`;
    }

    this.coins += coinsAward;
    this.diamonds += diamondsAward;
    this.save();
    return {
      ok: true,
      label,
      sliceIndex: chosen.index,
      coins: coinsAward,
      diamonds: diamondsAward,
      unlockedItem,
    };
  }

  public awardActivePlayCoins(baseCoins: number, bypassCooldown = false): number {
    const now = performance.now();
    if (!bypassCooldown && now - this.lastActiveCoinMs < 3500) {
      return 0;
    }
    this.lastActiveCoinMs = now;
    const amt = Math.ceil(baseCoins * this.coinMultiplier);
    this.coins += amt;
    this.save();
    return amt;
  }

  public purchaseItem(id: ShopItemId): { ok: boolean; reason?: string; item: ShopItemDef } {
    const item = SHOP_ITEMS[id];
    if (this.isUnlocked(id)) {
      return { ok: true, item };
    }
    if (item.currency === 'coins') {
      if (this.coins < item.price) return { ok: false, reason: `Need ${item.price - this.coins} more Coins!`, item };
      this.coins -= item.price;
    } else {
      if (this.diamonds < item.price) return { ok: false, reason: `Need ${item.price - this.diamonds} more Diamonds!`, item };
      this.diamonds -= item.price;
    }
    if (item.isUpgrade) {
      this.upgradeSet.add(id);
    } else {
      this.unlockedSet.add(id);
    }
    this.save();
    return { ok: true, item };
  }

  public trackEvent(eventKey: string, amount = 1): PlayerTask[] {
    const completed: PlayerTask[] = [];
    for (let i = this.activeTasks.length - 1; i >= 0; i--) {
      const t = this.activeTasks[i];
      if (t.trackingKey === eventKey) {
        t.progress = Math.min(t.target, t.progress + amount);
        if (t.progress >= t.target) {
          const coinsAward = Math.round(t.coinReward * this.coinMultiplier);
          this.coins += coinsAward;
          this.diamonds += t.diamondReward;
          this.completedTasksCount++;
          completed.push({ ...t, coinReward: coinsAward });
          this.activeTasks.splice(i, 1);
        }
      }
    }
    this.ensureThreeTasks();
    this.save();
    return completed;
  }

  public resetSave() {
    localStorage.removeItem(STORAGE_KEY);
    this.coins = 40;
    this.diamonds = 2;
    this.unlockedSet = new Set<ShopItemId>(STARTER_UNLOCKS);
    this.upgradeSet = new Set<ShopItemId>();
    this.playtimeSeconds = 0;
    this.lastGiftClaimPlaytime = 0;
    this.giftStreak = 0;
    this.lastSpinPlaytime = -FREE_SPIN_INTERVAL_SEC;
    this.dailyDay = 1;
    this.lastDailyDate = '';
    this.activeTasks = [];
    this.completedTasksCount = 0;
    this.discoveredSecrets = new Set<string>();
    this.taskCursor = 0;
    this.ensureThreeTasks();
    this.save();
  }

  private ensureThreeTasks() {
    while (this.activeTasks.length < 3) {
      const existingKeys = new Set(this.activeTasks.map((t) => t.trackingKey));
      let picked: TaskTemplate | null = null;
      for (let tries = 0; tries < TASK_POOL.length; tries++) {
        const cand = TASK_POOL[(this.taskCursor + tries) % TASK_POOL.length];
        if (!existingKeys.has(cand.trackingKey)) {
          picked = cand;
          this.taskCursor = (this.taskCursor + tries + 1) % TASK_POOL.length;
          break;
        }
      }
      if (!picked) break;
      this.activeTasks.push({
        id: `${picked.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: picked.title,
        trackingKey: picked.trackingKey,
        target: picked.target,
        progress: 0,
        coinReward: picked.coinReward,
        diamondReward: picked.diamondReward,
      });
    }
  }

  public save() {
    try {
      const payload: SaveData = {
        coins: this.coins,
        diamonds: this.diamonds,
        unlockedItems: Array.from(this.unlockedSet),
        upgrades: Array.from(this.upgradeSet),
        playtimeSeconds: Math.floor(this.playtimeSeconds),
        lastGiftClaimPlaytime: Math.floor(this.lastGiftClaimPlaytime),
        giftStreak: this.giftStreak,
        lastSpinPlaytime: Math.floor(this.lastSpinPlaytime),
        dailyDay: this.dailyDay,
        lastDailyDate: this.lastDailyDate,
        activeTasks: this.activeTasks,
        completedTasksCount: this.completedTasksCount,
        secrets: Array.from(this.discoveredSecrets),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {}
  }

  private load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw) as Partial<SaveData>;
      if (typeof d.coins === 'number') this.coins = d.coins;
      if (typeof d.diamonds === 'number') this.diamonds = d.diamonds;
      if (Array.isArray(d.unlockedItems)) {
        this.unlockedSet = new Set<ShopItemId>([...STARTER_UNLOCKS, ...d.unlockedItems]);
      }
      if (Array.isArray(d.upgrades)) {
        this.upgradeSet = new Set<ShopItemId>(d.upgrades);
      }
      if (typeof d.playtimeSeconds === 'number') this.playtimeSeconds = d.playtimeSeconds;
      if (typeof d.lastGiftClaimPlaytime === 'number') this.lastGiftClaimPlaytime = d.lastGiftClaimPlaytime;
      if (typeof d.giftStreak === 'number') this.giftStreak = d.giftStreak;
      if (typeof d.lastSpinPlaytime === 'number') this.lastSpinPlaytime = d.lastSpinPlaytime;
      if (typeof d.dailyDay === 'number') this.dailyDay = d.dailyDay;
      if (typeof d.lastDailyDate === 'string') this.lastDailyDate = d.lastDailyDate;
      if (Array.isArray(d.activeTasks)) this.activeTasks = d.activeTasks;
      if (typeof d.completedTasksCount === 'number') this.completedTasksCount = d.completedTasksCount;
      if (Array.isArray(d.secrets)) this.discoveredSecrets = new Set(d.secrets);
    } catch {}
  }
}
