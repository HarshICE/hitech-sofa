// Sofa design model: default settings, style presets and the sizing rules.
// Everything is in inches. resolve() turns the user's settings into exact geometry + warnings.

export const ARM_STYLES = {
  track: { w: 6, h: 25 },
  slim: { w: 4, h: 24 },
  rolled: { w: 9, h: 25 },
  shell: { w: 6, h: 26 }, // curved solid-wood shell (arms + back in one piece)
  none: { w: 0, h: 0 },
};

export const DEPTH_PRESETS = { upright: 20, standard: 22, deep: 25 };

export const BACK_FRAME = 3; // wood + ply back frame
export const BACK_SUPPORT = 2; // foam glued on the back frame

export const today = () => new Date().toISOString().slice(0, 10);

export const DEFAULTS = Object.freeze({
  layout: 'straight', // straight | L | lounger | U
  side: 'right', // which side the return / lounger is on, seen from the front
  sizeBy: 'length', // length | seats
  L: 84, // main overall length
  R: 66, // return (or lounger) overall length, measured from the back wall
  mainSeats: 'auto',
  returnSeats: 'auto',
  seatW: 22, // target width per seat
  loungerW: 30,
  depthPreset: 'standard',
  seatDepth: 22,
  seatH: 17,
  overallH: 33,
  armStyle: 'track',
  armW: 6,
  armH: 25,
  backStyle: 'loose', // loose | tight | channel
  backCushion: 5,
  backFinish: 'plain', // plain | channel | woodband | shell
  legStyle: 'tapered', // tapered | block | metal | plinth
  legH: 6,
  seatFoam: 6,
  client: '',
  site: '',
  notes: '',
  date: '',
  photos: [],
});

export function newDesign() {
  return { ...structuredClone(DEFAULTS), date: today() };
}

const seatCount = (avail, override, target, min) => {
  if (override !== 'auto' && override !== '' && override != null) return Math.max(min, Number(override));
  if (avail <= 0) return min;
  let n = Math.max(1, Math.round(avail / target));
  if (n > 1 && avail / n < 20) n -= 1; // never choose seats narrower than 20" on auto
  return Math.max(min, n);
};

/**
 * Turn the settings into geometry.
 * Returns sizes, seat spans for each section, seating capacity and warnings.
 */
export function resolve(cfg) {
  const c = { ...DEFAULTS, ...cfg };
  const layout = c.layout;
  const hasReturn = layout === 'L' || layout === 'U';
  const aw = c.armStyle === 'none' ? 0 : Number(c.armW);
  const ah = c.armStyle === 'none' ? 0 : Number(c.armH);
  const bf = Number(c.backCushion);
  const bt = BACK_FRAME + BACK_SUPPORT + bf; // back thickness
  const sd = Number(c.seatDepth);
  const D = sd + bt; // overall depth
  const sh = Number(c.seatH);
  const H = Number(c.overallH);
  const lh = c.legStyle === 'plinth' ? Math.min(Number(c.legH), 4) : Number(c.legH);
  const sf = Number(c.seatFoam);
  const frame = Math.max(2, sh - lh - sf);
  const lw = Number(c.loungerW);
  const target = Number(c.seatW);

  let L = Number(c.L);
  let R = Number(c.R);
  let nm, nr = 0;

  // space used by fixed parts (arms, corners, lounger) on the main run
  const mainFixed = { straight: 2 * aw, L: aw + D, lounger: aw + lw, U: 2 * D }[layout];
  const retFixed = D + aw;

  if (c.sizeBy === 'seats') {
    nm = seatCount(0, c.mainSeats === 'auto' ? 3 : c.mainSeats, target, layout === 'U' ? 0 : 1);
    L = mainFixed + nm * target;
    if (hasReturn) {
      nr = seatCount(0, c.returnSeats === 'auto' ? 2 : c.returnSeats, target, 0);
      R = retFixed + nr * target;
    }
  } else {
    nm = seatCount(L - mainFixed, c.mainSeats, target, layout === 'U' ? 0 : 1);
    if (hasReturn) {
      const availR = R - retFixed;
      nr = availR < 15 && c.returnSeats === 'auto' ? 0 : seatCount(availR, c.returnSeats, target, 0);
    }
  }

  const availMain = L - mainFixed;
  const availRet = hasReturn ? R - retFixed : 0;
  const swMain = nm > 0 ? availMain / nm : 0;
  const swRet = nr > 0 ? availRet / nr : 0;

  let capacity = nm;
  if (layout === 'L') capacity = nm + 1 + nr;
  if (layout === 'lounger') capacity = nm + 1;
  if (layout === 'U') capacity = nm + 2 + 2 * nr;

  const g = {
    cfg: c, layout, side: c.side, hasReturn,
    L, R: layout === 'straight' ? D : R, D, H, sd, sh, bt, bf, aw, ah, lh, sf, frame, lw,
    nm, nr, swMain, swRet, availMain, availRet, capacity,
    corner: sd, // corner seat is square: seat depth x seat depth
  };
  g.warnings = checks(g, target);
  return g;
}

/** Shop-floor sanity checks. Each warning is { key, vars, level } and is translated in the UI. */
function checks(g, target) {
  const w = [];
  const { layout, swMain, swRet, nm, nr } = g;
  const tight = 20, wide = 28;
  if (nm > 0 && swMain < tight) {
    const alt = nm > 1 ? g.availMain / (nm - 1) : 0;
    w.push({ key: 'warnSeatTight', vars: { w: swMain, n: nm, alt, n2: nm - 1 }, level: 'warn' });
  }
  if (nm > 0 && swMain > wide) {
    w.push({ key: 'warnSeatWide', vars: { w: swMain, n: nm, alt: g.availMain / (nm + 1), n2: nm + 1 }, level: 'info' });
  }
  if (nm === 0 && g.availMain > 4 && layout === 'U') {
    w.push({ key: 'warnGapMain', vars: { w: g.availMain }, level: 'warn' });
  }
  if (g.hasReturn) {
    if (nr === 0 && g.availRet > 2) w.push({ key: 'warnReturnGap', vars: { w: g.availRet, min: g.D + g.aw + tight }, level: 'warn' });
    if (nr === 0 && g.availRet < -0.5) w.push({ key: 'warnReturnShort', vars: { min: g.D + g.aw }, level: 'warn' });
    if (nr > 0 && swRet < tight) w.push({ key: 'warnRetTight', vars: { w: swRet }, level: 'warn' });
    if (nr > 0 && swRet > wide) w.push({ key: 'warnRetWide', vars: { w: swRet }, level: 'info' });
  }
  if (layout === 'lounger') {
    if (g.R < g.D + 20) w.push({ key: 'warnLoungerShort', vars: { min: g.D + 24 }, level: 'warn' });
    if (g.R > 72) w.push({ key: 'warnLoungerLong', vars: {}, level: 'info' });
    if (g.lw - g.aw < 24) w.push({ key: 'warnLoungerNarrow', vars: { w: g.lw - g.aw }, level: 'warn' });
  }
  if (g.frame < 3) w.push({ key: 'warnFrameThin', vars: { f: g.frame }, level: 'warn' });
  if (g.H - g.sh < 14) w.push({ key: 'warnBackLow', vars: { h: g.H - g.sh }, level: 'warn' });
  if (g.aw > 0 && g.ah > g.H) w.push({ key: 'warnArmHigh', vars: {}, level: 'warn' });
  if (g.aw > 0 && g.ah < g.sh + 4) w.push({ key: 'warnArmLow', vars: {}, level: 'warn' });
  if (g.sh < 15 || g.sh > 19) w.push({ key: 'warnSeatH', vars: { h: g.sh }, level: 'info' });
  if (g.sd > 26) w.push({ key: 'warnDeep', vars: {}, level: 'info' });
  return w;
}

/** Seat spans per section in plan coordinates (right-hand version; drawings mirror for left). */
export function seatSpans(g) {
  const { layout, L, aw, D, nm, nr, swMain, swRet, lw } = g;
  const startMain = { straight: aw, L: aw, lounger: aw, U: D }[layout];
  const main = Array.from({ length: nm }, (_, i) => [startMain + i * swMain, startMain + (i + 1) * swMain]);
  // returns run from the corner (y = D) toward the front arm (y = R - aw)
  const ret = Array.from({ length: nr }, (_, i) => [D + i * swRet, D + (i + 1) * swRet]);
  const mainEnd = { straight: L - aw, L: L - D, lounger: L - lw, U: L - D }[layout];
  return { main, ret, startMain, mainEnd };
}
