let ctx, out;
const buffers = {}, last = {};

export async function loadAudio() {
  ctx = new AudioContext({ latencyHint: 'interactive' });
  out = ctx.createGain();
  out.connect(ctx.destination);
  for (const name of ['shotSound', 'hitSound'])
    buffers[name] = await custom(name) ?? synth(name);
}

/** A shotSound.ogg or hitSound.ogg in the library's Sounds folder replaces the built-in sound. */
async function custom(name) {
  const r = await fetch(`/library/Sounds/${name}.ogg`);
  return r.ok ? ctx.decodeAudioData(await r.arrayBuffer()).catch(() => null) : null;
}

function synth(name) {
  const rate = ctx.sampleRate, shot = name === 'shotSound';
  const buf = ctx.createBuffer(1, rate * (shot ? 0.16 : 0.09), rate), data = buf.getChannelData(0);
  let low = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / rate, end = Math.min(1, (data.length - i) / (rate * 0.01)), hz = f => Math.sin(2 * Math.PI * f * t);
    low += (Math.random() * 2 - 1 - low) * 0.35; // softened noise
    data[i] = end * Math.min(1, t * 2000) * (shot
      ? 0.22 * low * Math.exp(-t * 60) + 0.13 * Math.sin(2 * Math.PI * (55 * t + 3 * (1 - Math.exp(-t * 45)))) * Math.exp(-t * 26)
      : (0.25 * hz(1250) + 0.12 * hz(2510)) * Math.exp(-t * 55));
  }
  return buf;
}

export const setVolume = v => { out.gain.value = v * v; };
export const resumeAudio = () => ctx.resume();

/** `gap` is the minimum seconds between two plays, so a 100-shots-a-second drill stays a purr. */
export function play(name, { gain = 1, rate = 1, gap = 0 } = {}) {
  const t = ctx.currentTime;
  if (t - (last[name + rate] ?? -1) < gap) return;
  last[name + rate] = t;
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = buffers[name];
  src.playbackRate.value = rate;
  g.gain.value = gain;
  src.connect(g).connect(out);
  src.start();
}
