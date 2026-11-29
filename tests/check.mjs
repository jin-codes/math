// 장면 자동 점검: 브라우저 없이 Node에서 모든 장면을 여러 값으로 돌려 보고
//  1) 결과(설명 글, 식, 라벨)를 저장해 둔 스냅샷과 글자 하나까지 비교하고
//  2) 오류·NaN·"1x" 같은 표기 실수를 찾아요.
//
//   node tests/check.mjs            → 비교 + 표기 점검 (다르면 실패)
//   node tests/check.mjs --update   → 지금 결과를 새 스냅샷으로 저장
//
// 스크립트 목록은 앱 페이지(public/app/index.html, public/ko/app/index.html)의
// <script> 순서를 그대로 읽어서, 페이지 구성이 바뀌어도 따라가요.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUB = path.join(ROOT, 'public');
const SNAP_DIR = path.join(ROOT, 'tests', 'snapshots');
const UPDATE = process.argv.includes('--update');
const RANDOM_SETS = 30; // 장면마다 기본값 + 무작위 값 묶음 수

const PAGES = { en: 'app/index.html', ko: 'ko/app/index.html' };
// 화면(DOM)을 다루는 파일은 빼고, 계산·장면 파일만 실행
const SKIP = /(-app|tabs|glossary)\.js$|\/app\.js$/;

// ---------- 가짜 브라우저 ----------
function fakeCtx() {
  const store = {};
  return new Proxy(store, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'measureText') return (s) => ({ width: String(s).length * 7 });
      if (k === 'getLineDash') return () => [];
      return () => {};
    },
    set(t, k, v) { t[k] = v; return true; },
  });
}
function fakeCanvas(w = 900, h = 600) {
  return {
    width: w, height: h, style: {},
    getContext: () => fakeCtx(),
    addEventListener() {}, removeEventListener() {}, setPointerCapture() {},
    hasAttribute: () => false, setAttribute() {}, after() {}, classList: { add() {}, remove() {}, toggle() {} },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: w, height: h }),
    parentElement: { getBoundingClientRect: () => ({ left: 0, top: 0, width: w, height: h }) },
  };
}

function loadPage(lang) {
  const html = fs.readFileSync(path.join(PUB, PAGES[lang]), 'utf8');
  const dir = path.dirname(path.join(PUB, PAGES[lang]));
  const srcs = [...html.matchAll(/<script src="([^"?]+)/g)].map((m) => path.resolve(dir, m[1]));
  const ctx = {
    console, Math, JSON, Number, String, Array, Object, Set, Map, Error, isFinite, isNaN, parseFloat, parseInt,
    devicePixelRatio: 1,
    ResizeObserver: class { observe() {} },
    requestAnimationFrame: () => 0, cancelAnimationFrame() {},
    document: { querySelector: () => null, createElement: () => fakeCanvas() },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  const loaded = [];
  for (const file of srcs) {
    if (SKIP.test(file.replaceAll('\\', '/'))) continue;
    vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: path.relative(ROOT, file) });
    loaded.push(path.relative(PUB, file));
  }
  return { ctx, loaded };
}

// ---------- 값 만들기 ----------
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const round = (v) => Math.round(v * 1000) / 1000;
function pick(r, min, max, step) {
  const n = Math.round((max - min) / step);
  return round(min + Math.floor(r() * (n + 1)) * step);
}
// params: [{id,min,max,step,value}] 형식
function valueSets(params, seed, extra = {}) {
  const r = rng(seed), sets = [];
  const base = Object.fromEntries(params.map((p) => [p.id, p.value]));
  sets.push({ ...base, ...extra });
  for (let i = 0; i < RANDOM_SETS; i++) {
    const v = {};
    for (const p of params) v[p.id] = i < 3 ? (i === 0 ? p.min : i === 1 ? p.max : p.value) : pick(r, p.min, p.max, p.step || 1);
    sets.push({ ...v, ...extra });
  }
  return sets;
}
const noFn = (k, v) => (typeof v === 'function' ? undefined : v);
const meta = (obj) => JSON.parse(JSON.stringify(obj, noFn)); // 장면의 글자 정보(이름, 라벨 등)
function attempt(f) { try { return f(); } catch (e) { return `ERR: ${e.message}`; } }

// ---------- 탭별로 돌리기 ----------
function runFunctions(W) {
  const out = {};
  for (const p of W.PRESETS) {
    const params = Object.entries(p.params).map(([id, [min, max, value]]) => ({ id, min, max, value, step: 1 }));
    out[p.id] = { meta: meta(p), runs: valueSets(params, 11).map((v) => ({ v, r: attempt(() => meta(p.info(v))) })) };
  }
  return out;
}

function runEquations(W) {
  const out = {};
  for (const s of W.EQ_SCENES) {
    const sel = s.select ? s.select.options.map(([o]) => ({ [s.select.id]: o })) : [{}];
    const runs = [];
    for (const extra of sel) for (const v of valueSets(s.params, 13, extra)) {
      runs.push({ v, eq: attempt(() => s.equation(v)), r: attempt(() => meta(s.solve(v))) });
    }
    out[s.id] = { meta: meta(s), runs };
  }
  return out;
}

function runCalculus(W) {
  const out = {};
  for (const s of W.CALC_SCENES) {
    const c = W.MathParser.compile(s.expr);
    const fn = (x) => c.fn(x, {});
    const sel = s.select ? s.select.options.map(([o]) => ({ [s.select.id]: o })) : [{}];
    const tog = (s.toggles || []).map((t) => ({ [t.id]: true }));
    const runs = [];
    for (const extra of [...sel, ...tog]) for (const v of valueSets(s.params, 17, extra)) {
      runs.push({ v, r: attempt(() => meta(s.solve(v, fn))) });
    }
    out[s.id] = { meta: meta(s), runs };
  }
  return out;
}

function runGeometry(W) {
  const out = {};
  const board = new W.Board(fakeCanvas());
  board.w = 900; board.h = 600; board.scale = 48;
  for (const s of W.GEO_SCENES) {
    const r = rng(19);
    const base = Object.fromEntries((s.controls || []).map((c) => [c.id, c.value]));
    const optsList = [base, ...(s.controls || []).filter((c) => c.type === 'check').map((c) => ({ ...base, [c.id]: !c.value }))];
    const runs = [];
    for (const opts of optsList) {
      for (let i = 0; i <= RANDOM_SETS; i++) {
        const st = s.init();
        const pts = st.points;
        if (i > 0) for (const name of st.drag || []) {
          const moved = { x: round(pts[name].x + (r() - 0.5) * 6), y: round(pts[name].y + (r() - 0.5) * 6) };
          pts[name] = s.constrain ? s.constrain(name, moved, pts, opts) : moved;
        }
        board.points = pts;
        const rounded = Object.fromEntries(Object.entries(pts).map(([k, p]) => [k, [round(p.x), round(p.y)]]));
        runs.push({ pts: rounded, opts, r: attempt(() => s.draw(board, pts, opts)) });
      }
    }
    out[s.id] = { meta: meta(s), runs };
  }
  return out;
}

function runAlgebra(W) {
  const out = {};
  const ctx = fakeCtx();
  for (const s of W.ALG_SCENES) {
    const runs = [];
    for (const v of valueSets(s.params, 23)) {
      const opts = s.select ? (typeof s.select.options === 'function' ? s.select.options(v) : s.select.options) : [[null]];
      for (const [o] of opts) {
        const vv = s.select ? { ...v, [s.select.id]: o } : v;
        runs.push({ v: vv, eq: attempt(() => (s.equation ? s.equation(vv) : '')), r: attempt(() => s.draw(ctx, 900, 600, vv)) });
      }
    }
    out[s.id] = { meta: meta(s), runs };
  }
  return out;
}

function runAll(lang) {
  const { ctx: W, loaded } = loadPage(lang);
  const res = { files: loaded };
  if (W.PRESETS) res.func = runFunctions(W);
  if (W.ALG_SCENES) res.alg = runAlgebra(W);
  if (W.GEO_SCENES) res.geo = runGeometry(W);
  if (W.EQ_SCENES) res.eq = runEquations(W);
  if (W.CALC_SCENES) res.calc = runCalculus(W);
  if (W.SAT_SCENES) res.sat = meta(W.SAT_SCENES);
  return res;
}

// ---------- 표기 점검 ----------
const LINT = [
  [/NaN/, 'NaN'],
  [/(?<!(= |slope |\|))\bundefined\b/, 'undefined'], // "f(1) = undefined", "slope undefined", 표 칸의 undefined는 일부러 쓴 영어
  [/\[object Object\]/, '[object Object]'],
  [/^ERR: /, 'exception'],
  [/\+ −|− −|\+ \+/, 'double sign (+ −)'],
  [/(^|[^0-9.a-zA-Z])1x(?![0-9])/, '1x instead of x'],
  [/−1x(?![0-9])/, '−1x instead of −x'],
];
function lint(lang, res) {
  const found = new Map();
  const walk = (node, where) => {
    if (typeof node === 'string') {
      const text = node.replace(/<[^>]*>/g, '|'); // 태그 자리는 | 로 (표 칸 구분)
      for (const [re, label] of LINT) if (re.test(text)) {
        const key = `${label} @ ${where}`;
        if (!found.has(key)) found.set(key, text.replace(/\|+/g, ' ').replace(/\s+/g, ' ').slice(0, 140));
      }
    } else if (node && typeof node === 'object') {
      for (const [k, v] of Object.entries(node)) walk(v, /^(func|alg|geo|eq|calc|sat)$/.test(k) || where.split('/').length < 2 ? (where ? `${where}/${k}` : k) : where);
    }
  };
  walk(res, lang);
  return found;
}

// ---------- 비교 ----------
function firstDiff(a, b, where = '') {
  if (JSON.stringify(a) === JSON.stringify(b)) return null;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return { where, before: a, after: b };
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const d = firstDiff(a[k], b[k], `${where}/${k}`);
    if (d) return d;
  }
  return { where, before: a, after: b };
}
const short = (v) => { const s = typeof v === 'string' ? v : JSON.stringify(v); return s && s.length > 300 ? s.slice(0, 300) + '…' : s; };

let failed = false;
fs.mkdirSync(SNAP_DIR, { recursive: true });
for (const lang of Object.keys(PAGES)) {
  const res = runAll(lang);
  const { files, ...data } = res;
  const count = Object.values(data).reduce((n, tab) => n + (Array.isArray(tab) ? tab.length : Object.values(tab).reduce((m, s) => m + (s.runs ? s.runs.length : 0), 0)), 0);
  const file = path.join(SNAP_DIR, `${lang}.json`);
  console.log(`\n[${lang}] ${files.length} files, ${count} runs`);

  const issues = lint(lang, data);
  if (issues.size) {
    console.log(`  notation check: ${issues.size} issue(s)`);
    for (const [k, v] of [...issues].slice(0, 15)) console.log(`   - ${k}\n       ${v}`);
  } else console.log('  notation check: ok');

  if (UPDATE || !fs.existsSync(file)) {
    fs.writeFileSync(file, JSON.stringify(data, null, 1) + '\n');
    console.log(`  snapshot written: ${path.relative(ROOT, file)}`);
    continue;
  }
  const before = JSON.parse(fs.readFileSync(file, 'utf8'));
  const d = firstDiff(before, data);
  if (d) {
    failed = true;
    console.log(`  SNAPSHOT DIFFERS at ${d.where}\n    before: ${short(d.before)}\n    after:  ${short(d.after)}`);
    console.log('  (if the change is intended, run with --update)');
  } else console.log('  snapshot: same');
}
process.exit(failed ? 1 : 0);
