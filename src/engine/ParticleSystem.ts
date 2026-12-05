import * as THREE from 'three';

export type ParticleKind =
  | 'smoke'
  | 'spark'
  | 'water'
  | 'paint'
  | 'wind'
  | 'ice'
  | 'heart'
  | 'star'
  | 'fire'
  | 'confetti';

interface Particle {
  mesh: THREE.Mesh;
  kind: ParticleKind;
  vel: THREE.Vector3;
  age: number;
  life: number;
  gravity: number;
  startScale: number;
  endScale: number;
  spin: THREE.Vector3;
  orbitCenter?: THREE.Vector3;
  orbitAngle?: number;
}

export interface BubbleEntity {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  radius: number;
  age: number;
  life: number;
  wobblePhase: number;
  popped: boolean;
}

export class ParticleSystem {
  public group = new THREE.Group();
  public bubblesGroup = new THREE.Group();
  private particles: Particle[] = [];
  public bubbles: BubbleEntity[] = [];

  private sphereGeo = new THREE.SphereGeometry(1, 10, 8);
  private boxGeo = new THREE.BoxGeometry(1, 1, 1);
  private octGeo = new THREE.OctahedronGeometry(1, 0);
  private bubbleGeo = new THREE.SphereGeometry(1, 20, 16);
  private heartGeo: THREE.BufferGeometry;

  constructor(scene: THREE.Scene) {
    scene.add(this.group);
    scene.add(this.bubblesGroup);

    // Cute extruded heart shape for head pats
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.25);
    shape.bezierCurveTo(0, 0.55, -0.5, 0.55, -0.5, 0.15);
    shape.bezierCurveTo(-0.5, -0.2, 0, -0.45, 0, -0.65);
    shape.bezierCurveTo(0, -0.45, 0.5, -0.2, 0.5, 0.15);
    shape.bezierCurveTo(0.5, 0.55, 0, 0.55, 0, 0.25);
    this.heartGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.18, bevelEnabled: false });
    this.heartGeo.center();
  }

  private spawnParticle(opts: {
    kind: ParticleKind;
    pos: THREE.Vector3;
    vel: THREE.Vector3;
    color: number;
    life: number;
    gravity?: number;
    startScale?: number;
    endScale?: number;
    opacity?: number;
    emissive?: boolean;
    orbitCenter?: THREE.Vector3;
    orbitAngle?: number;
  }) {
    if (this.particles.length > 260) {
      const oldest = this.particles.shift()!;
      this.group.remove(oldest.mesh);
      (oldest.mesh.material as THREE.Material).dispose();
    }

    const geo =
      opts.kind === 'ice'
        ? this.octGeo
        : opts.kind === 'heart'
          ? this.heartGeo
          : opts.kind === 'confetti' || opts.kind === 'wind'
            ? this.boxGeo
            : this.sphereGeo;

    const mat = new THREE.MeshStandardMaterial({
      color: opts.color,
      roughness: opts.kind === 'ice' || opts.kind === 'water' ? 0.15 : 0.7,
      metalness: opts.kind === 'star' ? 0.6 : 0.05,
      transparent: true,
      opacity: opts.opacity ?? 0.95,
      emissive: opts.emissive ? new THREE.Color(opts.color) : new THREE.Color(0x000000),
      emissiveIntensity: opts.emissive ? 1.4 : 0,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(opts.pos);
    const s = opts.startScale ?? 0.08;
    mesh.scale.setScalar(s);
    if (opts.kind === 'wind') {
      mesh.scale.set(0.18, 0.015, 0.015);
    }
    this.group.add(mesh);

    this.particles.push({
      mesh,
      kind: opts.kind,
      vel: opts.vel.clone(),
      age: 0,
      life: opts.life,
      gravity: opts.gravity ?? 0,
      startScale: s,
      endScale: opts.endScale ?? 0.01,
      spin: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
      orbitCenter: opts.orbitCenter,
      orbitAngle: opts.orbitAngle,
    });
  }

  public emitExplosion(origin: THREE.Vector3) {
    // Fireball + thick cartoon smoke + sparks
    for (let i = 0; i < 24; i++) {
      const dir = new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 1.4, (Math.random() - 0.5) * 2).normalize();
      this.spawnParticle({
        kind: 'fire',
        pos: origin.clone().addScaledVector(dir, 0.1),
        vel: dir.multiplyScalar(1.8 + Math.random() * 2.4),
        color: i % 2 === 0 ? 0xff6b1a : 0xffcc22,
        life: 0.45 + Math.random() * 0.25,
        gravity: -1.2,
        startScale: 0.16,
        endScale: 0.02,
        emissive: true,
      });
    }
    for (let i = 0; i < 26; i++) {
      const dir = new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 1.6, (Math.random() - 0.5) * 2).normalize();
      this.spawnParticle({
        kind: 'smoke',
        pos: origin.clone(),
        vel: dir.multiplyScalar(0.8 + Math.random() * 1.5),
        color: i % 3 === 0 ? 0x222226 : 0x44444a,
        life: 1.1 + Math.random() * 0.7,
        gravity: -0.5,
        startScale: 0.14,
        endScale: 0.42,
        opacity: 0.78,
      });
    }
    for (let i = 0; i < 18; i++) {
      const dir = new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 2, (Math.random() - 0.5) * 2).normalize();
      this.spawnParticle({
        kind: 'spark',
        pos: origin.clone(),
        vel: dir.multiplyScalar(3.0 + Math.random() * 3.0),
        color: 0xffe066,
        life: 0.55 + Math.random() * 0.35,
        gravity: 6.5,
        startScale: 0.035,
        endScale: 0.004,
        emissive: true,
      });
    }
  }

  public emitWaterSplash(origin: THREE.Vector3, count = 34) {
    for (let i = 0; i < count; i++) {
      const dir = new THREE.Vector3((Math.random() - 0.5) * 2, 0.4 + Math.random() * 1.5, (Math.random() - 0.5) * 2).normalize();
      this.spawnParticle({
        kind: 'water',
        pos: origin.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.25, (Math.random() - 0.5) * 0.25, (Math.random() - 0.5) * 0.2)),
        vel: dir.multiplyScalar(1.4 + Math.random() * 2.2),
        color: i % 2 === 0 ? 0x56ccf2 : 0x9be7ff,
        life: 0.65 + Math.random() * 0.45,
        gravity: 7.2,
        startScale: 0.055,
        endScale: 0.015,
        opacity: 0.85,
      });
    }
  }

  public emitPaintBurst(origin: THREE.Vector3, colorHex: number) {
    for (let i = 0; i < 24; i++) {
      const dir = new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.2) * 1.5, (Math.random() - 0.5) * 2).normalize();
      this.spawnParticle({
        kind: 'paint',
        pos: origin.clone(),
        vel: dir.multiplyScalar(1.2 + Math.random() * 2.0),
        color: colorHex,
        life: 0.7 + Math.random() * 0.5,
        gravity: 6.2,
        startScale: 0.065,
        endScale: 0.02,
      });
    }
  }

  public emitWindStreak(origin: THREE.Vector3, dir: THREE.Vector3) {
    this.spawnParticle({
      kind: 'wind',
      pos: origin.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.3)),
      vel: dir.clone().multiplyScalar(4.2 + Math.random() * 1.8),
      color: 0xe6f7ff,
      life: 0.42,
      gravity: 0,
      startScale: 0.09,
      endScale: 0.02,
      opacity: 0.55,
      emissive: true,
    });
  }

  public emitIceBurst(origin: THREE.Vector3, count = 24) {
    for (let i = 0; i < count; i++) {
      const dir = new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.3) * 1.8, (Math.random() - 0.5) * 2).normalize();
      this.spawnParticle({
        kind: 'ice',
        pos: origin.clone(),
        vel: dir.multiplyScalar(1.2 + Math.random() * 2.4),
        color: i % 2 === 0 ? 0x7be8ff : 0xd8f8ff,
        life: 0.8 + Math.random() * 0.4,
        gravity: 3.8,
        startScale: 0.075,
        endScale: 0.015,
        emissive: true,
      });
    }
  }

  public emitElectricSparks(origin: THREE.Vector3) {
    for (let i = 0; i < 16; i++) {
      const dir = new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.3) * 2, (Math.random() - 0.5) * 2).normalize();
      this.spawnParticle({
        kind: 'spark',
        pos: origin.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.5, 0)),
        vel: dir.multiplyScalar(2.4 + Math.random() * 2.2),
        color: i % 2 === 0 ? 0x38f9ff : 0xfff04d,
        life: 0.35 + Math.random() * 0.2,
        gravity: 1.5,
        startScale: 0.045,
        endScale: 0.008,
        emissive: true,
      });
    }
  }

  public emitHearts(origin: THREE.Vector3, count = 5) {
    for (let i = 0; i < count; i++) {
      this.spawnParticle({
        kind: 'heart',
        pos: origin.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.35, 0.1, (Math.random() - 0.5) * 0.2)),
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.35, 0.75 + Math.random() * 0.45, (Math.random() - 0.5) * 0.2),
        color: i % 2 === 0 ? 0xff4d79 : 0xff85a1,
        life: 1.2 + Math.random() * 0.4,
        gravity: -0.2,
        startScale: 0.09,
        endScale: 0.02,
        emissive: true,
      });
    }
  }

  public emitDizzyStars(headPos: THREE.Vector3) {
    for (let i = 0; i < 4; i++) {
      this.spawnParticle({
        kind: 'star',
        pos: headPos.clone(),
        vel: new THREE.Vector3(0, 0, 0),
        color: 0xffd93d,
        life: 2.2,
        gravity: 0,
        startScale: 0.06,
        endScale: 0.04,
        emissive: true,
        orbitCenter: headPos.clone().add(new THREE.Vector3(0, 0.28, 0)),
        orbitAngle: (i * Math.PI) / 2,
      });
    }
  }

  public emitFireBreath(mouthPos: THREE.Vector3) {
    for (let i = 0; i < 18; i++) {
      this.spawnParticle({
        kind: 'fire',
        pos: mouthPos.clone(),
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.6, (Math.random() - 0.1) * 0.5, 2.2 + Math.random() * 1.4),
        color: i % 3 === 0 ? 0xff2200 : i % 3 === 1 ? 0xff7700 : 0xffdd33,
        life: 0.55 + Math.random() * 0.25,
        gravity: -1.1,
        startScale: 0.09,
        endScale: 0.22,
        emissive: true,
      });
    }
  }

  public emitConfetti(origin: THREE.Vector3, count = 16) {
    const palette = [0xff595e, 0xffca3a, 0x8ac926, 0x1982c4, 0x6a4c93];
    for (let i = 0; i < count; i++) {
      this.spawnParticle({
        kind: 'confetti',
        pos: origin.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.4 + Math.random() * 0.6, (Math.random() - 0.5) * 0.4)),
        vel: new THREE.Vector3((Math.random() - 0.5) * 1.8, 1.2 + Math.random() * 1.8, (Math.random() - 0.5) * 1.5),
        color: palette[i % palette.length],
        life: 1.5 + Math.random() * 0.8,
        gravity: 2.6,
        startScale: 0.055,
        endScale: 0.045,
      });
    }
  }

  public spawnBubble(pos: THREE.Vector3) {
    if (this.bubbles.length >= 16) {
      const oldest = this.bubbles.shift()!;
      this.bubblesGroup.remove(oldest.mesh);
      (oldest.mesh.material as THREE.Material).dispose();
    }
    const radius = 0.075 + Math.random() * 0.065;
    const hueColors = [0xa6f4ff, 0xf2b5ff, 0xffe4b8, 0xb8ffdf];
    const mat = new THREE.MeshPhysicalMaterial({
      color: hueColors[Math.floor(Math.random() * hueColors.length)],
      roughness: 0.04,
      metalness: 0.1,
      transmission: 0.65,
      transparent: true,
      opacity: 0.58,
      iridescence: 1.0,
      clearcoat: 1.0,
    });
    const mesh = new THREE.Mesh(this.bubbleGeo, mat);
    mesh.scale.setScalar(radius);
    mesh.position.copy(pos);
    mesh.userData = { isBubble: true };
    this.bubblesGroup.add(mesh);
    this.bubbles.push({
      mesh,
      vel: new THREE.Vector3((Math.random() - 0.5) * 0.45, 0.25 + Math.random() * 0.25, (Math.random() - 0.5) * 0.3),
      radius,
      age: 0,
      life: 7 + Math.random() * 4,
      wobblePhase: Math.random() * Math.PI * 2,
      popped: false,
    });
  }

  public popBubble(b: BubbleEntity) {
    if (b.popped) return;
    b.popped = true;
    const pos = b.mesh.position.clone();
    this.bubblesGroup.remove(b.mesh);
    (b.mesh.material as THREE.Material).dispose();
    this.emitWaterSplash(pos, 8);
  }

  public update(dt: number) {
    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.group.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }

      const t = p.age / p.life;
      if (p.orbitCenter && p.orbitAngle !== undefined) {
        p.orbitAngle += dt * 6.5;
        p.mesh.position.set(
          p.orbitCenter.x + Math.cos(p.orbitAngle) * 0.28,
          p.orbitCenter.y + Math.sin(p.age * 8) * 0.04,
          p.orbitCenter.z + Math.sin(p.orbitAngle) * 0.28
        );
      } else {
        p.vel.y -= p.gravity * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
      }

      p.mesh.rotation.x += p.spin.x * dt;
      p.mesh.rotation.y += p.spin.y * dt;

      if (p.kind !== 'wind') {
        const s = THREE.MathUtils.lerp(p.startScale, p.endScale, t);
        p.mesh.scale.setScalar(s);
      }
      const mat = p.mesh.material as THREE.MeshStandardMaterial;
      mat.opacity = Math.max(0, 1 - t * t) * 0.9;
    }

    // Update bubbles
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      if (b.popped) {
        this.bubbles.splice(i, 1);
        continue;
      }
      b.age += dt;
      if (b.age >= b.life) {
        this.popBubble(b);
        this.bubbles.splice(i, 1);
        continue;
      }
      b.mesh.position.x += (b.vel.x + Math.sin(b.age * 2.4 + b.wobblePhase) * 0.18) * dt;
      b.mesh.position.y += b.vel.y * dt;
      b.mesh.position.z += (b.vel.z + Math.cos(b.age * 2.0 + b.wobblePhase) * 0.14) * dt;
      // Keep inside room height
      if (b.mesh.position.y > 2.2) b.vel.y = -Math.abs(b.vel.y) * 0.6;
      if (b.mesh.position.y < 0.25) b.vel.y = Math.abs(b.vel.y);
      if (Math.abs(b.mesh.position.x) > 1.8) b.vel.x *= -1;
    }
  }
}
