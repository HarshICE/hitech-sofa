// Composes the full shop-drawing sheet (one SVG) from the views, tables and title block.

import { C, FONT, DEFS, View, text, esc } from './svg.js';
import { fmt, fmtFt } from './units.js';
import { BACK_SUPPORT } from './model.js';
import * as V from './views.js';
import { t } from './i18n.js';

const W = 1600;
const TITLE_H = 28; // per-box title strip

function box(x, y, w, h, title) {
  let o = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" stroke="${C.sheetLine}" stroke-width="1"/>`;
  if (title) o += text(x + w / 2, y + 19, title, { size: 13, weight: 800 });
  return o;
}

function fitScale(view, g, b) {
  const sz = view.size(g);
  return Math.min((b.w - sz.padL - sz.padR) / sz.w, (b.h - TITLE_H - sz.padT - sz.padB) / sz.h);
}

function placeView(view, g, b, s) {
  const sz = view.size(g);
  const innerW = b.w - sz.padL - sz.padR;
  const innerH = b.h - TITLE_H - sz.padT - sz.padB;
  const ox = b.x + sz.padL + (innerW - sz.w * s) / 2;
  const oy = b.y + TITLE_H + sz.padT + (innerH - sz.h * s) / 2;
  const v = new View({ ox, oy, s, W: sz.w, Vmax: sz.h, mirror: view.mirror(g), down: view === V.plan });
  return box(b.x, b.y, b.w, b.h, view.title(g)) + `<g>${view.draw(g, v)}</g>`;
}

function rows(x, y, list, { labelW = 128, size = 11.5, gap = 16, w = 300 } = {}) {
  let o = '';
  list.forEach(([k, val], i) => {
    const yy = y + i * gap;
    o += text(x, yy, k, { size, anchor: 'start', color: C.muted, weight: 600 });
    o += text(x + labelW, yy, val, { size, anchor: 'start', weight: 600 });
    if (i < list.length - 1) o += `<line x1="${x}" y1="${yy + 5}" x2="${x + w}" y2="${yy + 5}" stroke="#eee8df" stroke-width="0.8"/>`;
  });
  return o;
}

function specs(g) {
  const c = g.cfg;
  const sideTxt = t(g.side === 'right' ? 'sideR' : 'sideL');
  const layoutTxt = t(`layout_${g.layout}`) + (g.layout === 'L' || g.layout === 'lounger' ? ` · ${t('returnOnSide', { side: sideTxt })}` : '');
  const size = g.layout === 'straight'
    ? `${fmtFt(g.L)} × ${fmt(g.D)} × ${fmt(g.H)}`
    : `${fmtFt(g.L)} × ${fmtFt(g.R)} · D ${fmt(g.D)} · H ${fmt(g.H)}`;
  const seatW = [g.nm ? fmt(g.swMain) : '', g.nr ? fmt(g.swRet) : ''].filter(Boolean).join(' / ') || '–';
  return [
    [t('specLayout'), layoutTxt],
    [t('specSize'), size],
    [t('specSeatH'), fmt(g.sh)],
    [t('specSeatD'), fmt(g.sd)],
    [t('specSeatW'), seatW],
    [t('specArms'), t(`arm_${c.armStyle}`) + (g.aw > 0 ? ` · ${fmt(g.aw)} W · ${fmt(g.ah)} H` : '')],
    [t('specBack'), `${t(`back_${c.backStyle}`)} · ${fmt(g.H - g.sh)}`],
    [t('specFinish'), t(`finish_${c.backFinish}`)],
    [t('specLegs'), `${t(`leg_${c.legStyle}`)} · ${fmt(g.lh)}`],
    [t('specSeatFoam'), fmt(g.sf)],
    [t('specBackFoam'), `${fmt(g.bf)} + ${fmt(BACK_SUPPORT)}`],
    [t('specFrame'), fmt(g.frame)],
  ];
}

export function schedule(g) {
  const r = [];
  const main = g.nm ? t('seatsOf', { n: g.nm, w: fmt(g.swMain) }) : (g.availMain > 1 ? t('seatsNone', { w: fmt(g.availMain) }) : '–');
  r.push([t('sMain'), main]);
  const ret = g.nr ? t('seatsOf', { n: g.nr, w: fmt(g.swRet) }) : (g.availRet > 1 ? t('seatsNone', { w: fmt(g.availRet) }) : '–');
  if (g.layout === 'L') {
    r.push([t('sCorner'), `1 × ${fmt(g.sd)} × ${fmt(g.sd)}`]);
    r.push([t('sReturn'), ret]);
  }
  if (g.layout === 'U') {
    r.push([t('sCorner'), `2 × ${fmt(g.sd)} × ${fmt(g.sd)}`]);
    r.push([t('sReturn'), `2 × (${ret})`]);
  }
  if (g.layout === 'lounger') r.push([t('sLounger'), `${fmt(g.lw - g.aw)} × ${fmt(g.R - g.bt)}`]);
  r.push([t('sTotal'), t('persons', { n: g.capacity })]);
  return r;
}

function legend(x, y) {
  const items = [[C.wood, t('mWood')], [C.fabric, t('mFabric')], [C.foamSeat, t('mFoamSeat')], [C.foamBack, t('mFoamBack')], ['url(#hatch)', t('mPly')]];
  return items.map(([f, label], i) => {
    const yy = y + i * 20;
    return `<rect x="${x}" y="${yy - 11}" width="16" height="14" rx="3" fill="${f}" stroke="${C.line}" stroke-width="0.7"/>` + text(x + 24, yy, label, { size: 11, anchor: 'start' });
  }).join('');
}

function photoBox(b, photos) {
  let o = box(b.x, b.y, b.w, b.h, t('vRef'));
  const list = (photos || []).slice(0, 3);
  if (!list.length) return o + text(b.x + b.w / 2, b.y + b.h / 2 + 10, '–', { size: 18, color: C.muted });
  const pad = 10, gap = 8;
  const w = (b.w - 2 * pad - gap * (list.length - 1)) / list.length;
  const h = b.h - TITLE_H - pad - 4;
  list.forEach((src, i) => {
    o += `<image href="${esc(src)}" x="${b.x + pad + i * (w + gap)}" y="${b.y + TITLE_H + 2}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/>`;
  });
  return o;
}

function titleBlock(b, g) {
  const c = g.cfg;
  const dwg = `HTS-${(c.date || '').replace(/-/g, '').slice(2) || '000000'}`;
  let o = box(b.x, b.y, b.w, b.h, '');
  const cells = [[t('tProject'), c.client || '—'], [t('tSite'), c.site || '—'], [t('tDate'), c.date || '—'], [t('tScale'), 'NTS'], [t('tDwg'), dwg]];
  const cw = b.w / 2, ch = (b.h - 54) / 3;
  cells.forEach(([k, val], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = b.x + col * cw, y = b.y + row * ch;
    o += `<rect x="${x}" y="${y}" width="${i === 4 ? b.w : cw}" height="${ch}" fill="none" stroke="${C.sheetLine}" stroke-width="0.8"/>`;
    o += text(x + 10, y + 16, k, { size: 9.5, anchor: 'start', color: C.muted, weight: 700 });
    o += text(x + 10, y + 36, String(val).slice(0, 34), { size: 13.5, anchor: 'start', weight: 800 });
  });
  o += `<rect x="${b.x}" y="${b.y + b.h - 54}" width="${b.w}" height="54" fill="${C.ink}"/>`;
  o += text(b.x + b.w / 2, b.y + b.h - 31, t('sheetTitle'), { size: 14, weight: 800, color: '#fff' });
  o += text(b.x + b.w / 2, b.y + b.h - 13, `${t('tBy')} · +91 93748 90120`, { size: 10.5, weight: 600, color: '#e9ad16' });
  return o;
}

/** Build the full sheet SVG. Returns { svg, width, height }. */
export function buildSheet(g) {
  const hasR3 = g.layout === 'L' || g.layout === 'lounger';
  const y1 = 0, h1 = 340;
  const y2 = y1 + h1, h2 = 350;
  const y3 = y2 + h2, h3 = hasR3 ? 320 : 0;
  const y4 = y3 + h3, h4 = 262;
  const H = y4 + h4;

  const B = {
    front: { x: 0, y: y1, w: 800, h: h1 },
    back: { x: 800, y: y1, w: 800, h: h1 },
    plan: { x: 0, y: y2, w: 620, h: h2 },
    side: { x: 620, y: y2, w: 460, h: h2 },
    section: { x: 1080, y: y2, w: 520, h: h2 },
    returnSide: { x: 0, y: y3, w: 1000, h: h3 },
    photoR3: { x: 1000, y: y3, w: 600, h: h3 },
  };

  // one scale for every elevation so the views compare honestly; the plan fits its own box
  const elev = [[V.front, B.front], [V.back, B.back], [V.side, B.side], [V.section, B.section]];
  if (hasR3) elev.push([V.returnSide, B.returnSide]);
  const s = Math.min(...elev.map(([view, b]) => fitScale(view, g, b)));
  const sPlan = fitScale(V.plan, g, B.plan);

  let o = '';
  o += placeView(V.front, g, B.front, s);
  o += placeView(V.back, g, B.back, s);
  o += placeView(V.plan, g, B.plan, sPlan);
  o += placeView(V.side, g, B.side, s);
  o += placeView(V.section, g, B.section, s);
  if (hasR3) {
    o += placeView(V.returnSide, g, B.returnSide, s);
    o += photoBox(B.photoR3, g.cfg.photos);
  }

  // bottom row
  const cols = hasR3
    ? { specs: [0, 560], sched: [560, 840], legend: [840, 1080], title: [1080, 1600] }
    : { specs: [0, 520], sched: [520, 780], legend: [780, 1000], photo: [1000, 1200], title: [1200, 1600] };
  const bx = (k) => ({ x: cols[k][0], y: y4, w: cols[k][1] - cols[k][0], h: h4 });

  const bs = bx('specs');
  o += box(bs.x, bs.y, bs.w, bs.h, t('vSpecs'));
  o += rows(bs.x + 16, bs.y + 48, specs(g), { w: bs.w - 32, gap: 17.5, labelW: 120 });

  const bsc = bx('sched');
  o += box(bsc.x, bsc.y, bsc.w, bsc.h, t('vSchedule'));
  o += rows(bsc.x + 14, bsc.y + 52, schedule(g), { w: bsc.w - 28, gap: 26, labelW: 92, size: 12 });

  const bl = bx('legend');
  o += box(bl.x, bl.y, bl.w, bl.h, t('vLegend'));
  o += legend(bl.x + 16, bl.y + 52);
  o += text(bl.x + 16, bl.y + 172, t('vNotes'), { size: 11, anchor: 'start', weight: 800 });
  ['note1', 'note2', 'note3', 'note4'].forEach((k, i) => {
    o += text(bl.x + 16, bl.y + 190 + i * 16, `• ${t(k)}`, { size: 10, anchor: 'start', color: C.line });
  });

  if (cols.photo) o += photoBox(bx('photo'), g.cfg.photos);
  o += titleBlock(bx('title'), g);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 ${W + 2} ${H + 2}" width="${W + 2}" height="${H + 2}" font-family="${FONT}">
${DEFS}<rect x="-1" y="-1" width="${W + 2}" height="${H + 2}" fill="#fff"/>${o}
<rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="${C.ink}" stroke-width="2"/></svg>`;
  return { svg, width: W + 2, height: H + 2 };
}

/** A small stand-alone back view, used for the finish picker thumbnails. */
export function backThumb(g) {
  const sz = V.back.size(g);
  const w = 220, h = 110;
  const s = Math.min((w - 16) / sz.w, (h - 16) / sz.h);
  const v = new View({ ox: (w - sz.w * s) / 2, oy: (h - sz.h * s) / 2, s, W: sz.w, Vmax: sz.h, mirror: V.back.mirror(g) });
  // draw without dimensions: temporarily render and strip nothing — dimensions are small at this size, so draw parts only
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" font-family="${FONT}">${DEFS}${V.back.drawBody(g, v)}</svg>`;
}
