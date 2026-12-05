// The drawing views. Each view is drawn in model inches for the right-hand version of the
// layout; the View mirrors it for left-hand sofas. Every view exposes:
//   size(g)  -> model extent + pixel padding needed for dimensions
//   draw(g, view) -> SVG string
//   mirror(g) -> whether to mirror

import { C, fill, dimH, dimV, text } from './svg.js';
import { fmt, fmtFt } from './units.js';
import { seatSpans, BACK_FRAME, BACK_SUPPORT } from './model.js';
import { t } from './i18n.js';

const fabricFill = fill(C.fabric, C.fabricLine);
const cushionFill = fill(C.fabric, C.fabricLine, 1);
const woodFill = fill(C.wood, C.woodDark);
const isShell = (g) => g.cfg.armStyle === 'shell';
const BF = BACK_FRAME + BACK_SUPPORT; // depth of back frame + support foam

/** Left / right screen edges in model x (they swap when mirrored). */
const edges = (v, W) => (v.mirror ? { xl: W, xr: 0 } : { xl: 0, xr: W });

// ---------- shared parts ----------

function leg(v, g, x, dir) {
  const st = g.cfg.legStyle, lh = g.lh;
  if (st === 'plinth') return '';
  if (st === 'block') return v.rect(x - 1.3, 0, x + 1.3, lh, woodFill);
  if (st === 'metal') {
    const sp = dir * 0.8;
    return v.path().M(x - 0.5, lh).L(x + 0.5, lh).L(x + 0.4 + sp, 0).L(x - 0.4 + sp, 0).Z().svg(fill(C.metal, C.metal));
  }
  const sp = dir * 1.5; // tapered, splayed outward
  return v.path().M(x - 1.2, lh).L(x + 1.2, lh).L(x + 0.65 + sp, 0).L(x - 0.65 + sp, 0).Z().svg(woodFill);
}

function legs(v, g, list, span) {
  if (g.cfg.legStyle === 'plinth') return v.rect(span[0] + 2, 0, span[1] - 2, g.lh, fill(C.plinth, C.plinth));
  return list.map(([x, d]) => leg(v, g, x, d)).join('');
}

/** Arm seen from the front or back (or a return arm seen from its outer side). Outer side at u = 0. */
function armShape(v, g, x0, w, outerAtLeft, top, forceWood = false) {
  const st = g.cfg.armStyle;
  const b = g.lh;
  const X = (u) => (outerAtLeft ? x0 + u : x0 + w - u);
  const p = v.path();
  const attrs = st === 'shell' || forceWood ? woodFill : fabricFill;
  if (st === 'rolled') {
    const r = Math.min(w * 0.6, 5);
    p.M(X(0.8), b).L(X(0.8), top - r).C(X(-1.2), top - r + 1, X(-1.2), top + 1, X(w * 0.5), top + 0.6)
      .Q(X(w), top + 0.4, X(w), top - 2).L(X(w), b).Z();
    return p.svg(attrs) + v.path().M(X(0.8), top - r).Q(X(w * 0.45), top - r - 0.5, X(w), top - 2.5).svg(`fill="none" stroke="${C.fabricLine}" stroke-width="0.8"`);
  }
  if (st === 'shell') {
    const r = Math.min(w, 6, (top - b) / 3);
    p.M(X(w), b).L(X(r), b).Q(X(0), b, X(0), b + r).L(X(0), top - 3).Q(X(0), top, X(3), top)
      .L(X(w - 1), top).Q(X(w), top, X(w), top - 1).L(X(w), b).Z();
    return p.svg(attrs);
  }
  const r = st === 'slim' ? 0.8 : 1.5;
  p.M(X(0), b).L(X(0), top - r).Q(X(0), top, X(r), top).L(X(w - r), top).Q(X(w), top, X(w), top - r).L(X(w), b).Z();
  return p.svg(attrs);
}

/** A flat panel (back of sofa or outer side of a return) with the chosen finish. */
function finishPanel(v, g, x1, x2, zb, zt, { roundL = true, roundR = true } = {}) {
  const fin = g.cfg.backFinish;
  const r = 2;
  const p = v.path().M(x1, zb);
  if (roundL) p.L(x1, zt - r).Q(x1, zt, x1 + r, zt); else p.L(x1, zt);
  if (roundR) p.L(x2 - r, zt).Q(x2, zt, x2, zt - r); else p.L(x2, zt);
  p.L(x2, zb).Z();
  let o = p.svg(fin === 'shell' ? woodFill : fabricFill);
  const w = x2 - x1;
  if (fin === 'plain') {
    o += v.rect(x1 + 1.2, zb + 1.2, x2 - 1.2, zt - 1.2, `fill="none" stroke="${C.fabricLine}" stroke-width="0.6" stroke-dasharray="3 2"`, 1);
  } else if (fin === 'channel') {
    const n = Math.max(2, Math.round(w / 5));
    for (let i = 1; i < n; i++) {
      const x = x1 + (w * i) / n;
      o += v.line(x, zb + g.frame + 1, x, zt - 1.5, `stroke="${C.fabricLine}" stroke-width="0.8"`);
    }
    o += v.line(x1, zb + g.frame, x2, zb + g.frame, `stroke="${C.fabricLine}" stroke-width="0.8"`);
  } else if (fin === 'woodband') {
    o += v.rect(x1, zb, x2, zb + g.frame + 3, woodFill);
  } else if (fin === 'shell') {
    for (const f of [0.35, 0.62]) {
      const z = zb + (zt - zb) * f;
      o += v.path().M(x1 + 2, z).Q((x1 + x2) / 2, z + 1.2, x2 - 2, z - 0.4).svg(`fill="none" stroke="${C.woodDark}" stroke-width="0.6" opacity="0.6"`);
    }
  }
  return o;
}

// ---------- layout helpers (right-hand coordinates) ----------

function frontParts(g) {
  const { layout, L, D, aw, bt, lw } = g;
  const sp = seatSpans(g);
  const backRange = { straight: [aw, L - aw], L: [aw, L], lounger: [aw, L - aw], U: [0, L] }[layout];
  const cushions = [...sp.main];
  if (layout === 'L') cushions.push([L - D, L - bt]);
  if (layout === 'lounger') cushions.push([L - lw, L - aw]);
  if (layout === 'U') cushions.unshift([bt, D]), cushions.push([L - D, L - bt]);
  const seats = [...sp.main];
  if (layout === 'lounger') seats.push([L - lw, L - aw]);
  if (sp.main.length === 0 && sp.mainEnd - sp.startMain > 1) seats.push([sp.startMain, sp.mainEnd]);
  const arms = [];
  if (layout !== 'U' && aw > 0) arms.push([0, aw, true]);
  if (layout === 'straight' && aw > 0) arms.push([L - aw, aw, false]);
  if (layout === 'lounger' && aw > 0) arms.push([L - aw, aw, false]);
  const blocks = []; // return ends seen from the front
  if (layout === 'L' || layout === 'U') blocks.push([L - D, D, false]);
  if (layout === 'U') blocks.push([0, D, true]);
  const legsAt = {
    straight: [[2.5, -1], [L - 2.5, 1]],
    L: [[2.5, -1], [L - D + 2.5, -1], [L - 2.5, 1]],
    lounger: [[2.5, -1], [L - lw + 2.5, -1], [L - 2.5, 1]],
    U: [[2.5, -1], [D - 2.5, 1], [L - D + 2.5, -1], [L - 2.5, 1]],
  }[layout];
  return { sp, backRange, cushions, seats, arms, blocks, legsAt, railRange: [sp.startMain, layout === 'lounger' ? L - aw : sp.mainEnd] };
}

/** Chain of widths along the front: arm | seats | corner/lounger | arm. */
function frontChain(g) {
  const { layout, L, D, aw, lw } = g;
  const sp = seatSpans(g);
  const ch = [];
  if (layout === 'U') ch.push([0, D]); else if (aw > 0) ch.push([0, aw]);
  if (sp.main.length) ch.push(...sp.main); else if (sp.mainEnd - sp.startMain > 1) ch.push([sp.startMain, sp.mainEnd]);
  if (layout === 'straight' && aw > 0) ch.push([L - aw, L]);
  if (layout === 'L' || layout === 'U') ch.push([L - D, L]);
  if (layout === 'lounger') ch.push([L - lw, L]);
  return ch;
}

const sideMirror = (g) => g.side === 'left' && (g.layout === 'L' || g.layout === 'lounger');

// ---------- FRONT ----------

export const front = {
  title: () => t('vFront'),
  mirror: sideMirror,
  size: (g) => ({ w: g.L, h: g.H, padL: 62, padR: 92, padT: 62, padB: 10 }),
  draw(g, v) {
    const { L, H, sh, sf, lh, ah, bt } = g;
    const seatBottom = sh - sf;
    const fp = frontParts(g);
    const loose = g.cfg.backStyle === 'loose';
    const shell = isShell(g);
    let o = '';
    // back
    const [b1, b2] = fp.backRange;
    if (loose) {
      o += v.rect(b1, seatBottom, b2, H - 3, fill(C.fabricDark, C.fabricLine), 2);
      for (const [x1, x2] of fp.cushions) o += v.rect(x1 + 0.4, sh - 0.5, x2 - 0.4, H, cushionFill, 2.5);
    } else {
      o += v.rect(b1, seatBottom, b2, H, fabricFill, 2);
      if (g.cfg.backStyle === 'channel') {
        const n = Math.max(2, Math.round((b2 - b1) / 5));
        for (let i = 1; i < n; i++) {
          const x = b1 + ((b2 - b1) * i) / n;
          o += v.line(x, sh + 1, x, H - 1.5, `stroke="${C.fabricLine}" stroke-width="0.8"`);
        }
      }
    }
    // return backs (seen end-on above the return arm)
    if (g.layout === 'L' || g.layout === 'U') o += v.rect(L - bt, seatBottom, L, H, shell ? woodFill : fabricFill, 2);
    if (g.layout === 'U') o += v.rect(0, seatBottom, bt, H, shell ? woodFill : fabricFill, 2);
    // base rail + seat cushions
    o += v.rect(fp.railRange[0], lh, fp.railRange[1], seatBottom + 0.5, shell ? woodFill : fabricFill);
    for (const [x1, x2] of fp.seats) o += v.rect(x1 + 0.3, seatBottom, x2 - 0.3, sh, cushionFill, 1.5);
    // arms and return ends
    for (const [x0, w, outerL] of fp.arms) o += armShape(v, g, x0, w, outerL, ah);
    for (const [x0, w, outerL] of fp.blocks) {
      if (g.aw === 0) o += v.rect(x0, lh, x0 + w, sh, cushionFill, 1.5);
      else if (shell) o += armShape(v, g, x0, w, outerL, ah);
      else o += v.rect(x0, lh, x0 + w, ah, fabricFill, g.cfg.armStyle === 'rolled' ? 3.5 : 1.5);
    }
    o += legs(v, g, fp.legsAt, [0, L]);
    o += v.line(-4, 0, L + 4, 0, `stroke="${C.sheetLine}" stroke-width="1"`);

    // dimensions
    const { xl, xr } = edges(v, L);
    o += dimH(v, 0, L, H, -44, fmtFt(L), t('dOverallL'));
    for (const [a, b] of frontChain(g)) o += dimH(v, a, b, H, -18, fmt(b - a), '', { size: 11 });
    o += dimV(v, 0, H, xl, -40, fmt(H), t('dOverallH'));
    o += dimV(v, 0, lh, xl, -16, fmt(lh), '', { size: 11 });
    o += dimV(v, 0, sh, xr, 18, fmt(sh), t('dSeatH'), { size: 11 });
    if (g.aw > 0) o += dimV(v, 0, ah, xr, 42, fmt(ah), t('dArmH'), { size: 11 });
    o += dimV(v, sh, H, xr, 66, fmt(H - sh), t('dBackH'), { size: 11 });
    return o;
  },
};

// ---------- BACK ----------

export const back = {
  title: () => t('vBack'),
  mirror: (g) => !sideMirror(g),
  size: (g) => ({ w: g.L, h: g.H, padL: 50, padR: 30, padT: 40, padB: 10 }),
  draw(g, v) {
    const { L, H } = g;
    let o = back.drawBody(g, v);
    const { xl } = edges(v, L);
    o += dimH(v, 0, L, H, -20, fmtFt(L), t('dOverallL'));
    o += dimV(v, 0, H, xl, -20, fmt(H), t('dOverallH'));
    return o;
  },
  drawBody(g, v) {
    const { L, H, lh, aw, ah, layout } = g;
    const fp = frontParts(g);
    let o = '';
    const [b1, b2] = fp.backRange;
    o += finishPanel(v, g, b1, b2, lh, H);
    const wood = g.cfg.backFinish === 'shell';
    if (aw > 0 && layout !== 'U') o += armShape(v, g, 0, aw, true, ah, wood);
    if (aw > 0 && (layout === 'straight' || layout === 'lounger')) o += armShape(v, g, L - aw, aw, false, ah, wood);
    const legsAt = [[2.5, -1], [L - 2.5, 1]];
    if (L > 90) legsAt.push([L / 2, 0]);
    o += legs(v, g, legsAt, [0, L]);
    o += v.line(-4, 0, L + 4, 0, `stroke="${C.sheetLine}" stroke-width="1"`);
    return o;
  },
};

// ---------- SIDE FACES (outer side of an arm end / a return) ----------

function sideFace(g, v, kind, Lf) {
  const { H, lh, ah, aw, bt, sh, frame } = g;
  const st = g.cfg.armStyle;
  const shell = st === 'shell';
  const woodBack = g.cfg.backFinish === 'shell';
  let o = '';
  if (kind === 'armFull') {
    const f = Lf - bt;
    if (!shell) {
      o += v.path().M(f, lh).L(f, sh).L(f + 2, H - 2).Q(f + 2.4, H, f + 4, H).L(Lf - 2, H).Q(Lf, H, Lf, H - 2).L(Lf, lh).Z()
        .svg(woodBack ? woodFill : fabricFill);
    }
    if (st === 'none' || aw === 0) {
      o += v.rect(0, lh, Lf, lh + frame, fabricFill);
      o += v.rect(0.3, lh + frame, f + 1, sh, cushionFill, 1.5);
    } else if (shell) {
      o += v.path().M(6, lh).Q(0, lh, 0, lh + 6).L(0, ah - 4).Q(0, ah, 4, ah).L(f - 3, ah)
        .C(f + 1, ah, f, H - 1, f + 4, H).L(Lf - 3, H).Q(Lf, H, Lf, H - 3).L(Lf, lh + 6).Q(Lf, lh, Lf - 6, lh).Z().svg(woodFill);
    } else if (st === 'rolled') {
      o += v.path().M(0.8, lh).L(0.8, ah - 4).C(-0.8, ah - 3, -0.5, ah + 0.8, 3, ah + 0.8).L(Lf, ah + 0.8).L(Lf, lh).Z().svg(fabricFill);
      o += `<circle cx="${v.X(2.9)}" cy="${v.Y(ah - 2.1)}" r="${(2 * v.s).toFixed(1)}" fill="none" stroke="${C.fabricLine}" stroke-width="0.8"/>`;
    } else {
      const r = st === 'slim' ? 0.8 : 1.5;
      o += v.path().M(0, lh).L(0, ah - r).Q(0, ah, r, ah).L(Lf, ah).L(Lf, lh).Z().svg(fabricFill);
    }
  } else {
    // return outer side: arm at the front (0..aw), tall panel behind it (aw..Lf)
    if (shell) {
      o += v.path().M(6, lh).Q(0, lh, 0, lh + 6).L(0, ah - 3).Q(0, ah, 3, ah).L(aw, ah)
        .C(aw + 4, ah, aw + 1, H, aw + 6, H).L(Lf - 3, H).Q(Lf, H, Lf, H - 3).L(Lf, lh).Z().svg(woodFill);
    } else {
      o += finishPanel(v, g, aw, Lf, lh, H, { roundL: true, roundR: true });
      if (aw > 0) o += armShape(v, g, 0, aw, true, ah, woodBack);
    }
  }
  const ls = [[2.5, -1], [Lf - 2.5, 1]];
  if (Lf > 70) ls.push([Lf / 2, 0]);
  o += legs(v, g, ls, [0, Lf]);
  o += v.line(-4, 0, Lf + 4, 0, `stroke="${C.sheetLine}" stroke-width="1"`);
  return o;
}

export const side = {
  title: (g) => (g.layout === 'U' ? t('vReturnSide') : t('vSide')),
  mirror: () => false,
  size: (g) => ({ w: g.layout === 'U' ? g.R : g.D, h: g.H, padL: 66, padR: 66, padT: 62, padB: 10 }),
  draw(g, v) {
    if (g.layout === 'U') return returnSideDims(g, v, sideFace(g, v, 'returnPanel', g.R), 'returnPanel', g.R);
    const { D, H, sh, lh, ah, bt, sd } = g;
    let o = sideFace(g, v, 'armFull', D);
    o += dimH(v, 0, D, H, -44, fmt(D), t('dOverallD'));
    o += dimH(v, 0, D - bt, H, -18, fmt(sd), t('dSeatD'), { size: 11 });
    o += dimV(v, 0, lh, 0, -16, fmt(lh), '', { size: 11 });
    o += dimV(v, 0, sh, 0, -40, fmt(sh), t('dSeatH'), { size: 11 });
    o += dimV(v, 0, H, D, 18, fmt(H), t('dOverallH'), { size: 11 });
    if (g.aw > 0) o += dimV(v, 0, ah, D, 42, fmt(ah), t('dArmH'), { size: 11 });
    return o;
  },
};

function returnSideDims(g, v, o, kind, Lf) {
  const { H, ah, aw } = g;
  // model h = 0 is the front edge; when mirrored the front is on the screen's right
  const front = 0, backX = Lf;
  const offF = v.mirror ? 18 : -18, offB = v.mirror ? -18 : 18;
  o += dimH(v, 0, Lf, H, -36, fmtFt(Lf), t(g.layout === 'lounger' ? 'dLounger' : 'dReturn'));
  if (kind === 'returnPanel' && aw > 0) o += dimH(v, 0, aw, ah, -14, fmt(aw), '', { size: 10 });
  o += dimV(v, 0, H, backX, offB * 1.2, fmt(H), t('dOverallH'), { size: 11 });
  if (aw > 0) o += dimV(v, 0, ah, front, offF * 1.2, fmt(ah), t('dArmH'), { size: 11 });
  return o;
}

export const returnSide = {
  title: (g) => (g.layout === 'lounger' ? t('vLoungerSide') : t('vReturnSide')),
  mirror: (g) => g.side === 'right',
  size: (g) => ({ w: g.R, h: g.H, padL: 60, padR: 60, padT: 50, padB: 10 }),
  draw(g, v) {
    const kind = g.layout === 'lounger' ? 'armFull' : 'returnPanel';
    return returnSideDims(g, v, sideFace(g, v, kind, g.R), kind, g.R);
  },
};

// ---------- SECTION ----------

export const section = {
  title: () => t('vSection'),
  mirror: () => false,
  size: (g) => ({ w: g.D, h: g.H, padL: 84, padR: 178, padT: 16, padB: 10 }),
  draw(g, v) {
    const { D, H, sh, lh, frame, bt, bf, sf, aw, ah } = g;
    const fb = lh + frame;
    let o = '';
    if (aw > 0) o += v.rect(0, lh, D, ah, `fill="none" stroke="${C.muted}" stroke-width="0.8" stroke-dasharray="4 3"`, 1.5);
    o += legs(v, g, [[2.5, -1], [D - 2.5, 1]], [0, D]);
    o += v.rect(0, lh, D, fb, fill('url(#hatch)', C.woodDark));
    o += v.rect(0.2, fb, D - BF, sh, fill(C.foamSeat, C.woodDark, 0.8), 1);
    o += v.rect(D - BACK_FRAME, fb, D, H - 1, fill('url(#hatch)', C.woodDark));
    o += v.rect(D - BF, sh, D - BACK_FRAME, H - 1.5, fill('#a9bd8e', C.woodDark, 0.8));
    o += v.rect(D - bt, sh, D - BF, H, fill(C.foamBack, C.woodDark, 0.8), 2);
    o += v.line(-4, 0, D + 4, 0, `stroke="${C.sheetLine}" stroke-width="1"`);

    // leader labels
    const items = [
      [D - bt + bf / 2, sh + (H - sh) * 0.72, `${t('lBackCushion')} ${fmt(bf)}`],
      [D - BF + 1, sh + (H - sh) * 0.4, `${t('lBackSupport')} ${fmt(BACK_SUPPORT)}`],
      [D * 0.5, sh - sf / 2, `${t('lSeatFoam')} ${fmt(sf)}`],
      [D * 0.62, lh + frame / 2, `${t('lFrame')} ${fmt(frame)}`],
      [D - 2.5, lh * 0.45, `${t('lLeg')} ${fmt(lh)}`],
    ];
    const lx = v.X(D) + 22;
    let lastY = -1e9;
    for (const [x, z, label] of items) {
      const px = v.X(x), py = v.Y(z);
      const ty = Math.max(py, lastY + 20);
      lastY = ty;
      o += `<polyline points="${px},${py} ${lx - 6},${ty} ${lx},${ty}" fill="none" stroke="${C.ink}" stroke-width="0.7"/>`;
      o += `<circle cx="${px}" cy="${py}" r="1.8" fill="${C.ink}"/>`;
      o += text(lx + 3, ty + 4, label, { size: 11, anchor: 'start' });
    }
    o += dimV(v, 0, lh, 0, -14, fmt(lh), '', { size: 10 });
    o += dimV(v, 0, sh, 0, -36, fmt(sh), t('dSeatH'), { size: 11 });
    o += dimV(v, 0, H, 0, -60, fmt(H), t('dOverallH'), { size: 11 });
    return o;
  },
};

// ---------- PLAN ----------

function planParts(g) {
  const { layout, L, R, D, aw, bt, lw, nr, availRet } = g;
  const loose = g.cfg.backStyle === 'loose';
  const bf0 = loose ? BF : bt; // depth of the fixed back in plan
  const sp = seatSpans(g);
  const backs = [], cushions = [], seats = [], arms = [];
  const seatsMain = sp.main.map(([a, b]) => [a, bt, b, D]);
  if (!sp.main.length && sp.mainEnd - sp.startMain > 1) seatsMain.push([sp.startMain, bt, sp.mainEnd, D]);
  seats.push(...seatsMain);
  if (loose) cushions.push(...sp.main.map(([a, b]) => [a, BF, b, bt]));

  const addReturn = (right) => {
    // right: return along x = L - D .. L ; left: x = 0 .. D
    const ox = right ? L - D : 0;
    const X = (u) => (right ? ox + u : D - u); // u: 0 = inner edge, D = outer edge
    const rect = (u1, y1, u2, y2) => [Math.min(X(u1), X(u2)), y1, Math.max(X(u1), X(u2)), y2];
    backs.push(rect(D - bf0, bf0, D, R - aw));
    seats.push(rect(0, bt, D - bt, D)); // corner seat
    if (loose) {
      cushions.push(rect(0, BF, D - BF, bt));
      cushions.push(rect(D - bt, bt, D - BF, D));
    }
    const rs = seatSpans(g).ret;
    for (const [y1, y2] of rs) {
      seats.push(rect(0, y1, D - bt, y2));
      if (loose) cushions.push(rect(D - bt, y1, D - BF, y2));
    }
    if (nr === 0 && availRet > 1) seats.push(rect(0, D, D - bt, R - aw));
    if (aw > 0) arms.push(rect(0, R - aw, D, R));
  };

  if (layout === 'straight') {
    backs.push([aw, 0, L - aw, bf0]);
    if (aw > 0) arms.push([0, 0, aw, D], [L - aw, 0, L, D]);
  } else if (layout === 'L') {
    backs.push([aw, 0, L, bf0]);
    if (aw > 0) arms.push([0, 0, aw, D]);
    addReturn(true);
  } else if (layout === 'lounger') {
    backs.push([aw, 0, L - aw, bf0]);
    if (aw > 0) arms.push([0, 0, aw, D], [L - aw, 0, L, R]);
    seats.push([L - lw, bt, L - aw, R]);
    if (loose) cushions.push([L - lw, BF, L - aw, bt]);
  } else if (layout === 'U') {
    backs.push([0, 0, L, bf0]);
    addReturn(true);
    addReturn(false);
  }
  return { backs, cushions, seats, arms };
}

export const plan = {
  title: () => t('vPlan'),
  mirror: sideMirror,
  size: (g) => {
    const p = g.layout === 'straight' ? 46 : 72;
    return { w: g.L, h: g.R, padL: p, padR: p, padT: 40, padB: 40 };
  },
  draw(g, v) {
    const { L, R, D, bt, layout, aw } = g;
    const shell = isShell(g);
    const pp = planParts(g);
    let o = '';
    const frameAttrs = shell ? woodFill : fill(C.fabricDark, C.fabricLine);
    for (const [x1, y1, x2, y2] of pp.backs) o += v.rect(x1, y1, x2, y2, frameAttrs, 1);
    for (const [x1, y1, x2, y2] of pp.cushions) o += v.rect(x1 + 0.3, y1, x2 - 0.3, y2, cushionFill, 1.5);
    // number seats as they read on paper: back row left to right, then down the returns
    const numbered = pp.seats
      .map(([x1, y1, x2, y2]) => ({ r: [x1, y1, x2, y2], cx: (v.X(x1) + v.X(x2)) / 2, cy: (v.Y(y1) + v.Y(y2)) / 2, row: y1 <= bt + 0.01 ? 0 : 1 }))
      .sort((a, b) => a.row - b.row || (a.row === 0 ? a.cx - b.cx : a.cx - b.cx || a.cy - b.cy));
    numbered.forEach(({ r: [x1, y1, x2, y2], cx, cy }, i) => {
      o += v.rect(x1 + 0.3, y1 + 0.2, x2 - 0.3, y2 - 0.3, cushionFill, 1.5);
      o += text(cx, cy + 4, String(i + 1), { size: 11, color: C.muted, weight: 600 });
    });
    for (const [x1, y1, x2, y2] of pp.arms) o += v.rect(x1, y1, x2, y2, shell ? woodFill : fabricFill, shell ? Math.min(3, (x2 - x1) / 2, (y2 - y1) / 2) : 1);

    const { xl, xr } = edges(v, L);
    o += dimH(v, 0, L, 0, -26, fmtFt(L), t('dOverallL'));
    // chain along the front of the main run
    const chainOff = (layout === 'straight' ? 0 : (R - D) * v.s) + 18;
    for (const [a, b] of frontChain(g)) o += dimH(v, a, b, D, chainOff, fmt(b - a), '', { size: 11 });

    // model x = 0 is the arm end, x = L the return / lounger side; pick the pixel direction that points outward
    const out0 = v.mirror ? 1 : -1, outL = -out0;
    if (layout === 'straight' || layout === 'L' || layout === 'lounger') {
      o += dimV(v, 0, D, 0, 16 * out0, fmt(D), '', { size: 11 });
    }
    if (layout === 'straight') o += dimV(v, bt, D, L, 16 * outL, fmt(g.sd), t('dSeatD'), { size: 11 });
    const retChain = () => {
      const ch = [[0, D], ...seatSpans(g).ret];
      if (g.nr === 0 && g.availRet > 1) ch.push([D, R - aw]);
      if (aw > 0) ch.push([R - aw, R]);
      return ch;
    };
    if (layout === 'L') {
      for (const [a, b] of retChain()) o += dimV(v, a, b, L, 16 * outL, fmt(b - a), '', { size: 10 });
      o += dimV(v, 0, R, L, 46 * outL, fmtFt(R), t('dReturn'), { size: 11 });
    }
    if (layout === 'lounger') o += dimV(v, 0, R, L, 18 * outL, fmtFt(R), t('dLounger'), { size: 11 });
    if (layout === 'U') {
      for (const [a, b] of retChain()) o += dimV(v, a, b, xr, 16, fmt(b - a), '', { size: 10 });
      o += dimV(v, 0, R, xr, 46, fmtFt(R), t('dReturn'), { size: 11 });
      o += dimV(v, 0, R, xl, -24, fmtFt(R), '', { size: 11 });
    }
    return o;
  },
};
