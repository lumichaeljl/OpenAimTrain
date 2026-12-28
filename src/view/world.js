// Draws a Sim: graybox map, targets, tracers, impacts and pop effects.
import * as THREE from 'three';
import { headY, trace } from '../game/physics.js';
import { settings, WALLS } from '../ui/settings.js';

const wallMaterial = new THREE.ShaderMaterial({
  uniforms: { base: { value: new THREE.Color() }, tile: { value: 256 }, far: { value: 1 } },
  vertexShader: `
    attribute vec4 edge; varying vec4 vEdge; varying vec2 vUv; varying vec3 vN; varying float vDist;
    void main() {
      vEdge = edge; vUv = uv; vN = normal;
      vec4 p = modelViewMatrix * vec4(position, 1.0);
      vDist = length(p.xyz);
      gl_Position = projectionMatrix * p;
    }`,
  fragmentShader: `
    uniform vec3 base; uniform float tile, far;
    varying vec4 vEdge; varying vec2 vUv; varying vec3 vN; varying float vDist;
    float grid(vec2 p, float w) {
      vec2 g = abs(fract(p - 0.5) - 0.5), f = fwidth(p);
      vec2 l = 1.0 - smoothstep(vec2(0.0), f * 1.4, g - w);
      return max(l.x, l.y) * clamp(1.0 - max(f.x, f.y) * 3.0, 0.0, 1.0); // fade out before it can shimmer
    }
    void main() {
      float light = 0.83 + 0.17 * vN.y + 0.09 * vN.x + 0.05 * vN.z;
      vec4 d = vEdge / tile;
      vec4 a = 1.0 - 0.27 * exp(-d * 0.8) - 0.12 * exp(-d * 6.0);   // corner occlusion
      vec2 p = vUv / tile;
      vec2 cell = floor(p);
      float check = mod(cell.x + cell.y, 2.0) * 0.018;
      float lines = grid(p, 0.004) * 0.20 + grid(p * 4.0, 0.0) * 0.05;
      vec3 c = base * light * a.x * a.y * a.z * a.w * (1.0 - check - lines);
      c = mix(c, base * 1.02, 0.22 * smoothstep(0.0, far, vDist));
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`,
});

const targetMaterial = new THREE.ShaderMaterial({
  uniforms: { color: { value: new THREE.Color() }, flash: { value: 0 } },
  vertexShader: `
    varying vec3 vN, vV, vW;
    void main() {
      vec4 p = modelViewMatrix * vec4(position, 1.0);
      vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); vW = normal;
      gl_Position = projectionMatrix * p;
    }`,
  fragmentShader: `
    uniform vec3 color; uniform float flash; varying vec3 vN, vV, vW;
    void main() {
      vec3 n = normalize(vN);
      float facing = max(dot(n, normalize(vV)), 0.0);
      float light = 0.70 + 0.34 * vW.y + 0.16 * facing;
      float shine = pow(max(dot(reflect(-normalize(vV), n), normalize(vec3(-0.35, 0.8, 0.5))), 0.0), 28.0);
      vec3 c = color * light + shine * 0.22;
      c *= mix(0.62, 1.0, smoothstep(0.0, 0.32, facing)); // dark rim keeps the silhouette crisp on any wall
      gl_FragColor = vec4(mix(c, vec3(1.0), flash), 1.0);
      #include <colorspace_fragment>
    }`,
});

const flat = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1, toneMapped: false });
const box = new THREE.BoxGeometry(1, 1, 1);
const plane = new THREE.PlaneGeometry(1, 1);
const tube = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
const V = (a = [0, 0, 0]) => new THREE.Vector3(...a);
const SHARDS = 220, MARKS = 40, TRACERS = 5;

const blobTexture = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(0,0,0,.42)'); r.addColorStop(0.5, 'rgba(0,0,0,.2)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();

export class World {
  constructor() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(70, 16 / 9, 4, 120000);
    this.camera.rotation.order = 'YXZ';

    this.shards = new THREE.InstancedMesh(box, flat('#ffffff'), SHARDS);
    this.marks = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14), flat('#14171a', 0.55), MARKS);
    for (const m of [this.shards, this.marks]) {
      m.frustumCulled = false;
      m.instanceMatrix.array.fill(0);
      this.scene.add(m);
    }
    this.marks.material.polygonOffset = true;
    this.marks.material.polygonOffsetFactor = -2;
    this.bits = Array.from({ length: SHARDS }, () => ({ life: 0 }));
    this.nextBit = this.nextMark = this.nextTracer = 0;
    this.tracers = Array.from({ length: TRACERS }, () => {
      const m = new THREE.Mesh(tube, flat('#fff3dc', 0.99));
      m.visible = m.frustumCulled = false;
      this.scene.add(m);
      return m;
    });
    this.level = new THREE.Group();
    this.scene.add(this.level);
  }

  load(sim) {
    this.sim = sim;
    this.level.traverse(o => { if (o.userData.own) o.geometry.dispose(); if (o.material && o.material !== wallMaterial) o.material.dispose(); });
    this.level.clear();
    this.views = new Map();
    this.marks.instanceMatrix.array.fill(0);
    this.marks.instanceMatrix.needsUpdate = true;
    for (const b of this.bits) b.life = 0;
    this.shards.instanceMatrix.array.fill(0);
    this.shards.instanceMatrix.needsUpdate = true;
    for (const t of this.tracers) t.visible = false;

    const eye = sim.eye;
    const dists = sim.botSpawns.map(s => Math.hypot(...s.pos.map((v, i) => v - eye[i]))).sort((a, b) => a - b);
    this.range = dists[dists.length >> 1];
    wallMaterial.uniforms.tile.value = 2 ** Math.round(Math.log2(this.range / 7));
    wallMaterial.uniforms.far.value = this.range * 2;
    const map = new THREE.Mesh(mapGeometry(sim.brushes), wallMaterial);
    this.mapGeometry?.dispose();
    this.mapGeometry = map.geometry;
    this.level.add(map);
    for (const b of sim.bots) this.views.set(b, this.view());
    this.applySettings();
  }

  applySettings() {
    const base = wallMaterial.uniforms.base.value.set(WALLS[settings.walls]);
    this.scene.background = base.clone().multiplyScalar(0.62);
    targetMaterial.uniforms.color.value.set(settings.target);
    for (const v of this.views?.values() ?? []) v.mat.uniforms.color.value.set(settings.target);
  }

  view() {
    const mat = targetMaterial.clone();
    const body = new THREE.Mesh(new THREE.BufferGeometry(), mat), head = new THREE.Mesh(new THREE.BufferGeometry(), mat);
    const group = new THREE.Group().add(body, head);
    body.userData.own = head.userData.own = true;
    const shadow = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: blobTexture, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1 }));
    const bar = new THREE.Group().add(new THREE.Mesh(plane, flat('#14171a', 0.7)), new THREE.Mesh(plane, flat('#ffffff')));
    bar.children[1].position.z = 0.02;
    bar.children[1].renderOrder = 1;
    this.level.add(group, shadow, bar);
    return { mat, body, head, group, shadow, bar, c: null };
  }

  shape(v, c) {
    v.c = c;
    const r = c.MainBBRadius, h = c.MainBBHeight;
    v.body.geometry.dispose();
    v.head.geometry.dispose();
    v.body.geometry = c.MainBBType === 'Spheroid' ? new THREE.CapsuleGeometry(r, Math.max(0.01, h - 2 * r), 14, 36) : cylinder(r, h);
    // A head buried inside the body (pokeballs) is only bookkeeping, not something to draw.
    v.head.visible = c.MainBBHasHead && headY(c) > h / 2 - r;
    if (v.head.visible) { v.head.geometry = new THREE.SphereGeometry(c.MainBBHeadRadius, 32, 20); v.head.position.y = headY(c); }
  }

  shot(point, normal, muzzle, strength) {
    const t = this.tracers[this.nextTracer = (this.nextTracer + 1) % TRACERS];
    const to = V(point);
    t.position.copy(muzzle);
    t.lookAt(to);
    t.userData.w = 0.35 + 0.35 * strength;
    t.scale.set(1, 1, muzzle.distanceTo(to));
    t.userData.life = 1;
    t.visible = true;
    if (normal) {
      const p = to.addScaledVector(V(normal), 0.5);
      const m = new THREE.Matrix4().lookAt(V(normal), V(), Math.abs(normal[1]) > 0.9 ? V([1, 0, 0]) : V([0, 1, 0]));
      m.scale(V([1, 1, 1]).multiplyScalar(Math.max(3, p.distanceTo(this.camera.position) * 0.0022))).setPosition(p);
      this.marks.setMatrixAt((this.nextMark = (this.nextMark + 1) % MARKS), m);
      this.marks.instanceMatrix.needsUpdate = true;
    }
  }

  pop(bot, count = 22) {
    const r = bot.c.MainBBRadius, h = Math.max(r, bot.c.MainBBHeight / 2);
    const color = new THREE.Color(settings.target), white = new THREE.Color('#fff');
    for (let i = 0; i < count; i++) {
      const id = (this.nextBit = (this.nextBit + 1) % SHARDS);
      const dir = new THREE.Vector3().randomDirection();
      Object.assign(this.bits[id], {
        life: 1, speed: 2.2 + Math.random() * 1.3, size: r * (0.10 + Math.random() * 0.17), r,
        p: V(bot.pos).add(V([dir.x * r * 0.8, dir.y * h * 0.8, dir.z * r * 0.8])),
        v: dir.multiplyScalar(r * (3 + Math.random() * 6)), q: new THREE.Quaternion().random(),
      });
      this.shards.setColorAt(id, i % 5 ? color : white);
    }
    this.shards.instanceColor.needsUpdate = true;
  }

  update(dt) {
    const { sim } = this;
    for (const [b, v] of this.views) {
      v.group.visible = v.shadow.visible = b.alive;
      const showBar = b.alive && !sim.sc.BlockHealthbars && !sim.sc.InvincibleBots && b.hp < b.c.MaxHealth;
      v.bar.visible = showBar;
      if (!b.alive) continue;
      if (v.c !== b.c) this.shape(v, b.c);
      v.group.position.set(...b.pos);
      v.mat.uniforms.flash.value = b.flashed = Math.max(0, b.flashed - dt * 9);
      const drop = trace(sim.brushes, b.pos, [0, -b.c.MainBBRadius * 14, 0], [0, 0, 0], true);
      v.shadow.visible = !!drop.n;
      if (drop.n) {
        const fall = drop.t * b.c.MainBBRadius * 14, s = b.c.MainBBRadius * (2.6 + fall / b.c.MainBBRadius * 0.18);
        v.shadow.position.set(b.pos[0], b.pos[1] - fall + 1, b.pos[2]);
        v.shadow.quaternion.setFromUnitVectors(V([0, 0, 1]), V(drop.n));
        v.shadow.scale.set(s, s, 1);
        v.shadow.material.opacity = 1 - drop.t;
      }
      if (showBar) {
        const w = Math.max(b.c.MainBBRadius * 2, this.range * 0.03), y = (v.head.visible ? headY(b.c) + b.c.MainBBHeadRadius : b.c.MainBBHeight / 2) + w * 0.16;
        v.bar.position.set(b.pos[0], b.pos[1] + y, b.pos[2]);
        v.bar.quaternion.copy(this.camera.quaternion);
        const k = Math.max(0, b.hp / b.c.MaxHealth), [bg, fill] = v.bar.children;
        bg.scale.set(w * 1.06, w * 0.11, 1);
        fill.scale.set(w * k, w * 0.055, 1);
        fill.position.x = -w * (1 - k) / 2;
        fill.position.z = w * 0.02;
      }
    }

    const m = new THREE.Matrix4();
    let dirty = false;
    this.bits.forEach((b, i) => {
      if (b.life <= 0) return;
      dirty = true;
      b.life -= dt * b.speed;
      b.v.y -= b.r * 14 * dt;
      b.v.multiplyScalar(Math.exp(-2 * dt));
      b.p.addScaledVector(b.v, dt);
      const s = b.size * Math.max(0, b.life);
      this.shards.setMatrixAt(i, m.compose(b.p, b.q, V([s, s, s])));
    });
    if (dirty) this.shards.instanceMatrix.needsUpdate = true;

    for (const t of this.tracers) if (t.visible) {
      t.userData.life -= dt * 13;
      t.visible = t.userData.life > 0;
      t.material.opacity = Math.max(0, t.userData.life) * 0.75;
      t.scale.x = t.scale.y = t.userData.w * Math.max(0.01, t.userData.life);
    }
  }
}

function cylinder(r, h) {
  const e = Math.min(r, h / 2) * 0.12; // tiny visual round-over; the hitbox stays a true cylinder
  const pts = [[0, -h / 2], [r - e, -h / 2]];
  for (let i = 0; i <= 5; i++) pts.push([r - e + e * Math.sin(i * Math.PI / 10), -h / 2 + e - e * Math.cos(i * Math.PI / 10)]);
  for (let i = 0; i <= 5; i++) pts.push([r - e + e * Math.cos(i * Math.PI / 10), h / 2 - e + e * Math.sin(i * Math.PI / 10)]);
  pts.push([0, h / 2]);
  return new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 40);
}

function mapGeometry(brushes) {
  const pos = [], nor = [], uv = [], edge = [];
  for (const b of brushes) if (!b.clip) for (const { n, pts } of b.polys) {
    const a = n.map(Math.abs), k = a.indexOf(Math.max(...a));
    const [u, v] = [[2, 1], [0, 2], [0, 1]][k];
    const sides = pts.map((p, i) => {
      const q = pts[(i + 1) % pts.length], d = q.map((c, j) => c - p[j]), l = Math.hypot(...d) || 1;
      return { p, in: [n[1] * d[2] - n[2] * d[1], n[2] * d[0] - n[0] * d[2], n[0] * d[1] - n[1] * d[0]].map(c => c / l) };
    });
    // Distance to each side is linear across the face, so the shader can shade corners exactly.
    const dist = p => [0, 1, 2, 3].map(i => (sides[i] ? Math.abs(sides[i].in.reduce((s, c, j) => s + c * (p[j] - sides[i].p[j]), 0)) : 1e6));
    for (let i = 1; i < pts.length - 1; i++) for (const p of [pts[0], pts[i], pts[i + 1]]) {
      pos.push(...p); nor.push(...n); uv.push(p[u], p[v]); edge.push(...dist(p));
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, data, size] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['edge', edge, 4]])
    g.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
  return g;
}
