import { ActivityId, MoodType } from '../types/game';

export type AutonomousIdleAction =
  | 'look_around'
  | 'scratch'
  | 'yawn'
  | 'smile'
  | 'laugh'
  | 'curious_tilt'
  | 'playful_wave'
  | 'surprise_peek'
  | 'idle_jacks'
  | 'idle_kungfu'
  | 'idle_flex'
  | 'idle_moonwalk'
  | 'idle_juggle'
  | 'idle_spin_tail'
  | 'idle_stomp_tantrum'
  | 'idle_snooze_sway'
  | 'idle_air_guitar'
  | 'idle_peek_nervous';

const PRANK_ACTIVITIES = new Set<ActivityId>([
  'bomb',
  'slingshot',
  'hammer',
  'paint_cannon',
  'spring_punch',
  'freeze_ray',
  'electric_shock',
  'ear_pull',
  'pillow_fight',
  'pie_splat',
  'whoopee',
  'helium',
  'spider',
  'banana',
  'jackbox',
  'bubblegum',
  'bucket_trap',
]);

const FUN_ACTIVITIES = new Set<ActivityId>([
  'tickle',
  'bubbles',
  'head_pat',
  'dance_battle',
  'instruments',
  'food_feeding',
  'costume_studio',
  'voice_mimic',
  'photo_booth',
  'super_jump',
  'ninja_mode',
  'party_popper',
  'rocket_boots',
  'lullaby',
  'belly_poke',
  'magic_potion',
  'laser_pointer',
  'fireworks_show',
  'disco_ball',
]);

export class PersonalityAI {
  public mood: MoodType = 'playful';
  public annoyance = 10;
  public affection = 55;
  public energy = 85;
  public recentHistory: string[] = [];
  public lastInteractionAt = performance.now();
  private nextIdleActionAt = performance.now() + 2800;

  public recordInteraction(activity: ActivityId, detail?: string): {
    mood: MoodType;
    repeatedCount: number;
    reactionLine: string | null;
    isAnnoyed: boolean;
  } {
    this.lastInteractionAt = performance.now();
    this.nextIdleActionAt = performance.now() + 3400 + Math.random() * 3400;

    const key = detail ? `${activity}:${detail}` : activity;
    const repeatedCount = this.recentHistory.slice(-4).filter((x) => x === key || x.startsWith(activity)).length;
    this.recentHistory = [...this.recentHistory.slice(-7), key];

    if (PRANK_ACTIVITIES.has(activity)) {
      this.annoyance = Math.min(100, this.annoyance + 16 + repeatedCount * 8);
      this.affection = Math.max(0, this.affection - 5);
      this.energy = Math.min(100, this.energy + 6);
    } else if (FUN_ACTIVITIES.has(activity)) {
      this.annoyance = Math.max(0, this.annoyance - 14);
      this.affection = Math.min(100, this.affection + 10);
      this.energy = Math.min(100, this.energy + 8);
    } else {
      this.annoyance = Math.max(0, this.annoyance - 4);
      this.energy = Math.min(100, this.energy + 4);
    }

    if (
      activity === 'bomb' ||
      activity === 'spring_punch' ||
      activity === 'electric_shock' ||
      activity === 'spider' ||
      activity === 'jackbox' ||
      activity === 'bucket_trap'
    ) {
      this.mood = this.annoyance > 55 ? 'angry' : 'scared';
    } else if (
      activity === 'spin_around' ||
      activity === 'gravity_switch' ||
      activity === 'banana' ||
      activity === 'pie_splat' ||
      activity === 'whoopee'
    ) {
      this.mood = 'confused';
    } else if (activity === 'lullaby') {
      this.mood = 'sleepy';
    } else if (activity === 'head_pat' || activity === 'food_feeding') {
      this.mood = 'happy';
    } else if (
      activity === 'dance_battle' ||
      activity === 'bubbles' ||
      activity === 'instruments' ||
      activity === 'super_jump' ||
      activity === 'party_popper' ||
      activity === 'rocket_boots' ||
      activity === 'ninja_mode' ||
      activity === 'fireworks_show' ||
      activity === 'disco_ball' ||
      activity === 'laser_pointer' ||
      activity === 'helium'
    ) {
      this.mood = 'excited';
    } else if (activity === 'tickle' || activity === 'belly_poke' || activity === 'magic_potion' || activity === 'pillow_fight') {
      this.mood = 'playful';
    } else if (this.annoyance >= 65) {
      this.mood = 'angry';
    } else if (this.affection >= 70) {
      this.mood = 'happy';
    } else {
      this.mood = 'playful';
    }

    const isAnnoyed = this.annoyance >= 60 || repeatedCount >= 2;
    const reactionLine = this.pickReactionLine(activity, repeatedCount, detail);

    return {
      mood: this.mood,
      repeatedCount,
      reactionLine,
      isAnnoyed,
    };
  }

  public tick(now: number): {
    autonomousAction: AutonomousIdleAction | null;
    moodChanged: boolean;
    bubbleText: string | null;
  } {
    const idleSecs = (now - this.lastInteractionAt) / 1000;
    let moodChanged = false;
    let bubbleText: string | null = null;

    if (idleSecs > 6 && this.annoyance > 10) {
      this.annoyance = Math.max(10, this.annoyance - 0.04);
    }

    if (idleSecs > 22 && this.mood !== 'sleepy') {
      this.mood = 'sleepy';
      this.energy = Math.max(25, this.energy - 20);
      moodChanged = true;
      bubbleText = 'Zzz... getting sleepy here...';
    }

    let autonomousAction: AutonomousIdleAction | null = null;
    if (now >= this.nextIdleActionAt) {
      this.nextIdleActionAt = now + 2900 + Math.random() * 3200;

      if (this.mood === 'sleepy') {
        const sleepyPool: AutonomousIdleAction[] = ['yawn', 'idle_snooze_sway', 'look_around'];
        autonomousAction = sleepyPool[Math.floor(Math.random() * sleepyPool.length)];
        if (autonomousAction === 'idle_snooze_sway' && Math.random() < 0.45) {
          bubbleText = 'Zzz... wake me up with a prank!';
        }
      } else if (this.mood === 'angry') {
        const angryPool: AutonomousIdleAction[] = ['idle_stomp_tantrum', 'idle_flex', 'idle_kungfu', 'curious_tilt'];
        autonomousAction = angryPool[Math.floor(Math.random() * angryPool.length)];
        if (autonomousAction === 'idle_stomp_tantrum' && Math.random() < 0.55) {
          bubbleText = 'Hmph!! Feed me a snack or pet me!';
        }
      } else if (this.mood === 'scared' || this.mood === 'confused') {
        const scaredPool: AutonomousIdleAction[] = ['idle_peek_nervous', 'curious_tilt', 'look_around'];
        autonomousAction = scaredPool[Math.floor(Math.random() * scaredPool.length)];
        if (autonomousAction === 'idle_peek_nervous' && Math.random() < 0.45) {
          bubbleText = 'Is it safe yet?!';
        }
      } else if (this.mood === 'excited') {
        const excitedPool: AutonomousIdleAction[] = [
          'idle_air_guitar',
          'idle_jacks',
          'idle_spin_tail',
          'idle_moonwalk',
          'laugh',
          'idle_juggle',
        ];
        autonomousAction = excitedPool[Math.floor(Math.random() * excitedPool.length)];
        if (autonomousAction === 'idle_air_guitar' && Math.random() < 0.45) {
          bubbleText = 'Rockin out! Put on some dance music!';
        }
      } else {
        const pool: AutonomousIdleAction[] = [
          'look_around',
          'scratch',
          'smile',
          'laugh',
          'curious_tilt',
          'playful_wave',
          'surprise_peek',
          'yawn',
          'idle_jacks',
          'idle_kungfu',
          'idle_flex',
          'idle_moonwalk',
          'idle_juggle',
          'idle_spin_tail',
          'idle_air_guitar',
        ];
        autonomousAction = pool[Math.floor(Math.random() * pool.length)];
        if (autonomousAction === 'playful_wave' && Math.random() < 0.38) {
          bubbleText = 'Hey! Try the Lucky Spin or Shop!';
        } else if (autonomousAction === 'surprise_peek' && Math.random() < 0.42) {
          bubbleText = 'Boo! Did I getcha?';
        } else if (autonomousAction === 'idle_kungfu' && Math.random() < 0.48) {
          bubbleText = 'Hi-yah!! Ninja Fox training!';
        } else if (autonomousAction === 'idle_moonwalk' && Math.random() < 0.48) {
          bubbleText = 'Check out my smooth moonwalk!';
        } else if (autonomousAction === 'idle_flex' && Math.random() < 0.42) {
          bubbleText = 'Check out these fox muscles!';
        } else if (autonomousAction === 'idle_juggle' && Math.random() < 0.42) {
          bubbleText = 'Look ma, invisible juggling!';
        }
      }
    }

    return { autonomousAction, moodChanged, bubbleText };
  }

  private pickReactionLine(activity: ActivityId, repeatedCount: number, detail?: string): string | null {
    if (repeatedCount >= 2 && PRANK_ACTIVITIES.has(activity)) {
      const warnings = [
        'Again?! Seriously?!',
        'I saw that coming!',
        'Watch the fur, pal!',
        'Okay, now you asked for it!',
      ];
      return warnings[Math.floor(Math.random() * warnings.length)];
    }

    const lines: Partial<Record<ActivityId, string[]>> = {
      bomb: ['*cough* My whiskers!!', 'KABOOM?! Really?!', 'I smell like toasted marshmallow!'],
      slingshot: ['Whoa!! Incoming!', 'Hey! Watch the snout!', 'Bullseye... ouch!'],
      hammer: ['Squishy mode activated!', 'My spine feels two inches tall!', 'BONK! Stars everywhere!'],
      tickle: ['HAHAHA stop!!', 'Heehee not the belly!', 'Mercy! Too ticklish!'],
      bubbles: ['Ooh shiny! Pop!', 'Gotcha, bubble!', 'Floaty magic!'],
      air_blower: ['WHOOOOOSH! My ears!', 'Turbo hair day!', 'Too windy!!'],
      water_splash: ['Hey! Free bath!', '*shake shake shake*', 'Clean & sparkly!'],
      paint_cannon: ['I am modern art!', 'Whoa, neon fur!', 'Washable, right?!'],
      giant_fan: ['Breeeezy!', 'My tail is a windsock!', 'Maximum fluff mode!'],
      spring_punch: ['POW! Right in the belly!', 'Seeing stars...', 'Did a glove just punch me?!'],
      face_distortion: ['Blargh! Elastic cheeks!', 'Hey, stop stretching me!', 'Boingy face!'],
      ear_pull: ['Ow-hey! Watch the ears!', 'Left? Right? Make up your mind!', 'Hey, those are sensitive!'],
      nose_boop: ['ACHOO!!', 'Boop! *blink blink*', 'Sniff... cheeky boop!', 'HONK! Wait—what?!', 'Hehe nose wiggle!'],
      head_pat: ['Mmm... purrrrr...', 'More head pats please!', 'Best friend ever!'],
      spin_around: ['Whoooaa... room spinning...', 'How many tails do I have?', 'Dizzy...'],
      freeze_ray: ['B-b-brrr!! Cold!!', 'Fox-sicle mode!', 'Thawing out...'],
      gravity_switch: ['Wheee! Look ma, no floor!', 'Space Fox reporting!', 'Floating paws!'],
      electric_shock: ['ZAP! Spiky fur!!', '1.21 gigawatts!!', 'Static electricity everywhere!'],
      dance_battle: ['Watch these moves!', 'Groovy chill vibes!', 'Dance floor legend!'],
      mirror_mode: ['Copycat? Copyfox!', 'Right back at ya!'],
      instruments: ['Rock & roll!!', 'Check out this solo!', 'Encore! Encore!'],
      food_feeding:
        detail === 'chili'
          ? ['HOT HOT HOT!! FIRE!!', 'Water! Need water!!']
          : detail === 'icecream'
            ? ['BRAIN FREEZE!!', 'So cold yet so sweet!']
            : ['Nom nom nom! Delicious!', 'Yum!! Got another?'],
      costume_studio: ['Looking sharp!', 'Studio fashion icon!', 'How do I look?'],
      voice_mimic: ['Hehe, that is what you sound like!', 'My turn to talk!'],
      photo_booth: ['Cheese!!', 'Strike a pose!'],
      super_jump: ['BOING!! Look how high!', 'Backflip champion!', 'To the ceiling!!'],
      ninja_mode: ['HI-YAH!! Stealth fox!', 'Fear the ninja paws!', 'Shadow kick!!'],
      party_popper: ['HAPPY PARTY TIME!!', 'CONFETTI EVERYWHERE!!', 'Wooohoooo!!'],
      rocket_boots: ['3... 2... 1... BLAST OFF!!', 'I am a rocket fox!!', 'Jetpack boots engaged!'],
      lullaby: ['Zzz... cozy nap...', 'Five more minutes...', '*soft snores*'],
      belly_poke: ['Hey! Watch the tummy!', 'Hehe that tickled!', 'Belly drum solo!', 'Whoop! Surprise poke!'],
      pillow_fight: ['POOF! Feathers everywhere!!', 'Pillow war!!', 'Hey, that is soft... and sneaky!'],
      magic_potion: ['WHOA!! What size am I?!', 'Magic fox potion!', 'Help, the room changed size!'],
      laser_pointer: ['MUST CATCH THE RED DOT!!', 'Come here shiny dot!!', 'Zoomies activated!!'],
      fireworks_show: ['Oooooh!! Pretty sparkles!!', 'BOOM! Sparkle sky!!', 'Happy New Year, Sam!'],
      disco_ball: ['Disco fever!!', 'Groovin under the disco ball!', 'Chill vibes only!'],
      pie_splat: ['HEY! Whipped cream in my fur!!', 'Mmm... strawberry cream! Wait—HEY!', 'Pie to the face?! Classic!'],
      whoopee: ['WHO PUT THAT THERE?!', 'Wasn’t me!! I swear!!', '*blushes* Excuse me... THAT WAS YOU!'],
      helium: ['*squeak!* Why do I sound like a chipmunk?!', 'WHEEE! I’m floating away!!', '*tiny voice* Put me down!!'],
      spider: ['EWW! A SPIDER!! GET IT OFF!', 'NOPE NOPE NOPE! Eight legs too many!!', 'WHY WOULD YOU DROP THAT?!'],
      banana: ['WHOA—SLIPPERY PEEL!!', 'WHOOPS-A-DAISY!! *thud*', 'Watch where you drop bananas!!'],
      jackbox: ['Cute music box... AHHH CLOWN!!', 'MY HEART JUST SKIPPED THREE BEATS!', 'BOING?! NOT COOL, PAL!!'],
      bubblegum: ['Look how huge my bubble is—POP!!', 'Sticky pink nose!! Help!!', 'Phew, bubblegum everywhere!!'],
      bucket_trap: ['IS THAT ICE WATER?! BRRRR!', 'A TRAP ABOVE MY HEAD?!', '*shivers* Sooo cold!!'],
    };

    const arr = lines[activity];
    if (!arr || arr.length === 0) return null;
    return arr[Math.floor(Math.random() * arr.length)];
  }
}
