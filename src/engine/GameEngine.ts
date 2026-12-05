import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  ActivityId,
  CostumeState,
  DanceStyle,
  FoodType,
  GameSnapshot,
  InstrumentType,
  PhotoBackdrop,
  PhotoPose,
  PointerToolMode,
  RewardToast,
  SamReactionBubble,
  SecretToast,
  ShopItemId,
} from '../types/game';
import { SamController } from './SamController';
import { ParticleSystem } from './ParticleSystem';
import { PersonalityAI } from './PersonalityAI';
import { ProgressionStore } from './ProgressionStore';
import { soundEngine } from '../audio/SoundEngine';

interface FlyingProp {
  mesh: THREE.Object3D;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
  kind: 'slingshot' | 'paint' | 'food' | 'water';
  colorHex?: number;
  foodType?: FoodType;
  hitDone?: boolean;
}

export class GameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sam: SamController;
  private particles: ParticleSystem;
  private ai = new PersonalityAI();

  private propsSource: THREE.Object3D | null = null;
  private roomRoot: THREE.Object3D | null = null;

  // Interactive room objects
  private lampLight: THREE.PointLight;
  private lampOn = true;
  private discoLights: THREE.PointLight[] = [];
  private plantObj: THREE.Object3D | null = null;
  private posterObj: THREE.Object3D | null = null;
  private boomboxObj: THREE.Object3D | null = null;
  private plantWobble = 0;
  private posterTilt = 0;
  private boomboxPulse = 0;

  // Persistent scene props (Fan, Slingshot, Hammer, SpringGlove, FreezeRay, AirBlower)
  private standingFanObj: THREE.Object3D | null = null;
  private fanBladesObj: THREE.Object3D | null = null;
  private slingshotObj: THREE.Object3D | null = null;
  private slingBandL: THREE.Mesh | null = null;
  private slingBandR: THREE.Mesh | null = null;
  private slingPouch: THREE.Mesh | null = null;
  private slingAmmo: THREE.Mesh | null = null;
  private slingSnapRecoil = 0;
  private hammerObj: THREE.Object3D | null = null;
  private springGloveObj: THREE.Object3D | null = null;
  private freezeRayObj: THREE.Object3D | null = null;
  private airBlowerObj: THREE.Object3D | null = null;
  private paintCannonObj: THREE.Object3D | null = null;
  private activeBombObj: THREE.Object3D | null = null;

  // Interactive Rug + Secrets tracking (10 discoverable secrets!)
  private rugObj: THREE.Object3D | null = null;
  private rugPullAnim = -1;
  private discoveredSecrets = new Set<string>();
  private readonly totalSecrets = 10;
  private secretToastCounter = 1;
  private lampClicks = 0;
  private plantClicks = 0;
  private boomboxClicks = 0;
  private boopStreak = 0;
  private lastFoodFed: FoodType | null = null;
  private tickleAccumSec = 0;
  private tickleCollapsedCooldown = 0;

  // Transient animation timers for props
  private hammerAnim = -1;
  private hammerImpactDone = false;
  private springAnim = -1;
  private freezeAnim = -1;
  private bombTimer = -1;
  private flyingProps: FlyingProp[] = [];

  // Tool & pointer drag state
  public activeMode: PointerToolMode = 'interact';
  private raycaster = new THREE.Raycaster();
  private pointerDown = false;
  private pointerNdc = new THREE.Vector2();
  private lastPointerPx = new THREE.Vector2();
  private dragStartPx = new THREE.Vector2();
  private activeDragZone: 'none' | 'earL' | 'earR' | 'cheekL' | 'cheekR' | 'nose' | 'lip' | 'belly' | 'headTop' | 'slingshot' = 'none';
  private dragDistPx = 0;
  private spinAccum = 0;
  private lastTickleSound = 0;
  private lastPatSound = 0;
  private lastWindEmit = 0;
  private slingshotPull = new THREE.Vector2(0, 0);

  // Costume & Backdrop state
  private costume: CostumeState = { hat: 'none', glasses: 'none', accessory: 'none' };
  private photoBackdrop: PhotoBackdrop = 'room';
  private studioBackdropMesh: THREE.Mesh | null = null;
  private laserDotObj: THREE.Mesh | null = null;
  private bonusOrbObj: THREE.Mesh | null = null;
  private bonusOrbAge = -1;
  private nextBonusOrbInSec = 16;
  private discoBallTimer = 0;
  private magicGrowNext = true;

  // Callbacks to React UI
  private onSnapshot: (snap: GameSnapshot) => void;
  private onBubble: (bubble: SamReactionBubble) => void;
  private onProgress: (pct: number, label: string) => void;
  private onLoaded: () => void;
  private onError?: (message: string) => void;
  private onSecret?: (toast: SecretToast) => void;
  private onReward?: (toast: RewardToast) => void;
  public store = new ProgressionStore();
  private rewardToastCounter = 1;
  private lastPlaytimeEmitSec = 0;
  private disposed = false;

  private rafId = 0;
  private lastFrameMs = performance.now();
  private bubbleCounter = 1;
  private voiceState: 'idle' | 'recording' | 'mimicking' = 'idle';
  private usedRealMic = false;
  private paintColors = [0xff477e, 0x3a86ff, 0xffbe0b, 0x06d6a0, 0x8338ec, 0xfb5607];
  private paintColorIndex = 0;

  constructor(
    container: HTMLElement,
    onSnapshot: (snap: GameSnapshot) => void,
    onBubble: (bubble: SamReactionBubble) => void,
    onProgress: (pct: number, label: string) => void,
    onLoaded: () => void,
    onError?: (message: string) => void,
    onSecret?: (toast: SecretToast) => void,
    onReward?: (toast: RewardToast) => void
  ) {
    this.container = container;
    this.onSnapshot = onSnapshot;
    this.onBubble = onBubble;
    this.onProgress = onProgress;
    this.onLoaded = onLoaded;
    this.onError = onError;
    this.onSecret = onSecret;
    this.onReward = onReward;
    this.store.discoveredSecrets.forEach((s) => this.discoveredSecrets.add(s));

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x161922);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 40);
    this.camera.position.set(0, 1.02, 2.75);
    this.camera.lookAt(0, 0.86, 0);

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true, // Needed for Photo Booth screenshot capture!
      });
    } catch (err) {
      console.error('WebGL initialization failed:', err);
      this.onError?.('3D graphics could not start (WebGL is disabled or unavailable in this browser).');
      // Create stub empty objects won't be reached; still rethrow or return early cleanly
      throw err;
    }

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.onError?.('3D view paused because the browser lost graphics context. Reload to resume.');
    });
    container.appendChild(this.renderer.domElement);

    // Lightweight, fast 3-point + hemisphere studio lighting (avoids slow synchronous PMREM stall)
    const hemi = new THREE.HemisphereLight(0xfff6ea, 0x3b4252, 1.15);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffe8c8, 2.25);
    keyLight.position.set(-2.4, 3.6, 2.8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 12;
    keyLight.shadow.camera.left = -2.8;
    keyLight.shadow.camera.right = 2.8;
    keyLight.shadow.camera.top = 2.8;
    keyLight.shadow.camera.bottom = -1;
    keyLight.shadow.bias = -0.0012;
    keyLight.shadow.normalBias = 0.035;
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xffeede, 0.75);
    fillLight.position.set(1.8, 1.5, 2.4);
    this.scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xaad8ff, 1.0);
    rimLight.position.set(2.2, 2.4, -1.8);
    this.scene.add(rimLight);

    this.lampLight = new THREE.PointLight(0xffb86c, 2.5, 7.5, 1.4);
    this.lampLight.position.set(-2.25, 1.75, -1.15);
    this.scene.add(this.lampLight);

    // Disco lights for Dance Battle
    [0xff44aa, 0x44eeff, 0xffee44].forEach((hex, idx) => {
      const dl = new THREE.PointLight(hex, 0, 6);
      dl.position.set((idx - 1) * 1.4, 2.4, 1.0);
      this.scene.add(dl);
      this.discoLights.push(dl);
    });

    // Optional studio photo backdrop plane behind Sam (hidden unless Photo Booth backdrop != 'room')
    const bgGeo = new THREE.PlaneGeometry(6.5, 4.5);
    const bgMat = new THREE.MeshBasicMaterial({ color: 0xffd6e0 });
    this.studioBackdropMesh = new THREE.Mesh(bgGeo, bgMat);
    this.studioBackdropMesh.position.set(0, 1.35, -0.95);
    this.studioBackdropMesh.visible = false;
    this.scene.add(this.studioBackdropMesh);

    this.sam = new SamController(this.scene);
    this.particles = new ParticleSystem(this.scene);

    // 3D Laser Pointer Red Dot
    this.laserDotObj = new THREE.Mesh(
      new THREE.SphereGeometry(0.04, 14, 10),
      new THREE.MeshBasicMaterial({ color: 0xff1e42 })
    );
    this.laserDotObj.visible = false;
    this.scene.add(this.laserDotObj);

    // Floating Golden Mystery Bonus Orb (spawns periodically so room stays exciting!)
    this.bonusOrbObj = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 1),
      new THREE.MeshStandardMaterial({
        color: 0xffd166,
        emissive: 0xff9f1c,
        emissiveIntensity: 0.75,
        metalness: 0.55,
        roughness: 0.2,
      })
    );
    this.bonusOrbObj.visible = false;
    this.scene.add(this.bonusOrbObj);

    this.bindEvents();
    this.loadModels();
    this.emitSnapshot();
    this.loop();
  }

  private async loadModels() {
    const coreLoader = new GLTFLoader();
    let loadedSignaled = false;
    const finishCoreLoad = () => {
      if (loadedSignaled || this.disposed) return;
      loadedSignaled = true;
      this.onProgress(100, 'Ready!');
      this.onLoaded();
    };

    // Hard failsafe: never keep user trapped on the loading screen
    const failsafe = window.setTimeout(() => {
      finishCoreLoad();
    }, 5000);

    try {
      this.onProgress(22, 'Waking up Sam...');

      // Kick off props.glb concurrently without blocking core Sam + Room reveal
      const propsPromise = coreLoader.loadAsync('/models/props.glb');

      const samPromise = coreLoader.loadAsync('/models/sam.glb').then((gltf) => {
        if (this.disposed) return;
        this.sam.initFromGLTF(gltf.scene);
        this.onProgress(64, 'Furnishing Studio...');
      });

      const roomPromise = coreLoader.loadAsync('/models/room.glb').then((gltf) => {
        if (this.disposed) return;
        this.roomRoot = gltf.scene;
        this.roomRoot.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) {
            o.receiveShadow = true;
            o.castShadow = true;
          }
        });
        this.scene.add(this.roomRoot);
        this.plantObj = this.roomRoot.getObjectByName('Interactive_Plant') ?? null;
        this.posterObj = this.roomRoot.getObjectByName('Interactive_Poster') ?? null;
        this.boomboxObj = this.roomRoot.getObjectByName('Interactive_Boombox') ?? null;
        this.rugObj = this.roomRoot.getObjectByName('Cozy_Rug') ?? null;
        this.onProgress(86, 'Polishing Lights...');
      });

      await Promise.all([samPromise, roomPromise]);
      clearTimeout(failsafe);
      finishCoreLoad();

      // Attach props seamlessly as soon as ready
      propsPromise
        .then((propsGltf) => {
          if (this.disposed) return;
          this.propsSource = propsGltf.scene;
          this.setupToolProps();
        })
        .catch((err) => console.warn('Props GLB deferred load failed:', err));
    } catch (err) {
      clearTimeout(failsafe);
      console.error('Failed loading Blender GLBs:', err);
      finishCoreLoad();
    }
  }

  private setupToolProps() {
    if (!this.propsSource) return;

    const cloneProp = (name: string) => {
      const src = this.propsSource!.getObjectByName(name);
      if (!src) return null;
      const c = src.clone(true);
      c.traverse((m) => {
        if ((m as THREE.Mesh).isMesh) {
          m.castShadow = true;
        }
      });
      c.visible = false;
      this.scene.add(c);
      return c;
    };

    this.standingFanObj = cloneProp('Prop_Fan');
    if (this.standingFanObj) {
      this.standingFanObj.position.set(-1.35, 0, 0.35);
      this.standingFanObj.rotation.y = 0.85;
      this.fanBladesObj = this.standingFanObj.getObjectByName('Fan_Blades') ?? null;
    }

    this.slingshotObj = cloneProp('Prop_Slingshot');
    if (this.slingshotObj) {
      this.slingshotObj.position.set(0, 0.62, 1.55);
      this.slingshotObj.scale.setScalar(1.2);

      // Dynamic 3D Elastic Rubber Bands + Leather Pouch + Loaded Ammo Ball
      const bandGeo = new THREE.CylinderGeometry(0.011, 0.011, 1.0, 10);
      const bandMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        roughness: 0.35,
      });
      this.slingBandL = new THREE.Mesh(bandGeo, bandMat);
      this.slingBandR = new THREE.Mesh(bandGeo, bandMat);
      this.slingPouch = new THREE.Mesh(
        new THREE.BoxGeometry(0.068, 0.048, 0.022),
        new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.7 })
      );
      this.slingAmmo = new THREE.Mesh(
        new THREE.SphereGeometry(0.046, 14, 10),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 })
      );
      [this.slingBandL, this.slingBandR, this.slingPouch, this.slingAmmo].forEach((m) => {
        m.visible = false;
        this.scene.add(m);
      });
    }

    this.hammerObj = cloneProp('Prop_Hammer');
    this.springGloveObj = cloneProp('Prop_SpringGlove');
    this.freezeRayObj = cloneProp('Prop_FreezeRay');
    this.airBlowerObj = cloneProp('Prop_AirBlower');
    this.paintCannonObj = cloneProp('Prop_PaintCannon');
    if (this.paintCannonObj) {
      this.paintCannonObj.position.set(0.65, 0.55, 1.45);
      this.paintCannonObj.rotation.y = -0.35;
    }

    // Sync visibility if user switched modes while props.glb was finishing
    if (this.standingFanObj) this.standingFanObj.visible = this.sam.fanActive;
    this.syncSlingshotVisuals();
    if (this.airBlowerObj) this.airBlowerObj.visible = this.activeMode === 'air_blower';
    if (this.paintCannonObj) this.paintCannonObj.visible = this.activeMode === 'paint_cannon';
  }

  private syncSlingshotVisuals() {
    const show = this.activeMode === 'slingshot';
    if (this.slingshotObj) this.slingshotObj.visible = show;
    if (this.slingBandL) this.slingBandL.visible = show;
    if (this.slingBandR) this.slingBandR.visible = show;
    if (this.slingPouch) this.slingPouch.visible = show;
    if (this.slingAmmo) this.slingAmmo.visible = show && this.slingSnapRecoil <= 0.05;
  }

  private bindEvents() {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('resize', this.onResize);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('resize', this.onResize);
    soundEngine.stopFanHum();
    soundEngine.stopMusicLoop();
    this.renderer.dispose();
    if (dom.parentElement) dom.parentElement.removeChild(dom);
  }

  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private updatePointerNdc(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    this.sam.pointerNdc.copy(this.pointerNdc);
  }

  private onPointerDown = (e: PointerEvent) => {
    soundEngine.unlock();
    this.updatePointerNdc(e);
    this.pointerDown = true;
    this.lastPointerPx.set(e.clientX, e.clientY);
    this.dragStartPx.set(e.clientX, e.clientY);
    this.dragDistPx = 0;
    this.spinAccum = 0;

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    // 1. Click floating bubbles first!
    // 1. Check floating Golden Mystery Bonus Orb OR soap bubbles first!
    if (this.bonusOrbObj && this.bonusOrbObj.visible) {
      const orbHits = this.raycaster.intersectObject(this.bonusOrbObj, false);
      if (orbHits.length > 0) {
        const pos = this.bonusOrbObj.position.clone();
        this.bonusOrbObj.visible = false;
        this.bonusOrbAge = -1;
        this.nextBonusOrbInSec = 28 + Math.random() * 18;
        const coinsGain = this.store.awardActivePlayCoins(10, true);
        const diaGain = Math.random() < 0.25 ? 1 : 0;
        if (diaGain > 0) {
          this.store.diamonds += diaGain;
          this.store.save();
        }
        soundEngine.playCoinRain();
        soundEngine.playDing();
        this.particles.emitConfetti(pos, 24);
        this.pushReward('Lucky Orb Popped!', coinsGain, diaGain);
        this.pushBubble('Oooh! Shiny bonus treasure!');
        this.emitSnapshot();
        return;
      }
    }

    if (this.particles.bubbles.length > 0) {
      const bMeshes = this.particles.bubbles.map((b) => b.mesh);
      const bHits = this.raycaster.intersectObjects(bMeshes, false);
      if (bHits.length > 0) {
        const hitMesh = bHits[0].object;
        const found = this.particles.bubbles.find((b) => b.mesh === hitMesh);
        if (found) {
          this.particles.popBubble(found);
          soundEngine.playBubblePop();
          return;
        }
      }
    }

    // 2. Mode-specific pointer down!
    if (this.activeMode === 'slingshot') {
      this.activeDragZone = 'slingshot';
      this.slingshotPull.set(0, 0);
      soundEngine.playUIClick(420);
      return;
    }

    if (this.activeMode === 'bomb_drop') {
      this.triggerBombAtRay();
      return;
    }

    if (this.activeMode === 'paint_cannon') {
      this.firePaintCannon();
      return;
    }

    if (this.activeMode === 'air_blower') {
      soundEngine.playWindBurst();
      return;
    }

    if (this.activeMode === 'laser') {
      soundEngine.playLaser();
      this.particles.emitConfetti(this.laserDotObj?.position.clone() ?? this.sam.getBodyWorldPos(), 6);
      this.recordAndBubble('laser_pointer');
      return;
    }

    // 3. Raycast Sam's 3D mesh for direct interactive hit zones!
    const samHits = this.raycaster.intersectObjects(this.sam.meshes, false);
    if (samHits.length > 0) {
      const pt = samHits[0].point;
      const samOrigin = this.sam.rootGroup.position;
      const rel = pt.clone().sub(samOrigin);

      if (this.activeMode === 'tickle') {
        this.activeDragZone = 'belly';
        this.triggerTickle(pt);
        return;
      }

      if (this.activeMode === 'face_distort') {
        this.activeDragZone = this.detectFaceZone(rel);
        return;
      }

      // Smart Default Interaction Mode:
      if (rel.y > 1.24 && Math.abs(rel.x) > 0.11) {
        this.activeDragZone = rel.x > 0 ? 'earL' : 'earR';
        soundEngine.playEarYelp();
      } else if (rel.y > 1.24 && Math.abs(rel.x) <= 0.11) {
        this.activeDragZone = 'headTop';
        this.triggerHeadPat(pt);
      } else if (rel.y > 1.06 && rel.y < 1.14 && Math.abs(rel.x) < 0.06 && rel.z > 0.22) {
        this.activeDragZone = 'nose';
      } else if (rel.y > 0.96 && rel.y <= 1.24) {
        this.activeDragZone = this.detectFaceZone(rel);
      } else {
        this.activeDragZone = 'belly';
      }
      return;
    }

    // 4. Interactive Room Furniture & Secret Triggers!
    if (this.roomRoot) {
      const roomHits = this.raycaster.intersectObject(this.roomRoot, true);
      if (roomHits.length > 0) {
        let obj: THREE.Object3D | null = roomHits[0].object;
        while (obj) {
          if (obj.name === 'Interactive_Lamp') {
            this.lampOn = !this.lampOn;
            this.lampLight.intensity = this.lampOn ? 2.4 : 0.0;
            soundEngine.playUIClick(this.lampOn ? 820 : 480);
            this.trackMission('room_tap');
            this.lampClicks++;
            if (this.lampClicks >= 3) {
              this.lampClicks = 0;
              this.lampOn = true;
              this.lampLight.intensity = 2.6;
              this.unlockSecret('disco_lamp', 'Disco Lamp Party!', 'Secret Disco Mode! Let us groove!');
              this.startDance('disco');
            } else {
              this.pushBubble(this.lampOn ? 'Ooh, cozy lamp light!' : 'Moody dark studio!');
            }
            break;
          }
          if (obj.name === 'Interactive_Plant') {
            this.plantWobble = 1.0;
            this.trackMission('room_tap');
            this.plantClicks++;
            if (this.plantClicks >= 2) {
              this.plantClicks = 0;
              soundEngine.playCoinRain();
              this.particles.emitConfetti(this.sam.getHeadWorldPos().add(new THREE.Vector3(0, 0.4, 0)), 24);
              this.unlockSecret('magic_plant', 'Magic Plant Bloom!', 'Whoa! Shiny petals & coins!');
            } else {
              soundEngine.playWindBurst();
            }
            break;
          }
          if (obj.name === 'Interactive_Poster') {
            this.posterTilt = 1.0;
            soundEngine.playApplause();
            this.trackMission('room_tap');
            this.particles.emitConfetti(this.sam.getHeadWorldPos(), 20);
            this.sam.triggerAction('hero_pose', 1.8);
            this.unlockSecret('poster_hero', 'Superstar Poster!', 'I am Captain Sam!');
            break;
          }
          if (obj.name === 'Interactive_Boombox') {
            this.boomboxPulse = 1.0;
            this.trackMission('room_tap');
            this.boomboxClicks++;
            if (this.boomboxClicks >= 2) {
              this.boomboxClicks = 0;
              this.unlockSecret('boombox_party', 'Boombox Bass Remix!', 'Turn up the bass!!');
              this.startDance('breakdance');
            } else {
              soundEngine.playInstrument('drum');
              this.sam.triggerAction('dance', 2.4);
              this.sam.activeDance = 'hiphop';
              setTimeout(() => {
                if (this.sam.activeDance === 'hiphop' && this.sam.action === 'dance') {
                  this.sam.activeDance = null;
                  this.sam.action = 'idle';
                }
              }, 2400);
            }
            break;
          }
          if (obj.name === 'Cozy_Rug') {
            this.rugPullAnim = 0;
            soundEngine.playWindBurst();
            this.trackMission('room_tap');
            this.trackMission('sam_fell');
            setTimeout(() => soundEngine.playFallThud(), 180);
            this.sam.triggerAction('fall_slip', 2.1);
            this.particles.emitDizzyStars(this.sam.getHeadWorldPos());
            this.unlockSecret('rug_pull', 'Rug-Pull Prank!', 'WHOA—my feet slipped!');
            break;
          }
          obj = obj.parent;
        }
      }
    }
  };

  private detectFaceZone(rel: THREE.Vector3): 'cheekL' | 'cheekR' | 'nose' | 'lip' {
    if (rel.y < 1.045) return 'lip';
    if (Math.abs(rel.x) < 0.065 && rel.y < 1.13) return 'nose';
    return rel.x >= 0 ? 'cheekL' : 'cheekR';
  }

  private onPointerMove = (e: PointerEvent) => {
    this.updatePointerNdc(e);
    const dx = e.clientX - this.lastPointerPx.x;
    const dy = e.clientY - this.lastPointerPx.y;
    this.lastPointerPx.set(e.clientX, e.clientY);

    // Aim Laser Pointer dot when active
    if (this.activeMode === 'laser' && this.laserDotObj) {
      this.laserDotObj.visible = true;
      const lx = THREE.MathUtils.clamp(this.pointerNdc.x * 0.95, -0.95, 0.95);
      const ly = THREE.MathUtils.clamp(0.75 + this.pointerNdc.y * 0.65, 0.12, 1.55);
      this.laserDotObj.position.set(lx, ly, 0.72);
      this.sam.laserTarget = new THREE.Vector2(this.pointerNdc.x, this.pointerNdc.y);
      if (Math.random() < 0.04) soundEngine.playLaser();
      return;
    } else {
      if (this.laserDotObj) this.laserDotObj.visible = false;
      this.sam.laserTarget = null;
    }

    // Aim Air Blower continuously when active
    if (this.activeMode === 'air_blower' && this.airBlowerObj) {
      this.airBlowerObj.position.set(this.pointerNdc.x * 1.1, 0.75 + this.pointerNdc.y * 0.55, 1.25);
      this.airBlowerObj.lookAt(0, 0.9, 0);
      if (this.pointerDown) {
        this.sam.windVector.set(-this.pointerNdc.x, 0.95);
        const now = performance.now();
        if (now - this.lastWindEmit > 55) {
          this.lastWindEmit = now;
          this.particles.emitWindStreak(this.airBlowerObj.position.clone(), new THREE.Vector3(-this.pointerNdc.x * 0.5, 0, -1).normalize());
        }
      } else {
        this.sam.windVector.set(0, 0);
      }
      return;
    } else {
      this.sam.windVector.set(0, 0);
    }

    if (!this.pointerDown) return;
    this.dragDistPx += Math.hypot(dx, dy);

    if (this.activeDragZone === 'slingshot') {
      const pullX = THREE.MathUtils.clamp((e.clientX - this.dragStartPx.x) / 140, -1, 1);
      const pullY = THREE.MathUtils.clamp((e.clientY - this.dragStartPx.y) / 140, -0.4, 1.15);
      this.slingshotPull.set(pullX, pullY);
      if (this.slingshotObj) {
        this.slingshotObj.rotation.y = -pullX * 0.42;
        this.slingshotObj.rotation.x = -pullY * 0.25;
      }
      if (Math.random() < 0.09) {
        soundEngine.playSlingshotStretch(this.slingshotPull.length());
      }
      return;
    }

    if (this.activeDragZone === 'earL' || this.activeDragZone === 'earR') {
      const s = this.activeDragZone === 'earL' ? 'L' : 'R';
      const ex = THREE.MathUtils.clamp((e.clientX - this.dragStartPx.x) / 90, -1, 1);
      const ey = THREE.MathUtils.clamp(-(e.clientY - this.dragStartPx.y) / 90, -1, 1);
      this.sam.earPullState = { side: s, dx: ex, dy: ey };
      return;
    }

    if (this.activeDragZone === 'cheekL' || this.activeDragZone === 'cheekR' || this.activeDragZone === 'nose' || this.activeDragZone === 'lip') {
      const amt = THREE.MathUtils.clamp(this.dragDistPx / 85, 0, 1);
      if (this.activeDragZone === 'cheekL') this.sam.faceDistortState.cheekL = amt;
      if (this.activeDragZone === 'cheekR') this.sam.faceDistortState.cheekR = amt;
      if (this.activeDragZone === 'nose') this.sam.faceDistortState.nose = amt;
      if (this.activeDragZone === 'lip') this.sam.faceDistortState.lip = amt;
      if (Math.random() < 0.14) soundEngine.playFaceStretch(amt);
      return;
    }

    if (this.activeDragZone === 'headTop') {
      this.sam.patIntensity = 1.0;
      const now = performance.now();
      if (now - this.lastPatSound > 420) {
        this.lastPatSound = now;
        soundEngine.playPurr();
        this.particles.emitHearts(this.sam.getHeadWorldPos(), 2);
      }
      return;
    }

    if (this.activeDragZone === 'belly') {
      if (this.activeMode === 'tickle') {
        this.sam.tickleIntensity = 1.0;
        const now = performance.now();
        if (now - this.lastTickleSound > 480) {
          this.lastTickleSound = now;
          soundEngine.playGiggle();
        }
      } else {
        // Horizontal drag spins Sam around!
        this.sam.spinVelocity = THREE.MathUtils.clamp(dx * 0.42, -16, 16);
        this.spinAccum += Math.abs(dx);
      }
    }
  };

  private onPointerUp = () => {
    if (!this.pointerDown) return;
    this.pointerDown = false;

    if (this.activeDragZone === 'slingshot') {
      this.launchSlingshotProjectile();
      this.activeDragZone = 'none';
      return;
    }

    if (this.activeDragZone === 'earL' || this.activeDragZone === 'earR') {
      const dir = Math.abs(this.sam.earPullState.dx) > Math.abs(this.sam.earPullState.dy) ? 'side' : 'vertical';
      this.sam.earPullState = { side: null, dx: 0, dy: 0 };
      this.recordAndBubble('ear_pull', dir);
      this.activeDragZone = 'none';
      return;
    }

    if (
      (this.activeDragZone === 'cheekL' ||
        this.activeDragZone === 'cheekR' ||
        this.activeDragZone === 'nose' ||
        this.activeDragZone === 'lip') &&
      this.dragDistPx > 14
    ) {
      soundEngine.playBoingHit();
      this.recordAndBubble('face_distortion');
    } else if (this.activeDragZone === 'nose' && this.dragDistPx <= 14) {
      this.triggerNoseBoop();
    } else if (this.activeDragZone === 'headTop') {
      this.recordAndBubble('head_pat');
    } else if (this.activeDragZone === 'belly' && this.spinAccum > 90 && this.activeMode !== 'tickle') {
      soundEngine.playDizzySpin();
      this.sam.triggerAction('spin_dizzy', 2.4);
      this.particles.emitDizzyStars(this.sam.getHeadWorldPos());
      this.recordAndBubble('spin_around');
    } else if (this.activeDragZone === 'belly' && this.dragDistPx <= 14 && this.activeMode !== 'tickle') {
      // Quick poke on Sam's tummy triggers 1 of 4 random playful reactions!
      const variant = Math.floor(Math.random() * 4);
      soundEngine.playBoingHit();
      this.sam.triggerAction('belly_poke', 1.0, variant);
      this.particles.emitHearts(this.sam.getBodyWorldPos(), 2);
      this.recordAndBubble('belly_poke');
    } else if (this.activeDragZone === 'belly' && this.activeMode === 'tickle') {
      this.recordAndBubble('tickle');
    }

    this.sam.faceDistortState = { cheekL: 0, cheekR: 0, nose: 0, lip: 0 };
    this.activeDragZone = 'none';
  };

  // =========================================================================
  // ALL 25 INTERACTIVE ACTIVITIES
  // =========================================================================

  public setToolMode(mode: PointerToolMode) {
    soundEngine.playUIClick();
    this.activeMode = mode;
    this.sam.mirrorMode = mode === 'mirror';

    this.syncSlingshotVisuals();
    if (this.airBlowerObj) this.airBlowerObj.visible = mode === 'air_blower';
    if (this.paintCannonObj) this.paintCannonObj.visible = mode === 'paint_cannon';
    if (this.laserDotObj) this.laserDotObj.visible = mode === 'laser';
    if (mode !== 'laser') this.sam.laserTarget = null;

    if (mode === 'mirror') {
      this.recordAndBubble('mirror_mode');
    } else if (mode === 'laser') {
      soundEngine.playLaser();
      this.recordAndBubble('laser_pointer');
    }
    this.emitSnapshot();
  }

  // #1 Bomb Surprise
  public triggerBombAtRay(customX = 0) {
    if (!this.propsSource || this.bombTimer > 0) return;
    const src = this.propsSource.getObjectByName('Prop_Bomb');
    if (!src) return;
    if (this.activeBombObj) this.scene.remove(this.activeBombObj);

    const bomb = src.clone(true);
    const dropX = customX || THREE.MathUtils.clamp(this.pointerNdc.x * 0.7, -0.5, 0.5);
    bomb.position.set(dropX, 0.0, 0.48);
    bomb.scale.setScalar(1.1);
    this.scene.add(bomb);
    this.activeBombObj = bomb;
    this.bombTimer = 1.05;

    soundEngine.playBombFuse();
    this.sam.triggerAction('bomb_anticipate', 1.05);
  }

  // #2 Slingshot Projectile Launch
  private launchSlingshotProjectile() {
    soundEngine.playSlingshotLaunch();
    const targetX = -this.slingshotPull.x * 0.55;
    const targetY = 0.85 + this.slingshotPull.y * 0.5;
    const start = new THREE.Vector3(0, 0.96, 1.55);
    const goal = new THREE.Vector3(targetX, targetY, 0.15);
    const vel = goal.sub(start).multiplyScalar(2.6);
    vel.y += 1.8;

    const colors = [0xffd166, 0xef476f, 0x06d6a0];
    const col = colors[Math.floor(Math.random() * colors.length)];
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 16, 12),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 })
    );
    mesh.position.copy(start);
    mesh.castShadow = true;
    this.scene.add(mesh);
    this.flyingProps.push({ mesh, vel, age: 0, maxAge: 1.8, kind: 'slingshot' });
    this.slingshotPull.set(0, 0);
    this.slingSnapRecoil = 0.25;
  }

  // #3 Giant Hammer (winds up beside Sam, slams directly onto Sam's head, squashes & knocks him down!)
  public triggerGiantHammer() {
    if (!this.hammerObj) return;
    this.hammerObj.visible = true;
    this.hammerObj.position.set(0.45, 0.72, 0.12);
    this.hammerObj.rotation.set(0, 0, -1.25);
    this.hammerAnim = 0;
    this.hammerImpactDone = false;
    soundEngine.playWindBurst();
  }

  // #4 Tickle Mode
  private triggerTickle(pt: THREE.Vector3) {
    this.sam.tickleIntensity = 1.0;
    soundEngine.playGiggle();
    this.particles.emitHearts(pt, 2);
  }

  // #5 Bubble Machine
  public triggerBubbleMachine() {
    soundEngine.playBubblePop();
    for (let i = 0; i < 8; i++) {
      this.particles.spawnBubble(
        new THREE.Vector3((Math.random() - 0.5) * 1.4, 0.45 + Math.random() * 0.9, 0.15 + Math.random() * 0.5)
      );
    }
    this.sam.triggerAction('bubble_chase', 1.6);
    this.recordAndBubble('bubbles');
  }

  // #7 Water Splash
  public triggerWaterSplash() {
    soundEngine.playWaterSplash();
    const pos = this.sam.getBodyWorldPos().add(new THREE.Vector3(0, 0.25, 0.15));
    this.particles.emitWaterSplash(pos, 40);
    this.sam.clearMess(); // Washes off soot & paint!
    this.sam.triggerAction('water_hit', 0.85);
    setTimeout(() => soundEngine.playWindBurst(), 850);
    this.recordAndBubble('water_splash');
    this.emitSnapshot();
  }

  // #8 Paint Cannon
  public firePaintCannon() {
    const colorHex = this.paintColors[this.paintColorIndex++ % this.paintColors.length];
    soundEngine.playPaintSplat();
    const start = new THREE.Vector3(0.55, 0.72, 1.25);
    const goal = new THREE.Vector3(
      THREE.MathUtils.clamp(this.pointerNdc.x * 0.3, -0.25, 0.25),
      THREE.MathUtils.clamp(0.85 + this.pointerNdc.y * 0.45, 0.35, 1.25),
      0.22
    );
    const vel = goal.sub(start).multiplyScalar(3.4);
    const blob = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 14, 10),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.18 })
    );
    blob.position.copy(start);
    this.scene.add(blob);
    this.flyingProps.push({ mesh: blob, vel, age: 0, maxAge: 1.2, kind: 'paint', colorHex });
  }

  // #9 Giant Fan
  public toggleGiantFan() {
    this.sam.fanActive = !this.sam.fanActive;
    if (this.standingFanObj) this.standingFanObj.visible = this.sam.fanActive;
    if (this.sam.fanActive) {
      soundEngine.startFanHum();
      this.recordAndBubble('giant_fan');
      this.checkZeroGFanSecret();
    } else {
      soundEngine.stopFanHum();
    }
    this.emitSnapshot();
  }

  // #10 Spring Punch
  public triggerSpringPunch() {
    if (!this.springGloveObj) return;
    this.springGloveObj.visible = true;
    this.springGloveObj.position.set(0, 0.76, 1.45);
    this.springAnim = 0;
    soundEngine.playSpringPunch();
    const kb = this.store.hasUpgrade('upg_mega_knockback') ? 1.5 : 1.0;
    setTimeout(() => {
      this.sam.triggerAction('fall_knockout', 2.25);
      this.sam.applyImpulse(0, 1.65 * kb, -1.65 * kb);
      this.particles.emitDizzyStars(this.sam.getHeadWorldPos());
      this.trackMission('sam_fell');
      setTimeout(() => soundEngine.playFallThud(), 260);
    }, 150);
    this.recordAndBubble('spring_punch');
  }

  // #13 Nose Boop (5 varied random reactions!)
  public triggerNoseBoop() {
    this.boopStreak++;
    if (this.boopStreak >= 4) {
      this.boopStreak = 0;
      soundEngine.playSneeze();
      this.sam.triggerAction('nose_sneeze', 1.35);
      setTimeout(() => {
        this.sam.applyImpulse(0, 1.4, -1.1);
        this.particles.emitWindStreak(this.sam.getHeadWorldPos(), new THREE.Vector3(0, 0, 1));
        this.particles.emitConfetti(this.sam.getHeadWorldPos(), 24);
        this.unlockSecret('mega_sneeze', 'Supersonic Mega-Sneeze!', 'AAACHOOOOOO!!');
      }, 360);
      this.recordAndBubble('nose_boop');
      return;
    }

    const roll = Math.random();
    if (roll < 0.35) {
      soundEngine.playSneeze();
      this.sam.triggerAction('nose_sneeze', 1.15);
      setTimeout(() => {
        this.sam.applyImpulse(0, 0.8, -0.45);
      }, 360);
    } else {
      soundEngine.playNoseBoop();
      this.sam.triggerAction('nose_boop', 0.9, Math.floor(Math.random() * 5));
    }
    this.recordAndBubble('nose_boop');
  }

  // #26 Super Jump Flip
  public triggerSuperJump() {
    soundEngine.playGravityToggle(true);
    this.sam.triggerAction('super_jump', 1.3);
    this.particles.emitConfetti(this.sam.getBodyWorldPos(), 16);
    this.recordAndBubble('super_jump');
  }

  // #27 Ninja Mode
  public triggerNinjaMode() {
    soundEngine.playNinjaCry();
    this.sam.triggerAction('ninja_flips', 1.45);
    this.particles.emitWindStreak(this.sam.getBodyWorldPos(), new THREE.Vector3(0, 1, 0));
    this.recordAndBubble('ninja_mode');
  }

  // #28 Party Popper
  public triggerPartyPopper() {
    soundEngine.playMagicFireworks();
    soundEngine.playApplause();
    this.sam.triggerAction('party_cheer', 2.0);
    this.particles.emitConfetti(this.sam.getHeadWorldPos().add(new THREE.Vector3(0, 0.35, 0)), 42);
    this.recordAndBubble('party_popper');
  }

  // #29 Rocket Boots
  public triggerRocketBoots() {
    soundEngine.playExplosion();
    this.sam.triggerAction('rocket_hover', 2.2);
    this.particles.emitFireBreath(this.sam.getBodyWorldPos().add(new THREE.Vector3(0, -0.45, 0)));
    this.particles.emitConfetti(this.sam.getBodyWorldPos(), 18);
    this.recordAndBubble('rocket_boots');
  }

  // #30 Lullaby Nap
  public triggerLullaby() {
    soundEngine.playYawn();
    this.sam.triggerAction('lullaby_nap', 3.0);
    this.particles.emitHearts(this.sam.getHeadWorldPos(), 4);
    this.recordAndBubble('lullaby');
  }

  // #31 Pillow Fight Feather Storm
  public triggerPillowFight() {
    soundEngine.playPoof();
    soundEngine.playGiggle();
    this.sam.triggerAction('pillow_flurry', 1.5);
    this.particles.emitConfetti(this.sam.getHeadWorldPos().add(new THREE.Vector3(0, 0.25, 0)), 34);
    this.sam.applyImpulse((Math.random() - 0.5) * 0.8, 0.65, -0.35);
    this.recordAndBubble('pillow_fight');
  }

  // #32 Magic Potion (alternates Grow GIANT & Shrink TINY!)
  public triggerMagicPotion() {
    soundEngine.playMagicPotion();
    const grow = this.magicGrowNext;
    this.magicGrowNext = !this.magicGrowNext;
    this.sam.triggerAction(grow ? 'magic_giant' : 'magic_tiny', 3.4);
    this.particles.emitConfetti(this.sam.getBodyWorldPos(), 26);
    this.recordAndBubble('magic_potion');
  }

  // #33 Fireworks Show
  public triggerFireworksShow() {
    soundEngine.playMagicFireworks();
    this.sam.triggerAction('fireworks_awe', 2.8);
    this.particles.emitConfetti(new THREE.Vector3(-0.7, 1.85, 0.2), 30);
    setTimeout(() => {
      soundEngine.playMagicFireworks();
      this.particles.emitConfetti(new THREE.Vector3(0.75, 1.9, 0.2), 30);
    }, 550);
    setTimeout(() => {
      soundEngine.playApplause();
      this.particles.emitConfetti(new THREE.Vector3(0, 2.05, 0.2), 36);
    }, 1100);
    this.recordAndBubble('fireworks_show');
  }

  // #34 Disco Ball Party
  public triggerDiscoBall() {
    this.discoBallTimer = 5.5;
    this.startDance('disco');
    this.recordAndBubble('disco_ball');
  }

  // ===== 8 NEW SLAPSTICK PRANKS =====
  public triggerPieSplat() {
    soundEngine.playPieSplat();
    const pieGroup = new THREE.Group();
    const tin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.12, 0.03, 18),
      new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.65, roughness: 0.25 })
    );
    const cream = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 14, 10),
      new THREE.MeshStandardMaterial({ color: 0xfff8ed, roughness: 0.35 })
    );
    cream.scale.set(1, 0.55, 1);
    cream.position.y = 0.03;
    const cherry = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.2 })
    );
    cherry.position.y = 0.1;
    pieGroup.add(tin, cream, cherry);
    pieGroup.rotation.x = Math.PI * 0.45;
    pieGroup.position.set(0, 1.08, 1.45);
    this.scene.add(pieGroup);

    const start = performance.now();
    const step = () => {
      const t = (performance.now() - start) / 180;
      if (t < 1) {
        pieGroup.position.z = THREE.MathUtils.lerp(1.45, 0.26, t);
        pieGroup.position.y = THREE.MathUtils.lerp(1.08, 1.12, t);
        requestAnimationFrame(step);
      } else {
        this.scene.remove(pieGroup);
        this.particles.emitPaintBurst(this.sam.getHeadWorldPos().add(new THREE.Vector3(0, 0.04, 0.22)), 0xfff8ed);
        this.particles.emitPaintBurst(this.sam.getHeadWorldPos().add(new THREE.Vector3(0, 0.04, 0.22)), 0xffb3d9);
      }
    };
    requestAnimationFrame(step);

    this.sam.triggerAction('pie_splat', 1.85);
    this.sam.applyImpulse(0, 0.35, -0.55);
    this.recordAndBubble('pie_splat');
  }

  public triggerWhoopee() {
    soundEngine.playWhoopee();
    const cushion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.21, 0.06, 20),
      new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.45 })
    );
    cushion.position.set(0, 0.05, 0.05);
    this.scene.add(cushion);
    setTimeout(() => {
      cushion.scale.set(1.3, 0.25, 1.3);
      this.particles.emitPaintBurst(new THREE.Vector3(0, 0.14, 0.05), 0xa3e635);
    }, 100);
    setTimeout(() => this.scene.remove(cushion), 1600);

    this.sam.triggerAction('whoopee', 1.75);
    this.recordAndBubble('whoopee');
  }

  public triggerHelium() {
    soundEngine.playHeliumSqueak();
    const balloonGroup = new THREE.Group();
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 16, 14),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.18, metalness: 0.08 })
    );
    bulb.scale.set(0.92, 1.15, 0.92);
    const string = new THREE.Mesh(
      new THREE.CylinderGeometry(0.005, 0.005, 0.55, 6),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    string.position.y = -0.35;
    balloonGroup.add(bulb, string);
    balloonGroup.position.set(0.32, 1.55, 0.18);
    this.scene.add(balloonGroup);

    const start = performance.now();
    const step = () => {
      const elapsed = (performance.now() - start) / 1000;
      if (elapsed < 2.75) {
        const env = elapsed < 0.4 ? elapsed / 0.4 : elapsed > 2.2 ? (2.75 - elapsed) / 0.55 : 1;
        balloonGroup.position.y = 1.48 + env * 0.72 + Math.sin(elapsed * 5) * 0.08;
        requestAnimationFrame(step);
      } else {
        this.scene.remove(balloonGroup);
      }
    };
    requestAnimationFrame(step);

    this.sam.triggerAction('helium', 2.75);
    this.particles.emitConfetti(this.sam.getHeadWorldPos(), 16);
    this.recordAndBubble('helium');
  }

  public triggerSpider() {
    soundEngine.playSpiderScare();
    const spider = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e1b2e, roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), bodyMat);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
    const eL = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), eyeMat);
    const eR = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), eyeMat);
    eL.position.set(-0.022, 0.01, 0.058);
    eR.position.set(0.022, 0.01, 0.058);
    const thread = new THREE.Mesh(
      new THREE.CylinderGeometry(0.004, 0.004, 1.2, 6),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc })
    );
    thread.position.y = 0.6;
    spider.add(body, eL, eR, thread);
    for (let s = -1; s <= 1; s += 2) {
      for (let k = 0; k < 4; k++) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.005, 0.13, 6), bodyMat);
        leg.position.set(s * 0.065, -0.01, (k - 1.5) * 0.025);
        leg.rotation.z = s * (0.7 + k * 0.1);
        spider.add(leg);
      }
    }
    spider.position.set(0, 2.3, 0.42);
    this.scene.add(spider);

    const start = performance.now();
    const step = () => {
      const t = (performance.now() - start) / 1000;
      if (t < 1.85) {
        const drop = t < 0.25 ? t / 0.25 : t > 1.5 ? (1.85 - t) / 0.35 : 1;
        spider.position.y = THREE.MathUtils.lerp(2.3, 1.15, drop) + Math.sin(t * 14) * 0.03;
        spider.rotation.y = Math.sin(t * 8) * 0.25;
        requestAnimationFrame(step);
      } else {
        this.scene.remove(spider);
      }
    };
    requestAnimationFrame(step);

    this.sam.triggerAction('spider_scare', 1.85);
    this.sam.applyImpulse(0, 0.4, -0.45);
    this.recordAndBubble('spider');
  }

  public triggerBanana() {
    soundEngine.playBananaSlip();
    const peel = new THREE.Group();
    const peelMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
    for (let i = 0; i < 4; i++) {
      const petal = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.018, 0.14), peelMat);
      const ang = (i * Math.PI) / 2 + 0.4;
      petal.position.set(Math.cos(ang) * 0.05, 0.012, Math.sin(ang) * 0.05);
      petal.rotation.y = -ang;
      petal.rotation.x = 0.2;
      peel.add(petal);
    }
    peel.position.set(-0.08, 0.02, 0.18);
    this.scene.add(peel);
    setTimeout(() => this.scene.remove(peel), 2200);

    this.sam.triggerAction('banana_slip', 2.25);
    this.trackMission('sam_fell');
    setTimeout(() => {
      this.particles.emitDizzyStars(this.sam.getHeadWorldPos());
    }, 520);
    this.recordAndBubble('banana');
  }

  public triggerJackBox() {
    soundEngine.playJackBox();
    const boxGroup = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.24, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.32 })
    );
    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.04, 0.26),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 })
    );
    lid.position.y = 0.13;
    const clown = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.28 })
    );
    const nose = new THREE.Mesh(
      new THREE.SphereGeometry(0.03, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xef4444 })
    );
    nose.position.set(0, 0, 0.09);
    clown.add(nose);
    clown.position.y = 0.04;
    clown.visible = false;
    boxGroup.add(box, lid, clown);
    boxGroup.position.set(0, 0.2, 0.56);
    this.scene.add(boxGroup);

    const start = performance.now();
    let popped = false;
    const step = () => {
      const t = (performance.now() - start) / 1000;
      if (t < 1.8) {
        if (t < 0.58) {
          boxGroup.rotation.z = Math.sin(t * 28) * 0.06;
        } else {
          if (!popped) {
            popped = true;
            clown.visible = true;
            this.particles.emitConfetti(boxGroup.position.clone().add(new THREE.Vector3(0, 0.35, 0)), 24);
          }
          lid.position.y = 0.26;
          lid.rotation.x = -1.2;
          clown.position.y = 0.34 + Math.sin((t - 0.58) * 18) * 0.07;
        }
        requestAnimationFrame(step);
      } else {
        this.scene.remove(boxGroup);
      }
    };
    requestAnimationFrame(step);

    this.sam.triggerAction('jackbox_scare', 1.85);
    this.recordAndBubble('jackbox');
  }

  public triggerBubblegum() {
    soundEngine.playBubblegumPop();
    this.sam.triggerAction('bubblegum', 1.9);
    setTimeout(() => {
      this.particles.emitPaintBurst(this.sam.getHeadWorldPos().add(new THREE.Vector3(0, -0.02, 0.3)), 0xff66b3);
    }, 1320);
    this.recordAndBubble('bubblegum');
  }

  public triggerBucketTrap() {
    soundEngine.playBucketTrap();
    const bucket = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.12, 0.24, 18),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 })
    );
    bucket.add(body);
    bucket.position.set(0, 2.05, 0.06);
    this.scene.add(bucket);

    const start = performance.now();
    let splashed = false;
    const step = () => {
      const t = (performance.now() - start) / 1000;
      if (t < 1.55) {
        if (t < 0.35) {
          bucket.position.y = THREE.MathUtils.lerp(2.05, 1.55, t / 0.35);
          bucket.rotation.x = (t / 0.35) * 1.9;
        } else if (!splashed) {
          splashed = true;
          this.particles.emitWaterSplash(this.sam.getHeadWorldPos().add(new THREE.Vector3(0, 0.2, 0)), 36);
          this.particles.emitIceBurst(this.sam.getHeadWorldPos().add(new THREE.Vector3(0, 0.15, 0)), 14);
        }
        requestAnimationFrame(step);
      } else {
        this.scene.remove(bucket);
      }
    };
    requestAnimationFrame(step);

    this.sam.triggerAction('bucket_trap', 1.3);
    this.recordAndBubble('bucket_trap');
  }

  // #14 Head Pat
  private triggerHeadPat(pt: THREE.Vector3) {
    this.sam.patIntensity = 1.0;
    soundEngine.playPurr();
    this.particles.emitHearts(pt, 4);
  }

  // #16 Freeze Ray
  public triggerFreezeRay() {
    if (this.freezeRayObj) {
      this.freezeRayObj.visible = true;
      this.freezeRayObj.position.set(-0.68, 0.92, 1.25);
      this.freezeRayObj.lookAt(0, 0.92, 0);
      this.freezeAnim = 0;
    }
    soundEngine.playFreezeRay();
    this.particles.emitIceBurst(this.sam.getBodyWorldPos(), 26);
    this.sam.triggerAction('freeze_locked', 2.4);
    setTimeout(() => {
      soundEngine.playIceShatter();
      this.particles.emitIceBurst(this.sam.getBodyWorldPos(), 20);
      this.emitSnapshot();
    }, 2400);
    this.recordAndBubble('freeze_ray');
    this.emitSnapshot();
  }

  // #17 Gravity Switch
  public toggleGravitySwitch() {
    this.sam.lowGravity = !this.sam.lowGravity;
    soundEngine.playGravityToggle(this.sam.lowGravity);
    if (this.sam.lowGravity) {
      this.recordAndBubble('gravity_switch');
      this.checkZeroGFanSecret();
    } else {
      this.sam.applyImpulse(0, -1.2, 0);
    }
    this.emitSnapshot();
  }

  // #18 Electric Shock Prank
  public triggerElectricShock() {
    soundEngine.playElectricZap();
    this.sam.shockTimer = 1.4;
    this.sam.triggerAction('electric_shock', 0.95);
    this.particles.emitElectricSparks(this.sam.getBodyWorldPos());
    if (this.costume.hat === 'wizard') {
      soundEngine.playMagicFireworks();
      this.particles.emitConfetti(this.sam.getHeadWorldPos().add(new THREE.Vector3(0, 0.4, 0)), 36);
      this.unlockSecret('wizard_storm', 'Wizard Fireworks Storm!', 'Abracadabra ZAP!!');
    }
    this.recordAndBubble('electric_shock');
  }

  private checkZeroGFanSecret() {
    if (this.sam.lowGravity && this.sam.fanActive) {
      this.sam.spinVelocity = 12;
      soundEngine.playMagicFireworks();
      this.particles.emitConfetti(this.sam.getBodyWorldPos(), 24);
      this.unlockSecret('zero_g_fan', 'Zero-G Tornado Spin!', 'Weeee! I am orbiting the room!');
    }
  }

  // #19 Dance Battle
  public startDance(style: DanceStyle) {
    if (this.sam.activeDance === style) {
      this.stopDance();
      return;
    }
    this.sam.equipInstrument('none', this.propsSource);
    this.sam.activeDance = style;
    this.sam.triggerAction('dance', 0); // continuous until stopped
    soundEngine.startMusicLoop(style);
    const partyMult = this.store.hasUpgrade('upg_party_fever') ? 2 : 1;
    this.particles.emitConfetti(this.sam.getBodyWorldPos(), 18 * partyMult);
    this.recordAndBubble('dance_battle', style);
    this.emitSnapshot();
  }

  public stopDance() {
    this.sam.activeDance = null;
    if (this.sam.action === 'dance') this.sam.action = 'idle';
    soundEngine.stopMusicLoop();
    this.emitSnapshot();
  }

  // #21 Musical Instruments
  public toggleInstrument(inst: InstrumentType) {
    this.stopDance();
    if (this.sam.activeInstrument === inst || inst === 'none') {
      this.sam.equipInstrument('none', this.propsSource);
      if (this.sam.action === 'instrument') this.sam.action = 'idle';
      this.emitSnapshot();
      return;
    }
    this.sam.equipInstrument(inst, this.propsSource);
    this.sam.triggerAction('instrument', 2.4);
    soundEngine.playInstrument(inst);
    const partyMult = this.store.hasUpgrade('upg_party_fever') ? 2 : 1;
    this.particles.emitConfetti(this.sam.getHeadWorldPos(), 14 * partyMult);
    this.recordAndBubble('instruments', inst);
    this.emitSnapshot();
  }

  // #22 Food Feeding
  public tossFood(food: FoodType) {
    if (!this.propsSource) return;
    const map: Record<FoodType, string> = {
      pizza: 'Prop_Food_Pizza',
      donut: 'Prop_Food_Donut',
      chili: 'Prop_Food_Chili',
      icecream: 'Prop_Food_IceCream',
      apple: 'Prop_Food_Apple',
    };
    const src = this.propsSource.getObjectByName(map[food]);
    if (!src) return;
    const item = src.clone(true);
    item.position.set((Math.random() - 0.5) * 0.6, 0.72, 1.45);
    item.scale.setScalar(1.25);
    this.scene.add(item);

    const mouthGoal = this.sam.getHeadWorldPos().add(new THREE.Vector3(0, -0.08, 0.2));
    const vel = mouthGoal.sub(item.position).multiplyScalar(2.8);
    vel.y += 1.4;
    this.flyingProps.push({ mesh: item, vel, age: 0, maxAge: 1.5, kind: 'food', foodType: food });
    soundEngine.playUIClick(600);
  }

  // #23 Photo Booth
  public setPhotoBooth(open: boolean, pose?: PhotoPose, backdrop?: PhotoBackdrop) {
    if (open) {
      this.stopDance();
      this.sam.activePhotoPose = pose ?? 'hero';
      this.sam.triggerAction('photo_pose', 0);
      this.setBackdrop(backdrop ?? this.photoBackdrop);
    } else {
      this.sam.activePhotoPose = null;
      if (this.sam.action === 'photo_pose') this.sam.action = 'idle';
      this.setBackdrop('room');
    }
  }

  public setBackdrop(backdrop: PhotoBackdrop) {
    this.photoBackdrop = backdrop;
    if (!this.studioBackdropMesh || !this.roomRoot) return;
    if (backdrop === 'room') {
      this.studioBackdropMesh.visible = false;
      this.roomRoot.visible = true;
    } else {
      this.roomRoot.visible = false;
      this.studioBackdropMesh.visible = true;
      const mat = this.studioBackdropMesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(backdrop === 'sunset' ? 0xff9e7d : backdrop === 'neon' ? 0x1b1464 : 0xd8f3dc);
    }
  }

  public capturePhotoDataUrl(): string {
    soundEngine.playCameraShutter();
    this.renderer.render(this.scene, this.camera);
    this.recordAndBubble('photo_booth');
    return this.renderer.domElement.toDataURL('image/png');
  }

  // #24 Costume Studio
  public setCostume(next: Partial<CostumeState>) {
    soundEngine.playUIClick(740);
    this.costume = { ...this.costume, ...next };
    this.sam.updateCostumes(this.costume, this.propsSource);
    this.recordAndBubble('costume_studio');
    this.emitSnapshot();
  }

  // #25 Voice Mimic
  public async toggleVoiceMimic() {
    soundEngine.unlock();
    if (this.voiceState === 'idle') {
      this.voiceState = 'recording';
      this.sam.triggerAction('voice_listen', 0);
      this.emitSnapshot();
      this.usedRealMic = await soundEngine.startVoiceRecording();
      if (!this.usedRealMic) {
        this.pushBubble('Listening (synth mimic ready when you tap Stop!)');
      } else {
        this.pushBubble('Speak now! Tap Stop when done...');
      }
    } else if (this.voiceState === 'recording') {
      this.voiceState = 'mimicking';
      this.sam.triggerAction('voice_mimic', 0);
      this.emitSnapshot();
      soundEngine.stopVoiceRecordingAndMimic(
        (amp) => {
          this.sam.voiceAmplitude = amp;
        },
        () => {
          this.voiceState = 'idle';
          this.sam.voiceAmplitude = 0;
          if (this.sam.action === 'voice_mimic') this.sam.action = 'idle';
          this.recordAndBubble('voice_mimic');
          this.emitSnapshot();
        },
        this.usedRealMic
      );
    }
  }

  public washSamClean() {
    this.triggerWaterSplash();
  }

  // =========================================================================
  // FRAME LOOP
  // =========================================================================
  private loop = () => {
    this.rafId = requestAnimationFrame(this.loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastFrameMs) / 1000);
    this.lastFrameMs = now;
    const nowSec = now / 1000;

    // Playtime progression timer + automatic HUD countdown refresh
    const becameReady = this.store.tickPlaytime(dt);
    const curSec = Math.floor(this.store.playtimeSeconds);
    if (becameReady) {
      soundEngine.playShopBell();
      this.pushBubble('Playtime Gift Ready! Claim your Coins & Diamonds!');
      this.emitSnapshot();
    } else if (curSec !== this.lastPlaytimeEmitSec) {
      this.lastPlaytimeEmitSec = curSec;
      this.emitSnapshot();
    }

    // AI Personality tick (mood-driven random idle actions + SFX + particles!)
    const aiTick = this.ai.tick(now);
    this.sam.mood = this.ai.mood;
    if (aiTick.autonomousAction) {
      this.sam.triggerIdleSubAction(aiTick.autonomousAction);
      if (aiTick.autonomousAction === 'yawn' || aiTick.autonomousAction === 'idle_snooze_sway') {
        soundEngine.playYawn();
      } else if (aiTick.autonomousAction === 'laugh') {
        soundEngine.playGiggle();
      } else if (aiTick.autonomousAction === 'idle_kungfu') {
        soundEngine.playNinjaCry();
      } else if (aiTick.autonomousAction === 'idle_spin_tail') {
        soundEngine.playDizzySpin();
      } else if (aiTick.autonomousAction === 'idle_juggle') {
        soundEngine.playBubblePop();
        this.particles.emitConfetti(this.sam.getHeadWorldPos().add(new THREE.Vector3(0, 0.2, 0)), 8);
      } else if (aiTick.autonomousAction === 'idle_stomp_tantrum') {
        soundEngine.playFallThud();
        this.particles.emitExplosion(this.sam.getBodyWorldPos().add(new THREE.Vector3(0, -0.3, 0)));
      } else if (aiTick.autonomousAction === 'idle_air_guitar') {
        soundEngine.playInstrument('guitar');
      } else if (aiTick.autonomousAction === 'idle_peek_nervous') {
        soundEngine.playEarYelp();
      } else if (aiTick.autonomousAction === 'idle_moonwalk') {
        soundEngine.playDing();
      }
    }
    if (aiTick.bubbleText) {
      this.pushBubble(aiTick.bubbleText);
    }
    if (aiTick.moodChanged) {
      this.emitSnapshot();
    }

    // Periodic Floating Golden Bonus Orb in the room (keeps idle engaging!)
    if (this.bonusOrbObj) {
      if (!this.bonusOrbObj.visible) {
        this.nextBonusOrbInSec -= dt;
        if (this.nextBonusOrbInSec <= 0) {
          this.bonusOrbObj.visible = true;
          this.bonusOrbAge = 0;
          this.bonusOrbObj.position.set((Math.random() < 0.5 ? -1 : 1) * (0.65 + Math.random() * 0.35), 1.05, 0.35);
          soundEngine.playDing();
          this.pushBubble('Ooh!! Tap that floating Golden Orb!');
        }
      } else {
        this.bonusOrbAge += dt;
        this.bonusOrbObj.rotation.y += dt * 3.0;
        this.bonusOrbObj.position.y = 1.05 + Math.sin(nowSec * 3.5) * 0.16;
        if (this.bonusOrbAge > 11) {
          this.bonusOrbObj.visible = false;
          this.nextBonusOrbInSec = 18 + Math.random() * 14;
        }
      }
    }

    if (this.discoBallTimer > 0) {
      this.discoBallTimer -= dt;
      if (this.discoBallTimer <= 0 && this.sam.activeDance === 'disco') {
        this.stopDance();
      }
    }

    // Fan blade spin + wind streaks
    if (this.sam.fanActive && this.fanBladesObj) {
      this.fanBladesObj.rotation.z += dt * 26;
      if (Math.random() < 0.25) {
        this.particles.emitWindStreak(
          new THREE.Vector3(-1.1, 1.05, 0.25),
          new THREE.Vector3(1.0, 0, -0.25).normalize()
        );
      }
    }

    // Bubble chase automatic interaction
    if (this.particles.bubbles.length > 0 && this.sam.action === 'bubble_chase') {
      const targetB = this.particles.bubbles[0];
      if (targetB && targetB.mesh.position.distanceTo(this.sam.getHeadWorldPos()) < 0.72 && Math.random() < 0.04) {
        this.particles.popBubble(targetB);
        soundEngine.playBubblePop();
      }
    }

    // Bomb countdown
    if (this.bombTimer > 0) {
      this.bombTimer -= dt;
      if (this.activeBombObj) {
        const s = 1.1 + Math.sin(nowSec * 35) * 0.08;
        this.activeBombObj.scale.setScalar(s);
      }
      if (this.bombTimer <= 0 && this.activeBombObj) {
        const pos = this.activeBombObj.position.clone().add(new THREE.Vector3(0, 0.2, 0));
        this.scene.remove(this.activeBombObj);
        this.activeBombObj = null;
        soundEngine.playExplosion();
        this.particles.emitExplosion(pos);
        const kb = this.store.hasUpgrade('upg_mega_knockback') ? 1.5 : 1.0;
        this.sam.triggerAction('bomb_blast', 0.72);
        this.sam.applyImpulse(0, 1.85 * kb, -1.0 * kb);
        this.trackMission('sam_fell');
        setTimeout(() => {
          soundEngine.playFallThud();
          this.sam.triggerAction('fall_knockout', 2.0);
        }, 680);
        this.recordAndBubble('bomb');
        this.emitSnapshot();
      }
    }

    // Hammer overhead wind-up, slam onto Sam's head, squash & knock Sam down!
    if (this.hammerAnim >= 0 && this.hammerObj) {
      this.hammerAnim += dt;
      if (this.hammerAnim < 0.20) {
        // Wind up backward to the side
        const wp = this.hammerAnim / 0.20;
        this.hammerObj.position.set(0.45, 0.72 + wp * 0.14, 0.12);
        this.hammerObj.rotation.set(0, 0, -1.05 - wp * 0.35);
      } else if (this.hammerAnim < 0.38) {
        // Fast overhead swing slamming onto Sam's head!
        const sp = (this.hammerAnim - 0.20) / 0.18;
        const ease = sp * sp;
        this.hammerObj.position.set(0.45, 0.86 - ease * 0.18, 0.12);
        this.hammerObj.rotation.set(0, 0, -1.40 + ease * 2.02);
        if (sp >= 0.82 && !this.hammerImpactDone) {
          this.hammerImpactDone = true;
          soundEngine.playHammerBonk();
          this.sam.triggerAction('hammer_squash', 0.85);
          this.particles.emitDizzyStars(this.sam.getHeadWorldPos());
          this.recordAndBubble('hammer');
          const kb = this.store.hasUpgrade('upg_mega_knockback') ? 1.5 : 1.0;
          setTimeout(() => {
            soundEngine.playFallThud();
            this.sam.applyImpulse(0, 0.9 * kb, -0.6 * kb);
            this.sam.triggerAction('fall_knockout', 2.1);
            this.trackMission('sam_fell');
          }, 820);
        }
      } else if (this.hammerAnim < 0.75) {
        // Rebound bounce
        const rp = (this.hammerAnim - 0.38) / 0.37;
        this.hammerObj.position.set(0.45, 0.68 + rp * 0.16, 0.12);
        this.hammerObj.rotation.set(0, 0, 0.62 - Math.sin(rp * Math.PI) * 0.45);
      } else {
        this.hammerAnim = -1;
        this.hammerObj.visible = false;
      }
    }

    // Dynamic 3D Slingshot Elastic Rubber Bands + Pouch + Ammo!
    if (this.activeMode === 'slingshot' && this.slingshotObj) {
      this.updateSlingshotElastic(dt, nowSec);
    }

    // Continuous Belly Tickle Overload Secret -> Collapse laughing!
    if (this.tickleCollapsedCooldown > 0) this.tickleCollapsedCooldown -= dt;
    if (this.pointerDown && this.activeDragZone === 'belly' && this.activeMode === 'tickle') {
      this.tickleAccumSec += dt;
      if (this.tickleAccumSec >= 2.1 && this.tickleCollapsedCooldown <= 0) {
        this.tickleAccumSec = 0;
        this.tickleCollapsedCooldown = 3.2;
        soundEngine.playGiggle();
        this.sam.triggerAction('fall_laugh', 2.6);
        this.particles.emitHearts(this.sam.getHeadWorldPos(), 8);
        this.unlockSecret('tickle_collapse', 'Tickle Overload!', 'HAHAHA! STOP! I CANNOT BREATHE!');
      }
    } else {
      this.tickleAccumSec = Math.max(0, this.tickleAccumSec - dt * 1.5);
    }

    // Spring boxing glove punch animation
    if (this.springAnim >= 0 && this.springGloveObj) {
      this.springAnim += dt;
      const p = Math.min(1, this.springAnim / 0.45);
      const ext = Math.sin(p * Math.PI);
      this.springGloveObj.position.z = 1.45 - ext * 1.05;
      this.springGloveObj.scale.set(1, 1, 1 + ext * 1.1);
      if (this.springAnim >= 0.52) {
        this.springAnim = -1;
        this.springGloveObj.visible = false;
      }
    }

    // Freeze ray animation
    if (this.freezeAnim >= 0 && this.freezeRayObj) {
      this.freezeAnim += dt;
      if (this.freezeAnim >= 0.75) {
        this.freezeAnim = -1;
        this.freezeRayObj.visible = false;
      }
    }

    // Rug-pull wobble animation
    if (this.rugPullAnim >= 0 && this.rugObj) {
      this.rugPullAnim += dt;
      const p = this.rugPullAnim / 0.45;
      this.rugObj.position.z = Math.sin(p * Math.PI) * 0.22;
      if (this.rugPullAnim >= 0.45) {
        this.rugObj.position.z = 0;
        this.rugPullAnim = -1;
      }
    }

    // Update flying projectiles (Slingshot, Paint Cannon, Food)
    for (let i = this.flyingProps.length - 1; i >= 0; i--) {
      const fp = this.flyingProps[i];
      fp.age += dt;
      fp.vel.y -= 5.2 * dt;
      fp.mesh.position.addScaledVector(fp.vel, dt);
      fp.mesh.rotation.x += dt * 7;
      fp.mesh.rotation.y += dt * 5;

      const samCenter = this.sam.getBodyWorldPos().add(new THREE.Vector3(0, 0.15, 0));
      const dist = fp.mesh.position.distanceTo(samCenter);

      if (!fp.hitDone && dist < 0.46) {
        fp.hitDone = true;
        if (fp.kind === 'slingshot') {
          soundEngine.playBoingHit();
          this.sam.triggerAction('slingshot_hit', 0.95);
          this.sam.applyImpulse(fp.vel.x * 0.25, 0.9, -0.6);
          this.particles.emitConfetti(fp.mesh.position.clone(), 8);
          this.recordAndBubble('slingshot');
        } else if (fp.kind === 'paint') {
          const col = fp.colorHex ?? 0xff477e;
          this.particles.emitPaintBurst(fp.mesh.position.clone(), col);
          this.sam.addPaintSplatter(fp.mesh.position.clone(), col);
          this.sam.triggerAction('paint_hit', 0.75);
          this.recordAndBubble('paint_cannon');
          this.emitSnapshot();
        } else if (fp.kind === 'food' && fp.foodType) {
          soundEngine.playFoodEat(fp.foodType);
          const prevFood = this.lastFoodFed;
          this.lastFoodFed = fp.foodType;
          if (
            (prevFood === 'chili' && fp.foodType === 'icecream') ||
            (prevFood === 'icecream' && fp.foodType === 'chili')
          ) {
            soundEngine.playMagicFireworks();
            this.particles.emitConfetti(this.sam.getHeadWorldPos(), 28);
            this.particles.emitFireBreath(this.sam.getHeadWorldPos().add(new THREE.Vector3(0, -0.06, 0.25)));
            this.unlockSecret('fire_ice_burp', 'Fire & Ice Burp!', 'BURRRRP! Spicy frosty rainbow!');
          }
          if (fp.foodType === 'chili') {
            this.sam.triggerAction('eat_chili', 2.2);
            setTimeout(() => {
              this.particles.emitFireBreath(this.sam.getHeadWorldPos().add(new THREE.Vector3(0, -0.08, 0.28)));
            }, 680);
          } else if (fp.foodType === 'icecream') {
            this.sam.triggerAction('eat_icecream', 2.0);
            this.particles.emitIceBurst(this.sam.getHeadWorldPos(), 10);
          } else {
            this.sam.triggerAction('eat_food', 1.6);
            this.particles.emitHearts(this.sam.getHeadWorldPos(), 3);
          }
          this.recordAndBubble('food_feeding', fp.foodType);
        }
        this.scene.remove(fp.mesh);
        this.flyingProps.splice(i, 1);
        continue;
      }

      if (fp.age >= fp.maxAge || fp.mesh.position.y < -0.2) {
        this.scene.remove(fp.mesh);
        this.flyingProps.splice(i, 1);
      }
    }

    // Room micro-animations
    if (this.plantObj && this.plantWobble > 0) {
      this.plantWobble = Math.max(0, this.plantWobble - dt * 1.2);
      this.plantObj.rotation.z = Math.sin(nowSec * 16) * 0.12 * this.plantWobble;
    }
    if (this.posterObj && this.posterTilt > 0) {
      this.posterTilt = Math.max(0, this.posterTilt - dt * 0.8);
      this.posterObj.rotation.z = Math.sin(nowSec * 10) * 0.16 * this.posterTilt;
    }
    if (this.boomboxObj && this.boomboxPulse > 0) {
      this.boomboxPulse = Math.max(0, this.boomboxPulse - dt * 1.4);
      const sc = 1 + Math.abs(Math.sin(nowSec * 22)) * 0.08 * this.boomboxPulse;
      this.boomboxObj.scale.setScalar(sc);
    }

    // Disco lights during Dance Battle
    const dancing = this.sam.activeDance !== null;
    this.discoLights.forEach((dl, idx) => {
      dl.intensity = dancing ? 1.8 + Math.sin(nowSec * 8 + idx * 2) * 1.2 : 0;
      dl.position.x = Math.sin(nowSec * 2.5 + idx * 2.1) * 1.4;
    });

    // Update Sam + Particles
    this.sam.update(dt, nowSec);
    this.particles.update(dt);

    this.renderer.render(this.scene, this.camera);
  };

  private updateSlingshotElastic(dt: number, nowSec: number) {
    if (!this.slingshotObj || !this.slingBandL || !this.slingBandR || !this.slingPouch || !this.slingAmmo) return;

    if (this.slingSnapRecoil > 0) {
      this.slingSnapRecoil = Math.max(0, this.slingSnapRecoil - dt);
    }
    this.syncSlingshotVisuals();

    this.slingshotObj.updateMatrixWorld(true);
    const tipL = new THREE.Vector3(-0.11, 0.315, 0).applyMatrix4(this.slingshotObj.matrixWorld);
    const tipR = new THREE.Vector3(0.11, 0.315, 0).applyMatrix4(this.slingshotObj.matrixWorld);
    const mid = tipL.clone().add(tipR).multiplyScalar(0.5);

    const isPulling = this.activeDragZone === 'slingshot';
    const pullZ = isPulling
      ? 0.08 + Math.min(0.45, this.slingshotPull.length() * 0.38)
      : this.slingSnapRecoil > 0
        ? -Math.sin(nowSec * 45) * 0.12 * (this.slingSnapRecoil / 0.25)
        : 0.02;
    const pullX = isPulling ? this.slingshotPull.x * 0.16 : 0;
    const pullY = isPulling ? -this.slingshotPull.y * 0.14 : 0;

    const pouchPos = mid.clone().add(new THREE.Vector3(pullX, pullY, pullZ));
    this.slingPouch.position.copy(pouchPos);
    this.slingPouch.lookAt(mid.clone().add(new THREE.Vector3(0, 0, -1)));
    this.slingAmmo.position.copy(pouchPos).add(new THREE.Vector3(0, 0.01, -0.025));

    const stretchStretch = isPulling ? 1 + this.slingshotPull.length() * 0.4 : 1;
    const matL = this.slingBandL.material as THREE.MeshStandardMaterial;
    matL.color.setHex(isPulling && this.slingshotPull.length() > 0.65 ? 0xef4444 : 0xf59e0b);

    const alignBand = (band: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) => {
      const dir = b.clone().sub(a);
      const len = Math.max(0.01, dir.length());
      band.position.copy(a).addScaledVector(dir, 0.5);
      band.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      const thin = Math.max(0.55, 1.0 / Math.sqrt(stretchStretch));
      band.scale.set(thin, len, thin);
    };
    alignBand(this.slingBandL, tipL, pouchPos);
    alignBand(this.slingBandR, tipR, pouchPos);
  }

  public claimPlaytimeGift() {
    const res = this.store.claimPlaytimeGift();
    if (!res) return;
    soundEngine.playCoinRain();
    soundEngine.playMagicFireworks();
    this.particles.emitConfetti(this.sam.getHeadWorldPos().add(new THREE.Vector3(0, 0.3, 0)), 32);
    this.sam.triggerAction('party_cheer', 1.4);
    this.pushReward(`Playtime Gift #${res.streak}!`, res.coins, res.diamonds);
    this.pushBubble(`Yay! +${res.coins} Coins & +${res.diamonds} Diamonds!`);
    this.emitSnapshot();
  }

  public purchaseShopItem(id: ShopItemId): { ok: boolean; reason?: string } {
    const res = this.store.purchaseItem(id);
    if (!res.ok) {
      soundEngine.playUIClick(320);
      return { ok: false, reason: res.reason };
    }
    soundEngine.playShopBell();
    soundEngine.playCoinRain();
    this.particles.emitConfetti(this.sam.getHeadWorldPos(), 26);
    this.sam.triggerAction('hero_pose', 1.2);
    this.trackMission('item_unlocked');
    this.pushBubble(`Unlocked ${res.item.label}! Let's try it!`);
    this.emitSnapshot();
    return { ok: true };
  }

  public resetSave() {
    this.store.resetSave();
    this.discoveredSecrets.clear();
    this.emitSnapshot();
  }

  public claimDailyReward() {
    const res = this.store.claimDailyReward();
    if (!res) return;
    soundEngine.playFanfare();
    soundEngine.playCoinRain();
    this.particles.emitConfetti(this.sam.getHeadWorldPos().add(new THREE.Vector3(0, 0.3, 0)), 36);
    this.sam.triggerAction('party_cheer', 1.6);
    this.pushReward(`Day ${res.day} Daily Bonus!`, res.coins, res.diamonds);
    this.pushBubble(`Day ${res.day} Streak! +${res.coins} Coins & +${res.diamonds} Diamonds!`);
    this.emitSnapshot();
  }

  public spinLuckyWheel(mode: 'free' | 'coins' | 'diamonds') {
    const res = this.store.spinLuckyWheel(mode);
    if (!res.ok) {
      soundEngine.playUIClick(320);
      return res;
    }
    setTimeout(() => {
      soundEngine.playFanfare();
      soundEngine.playCoinRain();
      this.particles.emitConfetti(this.sam.getHeadWorldPos().add(new THREE.Vector3(0, 0.35, 0)), 40);
      this.sam.triggerAction('super_jump', 1.3);
      this.pushReward(res.label || 'Lucky Spin Win!', res.coins, res.diamonds);
      this.pushBubble(res.unlockedItem ? `WHOA! Unlocked ${res.unlockedItem.label}!` : `${res.label}`);
      this.emitSnapshot();
    }, 3200);
    this.emitSnapshot();
    return res;
  }

  public cycleMusicTrack(): string {
    const name = soundEngine.cycleAmbientTrack();
    soundEngine.playUIClick(760);
    this.pushBubble(`Now playing: ${name}`);
    this.emitSnapshot();
    return name;
  }

  public toggleMusicMuted() {
    soundEngine.setMusicMuted(!soundEngine.isMusicMuted());
    soundEngine.playUIClick(640);
    this.emitSnapshot();
  }

  private trackMission(eventKey: string) {
    const completed = this.store.trackEvent(eventKey, 1);
    if (completed.length > 0) {
      soundEngine.playCoinRain();
      completed.forEach((t) => {
        this.pushReward(`Quest Done: ${t.title}`, t.coinReward, t.diamondReward);
      });
    }
  }

  private pushReward(title: string, coins: number, diamonds: number) {
    this.onReward?.({
      id: this.rewardToastCounter++,
      title,
      coins,
      diamonds,
    });
  }

  private unlockSecret(id: string, title: string, bubbleLine: string) {
    this.pushBubble(bubbleLine);
    if (!this.discoveredSecrets.has(id)) {
      this.discoveredSecrets.add(id);
      this.store.discoveredSecrets.add(id);
      const bonusCoins = 20;
      const bonusDiamonds = 1;
      this.store.coins += bonusCoins;
      this.store.diamonds += bonusDiamonds;
      this.store.save();
      this.trackMission('secret_found');
      soundEngine.playSecretUnlock();
      this.onSecret?.({
        id: this.secretToastCounter++,
        title: `${title} (+${bonusCoins}🪙 +${bonusDiamonds}💎)`,
        count: this.discoveredSecrets.size,
        total: this.totalSecrets,
      });
      this.emitSnapshot();
    }
  }

  private recordAndBubble(activity: ActivityId, detail?: string) {
    const res = this.ai.recordInteraction(activity, detail);
    this.sam.mood = res.mood;
    if (res.reactionLine) {
      this.pushBubble(res.reactionLine);
    }

    // Grant small active-play Coins (throttled to prevent click-farming) & track quest progress!
    this.store.awardActivePlayCoins(1);
    this.trackMission(activity);
    if (
      activity === 'bomb' ||
      activity === 'slingshot' ||
      activity === 'hammer' ||
      activity === 'paint_cannon' ||
      activity === 'spring_punch' ||
      activity === 'freeze_ray' ||
      activity === 'electric_shock' ||
      activity === 'pie_splat' ||
      activity === 'whoopee' ||
      activity === 'helium' ||
      activity === 'spider' ||
      activity === 'banana' ||
      activity === 'jackbox' ||
      activity === 'bubblegum' ||
      activity === 'bucket_trap'
    ) {
      this.trackMission('prank_any');
    }

    this.emitSnapshot();
  }

  private pushBubble(text: string) {
    this.onBubble({
      id: this.bubbleCounter++,
      text,
      mood: this.ai.mood,
    });
  }

  private emitSnapshot() {
    this.onSnapshot({
      mood: this.ai.mood,
      annoyance: Math.round(this.ai.annoyance),
      affection: Math.round(this.ai.affection),
      energy: Math.round(this.ai.energy),
      recentHistory: [...this.ai.recentHistory],
      activeMode: this.activeMode,
      fanActive: this.sam.fanActive,
      lowGravity: this.sam.lowGravity,
      mirrorMode: this.sam.mirrorMode,
      activeDance: this.sam.activeDance,
      activeInstrument: this.sam.activeInstrument,
      costume: { ...this.costume },
      isFrozen: this.sam.action === 'freeze_locked',
      hasSoot: this.sam.sootLevel > 0.15,
      hasPaint: this.sam.hasPaint(),
      isWet: this.sam.wetLevel > 0.15,
      voiceState: this.voiceState,
      secretsFound: this.discoveredSecrets.size,
      totalSecrets: this.totalSecrets,
      coins: this.store.coins,
      diamonds: this.store.diamonds,
      unlockedItems: Array.from(this.store.unlockedSet),
      upgrades: Array.from(this.store.upgradeSet),
      playtimeSeconds: Math.floor(this.store.playtimeSeconds),
      nextGiftInSec: this.store.nextGiftInSec,
      giftReady: this.store.giftReady,
      giftStreak: this.store.giftStreak,
      activeTasks: this.store.activeTasks.map((t) => ({ ...t })),
      completedTasksCount: this.store.completedTasksCount,
      dailyDay: this.store.dailyDay,
      dailyClaimedToday: this.store.dailyClaimedToday,
      freeSpinReady: this.store.freeSpinReady,
      nextSpinInSec: this.store.nextSpinInSec,
      bgmTrackName: soundEngine.getAmbientTrackName(),
      musicMuted: soundEngine.isMusicMuted(),
    });
  }
}
