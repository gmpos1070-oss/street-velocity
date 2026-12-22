// V12 Professional Soft Billboarded Mist & Micro-Spark Particle System
// ZERO polygon spheres or floating soap-bubbles! Uses soft radial-gradient Gaussian mist sprites ONLY for
// genuine tire burnout drift mist & heavy engine damage (>82%), and tiny fast-fading spark glints on hard crashes.
import * as THREE from 'three';

function createSoftMistTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  g.addColorStop(0, 'rgba(226, 232, 240, 0.34)');
  g.addColorStop(0.42, 'rgba(203, 213, 225, 0.16)');
  g.addColorStop(0.75, 'rgba(148, 163, 184, 0.05)');
  g.addColorStop(1, 'rgba(148, 163, 184, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSparkGlintTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 28);
  g.addColorStop(0, 'rgba(255, 251, 235, 0.95)');
  g.addColorStop(0.35, 'rgba(251, 191, 36, 0.65)');
  g.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.mistTex = createSoftMistTexture();
    this.sparkTex = createSparkGlintTexture();
  }

  // Soft low-lying tire drift mist (never polygon bubbles, never used on planes/helicopters!)
  spawnSmoke(x, y, z) {
    if (this.particles.length > 48) return;
    const mat = new THREE.SpriteMaterial({
      map: this.mistTex,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(
      x + (Math.random() - 0.5) * 0.35,
      y + 0.05,
      z + (Math.random() - 0.5) * 0.35
    );
    const s = 0.85 + Math.random() * 0.45;
    sprite.scale.set(s, s * 0.65, 1);
    this.scene.add(sprite);
    this.particles.push({
      mesh: sprite,
      vx: (Math.random() - 0.5) * 0.9,
      vy: 0.45 + Math.random() * 0.4,
      vz: (Math.random() - 0.5) * 0.9,
      life: 0.38,
      maxLife: 0.38,
      grow: 2.2,
      baseOpacity: 0.32,
      gravity: 0,
    });
  }

  // Tiny metallic crash glints ONLY on hard collision impacts (never spammed during driving/flying!)
  spawnSparks(x, y, z, count = 4) {
    const n = Math.min(6, count);
    for (let i = 0; i < n; i++) {
      if (this.particles.length > 64) break;
      const mat = new THREE.SpriteMaterial({
        map: this.sparkTex,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(x, y, z);
      sprite.scale.set(0.22, 0.22, 1);
      this.scene.add(sprite);
      this.particles.push({
        mesh: sprite,
        vx: (Math.random() - 0.5) * 8,
        vy: 1.8 + Math.random() * 3.5,
        vz: (Math.random() - 0.5) * 8,
        life: 0.22,
        maxLife: 0.22,
        grow: -1.2,
        baseOpacity: 0.85,
        gravity: 12,
      });
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      if (p.gravity) p.vy -= p.gravity * dt;
      const factor = Math.max(0.1, 1 + p.grow * dt);
      p.mesh.scale.x *= factor;
      p.mesh.scale.y *= factor;
      p.mesh.material.opacity = (p.life / p.maxLife) * p.baseOpacity;
    }
  }
}
