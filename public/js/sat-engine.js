// SAT 요령 탭의 식 엔진: 한 줄 입력을 해석해서 그릴 수 있는 형태로 바꿈
// 지원: y = f(x) / f(x) / f(x) = g(x) (양변) / x·y 식(원, 3x+2y=12) / 부등식 영역 / 점 (a, b) / 표 회귀
(function () {
  const OPS = [['<=', '≤'], ['>=', '≥'], ['≤', '≤'], ['≥', '≥'], ['<', '<'], ['>', '>'], ['=', '=']];

  // 괄호 밖에 있는 부등호/등호 하나 찾기
  function splitRelation(s) {
    let depth = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === '(') depth++;
      else if (c === ')') depth--;
      else if (depth === 0) {
        for (const [tok, op] of OPS) {
          if (s.startsWith(tok, i)) {
            const rest = s.slice(i + tok.length);
            if (/[<>=≤≥]/.test(rest.replace(/\([^)]*\)/g, ''))) throw new Error('Use only one = or inequality sign per line');
            return { lhs: s.slice(0, i), op, rhs: rest };
          }
        }
      }
    }
    return null;
  }

  // "(a, b)" → ['a', 'b'] (괄호 안 최상위 쉼표)
  function splitPoint(s) {
    const t = s.trim();
    if (!t.startsWith('(') || !t.endsWith(')')) return null;
    const inner = t.slice(1, -1);
    let depth = 0;
    for (let i = 0; i < inner.length; i++) {
      if (inner[i] === '(') depth++;
      else if (inner[i] === ')') { depth--; if (depth < 0) return null; }
      else if (inner[i] === ',' && depth === 0) return [inner.slice(0, i), inner.slice(i + 1)];
    }
    return null;
  }

  const compile = (src) => {
    if (!src.trim()) throw new Error('Something is missing on one side');
    return window.MathParser.compile(src);
  };
  const usesY = (c) => c.params.includes('y');
  const paramsOf = (...cs) => [...new Set(cs.flatMap((c) => c.params))].filter((p) => p !== 'y').sort();
  const isFnName = (s) => /^\s*(y|[a-z]\s*\(\s*x\s*\))\s*$/i.test(s);
  const flip = { '<': '>', '>': '<', '≤': '≥', '≥': '≤', '=': '=' };

  // F(x, y) 가 y에 대해 일차이면 y = … 로 바꿔서 함수처럼 다룸 (예: 3x + 2y = 12)
  function linearInY(F) {
    return (sc) => {
      for (const x of [-3.7, 0.3, 2.9]) {
        const f0 = F(x, 0, sc), f1 = F(x, 1, sc), f2 = F(x, 2, sc);
        if (!isFinite(f0) || !isFinite(f1) || !isFinite(f2)) return false;
        if (Math.abs(f2 - 2 * f1 + f0) > 1e-9 * (1 + Math.abs(f0) + Math.abs(f1))) return false;
        if (Math.abs(f1 - f0) < 1e-12) return false; // y가 실제로는 사라짐 (예: x = 3)
      }
      return true;
    };
  }

  // 한 줄 → 해석 결과
  function parseLine(text) {
    const s = text.trim();
    if (!s) return { type: 'empty', params: [] };

    const pt = splitPoint(s);
    if (pt) {
      const cx = compile(pt[0]), cy = compile(pt[1]);
      if (usesY(cx) || usesY(cy)) throw new Error('A point needs numbers, e.g. (2, 5)');
      return { type: 'point', px: (sc) => cx.fn(0, sc), py: (sc) => cy.fn(0, sc), params: paramsOf(cx, cy) };
    }

    const rel = splitRelation(s);
    if (!rel) {
      const c = compile(s);
      if (usesY(c)) throw new Error('Add = or an inequality sign to use y');
      return { type: 'curve', fn: (x, sc) => c.fn(x, sc), op: null, params: paramsOf(c) };
    }

    let { lhs, op, rhs } = rel;
    // y가 오른쪽에 있으면 뒤집기: f(x) < y → y > f(x)
    if (isFnName(rhs) && !isFnName(lhs)) { [lhs, rhs] = [rhs, lhs]; op = flip[op]; }

    if (isFnName(lhs)) {
      const c = compile(rhs);
      if (!usesY(c)) return { type: 'curve', fn: (x, sc) => c.fn(x, sc), op: op === '=' ? null : op, params: paramsOf(c) };
    }

    const L = compile(lhs), R = compile(rhs);
    const F = (x, y, sc) => L.fn(x, { ...sc, y }) - R.fn(x, { ...sc, y });
    const params = paramsOf(L, R);

    const justX = lhs.trim() === 'x' || rhs.trim() === 'x'; // x = 3 은 세로선으로
    if (!usesY(L) && !usesY(R) && op === '=' && !justX) {
      // x에 대한 방정식: 양변을 각각 그려서 교점이 해
      return { type: 'sides', left: (x, sc) => L.fn(x, sc), right: (x, sc) => R.fn(x, sc), params };
    }
    if (op === '=') {
      const lin = linearInY(F);
      return {
        type: 'implicit', F, op, params,
        // y에 대해 일차이면 함수로도 쓸 수 있게 (교점 찾기용)
        asFn: (sc) => (lin(sc) ? (x) => { const f0 = F(x, 0, sc), f1 = F(x, 1, sc); return -f0 / (f1 - f0); } : null),
      };
    }
    return { type: 'implicit', F, op, params, asFn: () => null };
  }

  // ---------- 회귀 ----------
  function solve3(A, b) { // 3x3 가우스 소거
    const M = A.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < 3; c++) {
      let p = c; for (let r = c + 1; r < 3; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]];
      if (Math.abs(M[c][c]) < 1e-12) return null;
      for (let r = 0; r < 3; r++) if (r !== c) { const k = M[r][c] / M[c][c]; for (let j = c; j < 4; j++) M[r][j] -= k * M[c][j]; }
    }
    return [M[0][3] / M[0][0], M[1][3] / M[1][1], M[2][3] / M[2][2]];
  }
  function r2(xs, ys, f) {
    const my = ys.reduce((a, b) => a + b, 0) / ys.length;
    const ssr = xs.reduce((s, x, i) => s + (ys[i] - f(x)) ** 2, 0), sst = ys.reduce((s, y) => s + (y - my) ** 2, 0);
    return sst === 0 ? 1 : 1 - ssr / sst;
  }
  // 반환: { fn, text, r2 } 또는 { error }
  function regress(xs, ys, kind) {
    const n = xs.length;
    const fmt = (v) => window.Graph.fmt(v);
    if (kind === 'linear') {
      if (n < 2) return { error: 'Needs at least 2 points' };
      const mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
      let sxy = 0, sxx = 0;
      xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) ** 2; });
      if (sxx === 0) return { error: 'x values must differ' };
      const m = sxy / sxx, b = my - m * mx, fn = (x) => m * x + b;
      return { fn, text: `y = ${fmt(m)}x ${b < 0 ? '−' : '+'} ${fmt(Math.abs(b))}`, r2: r2(xs, ys, fn) };
    }
    if (kind === 'quadratic') {
      if (n < 3) return { error: 'Needs at least 3 points' };
      const S = (p) => xs.reduce((s, x) => s + x ** p, 0), T = (p) => xs.reduce((s, x, i) => s + x ** p * ys[i], 0);
      const co = solve3([[S(4), S(3), S(2)], [S(3), S(2), S(1)], [S(2), S(1), n]], [T(2), T(1), T(0)]);
      if (!co) return { error: 'Points do not determine a parabola' };
      const [a, b, c] = co, fn = (x) => a * x * x + b * x + c;
      return { fn, text: `y = ${fmt(a)}x² ${b < 0 ? '−' : '+'} ${fmt(Math.abs(b))}x ${c < 0 ? '−' : '+'} ${fmt(Math.abs(c))}`, r2: r2(xs, ys, fn) };
    }
    if (kind === 'exponential') {
      if (n < 2) return { error: 'Needs at least 2 points' };
      if (ys.some((y) => y <= 0)) return { error: 'Exponential fit needs all y > 0' };
      const lin = regress(xs, ys.map(Math.log), 'linear');
      if (lin.error) return lin;
      const A = Math.exp(lin.fn(0)), B = Math.exp(lin.fn(1) - lin.fn(0)), fn = (x) => A * B ** x;
      return { fn, text: `y = ${fmt(A)} · ${fmt(B)}ˣ`, r2: r2(xs, ys, fn) };
    }
    return null;
  }

  window.SatEngine = { parseLine, regress };
})();
