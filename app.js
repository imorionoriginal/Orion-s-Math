'use strict';
/* OrionsMath — minimalist mental arithmetic trainer (offline PWA). */

const VERSION = '1.0.0';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sec = (ms, d = 2) => (ms / 1000).toFixed(d);
const avg = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);
const median = (a) => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const fmtClock = (ms) => {
  const t = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};
const fmtElapsed = (ms) => {
  const t = Math.max(0, ms / 1000);
  return t < 60 ? t.toFixed(1) : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
};

/* ---------- Constants ---------- */
const OPS = {
  add: { sym: '+', name: 'Toplama' },
  sub: { sym: '−', name: 'Çıkarma' },
  mul: { sym: '×', name: 'Çarpma' },
  div: { sym: '÷', name: 'Bölme' },
};
const OP_KEYS = ['add', 'sub', 'mul', 'div'];

const MODES = {
  timed:    { name: 'Klasik',      desc: 'Süre bitene kadar en çok doğru', param: 'duration',   unit: 'sn',  options: [30, 60, 120, 180, 300], lower: false, scoreLabel: 'doğru' },
  sprint:   { name: 'Sprint',      desc: 'N soruyu en kısa sürede çöz',    param: 'sprintCount', unit: 'soru', options: [10, 20, 30, 50, 100], lower: true,  scoreLabel: 'saniye' },
  survival: { name: 'Hayatta Kal', desc: 'Doğru +süre, hata −süre',        param: 'survivalStart', unit: 'sn', options: [10, 20, 30, 60],    lower: false, scoreLabel: 'doğru' },
  zen:      { name: 'Zen',         desc: 'Süre yok, baskı yok, pratik',     param: null,          unit: '',    options: [],                  lower: false, scoreLabel: 'doğru' },
  drill:    { name: 'Zayıf Noktalar', desc: 'En yavaş ve hatalı soruların', param: 'drillCount', unit: 'soru', options: [10, 20, 40],         lower: true,  scoreLabel: 'saniye' },
};

const BUILTIN_PRESETS = [
  { id: 'std',  name: 'Standart (2–100 · 2–12)', ops: { add: { on: true, a: [2, 100], b: [2, 100] }, sub: { on: true }, mul: { on: true, a: [2, 12], b: [2, 100] }, div: { on: true } } },
  { id: 'easy', name: 'Kolay (2–50 · 2–10)',     ops: { add: { on: true, a: [2, 50], b: [2, 50] },   sub: { on: true }, mul: { on: true, a: [2, 10], b: [2, 10] },  div: { on: true } } },
  { id: 'tt',   name: 'Çarpım tablosu (2–12)',  ops: { add: { on: false, a: [2, 100], b: [2, 100] }, sub: { on: false }, mul: { on: true, a: [2, 12], b: [2, 12] }, div: { on: true } } },
  { id: 'as',   name: 'Toplama & çıkarma',      ops: { add: { on: true, a: [2, 100], b: [2, 100] }, sub: { on: true }, mul: { on: false, a: [2, 12], b: [2, 100] }, div: { on: false } } },
  { id: 'hard', name: 'Zor (10–999 · 2–20)',    ops: { add: { on: true, a: [10, 999], b: [10, 999] }, sub: { on: true }, mul: { on: true, a: [2, 20], b: [10, 200] }, div: { on: true } } },
];

const ACCENTS = [
  { id: 'white', c: '#f2f2f2', ink: '#000' },
  { id: 'mint',  c: '#7cf2c4', ink: '#03140d' },
  { id: 'sky',   c: '#7cc4ff', ink: '#021220' },
  { id: 'amber', c: '#ffc56b', ink: '#1d1100' },
  { id: 'rose',  c: '#ff8fab', ink: '#22030c' },
  { id: 'violet',c: '#b89cff', ink: '#0f0524' },
];

const DEFAULT_SETTINGS = {
  mode: 'timed',
  duration: 120, sprintCount: 30, survivalStart: 20, drillCount: 20,
  survivalBonus: 3, survivalPenalty: 5,
  ops: structuredClone(BUILTIN_PRESETS[0].ops),
  inputMode: 'auto',      // auto | enter
  clearOnWrong: true,
  strictPrefix: false,    // flag wrong as soon as typed digits can't be the answer
  allowSkip: true,
  countdown: true,
  slowFactor: 1.8,
  keypad: 'auto',         // auto | on | off
  keypadLayout: 'phone',  // phone (123 top) | calc (789 top)
  showTimer: true, showScore: true, showProgress: true, showLiveRate: true,
  sound: false, haptics: true, wakeLock: true,
  accent: 'white', size: 'm',
};

/* ---------- Storage ---------- */
const KEY = 'orionsmath.v1';
let S, DB;
function load() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { raw = null; }
  const base = { settings: {}, history: [], facts: {}, presets: [] };
  const d = Object.assign(base, raw || {});
  S = Object.assign(structuredClone(DEFAULT_SETTINGS), d.settings || {});
  S.ops = Object.assign(structuredClone(DEFAULT_SETTINGS.ops), S.ops || {});
  DB = { history: d.history || [], facts: d.facts || {}, presets: d.presets || [] };
}
let saveTimer = null;
function save(now = false) {
  const write = () => {
    try { localStorage.setItem(KEY, JSON.stringify({ settings: S, history: DB.history, facts: DB.facts, presets: DB.presets })); }
    catch { toast('Kaydedilemedi: depolama dolu olabilir'); }
  };
  clearTimeout(saveTimer);
  if (now) write(); else saveTimer = setTimeout(write, 150);
}

/* ---------- Problems ---------- */
function makeProblem(op, x, y) {
  const ans = op === 'add' ? x + y : op === 'sub' ? x - y : op === 'mul' ? x * y : x / y;
  return { op, x, y, ans, str: String(ans) };
}
function factKey(p) {
  const comm = p.op === 'add' || p.op === 'mul';
  const [a, b] = comm ? [Math.min(p.x, p.y), Math.max(p.x, p.y)] : [p.x, p.y];
  return `${p.op}:${a},${b}`;
}
const ptext = (p) => `${p.x} ${OPS[p.op].sym} ${p.y}`;

function rng(r) { const a = Math.min(r[0], r[1]), b = Math.max(r[0], r[1]); return randInt(a, b); }
function genProblem(ops) {
  const on = OP_KEYS.filter((k) => ops[k].on);
  const op = on[Math.floor(Math.random() * on.length)];
  const add = ops.add, mul = ops.mul;
  if (op === 'add') return makeProblem('add', rng(add.a), rng(add.b));
  if (op === 'sub') { const a = rng(add.a), b = rng(add.b); return makeProblem('sub', a + b, a); }
  if (op === 'mul') return makeProblem('mul', rng(mul.a), rng(mul.b));
  let a = rng(mul.a); if (a === 0) a = 1; const b = rng(mul.b);
  return makeProblem('div', a * b, a);
}

function opsSig(ops) {
  // sub uses the add ranges, div uses the mul ranges
  const r = (o) => `${o.a.join('-')}x${o.b.join('-')}`;
  const parts = [];
  if (ops.add.on || ops.sub.on) parts.push(`${ops.add.on ? 'add' : ''}${ops.sub.on ? 'sub' : ''}${r(ops.add)}`);
  if (ops.mul.on || ops.div.on) parts.push(`${ops.mul.on ? 'mul' : ''}${ops.div.on ? 'div' : ''}${r(ops.mul)}`);
  return parts.join('|');
}
function configSig(mode = S.mode, ops = S.ops) {
  const m = MODES[mode];
  const p = m.param ? S[m.param] : '';
  if (mode === 'survival') return `${mode}:${p}:${S.survivalBonus}/${S.survivalPenalty}:${opsSig(ops)}`;
  if (mode === 'drill') return `${mode}:${p}`;
  return `${mode}:${p}:${opsSig(ops)}`;
}
function configLabel(mode = S.mode) {
  const m = MODES[mode];
  const p = m.param ? ` · ${S[m.param]} ${m.unit}` : '';
  const ops = mode === 'drill' ? '' : ' · ' + OP_KEYS.filter((k) => S.ops[k].on).map((k) => OPS[k].sym).join(' ');
  return `${m.name}${p}${ops}`;
}
function presetMatch() {
  const all = [...BUILTIN_PRESETS, ...DB.presets];
  const sig = opsSig(S.ops);
  return all.find((p) => opsSig(p.ops) === sig);
}

/* ---------- Stats helpers ---------- */
function bestFor(sig) {
  const list = DB.history.filter((h) => h.sig === sig && !h.paused && !h.aborted && h.mode !== 'zen');
  if (!list.length) return null;
  const lower = MODES[list[0].mode].lower;
  return list.reduce((b, h) => (b == null || (lower ? h.score < b.score : h.score > b.score) ? h : b), null);
}
function fmtScore(h) {
  if (!h) return '—';
  return MODES[h.mode].lower ? sec(h.score, 1) : String(h.score);
}
function factStats(f) {
  const n = f.r.length;
  const t = avg(f.r.map((r) => r[0]));
  const w = f.r.filter((r) => r[1]).length;
  return { n, t, err: n ? w / n : 0, total: f.n };
}
function opAverages() {
  const out = {};
  for (const k of OP_KEYS) out[k] = [];
  for (const f of Object.values(DB.facts)) for (const r of f.r) if (!r[1]) out[f.o].push(r[0]);
  const res = {};
  for (const k of OP_KEYS) res[k] = out[k].length ? avg(out[k]) : 0;
  return res;
}
function weakFacts(limit = 25, filterOps = null) {
  const opAvg = opAverages();
  const list = [];
  for (const [key, f] of Object.entries(DB.facts)) {
    if (filterOps && !filterOps.includes(f.o)) continue;
    const st = factStats(f);
    if (!st.n) continue;
    const base = opAvg[f.o] || st.t || 1;
    const errSmooth = (st.err * st.n) / (st.n + 1.5); // one bad try shouldn't dominate
    const weight = (st.t / base) * (1 + 2 * errSmooth) * (st.n === 1 ? 0.85 : 1);
    list.push({ key, f, ...st, weight });
  }
  list.sort((a, b) => b.weight - a.weight);
  return list.slice(0, limit);
}

/* ---------- Audio / haptics ---------- */
let actx = null;
function beep(freq, dur = 0.06, type = 'sine', vol = 0.06) {
  if (!S.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
    o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + dur);
  } catch { /* audio unavailable */ }
}
const buzz = (ms) => { if (S.haptics && navigator.vibrate) try { navigator.vibrate(ms); } catch { } };

let wakeLock = null;
async function lockScreen(on) {
  try {
    if (on && S.wakeLock && 'wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { wakeLock = null; }
}

/* ---------- Toast ---------- */
let toastT;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200);
}

/* ---------- Appearance ---------- */
function applyAppearance() {
  const a = ACCENTS.find((x) => x.id === S.accent) || ACCENTS[0];
  const r = document.documentElement.style;
  r.setProperty('--accent', a.c); r.setProperty('--accent-ink', a.ink);
  const size = { s: 'clamp(36px, 9vw, 76px)', m: 'clamp(44px, 11vw, 96px)', l: 'clamp(54px, 14vw, 120px)' }[S.size] || '';
  r.setProperty('--problem-size', size);
}

/* ---------- Navigation ---------- */
let view = 'home';
function show(v) {
  view = v;
  $$('.view').forEach((el) => el.classList.toggle('active', el.id === `view-${v}`));
  $$('.nav [data-nav]').forEach((b) => b.classList.toggle('active', b.dataset.nav === v));
  document.body.classList.toggle('in-game', v === 'game');
  if (v === 'home') renderHome();
  if (v === 'stats') renderStats();
  if (v === 'settings') renderSettings();
  if (v !== 'game') window.scrollTo(0, 0);
}

/* ---------- Home ---------- */
function renderHome() {
  const ml = $('#modeList');
  ml.innerHTML = Object.entries(MODES).map(([k, m], i) => `
    <button class="mode ${S.mode === k ? 'active' : ''}" data-mode="${k}">
      <div class="m-name">${m.name} <kbd class="mk">${i + 1}</kbd></div><div class="m-desc">${m.desc}</div>
    </button>`).join('');
  $$('.mode', ml).forEach((b) => b.onclick = () => { S.mode = b.dataset.mode; save(); renderHome(); });

  const m = MODES[S.mode];
  $('#durationBlock').hidden = !m.param;
  if (m.param) {
    $('#durationLabel').textContent = m.unit === 'soru' ? 'Soru sayısı' : (S.mode === 'survival' ? 'Başlangıç süresi' : 'Süre');
    const cur = S[m.param];
    const opts = [...m.options];
    const custom = !opts.includes(cur);
    $('#durationChips').innerHTML = opts.map((o) => `<button class="chip ${o === cur ? 'active' : ''}" data-v="${o}">${m.unit === 'sn' && o >= 60 && o % 60 === 0 ? `${o / 60} dk` : `${o}${m.unit === 'sn' ? ' sn' : ''}`}</button>`).join('')
      + `<button class="chip ${custom ? 'active' : ''}" data-v="custom">${custom ? `${cur} ${m.unit}` : 'Özel…'}</button>`;
    $$('#durationChips .chip').forEach((b) => b.onclick = () => {
      let v = b.dataset.v;
      if (v === 'custom') {
        const inp = prompt(`Özel değer (${m.unit}):`, String(cur));
        if (inp == null) return;
        v = parseInt(inp, 10);
        if (!Number.isFinite(v) || v < 1 || v > 3600) { toast('1 ile 3600 arasında bir sayı gir'); return; }
      }
      S[m.param] = +v; save(); renderHome();
    });
  }

  const opDisabled = S.mode === 'drill';
  $('#opChips').innerHTML = OP_KEYS.map((k) => `<button class="chip op ${S.ops[k].on ? 'active' : ''}" data-op="${k}" title="${OPS[k].name}" ${opDisabled ? 'disabled style="opacity:.35"' : ''}>${OPS[k].sym}</button>`).join('');
  $$('#opChips .chip').forEach((b) => b.onclick = () => {
    const k = b.dataset.op;
    const onCount = OP_KEYS.filter((x) => S.ops[x].on).length;
    if (S.ops[k].on && onCount === 1) { toast('En az bir işlem seçili olmalı'); return; }
    S.ops[k].on = !S.ops[k].on; save(); renderHome();
  });
  const a = S.ops.add, mu = S.ops.mul;
  $('#rangeSummary').textContent = opDisabled ? 'Geçmişindeki en yavaş/hatalı sorulardan seçilir'
    : `+ (${a.a[0]}–${a.a[1]}) + (${a.b[0]}–${a.b[1]})   × (${mu.a[0]}–${mu.a[1]}) × (${mu.b[0]}–${mu.b[1]})`;

  const pm = presetMatch();
  const all = [...BUILTIN_PRESETS, ...DB.presets];
  $('#presetSelect').innerHTML = (pm ? '' : '<option value="">Özel aralıklar</option>') +
    all.map((p) => `<option value="${esc(p.id)}" ${pm && pm.id === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('');
  $('#presetSelect').disabled = opDisabled;
  $('#presetSelect').onchange = (e) => {
    const p = all.find((x) => x.id === e.target.value);
    if (p) { S.ops = structuredClone(p.ops); save(); renderHome(); }
  };

  const best = bestFor(configSig());
  $('#homePB').textContent = S.mode === 'zen' ? '∞' : fmtScore(best);
  $('#homeConfigLabel').textContent = configLabel() + (best && MODES[S.mode].lower ? ' · sn (düşük iyi)' : '');
}

/* ---------- Keypad ---------- */
function keypadVisible() {
  if (S.keypad === 'on') return true;
  if (S.keypad === 'off') return false;
  return matchMedia('(pointer: coarse)').matches;
}
function renderKeypad() {
  const kp = $('#keypad');
  kp.hidden = !keypadVisible();
  const rows = S.keypadLayout === 'calc' ? ['7', '8', '9', '4', '5', '6', '1', '2', '3'] : ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
  const last = S.inputMode === 'enter'
    ? [['Backspace', '⌫', 'fn'], ['0', '0', ''], ['Enter', '↵', 'ok']]
    : [['Clear', 'C', 'fn'], ['0', '0', ''], ['Backspace', '⌫', 'fn']];
  kp.innerHTML = rows.map((d) => `<button data-k="${d}">${d}</button>`).join('') +
    last.map(([k, l, c]) => `<button data-k="${k}" class="${c}">${l}</button>`).join('');
  $$('button', kp).forEach((b) => {
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); onKey(b.dataset.k); flashKey(b); });
  });
}
function flashKey(b) { b.classList.add('pressed'); setTimeout(() => b.classList.remove('pressed'), 90); }

/* ---------- Game ---------- */
let G = null;
const now = () => performance.now();

function buildPool(source) {
  // source: array of {op,x,y} with weights
  return source.map((s) => ({ p: makeProblem(s.op, s.x, s.y), w: s.w || 1 }));
}
function drawFromPool(pool, last) {
  const cand = pool.length > 1 && last ? pool.filter((e) => factKey(e.p) !== factKey(last)) : pool;
  const total = cand.reduce((s, e) => s + e.w, 0);
  let r = Math.random() * total;
  for (const e of cand) { r -= e.w; if (r <= 0) return { ...e.p }; }
  return { ...cand[cand.length - 1].p };
}

let lastOpts = null;
function startGame(opts = {}) {
  const mode = opts.mode || S.mode;
  lastOpts = opts.pool ? { ...opts, mode } : { mode };
  let pool = opts.pool || null;
  if (mode === 'drill' && !pool) {
    const wf = weakFacts(25);
    if (wf.length < 4) { toast('Önce birkaç oyun oyna; zayıf noktalar oyunlarından çıkarılır'); return; }
    pool = buildPool(wf.map((w) => ({ op: w.f.o, x: w.f.x, y: w.f.y, w: w.weight })));
  }
  const m = MODES[mode];
  G = {
    mode, pool, opts,
    param: m.param ? S[m.param] : null,
    sig: opts.sig || configSig(mode),
    ops: structuredClone(S.ops),
    target: mode === 'sprint' ? S.sprintCount : mode === 'drill' ? (opts.count || S.drillCount) : null,
    problems: [], cur: null, buf: '', curMiss: 0, curStart: 0,
    correct: 0, misses: 0, skips: 0,
    started: false, ended: false, paused: false, everPaused: false,
    t0: 0, pauseAt: 0, pausedMs: 0,
    bonus: S.survivalBonus, penalty: S.survivalPenalty,
  };
  show('game');
  renderKeypad();
  $('#hudTimer').hidden = !S.showTimer;
  $('#hudScore').hidden = !S.showScore;
  $('.progress').style.visibility = S.showProgress && mode !== 'zen' ? 'visible' : 'hidden';
  $('#skipBtn').style.visibility = S.allowSkip ? 'visible' : 'hidden';
  $('#pauseOverlay').hidden = true;
  $('#problem').textContent = '';
  setAnswer('');
  $('#subHud').textContent = '';
  updateHud();
  lockScreen(true);
  if (S.countdown) runCountdown(begin); else begin();
}
function runCountdown(done) {
  const ov = $('#countdown'), n = $('#countNum');
  let c = 3; ov.hidden = false; n.textContent = c; beep(520);
  const step = () => {
    c--;
    if (!G || G.ended) { ov.hidden = true; return; }
    if (c === 0) { ov.hidden = true; done(); return; }
    n.textContent = c; n.style.animation = 'none'; void n.offsetWidth; n.style.animation = ''; beep(520);
    G.cdTimer = setTimeout(step, 650);
  };
  G.cdTimer = setTimeout(step, 650);
}
function begin() {
  if (!G) return;
  G.started = true; G.t0 = now();
  beep(880, 0.08);
  nextProblem();
  requestAnimationFrame(tick);
}
function elapsed() {
  if (!G) return 0;
  const end = G.paused ? G.pauseAt : (G.ended ? G.endAt : now());
  return end - G.t0 - G.pausedMs;
}
function remaining() {
  const e = elapsed();
  if (G.mode === 'timed') return G.param * 1000 - e;
  if (G.mode === 'survival') return (G.param + G.bonus * G.correct - G.penalty * (G.misses + G.skips)) * 1000 - e;
  return null;
}
function nextProblem() {
  let p;
  const last = G.cur;
  if (G.pool) p = drawFromPool(G.pool, last);
  else {
    for (let i = 0; i < 6; i++) { p = genProblem(G.ops); if (!last || ptext(p) !== ptext(last)) break; }
  }
  G.cur = p; G.buf = ''; G.curMiss = 0; G.curStart = now();
  const el = $('#problem');
  el.textContent = ptext(p);
  el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
  setAnswer('');
}
function setAnswer(txt, cls) {
  const a = $('#answer');
  a.innerHTML = `${esc(txt)}<span class="caret"></span>`;
  a.classList.remove('wrong', 'right');
  if (cls) { void a.offsetWidth; a.classList.add(cls); }
}
function record(skip) {
  const t = now() - G.curStart;
  G.problems.push({ op: G.cur.op, x: G.cur.x, y: G.cur.y, t: Math.round(t), miss: G.curMiss, skip });
}
function onCorrect() {
  record(false);
  G.correct++;
  beep(660 + Math.min(G.correct, 40) * 8, 0.05);
  buzz(8);
  updateHud();
  if (G.target && G.correct >= G.target) { endGame(); return; }
  nextProblem();
}
function onWrong() {
  G.curMiss++; G.misses++;
  beep(180, 0.12, 'square', 0.04);
  buzz([30, 40, 30]);
  if (S.clearOnWrong) G.buf = '';
  setAnswer(G.buf, 'wrong');
  updateHud();
}
function onSkip() {
  if (!S.allowSkip || !G || !G.started || G.ended || G.paused) return;
  record(true);
  G.skips++;
  beep(300, 0.06, 'triangle');
  $('#subHud').textContent = `${ptext(G.cur)} = ${G.cur.ans}`;
  updateHud();
  nextProblem();
}
function onKey(k) {
  if (!G || view !== 'game') return;
  if (k === 'Escape') { togglePause(); return; }
  if (!G.started || G.ended || G.paused) return;
  const ans = G.cur.str;
  if (/^[0-9]$/.test(k)) {
    if (G.buf.length >= 9) return;
    G.buf += k;
  } else if (k === 'Backspace') { G.buf = G.buf.slice(0, -1); setAnswer(G.buf); return; }
  else if (k === 'Clear') { G.buf = ''; setAnswer(''); return; }
  else if (k === 'Enter') {
    if (S.inputMode !== 'enter' || !G.buf) return;
    if (G.buf === ans) onCorrect(); else onWrong();
    return;
  } else if (k === 'Skip') { onSkip(); return; }
  else return;

  if (S.inputMode === 'auto') {
    if (G.buf === ans) { onCorrect(); return; }
    const notPrefix = !ans.startsWith(G.buf);
    if (G.buf.length === ans.length || (S.strictPrefix && notPrefix)) { onWrong(); return; }
  } else if (S.strictPrefix && !ans.startsWith(G.buf)) { onWrong(); return; }
  setAnswer(G.buf);
}
function updateHud() {
  if (!G) return;
  const m = G.mode;
  const rem = remaining();
  const timer = $('#hudTimer');
  if (rem != null) {
    timer.textContent = fmtClock(rem);
    timer.classList.toggle('low', rem < 10000 && G.started);
  } else timer.textContent = fmtElapsed(G.started ? elapsed() : 0);
  $('#hudScore').textContent = G.target ? `${G.correct}/${G.target}` : String(G.correct);
  let prog = 0;
  if (m === 'timed') prog = 1 - rem / (G.param * 1000);
  else if (m === 'survival') prog = clamp(rem / ((G.param + 30) * 1000), 0, 1);
  else if (G.target) prog = G.correct / G.target;
  $('#progressBar').style.width = `${clamp(prog, 0, 1) * 100}%`;
  if (S.showLiveRate && G.started && G.correct > 0 && !G.problems.at(-1)?.skip) {
    const e = elapsed();
    $('#subHud').textContent = `${(G.correct / (e / 60000)).toFixed(1)} soru/dk · son ${sec(G.problems.at(-1).t, 2)} sn`;
  }
}
function tick() {
  if (!G || G.ended || !G.started) return;
  if (!G.paused) {
    updateHud();
    const rem = remaining();
    if (rem != null && rem <= 0) { endGame(); return; }
  }
  requestAnimationFrame(tick);
}
function togglePause(force) {
  if (!G || !G.started || G.ended) return;
  const want = force != null ? force : !G.paused;
  if (want === G.paused) return;
  if (want) { G.paused = true; G.everPaused = true; G.pauseAt = now(); $('#pauseOverlay').hidden = false; }
  else {
    G.pausedMs += now() - G.pauseAt; G.curStart += now() - G.pauseAt;
    G.paused = false; $('#pauseOverlay').hidden = true;
  }
}
function quitGame() {
  if (G) { clearTimeout(G.cdTimer); G.ended = true; }
  G = null; lockScreen(false); $('#countdown').hidden = true; show('home');
}
function restartGame() {
  const o = G ? { ...G.opts, mode: G.mode, pool: G.pool } : {};
  if (G) { clearTimeout(G.cdTimer); G.ended = true; }
  G = null; lockScreen(false);
  startGame(o);
}

function endGame(aborted = false) {
  if (!G || G.ended) return;
  if (G.paused) { G.pausedMs += now() - G.pauseAt; G.paused = false; }
  G.ended = true; G.endAt = now();
  lockScreen(false);
  $('#pauseOverlay').hidden = true;
  beep(440, 0.2, 'triangle');
  buzz(60);
  const e = Math.round(elapsed());
  const m = MODES[G.mode];
  const incomplete = G.target && G.correct < G.target;
  const sess = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    date: Date.now(), mode: G.mode, param: G.param, sig: G.sig, label: G.opts.label || null,
    score: m.lower ? e : G.correct, elapsed: e, correct: G.correct, misses: G.misses, skips: G.skips,
    paused: G.everPaused, aborted: !!(aborted || incomplete), custom: !!G.opts.sig,
    p: G.problems.map((p) => [OP_KEYS.indexOf(p.op), p.x, p.y, p.t, p.miss, p.skip ? 1 : 0]),
  };
  const prevBest = bestFor(sess.sig);
  if (G.problems.length) {
    DB.history.push(sess);
    if (DB.history.length > 400) DB.history.splice(0, DB.history.length - 400);
    for (const p of G.problems) {
      const k = factKey(p);
      const f = DB.facts[k] || (DB.facts[k] = { o: p.op, x: p.x, y: p.y, n: 0, r: [] });
      f.n++;
      f.r.push([p.t, p.miss || p.skip ? 1 : 0]);
      if (f.r.length > 8) f.r.shift();
    }
    save(true);
  }
  G = null;
  renderResults(sess, prevBest);
  show('results');
}

/* ---------- Results ---------- */
let lastSession = null;
function decodeProblems(sess) {
  return sess.p.map(([o, x, y, t, miss, skip]) => ({ op: OP_KEYS[o], x, y, t, miss, skip: !!skip, ans: makeProblem(OP_KEYS[o], x, y).ans }));
}
function renderResults(sess, prevBest, fromHistory = false) {
  lastSession = sess;
  const m = MODES[sess.mode];
  const ps = decodeProblems(sess);
  const solved = ps.filter((p) => !p.skip);
  const times = solved.map((p) => p.t);
  const med = median(times);
  const slowT = Math.max(med * S.slowFactor, 1500);
  const acc = ps.length ? solved.filter((p) => !p.miss).length / ps.length : 0;
  const qpm = sess.elapsed ? sess.correct / (sess.elapsed / 60000) : 0;

  let badge = '';
  if (sess.mode !== 'zen' && !sess.aborted && !fromHistory) {
    if (sess.paused) badge = '<span class="badge soft">Duraklatıldı · rekora sayılmaz</span>';
    else if (!prevBest) badge = '<span class="badge">İlk skor</span>';
    else if (m.lower ? sess.score < prevBest.score : sess.score > prevBest.score) badge = `<span class="badge">Yeni rekor · önceki ${fmtScore(prevBest)}</span>`;
    else badge = `<span class="badge soft">Rekor ${fmtScore(prevBest)} · ${m.lower ? `+${sec(sess.score - prevBest.score, 1)} sn` : `${prevBest.score - sess.score} eksik`}</span>`;
  } else if (sess.aborted) badge = '<span class="badge soft">Tamamlanmadı</span>';

  // per-op
  const perOp = OP_KEYS.map((k) => {
    const list = ps.filter((p) => p.op === k);
    if (!list.length) return null;
    const ok = list.filter((p) => !p.skip);
    return { k, n: list.length, t: avg(ok.map((p) => p.t)), miss: list.reduce((s, p) => s + p.miss + (p.skip ? 1 : 0), 0) };
  }).filter(Boolean);

  // insights
  const ins = [];
  if (perOp.length > 1) {
    const slowest = [...perOp].filter((o) => o.t).sort((a, b) => b.t - a.t)[0];
    const fastest = [...perOp].filter((o) => o.t).sort((a, b) => a.t - b.t)[0];
    if (slowest && fastest && slowest.k !== fastest.k && slowest.t > fastest.t * 1.4)
      ins.push(`<b>${OPS[slowest.k].name}</b> en yavaş işlemin (${sec(slowest.t)} sn) — ${OPS[fastest.k].name.toLowerCase()} işleminden ${(slowest.t / fastest.t).toFixed(1)}× yavaş.`);
    const worst = [...perOp].sort((a, b) => b.miss / b.n - a.miss / a.n)[0];
    if (worst && worst.miss >= 2) ins.push(`En çok hatayı <b>${OPS[worst.k].name.toLowerCase()}</b> işleminde yaptın (${worst.miss} hata / ${worst.n} soru).`);
  }
  const slowList = solved.filter((p) => p.t > slowT).sort((a, b) => b.t - a.t);
  if (slowList[0]) ins.push(`En uzun takıldığın: <b>${ptext(slowList[0])} = ${slowList[0].ans}</b> (${sec(slowList[0].t, 1)} sn).`);
  const half = Math.floor(times.length / 2);
  if (times.length >= 10) {
    const a1 = avg(times.slice(0, half)), a2 = avg(times.slice(half));
    if (a2 > a1 * 1.2) ins.push(`İkinci yarıda yavaşladın (${sec(a1)} → ${sec(a2)} sn). Daha kısa süreli oyunlarla dayanıklılık çalışabilirsin.`);
    else if (a2 < a1 * 0.85) ins.push(`Oyun ilerledikçe hızlandın (${sec(a1)} → ${sec(a2)} sn) — ısınma etkisi.`);
  }
  const prev = DB.history.filter((h) => h.sig === sess.sig && h.id !== sess.id && !h.aborted).slice(-5);
  if (prev.length >= 2 && sess.mode !== 'zen' && !sess.aborted) {
    const pa = avg(prev.map((h) => h.score));
    const diff = m.lower ? (pa - sess.score) / pa : (sess.score - pa) / (pa || 1);
    ins.push(`Son ${prev.length} oyun ortalamasına göre <b>${diff >= 0 ? '+' : ''}${(diff * 100).toFixed(0)}%</b>.`);
  }
  if (sess.misses === 0 && sess.skips === 0 && solved.length >= 10) ins.push('Hatasız oyun. Bir sonraki adım: aralıkları büyüt ya da süreyi kısalt.');

  const missList = ps.filter((p) => p.miss || p.skip);
  const reviewList = [...missList, ...slowList.filter((p) => !p.miss)].slice(0, 30);

  const row = (p) => {
    const slow = !p.skip && p.t > slowT;
    const tags = (p.skip ? '<span class="tag">atlandı</span>' : '') + (p.miss ? `<span class="tag bad">${p.miss} hata</span>` : '') + (slow ? '<span class="tag warn">yavaş</span>' : '');
    return `<div class="prow ${p.miss ? 'miss' : ''} ${p.skip ? 'skip' : ''} ${slow ? 'slow' : ''}">
      <span>${ptext(p)} = <b>${p.ans}</b></span><span>${tags}</span><span class="p-t">${sec(p.t, 2)}s</span></div>`;
  };
  const scoreVal = sess.mode === 'zen' ? sess.correct : (m.lower ? sec(sess.score, 2) : sess.score);
  const scoreLbl = m.lower ? 'saniye' : 'doğru';
  const d = new Date(sess.date);

  $('#results').innerHTML = `
    <div class="res-head">
      <div class="res-mode">${esc(sess.label || modeTitle(sess))} · ${d.toLocaleDateString('tr-TR')} ${d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</div>
      <div class="res-score">${scoreVal}</div>
      <div class="res-score-label">${scoreLbl}</div>
      ${badge}
    </div>
    <div class="tiles">
      <div class="tile"><div class="t-val good">${sess.correct}</div><div class="t-lbl">doğru</div></div>
      <div class="tile"><div class="t-val ${sess.misses ? 'bad' : ''}">${sess.misses}</div><div class="t-lbl">yanlış giriş</div></div>
      <div class="tile"><div class="t-val ${sess.skips ? 'warn' : ''}">${sess.skips}</div><div class="t-lbl">atlanan</div></div>
      <div class="tile"><div class="t-val">${(acc * 100).toFixed(0)}%</div><div class="t-lbl">ilk denemede doğru</div></div>
      <div class="tile"><div class="t-val">${qpm.toFixed(1)}</div><div class="t-lbl">soru / dk</div></div>
      <div class="tile"><div class="t-val">${sec(avg(times))}</div><div class="t-lbl">ort. sn / soru</div></div>
      <div class="tile"><div class="t-val">${sec(med)}</div><div class="t-lbl">medyan sn</div></div>
      <div class="tile"><div class="t-val">${times.length ? sec(Math.min(...times)) : '—'}</div><div class="t-lbl">en hızlı sn</div></div>
    </div>
    ${ins.length ? `<div class="card"><h3>Analiz</h3>${ins.map((t) => `<div class="insight">${t}</div>`).join('')}</div>` : ''}
    ${perOp.length ? `<div class="card"><h3>İşlem bazında</h3><table>
      <tr><th>İşlem</th><th class="num">Soru</th><th class="num">Ort. sn</th><th class="num">Hata</th></tr>
      ${perOp.map((o) => `<tr><td>${OPS[o.k].sym} ${OPS[o.k].name}</td><td class="num">${o.n}</td><td class="num">${o.t ? sec(o.t) : '—'}</td><td class="num ${o.miss ? 'danger' : ''}">${o.miss}</td></tr>`).join('')}
    </table></div>` : ''}
    <div class="card"><h3>Hatalar ve yavaşlar <span class="note">yavaş = medyanın ${S.slowFactor}× üstü (${sec(slowT, 1)} sn)</span></h3>
      ${reviewList.length ? `<div class="plist">${reviewList.map(row).join('')}</div>` : '<div class="muted">Hata ya da belirgin yavaşlık yok.</div>'}
    </div>
    ${ps.length ? `<div class="card"><details><summary>Tüm sorular (${ps.length})</summary><div class="plist" style="margin-top:8px">${ps.map(row).join('')}</div></details></div>` : ''}
    <div class="actions">
      <button class="primary full" id="rAgain">Tekrar oyna <kbd>Enter</kbd></button>
      <button class="secondary" id="rDrill" ${reviewList.length ? '' : 'disabled style="opacity:.4"'}>Bu hataları çalış <kbd>D</kbd></button>
      <button class="secondary" id="rCopy">Sonucu kopyala</button>
      <button class="ghost full" id="rHome">Menü <kbd>Esc</kbd></button>
    </div>`;
  $('#rAgain').onclick = replay;
  $('#rHome').onclick = () => show('home');
  $('#rDrill').onclick = () => drillSession(sess);
  $('#rCopy').onclick = () => {
    const txt = `OrionsMath · ${modeTitle(sess)}: ${scoreVal} ${scoreLbl} · ${qpm.toFixed(1)} soru/dk · ${sess.misses} hata`;
    navigator.clipboard?.writeText(txt).then(() => toast('Kopyalandı'), () => toast(txt));
  };
}
function modeTitle(h) {
  const m = MODES[h.mode];
  return `${m.name}${m.param && h.param ? ` · ${h.param} ${m.unit}` : ''}`;
}
function replay() {
  if (lastOpts) { if (!lastOpts.pool) { S.mode = lastOpts.mode; save(); } startGame({ ...lastOpts }); }
  else startGame();
}
function drillSession(sess) {
  const ps = decodeProblems(sess);
  const times = ps.filter((p) => !p.skip).map((p) => p.t);
  const slowT = Math.max(median(times) * S.slowFactor, 1500);
  const pick = ps.filter((p) => p.miss || p.skip || p.t > slowT);
  if (!pick.length) { toast('Çalışılacak hata yok'); return; }
  const seen = new Map();
  for (const p of pick) { const k = factKey(p); const e = seen.get(k); if (e) e.w += 1; else seen.set(k, { op: p.op, x: p.x, y: p.y, w: 1 + (p.miss ? 1 : 0) }); }
  const pool = buildPool([...seen.values()]);
  const count = clamp(seen.size * 3, 6, 30);
  startGame({ mode: 'drill', pool, sig: `drill:review:${sess.id}`, label: 'Hata tekrarı', count });
}

/* ---------- Stats ---------- */
let statsSig = null, heatOp = 'mul';
function renderStats() {
  const H = DB.history;
  const root = $('#stats');
  if (!H.length) {
    root.innerHTML = `<div class="empty"><strong>Henüz veri yok</strong>Birkaç oyun oynadığında gelişimin, zayıf noktaların ve rekorların burada görünür.</div>`;
    return;
  }
  const allP = H.flatMap((h) => h.p);
  const solvedP = allP.filter((p) => !p[5]);
  const firstTry = solvedP.filter((p) => !p[4]).length;
  const totalMs = H.reduce((s, h) => s + h.elapsed, 0);
  const days = [...new Set(H.map((h) => new Date(h.date).toDateString()))];
  let streak = 0;
  { const d = new Date(); if (!days.includes(d.toDateString())) d.setDate(d.getDate() - 1);
    while (days.includes(d.toDateString())) { streak++; d.setDate(d.getDate() - 1); } }

  // config groups
  const groups = {};
  for (const h of H) { if (h.custom) continue; (groups[h.sig] ||= []).push(h); }
  const sigs = Object.keys(groups).sort((a, b) => groups[b].length - groups[a].length);
  if (!statsSig || !groups[statsSig]) statsSig = groups[configSig()] ? configSig() : sigs[0];

  // per op (last 40 sessions)
  const recent = H.slice(-40).flatMap((h) => h.p);
  const opRows = OP_KEYS.map((k, i) => {
    const l = recent.filter((p) => p[0] === i);
    if (!l.length) return null;
    const ok = l.filter((p) => !p[5]);
    return { k, n: l.length, t: avg(ok.map((p) => p[3])), acc: l.filter((p) => !p[4] && !p[5]).length / l.length };
  }).filter(Boolean);
  const maxT = Math.max(...opRows.map((o) => o.t), 1);
  const weak = weakFacts(15);

  root.innerHTML = `
    <div class="tiles" style="margin-top:0">
      <div class="tile"><div class="t-val">${H.length}</div><div class="t-lbl">oyun</div></div>
      <div class="tile"><div class="t-val">${solvedP.length}</div><div class="t-lbl">çözülen soru</div></div>
      <div class="tile"><div class="t-val">${allP.length ? ((firstTry / allP.length) * 100).toFixed(0) : 0}%</div><div class="t-lbl">ilk denemede doğru</div></div>
      <div class="tile"><div class="t-val">${sec(avg(solvedP.map((p) => p[3])))}</div><div class="t-lbl">ort. sn / soru</div></div>
      <div class="tile"><div class="t-val">${Math.round(totalMs / 60000)}</div><div class="t-lbl">dakika pratik</div></div>
      <div class="tile"><div class="t-val ${streak ? 'good' : ''}">${streak}</div><div class="t-lbl">gün serisi</div></div>
    </div>

    <div class="card"><h3>Gelişim</h3>
      <select class="select" id="sigSelect" style="margin-bottom:10px">${sigs.map((s) => {
        const h = groups[s][0]; const b = bestFor(s);
        return `<option value="${esc(s)}" ${s === statsSig ? 'selected' : ''}>${esc(modeTitle(h))} · ${esc(opsShort(s))} (${groups[s].length} oyun · rekor ${fmtScore(b)})</option>`;
      }).join('')}</select>
      <canvas class="chart" id="chart"></canvas>
      <div class="legend"><span id="chartInfo"></span><span class="muted">— skor · ┄ rekor · ━ 5 oyun ort.</span></div>
    </div>

    <div class="card"><h3>İşlem hızı <span class="note">son 40 oyun</span></h3><div class="bars">
      ${opRows.map((o) => `<div class="bar-row"><span class="op">${OPS[o.k].sym}</span>
        <div><div class="bar"><div style="width:${(o.t / maxT) * 100}%"></div></div>
        <div class="muted" style="font-size:11.5px;margin-top:3px">${(o.acc * 100).toFixed(0)}% ilk denemede · ${o.n} soru</div></div>
        <span class="v">${sec(o.t)} sn</span></div>`).join('')}
    </div></div>

    <div class="card"><h3>Isı haritası <span class="note">ortalama süre (son 8 deneme)</span></h3>
      <div class="seg" id="heatSeg" style="margin-bottom:10px">
        <button data-h="mul" class="${heatOp === 'mul' ? 'active' : ''}">× Çarpma</button>
        <button data-h="div" class="${heatOp === 'div' ? 'active' : ''}">÷ Bölme</button>
        <button data-h="add" class="${heatOp === 'add' ? 'active' : ''}">+ Toplama (onlar)</button>
      </div>
      <div class="heat" id="heat"></div>
      <div class="legend"><span>hızlı</span><span class="grad"></span><span>yavaş</span></div>
      <div class="muted" style="font-size:12px;margin-top:6px">Kırmızı kenarlı hücrelerde hata yapmışsın. Boş hücre = veri yok.</div>
    </div>

    <div class="card"><h3>En zayıf 15 soru</h3>
      ${weak.length ? `<table><tr><th>Soru</th><th class="num">Ort. sn</th><th class="num">Hata</th><th class="num">Deneme</th></tr>
      ${weak.map((w) => { const p = makeProblem(w.f.o, w.f.x, w.f.y);
        return `<tr><td class="mono">${ptext(p)} = ${p.ans}</td><td class="num">${sec(w.t)}</td><td class="num ${w.err ? 'danger' : ''}">${(w.err * 100).toFixed(0)}%</td><td class="num">${w.total}</td></tr>`; }).join('')}</table>
      <button class="primary" id="drillBtn" style="width:100%;margin-top:12px">Zayıf noktaları çalış</button>` : '<div class="muted">Henüz yeterli veri yok.</div>'}
    </div>

    <div class="card"><h3>Son oyunlar</h3><div class="plist" id="histList">
      ${H.slice(-30).reverse().map((h) => `<div class="prow" data-id="${h.id}" style="cursor:pointer;font-family:var(--font)">
        <span>${esc(h.label || modeTitle(h))}<span class="muted" style="font-size:12px"> · ${new Date(h.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })} ${new Date(h.date).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</span></span>
        <span>${h.misses ? `<span class="tag bad">${h.misses} hata</span>` : ''}${h.aborted ? '<span class="tag">yarım</span>' : ''}</span>
        <span class="mono"><b>${h.mode === 'zen' ? h.correct : fmtScore(h)}</b></span></div>`).join('')}
    </div></div>`;

  $('#sigSelect').onchange = (e) => { statsSig = e.target.value; drawProgress(groups[statsSig]); };
  $$('#heatSeg button').forEach((b) => b.onclick = () => { heatOp = b.dataset.h; renderStats(); });
  $('#drillBtn') && ($('#drillBtn').onclick = () => { S.mode = 'drill'; save(); startGame({ mode: 'drill' }); });
  $$('#histList .prow').forEach((r) => r.onclick = () => {
    const h = DB.history.find((x) => x.id === r.dataset.id);
    if (h) { lastOpts = { mode: h.custom ? 'drill' : h.mode }; renderResults(h, null, true); show('results'); }
  });
  drawProgress(groups[statsSig]);
  renderHeat();
}
function opsShort(sig) {
  const s = sig.split(':').pop();
  return OP_KEYS.filter((k) => s.includes(k)).map((k) => OPS[k].sym).join(' ');
}
function renderHeat() {
  const el = $('#heat');
  const N = 11, start = 2; // 2..12
  const grid = {};
  for (const f of Object.values(DB.facts)) {
    let a, b;
    if (heatOp === 'mul' && f.o === 'mul') { a = f.x; b = f.y; }
    else if (heatOp === 'div' && f.o === 'div') { a = f.y; b = f.x / f.y; }
    else if (heatOp === 'add' && (f.o === 'add')) { a = Math.floor(f.x / 10); b = Math.floor(f.y / 10); }
    else continue;
    const add = (i, j) => {
      const k = `${i},${j}`; const g = grid[k] || (grid[k] = { t: [], w: 0 });
      g.t.push(...f.r.filter((r) => !r[1]).map((r) => r[0])); g.w += f.r.filter((r) => r[1]).length;
    };
    if (heatOp === 'add') { if (a <= 9 && b <= 9) { add(a, b); if (a !== b) add(b, a); } }
    else if (a >= start && a < start + N && b >= start && b < start + N) { add(a, b); if (heatOp === 'mul' && a !== b) add(b, a); }
  }
  const lo = heatOp === 'add' ? 0 : start, n = heatOp === 'add' ? 10 : N;
  const vals = Object.values(grid).map((g) => avg(g.t)).filter(Boolean);
  const mn = Math.min(...vals, 99999), mx = Math.max(...vals, 0);
  const color = (v) => {
    if (!v) return 'var(--surface-2)';
    const r = mx > mn ? (v - mn) / (mx - mn) : 0;
    const stops = [[110, 231, 168], [245, 192, 99], [255, 107, 107]];
    const i = r < 0.5 ? 0 : 1, f = r < 0.5 ? r * 2 : (r - 0.5) * 2;
    const c = stops[i].map((s, j) => Math.round(s + (stops[i + 1][j] - s) * f));
    return `rgba(${c.join(',')},${0.28 + r * 0.6})`;
  };
  el.style.gridTemplateColumns = `repeat(${n + 1}, 1fr)`;
  const lab = (i) => heatOp === 'add' ? `${i}0` : i;
  let html = `<div class="hd">${heatOp === 'mul' ? '×' : heatOp === 'div' ? '÷' : '+'}</div>`;
  for (let j = lo; j < lo + n; j++) html += `<div class="hd">${lab(j)}</div>`;
  for (let i = lo; i < lo + n; i++) {
    html += `<div class="hd">${lab(i)}</div>`;
    for (let j = lo; j < lo + n; j++) {
      const g = grid[`${i},${j}`]; const v = g ? avg(g.t) : 0;
      const title = heatOp === 'div' ? `${i * j} ÷ ${i}` : heatOp === 'add' ? `${i}x + ${j}x` : `${i} × ${j}`;
      html += `<div class="hc" title="${title}${v ? ` · ${sec(v)} sn` : ''}${g && g.w ? ` · ${g.w} hata` : ''}" style="background:${color(v)};${g && g.w ? 'box-shadow:inset 0 0 0 1.5px var(--bad)' : ''}">${v ? sec(v, 1) : ''}</div>`;
    }
  }
  el.innerHTML = html;
  el.style.fontSize = window.innerWidth < 480 ? '8.5px' : '11px';
}
function drawProgress(list) {
  const cv = $('#chart'); if (!cv || !list) return;
  const lower = MODES[list[0].mode].lower;
  const pts = list.filter((h) => !h.aborted).map((h) => (lower ? h.score / 1000 : h.score));
  const dpr = window.devicePixelRatio || 1;
  const w = cv.clientWidth, hgt = cv.clientHeight;
  cv.width = w * dpr; cv.height = hgt * dpr;
  const c = cv.getContext('2d'); c.scale(dpr, dpr); c.clearRect(0, 0, w, hgt);
  const cs = getComputedStyle(document.documentElement);
  const acc = cs.getPropertyValue('--accent').trim(), line = cs.getPropertyValue('--line').trim(), mut = cs.getPropertyValue('--muted').trim();
  const info = $('#chartInfo');
  if (pts.length < 1) { info.textContent = 'Tamamlanmış oyun yok'; return; }
  const pad = { l: 34, r: 8, t: 10, b: 18 };
  const mn = Math.min(...pts), mx = Math.max(...pts);
  const span = mx - mn || Math.max(1, mx * 0.1);
  const y0 = mn - span * 0.12, y1 = mx + span * 0.12;
  const X = (i) => pad.l + (pts.length === 1 ? (w - pad.l - pad.r) / 2 : (i / (pts.length - 1)) * (w - pad.l - pad.r));
  const Y = (v) => pad.t + (1 - (v - y0) / (y1 - y0)) * (hgt - pad.t - pad.b);
  c.font = '10px ui-monospace, monospace'; c.fillStyle = mut; c.strokeStyle = line; c.lineWidth = 1;
  for (let i = 0; i <= 3; i++) {
    const v = y0 + ((y1 - y0) * i) / 3, y = Y(v);
    c.beginPath(); c.moveTo(pad.l, y); c.lineTo(w - pad.r, y); c.stroke();
    c.fillText(lower ? v.toFixed(0) : v.toFixed(0), 2, y + 3);
  }
  const best = lower ? mn : mx;
  c.setLineDash([3, 4]); c.strokeStyle = mut; c.beginPath(); c.moveTo(pad.l, Y(best)); c.lineTo(w - pad.r, Y(best)); c.stroke(); c.setLineDash([]);
  c.strokeStyle = acc; c.globalAlpha = 0.35; c.lineWidth = 1.2; c.beginPath();
  pts.forEach((v, i) => (i ? c.lineTo(X(i), Y(v)) : c.moveTo(X(i), Y(v)))); c.stroke();
  c.globalAlpha = 1; c.fillStyle = acc;
  pts.forEach((v, i) => { c.beginPath(); c.arc(X(i), Y(v), pts.length > 60 ? 1.5 : 2.5, 0, Math.PI * 2); c.fill(); });
  if (pts.length >= 3) {
    c.lineWidth = 2.2; c.beginPath();
    pts.forEach((_, i) => { const s = pts.slice(Math.max(0, i - 4), i + 1); const v = avg(s); i ? c.lineTo(X(i), Y(v)) : c.moveTo(X(i), Y(v)); });
    c.stroke();
  }
  const last5 = avg(pts.slice(-5)), first5 = avg(pts.slice(0, 5));
  const delta = pts.length >= 6 ? (lower ? first5 - last5 : last5 - first5) : null;
  info.textContent = `${pts.length} oyun · rekor ${lower ? best.toFixed(1) + ' sn' : best}` + (delta != null ? ` · ilk 5'e göre ${delta >= 0 ? '+' : ''}${lower ? delta.toFixed(1) + ' sn' : delta.toFixed(1)}` : '');
}

/* ---------- Settings ---------- */
function renderSettings() {
  const tog = (key) => `<button class="toggle ${S[key] ? 'on' : ''}" data-tog="${key}" role="switch" aria-checked="${!!S[key]}"></button>`;
  const seg = (key, opts) => `<div class="mini-seg">${opts.map(([v, l]) => `<button data-seg="${key}" data-v="${v}" class="${String(S[key]) === String(v) ? 'active' : ''}">${l}</button>`).join('')}</div>`;
  const row = (title, desc, ctrl) => `<div class="set-row"><div class="s-text"><div class="s-title">${title}</div>${desc ? `<div class="s-desc">${desc}</div>` : ''}</div><div class="s-ctrl">${ctrl}</div></div>`;
  const num = (path, v, min = 0, max = 99999) => `<input class="num-in" type="number" inputmode="numeric" min="${min}" max="${max}" data-num="${path}" value="${v}">`;
  const rangeCtl = (op) => {
    const o = S.ops[op];
    return `<div class="range-row">(${num(`${op}.a.0`, o.a[0], 0)}–${num(`${op}.a.1`, o.a[1], 0)}) ${OPS[op].sym} (${num(`${op}.b.0`, o.b[0], 0)}–${num(`${op}.b.1`, o.b[1], 0)})</div>`;
  };
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;

  $('#settings').innerHTML = `
    <div class="set-group"><div class="label">Sayı aralıkları</div><div class="set-list">
      <div class="set-row" style="flex-wrap:wrap"><div class="s-text"><div class="s-title">Toplama</div><div class="s-desc">Çıkarma, toplamanın tersidir (sonuç hep pozitif)</div></div>${rangeCtl('add')}</div>
      <div class="set-row" style="flex-wrap:wrap"><div class="s-text"><div class="s-title">Çarpma</div><div class="s-desc">Bölme, çarpmanın tersidir (tam sayı sonuç)</div></div>${rangeCtl('mul')}</div>
      ${row('Mevcut ayarı kaydet', 'Bu aralıkları hazır ayar olarak sakla', '<button class="secondary" id="savePreset" style="padding:8px 12px">Kaydet</button>')}
      ${DB.presets.map((p) => row(esc(p.name), 'Özel hazır ayar', `<button class="ghost danger" data-delpreset="${esc(p.id)}">Sil</button>`)).join('')}
    </div></div>

    <div class="set-group"><div class="label">Oyun</div><div class="set-list">
      ${row('Cevap girişi', 'Otomatik: doğru yazınca geçer · Enter: onaylayarak gönder', seg('inputMode', [['auto', 'Otomatik'], ['enter', 'Enter']]))}
      ${row('Yanlışta temizle', 'Hatalı cevap girildiğinde kutuyu sıfırla', tog('clearOnWrong'))}
      ${row('Anında hata', 'Yazdığın rakamlar cevabın başı olamıyorsa hemen hata say', tog('strictPrefix'))}
      ${row('Atlamaya izin ver', 'Tab tuşu / ⇥ düğmesi. Hayatta Kal modunda süre cezası alır', tog('allowSkip'))}
      ${row('Geri sayım', 'Başlamadan önce 3-2-1', tog('countdown'))}
      ${row('Yavaş soru eşiği', 'Oyun medyanının kaç katı "yavaş" sayılsın', seg('slowFactor', [[1.5, '1.5×'], [1.8, '1.8×'], [2.5, '2.5×']]))}
    </div></div>

    <div class="set-group"><div class="label">Hayatta Kal</div><div class="set-list">
      ${row('Doğru başına', 'Eklenen saniye', num('survivalBonus', S.survivalBonus, 0, 60))}
      ${row('Hata / atlama başına', 'Düşülen saniye', num('survivalPenalty', S.survivalPenalty, 0, 60))}
    </div></div>

    <div class="set-group"><div class="label">Görünüm</div><div class="set-list">
      ${row('Vurgu rengi', '', `<div class="swatches">${ACCENTS.map((a) => `<button class="swatch ${S.accent === a.id ? 'active' : ''}" data-accent="${a.id}" style="background:${a.c}" aria-label="${a.id}"></button>`).join('')}</div>`)}
      ${row('Soru boyutu', '', seg('size', [['s', 'S'], ['m', 'M'], ['l', 'L']]))}
      ${row('Ekran klavyesi', 'Otomatik: dokunmatik cihazlarda açık', seg('keypad', [['auto', 'Oto'], ['on', 'Açık'], ['off', 'Kapalı']]))}
      ${row('Tuş düzeni', '', seg('keypadLayout', [['phone', '1 2 3 üstte'], ['calc', '7 8 9 üstte']]))}
      ${row('Süreyi göster', '', tog('showTimer'))}
      ${row('Skoru göster', '', tog('showScore'))}
      ${row('İlerleme çubuğu', '', tog('showProgress'))}
      ${row('Canlı hız', 'Oyun sırasında soru/dk ve son soru süresi', tog('showLiveRate'))}
    </div></div>

    <div class="set-group"><div class="label">Geri bildirim</div><div class="set-list">
      ${row('Ses', 'Doğru/yanlış için kısa ton', tog('sound'))}
      ${row('Titreşim', 'Telefonda hata titreşimi', tog('haptics'))}
      ${row('Ekranı açık tut', 'Oyun sırasında ekran kararmasın', tog('wakeLock'))}
    </div></div>

    <div class="set-group"><div class="label">Veri</div><div class="set-list">
      ${row('Dışa aktar', `${DB.history.length} oyun · ${Object.keys(DB.facts).length} farklı soru`, '<button class="secondary" id="exportBtn" style="padding:8px 12px">JSON indir</button>')}
      ${row('İçe aktar', 'Yedeği geri yükle (mevcut veri değişir)', '<button class="secondary" id="importBtn" style="padding:8px 12px">Dosya seç</button><input type="file" id="importFile" accept="application/json,.json" hidden>')}
      ${row('Geçmişi sıfırla', 'Oyunlar ve soru istatistikleri silinir, ayarlar kalır', '<button class="ghost danger" id="resetHist">Sıfırla</button>')}
      ${row('Ayarları varsayılana döndür', '', '<button class="ghost danger" id="resetSet">Döndür</button>')}
    </div></div>

    <div class="set-group"><div class="label">Uygulama</div><div class="set-list">
      ${row('Ana ekrana ekle', standalone ? 'Uygulama olarak çalışıyor ✓' : isIOS ? 'Safari → Paylaş → Ana Ekrana Ekle' : 'Tarayıcı menüsü → Uygulamayı yükle / Ana ekrana ekle',
        deferredInstall ? '<button class="primary" id="installBtn2" style="padding:8px 12px">Yükle</button>' : '')}
      ${row('Kısayollar', 'Enter başla/tekrar · 1–5 mod seç · Esc duraklat · Tab atla · R yeniden · D hata çalış', '')}
    </div></div>
    <div class="foot">OrionsMath v${VERSION} · çevrimdışı çalışır · veriler sadece bu cihazda</div>`;

  const root = $('#settings');
  $$('[data-tog]', root).forEach((b) => b.onclick = () => { S[b.dataset.tog] = !S[b.dataset.tog]; save(); renderSettings(); });
  $$('[data-seg]', root).forEach((b) => b.onclick = () => {
    const k = b.dataset.seg; const v = b.dataset.v;
    S[k] = typeof DEFAULT_SETTINGS[k] === 'number' ? parseFloat(v) : v;
    save(); applyAppearance(); renderSettings();
  });
  $$('[data-accent]', root).forEach((b) => b.onclick = () => { S.accent = b.dataset.accent; save(); applyAppearance(); renderSettings(); });
  $$('[data-num]', root).forEach((inp) => inp.onchange = () => {
    const path = inp.dataset.num.split('.');
    let v = parseInt(inp.value, 10);
    const min = +inp.min, max = +inp.max;
    if (!Number.isFinite(v)) { renderSettings(); return; }
    v = clamp(v, min, max);
    if (path.length === 1) S[path[0]] = v;
    else {
      const [op, ab, i] = path;
      S.ops[op][ab][+i] = v;
      if (op === 'mul') { // divisor can't be 0
        if (S.ops.mul.a[0] === 0 && S.ops.mul.a[1] === 0) S.ops.mul.a[1] = 1;
      }
    }
    save(); renderSettings();
  });
  $('#savePreset').onclick = () => {
    const name = prompt('Hazır ayar adı:', 'Özel ' + (DB.presets.length + 1));
    if (!name) return;
    DB.presets.push({ id: 'u' + Date.now().toString(36), name: name.slice(0, 40), ops: structuredClone(S.ops) });
    save(); renderSettings(); toast('Kaydedildi');
  };
  $$('[data-delpreset]', root).forEach((b) => b.onclick = () => {
    DB.presets = DB.presets.filter((p) => p.id !== b.dataset.delpreset); save(); renderSettings();
  });
  $('#exportBtn').onclick = () => {
    const blob = new Blob([JSON.stringify({ app: 'OrionsMath', v: VERSION, settings: S, ...DB }, null, 0)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `orionsmath-${new Date().toISOString().slice(0, 10)}.json`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('#importBtn').onclick = () => $('#importFile').click();
  $('#importFile').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (!Array.isArray(d.history) || typeof d.facts !== 'object') throw new Error('format');
      if (!confirm(`${d.history.length} oyun içe aktarılsın mı? Mevcut veri değiştirilecek.`)) return;
      localStorage.setItem(KEY, JSON.stringify({ settings: d.settings || S, history: d.history, facts: d.facts, presets: d.presets || [] }));
      load(); applyAppearance(); renderSettings(); toast('İçe aktarıldı');
    } catch { toast('Geçersiz yedek dosyası'); }
  };
  $('#resetHist').onclick = () => {
    if (!confirm('Tüm oyun geçmişi ve soru istatistikleri kalıcı olarak silinsin mi?')) return;
    DB.history = []; DB.facts = {}; save(true); renderSettings(); toast('Geçmiş silindi');
  };
  $('#resetSet').onclick = () => {
    if (!confirm('Ayarlar varsayılana dönsün mü? (Geçmiş korunur)')) return;
    S = structuredClone(DEFAULT_SETTINGS); save(true); applyAppearance(); renderSettings();
  };
  $('#installBtn2') && ($('#installBtn2').onclick = doInstall);
}

/* ---------- Install (PWA) ---------- */
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault(); deferredInstall = e; $('#installBtn').hidden = false;
});
window.addEventListener('appinstalled', () => { deferredInstall = null; $('#installBtn').hidden = true; toast('Uygulama yüklendi'); });
async function doInstall() {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  await deferredInstall.userChoice.catch(() => null);
  deferredInstall = null; $('#installBtn').hidden = true;
  if (view === 'settings') renderSettings();
}

/* ---------- Keyboard ---------- */
const KEYMAP = { Backspace: 'Backspace', Delete: 'Clear', Enter: 'Enter', NumpadEnter: 'Enter', Escape: 'Escape', Tab: 'Skip' };
document.addEventListener('keydown', (e) => {
  const tag = (e.target.tagName || '').toLowerCase();
  const typing = tag === 'input' || tag === 'select' || tag === 'textarea';
  if (e.ctrlKey || e.metaKey || e.altKey) return;

  if (view === 'game') {
    if (G && G.paused) {
      if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); togglePause(false); }
      else if (e.key.toLowerCase() === 'r') { e.preventDefault(); restartGame(); }
      else if (e.key.toLowerCase() === 'q') { e.preventDefault(); quitGame(); }
      return;
    }
    let k = null;
    if (/^[0-9]$/.test(e.key)) k = e.key;
    else if (KEYMAP[e.key]) k = KEYMAP[e.key];
    if (k) {
      e.preventDefault();
      onKey(k);
      const btn = $(`#keypad [data-k="${k}"]`); if (btn) flashKey(btn);
    }
    return;
  }
  if (typing) return;
  if (view === 'home') {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startGame(); }
    else if (/^[1-5]$/.test(e.key)) { S.mode = Object.keys(MODES)[+e.key - 1]; save(); renderHome(); }
  } else if (view === 'results') {
    if (e.key === 'Enter' || e.key.toLowerCase() === 'r') { e.preventDefault(); replay(); }
    else if (e.key === 'Escape') show('home');
    else if (e.key.toLowerCase() === 'd' && lastSession) drillSession(lastSession);
  } else if (e.key === 'Escape') show('home');
});

/* ---------- Wiring ---------- */
function init() {
  load();
  applyAppearance();
  $$('[data-nav]').forEach((b) => b.onclick = () => show(b.dataset.nav));
  $('#installBtn').onclick = doInstall;
  $('#startBtn').onclick = () => startGame();
  $('#pauseBtn').onclick = () => togglePause(true);
  $('#skipBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); onSkip(); });
  $('#resumeBtn').onclick = () => togglePause(false);
  $('#restartBtn').onclick = restartGame;
  $('#finishBtn').onclick = () => endGame(true);
  $('#quitBtn').onclick = quitGame;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && G && G.started && !G.ended) togglePause(true);
    else if (!document.hidden && G && G.started && !G.ended) lockScreen(true);
  });
  window.addEventListener('resize', () => { if (view === 'stats') { renderHeat(); } });
  show('home');
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => { });
  }
}
init();
