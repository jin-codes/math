// 방정식·부등식 장면. 각 장면: 계수(params) → 식 표시, 그래프, 풀이 과정
(function () {
  const C = { blue: '#3e63dd', red: '#e5484d', green: '#30a46c', orange: '#f76b15', purple: '#8e4ec6', gray: '#8a90a0' };
  const MINUS = '−';
  const EPS = 1e-9;

  // ---------- 숫자/식 표시 ----------
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  const isInt = (v) => Math.abs(v - Math.round(v)) < EPS;
  const neg = (s) => s.replace(/^-/, MINUS);

  // 분수로 나타낼 수 있으면 분수로 (분모 ≤ 60)
  function frac(v) {
    if (!isFinite(v)) return '?';
    if (isInt(v)) return neg(String(Math.round(v)));
    for (let d = 2; d <= 60; d++) {
      if (isInt(v * d)) {
        const n = Math.round(v * d), g = gcd(n, d);
        return `${n < 0 ? MINUS : ''}${Math.abs(n) / g}/${d / g}`;
      }
    }
    return neg(String(Math.round(v * 100) / 100));
  }
  const approx = (v) => neg(String(Math.round(v * 100) / 100));

  // [[계수, 'x²'], [계수, 'x'], [계수, '']] → "2x² − 3x + 1"
  function poly(terms) {
    let out = '';
    for (const [c, v] of terms) {
      if (Math.abs(c) < EPS) continue;
      const abs = Math.abs(c);
      const num = v && Math.abs(abs - 1) < EPS ? '' : frac(abs);
      const body = num + v;
      if (!out) out = (c < 0 ? MINUS : '') + body;
      else out += (c < 0 ? ` ${MINUS} ` : ' + ') + body;
    }
    return out || '0';
  }

  // 이차방정식 ax² + bx + c = 0 의 근 (가능하면 정확한 꼴)
  function quadRoots(a, b, c) {
    const D = b * b - 4 * a * c;
    const res = { D, real: [], text: [] };
    const ints = [a, b, c].every(isInt);
    if (Math.abs(D) < EPS) {
      res.real = [-b / (2 * a)];
      res.text = [frac(-b / (2 * a))];
      res.kind = 'double';
      return res;
    }
    const sq = Math.sqrt(Math.abs(D));
    if (D > 0) res.real = [(-b - sq) / (2 * a), (-b + sq) / (2 * a)].sort((x, y) => x - y);
    res.kind = D > 0 ? 'two' : 'complex';
    if (D > 0 && isInt(sq)) { res.text = res.real.map(frac); return res; }
    if (!ints) {
      res.text = D > 0 ? res.real.map(approx) : [`${approx(-b / (2 * a))} ± ${approx(Math.abs(sq / (2 * a)))}i`];
      return res;
    }
    // √|D| = k√m 로 간단히
    let m = Math.round(Math.abs(D)), k = 1;
    for (let f = 2; f * f <= m; f++) while (m % (f * f) === 0) { m /= f * f; k *= f; }
    let p = -b, den = 2 * a;
    const g = gcd(gcd(p, k), den);
    p /= g; k /= g; den /= g;
    if (den < 0) { p = -p; den = -den; }
    const rad = (m === 1 ? '' : `√${m}`) + (D < 0 ? 'i' : '');
    const kr = (k === 1 && rad ? '' : k) + rad;
    let t = p === 0 ? `±${kr}` : `${neg(String(p))} ± ${kr}`;
    if (den !== 1) t = p === 0 ? `±${kr}/${den}` : `(${t})/${den}`;
    res.text = [t];
    if (D > 0) {
      res.textApprox = res.real.map(approx);
      // 두 근을 따로 쓴 꼴 (작은 근 먼저; 분모를 양수로 맞췄으니 '−' 쪽이 작음)
      const one = (s) => {
        const u = p === 0 ? `${s === '−' ? MINUS : ''}${kr}` : `${neg(String(p))} ${s} ${kr}`;
        return den === 1 ? u : p === 0 ? `${u}/${den}` : `(${u})/${den}`;
      };
      res.each = [one(MINUS), one('+')];
    }
    return res;
  }

  const sqv = (v, c) => (Math.abs(c) < EPS ? `${v}²` : `(${poly([[1, v], [-c, '']])})²`); // (x − a)²
  const sw = (c) => `<span class="swatch" style="background:${c}"></span>`;
  const m = (s) => `<span class="m">${s}</span>`;

  // 그래프 위 보조 그림
  const draw = {
    point(g, x, y, color, label) {
      const ctx = g.ctx, [px, py] = g.toPx(x, y);
      ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
      if (label) {
        ctx.font = '600 12px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
        const w = ctx.measureText(label).width;
        ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(px + 8, py - 24, w + 8, 18);
        ctx.fillStyle = color; ctx.fillText(label, px + 12, py - 9);
      }
    },
    dashed(g, x1, y1, x2, y2, color) {
      const ctx = g.ctx, [a, b] = g.toPx(x1, y1), [c, d] = g.toPx(x2, y2);
      ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.7;
      ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); ctx.restore();
    },
    vline(g, x, color, width = 2.5) {
      const ctx = g.ctx, [px] = g.toPx(x, 0);
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, g.h); ctx.stroke();
    },
    circle(g, cx, cy, r, color) {
      const ctx = g.ctx, [px, py] = g.toPx(cx, cy);
      ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.fillStyle = color + '12';
      ctx.beginPath(); ctx.arc(px, py, r * g.view.scale, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    },
    // x축 위의 구간 강조 (수직선). lo/hi가 ±Infinity면 화면 끝까지
    axisRange(g, lo, hi, loIn, hiIn, color) {
      const ctx = g.ctx, [, y0] = g.toPx(0, 0);
      const a = lo === -Infinity ? -10 : g.toPx(lo, 0)[0], b = hi === Infinity ? g.w + 10 : g.toPx(hi, 0)[0];
      ctx.strokeStyle = color; ctx.lineWidth = 6; ctx.globalAlpha = 0.75;
      ctx.beginPath(); ctx.moveTo(a, y0); ctx.lineTo(b, y0); ctx.stroke(); ctx.globalAlpha = 1;
      const end = (x, filled) => {
        ctx.beginPath(); ctx.arc(x, y0, 6, 0, Math.PI * 2);
        ctx.fillStyle = filled ? color : '#fff'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = color; ctx.stroke();
      };
      if (lo !== -Infinity) end(a, loIn);
      if (hi !== Infinity && hi !== lo) end(b, hiIn);
    },
    // 곡선과 x축 사이 칠하기
    fillBetween(g, fn, lo, hi, color) {
      const ctx = g.ctx;
      const x0 = Math.max(lo, g.toWorld(0, 0)[0]), x1 = Math.min(hi, g.toWorld(g.w, 0)[0]);
      if (x1 <= x0) return;
      ctx.fillStyle = color; ctx.globalAlpha = 0.13; ctx.beginPath();
      const [sx, sy] = g.toPx(x0, 0); ctx.moveTo(sx, sy);
      const n = 200;
      for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; const [px, py] = g.toPx(x, fn(x)); ctx.lineTo(px, Math.max(-1e4, Math.min(1e4, py))); }
      const [ex, ey] = g.toPx(x1, 0); ctx.lineTo(ex, ey); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    },
  };

  const scenes = [];

  // ---------------------------------------------------------------- 일차방정식
  scenes.push({
    id: 'linear', group: T('eq.linear', 'Linear'), name: T('eq.linear-equation', 'Linear equation'),
    params: [
      { id: 'a', label: 'a', min: -6, max: 6, value: 2 }, { id: 'b', label: 'b', min: -10, max: 10, value: 3 },
      { id: 'c', label: 'c', min: -6, max: 6, value: -1 }, { id: 'd', label: 'd', min: -10, max: 10, value: 9 },
    ],
    equation: ({ a, b, c, d }) => `<span class="lhs">${poly([[a, 'x'], [b, '']])}</span> = <span class="rhs">${poly([[c, 'x'], [d, '']])}</span>`,
    solve({ a, b, c, d }) {
      const A = a - c, B = d - b;
      const items = [
        { color: C.blue, fn: (x) => a * x + b },
        { color: C.red, fn: (x) => c * x + d },
      ];
      const steps = [
        T('eq.move-x-terms-to', 'Move x terms to the left and constants to the right (a term <b>changes sign</b> when it crosses =)<br>{0}', m(`${poly([[a, 'x'], [-c, 'x']])} = ${poly([[d, ''], [-b, '']])}`)),
        T('eq.simplify', 'Simplify: {0}', m(`${poly([[A, 'x']])} = ${frac(B)}`)),
      ];
      let answer, overlay;
      if (Math.abs(A) > EPS) {
        const x = B / A, y = a * x + b;
        const par = (v) => (v < 0 ? `(${frac(v)})` : frac(v));
        steps.push(T('eq.divide-both-sides-by', 'Divide both sides by {0}: {1}', par(A), m(`x = ${par(B)} ÷ ${par(A)}`)));
        answer = T('eq.solution', 'Solution: {0}', m(`x = ${frac(x)}`));
        overlay = (g) => {
          draw.dashed(g, x, y, x, 0, C.green);
          draw.point(g, x, y, C.purple, `(${frac(x)}, ${frac(y)})`);
          draw.point(g, x, 0, C.green, `x = ${frac(x)}`);
        };
      } else if (Math.abs(B) < EPS) {
        answer = T('eq.infinitely-many-solutions-an', '<b>Infinitely many solutions</b> (an identity) — the two lines coincide');
      } else {
        answer = T('eq.no-solution-no-x', '<b>No solution</b> — no x makes {0} true. The two lines are parallel', m(`0·x = ${frac(B)}`));
      }
      return {
        items, overlay,
        info: `
          ${T('eq.left-side-nbsp-right', '<p>{0}Left side {1} &nbsp; {2}Right side {3}</p>', sw(C.blue), m('y = ' + poly([[a, 'x'], [b, '']])), sw(C.red), m('y = ' + poly([[c, 'x'], [d, '']])))}
          <ol class="steps">${steps.map((s) => `<li>${s}</li>`).join('')}</ol>
          <div class="answer">${answer}</div>
          ${T('eq.graph-each-side-as', '<p class="hint">Graph each side as a line: the x-coordinate where they meet is the solution.</p>')}`,
      };
    },
  });

  // ---------------------------------------------------------------- 연립일차방정식
  scenes.push({
    id: 'system', group: T('eq.linear', 'Linear'), name: T('eq.system-of-linear-equations', 'System of linear equations'),
    params: [
      { id: 'a1', label: 'a', min: -6, max: 6, value: 1 }, { id: 'b1', label: 'b', min: -6, max: 6, value: 1 }, { id: 'c1', label: 'c', min: -12, max: 12, value: 5 },
      { id: 'a2', label: 'd', min: -6, max: 6, value: 2 }, { id: 'b2', label: 'e', min: -6, max: 6, value: -1 }, { id: 'c2', label: 'f', min: -12, max: 12, value: 1 },
    ],
    equation: (p) => `<span class="lhs">${poly([[p.a1, 'x'], [p.b1, 'y']])} = ${frac(p.c1)}</span><br><span class="rhs">${poly([[p.a2, 'x'], [p.b2, 'y']])} = ${frac(p.c2)}</span>`,
    solve({ a1, b1, c1, a2, b2, c2 }) {
      const items = [], verticals = [];
      const line = (a, b, c, color) => {
        if (Math.abs(b) > EPS) items.push({ color, fn: (x) => (c - a * x) / b });
        else if (Math.abs(a) > EPS) verticals.push([c / a, color]);
      };
      line(a1, b1, c1, C.blue); line(a2, b2, c2, C.red);
      const D = a1 * b2 - a2 * b1;
      const slope = (a, b) => (Math.abs(b) < EPS ? (Math.abs(a) < EPS ? T('eq.not-a-line', '— (not a line)') : T('eq.undefined-vertical-line', 'undefined (vertical line)')) : frac(-a / b));
      let answer, pt = null;
      const zero1 = Math.abs(a1) < EPS && Math.abs(b1) < EPS, zero2 = Math.abs(a2) < EPS && Math.abs(b2) < EPS;
      if (zero1 || zero2) {
        // x, y가 모두 사라진 식: 0 = c
        const bad = (zero1 && Math.abs(c1) > EPS) || (zero2 && Math.abs(c2) > EPS);
        answer = bad ? T('eq.no-solution-both-x', '<b>No solution</b> — both x and y coefficients are 0 but the right side is not, so the equation is false')
          : zero1 && zero2 ? T('eq.every-x-y-is', '<b>Every (x, y) is a solution</b> — both equations are 0 = 0')
            : T('eq.infinitely-many-solutions-0', '<b>Infinitely many solutions</b> — 0 = 0 is always true, so every point on the other line is a solution');
      } else if (Math.abs(D) > EPS) {
        const x = (c1 * b2 - c2 * b1) / D, y = (a1 * c2 - a2 * c1) / D;
        pt = [x, y];
        answer = T('eq.solution-the-lines-meet', 'Solution: {0} — the lines meet at <b>one point</b>', m(`x = ${frac(x)}, y = ${frac(y)}`));
      } else {
        const same = Math.abs(a1 * c2 - a2 * c1) < EPS && Math.abs(b1 * c2 - b2 * c1) < EPS;
        answer = same ? T('eq.infinitely-many-solutions-the', '<b>Infinitely many solutions</b> — the two lines coincide') : T('eq.no-solution-the-lines', '<b>No solution</b> — the lines are parallel (same slope, different y-intercepts)');
      }
      // 가감법 풀이 (y 소거)
      const steps = [];
      if (Math.abs(b1) > EPS && Math.abs(b2) > EPS && Math.abs(D) > EPS) {
        const k1 = b2, k2 = b1;
        steps.push(T('eq.match-the-y-coefficients', 'Match the y coefficients: multiply the first equation by {0} and the second by {1}', frac(k1), frac(k2)));
        steps.push(`${m(`${poly([[a1 * k1, 'x'], [b1 * k1, 'y']])} = ${frac(c1 * k1)}`)}<br>${m(`${poly([[a2 * k2, 'x'], [b2 * k2, 'y']])} = ${frac(c2 * k2)}`)}`);
        steps.push(T('eq.subtract-to-eliminate-y', 'Subtract to eliminate y: {0} → {1}', m(`${poly([[D, 'x']])} = ${frac(c1 * k1 - c2 * k2)}`), m(`x = ${frac(pt[0])}`)));
        steps.push(T('eq.substitute-x-into-the', 'Substitute x into the first equation: {0}', m(`y = ${frac(pt[1])}`)));
      } else if (Math.abs(D) > EPS) {
        steps.push(T('eq.one-equation-has-no', 'One equation has no y: solve it for x, then substitute into the other'));
      }
      return {
        items,
        overlay: (g) => {
          for (const [x, color] of verticals) draw.vline(g, x, color);
          if (pt) {
            draw.dashed(g, pt[0], pt[1], pt[0], 0, C.gray); draw.dashed(g, pt[0], pt[1], 0, pt[1], C.gray);
            draw.point(g, pt[0], pt[1], C.purple, `(${frac(pt[0])}, ${frac(pt[1])})`);
          }
        },
        info: `
          ${T('eq.slope-nbsp-slope', '<p>{0}slope {1} &nbsp; {2}slope {3}</p>', sw(C.blue), slope(a1, b1), sw(C.red), slope(a2, b2))}
          ${steps.length ? `<ol class="steps">${steps.map((s) => `<li>${s}</li>`).join('')}</ol>` : ''}
          <div class="answer">${answer}</div>
          ${T('eq.each-linear-equation-is', '<p class="hint">Each linear equation is a line; their intersection solves the system. Try making them parallel.</p>')}`,
      };
    },
  });

  // ---------------------------------------------------------------- 이차방정식
  scenes.push({
    id: 'quadratic', group: T('eq.quadratic-intersections', 'Quadratic & intersections'), name: T('eq.quadratic-equation', 'Quadratic equation'),
    params: [
      { id: 'a', label: 'a', min: -5, max: 5, value: 1, nonzero: true },
      { id: 'b', label: 'b', min: -10, max: 10, value: -2 },
      { id: 'c', label: 'c', min: -10, max: 10, value: -3 },
    ],
    equation: ({ a, b, c }) => `${poly([[a, 'x²'], [b, 'x'], [c, '']])} = 0`,
    solve({ a, b, c }) {
      if (Math.abs(a) < EPS) return { items: [], info: T('eq.with-a-0-it', '<p>With a = 0 it is not a quadratic equation.</p>') };
      const r = quadRoots(a, b, c);
      const items = [{ color: C.blue, fn: (x) => a * x * x + b * x + c }];
      const steps = [
        T('eq.discriminant', '<b>Discriminant</b> {0}', m(`D = b² − 4ac = (${frac(b)})² − 4·(${frac(a)})·(${frac(c)}) = ${frac(r.D)}`)),
        r.kind === 'two' ? T('eq.d-0-two-distinct', 'D > 0 → <b>two distinct real roots</b> (the graph meets the x-axis twice)')
          : r.kind === 'double' ? T('eq.d-0-a-double', 'D = 0 → <b>a double root</b> (the graph touches the x-axis)')
            : T('eq.d-two-complex-roots', 'D < 0 → <b>two complex roots</b> (the graph does not meet the x-axis)'),
        T('eq.quadratic-formula', '<b>Quadratic formula</b> {0}', m('x = (−b ± √D) / 2a')),
      ];
      let answer;
      if (r.kind === 'double') answer = T('eq.double-root', '{0} (double root)', m(`x = ${r.text[0]}`));
      else if (r.text.length === 2) answer = T('eq.or', '{0} or {1}', m(`x = ${r.text[0]}`), m(`x = ${r.text[1]}`));
      else answer = `${m(`x = ${r.text[0]}`)}${r.textApprox ? ` &nbsp;(≈ ${r.textApprox.join(', ')})` : ''}`;
      // 유리수 근이면 인수분해 꼴
      let factor = '';
      if (r.kind !== 'complex' && r.real.every((v) => isInt(v * 60))) {
        // 근 n/q → 인수 (qx − n), 남는 계수 a / (q₁q₂)
        const parts = r.real.map((v) => { for (let q = 1; q <= 60; q++) if (isInt(v * q)) return [Math.round(v * q), q]; return [v, 1]; });
        const fs = parts.map(([nu, q]) => (nu === 0 ? 'x' : `(${poly([[q, 'x'], [-nu, '']])})`)).sort((u, v) => (u === 'x' ? -1 : v === 'x' ? 1 : 0)); // x(3x + 1)
        const qs = parts.reduce((acc, [, q]) => acc * q, 1) * (r.kind === 'double' ? parts[0][1] : 1);
        const lead = a / qs;
        const leadTxt = Math.abs(lead - 1) < EPS ? '' : Math.abs(lead + 1) < EPS ? MINUS : frac(lead);
        factor = T('eq.factored', '<b>Factored</b> {0}', m(`${leadTxt}${r.kind === 'double' ? fs[0] + '²' : fs.join('')} = 0`));
      }
      if (factor) steps.splice(2, 0, factor);
      return {
        items,
        overlay: (g) => {
          r.real.forEach((x) => draw.point(g, x, 0, C.green, `x = ${frac(x)}`));
          const vx = -b / (2 * a);
          draw.dashed(g, vx, -1e3, vx, 1e3, C.gray);
        },
        info: `
          <ol class="steps">${steps.map((s) => `<li>${s}</li>`).join('')}</ol>
          <div class="answer">${answer}</div>
          ${T('eq.vieta-s-formulas-sum', '<p style="margin-top:10px"><b>Vieta’s formulas</b>: sum of roots {0}, product of roots {1}</p>', m(`−b/a = ${frac(-b / a)}`), m(`c/a = ${frac(c / a)}`))}
          ${T('eq.real-roots-x-coordinates', '<p class="hint">Real roots = x-coordinates where the parabola meets the x-axis</p>')}`,
      };
    },
  });

  // ---------------------------------------------------------------- 이차함수와 직선
  scenes.push({
    id: 'parabola-line', group: T('eq.quadratic-intersections', 'Quadratic & intersections'), name: T('eq.parabola-and-line', 'Parabola and line'),
    params: [
      { id: 'a', label: 'a', min: -3, max: 3, value: 1, nonzero: true }, { id: 'b', label: 'b', min: -6, max: 6, value: 0 }, { id: 'c', label: 'c', min: -6, max: 6, value: 0 },
      { id: 'm', label: 'm', min: -6, max: 6, value: 2 }, { id: 'n', label: 'n', min: -8, max: 8, value: -1 },
    ],
    equation: (p) => `<span class="lhs">y = ${poly([[p.a, 'x²'], [p.b, 'x'], [p.c, '']])}</span><br><span class="rhs">y = ${poly([[p.m, 'x'], [p.n, '']])}</span>`,
    solve({ a, b, c, m: mm, n }) {
      const items = [{ color: C.blue, fn: (x) => a * x * x + b * x + c }, { color: C.red, fn: (x) => mm * x + n }];
      if (Math.abs(a) < EPS) return { items, info: T('eq.with-a-0-it-2', '<p>With a = 0 it is not a quadratic function.</p>') };
      const A = a, B = b - mm, Cc = c - n;
      const r = quadRoots(A, B, Cc);
      const rel = r.kind === 'two' ? T('eq.they-meet-at-two', '<b>They meet at two points</b> (D > 0)') : r.kind === 'double' ? T('eq.they-touch-at-one', '<b>They touch at one point</b> (D = 0) — the line is a tangent!') : T('eq.they-do-not-meet', '<b>They do not meet</b> (D < 0)');
      return {
        items,
        overlay: (g) => r.real.forEach((x) => {
          const y = mm * x + n;
          draw.point(g, x, y, C.purple, `(${frac(x)}, ${frac(y)})`);
        }),
        info: `
          <ol class="steps">
            ${T('eq.set-the-two-expressions', '<li>Set the two expressions equal: {0}</li>', m(`${poly([[a, 'x²'], [b, 'x'], [c, '']])} = ${poly([[mm, 'x'], [n, '']])}`))}
            ${T('eq.move-everything-to-one', '<li>Move everything to one side: {0}</li>', m(`${poly([[A, 'x²'], [B, 'x'], [Cc, '']])} = 0`))}
            ${T('eq.discriminant-2', '<li>Discriminant {0}</li>', m(`D = ${frac(r.D)}`))}
          </ol>
          <div class="answer">${rel}${r.real.length ? T('eq.x-coordinates-of-the', '<br>x-coordinates of the intersections: {0}', m((r.each || r.text).join(', '))) : ''}</div>
          ${T('eq.drag-the-n-slider', '<p class="hint">Drag the n slider to move the line up and down: watch it go from two points → tangent → no intersection.</p>')}`,
      };
    },
  });

  // ---------------------------------------------------------------- 부등식
  const SIGNS = ['>', '≥', '<', '≤'];
  function solveIneq(fn, roots, sign) {
    const ok = (v) => (sign === '>' ? v > EPS : sign === '≥' ? v > -EPS : sign === '<' ? v < -EPS : v < EPS);
    const br = [...new Set(roots.map((r) => Math.round(r * 1e9) / 1e9))].sort((x, y) => x - y);
    // 조각: 열린 구간과 경계점을 번갈아
    const pieces = [];
    const bounds = [-Infinity, ...br, Infinity];
    for (let i = 0; i < bounds.length - 1; i++) {
      const lo = bounds[i], hi = bounds[i + 1];
      const t = lo === -Infinity ? (hi === Infinity ? 0 : hi - 1) : hi === Infinity ? lo + 1 : (lo + hi) / 2;
      pieces.push({ lo, hi, in: ok(fn(t)) });
      if (hi !== Infinity) pieces.push({ lo: hi, hi, point: true, in: ok(0) });
    }
    // 이어지는 조각 합치기 → [lo, hi, loIncl, hiIncl]
    const ranges = [];
    let cur = null;
    for (const p of pieces) {
      if (p.in) {
        if (!cur) cur = { lo: p.lo, hi: p.hi, loIn: !!p.point, hiIn: !!p.point };
        else { cur.hi = p.hi; cur.hiIn = !!p.point; }
      } else if (cur) { ranges.push(cur); cur = null; }
    }
    if (cur) ranges.push(cur);
    return ranges;
  }
  function rangeText(r, name) {
    const lt = (incl) => (incl ? '≤' : '<');
    if (r.lo === -Infinity && r.hi === Infinity) return T('eq.all-real-numbers', 'all real numbers');
    if (r.lo === r.hi) return `x = ${name(r.lo)}`;
    if (r.lo === -Infinity) return `x ${lt(r.hiIn)} ${name(r.hi)}`;
    if (r.hi === Infinity) return `x ${r.loIn ? '≥' : '>'} ${name(r.lo)}`;
    return `${name(r.lo)} ${lt(r.loIn)} x ${lt(r.hiIn)} ${name(r.hi)}`;
  }

  scenes.push({
    id: 'inequality', group: T('eq.inequalities', 'Inequalities'), name: T('eq.inequalities-linear-quadratic', 'Inequalities (linear & quadratic)'),
    params: [
      { id: 'a', label: 'a', min: -4, max: 4, value: 1 }, { id: 'b', label: 'b', min: -10, max: 10, value: -2 }, { id: 'c', label: 'c', min: -10, max: 10, value: -3 },
    ],
    select: { id: 'sign', options: SIGNS, value: '<' },
    equation: ({ a, b, c, sign }) => `${poly([[a, 'x²'], [b, 'x'], [c, '']])} ${sign} 0`,
    solve({ a, b, c, sign }) {
      const fn = (x) => a * x * x + b * x + c;
      let roots = [], names = new Map(), kind;
      if (Math.abs(a) > EPS) {
        const r = quadRoots(a, b, c);
        roots = r.real;
        const exact = r.each || (r.text.length === roots.length ? r.text : null);
        roots.forEach((x, i) => names.set(Math.round(x * 1e9) / 1e9, exact ? exact[i] : approx(x)));
        kind = 'quadratic';
      } else if (Math.abs(b) > EPS) {
        roots = [-c / b]; names.set(Math.round((-c / b) * 1e9) / 1e9, frac(-c / b)); kind = 'linear';
      } else kind = 'constant';
      const name = (v) => names.get(Math.round(v * 1e9) / 1e9) || frac(v);
      const ranges = solveIneq(fn, roots, sign);
      const allBut = ranges.length === 2 && ranges[0].lo === -Infinity && ranges[1].hi === Infinity && ranges[0].hi === ranges[1].lo;
      const answer = !ranges.length ? T('eq.no-solution', 'no solution')
        : allBut ? T('eq.all-real-x-except', 'all real x except x = {0}', name(ranges[0].hi))
          : ranges.map((r) => rangeText(r, name)).join(T('eq.or-2', ' or '));
      const pos = sign === '>' || sign === '≥';
      const steps = [];
      if (kind === 'quadratic') {
        steps.push(T('eq.first-find-the-roots', 'First find the roots of {0}: {1}', m(`${poly([[a, 'x²'], [b, 'x'], [c, '']])} = 0`), roots.length ? m(roots.map(name).join(', ')) : T('eq.no-real-roots', 'no real roots')));
        steps.push(T('eq.sketch-the-parabola-a', 'Sketch the parabola: a {0}', a > 0 ? T('eq.0-opens-upward', '> 0 → opens upward') : T('eq.0-opens-downward', '< 0 → opens downward')));
        steps.push(T('eq.read-off-the-x', 'Read off the x-values where the graph is <b>{0}</b> the x-axis{1}', pos ? T('eq.above', 'above') : T('eq.below', 'below'), sign === '≥' || sign === '≤' ? T('eq.or-on-it', ' (or on it)') : ''));
      } else if (kind === 'linear') {
        steps.push(T('eq.move-the-constant-across', 'Move the constant across: {0}', m(`${poly([[b, 'x']])} ${sign} ${frac(-c)}`)));
        steps.push(T('eq.divide-both-sides-by-2', 'Divide both sides by {0}{1}', frac(b), b < 0 ? T('eq.dividing-by-a-negative', ' — <b>dividing by a negative flips the inequality!</b>') : ''));
      }
      return {
        items: [{ color: C.blue, fn }],
        overlay: (g) => {
          for (const r of ranges) {
            if (r.lo !== r.hi) draw.fillBetween(g, fn, r.lo, r.hi, C.green);
            draw.axisRange(g, r.lo, r.hi, r.loIn, r.hiIn, C.green);
          }
          roots.forEach((x) => { if (!ranges.some((r) => r.lo === r.hi && r.lo === x)) draw.point(g, x, 0, C.gray); });
        },
        info: `
          ${steps.length ? `<ol class="steps">${steps.map((s) => `<li>${s}</li>`).join('')}</ol>` : ''}
          ${T('eq.solution-2', '<div class="answer">Solution: {0}</div>', m(answer))}
          ${T('eq.the-green-part-is', '<p class="hint">{0}The green part is the solution. A filled dot (●) is included, a hollow dot (○) is not. Set a = 0 for a linear inequality.</p>', sw(C.green))}`,
      };
    },
  });

  // ---------------------------------------------------------------- 원과 직선
  scenes.push({
    id: 'circle-line', group: T('eq.circles', 'Circles'), name: T('eq.circle-and-line', 'Circle and line'),
    params: [
      { id: 'p', label: 'a', min: -6, max: 6, value: 1 }, { id: 'q', label: 'b', min: -6, max: 6, value: 1 }, { id: 'r', label: 'r', min: 1, max: 6, value: 3 },
      { id: 'm', label: 'm', min: -4, max: 4, value: 1 }, { id: 'n', label: 'n', min: -10, max: 10, value: -2 },
    ],
    equation: ({ p, q, r, m: mm, n }) => `<span class="lhs">${sqv('x', p)} + ${sqv('y', q)} = ${frac(r * r)}</span><br><span class="rhs">y = ${poly([[mm, 'x'], [n, '']])}</span>`,
    solve({ p, q, r, m: mm, n }) {
      const d = Math.abs(mm * p - q + n) / Math.sqrt(mm * mm + 1);
      // 대입: (1+m²)x² + 2(m(n−q) − p)x + p² + (n−q)² − r² = 0
      const A = 1 + mm * mm, B = 2 * (mm * (n - q) - p), Cc = p * p + (n - q) ** 2 - r * r;
      const rr = quadRoots(A, B, Cc);
      const foot = (() => { const t = (p + mm * (q - n)) / A; return [t, mm * t + n]; })();
      const rel = Math.abs(d - r) < 1e-6 ? T('eq.tangent-d-r', '<b>Tangent</b> (d = r)') : d < r ? T('eq.they-meet-at-two-2', '<b>They meet at two points</b> (d < r)') : T('eq.they-do-not-meet-2', '<b>They do not meet</b> (d > r)');
      return {
        items: [{ color: C.red, fn: (x) => mm * x + n }],
        overlay: (g) => {
          draw.circle(g, p, q, r, C.blue);
          draw.dashed(g, p, q, foot[0], foot[1], C.orange);
          draw.point(g, p, q, C.blue, T('eq.center', 'center ({0}, {1})', frac(p), frac(q)));
          draw.point(g, foot[0], foot[1], C.orange, `d ≈ ${approx(d)}`);
          rr.real.forEach((x) => draw.point(g, x, mm * x + n, C.purple, `(${approx(x)}, ${approx(mm * x + n)})`));
        },
        info: `
          ${T('eq.method-1-compare-distances', '<p><b>Method 1. Compare distances</b><br>Distance from the center to the line {0} = {1}<br>{2}{3}, radius {4}</p>', m('d = |ma − b + n| / √(m² + 1)'), m(`|(${frac(mm)})(${frac(p)}) − (${frac(q)}) + (${frac(n)})| / √${frac(mm * mm + 1)}`), sw(C.orange), m(`d ≈ ${approx(d)}`), m(`r = ${frac(r)}`))}
          ${T('eq.method-2-substitute-and', '<p><b>Method 2. Substitute and use the discriminant</b><br>{0}, {1}</p>', m(`${poly([[A, 'x²'], [B, 'x'], [Cc, '']])} = 0`), m(`D = ${frac(rr.D)}`))}
          <div class="answer">${rel}</div>
          ${T('eq.both-methods-always-agree', '<p class="hint">Both methods always agree: d &lt; r ⇔ D &gt; 0, d = r ⇔ D = 0, d &gt; r ⇔ D &lt; 0</p>')}`,
      };
    },
  });

  // ---------------------------------------------------------------- 원의 방정식: 피타고라스 + 완전제곱식
  // √N / 2 꼴을 간단히: N = 4r² (정수)
  function radius(r2) {
    if (r2 <= EPS) return '0';
    const N = Math.round(r2 * 4);
    if (Math.abs(N - r2 * 4) > 1e-6) return approx(Math.sqrt(r2));
    let k = 1, mm = N;
    for (let f = 2; f * f <= mm; f++) while (mm % (f * f) === 0) { mm /= f * f; k *= f; }
    let den = 2;
    if (k % 2 === 0) { k /= 2; den = 1; }
    const body = mm === 1 ? String(k) : `${k === 1 ? '' : k}√${mm}`;
    return den === 1 ? body : mm === 1 ? `${k}/2` : `${body}/2`;
  }
  const isSq = (r2) => isInt(Math.sqrt(r2 * 4));

  scenes.push({
    id: 'circle-eq', group: T('eq.circles', 'Circles'), name: T('eq.circ.name', 'Equation of a circle'),
    select: { id: 'mode', options: [['why', T('eq.circ.why', 'Why (Pythagoras)')], ['gen', T('eq.circ.gen', 'General → center & radius')]], value: 'why' },
    params: [
      { id: 'a', label: 'a', min: -5, max: 5, value: 1, show: (v) => v.mode === 'why' },
      { id: 'b', label: 'b', min: -5, max: 5, value: -1, show: (v) => v.mode === 'why' },
      { id: 'r', label: 'r', min: 1, max: 6, value: 3, show: (v) => v.mode === 'why' },
      { id: 'th', label: 'θ', min: 0, max: 360, step: 5, value: 40, anim: 'sweep', show: (v) => v.mode === 'why' },
      { id: 'D', label: 'D', min: -10, max: 10, value: -4, show: (v) => v.mode === 'gen' },
      { id: 'E', label: 'E', min: -10, max: 10, value: 6, show: (v) => v.mode === 'gen' },
      { id: 'F', label: 'F', min: -30, max: 30, value: -3, show: (v) => v.mode === 'gen' },
    ],
    equation: (v) => (v.mode === 'why'
      ? `${sqv('x', v.a)} + ${sqv('y', v.b)} = ${frac(v.r * v.r)}`
      : `${poly([[1, 'x²'], [1, 'y²'], [v.D, 'x'], [v.E, 'y'], [v.F, '']])} = 0`),
    solve(v) {
      if (v.mode === 'why') {
        const { a, b, r } = v, t = (v.th * Math.PI) / 180;
        const x = a + r * Math.cos(t), y = b + r * Math.sin(t), dx = x - a, dy = y - b;
        const F0 = a * a + b * b - r * r;
        const pa = (u) => (approx(u).startsWith('−') ? `(${approx(u)})` : approx(u)); // (−1.2)²
        return {
          items: [],
          overlay: (g) => {
            draw.circle(g, a, b, r, C.blue);
            const ctx = g.ctx, seg = (x1, y1, x2, y2, col, w, dash) => {
              const [p1, q1] = g.toPx(x1, y1), [p2, q2] = g.toPx(x2, y2);
              ctx.save(); ctx.setLineDash(dash || []); ctx.strokeStyle = col; ctx.lineWidth = w;
              ctx.beginPath(); ctx.moveTo(p1, q1); ctx.lineTo(p2, q2); ctx.stroke(); ctx.restore();
            };
            const tag = (x1, y1, text, col, ox, oy) => {
              const [px, py] = g.toPx(x1, y1);
              ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
              const w = ctx.measureText(text).width + 8;
              ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(px + ox - w / 2, py + oy - 9, w, 18);
              ctx.fillStyle = col; ctx.fillText(text, px + ox, py + oy);
            };
            // 직각삼각형: 가로 x − a, 세로 y − b, 빗변 r
            seg(a, b, x, b, C.orange, 2.5); seg(x, b, x, y, C.green, 2.5); seg(a, b, x, y, C.purple, 2.5);
            const s = 10 / g.view.scale, sx = Math.sign(-dx) || 1, sy = Math.sign(dy) || 1; // 직각 표시
            if (Math.abs(dx) > 2 * s && Math.abs(dy) > 2 * s) {
              seg(x + sx * s, b, x + sx * s, b + sy * s, C.gray, 1.2); seg(x + sx * s, b + sy * s, x, b + sy * s, C.gray, 1.2);
            }
            if (Math.abs(dx) > 0.3) tag((a + x) / 2, b, `|x − a| = ${approx(Math.abs(dx))}`, C.orange, 0, dy >= 0 ? 16 : -16);
            if (Math.abs(dy) > 0.3) tag(x, (b + y) / 2, `|y − b| = ${approx(Math.abs(dy))}`, C.green, dx >= 0 ? 62 : -62, 0);
            tag((a + x) / 2, (b + y) / 2, `r = ${frac(r)}`, C.purple, dx * dy >= 0 ? -26 : 26, dx * dy >= 0 ? -14 : -14);
            draw.point(g, a, b, C.blue); // 중심 글자는 삼각형 반대쪽에
            const cl = T('eq.center', 'center ({0}, {1})', frac(a), frac(b));
            ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif';
            const cw = ctx.measureText(cl).width / 2 + 14;
            tag(a, b, cl, C.blue, dx >= 0 ? -cw : cw, dy >= 0 ? 14 : -14);
            draw.point(g, x, y, C.purple, `P(${approx(x)}, ${approx(y)})`);
          },
          info: `
            <ol class="steps">
              <li>${T('eq.circ.w1', 'A circle is every point at distance {0} from the center ({1}, {2}).', m(`r = ${frac(r)}`), frac(a), frac(b))}</li>
              <li>${T('eq.circ.w2', 'Take any point P(x, y) on it and drop a right triangle: horizontal leg {0}, vertical leg {1}, hypotenuse {2}.', `${sw(C.orange)}${m('x − a')}`, `${sw(C.green)}${m('y − b')}`, `${sw(C.purple)}${m('r')}`)}</li>
              <li>${T('eq.circ.w3', 'Pythagoras: {0}. That is the whole equation.', m('(x − a)² + (y − b)² = r²'))}</li>
            </ol>
            <p>${m(`${pa(dx)}² + ${pa(dy)}² ≈ ${approx(dx * dx + dy * dy)} = ${frac(r)}²`)}</p>
            <div class="answer">${m(`${sqv('x', a)} + ${sqv('y', b)} = ${frac(r * r)}`)}</div>
            <p>${T('eq.circ.expand', 'Expanded (general form): {0}', m(`${poly([[1, 'x²'], [1, 'y²'], [-2 * a, 'x'], [-2 * b, 'y'], [F0, '']])} = 0`))}</p>
            <p class="hint">${T('eq.circ.anim', 'Press ▶ next to θ: P goes around, the legs change, but the sum of their squares stays r².')}</p>`,
        };
      }
      // 일반형 → 표준형
      const { D, E, F } = v, a = -D / 2, b = -E / 2, hx = (D / 2) ** 2, hy = (E / 2) ** 2, r2 = hx + hy - F;
      const half = (c) => (c < 0 ? `(${frac(c)})` : frac(c));
      const grp = (c, w) => (c === 0 ? `${w}²` : `(${poly([[1, `${w}²`], [c, w]])})`);
      const grpSq = (c, w) => (c === 0 ? `${w}²` : `(${poly([[1, `${w}²`], [c, w]])} + ${frac((c / 2) ** 2)})`);
      const rs = radius(r2);
      const verdict = r2 > EPS
        ? T('eq.circ.ok', '<b>A circle</b>: center ({0}, {1}), radius {2}', frac(a), frac(b), isSq(r2) ? rs : `${rs} ≈ ${approx(Math.sqrt(r2))}`)
        : Math.abs(r2) < EPS
          ? T('eq.circ.point', '<b>Just one point</b> ({0}, {1}): r² = 0, so only the center itself works.', frac(a), frac(b))
          : T('eq.circ.none', '<b>No graph at all</b>: r² = {0} < 0, but a sum of two squares can never be negative.', frac(r2));
      return {
        items: [],
        overlay: (g) => {
          if (r2 > EPS) {
            const r = Math.sqrt(r2);
            draw.circle(g, a, b, r, C.blue);
            draw.dashed(g, a, b, a + r, b, C.purple);
            draw.point(g, a + r, b, C.purple, `r = ${rs}`);
          }
          if (r2 > -EPS) draw.point(g, a, b, r2 > EPS ? C.blue : C.red, T('eq.center', 'center ({0}, {1})', frac(a), frac(b)));
        },
        info: `
          <ol class="steps">
            <li>${T('eq.circ.g1', 'Group x with x and y with y, and move the constant over:')}<br>${m(`${grp(D, 'x')} + ${grp(E, 'y')} = ${frac(-F)}`)}</li>
            <li>${T('eq.circ.g2', 'Complete each square: add (half the coefficient)² to <b>both</b> sides: {0} and {1}.', m(`${half(D / 2)}² = ${frac(hx)}`), m(`${half(E / 2)}² = ${frac(hy)}`))}<br>${m(`${grpSq(D, 'x')} + ${grpSq(E, 'y')} = ${frac(-F)} + ${frac(hx)} + ${frac(hy)}`)}</li>
            <li>${T('eq.circ.g3', 'Each bracket is now a perfect square:')}<br>${m(`${sqv('x', a)} + ${sqv('y', b)} = ${frac(r2)}`)}</li>
          </ol>
          <div class="answer">${verdict}</div>
          <p class="hint">${T('eq.circ.shortcut', 'Shortcut: center = (−D/2, −E/2), and r² = (D/2)² + (E/2)² − F. Try making F bigger until the circle shrinks to a point and disappears.')}</p>
          <p class="hint">${T('eq.circ.algLink', 'Completing the square, step by step with tiles, is in the Algebra tab.')}</p>`,
      };
    },
  });

  // 부등식을 연립방정식 다음으로 (일차 → 부등식 → 이차 순서)
  const ineq = scenes.findIndex((s) => s.id === 'inequality');
  scenes.splice(2, 0, scenes.splice(ineq, 1)[0]);
  // 원: 원의 방정식 → 원과 직선
  const ce = scenes.findIndex((s) => s.id === 'circle-eq');
  scenes.splice(scenes.findIndex((s) => s.id === 'circle-line'), 0, scenes.splice(ce, 1)[0]);
  window.EQ_SCENES = scenes;
  window.EqUtil = { frac, poly, quadRoots, solveIneq, draw };
})();
