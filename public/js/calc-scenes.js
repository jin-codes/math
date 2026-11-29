// 미적분 장면: 극한, 미분계수, 도함수, 구분구적법, 미적분의 기본정리
(function () {
  const C = { blue: '#3e63dd', red: '#e5484d', green: '#30a46c', orange: '#f76b15', purple: '#8e4ec6', gray: '#8a90a0' };
  const { draw } = window.EqUtil;
  const MINUS = '−';
  const n3 = (v, d = 3) => {
    if (!isFinite(v)) return v > 0 ? '∞' : v < 0 ? MINUS + '∞' : T('calc.undefined', 'undefined');
    const r = Math.round(v * 10 ** d) / 10 ** d;
    return (Object.is(r, -0) ? 0 : r).toString().replace('-', MINUS);
  };
  const sw = (c) => `<span class="swatch" style="background:${c}"></span>`;
  const m = (s) => `<span class="m">${s}</span>`;

  // 수치 미분 (중앙차분)
  const deriv = (f, x) => { const h = 1e-5 * Math.max(1, Math.abs(x)); return (f(x + h) - f(x - h)) / (2 * h); };
  // 심프슨 공식 정적분. 중간에 정의 안 되는 점이 있으면 NaN
  function integral(f, a, b, n = 600) {
    if (a === b) return 0;
    n += n % 2;
    const h = (b - a) / n;
    let s = f(a) + f(b);
    for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h);
    return (s * h) / 3;
  }

  // 사각형 칠하기
  function rect(g, x0, x1, y, color) {
    const ctx = g.ctx, [ax, ay] = g.toPx(x0, 0), [bx, by] = g.toPx(x1, y);
    ctx.fillStyle = color; ctx.globalAlpha = 0.22; ctx.fillRect(ax, Math.min(ay, by), bx - ax, Math.abs(by - ay));
    ctx.globalAlpha = 0.9; ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.strokeRect(ax, Math.min(ay, by), bx - ax, Math.abs(by - ay));
    ctx.globalAlpha = 1;
  }
  function hollow(g, x, y, color) {
    const ctx = g.ctx, [px, py] = g.toPx(x, y);
    ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = color; ctx.stroke();
  }
  function label(g, x, y, text, color, dy = -14) {
    const ctx = g.ctx, [px, py] = g.toPx(x, y);
    ctx.font = '600 12px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + 8;
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(px - w / 2, py + dy - 9, w, 18);
    ctx.fillStyle = color; ctx.fillText(text, px, py + dy);
  }

  const scenes = [];

  // ---------------------------------------------------------------- 1. 함수의 극한
  scenes.push({
    id: 'limit', group: T('calc.limits', 'Limits'), name: T('calc.limits-2', 'Limits'),
    expr: '(x^2-1)/(x-1)',
    fnPresets: [
      { expr: '(x^2-1)/(x-1)', a: 1, note: T('calc.hole', 'hole') },
      { expr: 'sin(x)/x', a: 0 },
      { expr: '1/x^2', a: 0, note: T('calc.diverges-to', 'diverges to ∞') },
      { expr: '1/x', a: 0, note: T('calc.sides-differ', 'sides differ') },
      { expr: 'abs(x)/x', a: 0, note: T('calc.left-right', 'left ≠ right') },
      { expr: 'floor(x)', a: 1, note: T('calc.step', 'step') },
    ],
    params: [
      { id: 'a', label: 'a', min: -4, max: 4, step: 0.5, value: 1 },
      { id: 'h', label: 'h', min: 0.001, max: 2, step: 0.001, value: 1.5, anim: 'shrink' },
    ],
    solve({ a, h }, f) {
      const xl = a - h, xr = a + h, yl = f(xl), yr = f(xr);
      const L = f(a - 1e-7), R = f(a + 1e-7), fa = f(a);
      const big = 1e5;
      const lim = (v) => (Math.abs(v) > big ? (v > 0 ? Infinity : -Infinity) : v);
      const Ll = lim(L), Rl = lim(R);
      const same = (Ll === Rl && !isFinite(Ll)) || (isFinite(Ll) && isFinite(Rl) && Math.abs(Ll - Rl) < 1e-3);
      let verdict;
      if (same && isFinite(Ll)) verdict = T('calc.left-limit-right-limit', 'Left limit = right limit, so {0}', m(`lim<sub>x→${n3(a)}</sub> f(x) = ${n3((Ll + Rl) / 2)}`));
      else if (same) verdict = T('calc.both-sides-diverge-to', 'Both sides <b>diverge</b> to {0} (no limit; written {1})', n3(Ll), m(`lim f(x) = ${n3(Ll)}`));
      else verdict = T('calc.left-limit-right-limit-2', 'Left limit ≠ right limit → <b>the limit does not exist</b>');
      const rows = [1, 0.1, 0.01, 0.001].map((d) => `<tr><td>${n3(a - d, 4)}</td><td><b>${n3(f(a - d), 4)}</b></td><td>${n3(a + d, 4)}</td><td><b>${n3(f(a + d), 4)}</b></td></tr>`).join('');
      return {
        items: [{ color: C.blue, fn: f }],
        overlay: (g) => {
          draw.dashed(g, a, -1e3, a, 1e3, C.gray);
          if (same && isFinite(Ll) && !isFinite(fa)) hollow(g, a, Ll, C.blue); // 구멍
          if (!same) { if (isFinite(Ll)) hollow(g, a, Ll, C.blue); if (isFinite(Rl)) hollow(g, a, Rl, C.blue); }
          if (isFinite(fa)) draw.point(g, a, fa, C.blue);
          if (isFinite(yl)) { draw.point(g, xl, yl, C.orange); label(g, xl, yl, `x = a − h`, C.orange); draw.dashed(g, xl, 0, xl, yl, C.orange); }
          if (isFinite(yr)) { draw.point(g, xr, yr, C.green); label(g, xr, yr, `x = a + h`, C.green); draw.dashed(g, xr, 0, xr, yr, C.green); }
        },
        info: `
          ${T('calc.shrink-h-toward-0', '<p>Shrink h toward 0 (▶) and both points close in on x = {0}.</p>', n3(a))}
          <table>
            ${T('calc.from-the-left-x', '<tr><td colspan="2">{0}From the left (x → a−)</td><td colspan="2">{1}From the right (x → a+)</td></tr>', sw(C.orange), sw(C.green))}
            <tr><td>x</td><td>f(x)</td><td>x</td><td>f(x)</td></tr>${rows}
          </table>
          <ul>
            ${T('calc.left-limit-right-limit-3', '<li><b>Left limit</b> {0}, <b>right limit</b> {1}</li>', m(`lim<sub>x→a−</sub> f(x) = ${n3(Ll)}`), m(`lim<sub>x→a+</sub> f(x) = ${n3(Rl)}`))}
            ${T('calc.function-value-the-limit', '<li>Function value {0} — the limit and the value can differ</li>', m(`f(${n3(a)}) = ${n3(fa)}`))}
          </ul>
          <div class="answer">${verdict}</div>`,
      };
    },
  });

  // ---------------------------------------------------------------- 2. 평균변화율 → 미분계수
  scenes.push({
    id: 'secant', group: T('calc.derivatives', 'Derivatives'), name: T('calc.average-rate-derivative', 'Average rate → derivative'),
    expr: '0.25x^3-x',
    fnPresets: [{ expr: '0.25x^3-x' }, { expr: 'x^2' }, { expr: 'sin(x)' }, { expr: '2^x' }, { expr: 'abs(x)', a: 0, note: T('calc.not-differentiable', 'not differentiable') }],
    params: [
      { id: 'a', label: 'a', min: -4, max: 4, step: 0.1, value: -1 },
      { id: 'h', label: 'h', min: -3, max: 3, step: 0.001, value: 2.5, anim: 'shrink' },
    ],
    solve({ a, h }, f) {
      const fa = f(a), fb = f(a + h);
      const avg = h === 0 ? NaN : (fb - fa) / h;
      const dl = (fa - f(a - 1e-6)) / 1e-6, dr = (f(a + 1e-6) - fa) / 1e-6;
      const diffable = isFinite(dl) && isFinite(dr) && Math.abs(dl - dr) < 1e-3 * Math.max(1, Math.abs(dl));
      const slope = diffable ? deriv(f, a) : NaN;
      const items = [{ color: C.blue, fn: f }];
      if (isFinite(avg)) items.push({ color: C.orange, fn: (x) => fa + avg * (x - a), width: 1.8 });
      if (diffable) items.push({ color: C.green, fn: (x) => fa + slope * (x - a), width: 1.8, dash: true });
      return {
        items,
        overlay: (g) => {
          if (isFinite(avg) && isFinite(fb)) {
            // Δx, Δy 직각삼각형
            draw.dashed(g, a, fa, a + h, fa, C.orange); draw.dashed(g, a + h, fa, a + h, fb, C.orange);
            label(g, a + h / 2, fa, `Δx = ${n3(h, 2)}`, C.orange, fb > fa ? 14 : -14);
            label(g, a + h, (fa + fb) / 2, `Δy = ${n3(fb - fa, 2)}`, C.orange, 0);
            draw.point(g, a + h, fb, C.orange, 'Q');
          }
          if (isFinite(fa)) draw.point(g, a, fa, C.blue, 'P');
        },
        info: `
          ${T('calc.average-rate-of-change', '<p>{0}<b>Average rate of change</b> (slope of secant PQ)<br>{1}</p>', sw(C.orange), m(`(f(a+h) − f(a)) / h = (${n3(fb)} − ${fa < 0 ? `(${n3(fa)})` : n3(fa)}) / ${h < 0 ? `(${n3(h)})` : n3(h)} = <b>${n3(avg)}</b>`))}
          ${T('calc.derivative-slope-of-the', '<p>{0}<b>Derivative</b> (slope of the tangent)<br>{1}</p>', sw(C.green), m(`f′(${n3(a)}) = lim<sub>h→0</sub> (f(a+h) − f(a)) / h = <b>${diffable ? n3(slope) : T('calc.none', 'none')}</b>`))}
          ${diffable ? T('calc.send-h-to-0', '<div class="answer">Send h to 0 (▶) and the secant becomes the tangent. Current difference: {0}</div>', n3(Math.abs(avg - slope)))
            : T('calc.not-differentiable-at-x', '<div class="answer"><b>Not differentiable</b> at x = {0} — left slope {1} ≠ right slope {2} (a corner)</div>', n3(a), n3(dl), n3(dr))}
          ${T('calc.a-negative-h-approaches', '<p class="hint">A negative h approaches from the left. f is differentiable only if both sides give the same value.</p>')}`,
      };
    },
  });

  // ---------------------------------------------------------------- 3. 도함수와 그래프의 증가·감소
  scenes.push({
    id: 'derivative', group: T('calc.derivatives', 'Derivatives'), name: T('calc.derivative-monotonicity', 'Derivative & monotonicity'),
    expr: 'x^3-3x',
    fnPresets: [{ expr: 'x^3-3x' }, { expr: 'x^4-2x^2' }, { expr: '-x^3+3x^2' }, { expr: 'sin(x)' }, { expr: 'x*e^(-x)' }, { expr: 'ln(x)' }],
    params: [],
    toggles: [{ id: 'second', label: T('calc.show-second-derivative-f', 'Show second derivative f″'), value: false }],
    solve(o, f) {
      const fp = (x) => deriv(f, x);
      const fpp = (x) => { const h = 1e-3 * Math.max(1, Math.abs(x)); return (f(x + h) - 2 * f(x) + f(x - h)) / (h * h); };
      const items = [{ color: C.blue, fn: f }, { color: C.red, fn: fp, width: 2 }];
      if (o.second) items.push({ color: C.purple, fn: fpp, width: 1.6, dash: true });
      // 화면 범위에서 극값 찾기
      const ext = [];
      for (let x = -10; x < 10; x += 0.01) {
        const d1 = fp(x), d2 = fp(x + 0.01);
        if (isFinite(d1) && isFinite(d2) && d1 * d2 < 0) {
          let lo = x, hi = x + 0.01;
          for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (fp(lo) * fp(mid) <= 0) hi = mid; else lo = mid; }
          ext.push({ x: lo, y: f(lo), kind: d1 > 0 ? T('calc.local-max', 'Local max') : T('calc.local-min', 'Local min') });
        }
      }
      return {
        items,
        overlay: (g) => {
          // x축 아래 띠: 증가(초록)/감소(빨강)
          const ctx = g.ctx, [, y0] = g.toPx(0, 0);
          for (let px = 0; px < g.w; px += 2) {
            const [x] = g.toWorld(px, 0), d = fp(x);
            if (!isFinite(d)) continue;
            ctx.fillStyle = d > 0 ? 'rgba(48,164,108,0.35)' : 'rgba(229,72,77,0.3)';
            ctx.fillRect(px, y0 - 4, 2, 8);
          }
          for (const e of ext) {
            draw.dashed(g, e.x, e.y, e.x, 0, C.gray);
            draw.point(g, e.x, e.y, C.blue, `${e.kind} (${n3(e.x, 2)}, ${n3(e.y, 2)})`);
            draw.point(g, e.x, 0, C.red);
          }
          // 마우스 위치: f의 접선 기울기 = f′의 높이
          if (g.mouse) {
            const [x] = g.toWorld(g.mouse.x, g.mouse.y), y = f(x), d = fp(x);
            if (isFinite(y) && isFinite(d)) {
              const L = 1.2;
              const [ax, ay] = g.toPx(x - L, y - d * L), [bx, by] = g.toPx(x + L, y + d * L);
              ctx.strokeStyle = C.red; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
              draw.dashed(g, x, y, x, d, C.red);
              draw.point(g, x, d, C.red, `f′ = ${n3(d, 2)}`);
            }
          }
        },
        info: `
          <p>${sw(C.blue)}${m('y = f(x)')} &nbsp; ${sw(C.red)}${m("y = f′(x)")} ${o.second ? `&nbsp; ${sw(C.purple)}${m('y = f″(x)')}` : ''}</p>
          <ul>
            ${T('calc.hover-over-the-graph', '<li>Hover over the graph: <b>the tangent slope equals the height of f′</b></li>')}
            ${T('calc.f-is-increasing-green', '<li>{0} → f is <b>increasing</b> (green band on the x-axis), {1} → <b>decreasing</b> (red)</li>', m("f′(x) > 0"), m("f′(x) < 0"))}
            ${T('calc.if-changes-sign-it', '<li>If {0} changes sign <b>+ → −</b> it is a local max; <b>− → +</b> a local min</li>', m("f′"))}
            ${o.second ? T('calc.concave-up-concave-down', '<li>{0}: concave up, {1}: concave down. Where the sign changes is an inflection point</li>', m('f″ > 0'), m('f″ < 0')) : ''}
          </ul>
          <div class="answer">${ext.length ? ext.map((e) => T('calc.x-value', '{0}: x = {1}, value {2}', e.kind, n3(e.x, 3), n3(e.y, 3))).join('<br>') : T('calc.no-extrema-for-10', 'No extrema for −10 ≤ x ≤ 10')}</div>`,
      };
    },
  });

  // ---------------------------------------------------------------- 4. 구분구적법 (리만 합)
  scenes.push({
    id: 'riemann', group: T('calc.integrals', 'Integrals'), name: T('calc.riemann-sums-definite-integrals', 'Riemann sums & definite integrals'),
    expr: 'x^2',
    fnPresets: [{ expr: 'x^2' }, { expr: '-x^2+4' }, { expr: 'sin(x)' }, { expr: 'x^3-3x' }, { expr: 'sqrt(x)' }, { expr: '1/x' }],
    params: [
      { id: 'a', label: 'a', min: -5, max: 5, step: 0.5, value: 0 },
      { id: 'b', label: 'b', min: -5, max: 5, step: 0.5, value: 2 },
      { id: 'n', label: 'n', min: 1, max: 100, step: 1, value: 4, anim: 'grow' },
    ],
    select: { id: 'rule', options: [['left', T('calc.left', 'Left')], ['right', T('calc.right', 'Right')], ['mid', T('calc.midpoint', 'Midpoint')], ['trap', T('calc.trapezoid', 'Trapezoid')]], value: 'right' },
    solve({ a, b, n, rule }, f) {
      const lo = Math.min(a, b), hi = Math.max(a, b), sign = b >= a ? 1 : -1;
      const dx = (hi - lo) / n;
      let sum = 0, bad = false;
      const bars = [];
      for (let i = 0; i < n; i++) {
        const x0 = lo + i * dx, x1 = x0 + dx;
        const y = rule === 'left' ? f(x0) : rule === 'right' ? f(x1) : rule === 'mid' ? f((x0 + x1) / 2) : (f(x0) + f(x1)) / 2;
        if (!isFinite(y)) bad = true;
        bars.push([x0, x1, rule === 'trap' ? [f(x0), f(x1)] : y]);
        sum += (isFinite(y) ? y : 0) * dx;
      }
      sum *= sign;
      const exact = sign * integral(f, lo, hi, 2000);
      const ok = isFinite(exact) && !bad;
      return {
        items: [{ color: C.blue, fn: f }],
        overlay: (g) => {
          const ctx = g.ctx;
          for (const [x0, x1, y] of bars) {
            if (Array.isArray(y)) { // 사다리꼴
              const [y0v, y1v] = y;
              if (!isFinite(y0v) || !isFinite(y1v)) continue;
              const col = y0v + y1v >= 0 ? C.green : C.red;
              const p = [[x0, 0], [x0, y0v], [x1, y1v], [x1, 0]].map(([x, yy]) => g.toPx(x, yy));
              ctx.fillStyle = col; ctx.globalAlpha = 0.22; ctx.beginPath(); p.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath(); ctx.fill();
              ctx.globalAlpha = 0.9; ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.stroke(); ctx.globalAlpha = 1;
            } else if (isFinite(y)) rect(g, x0, x1, y, y >= 0 ? C.green : C.red);
          }
          draw.dashed(g, a, -1e3, a, 1e3, C.gray); draw.dashed(g, b, -1e3, b, 1e3, C.gray);
          label(g, a, 0, `a = ${n3(a)}`, '#4b5263', 16); label(g, b, 0, `b = ${n3(b)}`, '#4b5263', 16);
        },
        info: `
          ${T('calc.split-into-n-parts', '<p>Split [{0}, {1}] into <b>n = {2}</b> parts → width {3}</p>', n3(lo), n3(hi), n, m(`Δx = ${n3(dx, 4)}`))}
          ${T('calc.sum-of-rectangles', '<div class="big">Sum of rectangles {0} = <b>{1}</b></div>', m(`Σ f(x<sub>k</sub>)Δx`), n3(sum, 4))}
          ${T('calc.definite-integral', '<div class="big">Definite integral {0} ≈ <b>{1}</b></div>', m(`∫<sub>${n3(a)}</sub><sup>${n3(b)}</sup> f(x) dx`), ok ? n3(exact, 4) : T('calc.cannot-be-computed', 'cannot be computed'))}
          ${ok ? T('calc.error-increase-n-and', '<div class="answer">Error {0} — increase n (▶) and it goes to 0. That limit is the definite integral.</div>', n3(Math.abs(sum - exact), 4)) : T('calc.the-function-is-undefined', '<div class="answer">The function is undefined somewhere in the interval. Try moving a or b.</div>')}
          ${T('calc.area-above-the-x', '<p class="hint">{0}Area above the x-axis counts as +, {1}area below as −. So the integral = (area above) − (area below).</p>', sw(C.green), sw(C.red))}`,
      };
    },
  });

  // ---------------------------------------------------------------- 5. 미적분의 기본정리
  scenes.push({
    id: 'ftc', group: T('calc.integrals', 'Integrals'), name: T('calc.fundamental-theorem-of-calculus', 'Fundamental theorem of calculus'),
    expr: 'x^2-2',
    fnPresets: [{ expr: 'x^2-2' }, { expr: 'cos(x)' }, { expr: '2x' }, { expr: '1' }, { expr: '-x+1' }],
    params: [
      { id: 'a', label: 'a', min: -4, max: 4, step: 0.5, value: 0 },
      { id: 'x', label: 'x', min: -4, max: 4, step: 0.01, value: 2, anim: 'sweep' },
    ],
    solve({ a, x }, f) {
      const F = (t) => integral(f, a, t, 120);
      const Fx = F(x), fx = f(x);
      return {
        items: [{ color: C.blue, fn: f }, { color: C.purple, fn: F, width: 2.2 }],
        overlay: (g) => {
          const lo = Math.min(a, x), hi = Math.max(a, x);
          draw.fillBetween(g, f, lo, hi, x >= a ? C.green : C.orange);
          draw.dashed(g, a, -1e3, a, 1e3, C.gray);
          draw.dashed(g, x, fx, x, Fx, C.purple);
          if (isFinite(fx)) draw.point(g, x, fx, C.blue, `f(x) = ${n3(fx, 2)}`);
          if (isFinite(Fx)) {
            const L = 1;
            const [p1x, p1y] = g.toPx(x - L, Fx - fx * L), [p2x, p2y] = g.toPx(x + L, Fx + fx * L);
            g.ctx.strokeStyle = C.purple; g.ctx.lineWidth = 1.5; g.ctx.beginPath(); g.ctx.moveTo(p1x, p1y); g.ctx.lineTo(p2x, p2y); g.ctx.stroke();
            draw.point(g, x, Fx, C.purple, `F(x) = ${n3(Fx, 2)}`);
          }
        },
        info: `
          <p>${sw(C.blue)}${m('y = f(t)')} &nbsp; ${sw(C.purple)}${m('F(x) = ∫<sub>a</sub><sup>x</sup> f(t) dt')}</p>
          <div class="big">${m(`F(${n3(x, 2)}) = ∫<sub>${n3(a)}</sub><sup>${n3(x, 2)}</sup> f(t) dt`)} = <b>${n3(Fx)}</b></div>
          <ul>
            ${T('calc.f-x-is-the', '<li>F(x) is the <b>shaded area</b> from a to x (negative below the x-axis). Move x (▶)</li>')}
            ${T('calc.the-slope-of-the', '<li>The slope of the purple tangent {0} equals {1}</li>', m(`F′(x) = ${n3(deriv(F, x))}`), m(`f(x) = ${n3(fx)}`))}
            ${T('calc.so-differentiation-and-integration', '<li>So {0} — <b>differentiation and integration undo each other</b></li>', m("d/dx ∫<sub>a</sub><sup>x</sup> f(t) dt = f(x)"))}
            ${T('calc.no-area-yet-at', '<li>{0} — no area yet at the starting point</li>', m('F(a) = 0'))}
          </ul>`,
      };
    },
  });

  // 구분구적법을 '정적분으로 정의된 함수' 앞으로
  const ri = scenes.findIndex((s) => s.id === 'riemann');
  scenes.splice(3, 0, scenes.splice(ri, 1)[0]);
  window.CALC_SCENES = scenes;
})();
