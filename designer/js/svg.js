// Small SVG toolkit. Drawings are built in model inches and mapped to sheet pixels by a View.

export const C = {
  ink: '#2b2622',
  line: '#5c5148',
  dim: '#2b2622',
  fabric: '#ece3d3',
  fabricDark: '#d9ccb6',
  fabricLine: '#9b8b74',
  wood: '#c98f55',
  woodDark: '#9c6a39',
  foamSeat: '#f6e49a',
  foamBack: '#c5d3ad',
  ply: '#e2c49b',
  metal: '#4a4744',
  plinth: '#3d3632',
  sheetLine: '#b9b0a3',
  muted: '#7a7168',
};

export const FONT = "Manrope, 'Segoe UI', 'Noto Sans Devanagari', 'Nirmala UI', Arial, sans-serif";

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

const n = (v) => Math.round(v * 100) / 100;

/**
 * Maps model coordinates (inches) to sheet pixels.
 * x grows right (mirrored when `mirror`), v is height in elevations (up) or depth in plan (down).
 */
export class View {
  constructor({ ox, oy, s, W, Vmax, mirror = false, down = false }) {
    Object.assign(this, { ox, oy, s, W, Vmax, mirror, down });
  }
  X(x) { return n(this.ox + this.s * (this.mirror ? this.W - x : x)); }
  Y(v) { return n(this.down ? this.oy + this.s * v : this.oy + this.s * (this.Vmax - v)); }
  /** Path builder in model coordinates. */
  path() { return new Path(this); }
  rect(x1, v1, x2, v2, attrs = '', r = 0) {
    const a = this.X(x1), b = this.X(x2), c = this.Y(v1), d = this.Y(v2);
    const x = Math.min(a, b), y = Math.min(c, d), w = Math.abs(a - b), h = Math.abs(c - d);
    const rr = r ? ` rx="${n(Math.min(r * this.s, w / 2, h / 2))}"` : '';
    return `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${rr} ${attrs}/>`;
  }
  line(x1, v1, x2, v2, attrs = '') {
    return `<line x1="${this.X(x1)}" y1="${this.Y(v1)}" x2="${this.X(x2)}" y2="${this.Y(v2)}" ${attrs}/>`;
  }
}

class Path {
  constructor(view) { this.v = view; this.d = ''; }
  p(x, y) { return `${this.v.X(x)},${this.v.Y(y)}`; }
  M(x, y) { this.d += `M${this.p(x, y)}`; return this; }
  L(x, y) { this.d += `L${this.p(x, y)}`; return this; }
  Q(cx, cy, x, y) { this.d += `Q${this.p(cx, cy)} ${this.p(x, y)}`; return this; }
  C(c1x, c1y, c2x, c2y, x, y) { this.d += `C${this.p(c1x, c1y)} ${this.p(c2x, c2y)} ${this.p(x, y)}`; return this; }
  Z() { this.d += 'Z'; return this; }
  svg(attrs = '') { return `<path d="${this.d}" ${attrs}/>`; }
}

/** Fill + stroke attribute helper. */
export const fill = (f, stroke = C.line, w = 1) => `fill="${f}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"`;

export const text = (x, y, s, { size = 12, anchor = 'middle', weight = 500, color = C.ink, rotate = 0, italic = false } = {}) => {
  const tr = rotate ? ` transform="rotate(${rotate} ${n(x)} ${n(y)})"` : '';
  const it = italic ? ' font-style="italic"' : '';
  return `<text x="${n(x)}" y="${n(y)}" font-size="${size}" text-anchor="${anchor}" font-weight="${weight}" fill="${color}"${it}${tr}>${esc(s)}</text>`;
};

export const DEFS = `<defs>
  <marker id="arr" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
    <path d="M0,1.5 L10,5 L0,8.5 z" fill="${C.dim}"/>
  </marker>
  <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <rect width="6" height="6" fill="${C.ply}"/><line x1="0" y1="0" x2="0" y2="6" stroke="${C.woodDark}" stroke-width="0.9" opacity="0.55"/>
  </pattern>
</defs>`;

/**
 * Horizontal dimension between model x1..x2, drawn `off` px away from model height `v` (negative = above in elevations).
 */
export function dimH(view, x1, x2, v, off, label, sub = '', { ext = true, size = 12 } = {}) {
  const a = view.X(x1), b = view.X(x2);
  const yObj = view.Y(v);
  const y = yObj + off;
  const lo = Math.min(a, b), hi = Math.max(a, b);
  let out = '';
  if (ext) {
    const dir = Math.sign(off) || -1;
    out += `<line x1="${lo}" y1="${n(yObj + dir * 3)}" x2="${lo}" y2="${n(y + dir * 4)}" stroke="${C.dim}" stroke-width="0.6"/>`;
    out += `<line x1="${hi}" y1="${n(yObj + dir * 3)}" x2="${hi}" y2="${n(y + dir * 4)}" stroke="${C.dim}" stroke-width="0.6"/>`;
  }
  if (hi - lo < 4) return out;
  out += `<line x1="${lo}" y1="${n(y)}" x2="${hi}" y2="${n(y)}" stroke="${C.dim}" stroke-width="0.8" marker-start="url(#arr)" marker-end="url(#arr)"/>`;
  const mid = (lo + hi) / 2;
  const tw = label.length * size * 0.58;
  const subW = sub ? (sub.length + 3) * (size - 3) * 0.55 : 0;
  const sz = tw + 4 > hi - lo ? size - 1 : size;
  const subT = sub && tw + subW + 8 < hi - lo
    ? `<tspan font-size="${size - 3}" font-weight="500" fill="${C.muted}"> (${esc(sub)})</tspan>`
    : '';
  out += `<text x="${n(mid)}" y="${n(y - 4)}" font-size="${sz}" text-anchor="middle" font-weight="700" fill="${C.ink}">${esc(label)}${subT}</text>`;
  return out;
}

/** Vertical dimension between model heights v1..v2 at model x, drawn `off` px left (negative) or right (positive). */
export function dimV(view, v1, v2, x, off, label, sub = '', { size = 12 } = {}) {
  const xObj = view.X(x);
  const xl = xObj + off;
  const a = view.Y(v1), b = view.Y(v2);
  const lo = Math.min(a, b), hi = Math.max(a, b);
  const dir = Math.sign(off) || -1;
  let out = '';
  out += `<line x1="${n(xObj + dir * 3)}" y1="${lo}" x2="${n(xl + dir * 4)}" y2="${lo}" stroke="${C.dim}" stroke-width="0.6"/>`;
  out += `<line x1="${n(xObj + dir * 3)}" y1="${hi}" x2="${n(xl + dir * 4)}" y2="${hi}" stroke="${C.dim}" stroke-width="0.6"/>`;
  if (hi - lo < 4) return out;
  out += `<line x1="${n(xl)}" y1="${lo}" x2="${n(xl)}" y2="${hi}" stroke="${C.dim}" stroke-width="0.8" marker-start="url(#arr)" marker-end="url(#arr)"/>`;
  const mid = (lo + hi) / 2;
  out += text(xl - 4, mid, label, { size, weight: 700, rotate: -90 });
  if (sub && hi - lo > sub.length * (size - 3) * 0.6 + 6) out += text(xl + size - 2, mid, `(${sub})`, { size: size - 3, color: C.muted, rotate: -90 });
  return out;
}
