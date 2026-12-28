// First-person pistol: drawn over the world in its own scene so walls never clip it. Purely cosmetic.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const REST = new THREE.Vector3(0.105, -0.083, -0.375);
const MUZZLE = new THREE.Vector3(0, 0.002, -0.118);
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const bump = (a, b, c, d, x) => smooth(a, b, x) - smooth(c, d, x);

export class Gun {
  constructor(renderer) {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.01, 5);
    const pmrem = new THREE.PMREMGenerator(renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
    this.scene.environmentIntensity = 0.85;
    const key = new THREE.DirectionalLight('#fff6ea', 2.4), rim = new THREE.DirectionalLight('#cfe2ff', 1.1);
    key.position.set(-1.2, 2, 1);
    rim.position.set(1.5, 0.6, -1);
    this.flashLight = new THREE.PointLight('#ffb36b', 0, 1.2);
    this.root = new THREE.Group();
    this.scene.add(key, rim, this.root);

    this.flash = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.15), new THREE.MeshBasicMaterial({
      map: flashTexture(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false,
    }));
    this.flash.position.copy(MUZZLE);
    this.flash.visible = false;
    this.flashLight.position.copy(MUZZLE).add(new THREE.Vector3(0, 0.03, 0));

    this.kick = 0; this.kickV = 0; this.slideBack = 0; this.sway = new THREE.Vector2(); this.time = 0;
    this.raise = 1; // 1 = fully lowered
    this.reload = null;
  }

  async load() {
    const { scene } = await new GLTFLoader().loadAsync('/assets/gun.glb');
    this.parts = Object.fromEntries(['Slide', 'Frame', 'Mag', 'HandR', 'HandL'].map(n => [n, scene.getObjectByName(n)]));
    this.root.add(scene, this.flash, this.flashLight);
  }

  shoot(auto) {
    this.kickV += auto ? 5 : 15;
    this.slideBack = 1;
    this.flash.visible = true;
    this.flash.rotation.z = Math.random() * Math.PI;
    this.flash.scale.setScalar((auto ? 0.38 : 0.52) + Math.random() * 0.2);
    this.flashLife = 1;
  }

  startReload(seconds) { this.reload = { t: 0, seconds }; }
  cancelReload() { this.reload = null; }
  equip() { this.raise = 1; this.reload = null; }

  /** Where the muzzle appears on screen, as a world point just in front of the game camera. */
  muzzleIn(camera) {
    this.root.updateWorldMatrix(true, false);
    const p = MUZZLE.clone().applyMatrix4(this.root.matrixWorld).project(this.camera);
    p.z = 0.5;
    p.unproject(camera).sub(camera.position).normalize();
    return p.multiplyScalar(60).add(camera.position);
  }

  /** dYaw/dPitch: aim movement this frame, in radians. */
  update(dt, dYaw, dPitch, speed) {
    this.time += dt;
    this.raise = Math.max(0, this.raise - dt * 2.8);
    const steps = Math.ceil(dt / 0.004);
    for (let i = 0; i < steps; i++) { // critically damped-ish recoil spring
      const h = dt / steps;
      this.kickV += (-420 * this.kick - 34 * this.kickV) * h;
      this.kick += this.kickV * h;
    }
    this.slideBack = Math.max(0, this.slideBack - dt * 11);
    const k = 1 - Math.exp(-dt * 12), lim = x => Math.max(-0.06, Math.min(0.06, x));
    if (dt > 0) this.sway.lerp(new THREE.Vector2(lim(dYaw / dt * 0.012), lim(dPitch / dt * 0.012)), k);

    const { Slide, Mag, HandL } = this.parts;
    let tilt = 0, dip = 0, hand = 0, rack = 0, magOut = 0;
    if (this.reload) {
      const x = (this.reload.t += dt) / this.reload.seconds;
      if (x >= 1) this.reload = null;
      else {
        tilt = bump(0, 0.18, 0.78, 1, x);
        dip = bump(0, 0.2, 0.7, 0.95, x) * 0.5;
        hand = bump(0.08, 0.32, 0.42, 0.66, x);
        magOut = bump(0.1, 0.32, 0.42, 0.66, x);
        rack = bump(0.72, 0.8, 0.84, 0.9, x);
      }
    }
    const down = smooth(0, 1, this.raise), t = this.time, bob = Math.min(1, speed / 500);
    this.root.position.set(
      REST.x + this.sway.x * 0.16 + Math.sin(t * 9) * 0.004 * bob,
      REST.y - this.sway.y * 0.16 + Math.sin(t * 1.7) * 0.0011 - Math.abs(Math.cos(t * 9)) * 0.005 * bob - down * 0.22 - dip * 0.035,
      REST.z + this.kick * 0.085,
    );
    this.root.rotation.set(
      0.03 + this.kick * 0.36 + this.sway.y * 0.7 - down * 0.7 + tilt * 0.28,
      0.115 + this.sway.x * 0.7 + tilt * 0.12,
      this.sway.x * 0.5 - tilt * 0.42,
    );
    Slide.position.z = Math.max(this.slideBack * 0.03, rack * 0.034);
    Mag.position.set(-0.02 * magOut, -0.2 * magOut, 0.05 * magOut);
    HandL.position.set(-0.05 * hand, -0.17 * hand, 0.05 * hand);

    this.flashLife = Math.max(0, (this.flashLife ?? 0) - dt * 22);
    this.flash.visible = this.flashLife > 0;
    this.flash.material.opacity = this.flashLife;
    this.flashLight.intensity = this.flashLife * 0.5;
  }
}

function flashTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.translate(128, 128);
  for (let i = 0; i < 9; i++) {
    const len = 50 + (i * 47 % 64), a = i / 9 * Math.PI * 2;
    g.save();
    g.rotate(a);
    const r = g.createLinearGradient(0, 0, len, 0);
    r.addColorStop(0, 'rgba(255,214,150,.9)'); r.addColorStop(1, 'rgba(255,90,20,0)');
    g.fillStyle = r;
    g.beginPath(); g.moveTo(0, -11); g.lineTo(len, 0); g.lineTo(0, 11); g.fill();
    g.restore();
  }
  const r = g.createRadialGradient(0, 0, 0, 0, 0, 56);
  r.addColorStop(0, 'rgba(255,250,235,1)'); r.addColorStop(0.35, 'rgba(255,190,110,.7)'); r.addColorStop(1, 'rgba(255,90,20,0)');
  g.fillStyle = r;
  g.fillRect(-128, -128, 256, 256);
  return new THREE.CanvasTexture(c);
}
