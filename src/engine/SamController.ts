import * as THREE from 'three';
import {
  CostumeState,
  DanceStyle,
  InstrumentType,
  MoodType,
  PhotoPose,
} from '../types/game';
import { AutonomousIdleAction } from './PersonalityAI';

export type SamActionState =
  | 'idle'
  | 'bomb_anticipate'
  | 'bomb_blast'
  | 'bomb_cough'
  | 'slingshot_hit'
  | 'hammer_squash'
  | 'tickle_laugh'
  | 'bubble_chase'
  | 'wind_blow'
  | 'water_hit'
  | 'water_shake'
  | 'paint_hit'
  | 'spring_punch'
  | 'ear_pull'
  | 'nose_boop'
  | 'nose_sneeze'
  | 'head_pat'
  | 'spin_dizzy'
  | 'freeze_locked'
  | 'freeze_shiver'
  | 'electric_shock'
  | 'dance'
  | 'instrument'
  | 'eat_food'
  | 'eat_chili'
  | 'eat_icecream'
  | 'photo_pose'
  | 'voice_listen'
  | 'voice_mimic'
  | 'fall_knockout'
  | 'fall_slip'
  | 'fall_laugh'
  | 'hero_pose'
  | 'belly_poke'
  | 'super_jump'
  | 'ninja_flips'
  | 'party_cheer'
  | 'rocket_hover'
  | 'lullaby_nap'
  | 'magic_giant'
  | 'magic_tiny'
  | 'pillow_flurry'
  | 'fireworks_awe'
  | 'pie_splat'
  | 'whoopee'
  | 'helium'
  | 'spider_scare'
  | 'banana_slip'
  | 'jackbox_scare'
  | 'bubblegum'
  | 'bucket_trap';

interface PaintDrip {
  mesh: THREE.Mesh;
  bone: THREE.Bone;
  age: number;
  dripSpeed: number;
  startY: number;
}

export class SamController {
  public rootGroup = new THREE.Group();
  public modelRoot: THREE.Object3D | null = null;
  public armatureRoot: THREE.Object3D | null = null;
  public meshes: THREE.SkinnedMesh[] = [];
  public bones: Record<string, THREE.Bone> = {};
  private restPos: Record<string, THREE.Vector3> = {};
  private restQuat: Record<string, THREE.Quaternion> = {};
  private parentRestWorldQuat: Record<string, THREE.Quaternion> = {};
  private targetBoneEuler: Record<string, THREE.Euler> = {};
  private targetMorphs: Record<string, number> = {};
  private currentMorphs: Record<string, number> = {};

  // Materials cache for wet, soot, freeze, shock overlays
  private furMaterials: Array<{
    mat: THREE.MeshStandardMaterial;
    origColor: THREE.Color;
    origRoughness: number;
  }> = [];

  // Status effects
  public sootLevel = 0;
  public wetLevel = 0;
  public freezeLevel = 0;
  public shockTimer = 0;
  public lowGravity = false;
  public mirrorMode = false;
  public fanActive = false;

  // Dynamic paint splatters attached to Sam's bones
  private paintDrips: PaintDrip[] = [];

  // Costume & Instrument mounts
  private costumeGroup = new THREE.Group();
  private equippedCostumes: THREE.Object3D[] = [];
  private equippedInstrumentObj: THREE.Object3D | null = null;
  private iceShellMesh: THREE.Mesh | null = null;
  private pieFaceMesh: THREE.Mesh | null = null;
  private bubblegumMesh: THREE.Mesh | null = null;

  // Action state machine
  public action: SamActionState = 'idle';
  private actionTime = 0;
  private actionDuration = 0;
  private actionVariant = 0;
  private idleSubAction: AutonomousIdleAction | null = null;
  private idleSubTimer = 0;

  // Continuous interactive inputs
  public pointerNdc = new THREE.Vector2(0, 0);
  public windVector = new THREE.Vector2(0, 0); // x = horizontal, y = strength
  public earPullState: { side: 'L' | 'R' | null; dx: number; dy: number } = { side: null, dx: 0, dy: 0 };
  public faceDistortState = { cheekL: 0, cheekR: 0, nose: 0, lip: 0 };
  public spinVelocity = 0;
  public spinAngle = 0;
  public tickleIntensity = 0;
  public patIntensity = 0;
  public voiceAmplitude = 0;
  public activeDance: DanceStyle | null = null;
  public activeInstrument: InstrumentType = 'none';
  public activePhotoPose: PhotoPose | null = null;
  public mood: MoodType = 'playful';
  public laserTarget: THREE.Vector2 | null = null;
  public bodyScale = 1.0;
  public targetScale = 1.0;

  // Physics offset (knockback, low-gravity float, bounce, full-body falls)
  private bodyPos = new THREE.Vector3(0, 0, 0);
  private bodyVel = new THREE.Vector3(0, 0, 0);
  private floatPhase = 0;
  private fallPitch = 0;
  private fallRoll = 0;
  private fallLift = 0;
  private targetFallPitch = 0;
  private targetFallRoll = 0;
  private targetFallLift = 0;

  // Natural blinking
  private blinkTimer = 2.4;
  private blinkAmount = 0;

  constructor(scene: THREE.Scene) {
    scene.add(this.rootGroup);
    this.rootGroup.add(this.costumeGroup);
  }

  public initFromGLTF(gltfScene: THREE.Object3D) {
    this.modelRoot = gltfScene;
    this.rootGroup.add(gltfScene);

    gltfScene.traverse((obj) => {
      if ((obj as THREE.Bone).isBone) {
        const b = obj as THREE.Bone;
        this.bones[b.name] = b;
        this.restPos[b.name] = b.position.clone();
        this.restQuat[b.name] = b.quaternion.clone();
        this.targetBoneEuler[b.name] = new THREE.Euler(0, 0, 0, 'XYZ');
      }
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.castShadow = true;
        // Disable self-shadowing on skinned fur/cloth to prevent WebGL shadow-acne black specks
        m.receiveShadow = false;
        if ((m as THREE.SkinnedMesh).isSkinnedMesh) {
          const sm = m as THREE.SkinnedMesh;
          if (sm.morphTargetInfluences) {
            sm.morphTargetInfluences.fill(0);
          }
          this.meshes.push(sm);
        }
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        mats.forEach((mat) => {
          const std = mat as THREE.MeshStandardMaterial;
          if (std && std.isMeshStandardMaterial && !this.furMaterials.some((f) => f.mat === std)) {
            this.furMaterials.push({
              mat: std,
              origColor: std.color.clone(),
              origRoughness: std.roughness,
            });
          }
        });
      }
    });

    // Translucent ice shell for Freeze Ray
    const iceGeo = new THREE.IcosahedronGeometry(0.66, 1);
    iceGeo.scale(0.82, 1.38, 0.72);
    const iceMat = new THREE.MeshPhysicalMaterial({
      color: 0x99f0ff,
      roughness: 0.12,
      metalness: 0.05,
      transmission: 0.65,
      transparent: true,
      opacity: 0.52,
      clearcoat: 1.0,
    });
    this.iceShellMesh = new THREE.Mesh(iceGeo, iceMat);
    this.iceShellMesh.position.set(0, 0.85, 0);
    this.iceShellMesh.visible = false;
    this.rootGroup.add(this.iceShellMesh);

    // Store parent rest world quaternions so character-space bone poses NEVER twist inward
    gltfScene.updateMatrixWorld(true);
    for (const [bName, b] of Object.entries(this.bones)) {
      const pq = new THREE.Quaternion();
      if (b.parent) b.parent.getWorldQuaternion(pq);
      this.parentRestWorldQuat[bName] = pq;
    }

    // Attach transient whipped cream splat & bubblegum spheres to Sam's Head bone
    if (this.bones['Head']) {
      const creamGeo = new THREE.SphereGeometry(0.145, 16, 12);
      creamGeo.scale(1.18, 0.95, 0.36);
      const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff8ed, roughness: 0.32 });
      this.pieFaceMesh = new THREE.Mesh(creamGeo, creamMat);
      this.pieFaceMesh.position.set(0, 0.06, 0.255);
      this.pieFaceMesh.visible = false;
      this.bones['Head'].add(this.pieFaceMesh);

      const gumGeo = new THREE.SphereGeometry(0.11, 18, 14);
      const gumMat = new THREE.MeshStandardMaterial({
        color: 0xff66b3,
        roughness: 0.18,
        metalness: 0.04,
        transparent: true,
        opacity: 0.92,
      });
      this.bubblegumMesh = new THREE.Mesh(gumGeo, gumMat);
      this.bubblegumMesh.position.set(0, -0.005, 0.295);
      this.bubblegumMesh.visible = false;
      this.bones['Head'].add(this.bubblegumMesh);
    }
  }

  public getHeadWorldPos(): THREE.Vector3 {
    const v = new THREE.Vector3(0, 1.15, 0);
    if (this.bones['Head']) {
      this.bones['Head'].getWorldPosition(v);
    }
    return v;
  }

  public getBodyWorldPos(): THREE.Vector3 {
    const v = new THREE.Vector3(0, 0.72, 0);
    if (this.bones['Spine']) {
      this.bones['Spine'].getWorldPosition(v);
    }
    return v;
  }

  public triggerAction(action: SamActionState, duration = 1.6, variant = Math.floor(Math.random() * 3)) {
    this.action = action;
    this.actionTime = 0;
    this.actionDuration = duration;
    this.actionVariant = variant;
  }

  public triggerIdleSubAction(sub: AutonomousIdleAction) {
    if (this.action !== 'idle') return;
    this.idleSubAction = sub;
    this.idleSubTimer = 2.0;
  }

  public applyImpulse(vx: number, vy: number, vz: number) {
    this.bodyVel.set(vx, vy, vz);
  }

  public addPaintSplatter(worldPoint: THREE.Vector3, colorHex: number) {
    const targetBone =
      worldPoint.y > 0.96
        ? this.bones['Head']
        : worldPoint.y > 0.5
          ? this.bones['Spine']
          : this.bones['Pelvis'];
    if (!targetBone) return;

    const geo = new THREE.SphereGeometry(0.042 + Math.random() * 0.025, 10, 8);
    geo.scale(1.15, 1.35, 0.42);
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.16,
      metalness: 0.05,
    });
    const splat = new THREE.Mesh(geo, mat);
    const localPos = targetBone.worldToLocal(worldPoint.clone());
    splat.position.copy(localPos);
    splat.position.z += 0.01;
    targetBone.add(splat);

    this.paintDrips.push({
      mesh: splat,
      bone: targetBone,
      age: 0,
      dripSpeed: 0.028 + Math.random() * 0.02,
      startY: splat.position.y,
    });

    if (this.paintDrips.length > 26) {
      const oldest = this.paintDrips.shift()!;
      oldest.bone.remove(oldest.mesh);
      oldest.mesh.geometry.dispose();
      (oldest.mesh.material as THREE.Material).dispose();
    }
  }

  public clearMess() {
    this.sootLevel = 0;
    this.wetLevel = 0;
    for (const d of this.paintDrips) {
      d.bone.remove(d.mesh);
      d.mesh.geometry.dispose();
      (d.mesh.material as THREE.Material).dispose();
    }
    this.paintDrips = [];
  }

  public hasPaint(): boolean {
    return this.paintDrips.length > 0;
  }

  public updateCostumes(costume: CostumeState, propsSource: THREE.Object3D | null) {
    for (const obj of this.equippedCostumes) {
      obj.parent?.remove(obj);
    }
    this.equippedCostumes = [];
    if (!propsSource) return;

    const attach = (
      nodeName: string,
      boneName: string,
      offset: THREE.Vector3,
      rot: THREE.Euler,
      scale = 1
    ) => {
      const src = propsSource.getObjectByName(nodeName);
      const bone = this.bones[boneName];
      if (!src || !bone) return;
      const clone = src.clone(true);
      clone.position.copy(offset);
      clone.rotation.copy(rot);
      clone.scale.setScalar(scale);
      clone.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          c.castShadow = true;
        }
      });
      bone.add(clone);
      this.equippedCostumes.push(clone);
    };

    if (costume.hat === 'crown') {
      attach('Hat_Crown', 'Head', new THREE.Vector3(0, 0.34, 0.01), new THREE.Euler(0.08, 0, 0), 0.92);
    } else if (costume.hat === 'wizard') {
      attach('Hat_Wizard', 'Head', new THREE.Vector3(0, 0.34, 0.0), new THREE.Euler(0.1, 0, 0), 0.92);
    } else if (costume.hat === 'propeller') {
      attach('Hat_Propeller', 'Head', new THREE.Vector3(0, 0.31, 0.02), new THREE.Euler(0.05, 0, 0), 1.0);
    }

    if (costume.glasses === 'cool') {
      attach('Glasses_Cool', 'Head', new THREE.Vector3(0, 0.125, 0.245), new THREE.Euler(0, 0, 0), 0.95);
    } else if (costume.glasses === 'nerd') {
      attach('Glasses_Nerd', 'Head', new THREE.Vector3(0, 0.125, 0.245), new THREE.Euler(0, 0, 0), 0.95);
    }

    if (costume.accessory === 'bowtie') {
      attach('Neck_Bowtie', 'Chest', new THREE.Vector3(0, 0.12, 0.16), new THREE.Euler(0, 0, 0), 0.95);
    } else if (costume.accessory === 'cape') {
      attach('Back_Cape', 'Chest', new THREE.Vector3(0, 0.10, -0.06), new THREE.Euler(0, 0, 0), 1.0);
    }
  }

  public equipInstrument(inst: InstrumentType, propsSource: THREE.Object3D | null) {
    if (this.equippedInstrumentObj) {
      this.equippedInstrumentObj.parent?.remove(this.equippedInstrumentObj);
      this.equippedInstrumentObj = null;
    }
    this.activeInstrument = inst;
    if (inst === 'none' || !propsSource) return;

    if (inst === 'guitar') {
      const src = propsSource.getObjectByName('Prop_Guitar');
      const chest = this.bones['Chest'];
      if (src && chest) {
        const clone = src.clone(true);
        clone.position.set(0.02, -0.05, 0.22);
        clone.rotation.set(0.1, 0.2, -1.05);
        clone.scale.setScalar(0.85);
        chest.add(clone);
        this.equippedInstrumentObj = clone;
      }
    } else if (inst === 'drum') {
      const src = propsSource.getObjectByName('Prop_Drum');
      if (src) {
        const clone = src.clone(true);
        clone.position.set(0, 0.36, 0.42);
        clone.scale.setScalar(0.95);
        this.rootGroup.add(clone);
        this.equippedInstrumentObj = clone;
      }
    } else if (inst === 'microphone') {
      const src = propsSource.getObjectByName('Prop_Microphone');
      if (src) {
        const clone = src.clone(true);
        clone.position.set(0.24, 0, 0.36);
        clone.rotation.set(0, -0.35, 0);
        clone.scale.setScalar(0.95);
        this.rootGroup.add(clone);
        this.equippedInstrumentObj = clone;
      }
    }
  }

  private setBoneTarget(name: string, rx: number, ry: number, rz: number) {
    if (!this.targetBoneEuler[name]) {
      this.targetBoneEuler[name] = new THREE.Euler();
    }
    this.targetBoneEuler[name].set(rx, ry, rz);
  }

  private setMorphTarget(name: string, val: number) {
    this.targetMorphs[name] = THREE.MathUtils.clamp(val, 0, 1);
  }

  public update(dt: number, nowSec: number) {
    // 1. Update propeller cap spin if equipped
    for (const c of this.equippedCostumes) {
      const prop = c.getObjectByName('Cap_Propeller');
      if (prop) {
        prop.rotation.y += dt * (this.fanActive || this.windVector.y > 0.2 ? 24 : 7);
      }
    }

    // 2. Update paint drips sliding downward gradually
    for (const d of this.paintDrips) {
      d.age += dt;
      if (d.age < 7.0) {
        d.mesh.position.y -= d.dripSpeed * dt;
        d.mesh.scale.y = 1 + Math.min(0.9, d.age * 0.14);
      }
    }

    // 3. Freeze Ray lock
    if (this.action === 'freeze_locked') {
      this.actionTime += dt;
      this.freezeLevel = THREE.MathUtils.damp(this.freezeLevel, 1, 12, dt);
      if (this.iceShellMesh) {
        this.iceShellMesh.visible = true;
        this.iceShellMesh.position.copy(this.bodyPos).add(new THREE.Vector3(0, 0.85, 0));
      }
      this.applySurfaceMaterials(nowSec);
      if (this.actionTime >= this.actionDuration) {
        this.triggerAction('freeze_shiver', 2.0);
        this.freezeLevel = 0;
        if (this.iceShellMesh) this.iceShellMesh.visible = false;
      }
      return;
    } else {
      this.freezeLevel = THREE.MathUtils.damp(this.freezeLevel, 0, 6, dt);
      if (this.iceShellMesh) this.iceShellMesh.visible = false;
    }

    // Reset all bone, fall, & morph targets to neutral before composing procedural animation
    this.targetFallPitch = 0;
    this.targetFallRoll = 0;
    this.targetFallLift = 0;
    for (const bn of Object.keys(this.targetBoneEuler)) {
      this.targetBoneEuler[bn].set(0, 0, 0);
    }
    for (const mn of Object.keys(this.targetMorphs)) {
      this.targetMorphs[mn] = 0;
    }

    // 4. Body physics (knockback, squash/bounce, low-gravity floating)
    if (this.lowGravity) {
      this.floatPhase += dt * 1.4;
      const targetY = 0.68 + Math.sin(this.floatPhase) * 0.24;
      this.bodyPos.y = THREE.MathUtils.damp(this.bodyPos.y, targetY, 2.2, dt);
      this.bodyPos.x = THREE.MathUtils.damp(this.bodyPos.x, Math.sin(this.floatPhase * 0.7) * 0.35, 2.0, dt);
      this.bodyPos.z = THREE.MathUtils.damp(this.bodyPos.z, Math.cos(this.floatPhase * 0.5) * 0.18, 2.0, dt);
    } else {
      this.bodyVel.y -= 14 * dt; // gravity return
      this.bodyPos.addScaledVector(this.bodyVel, dt);
      if (this.bodyPos.y < 0) {
        this.bodyPos.y = 0;
        if (this.bodyVel.y < -1) this.bodyVel.y *= -0.3;
        else this.bodyVel.y = 0;
      }
      this.bodyVel.x = THREE.MathUtils.damp(this.bodyVel.x, 0, 6, dt);
      this.bodyVel.z = THREE.MathUtils.damp(this.bodyVel.z, 0, 6, dt);
      this.bodyPos.x = THREE.MathUtils.damp(this.bodyPos.x, 0, 5, dt);
      this.bodyPos.z = THREE.MathUtils.damp(this.bodyPos.z, 0, 5, dt);
    }

    // Spin inertia (Activity #15 Spin Around)
    if (Math.abs(this.spinVelocity) > 0.08) {
      this.spinAngle += this.spinVelocity * dt;
      this.spinVelocity = THREE.MathUtils.damp(this.spinVelocity, 0, 2.5, dt);
    } else {
      this.spinVelocity = 0;
      this.spinAngle = THREE.MathUtils.damp(this.spinAngle % (Math.PI * 2), 0, 5, dt);
    }

    this.rootGroup.position.copy(this.bodyPos);
    this.rootGroup.rotation.y = this.spinAngle;

    // 5. Natural blinking & Breathing
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.blinkTimer = 2.0 + Math.random() * 3.4;
      this.blinkAmount = 1.0;
    }
    this.blinkAmount = THREE.MathUtils.damp(this.blinkAmount, 0, 14, dt);
    if (this.blinkAmount > 0.05) {
      this.setMorphTarget('blink_L', this.blinkAmount);
      this.setMorphTarget('blink_R', this.blinkAmount);
    }

    const breath = Math.sin(nowSec * 2.3);
    this.setBoneTarget('Chest', breath * 0.035, 0, 0);
    this.setBoneTarget('Spine', breath * 0.02, 0, 0);
    this.setBoneTarget('Tail_1', 0.1 + Math.sin(nowSec * 2.8) * 0.14, Math.sin(nowSec * 2.1) * 0.25, 0);
    this.setBoneTarget('Tail_2', 0.12 + Math.cos(nowSec * 2.8) * 0.14, Math.cos(nowSec * 2.1) * 0.22, 0);
    this.setBoneTarget('Tail_3', 0.1, Math.sin(nowSec * 3.1) * 0.2, 0);

    // 6. Base Mood Pose & Facial Expression
    this.applyMoodBaseline(nowSec);

    // 7. Eye & Head Tracking toward cursor (or Mirror Mode!)
    const lookX = THREE.MathUtils.clamp(this.pointerNdc.x, -1, 1);
    const lookY = THREE.MathUtils.clamp(this.pointerNdc.y, -1, 1);
    this.setBoneTarget('EyeL', -lookY * 0.22, lookX * 0.30, 0);
    this.setBoneTarget('EyeR', -lookY * 0.22, lookX * 0.30, 0);
    if (this.action === 'idle' || this.mirrorMode) {
      this.setBoneTarget('Head', -lookY * 0.22, lookX * 0.34, this.mirrorMode ? -lookX * 0.18 : 0);
      this.setBoneTarget('Neck', -lookY * 0.08, lookX * 0.14, 0);
      if (this.mirrorMode) {
        // Mirror player's cursor height/x with playful arm waves & expressions!
        this.setBoneTarget('UpperArmL', -0.4 - lookY * 0.7, 0, 0.4 + Math.max(0, lookX) * 0.5);
        this.setBoneTarget('UpperArmR', -0.4 - lookY * 0.7, 0, -0.4 + Math.min(0, lookX) * 0.5);
        this.setBoneTarget('ForearmL', -0.7, 0, 0.3);
        this.setBoneTarget('ForearmR', -0.7, 0, -0.3);
        if (lookY > 0.35) this.setMorphTarget('eyes_wide', 0.8);
        else if (lookY < -0.35) this.setMorphTarget('mouth_smile', 0.9);
      }
    }

    // 8. Low-gravity floating paddle animation
    if (this.lowGravity && this.action === 'idle') {
      const p = nowSec * 5.2;
      this.setBoneTarget('UpperArmL', -0.9 + Math.sin(p) * 0.5, 0, 0.5);
      this.setBoneTarget('UpperArmR', -0.9 + Math.cos(p) * 0.5, 0, -0.5);
      this.setBoneTarget('ThighL', Math.sin(p * 0.8) * 0.4, 0, 0.15);
      this.setBoneTarget('ThighR', Math.cos(p * 0.8) * 0.4, 0, -0.15);
      this.setBoneTarget('Pelvis', Math.sin(p * 0.4) * 0.25, 0, Math.cos(p * 0.35) * 0.2);
      this.setMorphTarget('eyes_wide', 0.5);
      this.setMorphTarget('mouth_o', 0.45);
    }

    // 9. Autonomous Idle Sub-Actions (look around, scratch, yawn, smile, laugh, tilt, wave)
    if (this.action === 'idle' && this.idleSubAction && this.idleSubTimer > 0) {
      this.idleSubTimer -= dt;
      this.applyAutonomousIdle(this.idleSubAction, 1 - this.idleSubTimer / 2.0, nowSec);
      if (this.idleSubTimer <= 0) this.idleSubAction = null;
    }

    // 10. Active Main Action State (All 25 Activities!)
    if (this.action !== 'idle') {
      this.actionTime += dt;
      this.applyActiveAction(nowSec);
      if (this.actionDuration > 0 && this.actionTime >= this.actionDuration) {
        this.onActionComplete();
      }
    }

    // 11. Continuous Overrides (Wind / Fan, Ear Pull, Face Distortion, Tickle, Head Pat, Voice Mimic!)
    if (this.fanActive || this.windVector.y > 0.05) {
      const strength = this.fanActive ? 0.65 + Math.sin(nowSec * 2.2) * 0.2 : this.windVector.y;
      const dirX = this.fanActive ? 0.65 : this.windVector.x;
      const flutter = Math.sin(nowSec * 28) * 0.14 * strength;
      this.setBoneTarget('EarL_Base', -0.45 * strength + flutter, 0, -0.5 * dirX * strength);
      this.setBoneTarget('EarL_Tip', -0.55 * strength - flutter, 0, -0.4 * dirX * strength);
      this.setBoneTarget('EarR_Base', -0.45 * strength - flutter, 0, -0.5 * dirX * strength);
      this.setBoneTarget('EarR_Tip', -0.55 * strength + flutter, 0, -0.4 * dirX * strength);
      this.setBoneTarget('Spine', -0.18 * strength, 0, -0.25 * dirX * strength);
      this.setBoneTarget('Tail_1', 0.3 * strength, -0.7 * dirX * strength + flutter, 0);
      this.setBoneTarget('Tail_2', 0.35 * strength, -0.8 * dirX * strength - flutter, 0);
      this.setMorphTarget('blink_L', 0.45 * strength);
      this.setMorphTarget('blink_R', 0.45 * strength);
    }

    if (this.earPullState.side) {
      const s = this.earPullState.side;
      const { dx, dy } = this.earPullState;
      this.setBoneTarget(`Ear${s}_Base`, -dy * 0.9, 0, dx * 0.9);
      this.setBoneTarget(`Ear${s}_Tip`, -dy * 0.7, 0, dx * 0.7);
      this.setBoneTarget('Head', -dy * 0.35, dx * 0.25, -dx * 0.45);
      this.setMorphTarget('brows_sad', 0.8);
      this.setMorphTarget('mouth_o', 0.65);
      this.setBoneTarget('Jaw', 0.24, 0, 0);
    }

    // Face distortion morphs
    if (this.faceDistortState.cheekL > 0.01) this.setMorphTarget('cheek_pull_L', this.faceDistortState.cheekL);
    if (this.faceDistortState.cheekR > 0.01) this.setMorphTarget('cheek_pull_R', this.faceDistortState.cheekR);
    if (this.faceDistortState.nose > 0.01) this.setMorphTarget('nose_pull', this.faceDistortState.nose);
    if (this.faceDistortState.lip > 0.01) this.setMorphTarget('lip_pull', this.faceDistortState.lip);

    // Tickle continuous decay
    if (this.tickleIntensity > 0.05) {
      const wig = Math.sin(nowSec * 24) * 0.25 * this.tickleIntensity;
      this.setBoneTarget('Spine', 0.1, wig, wig * 0.8);
      this.setBoneTarget('UpperArmL', -0.5 + wig, 0, 0.35);
      this.setBoneTarget('UpperArmR', -0.5 - wig, 0, -0.35);
      this.setBoneTarget('ThighL', -0.25 + wig, 0, 0.15);
      this.setBoneTarget('ThighR', -0.25 - wig, 0, -0.15);
      this.setBoneTarget('Jaw', 0.32 + Math.abs(Math.sin(nowSec * 18)) * 0.15, 0, 0);
      this.setMorphTarget('eyes_happy', 1.0);
      this.setMorphTarget('mouth_smile', 1.0);
      this.tickleIntensity = THREE.MathUtils.damp(this.tickleIntensity, 0, 3.5, dt);
    }

    // Head pat continuous purr
    if (this.patIntensity > 0.05) {
      this.setBoneTarget('Head', 0.14, Math.sin(nowSec * 4) * 0.12, Math.sin(nowSec * 3) * 0.14);
      this.setMorphTarget('eyes_happy', 1.0);
      this.setMorphTarget('mouth_smile', 0.9);
      this.patIntensity = THREE.MathUtils.damp(this.patIntensity, 0, 3.0, dt);
    }

    // Voice mimic live lip sync!
    if (this.action === 'voice_mimic') {
      const amp = this.voiceAmplitude;
      this.setBoneTarget('Jaw', amp * 0.45, 0, 0);
      this.setBoneTarget('Head', -0.05 - amp * 0.1, Math.sin(nowSec * 6) * 0.14, Math.cos(nowSec * 5) * 0.08);
      this.setMorphTarget('mouth_o', amp * 0.65);
      this.setMorphTarget('mouth_smile', 0.45);
      this.setBoneTarget('EarL_Base', amp * 0.2, 0, 0);
      this.setBoneTarget('EarR_Base', amp * 0.2, 0, 0);
    } else if (this.action === 'voice_listen') {
      this.setBoneTarget('Head', 0.1, -0.18, 0.22);
      this.setBoneTarget('EarL_Base', 0.25, 0, 0.15);
      this.setBoneTarget('EarR_Base', 0.25, 0, -0.15);
      this.setMorphTarget('eyes_wide', 0.4);
    }

    // Electric shock spiky fur decay
    if (this.shockTimer > 0) {
      this.shockTimer -= dt;
      this.setMorphTarget('fur_spike', Math.min(1, this.shockTimer * 1.4));
    }

    // Soot / wet gradual fade
    if (this.wetLevel > 0) this.wetLevel = Math.max(0, this.wetLevel - dt * 0.04);

    // 12. Apply body fall, scale & rotation + blend Bone Quaternions & Morph Targets!
    this.fallPitch = THREE.MathUtils.damp(this.fallPitch, this.targetFallPitch, 10, dt);
    this.fallRoll = THREE.MathUtils.damp(this.fallRoll, this.targetFallRoll, 10, dt);
    this.fallLift = THREE.MathUtils.damp(this.fallLift, this.targetFallLift, 10, dt);
    this.bodyScale = THREE.MathUtils.damp(this.bodyScale, this.targetScale, 7, dt);
    this.rootGroup.position.set(this.bodyPos.x, this.bodyPos.y + this.fallLift, this.bodyPos.z);
    this.rootGroup.rotation.set(this.fallPitch, this.spinAngle, this.fallRoll);
    this.rootGroup.scale.setScalar(this.bodyScale);

    // Laser pointer chase pose when active
    if (this.laserTarget && this.action === 'idle') {
      const lx = THREE.MathUtils.clamp(this.laserTarget.x, -1, 1);
      const ly = THREE.MathUtils.clamp(this.laserTarget.y, -1, 1);
      this.setBoneTarget('Head', -ly * 0.35 + 0.15, lx * 0.65, -lx * 0.15);
      this.setBoneTarget('Spine', 0.22, lx * 0.35, -lx * 0.15);
      this.setBoneTarget('UpperArmL', -0.95 - ly * 0.3, 0, 0.3 + lx * 0.35);
      this.setBoneTarget('UpperArmR', -0.95 - ly * 0.3, 0, -0.3 + lx * 0.35);
      this.setBoneTarget('EyeL', -ly * 0.25, lx * 0.4, 0);
      this.setBoneTarget('EyeR', -ly * 0.25, lx * 0.4, 0);
      this.setMorphTarget('eyes_wide', 0.85);
      this.setMorphTarget('mouth_o', 0.4);
    }

    if (this.pieFaceMesh) {
      this.pieFaceMesh.visible = this.action === 'pie_splat' && this.actionTime > 0.16;
      if (this.pieFaceMesh.visible) {
        const wipe = Math.max(0, 1 - Math.max(0, this.actionTime - 1.2) / 0.6);
        this.pieFaceMesh.scale.set(1.18 * wipe, 0.95 * wipe, 0.36);
      }
    }
    if (this.bubblegumMesh) {
      this.bubblegumMesh.visible = this.action === 'bubblegum' && this.actionTime < 1.35;
      if (this.bubblegumMesh.visible) {
        const grow = 0.25 + Math.min(1.85, (this.actionTime / 1.35) * 1.85);
        this.bubblegumMesh.scale.setScalar(grow);
      }
    }

    const boneDamp = this.action === 'electric_shock' || this.action === 'hammer_squash' ? 22 : 11;
    for (const [name, bone] of Object.entries(this.bones)) {
      const targetE = this.targetBoneEuler[name];
      if (!targetE || !this.restQuat[name]) continue;
      const qChar = new THREE.Quaternion().setFromEuler(targetE);
      const pq = this.parentRestWorldQuat[name];
      const deltaQ = pq ? pq.clone().invert().multiply(qChar).multiply(pq) : qChar;
      const goalQ = deltaQ.multiply(this.restQuat[name]);
      bone.quaternion.slerp(goalQ, 1 - Math.exp(-boneDamp * dt));
    }

    for (const mesh of this.meshes) {
      const dict = mesh.morphTargetDictionary;
      const inf = mesh.morphTargetInfluences;
      if (!dict || !inf) continue;
      for (const [mName, idx] of Object.entries(dict)) {
        const goal = this.targetMorphs[mName] ?? 0;
        const prev = this.currentMorphs[mName] ?? 0;
        const next = THREE.MathUtils.damp(prev, goal, 13, dt);
        this.currentMorphs[mName] = next;
        inf[idx] = next;
      }
    }

    this.applySurfaceMaterials(nowSec);
  }

  private applyMoodBaseline(nowSec: number) {
    switch (this.mood) {
      case 'happy':
        this.setMorphTarget('mouth_smile', 0.72);
        this.setMorphTarget('eyes_happy', 0.35);
        break;
      case 'angry':
        this.setMorphTarget('brows_angry', 0.85);
        this.setMorphTarget('mouth_frown', 0.65);
        this.setBoneTarget('EarL_Base', -0.25, 0, -0.2);
        this.setBoneTarget('EarR_Base', -0.25, 0, 0.2);
        this.setBoneTarget('UpperArmL', -0.35, 0, 0.58);
        this.setBoneTarget('UpperArmR', -0.35, 0, -0.58);
        this.setBoneTarget('ForearmL', -0.65, 0, -0.2);
        this.setBoneTarget('ForearmR', -0.65, 0, 0.2);
        break;
      case 'confused':
        this.setMorphTarget('brows_sad', 0.55);
        this.setBoneTarget('Head', 0, 0, 0.22);
        this.setBoneTarget('EarL_Base', 0.2, 0, 0);
        this.setBoneTarget('EarR_Base', -0.2, 0, 0);
        break;
      case 'sleepy':
        this.setMorphTarget('blink_L', 0.55 + Math.sin(nowSec * 1.6) * 0.12);
        this.setMorphTarget('blink_R', 0.55 + Math.sin(nowSec * 1.6) * 0.12);
        this.setBoneTarget('Head', 0.14, 0, 0.08);
        this.setBoneTarget('EarL_Base', -0.35, 0, -0.2);
        this.setBoneTarget('EarR_Base', -0.35, 0, 0.2);
        break;
      case 'excited':
        this.setMorphTarget('eyes_wide', 0.45);
        this.setMorphTarget('mouth_smile', 0.8);
        this.setBoneTarget('Pelvis', Math.abs(Math.sin(nowSec * 6)) * 0.05, 0, 0);
        break;
      case 'scared':
        this.setMorphTarget('eyes_wide', 0.8);
        this.setMorphTarget('brows_sad', 0.8);
        this.setMorphTarget('mouth_o', 0.45);
        break;
      case 'playful':
        this.setMorphTarget('mouth_smile', 0.42);
        break;
    }
  }

  private applyAutonomousIdle(sub: AutonomousIdleAction, p: number, nowSec: number) {
    const bell = Math.sin(p * Math.PI);
    switch (sub) {
      case 'look_around':
        this.setBoneTarget('Head', 0.05, Math.sin(p * Math.PI * 2) * 0.45, 0);
        this.setBoneTarget('EyeL', 0, Math.sin(p * Math.PI * 2) * 0.35, 0);
        this.setBoneTarget('EyeR', 0, Math.sin(p * Math.PI * 2) * 0.35, 0);
        break;
      case 'scratch':
        this.setBoneTarget('UpperArmR', -1.45 * bell, 0, -0.65 * bell);
        this.setBoneTarget('ForearmR', -0.55 * bell, 0, -1.05 * bell + Math.sin(nowSec * 22) * 0.18 * bell);
        this.setBoneTarget('Head', 0.15 * bell, 0.25 * bell, -0.2 * bell);
        this.setMorphTarget('eyes_happy', 0.6 * bell);
        break;
      case 'yawn':
        this.setBoneTarget('Jaw', 0.48 * bell, 0, 0);
        this.setBoneTarget('Head', -0.22 * bell, 0, 0);
        this.setMorphTarget('mouth_o', 0.85 * bell);
        this.setMorphTarget('blink_L', 0.8 * bell);
        this.setMorphTarget('blink_R', 0.8 * bell);
        this.setBoneTarget('UpperArmL', -1.2 * bell, 0, 0.55 * bell);
        this.setBoneTarget('UpperArmR', -1.2 * bell, 0, -0.55 * bell);
        break;
      case 'smile':
        this.setMorphTarget('mouth_smile', bell);
        this.setMorphTarget('eyes_happy', bell * 0.8);
        break;
      case 'laugh':
        this.setBoneTarget('Spine', 0.15 * bell, 0, 0);
        this.setBoneTarget('Jaw', (0.25 + Math.abs(Math.sin(nowSec * 16)) * 0.2) * bell, 0, 0);
        this.setMorphTarget('eyes_happy', bell);
        this.setMorphTarget('mouth_smile', bell);
        break;
      case 'curious_tilt':
        this.setBoneTarget('Head', -0.08 * bell, 0.15 * bell, 0.42 * bell);
        this.setBoneTarget('EarL_Base', 0.25 * bell, 0, 0);
        this.setMorphTarget('eyes_wide', 0.55 * bell);
        break;
      case 'playful_wave':
        this.setBoneTarget('UpperArmL', -1.45 * bell, 0, 0.65 * bell);
        this.setBoneTarget('ForearmL', -0.4 * bell, 0, Math.sin(nowSec * 14) * 0.35 * bell);
        this.setMorphTarget('mouth_smile', 0.9 * bell);
        break;
      case 'surprise_peek':
        this.setBoneTarget('UpperArmL', -1.25 * bell, 0, 0.35 * bell);
        this.setBoneTarget('UpperArmR', -1.25 * bell, 0, -0.35 * bell);
        this.setBoneTarget('ForearmL', -0.9 * bell, -0.35 * bell, 0);
        this.setBoneTarget('ForearmR', -0.9 * bell, 0.35 * bell, 0);
        this.setMorphTarget('eyes_wide', bell);
        this.setMorphTarget('mouth_o', 0.6 * bell);
        break;
      case 'idle_jacks': {
        const j = Math.abs(Math.sin(p * Math.PI * 3));
        this.targetFallLift = j * 0.14;
        this.setBoneTarget('UpperArmL', -0.15 * j, 0, 2.35 * j);
        this.setBoneTarget('UpperArmR', -0.15 * j, 0, -2.35 * j);
        this.setBoneTarget('ThighL', 0, 0, 0.35 * j);
        this.setBoneTarget('ThighR', 0, 0, -0.35 * j);
        this.setMorphTarget('mouth_smile', 0.9);
        this.setMorphTarget('eyes_happy', 0.5);
        break;
      }
      case 'idle_kungfu': {
        const punch = Math.sin(p * Math.PI * 4);
        this.setBoneTarget('Spine', 0.15 * bell, punch * 0.45, 0);
        this.setBoneTarget('UpperArmL', -1.1 * bell, 0, 0.45 + Math.max(0, punch) * 0.25);
        this.setBoneTarget('UpperArmR', -1.1 * bell, 0, -0.45 - Math.max(0, -punch) * 0.25);
        this.setBoneTarget('ForearmL', -0.5 * bell, 0, 0);
        this.setBoneTarget('ForearmR', -0.5 * bell, 0, 0);
        this.setBoneTarget('ThighL', -0.45 * bell, 0, 0.25 * bell);
        this.setBoneTarget('ThighR', 0.2 * bell, 0, -0.25 * bell);
        this.setMorphTarget('brows_angry', 0.75 * bell);
        break;
      }
      case 'idle_flex':
        this.setBoneTarget('Chest', -0.15 * bell, 0, 0);
        this.setBoneTarget('UpperArmL', -0.15 * bell, 0, 1.35 * bell);
        this.setBoneTarget('UpperArmR', -0.15 * bell, 0, -1.35 * bell);
        this.setBoneTarget('ForearmL', -0.35 * bell, 0, 1.25 * bell);
        this.setBoneTarget('ForearmR', -0.35 * bell, 0, -1.25 * bell);
        this.setMorphTarget('mouth_smile', 0.9 * bell);
        this.setMorphTarget('eyes_happy', 0.4 * bell);
        break;
      case 'idle_moonwalk': {
        const mw = Math.sin(p * Math.PI * 4);
        this.setBoneTarget('Pelvis', 0.06 * bell, 0.35 * bell, mw * 0.08);
        this.setBoneTarget('ThighL', mw * 0.42 * bell, 0, 0);
        this.setBoneTarget('ThighR', -mw * 0.42 * bell, 0, 0);
        this.setBoneTarget('UpperArmL', -0.7 * bell, 0, 0.35);
        this.setBoneTarget('UpperArmR', -0.4 * bell, 0, -0.35);
        this.setBoneTarget('Head', -0.1 * bell, -0.25 * bell, 0.12 * bell);
        this.setMorphTarget('mouth_smile', 0.85 * bell);
        break;
      }
      case 'idle_juggle': {
        const jg = nowSec * 11;
        this.setBoneTarget('UpperArmL', -0.95 + Math.sin(jg) * 0.35, 0, 0.38);
        this.setBoneTarget('UpperArmR', -0.95 + Math.cos(jg) * 0.35, 0, -0.38);
        this.setBoneTarget('ForearmL', -0.7 + Math.cos(jg) * 0.3, 0, 0);
        this.setBoneTarget('ForearmR', -0.7 + Math.sin(jg) * 0.3, 0, 0);
        this.setBoneTarget('Head', -0.18 * bell, Math.sin(jg * 0.5) * 0.3, 0);
        this.setMorphTarget('eyes_wide', 0.5 * bell);
        break;
      }
      case 'idle_spin_tail':
        this.spinVelocity = 7.5 * bell;
        this.setBoneTarget('Tail_1', 0.3, Math.sin(nowSec * 22) * 0.7, 0);
        this.setBoneTarget('UpperArmL', -0.8 * bell, 0, 0.7 * bell);
        this.setBoneTarget('UpperArmR', -0.8 * bell, 0, -0.7 * bell);
        this.setMorphTarget('eyes_happy', 0.85 * bell);
        this.setMorphTarget('mouth_smile', 0.9 * bell);
        break;
      case 'idle_stomp_tantrum': {
        const stomp = Math.sin(nowSec * 16);
        this.setBoneTarget('Spine', 0.15 * bell, 0, stomp * 0.12);
        this.setBoneTarget('ThighL', Math.max(0, stomp) * 0.55 * bell, 0, 0.1);
        this.setBoneTarget('ThighR', Math.max(0, -stomp) * 0.55 * bell, 0, -0.1);
        this.setBoneTarget('UpperArmL', -0.65 * bell, 0, 0.55 * bell);
        this.setBoneTarget('UpperArmR', -0.65 * bell, 0, -0.55 * bell);
        this.setMorphTarget('brows_angry', 1.0);
        this.setMorphTarget('mouth_frown', 0.85);
        break;
      }
      case 'idle_snooze_sway':
        this.setBoneTarget('Spine', 0.18 * bell, 0, Math.sin(nowSec * 2.2) * 0.12);
        this.setBoneTarget('Head', 0.32 * bell, Math.sin(nowSec * 2) * 0.15, 0.25 * bell);
        this.setMorphTarget('blink_L', 0.95 * bell);
        this.setMorphTarget('blink_R', 0.95 * bell);
        this.setBoneTarget('Jaw', (0.1 + Math.abs(Math.sin(nowSec * 2.5)) * 0.18) * bell, 0, 0);
        break;
      case 'idle_air_guitar': {
        const str = Math.sin(nowSec * 18) * 0.42;
        this.setBoneTarget('Spine', -0.1 * bell, Math.sin(nowSec * 6) * 0.25, 0);
        this.setBoneTarget('UpperArmL', -0.95 * bell, 0, 0.35);
        this.setBoneTarget('UpperArmR', -0.75 * bell, 0, -0.35);
        this.setBoneTarget('ForearmR', -0.75 + str, 0, 0);
        this.setBoneTarget('Head', Math.sin(nowSec * 8) * 0.2, 0, 0);
        this.setMorphTarget('mouth_smile', 0.95);
        this.setMorphTarget('eyes_happy', 0.7);
        break;
      }
      case 'idle_peek_nervous': {
        const sh = Math.sin(nowSec * 24) * 0.08 * bell;
        this.setBoneTarget('Head', 0.12 * bell, Math.sin(p * Math.PI * 3) * 0.45, sh);
        this.setBoneTarget('UpperArmL', -1.15 * bell, 0, 0.32 * bell);
        this.setBoneTarget('UpperArmR', -1.15 * bell, 0, -0.32 * bell);
        this.setBoneTarget('ForearmL', -0.8 * bell, -0.35 * bell, 0);
        this.setBoneTarget('ForearmR', -0.8 * bell, 0.35 * bell, 0);
        this.setMorphTarget('eyes_wide', 0.9 * bell);
        this.setMorphTarget('brows_sad', 0.85 * bell);
        break;
      }
    }
  }

  private applyActiveAction(nowSec: number) {
    const t = this.actionTime;
    const d = Math.max(0.01, this.actionDuration);
    const p = Math.min(1, t / d);

    switch (this.action) {
      case 'bomb_anticipate':
        this.setBoneTarget('Head', 0.15, 0, -0.15);
        this.setBoneTarget('Spine', 0.18, 0, 0);
        this.setMorphTarget('eyes_wide', 0.95);
        this.setMorphTarget('mouth_o', 0.6);
        this.setBoneTarget('UpperArmL', -0.7, 0, 0.4);
        this.setBoneTarget('UpperArmR', -0.7, 0, -0.4);
        break;

      case 'bomb_blast':
        this.setBoneTarget('Spine', -0.45, 0, 0);
        this.setBoneTarget('Head', -0.35, 0, 0);
        this.setBoneTarget('UpperArmL', -1.4, 0, 0.8);
        this.setBoneTarget('UpperArmR', -1.4, 0, -0.8);
        this.setMorphTarget('eyes_wide', 1.0);
        this.setMorphTarget('mouth_o', 1.0);
        this.setMorphTarget('fur_spike', 0.75);
        this.sootLevel = 1.0;
        break;

      case 'bomb_cough': {
        const shake = Math.sin(nowSec * 28) * 0.35;
        this.setBoneTarget('Spine', 0.25, shake * 0.4, 0);
        this.setBoneTarget('Head', 0.2, shake, 0);
        this.setBoneTarget('Jaw', 0.25 + Math.abs(Math.sin(nowSec * 10)) * 0.2, 0, 0);
        this.setMorphTarget('brows_angry', 0.85);
        this.setMorphTarget('blink_L', 0.7);
        this.setMorphTarget('blink_R', 0.7);
        this.sootLevel = Math.max(0.25, 1.0 - p * 0.75);
        break;
      }

      case 'slingshot_hit': {
        const snap = Math.sin(p * Math.PI);
        const dir = this.actionVariant === 0 ? -1 : this.actionVariant === 1 ? 1 : 0;
        this.setBoneTarget('Spine', -0.38 * snap, 0, 0.3 * dir * snap);
        this.setBoneTarget('Head', -0.35 * snap, 0.3 * dir * snap, 0);
        this.setMorphTarget('eyes_wide', snap);
        this.setMorphTarget('mouth_o', snap);
        break;
      }

      case 'hammer_squash':
        if (p < 0.65) {
          // Flattened pancake!
          this.setMorphTarget('belly_squash', 1.0);
          this.setMorphTarget('eyes_wide', 1.0);
          this.setBoneTarget('Head', 0.1, 0, 0);
        } else {
          // Springy cartoon bounce recovery!
          const rp = (p - 0.65) / 0.35;
          const bounce = Math.sin(rp * Math.PI * 3) * (1 - rp) * 0.4;
          this.setMorphTarget('belly_squash', Math.max(0, 1 - rp * 2.5));
          this.setBoneTarget('Spine', bounce, 0, 0);
          this.setMorphTarget('brows_angry', 0.8);
        }
        break;

      case 'bubble_chase': {
        const reach = Math.sin(p * Math.PI);
        this.setBoneTarget('Head', -0.25 * reach, Math.sin(t * 4) * 0.3, 0);
        this.setBoneTarget('UpperArmL', -1.8 * reach, 0, 0.3);
        this.setBoneTarget('UpperArmR', -1.5 * reach, 0, -0.3);
        this.setMorphTarget('eyes_wide', 0.6);
        this.setMorphTarget('mouth_smile', 0.85);
        break;
      }

      case 'water_hit':
        this.wetLevel = 1.0;
        this.setBoneTarget('Spine', -0.25, 0, 0);
        this.setMorphTarget('blink_L', 0.9);
        this.setMorphTarget('blink_R', 0.9);
        this.setMorphTarget('mouth_frown', 0.7);
        break;

      case 'water_shake': {
        const sh = Math.sin(nowSec * 36) * 0.45;
        this.setBoneTarget('Spine', 0.15, sh * 0.5, sh * 0.3);
        this.setBoneTarget('Head', 0.1, sh, sh * 0.6);
        this.setBoneTarget('EarL_Base', -0.2, sh, sh);
        this.setBoneTarget('EarR_Base', -0.2, sh, sh);
        this.setMorphTarget('blink_L', 0.85);
        this.setMorphTarget('blink_R', 0.85);
        this.wetLevel = Math.max(0.15, 1.0 - p * 0.85);
        break;
      }

      case 'paint_hit': {
        const rec = Math.sin(p * Math.PI);
        this.setBoneTarget('Head', -0.2 * rec, 0.25 * rec, -0.15 * rec);
        this.setMorphTarget('eyes_wide', rec);
        this.setMorphTarget('mouth_o', rec * 0.8);
        break;
      }

      case 'spring_punch': {
        const k = Math.sin(p * Math.PI);
        this.setBoneTarget('Spine', -0.65 * k, 0, 0);
        this.setBoneTarget('Head', -0.45 * k, 0.3 * Math.sin(nowSec * 12), 0);
        this.setBoneTarget('UpperArmL', -1.1 * k, 0, 0.9 * k);
        this.setBoneTarget('UpperArmR', -1.1 * k, 0, -0.9 * k);
        this.setMorphTarget('eyes_wide', 0.9);
        this.setMorphTarget('mouth_o', 0.9);
        break;
      }

      case 'nose_boop': {
        if (this.actionVariant === 0) {
          // Cross-eyed blink
          this.setMorphTarget('nose_scrunch', 1.0);
          this.setBoneTarget('EyeL', 0, -0.35, 0);
          this.setBoneTarget('EyeR', 0, 0.35, 0);
          this.setBoneTarget('Head', -0.15, 0, 0.15);
        } else if (this.actionVariant === 1) {
          // Playful blep / smile
          this.setMorphTarget('nose_scrunch', 0.8);
          this.setMorphTarget('mouth_smile', 0.9);
          this.setBoneTarget('Jaw', 0.22, 0, 0);
        } else if (this.actionVariant === 2) {
          // Blink & wiggle ears
          this.setMorphTarget('blink_L', 0.9);
          this.setMorphTarget('blink_R', 0.9);
          this.setBoneTarget('EarL_Base', 0.35, 0, 0);
          this.setBoneTarget('EarR_Base', -0.35, 0, 0);
        } else if (this.actionVariant === 3) {
          // Startled honk jump + paw cover nose (safely in front!)
          const b = Math.sin(p * Math.PI);
          this.targetFallLift = b * 0.18;
          this.setBoneTarget('UpperArmL', -1.35 * b, 0, 0.25 * b);
          this.setBoneTarget('ForearmL', -0.9 * b, -0.45 * b, 0);
          this.setMorphTarget('eyes_wide', b);
          this.setMorphTarget('mouth_o', 0.85 * b);
        } else {
          // Rapid goofy head shake
          const sh = Math.sin(nowSec * 30) * 0.38 * (1 - p);
          this.setBoneTarget('Head', 0.1, sh, sh * 0.5);
          this.setMorphTarget('nose_scrunch', 0.9);
          this.setMorphTarget('mouth_smile', 0.7);
        }
        break;
      }

      case 'belly_poke': {
        const b = Math.sin(p * Math.PI);
        if (this.actionVariant === 0) {
          // Playful belly-cover giggle (hands in front Z >= 0.28!)
          this.setBoneTarget('Spine', 0.22 * b, 0, 0);
          this.setBoneTarget('UpperArmL', -0.85 * b, 0, 0.22 * b);
          this.setBoneTarget('UpperArmR', -0.85 * b, 0, -0.22 * b);
          this.setBoneTarget('ForearmL', -0.85 * b, -0.45 * b, 0);
          this.setBoneTarget('ForearmR', -0.85 * b, 0.45 * b, 0);
          this.setMorphTarget('eyes_happy', b);
          this.setMorphTarget('mouth_smile', b);
        } else if (this.actionVariant === 1) {
          // Belly drum solo (hands comfortably in front!)
          const dbeat = Math.sin(nowSec * 24) * 0.35 * b;
          this.setBoneTarget('UpperArmL', -0.85 * b, 0, 0.28 * b + Math.abs(dbeat) * 0.2);
          this.setBoneTarget('UpperArmR', -0.85 * b, 0, -0.28 * b - Math.abs(dbeat) * 0.2);
          this.setBoneTarget('ForearmL', -0.85 * b + dbeat, -0.35 * b, 0);
          this.setBoneTarget('ForearmR', -0.85 * b - dbeat, 0.35 * b, 0);
          this.setMorphTarget('mouth_smile', 0.95);
        } else if (this.actionVariant === 2) {
          // Karate block stance!
          this.setBoneTarget('Spine', -0.1 * b, 0.45 * b, 0);
          this.setBoneTarget('UpperArmL', -1.25 * b, 0, 0.55);
          this.setBoneTarget('UpperArmR', -0.95 * b, 0, -0.55);
          this.setBoneTarget('ForearmL', -0.6 * b, 0, 0);
          this.setBoneTarget('ForearmR', -0.6 * b, 0, 0);
          this.setMorphTarget('brows_angry', 0.8 * b);
        } else {
          // Surprise startle hop!
          this.targetFallLift = b * 0.24;
          this.setBoneTarget('UpperArmL', -1.4 * b, 0, 0.6 * b);
          this.setBoneTarget('UpperArmR', -1.4 * b, 0, -0.6 * b);
          this.setMorphTarget('eyes_wide', b);
          this.setMorphTarget('mouth_o', 0.8 * b);
        }
        break;
      }

      case 'super_jump': {
        const b = Math.sin(p * Math.PI);
        this.targetFallLift = b * 0.95;
        this.targetFallPitch = -p * Math.PI * 2;
        this.setBoneTarget('UpperArmL', -2.3 * b, 0, 0.3);
        this.setBoneTarget('UpperArmR', -2.3 * b, 0, -0.3);
        this.setBoneTarget('ThighL', -0.75 * b, 0, 0.15);
        this.setBoneTarget('ThighR', -0.75 * b, 0, -0.15);
        this.setMorphTarget('eyes_wide', b);
        this.setMorphTarget('mouth_smile', 0.95);
        break;
      }

      case 'ninja_flips': {
        const b = Math.sin(p * Math.PI);
        this.targetFallLift = b * 0.55;
        this.spinAngle += 0.24;
        const chop = Math.sin(nowSec * 22);
        this.setBoneTarget('Spine', 0.25 * b, chop * 0.5, 0);
        this.setBoneTarget('UpperArmL', -1.35, 0.4, chop * 0.7);
        this.setBoneTarget('UpperArmR', -1.35, -0.4, -chop * 0.7);
        this.setBoneTarget('ThighL', -0.8 * b, 0, 0.55 * b);
        this.setBoneTarget('ThighR', 0.35 * b, 0, -0.35 * b);
        this.setMorphTarget('brows_angry', 0.9);
        break;
      }

      case 'party_cheer': {
        const hop = Math.abs(Math.sin(nowSec * 12));
        this.targetFallLift = hop * 0.24;
        this.setBoneTarget('UpperArmL', -2.2 + Math.sin(nowSec * 14) * 0.4, 0, 0.4);
        this.setBoneTarget('UpperArmR', -2.2 - Math.sin(nowSec * 14) * 0.4, 0, -0.4);
        this.setBoneTarget('Head', -0.15, Math.sin(nowSec * 8) * 0.25, 0);
        this.setMorphTarget('eyes_happy', 1.0);
        this.setMorphTarget('mouth_smile', 1.0);
        break;
      }

      case 'rocket_hover': {
        const hover = 0.55 + Math.sin(nowSec * 14) * 0.12;
        const env = p < 0.18 ? p / 0.18 : p > 0.82 ? (1 - p) / 0.18 : 1;
        this.targetFallLift = hover * env;
        this.setBoneTarget('Spine', -0.18 * env, 0, Math.sin(nowSec * 8) * 0.12);
        this.setBoneTarget('UpperArmL', -2.2 * env, 0, 0.35);
        this.setBoneTarget('UpperArmR', -2.2 * env, 0, -0.35);
        this.setBoneTarget('ThighL', 0.2 + Math.sin(nowSec * 20) * 0.2, 0, 0.1);
        this.setBoneTarget('ThighR', 0.2 - Math.sin(nowSec * 20) * 0.2, 0, -0.1);
        this.setMorphTarget('eyes_wide', 0.9);
        this.setMorphTarget('mouth_o', 0.85);
        break;
      }

      case 'lullaby_nap': {
        const env = p < 0.2 ? p / 0.2 : p > 0.82 ? (1 - p) / 0.18 : 1;
        this.targetFallPitch = 0.35 * env;
        this.targetFallRoll = 0.18 * env;
        this.setBoneTarget('Head', 0.32 * env, 0.22 * env, 0.28 * env);
        this.setBoneTarget('UpperArmL', -0.55 * env, 0, 0.38 * env);
        this.setBoneTarget('UpperArmR', -0.55 * env, 0, -0.38 * env);
        this.setBoneTarget('ForearmL', -0.7 * env, 0, 0);
        this.setBoneTarget('ForearmR', -0.7 * env, 0, 0);
        this.setBoneTarget('Jaw', (0.1 + Math.abs(Math.sin(nowSec * 2.5)) * 0.18) * env, 0, 0);
        this.setMorphTarget('blink_L', 1.0 * env);
        this.setMorphTarget('blink_R', 1.0 * env);
        this.setMorphTarget('mouth_o', 0.35 * env);
        break;
      }

      case 'nose_sneeze':
        if (p < 0.38) {
          // Anticipation inhale
          const inh = p / 0.38;
          this.setBoneTarget('Head', -0.35 * inh, 0, 0);
          this.setBoneTarget('Spine', -0.2 * inh, 0, 0);
          this.setMorphTarget('nose_scrunch', inh);
          this.setMorphTarget('blink_L', inh * 0.8);
          this.setMorphTarget('blink_R', inh * 0.8);
        } else {
          // ACHOO forward snap!
          const sn = Math.sin(((p - 0.38) / 0.62) * Math.PI);
          this.setBoneTarget('Head', 0.52 * sn, 0, 0);
          this.setBoneTarget('Spine', 0.35 * sn, 0, 0);
          this.setBoneTarget('Jaw', 0.4 * sn, 0, 0);
          this.setMorphTarget('eyes_wide', sn);
          this.setMorphTarget('nose_scrunch', sn);
        }
        break;

      case 'spin_dizzy': {
        const wob = Math.sin(nowSec * 7.5) * 0.28 * (1 - p * 0.5);
        this.setBoneTarget('Spine', Math.cos(nowSec * 6) * 0.2, 0, wob);
        this.setBoneTarget('Head', Math.sin(nowSec * 8) * 0.2, Math.cos(nowSec * 5) * 0.3, -wob * 1.2);
        this.setBoneTarget('EyeL', Math.sin(nowSec * 14) * 0.25, Math.cos(nowSec * 14) * 0.25, 0);
        this.setBoneTarget('EyeR', Math.cos(nowSec * 14) * 0.25, Math.sin(nowSec * 14) * 0.25, 0);
        this.setMorphTarget('brows_sad', 0.7);
        this.setMorphTarget('mouth_o', 0.5);
        break;
      }

      case 'freeze_shiver': {
        const sh = Math.sin(nowSec * 42) * 0.14 * (1 - p);
        this.setBoneTarget('Spine', 0.15, sh, sh);
        this.setBoneTarget('Head', 0.1, -sh * 1.4, 0);
        this.setBoneTarget('UpperArmL', -0.85, 0, 0.24);
        this.setBoneTarget('UpperArmR', -0.85, 0, -0.24);
        this.setBoneTarget('ForearmL', -0.9, -0.45, 0);
        this.setBoneTarget('ForearmR', -0.9, 0.45, 0);
        this.setMorphTarget('brows_sad', 0.8);
        this.setMorphTarget('mouth_frown', 0.6);
        break;
      }

      case 'electric_shock': {
        const zap = Math.sin(nowSec * 55) * 0.22;
        this.setBoneTarget('Spine', zap, -zap, zap * 0.6);
        this.setBoneTarget('Head', -zap, zap, -zap);
        this.setBoneTarget('UpperArmL', -1.2, 0, 0.7 + zap);
        this.setBoneTarget('UpperArmR', -1.2, 0, -0.7 - zap);
        this.setMorphTarget('fur_spike', 1.0);
        this.setMorphTarget('eyes_wide', 1.0);
        this.setMorphTarget('mouth_o', 0.9);
        this.setBoneTarget('Jaw', 0.35, 0, 0);
        break;
      }

      case 'dance':
        this.applyDanceAnimation(nowSec);
        break;

      case 'instrument':
        this.applyInstrumentAnimation(nowSec);
        break;

      case 'eat_food': {
        const chew = Math.abs(Math.sin(nowSec * 14));
        this.setBoneTarget('Jaw', chew * 0.34, 0, 0);
        this.setBoneTarget('Head', 0.08 + chew * 0.08, Math.sin(nowSec * 4) * 0.12, 0);
        this.setMorphTarget('eyes_happy', 0.9);
        this.setMorphTarget('mouth_smile', 0.85);
        this.setBoneTarget('Tail_1', 0.2, Math.sin(nowSec * 8) * 0.5, 0);
        break;
      }

      case 'eat_chili': {
        const hop = Math.abs(Math.sin(nowSec * 16));
        this.setBoneTarget('Jaw', 0.45, 0, 0);
        this.setBoneTarget('Head', -0.25, Math.sin(nowSec * 18) * 0.3, 0);
        this.setBoneTarget('UpperArmL', -1.3, 0, 0.3 + Math.sin(nowSec * 22) * 0.4);
        this.setBoneTarget('UpperArmR', -1.3, 0, -0.3 - Math.sin(nowSec * 22) * 0.4);
        this.setBoneTarget('Pelvis', hop * 0.08, 0, 0);
        this.setMorphTarget('eyes_wide', 1.0);
        this.setMorphTarget('mouth_o', 1.0);
        break;
      }

      case 'eat_icecream': {
        const sh = Math.sin(nowSec * 32) * 0.12;
        this.setBoneTarget('Head', 0.15, sh, 0.2);
        this.setBoneTarget('UpperArmL', -1.5, 0.2, 0.2);
        this.setBoneTarget('UpperArmR', -1.5, -0.2, -0.2);
        this.setMorphTarget('eyes_wide', 0.85);
        this.setMorphTarget('brows_sad', 0.9);
        this.setMorphTarget('mouth_o', 0.7);
        break;
      }

      case 'photo_pose':
        this.applyPhotoPose(nowSec);
        break;

      case 'magic_giant': {
        const env = p < 0.18 ? p / 0.18 : p > 0.85 ? (1 - p) / 0.15 : 1;
        this.targetScale = 1.0 + 0.42 * env;
        this.setBoneTarget('UpperArmL', -0.2 * env, 0, 1.3 * env);
        this.setBoneTarget('UpperArmR', -0.2 * env, 0, -1.3 * env);
        this.setBoneTarget('ForearmL', -0.3 * env, 0, 1.2 * env);
        this.setBoneTarget('ForearmR', -0.3 * env, 0, -1.2 * env);
        this.setMorphTarget('eyes_wide', 0.7);
        this.setMorphTarget('mouth_smile', 0.95);
        break;
      }

      case 'magic_tiny': {
        const env = p < 0.18 ? p / 0.18 : p > 0.85 ? (1 - p) / 0.15 : 1;
        this.targetScale = 1.0 - 0.52 * env;
        const hop = Math.abs(Math.sin(nowSec * 14));
        this.targetFallLift = hop * 0.18;
        this.setBoneTarget('UpperArmL', -1.8 * env, 0, 0.4);
        this.setBoneTarget('UpperArmR', -1.8 * env, 0, -0.4);
        this.setMorphTarget('eyes_wide', 0.95);
        this.setMorphTarget('mouth_o', 0.7);
        break;
      }

      case 'pillow_flurry': {
        const rec = Math.sin(p * Math.PI);
        this.setBoneTarget('Spine', -0.25 * rec, Math.sin(nowSec * 20) * 0.35, 0.2 * rec);
        this.setBoneTarget('Head', -0.2 * rec, Math.cos(nowSec * 20) * 0.4, 0);
        this.setBoneTarget('UpperArmL', -1.4 * rec, 0.4, 0.4);
        this.setBoneTarget('UpperArmR', -1.4 * rec, -0.4, -0.4);
        this.setMorphTarget('blink_L', 0.75 * rec);
        this.setMorphTarget('blink_R', 0.75 * rec);
        this.setMorphTarget('mouth_smile', 0.8);
        break;
      }

      case 'fireworks_awe': {
        this.setBoneTarget('Head', -0.35, Math.sin(nowSec * 3.5) * 0.35, 0);
        this.setBoneTarget('UpperArmL', -2.0 + Math.sin(nowSec * 8) * 0.25, 0, 0.3);
        this.setBoneTarget('UpperArmR', -2.0 - Math.sin(nowSec * 8) * 0.25, 0, -0.3);
        this.setMorphTarget('eyes_wide', 0.9);
        this.setMorphTarget('mouth_o', 0.75);
        break;
      }

      case 'fall_knockout': {
        // Knocked backward flat onto the rug, kicks legs weakly, then scrambles up!
        if (p < 0.72) {
          const down = Math.min(1, p / 0.22);
          const bounce = p > 0.22 && p < 0.36 ? Math.sin(((p - 0.22) / 0.14) * Math.PI) * 0.16 : 0;
          this.targetFallPitch = -1.48 * down + bounce;
          this.targetFallRoll = 0.18 * down;
          this.targetFallLift = 0.20 * down + bounce * 0.5;
          this.setBoneTarget('Head', 0.38 * down, Math.sin(nowSec * 9) * 0.22, 0);
          this.setBoneTarget('UpperArmL', -0.9, 0, 0.75 + Math.sin(nowSec * 12) * 0.2);
          this.setBoneTarget('UpperArmR', -0.9, 0, -0.75 - Math.cos(nowSec * 12) * 0.2);
          this.setBoneTarget('ThighL', -0.45 + Math.sin(nowSec * 14) * 0.25, 0, 0.22);
          this.setBoneTarget('ThighR', -0.45 - Math.sin(nowSec * 14) * 0.25, 0, -0.22);
          this.setMorphTarget('eyes_wide', 0.85);
          this.setMorphTarget('brows_sad', 0.7);
          this.setMorphTarget('mouth_o', 0.75);
        } else {
          const up = (p - 0.72) / 0.28;
          this.targetFallPitch = -1.48 * (1 - up);
          this.targetFallRoll = 0.18 * (1 - up);
          this.targetFallLift = 0.20 * (1 - up);
          this.setBoneTarget('Spine', 0.35 * Math.sin(up * Math.PI), 0, 0);
          this.setMorphTarget('brows_angry', 0.7);
        }
        break;
      }

      case 'fall_slip': {
        // Rug-pull slip: feet fly up in the air, splat onto back, bounce back upright!
        if (p < 0.75) {
          const k = Math.min(1, p / 0.18);
          this.targetFallPitch = -1.52 * k;
          this.targetFallRoll = -0.22 * k;
          this.targetFallLift = 0.22 * k;
          if (p < 0.22) {
            this.setBoneTarget('ThighL', -1.1 * k, 0, 0.2);
            this.setBoneTarget('ThighR', -1.1 * k, 0, -0.2);
          } else {
            this.setBoneTarget('ThighL', -0.35 + Math.sin(nowSec * 16) * 0.2, 0, 0.2);
            this.setBoneTarget('ThighR', -0.35 - Math.sin(nowSec * 16) * 0.2, 0, -0.2);
          }
          this.setBoneTarget('UpperArmL', -1.4, 0, 0.7);
          this.setBoneTarget('UpperArmR', -1.4, 0, -0.7);
          this.setMorphTarget('eyes_wide', 1.0);
          this.setMorphTarget('mouth_o', 0.9);
        } else {
          const up = (p - 0.75) / 0.25;
          this.targetFallPitch = -1.52 * (1 - up);
          this.targetFallRoll = -0.22 * (1 - up);
          this.targetFallLift = 0.22 * (1 - up);
        }
        break;
      }

      case 'fall_laugh': {
        // Collapses onto back holding belly & kicking legs laughing hysterically!
        const k = p < 0.75 ? Math.min(1, p / 0.2) : 1 - (p - 0.75) / 0.25;
        this.targetFallPitch = -1.35 * k;
        this.targetFallLift = 0.22 * k;
        const kick = Math.sin(nowSec * 22) * 0.35;
        this.setBoneTarget('ThighL', -0.6 + kick, 0, 0.2);
        this.setBoneTarget('ThighR', -0.6 - kick, 0, -0.2);
        this.setBoneTarget('UpperArmL', -0.85, 0, 0.28);
        this.setBoneTarget('UpperArmR', -0.85, 0, -0.28);
        this.setBoneTarget('ForearmL', -0.85, -0.4, 0);
        this.setBoneTarget('ForearmR', -0.85, 0.4, 0);
        this.setBoneTarget('Jaw', 0.35 + Math.abs(Math.sin(nowSec * 16)) * 0.15, 0, 0);
        this.setMorphTarget('eyes_happy', 1.0);
        this.setMorphTarget('mouth_smile', 1.0);
        break;
      }

      case 'hero_pose': {
        const b = Math.sin(p * Math.PI);
        this.setBoneTarget('Chest', -0.18 * b, 0, 0);
        this.setBoneTarget('Head', -0.14 * b, 0.2 * b, 0);
        this.setBoneTarget('UpperArmL', -0.25 * b, 0, 1.05 * b);
        this.setBoneTarget('UpperArmR', -0.25 * b, 0, -1.05 * b);
        this.setBoneTarget('ForearmL', -0.3 * b, 0, 0.9 * b);
        this.setBoneTarget('ForearmR', -0.3 * b, 0, -0.9 * b);
        this.setMorphTarget('mouth_smile', 0.9);
        this.setMorphTarget('eyes_happy', 0.5);
        break;
      }

      // ===== 8 NEW SLAPSTICK PRANKS =====
      case 'pie_splat': {
        if (p < 0.22) {
          this.setMorphTarget('eyes_wide', 1.0);
          this.setMorphTarget('mouth_o', 0.8);
          this.setBoneTarget('Head', -0.12, 0, 0);
        } else {
          const rec = Math.sin(((p - 0.22) / 0.78) * Math.PI);
          this.setBoneTarget('Spine', -0.28 * rec, 0, 0);
          this.setBoneTarget('Head', -0.22 * rec, Math.sin(nowSec * 12) * 0.16, 0);
          this.setBoneTarget('UpperArmL', -1.35 * rec, 0, 0.52);
          this.setBoneTarget('UpperArmR', -1.35 * rec, 0, -0.52);
          this.setBoneTarget('ForearmL', -0.75 * rec, 0, 0.35);
          this.setBoneTarget('ForearmR', -0.75 * rec, 0, -0.35);
          this.setMorphTarget('blink_L', 0.9);
          this.setMorphTarget('blink_R', 0.9);
          this.setMorphTarget('mouth_frown', 0.7);
        }
        break;
      }

      case 'whoopee': {
        const b = Math.sin(p * Math.PI);
        const bounce = p < 0.25 ? Math.sin((p / 0.25) * Math.PI) * 0.28 : 0;
        this.targetFallLift = bounce;
        this.setBoneTarget('Head', 0.14 * b, Math.sin(nowSec * 7) * 0.28, 0.2 * b);
        this.setBoneTarget('Spine', 0.16 * b, 0, 0);
        this.setBoneTarget('UpperArmL', -1.42 * b, 0, 0.24 * b);
        this.setBoneTarget('UpperArmR', -0.45 * b, 0, -0.52 * b);
        this.setBoneTarget('ForearmL', -0.95 * b, -0.5 * b, 0);
        this.setMorphTarget('eyes_wide', 0.85 * b);
        this.setMorphTarget('cheek_pull_L', 0.4 * b);
        this.setMorphTarget('cheek_pull_R', 0.4 * b);
        this.setMorphTarget('brows_sad', 0.65 * b);
        break;
      }

      case 'helium': {
        const env = p < 0.15 ? p / 0.15 : p > 0.82 ? (1 - p) / 0.18 : 1;
        this.targetFallLift = (0.72 + Math.sin(nowSec * 5) * 0.1) * env;
        this.setBoneTarget('Spine', Math.sin(nowSec * 3) * 0.12 * env, 0, Math.cos(nowSec * 3) * 0.12 * env);
        this.setBoneTarget('UpperArmL', -0.25 * env, 0, 2.25 * env);
        this.setBoneTarget('UpperArmR', -1.2 * env, 0, -0.6 * env);
        this.setBoneTarget('ThighL', Math.sin(nowSec * 14) * 0.35 * env, 0, 0.15);
        this.setBoneTarget('ThighR', -Math.sin(nowSec * 14) * 0.35 * env, 0, -0.15);
        this.setBoneTarget('Jaw', Math.abs(Math.sin(nowSec * 16)) * 0.28, 0, 0);
        this.setMorphTarget('eyes_wide', 0.85);
        this.setMorphTarget('mouth_smile', 0.85);
        break;
      }

      case 'spider_scare': {
        const flinch = Math.sin(p * Math.PI);
        const shake = Math.sin(nowSec * 32) * 0.18 * flinch;
        this.targetFallLift = p < 0.35 ? Math.sin((p / 0.35) * Math.PI) * 0.42 : 0;
        this.setBoneTarget('Spine', -0.35 * flinch, shake, 0);
        this.setBoneTarget('Head', -0.22 * flinch, shake * 1.4, 0);
        this.setBoneTarget('UpperArmL', -1.45 * flinch, 0, 0.72 + shake);
        this.setBoneTarget('UpperArmR', -1.45 * flinch, 0, -0.72 - shake);
        this.setBoneTarget('EyeL', 0.2, 0, 0);
        this.setBoneTarget('EyeR', 0.2, 0, 0);
        this.setMorphTarget('eyes_wide', 1.0);
        this.setMorphTarget('mouth_o', 1.0);
        this.setBoneTarget('Jaw', 0.38 * flinch, 0, 0);
        break;
      }

      case 'banana_slip': {
        if (p < 0.24) {
          // Foot shoots forward in the air!
          const k = p / 0.24;
          this.targetFallLift = k * 0.42;
          this.setBoneTarget('ThighL', -1.25 * k, 0, 0.2);
          this.setBoneTarget('UpperArmL', -1.8 * k, 0, 0.75 * k);
          this.setBoneTarget('UpperArmR', -1.8 * k, 0, -0.75 * k);
          this.setMorphTarget('eyes_wide', 1.0);
          this.setMorphTarget('mouth_o', 0.9);
        } else if (p < 0.76) {
          // Wipeout splat flat on back!
          this.targetFallPitch = -1.5;
          this.targetFallRoll = 0.24;
          this.targetFallLift = 0.22;
          this.setBoneTarget('UpperArmL', -1.2, 0, 0.85);
          this.setBoneTarget('UpperArmR', -1.2, 0, -0.85);
          this.setBoneTarget('ThighL', -0.5 + Math.sin(nowSec * 14) * 0.2, 0, 0.2);
          this.setBoneTarget('ThighR', -0.5 - Math.sin(nowSec * 14) * 0.2, 0, -0.2);
          this.setMorphTarget('brows_sad', 0.85);
          this.setMorphTarget('mouth_frown', 0.75);
        } else {
          const up = (p - 0.76) / 0.24;
          this.targetFallPitch = -1.5 * (1 - up);
          this.targetFallRoll = 0.24 * (1 - up);
          this.targetFallLift = 0.22 * (1 - up);
        }
        break;
      }

      case 'jackbox_scare': {
        if (p < 0.4) {
          // Curious lean in while box cranks
          this.setBoneTarget('Spine', 0.22, 0, 0);
          this.setBoneTarget('Head', 0.16, 0, 0.22);
          this.setMorphTarget('mouth_smile', 0.6);
        } else {
          // BOING! Pop backward jump!
          const bp = (p - 0.4) / 0.6;
          const b = Math.sin(bp * Math.PI);
          this.targetFallLift = b * 0.45;
          this.setBoneTarget('Spine', -0.45 * b, 0, 0);
          this.setBoneTarget('UpperArmL', -1.7 * b, 0, 0.8 * b);
          this.setBoneTarget('UpperArmR', -1.7 * b, 0, -0.8 * b);
          this.setMorphTarget('eyes_wide', 1.0);
          this.setMorphTarget('mouth_o', 0.95);
          this.setBoneTarget('Jaw', 0.35 * b, 0, 0);
        }
        break;
      }

      case 'bubblegum': {
        if (p < 0.72) {
          // Blowing big bubblegum puff cheeks!
          this.setMorphTarget('cheek_pull_L', 0.8);
          this.setMorphTarget('cheek_pull_R', 0.8);
          this.setMorphTarget('mouth_o', 0.55);
          this.setBoneTarget('Head', -0.08, Math.sin(nowSec * 4) * 0.08, 0);
          this.setBoneTarget('UpperArmL', -0.65, 0, 0.48);
          this.setBoneTarget('UpperArmR', -0.65, 0, -0.48);
        } else {
          // POP! Startled sticky face!
          const pp = (p - 0.72) / 0.28;
          const rec = Math.sin(pp * Math.PI);
          this.setBoneTarget('Head', -0.3 * rec, 0, 0);
          this.setBoneTarget('UpperArmL', -1.4 * rec, 0, 0.65);
          this.setBoneTarget('UpperArmR', -1.4 * rec, 0, -0.65);
          this.setMorphTarget('eyes_wide', 1.0);
          this.setMorphTarget('mouth_o', 0.9);
        }
        break;
      }

      case 'bucket_trap': {
        if (p < 0.3) {
          this.setBoneTarget('Head', -0.35, 0, 0);
          this.setMorphTarget('eyes_wide', 0.85);
        } else {
          this.wetLevel = 1.0;
          const rec = Math.sin(((p - 0.3) / 0.7) * Math.PI);
          this.setBoneTarget('Spine', 0.2 * rec, 0, 0);
          this.setBoneTarget('Head', 0.25 * rec, Math.sin(nowSec * 22) * 0.22, 0);
          this.setBoneTarget('UpperArmL', -1.2 * rec, 0, 0.65);
          this.setBoneTarget('UpperArmR', -1.2 * rec, 0, -0.65);
          this.setMorphTarget('blink_L', 0.95);
          this.setMorphTarget('blink_R', 0.95);
          this.setMorphTarget('mouth_frown', 0.8);
        }
        break;
      }

      default:
        break;
    }
  }

  private applyDanceAnimation(nowSec: number) {
    const s = this.activeDance ?? 'hiphop';
    if (s === 'hiphop') {
      const b = Math.sin(nowSec * 7.5);
      const b2 = Math.cos(nowSec * 3.75);
      this.setBoneTarget('Spine', Math.abs(b) * 0.18, b2 * 0.25, b2 * 0.12);
      this.setBoneTarget('Head', Math.abs(b) * 0.22, -b2 * 0.2, 0);
      this.setBoneTarget('UpperArmL', -1.1 + b * 0.5, 0, 0.45);
      this.setBoneTarget('UpperArmR', -1.1 - b * 0.5, 0, -0.45);
      this.setBoneTarget('ThighL', Math.max(0, b) * 0.45, 0, 0.1);
      this.setBoneTarget('ThighR', Math.max(0, -b) * 0.45, 0, -0.1);
      this.setMorphTarget('mouth_smile', 0.95);
    } else if (s === 'disco') {
      const w = nowSec * 5.6;
      const side = Math.sin(w);
      this.setBoneTarget('UpperArmL', side > 0 ? -2.3 : -0.4, 0, 0.4);
      this.setBoneTarget('UpperArmR', side < 0 ? -2.3 : -0.4, 0, -0.4);
      this.setBoneTarget('Spine', 0.08, side * 0.35, -side * 0.18);
      this.setBoneTarget('Head', -0.08, -side * 0.25, side * 0.14);
      this.setMorphTarget('mouth_smile', 1.0);
      this.setMorphTarget('eyes_happy', 0.5);
    } else if (s === 'ballet') {
      this.rootGroup.rotation.y = nowSec * 3.2;
      this.setBoneTarget('UpperArmL', -2.1, 0, 0.35);
      this.setBoneTarget('UpperArmR', -2.1, 0, -0.35);
      this.setBoneTarget('ThighR', 0.35, 0, -0.45);
      this.setBoneTarget('ShinR', 0.65, 0, 0);
      this.setMorphTarget('eyes_happy', 0.9);
      this.setMorphTarget('mouth_smile', 0.85);
    } else if (s === 'breakdance') {
      const k = nowSec * 9.0;
      this.setBoneTarget('Pelvis', Math.sin(k) * 0.25, nowSec * 4.5, Math.cos(k) * 0.25);
      this.setBoneTarget('UpperArmL', -1.8 + Math.sin(k) * 0.6, 0, 0.7);
      this.setBoneTarget('UpperArmR', -1.8 + Math.cos(k) * 0.6, 0, -0.7);
      this.setBoneTarget('ThighL', -0.6 + Math.sin(k * 1.2) * 0.5, 0, 0.25);
      this.setBoneTarget('ThighR', -0.6 - Math.sin(k * 1.2) * 0.5, 0, -0.25);
      this.setMorphTarget('eyes_wide', 0.6);
      this.setMorphTarget('mouth_smile', 0.95);
    }
  }

  private applyInstrumentAnimation(nowSec: number) {
    if (this.activeInstrument === 'guitar') {
      const strum = Math.sin(nowSec * 16) * 0.28;
      this.setBoneTarget('UpperArmR', -0.78, 0, -0.28);
      this.setBoneTarget('ForearmR', -0.75 + strum, 0.35, 0);
      this.setBoneTarget('UpperArmL', -0.95, 0, 0.35);
      this.setBoneTarget('ForearmL', -0.75, -0.35, 0);
      this.setBoneTarget('Head', Math.sin(nowSec * 6) * 0.18, Math.cos(nowSec * 4) * 0.15, 0);
      this.setMorphTarget('mouth_smile', 0.9);
    } else if (this.activeInstrument === 'drum') {
      const l = Math.sin(nowSec * 18);
      const r = Math.sin(nowSec * 18 + Math.PI);
      this.setBoneTarget('UpperArmL', -0.85 + l * 0.32, 0, 0.25);
      this.setBoneTarget('UpperArmR', -0.85 + r * 0.32, 0, -0.25);
      this.setBoneTarget('ForearmL', -0.65, 0, 0);
      this.setBoneTarget('ForearmR', -0.65, 0, 0);
      this.setBoneTarget('Spine', 0.14, 0, Math.sin(nowSec * 6) * 0.1);
      this.setMorphTarget('eyes_wide', 0.6);
      this.setMorphTarget('mouth_smile', 0.95);
    } else if (this.activeInstrument === 'microphone') {
      const sing = Math.abs(Math.sin(nowSec * 7.5));
      this.setBoneTarget('Jaw', 0.12 + sing * 0.34, 0, 0);
      this.setBoneTarget('Head', -0.12 + Math.sin(nowSec * 4) * 0.12, Math.sin(nowSec * 2.5) * 0.2, 0);
      this.setBoneTarget('UpperArmL', -1.25, 0, 0.45);
      this.setBoneTarget('ForearmL', -0.65, -0.3, 0);
      this.setMorphTarget('mouth_o', sing * 0.6);
      this.setMorphTarget('eyes_happy', 0.7);
    }
  }

  private applyPhotoPose(nowSec: number) {
    const pose = this.activePhotoPose ?? 'hero';
    if (pose === 'hero') {
      this.setBoneTarget('UpperArmL', -0.35, 0, 0.68);
      this.setBoneTarget('ForearmL', -0.65, 0, -0.2);
      this.setBoneTarget('UpperArmR', -1.9, 0, -0.45);
      this.setBoneTarget('Head', -0.06, -0.15, 0.08);
      this.setMorphTarget('mouth_smile', 1.0);
    } else if (pose === 'wink') {
      this.setBoneTarget('UpperArmL', -1.55, 0, 0.55);
      this.setBoneTarget('ForearmL', -0.4, 0, 0.35);
      this.setBoneTarget('Head', 0.05, 0.15, -0.2);
      this.setMorphTarget('blink_R', 1.0);
      this.setMorphTarget('mouth_smile', 1.0);
    } else if (pose === 'silly') {
      this.setBoneTarget('Head', 0.08, 0, 0.32);
      this.setBoneTarget('Jaw', 0.38, 0, 0);
      this.setBoneTarget('EyeL', 0, -0.3, 0);
      this.setBoneTarget('EyeR', 0, 0.3, 0);
      this.setMorphTarget('cheek_pull_L', 0.45);
      this.setMorphTarget('cheek_pull_R', 0.45);
    } else if (pose === 'surprised') {
      this.setBoneTarget('UpperArmL', -1.35, 0, 0.32);
      this.setBoneTarget('UpperArmR', -1.35, 0, -0.32);
      this.setBoneTarget('ForearmL', -0.85, -0.35, 0);
      this.setBoneTarget('ForearmR', -0.85, 0.35, 0);
      this.setMorphTarget('eyes_wide', 1.0);
      this.setMorphTarget('mouth_o', 1.0);
      this.setBoneTarget('Jaw', 0.32, 0, 0);
    } else if (pose === 'royal') {
      this.setBoneTarget('Head', -0.1, 0.12, 0);
      this.setBoneTarget('UpperArmL', -0.38, 0, 0.52);
      this.setBoneTarget('UpperArmR', -1.45, 0, -0.58 + Math.sin(nowSec * 3) * 0.15);
      this.setMorphTarget('mouth_smile', 0.8);
    }
  }

  private onActionComplete() {
    if (this.action === 'bomb_blast') {
      this.triggerAction('bomb_cough', 1.8);
      return;
    }
    if (this.action === 'water_hit' || this.action === 'bucket_trap') {
      this.triggerAction('water_shake', 1.35);
      return;
    }
    if (this.action === 'dance' && this.activeDance) {
      this.actionTime = 0; // loop seamlessly while dancing
      return;
    }
    if (this.action === 'instrument' && this.activeInstrument !== 'none') {
      this.actionTime = 0;
      return;
    }
    if (this.action === 'photo_pose' && this.activePhotoPose) {
      this.actionTime = 0;
      return;
    }
    this.action = 'idle';
    this.actionTime = 0;
    this.targetScale = 1.0;
  }

  private applySurfaceMaterials(nowSec: number) {
    const sootTint = new THREE.Color(0x1b1918);
    const iceTint = new THREE.Color(0x88e8ff);
    const shockFlash = this.shockTimer > 0 && Math.sin(nowSec * 52) > 0;

    for (const item of this.furMaterials) {
      const col = item.origColor.clone();
      if (this.sootLevel > 0.01) {
        col.lerp(sootTint, this.sootLevel * 0.85);
      }
      if (this.wetLevel > 0.01) {
        col.multiplyScalar(1 - this.wetLevel * 0.24);
      }
      if (this.freezeLevel > 0.01) {
        col.lerp(iceTint, this.freezeLevel * 0.65);
      }
      item.mat.color.copy(col);

      // Wet fur looks glossy & slick
      item.mat.roughness = THREE.MathUtils.lerp(item.origRoughness, 0.22, this.wetLevel);

      if (shockFlash) {
        item.mat.emissive.setHex(0x3be8ff);
        item.mat.emissiveIntensity = 0.85;
      } else if (this.freezeLevel > 0.05) {
        item.mat.emissive.setHex(0x2cc8ff);
        item.mat.emissiveIntensity = 0.35 * this.freezeLevel;
      } else {
        item.mat.emissive.setHex(0x000000);
        item.mat.emissiveIntensity = 0;
      }
    }
  }
}
