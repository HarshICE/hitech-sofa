// Sofa Designer app: form, live drawing, checks, saved projects, print and share.

import { newDesign, resolve, ARM_STYLES, DEPTH_PRESETS, DEFAULTS } from './model.js';
import { buildSheet, backThumb } from './sheet.js';
import { fmt, fmtFt, toFtIn, half } from './units.js';
import { t, setLang, getLang } from './i18n.js';
import { esc } from './svg.js';

const LS_CURRENT = 'hts-designer-current';
const LS_PROJECTS = 'hts-designer-projects';
const LS_LANG = 'hts-lang';

const $ = (s, el = document) => el.querySelector(s);

let state = loadCurrent();
// on a phone the full sheet is tiny, so start zoomed in (the sheet scrolls inside its frame)
let zoom = window.matchMedia('(max-width: 900px)').matches ? 2.5 : 1;

// ---------- storage ----------

function loadCurrent() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS_CURRENT));
    if (raw && raw.cfg) return { id: raw.id || null, cfg: { ...newDesign(), ...raw.cfg } };
  } catch { /* ignore broken storage */ }
  return { id: null, cfg: newDesign() };
}

function persistCurrent() {
  try { localStorage.setItem(LS_CURRENT, JSON.stringify(state)); } catch { /* quota: ignore for autosave */ }
}

const getProjects = () => {
  try { return JSON.parse(localStorage.getItem(LS_PROJECTS)) || []; } catch { return []; }
};

function saveProject() {
  const list = getProjects();
  const id = state.id || `p${Date.now().toString(36)}`;
  state.id = id;
  const entry = { id, name: state.cfg.client || state.cfg.site || 'Untitled', updated: new Date().toISOString(), cfg: state.cfg };
  const i = list.findIndex((p) => p.id === id);
  if (i >= 0) list[i] = entry; else list.unshift(entry);
  try {
    localStorage.setItem(LS_PROJECTS, JSON.stringify(list));
    persistCurrent();
    toast(t('saved'));
  } catch {
    toast('Storage full: remove some photos or old projects.');
  }
}

// ---------- small UI helpers ----------

function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast.tm);
  toast.tm = setTimeout(() => el.classList.remove('show'), 2200);
}

const icons = {
  straight: '<rect x="4" y="10" width="32" height="12" rx="2"/>',
  L: '<path d="M4 8h32v28h-12v-16h-20z"/>',
  lounger: '<rect x="4" y="8" width="32" height="12" rx="2"/><rect x="25" y="8" width="11" height="28" rx="2"/>',
  U: '<path d="M4 8h32v28h-11v-16h-10v16h-11z"/>',
};

const choice = (field, options, cfg, { small = false } = {}) => `
  <div class="chips${small ? ' chips--small' : ''}" role="radiogroup">
    ${options.map((o) => `<button type="button" class="chip${String(cfg[field]) === String(o.value) ? ' on' : ''}" data-choice="${field}" data-value="${o.value}" role="radio" aria-checked="${String(cfg[field]) === String(o.value)}">${o.icon ? `<svg viewBox="0 0 40 40" class="ico">${o.icon}</svg>` : ''}<span>${esc(o.label)}</span></button>`).join('')}
  </div>`;

const field = (label, inner, hint = '') => `<label class="field"><span class="lbl">${esc(label)}</span>${inner}${hint ? `<small class="hint">${esc(hint)}</small>` : ''}</label>`;

const inchInput = (name, cfg, { min = 0, max = 120, step = 0.5 } = {}) =>
  `<div class="inch"><input type="number" inputmode="decimal" data-num="${name}" value="${cfg[name]}" min="${min}" max="${max}" step="${step}"><span>in</span></div>`;

function ftInInput(name, value, readonly = false) {
  const { ft, inch } = toFtIn(value);
  const ro = readonly ? ' readonly tabindex="-1"' : '';
  return `<div class="ftin${readonly ? ' ro' : ''}" data-ftin="${name}">
    <input type="number" inputmode="numeric" class="ft" value="${ft}" min="0" max="40" step="1"${ro}><span>ft</span>
    <input type="number" inputmode="decimal" class="in" value="${inch}" min="0" max="11.5" step="0.5"${ro}><span>in</span>
  </div>`;
}

const seatOptions = (from, to) => [{ v: 'auto', l: t('auto') }, ...Array.from({ length: to - from + 1 }, (_, i) => ({ v: String(from + i), l: String(from + i) }))];
const select = (name, opts, cfg) => `<select data-sel="${name}">${opts.map((o) => `<option value="${o.v}"${String(cfg[name]) === o.v ? ' selected' : ''}>${esc(o.l)}</option>`).join('')}</select>`;

// ---------- form ----------

function renderForm() {
  const c = state.cfg;
  const g = resolve(c);
  const isL = c.layout === 'L', isU = c.layout === 'U', isLounger = c.layout === 'lounger';
  const bySeats = c.sizeBy === 'seats';
  const sec = (key, body, open = true) => `<details class="sec" ${open ? 'open' : ''}><summary>${esc(t(key))}</summary><div class="sec-body">${body}</div></details>`;

  const client = `
    ${field(t('clientName'), `<input type="text" data-text="client" value="${esc(c.client)}" autocomplete="off">`)}
    ${field(t('site'), `<input type="text" data-text="site" value="${esc(c.site)}" autocomplete="off">`)}
    ${field(t('notes'), `<textarea data-text="notes" rows="2">${esc(c.notes)}</textarea>`)}
    <div class="field"><span class="lbl">${esc(t('photos'))}</span>
      <div class="photos">
        ${(c.photos || []).map((p, i) => `<div class="ph"><img src="${p}" alt=""><button type="button" data-delphoto="${i}" aria-label="${esc(t('del'))}">×</button></div>`).join('')}
        <label class="ph add"><input type="file" accept="image/*" multiple id="photoInput" hidden><span>+ ${esc(t('addPhotos'))}</span></label>
      </div>
      <small class="hint">${esc(t('photosHint'))}</small>
    </div>`;

  const layout = `
    ${choice('layout', ['straight', 'L', 'lounger', 'U'].map((v) => ({ value: v, label: t(`layout_${v}`), icon: icons[v] })), c)}
    ${isL || isLounger ? field(t('returnSide'), choice('side', [{ value: 'left', label: t('side_left') }, { value: 'right', label: t('side_right') }], c, { small: true })) : ''}`;

  const size = `
    ${field(t('sizeBy'), choice('sizeBy', [{ value: 'length', label: t('sizeBy_length') }, { value: 'seats', label: t('sizeBy_seats') }], c, { small: true }))}
    ${field(t('mainLength'), ftInInput('L', bySeats ? g.L : c.L, bySeats), bySeats ? '' : t('lengthHint'))}
    ${isL || isU ? field(t('returnLength'), ftInInput('R', bySeats ? g.R : c.R, bySeats), bySeats ? '' : t('returnHint')) : ''}
    ${isLounger ? field(t('loungerLength'), ftInInput('R', c.R)) : ''}
    <div class="row2">
      ${field(t('mainSeats'), select('mainSeats', seatOptions(isU ? 0 : 1, 6), c))}
      ${isL || isU ? field(t('returnSeats'), select('returnSeats', seatOptions(0, 4), c)) : ''}
    </div>
    <div class="row2">
      ${field(t('seatWTarget'), inchInput('seatW', c, { min: 16, max: 36 }))}
      ${isLounger ? field(t('loungerW'), inchInput('loungerW', c, { min: 22, max: 48 })) : ''}
    </div>`;

  const comfort = `
    ${choice('depthPreset', Object.keys(DEPTH_PRESETS).map((v) => ({ value: v, label: `${t(`depth_${v}`)} ${DEPTH_PRESETS[v]}"` })), c, { small: true })}
    <div class="row3">
      ${field(t('seatDepth'), inchInput('seatDepth', c, { min: 16, max: 36 }))}
      ${field(t('seatH'), inchInput('seatH', c, { min: 12, max: 24 }))}
      ${field(t('overallH'), inchInput('overallH', c, { min: 24, max: 48 }))}
    </div>`;

  const style = `
    ${field(t('armStyle'), choice('armStyle', Object.keys(ARM_STYLES).map((v) => ({ value: v, label: t(`arm_${v}`) })), c, { small: true }))}
    ${c.armStyle !== 'none' ? `<div class="row2">${field(t('armW'), inchInput('armW', c, { min: 2, max: 16 }))}${field(t('armH'), inchInput('armH', c, { min: 14, max: 40 }))}</div>` : ''}
    ${field(t('backStyle'), choice('backStyle', ['loose', 'tight', 'channel'].map((v) => ({ value: v, label: t(`back_${v}`) })), c, { small: true }))}
    ${field(t('backCushion'), inchInput('backCushion', c, { min: 1, max: 10 }))}
    ${field(t('legStyle'), choice('legStyle', ['tapered', 'block', 'metal', 'plinth'].map((v) => ({ value: v, label: t(`leg_${v}`) })), c, { small: true }))}
    ${field(t('legH'), inchInput('legH', c, { min: 0, max: 12 }))}`;

  const finishes = ['plain', 'channel', 'woodband', 'shell'];
  const backDesign = `
    <p class="hint">${esc(t('backFinishHint'))}</p>
    <div class="finishes">
      ${finishes.map((f) => `<button type="button" class="finish${c.backFinish === f ? ' on' : ''}" data-choice="backFinish" data-value="${f}">
        ${backThumb(resolve({ ...c, backFinish: f }))}<span>${esc(t(`finish_${f}`))}</span></button>`).join('')}
    </div>`;

  const foam = `
    <div class="row2">
      ${field(t('seatFoam'), inchInput('seatFoam', c, { min: 2, max: 10 }))}
      ${field(t('baseFrame'), `<output class="calc" id="frameOut">${fmt(g.frame)}</output>`)}
    </div>`;

  $('#form').innerHTML =
    sec('secClient', client, !c.client) +
    sec('secLayout', layout) +
    sec('secSize', size) +
    sec('secComfort', comfort) +
    sec('secStyle', style) +
    sec('secBack', backDesign) +
    sec('secFoam', foam, false);
}

// ---------- outputs ----------

const fmtVars = (vars) => Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, ['n', 'n2'].includes(k) ? v : fmt(v)]));

function renderOutputs() {
  const g = resolve(state.cfg);
  const sizeTxt = g.layout === 'straight' ? fmtFt(g.L) : `${fmtFt(g.L)} × ${fmtFt(g.R)}`;
  const seatW = [g.nm ? fmt(g.swMain) : '', g.nr ? fmt(g.swRet) : ''].filter(Boolean).join(' / ') || '–';
  $('#summary').innerHTML = [
    [t('sumSize'), sizeTxt],
    [t('sumDepth'), `${fmt(g.D)} · H ${fmt(g.H)}`],
    [t('sumSeats'), t('persons', { n: g.capacity })],
    [t('sumSeatW'), seatW],
  ].map(([k, v]) => `<div class="card"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('');

  $('#checks').innerHTML = g.warnings.length
    ? `<ul>${g.warnings.map((w) => `<li class="${w.level}">${esc(t(w.key, fmtVars(w.vars)))}</li>`).join('')}</ul>`
    : `<p class="ok">✓ ${esc(t('allGood'))}</p>`;

  const { svg } = buildSheet(g);
  $('#sheet').innerHTML = svg;
  $('#sheet').style.width = `${zoom * 100}%`;

  // live-computed form values
  const fo = $('#frameOut');
  if (fo) fo.textContent = fmt(g.frame);
  if (state.cfg.sizeBy === 'seats') {
    for (const [name, val] of [['L', g.L], ['R', g.R]]) {
      const box = $(`.ftin[data-ftin="${name}"].ro`);
      if (!box) continue;
      const { ft, inch } = toFtIn(val);
      box.querySelector('.ft').value = ft;
      box.querySelector('.in').value = inch;
    }
  }
  persistCurrent();
}

function renderAll() {
  document.documentElement.lang = getLang();
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); el.setAttribute('aria-label', t(el.dataset.i18nTitle)); });
  $('#langBtn').textContent = getLang() === 'en' ? 'हिंदी' : 'English';
  renderForm();
  renderOutputs();
}

// ---------- events ----------

function applyChoice(name, value) {
  const c = state.cfg;
  c[name] = value;
  if (name === 'armStyle') Object.assign(c, { armW: ARM_STYLES[value].w || c.armW, armH: ARM_STYLES[value].h || c.armH });
  if (name === 'armStyle' && value === 'shell' && c.backFinish === 'plain') c.backFinish = 'shell';
  if (name === 'depthPreset') c.seatDepth = DEPTH_PRESETS[value];
  if (name === 'backStyle') c.backCushion = value === 'loose' ? 5 : 3;
  if (name === 'legStyle') c.legH = value === 'plinth' ? 3 : (c.legH < 4 ? 6 : c.legH);
  if (name === 'layout') {
    if (value === 'lounger' && (c.R < 54 || c.R > 78)) c.R = 66;
    if ((value === 'L' || value === 'U') && c.R < 60) c.R = 72;
    if (value !== 'straight' && c.L < 84) c.L = 96;
  }
  if (name === 'sizeBy' && value === 'length') {
    // keep the sizes the seats produced, so switching back does not jump
    const g = resolve({ ...c, sizeBy: 'seats' });
    c.L = half(g.L);
    if (c.layout !== 'lounger' && c.layout !== 'straight') c.R = half(g.R);
  }
  if (name === 'sizeBy' && value === 'seats') {
    const g = resolve({ ...c, sizeBy: 'length' });
    if (c.mainSeats === 'auto') c.mainSeats = String(g.nm);
    if (c.returnSeats === 'auto' && g.hasReturn) c.returnSeats = String(g.nr);
  }
  renderForm();
  renderOutputs();
}

function bindEvents() {
  const form = $('#form');

  form.addEventListener('click', (e) => {
    const b = e.target.closest('[data-choice]');
    if (b) { applyChoice(b.dataset.choice, b.dataset.value); return; }
    const del = e.target.closest('[data-delphoto]');
    if (del) {
      state.cfg.photos.splice(Number(del.dataset.delphoto), 1);
      renderForm();
      renderOutputs();
    }
  });

  form.addEventListener('input', (e) => {
    const el = e.target;
    const c = state.cfg;
    if (el.dataset.text) c[el.dataset.text] = el.value;
    else if (el.dataset.num) {
      const v = parseFloat(el.value);
      if (!Number.isFinite(v)) return;
      c[el.dataset.num] = v;
      if (el.dataset.num === 'seatDepth') c.depthPreset = Object.keys(DEPTH_PRESETS).find((k) => DEPTH_PRESETS[k] === v) || 'custom';
    } else if (el.closest('.ftin')) {
      const box = el.closest('.ftin');
      if (box.classList.contains('ro')) return;
      const ft = parseFloat(box.querySelector('.ft').value) || 0;
      const inch = parseFloat(box.querySelector('.in').value) || 0;
      c[box.dataset.ftin] = ft * 12 + inch;
    } else return;
    renderOutputs();
  });

  form.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.sel) {
      state.cfg[el.dataset.sel] = el.value;
      renderForm();
      renderOutputs();
    } else if (el.closest('.ftin') && !el.closest('.ro')) {
      // normalise e.g. 6 ft 14 in -> 7 ft 2 in
      renderForm();
    } else if (el.id === 'photoInput') {
      addPhotos([...el.files]);
    }
  });

  $('#langBtn').addEventListener('click', () => {
    setLang(getLang() === 'en' ? 'hi' : 'en');
    localStorage.setItem(LS_LANG, getLang());
    renderAll();
  });

  $('#saveBtn').addEventListener('click', saveProject);
  $('#newBtn').addEventListener('click', () => {
    if (!confirm(t('confirmNew'))) return;
    state = { id: null, cfg: newDesign() };
    renderAll();
  });
  $('#projectsBtn').addEventListener('click', openProjects);
  $('#printBtn').addEventListener('click', () => window.print());
  $('#shareBtn').addEventListener('click', shareImage);

  $('#zoomIn').addEventListener('click', () => setZoom(zoom * 1.25));
  $('#zoomOut').addEventListener('click', () => setZoom(zoom / 1.25));
  $('#zoomFit').addEventListener('click', () => setZoom(1));

  document.querySelectorAll('.tabs [data-tab]').forEach((b) => b.addEventListener('click', () => {
    document.body.dataset.tab = b.dataset.tab;
    document.querySelectorAll('.tabs [data-tab]').forEach((x) => x.classList.toggle('on', x === b));
    window.scrollTo({ top: 0 });
  }));
}

function setZoom(z) {
  zoom = Math.min(4, Math.max(1, z));
  $('#sheet').style.width = `${zoom * 100}%`;
}

// ---------- photos ----------

function downscale(file, max = 900) {
  return new Promise((res, rej) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * k);
      cv.height = Math.round(img.height * k);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      res(cv.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('bad image')); };
    img.src = url;
  });
}

async function addPhotos(files) {
  for (const f of files.slice(0, 6)) {
    try { state.cfg.photos.push(await downscale(f)); } catch { /* skip unreadable file */ }
  }
  state.cfg.photos = state.cfg.photos.slice(-6);
  renderForm();
  renderOutputs();
}

// ---------- projects dialog ----------

function openProjects() {
  const dlg = $('#projectsDlg');
  const list = getProjects();
  const body = list.length
    ? `<ul class="plist">${list.map((p) => `<li>
        <div><b>${esc(p.name)}</b><small>${esc(t(`layout_${p.cfg.layout}`))} · ${esc(fmtFt(resolve(p.cfg).L))} · ${esc(p.updated.slice(0, 10))}</small></div>
        <button type="button" class="btn" data-open="${p.id}">${esc(t('open'))}</button>
        <button type="button" class="btn ghost" data-delp="${p.id}">${esc(t('del'))}</button></li>`).join('')}</ul>`
    : `<p class="hint">${esc(t('noProjects'))}</p>`;
  $('#projectsBody').innerHTML = body;
  dlg.showModal();
}

function bindProjectsDialog() {
  const dlg = $('#projectsDlg');
  dlg.addEventListener('click', (e) => {
    const open = e.target.closest('[data-open]');
    const del = e.target.closest('[data-delp]');
    if (open) {
      const p = getProjects().find((x) => x.id === open.dataset.open);
      if (p) { state = { id: p.id, cfg: { ...newDesign(), ...p.cfg } }; dlg.close(); renderAll(); }
    } else if (del) {
      if (!confirm(t('confirmDel'))) return;
      localStorage.setItem(LS_PROJECTS, JSON.stringify(getProjects().filter((x) => x.id !== del.dataset.delp)));
      if (state.id === del.dataset.delp) state.id = null;
      openProjects();
    } else if (e.target === dlg || e.target.closest('[data-close]')) {
      dlg.close();
    }
  });
}

// ---------- image export / share ----------

async function sheetPng() {
  const g = resolve(state.cfg);
  const { svg, width, height } = buildSheet(g);
  const scale = 2;
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
  const cv = document.createElement('canvas');
  cv.width = width * scale;
  cv.height = height * scale;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.drawImage(img, 0, 0, cv.width, cv.height);
  URL.revokeObjectURL(url);
  return new Promise((res) => cv.toBlob(res, 'image/png'));
}

async function shareImage() {
  try {
    const blob = await sheetPng();
    const name = `${(state.cfg.client || 'sofa').replace(/[^\wऀ-ॿ-]+/g, '_')}-${state.cfg.date || 'drawing'}.png`;
    const file = new File([blob], name, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: name });
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  } catch (err) {
    if (err && err.name === 'AbortError') return; // user closed the share sheet
    toast('Could not create the image.');
  }
}

// ---------- start ----------

setLang(localStorage.getItem(LS_LANG) || 'en');
if (!state.cfg.date) state.cfg.date = DEFAULTS.date || new Date().toISOString().slice(0, 10);
bindEvents();
bindProjectsDialog();
renderAll();
