// Box-vs-convex-brush tracing (Quake style), ray hits on targets, and UE-style character movement.

const EPS = 0.05;
const GRAVITY = 980;

/** Sweep a box (half extents h) from s by d. Returns {t, n} for the first hit; t = 1 when clear. */
export function trace(brushes, s, d, h, shot = false) {
  const hit = { t: 1, n: null };
  for (const b of brushes) {
    if (shot && b.clip) continue; // clip brushes stop bodies, not bullets
    let enter = -1, exit = 1, n = null, outside = false, miss = false;
    for (const p of b.planes) {
      const off = Math.abs(p[0]) * h[0] + Math.abs(p[1]) * h[1] + Math.abs(p[2]) * h[2];
      const d1 = p[0] * s[0] + p[1] * s[1] + p[2] * s[2] - p[3] - off;
      const d2 = d1 + p[0] * d[0] + p[1] * d[1] + p[2] * d[2];
      if (d1 > 0) outside = true;
      if (d1 > 0 && d2 >= d1) { miss = true; break; }
      if (d1 <= 0 && d2 <= 0) continue;
      if (d1 > d2) {
        const f = Math.max(0, (d1 - EPS) / (d1 - d2));
        if (f > enter) { enter = f; n = p; }
      } else exit = Math.min(exit, (d1 + EPS) / (d1 - d2));
    }
    if (!miss && outside && n && enter < exit && enter < hit.t) { hit.t = enter; hit.n = n; }
  }
  return hit;
}

/** Push a box out of any brush it overlaps (spawn points are often flush with walls). */
export function unstick(brushes, pos, h) {
  for (let i = 0; i < 4; i++)
    for (const b of brushes) {
      let best = -Infinity, bp;
      for (const p of b.planes) {
        const off = Math.abs(p[0]) * h[0] + Math.abs(p[1]) * h[1] + Math.abs(p[2]) * h[2];
        const dist = p[0] * pos[0] + p[1] * pos[1] + p[2] * pos[2] - p[3] - off;
        if (dist > best) { best = dist; bp = p; }
      }
      if (best < EPS) for (let k = 0; k < 3; k++) pos[k] += bp[k] * (EPS - best); // exactly flush counts as stuck
    }
}

/** Nearest hit of a ray on a character: {t, head} or null. */
export function rayBody(o, d, pos, c) {
  const r = c.MainBBRadius, half = c.MainBBHeight / 2;
  const rel = [o[0] - pos[0], o[1] - pos[1], o[2] - pos[2]];
  const round = c.MainBBType === 'Spheroid';
  const hh = round ? Math.max(0, half - r) : half;
  let t = rayTube(rel, d, r, hh, !round);
  if (round) t = Math.min(t, raySphere(rel, d, hh, r), raySphere(rel, d, -hh, r));
  let head = false;
  if (c.MainBBHasHead) {
    const th = raySphere(rel, d, headY(c), c.MainBBHeadRadius);
    if (th < Infinity) { head = true; t = Math.min(t, th); }
  }
  return t < Infinity ? { t, head } : null;
}

export const headY = c => c.MainBBHeight / 2 + c.MainBBHeadRadius + c.MainBBHeadOffset;

function raySphere(o, d, y, r) {
  const oy = o[1] - y;
  const b = o[0] * d[0] + oy * d[1] + o[2] * d[2];
  const q = b * b - (o[0] * o[0] + oy * oy + o[2] * o[2] - r * r);
  if (q < 0) return Infinity;
  const t = -b - Math.sqrt(q);
  return t > 0 ? t : Infinity;
}

function rayTube(o, d, r, hh, capped) {
  let t = Infinity;
  const a = d[0] * d[0] + d[2] * d[2];
  const b = o[0] * d[0] + o[2] * d[2];
  const q = b * b - a * (o[0] * o[0] + o[2] * o[2] - r * r);
  if (a > 1e-12 && q >= 0) {
    const ts = (-b - Math.sqrt(q)) / a;
    if (ts > 0 && Math.abs(o[1] + d[1] * ts) <= hh) t = ts;
  }
  if (capped && Math.abs(d[1]) > 1e-9)
    for (const y of [hh, -hh]) {
      const tc = (y - o[1]) / d[1];
      if (tc > 0 && tc < t && Math.hypot(o[0] + d[0] * tc, o[2] + d[2] * tc) <= r) t = tc;
    }
  return t;
}

/** Advance a body {pos, vel, grounded} one step. `wish` is a horizontal input vector, length <= 1. */
export function moveBody(b, c, wish, dt, brushes) {
  const { vel, pos } = b;
  const h = [c.MainBBRadius, c.MainBBHeight / 2, c.MainBBRadius];
  const gravity = c.Gravity * GRAVITY;
  const max = c.MaxSpeed;
  const speed = Math.hypot(vel[0], vel[2]);
  const input = Math.hypot(wish[0], wish[2]) > 0.01 && max > 0;
  // Gravity-free characters fly, so they keep full acceleration off the ground.
  const control = b.grounded || !gravity ? 1 : c.AirControl;
  const friction = b.grounded ? c.Friction : c.AerialFriction;

  if (b.grounded && (!input || speed > max * 1.01)) {
    const drop = (friction * c.BrakingFrictionFactor * speed + c.BrakingDeceleration) * dt;
    const k = speed > 0 ? Math.max(0, speed - drop) / speed : 0;
    vel[0] *= k; vel[2] *= k;
  } else if (input) {
    const f = Math.min(1, friction * dt); // friction bends velocity toward the input direction
    vel[0] += (wish[0] * speed - vel[0]) * f;
    vel[2] += (wish[2] * speed - vel[2]) * f;
  }
  if (input) {
    const cap = Math.max(max * Math.min(1, Math.hypot(wish[0], wish[2])), Math.hypot(vel[0], vel[2]) - 1e-6);
    vel[0] += wish[0] * c.Acceleration * control * dt;
    vel[2] += wish[2] * c.Acceleration * control * dt;
    const s = Math.hypot(vel[0], vel[2]);
    if (s > cap) { vel[0] *= cap / s; vel[2] *= cap / s; }
  }
  if (!b.grounded) vel[1] -= gravity * dt;
  if (c.TerminalVelocity > 0) vel[1] = Math.max(vel[1], -c.TerminalVelocity);

  b.hitWall = null;
  const start = [...pos], v0 = [...vel];
  slide(b, c, dt, h, brushes);
  if (b.hitWall && b.grounded && c.StepUpHeight > 0) {
    const flat = { pos: pos.slice(), vel: vel.slice(), wall: b.hitWall };
    const step = c.StepUpHeight;
    const up = trace(brushes, start, [0, step, 0], h).t * step;
    pos.splice(0, 3, start[0], start[1] + up, start[2]);
    vel.splice(0, 3, ...v0);
    slide(b, c, dt, h, brushes);
    const down = trace(brushes, pos, [0, -up, 0], h);
    pos[1] -= up * down.t;
    const gain = (p) => (p[0] - start[0]) ** 2 + (p[2] - start[2]) ** 2;
    if (gain(pos) <= gain(flat.pos) || (down.n && down.n[1] < 0.7)) {
      pos.splice(0, 3, ...flat.pos);
      vel.splice(0, 3, ...flat.vel);
      b.hitWall = flat.wall;
    }
  }
  const floor = vel[1] <= 1 && gravity ? trace(brushes, pos, [0, -2, 0], h) : { n: null };
  b.grounded = !!floor.n && floor.n[1] > 0.7;
  if (b.grounded) vel[1] = 0;
}

function slide(b, c, dt, h, brushes) {
  const { pos, vel } = b;
  let left = dt;
  for (let i = 0; i < 4 && left > 1e-6; i++) {
    const d = [vel[0] * left, vel[1] * left, vel[2] * left];
    const { t, n } = trace(brushes, pos, d, h);
    for (let k = 0; k < 3; k++) pos[k] += d[k] * t;
    if (!n) return;
    left *= 1 - t;
    const into = vel[0] * n[0] + vel[1] * n[1] + vel[2] * n[2];
    if (into < 0) for (let k = 0; k < 3; k++) vel[k] -= n[k] * into * (c.BounceOffWalls ? 2 : 1);
    if (Math.abs(n[1]) < 0.7) b.hitWall = n;
  }
}
