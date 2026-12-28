const read = (key, fallback) => { try { return { ...fallback, ...JSON.parse(localStorage[key]) }; } catch { return { ...fallback }; } };

// yaw: degrees turned per mouse count at sensitivity 1. fov: horizontal at 16:9, only where the game has one fixed value.
export const GAMES = {
  'Valorant': { yaw: 0.07, fov: 103 }, 'CS2': { yaw: 0.022, fov: 106 }, 'Apex Legends': { yaw: 0.022 }, 'Overwatch 2': { yaw: 0.0066 },
  'Marvel Rivals': { yaw: 0.0175 }, 'Call of Duty / Warzone': { yaw: 0.0066 }, 'Fortnite': { yaw: 0.005555, fov: 80 }, 'Rainbow Six Siege': { yaw: 0.00572958 },
  'Deadlock': { yaw: 0.044 }, 'Destiny 2': { yaw: 0.0066 }, 'Team Fortress 2 / Source': { yaw: 0.022 },
  'Any other game (cm per turn)': {}, // sensitivity is the distance for a full turn, which every game's converter can give you
};
export const WALLS = { Light: '#b4babe', Slate: '#6f787f', Dark: '#2f3439' };

export const settings = read('settings', {
  game: 'Valorant', sens: 0.35, dpi: 800, fov: 103,
  volume: 0.6, gun: true, fps: false, cap: 480,
  walls: 'Light', target: '#ff4a1c',
  xColor: '#0fe0b0', xLen: 6, xGap: 3, xThick: 2, xDot: false, xOutline: true,
});
export const saveSettings = () => { localStorage.settings = JSON.stringify(settings); };

if (!GAMES[settings.game]) settings.game = 'Valorant';
export const degPerCount = () => { const { yaw } = GAMES[settings.game]; return yaw ? settings.sens * yaw : 360 / (settings.sens / 2.54 * settings.dpi); };
export const cm360 = () => 360 / degPerCount() / settings.dpi * 2.54;

/** history: scenario name -> newest-last array of {score, acc, at} */
export const history = read('history', {});
export function record(name, run) {
  (history[name] ??= []).push(run);
  // shortcut: keeps the last 200 runs per scenario plus the best one, raise if long-term graphs are added
  const h = history[name];
  if (h.length > 200) h.splice(h[0].score === bestOf(name) ? 1 : 0, 1);
  localStorage.history = JSON.stringify(history);
}
export const bestOf = name => Math.max(0, ...(history[name] ?? []).map(r => r.score));

/** Position in a playlist run, so closing the app doesn't lose it: playlist name -> {i, n} */
export const progress = read('progress', {});
export const saveProgress = () => { localStorage.progress = JSON.stringify(progress); };
