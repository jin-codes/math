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
    id: 'linear', group: '일차', name: '일차방정식',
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
        `x항은 왼쪽, 상수항은 오른쪽으로 <b>이항</b> (넘기면 부호가 바뀜)<br>${m(`${poly([[a, 'x'], [-c, 'x']])} = ${poly([[d, ''], [-b, '']])}`)}`,
        `정리하면 ${m(`${poly([[A, 'x']])} = ${frac(B)}`)}`,
      ];
      let answer, overlay;
      if (Math.abs(A) > EPS) {
        const x = B / A, y = a * x + b;
        const par = (v) => (v < 0 ? `(${frac(v)})` : frac(v));
        steps.push(`양변을 ${par(A)}(으)로 나누면 ${m(`x = ${par(B)} ÷ ${par(A)}`)}`);
        answer = `해: ${m(`x = ${frac(x)}`)}`;
        overlay = (g) => {
          draw.dashed(g, x, y, x, 0, C.green);
          draw.point(g, x, y, C.purple, `(${frac(x)}, ${frac(y)})`);
          draw.point(g, x, 0, C.green, `x = ${frac(x)}`);
        };
      } else if (Math.abs(B) < EPS) {
        answer = '<b>해가 무수히 많아요</b> (항등식) — 두 직선이 완전히 겹쳐요';
      } else {
        answer = `<b>해가 없어요</b> — ${m(`0·x = ${frac(B)}`)}은 어떤 x를 넣어도 성립하지 않아요. 두 직선이 평행해요`;
      }
      return {
        items, overlay,
        info: `
          <p>${sw(C.blue)}왼쪽 ${m('y = ' + poly([[a, 'x'], [b, '']]))} &nbsp; ${sw(C.red)}오른쪽 ${m('y = ' + poly([[c, 'x'], [d, '']]))}</p>
          <ol class="steps">${steps.map((s) => `<li>${s}</li>`).join('')}</ol>
          <div class="answer">${answer}</div>
          <p class="hint">양변을 각각 직선으로 그리면, 두 직선이 만나는 점의 x좌표가 방정식의 해예요.</p>`,
      };
    },
  });

  // ---------------------------------------------------------------- 연립일차방정식
  scenes.push({
    id: 'system', group: '일차', name: '연립일차방정식',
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
      const slope = (a, b) => (Math.abs(b) < EPS ? (Math.abs(a) < EPS ? '— (직선이 아님)' : '없음 (세로선)') : frac(-a / b));
      let answer, pt = null;
      const zero1 = Math.abs(a1) < EPS && Math.abs(b1) < EPS, zero2 = Math.abs(a2) < EPS && Math.abs(b2) < EPS;
      if (zero1 || zero2) {
        // x, y가 모두 사라진 식: 0 = c
        const bad = (zero1 && Math.abs(c1) > EPS) || (zero2 && Math.abs(c2) > EPS);
        answer = bad ? '<b>해가 없어요</b> — x, y 계수가 모두 0인데 우변이 0이 아니라 거짓인 식이에요'
          : zero1 && zero2 ? '<b>모든 (x, y)가 해예요</b> — 두 식 모두 0 = 0'
            : '<b>해가 무수히 많아요</b> — 0 = 0은 항상 참이라, 다른 식의 직선 위 모든 점이 해예요';
      } else if (Math.abs(D) > EPS) {
        const x = (c1 * b2 - c2 * b1) / D, y = (a1 * c2 - a2 * c1) / D;
        pt = [x, y];
        answer = `해: ${m(`x = ${frac(x)}, y = ${frac(y)}`)} — 두 직선이 <b>한 점</b>에서 만나요`;
      } else {
        const same = Math.abs(a1 * c2 - a2 * c1) < EPS && Math.abs(b1 * c2 - b2 * c1) < EPS;
        answer = same ? '<b>해가 무수히 많아요</b> — 두 직선이 일치해요' : '<b>해가 없어요</b> — 두 직선이 평행해요 (기울기는 같고 y절편이 달라요)';
      }
      // 가감법 풀이 (y 소거)
      const steps = [];
      if (Math.abs(b1) > EPS && Math.abs(b2) > EPS && Math.abs(D) > EPS) {
        const k1 = b2, k2 = b1;
        steps.push(`y의 계수를 맞추려고 첫째 식 × ${frac(k1)}, 둘째 식 × ${frac(k2)}`);
        steps.push(`${m(`${poly([[a1 * k1, 'x'], [b1 * k1, 'y']])} = ${frac(c1 * k1)}`)}<br>${m(`${poly([[a2 * k2, 'x'], [b2 * k2, 'y']])} = ${frac(c2 * k2)}`)}`);
        steps.push(`두 식을 빼면 y가 사라져요: ${m(`${poly([[D, 'x']])} = ${frac(c1 * k1 - c2 * k2)}`)} → ${m(`x = ${frac(pt[0])}`)}`);
        steps.push(`x를 첫째 식에 대입하면 ${m(`y = ${frac(pt[1])}`)}`);
      } else if (Math.abs(D) > EPS) {
        steps.push('한 식에 y가 없으니 그 식에서 x를 바로 구해 다른 식에 대입해요');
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
          <p>${sw(C.blue)}기울기 ${slope(a1, b1)} &nbsp; ${sw(C.red)}기울기 ${slope(a2, b2)}</p>
          ${steps.length ? `<ol class="steps">${steps.map((s) => `<li>${s}</li>`).join('')}</ol>` : ''}
          <div class="answer">${answer}</div>
          <p class="hint">일차방정식 하나 = 직선 하나. 두 직선의 교점이 연립방정식의 해예요. 평행하게 만들어 보세요.</p>`,
      };
    },
  });

  // ---------------------------------------------------------------- 이차방정식
  scenes.push({
    id: 'quadratic', group: '이차·교점', name: '이차방정식',
    params: [
      { id: 'a', label: 'a', min: -5, max: 5, value: 1, nonzero: true },
      { id: 'b', label: 'b', min: -10, max: 10, value: -2 },
      { id: 'c', label: 'c', min: -10, max: 10, value: -3 },
    ],
    equation: ({ a, b, c }) => `${poly([[a, 'x²'], [b, 'x'], [c, '']])} = 0`,
    solve({ a, b, c }) {
      if (Math.abs(a) < EPS) return { items: [], info: '<p>a = 0 이면 이차방정식이 아니에요.</p>' };
      const r = quadRoots(a, b, c);
      const items = [{ color: C.blue, fn: (x) => a * x * x + b * x + c }];
      const steps = [
        `<b>판별식</b> ${m(`D = b² − 4ac = (${frac(b)})² − 4·(${frac(a)})·(${frac(c)}) = ${frac(r.D)}`)}`,
        r.kind === 'two' ? 'D > 0 → <b>서로 다른 두 실근</b> (그래프가 x축과 두 점에서 만나요)'
          : r.kind === 'double' ? 'D = 0 → <b>중근</b> (그래프가 x축에 접해요)'
            : 'D < 0 → <b>서로 다른 두 허근</b> (그래프가 x축과 만나지 않아요)',
        `<b>근의 공식</b> ${m('x = (−b ± √D) / 2a')}`,
      ];
      let answer;
      if (r.kind === 'double') answer = `${m(`x = ${r.text[0]}`)} (중근)`;
      else if (r.text.length === 2) answer = `${m(`x = ${r.text[0]}`)} 또는 ${m(`x = ${r.text[1]}`)}`;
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
        factor = `<b>인수분해</b> ${m(`${leadTxt}${r.kind === 'double' ? fs[0] + '²' : fs.join('')} = 0`)}`;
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
          <p style="margin-top:10px"><b>근과 계수의 관계</b>: 두 근의 합 ${m(`−b/a = ${frac(-b / a)}`)}, 두 근의 곱 ${m(`c/a = ${frac(c / a)}`)}</p>
          <p class="hint">방정식의 실근 = 이차함수 그래프가 x축과 만나는 점의 x좌표</p>`,
      };
    },
  });

  // ---------------------------------------------------------------- 이차함수와 직선
  scenes.push({
    id: 'parabola-line', group: '이차·교점', name: '이차함수와 직선의 위치 관계',
    params: [
      { id: 'a', label: 'a', min: -3, max: 3, value: 1, nonzero: true }, { id: 'b', label: 'b', min: -6, max: 6, value: 0 }, { id: 'c', label: 'c', min: -6, max: 6, value: 0 },
      { id: 'm', label: 'm', min: -6, max: 6, value: 2 }, { id: 'n', label: 'n', min: -8, max: 8, value: -1 },
    ],
    equation: (p) => `<span class="lhs">y = ${poly([[p.a, 'x²'], [p.b, 'x'], [p.c, '']])}</span><br><span class="rhs">y = ${poly([[p.m, 'x'], [p.n, '']])}</span>`,
    solve({ a, b, c, m: mm, n }) {
      const items = [{ color: C.blue, fn: (x) => a * x * x + b * x + c }, { color: C.red, fn: (x) => mm * x + n }];
      if (Math.abs(a) < EPS) return { items, info: '<p>a = 0 이면 이차함수가 아니에요.</p>' };
      const A = a, B = b - mm, Cc = c - n;
      const r = quadRoots(A, B, Cc);
      const rel = r.kind === 'two' ? '<b>서로 다른 두 점에서 만나요</b> (D > 0)' : r.kind === 'double' ? '<b>한 점에서 접해요</b> (D = 0) — 이 직선은 접선!' : '<b>만나지 않아요</b> (D < 0)';
      return {
        items,
        overlay: (g) => r.real.forEach((x) => {
          const y = mm * x + n;
          draw.point(g, x, y, C.purple, `(${frac(x)}, ${frac(y)})`);
        }),
        info: `
          <ol class="steps">
            <li>두 식을 같다고 놓아요: ${m(`${poly([[a, 'x²'], [b, 'x'], [c, '']])} = ${poly([[mm, 'x'], [n, '']])}`)}</li>
            <li>한쪽으로 모으면 ${m(`${poly([[A, 'x²'], [B, 'x'], [Cc, '']])} = 0`)}</li>
            <li>판별식 ${m(`D = ${frac(r.D)}`)}</li>
          </ol>
          <div class="answer">${rel}${r.real.length ? `<br>교점의 x좌표: ${m((r.each || r.text).join(', '))}` : ''}</div>
          <p class="hint">n 슬라이더를 움직여 직선을 위아래로 옮기면 두 점 → 접점 → 안 만남으로 바뀌는 순간을 볼 수 있어요.</p>`,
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
    if (r.lo === -Infinity && r.hi === Infinity) return '모든 실수';
    if (r.lo === r.hi) return `x = ${name(r.lo)}`;
    if (r.lo === -Infinity) return `x ${lt(r.hiIn)} ${name(r.hi)}`;
    if (r.hi === Infinity) return `x ${r.loIn ? '≥' : '>'} ${name(r.lo)}`;
    return `${name(r.lo)} ${lt(r.loIn)} x ${lt(r.hiIn)} ${name(r.hi)}`;
  }

  scenes.push({
    id: 'inequality', group: '부등식', name: '부등식 (일차·이차)',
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
      const answer = !ranges.length ? '해가 없어요'
        : allBut ? `x ≠ ${name(ranges[0].hi)}인 모든 실수`
          : ranges.map((r) => rangeText(r, name)).join(' 또는 ');
      const pos = sign === '>' || sign === '≥';
      const steps = [];
      if (kind === 'quadratic') {
        steps.push(`먼저 ${m(`${poly([[a, 'x²'], [b, 'x'], [c, '']])} = 0`)}의 근을 구해요: ${roots.length ? m(roots.map(name).join(', ')) : '실근 없음'}`);
        steps.push(`a ${a > 0 ? '> 0 → 아래로 볼록' : '< 0 → 위로 볼록'}한 포물선을 그려요`);
        steps.push(`그래프가 x축보다 <b>${pos ? '위' : '아래'}</b>${sign === '≥' || sign === '≤' ? '(x축 위 포함)' : ''}에 있는 x의 범위를 읽어요`);
      } else if (kind === 'linear') {
        steps.push(`이항하면 ${m(`${poly([[b, 'x']])} ${sign} ${frac(-c)}`)}`);
        steps.push(`양변을 ${frac(b)}(으)로 나눠요${b < 0 ? ' — <b>음수로 나누면 부등호 방향이 바뀌어요!</b>' : ''}`);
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
          <div class="answer">해: ${m(answer)}</div>
          <p class="hint">${sw(C.green)}초록 구간이 해예요. 속이 찬 점(●)은 포함, 빈 점(○)은 포함하지 않아요. a = 0 으로 두면 일차부등식이 돼요.</p>`,
      };
    },
  });

  // ---------------------------------------------------------------- 원과 직선
  scenes.push({
    id: 'circle-line', group: '이차·교점', name: '원과 직선의 위치 관계',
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
      const rel = Math.abs(d - r) < 1e-6 ? '<b>접해요</b> (d = r)' : d < r ? '<b>서로 다른 두 점에서 만나요</b> (d < r)' : '<b>만나지 않아요</b> (d > r)';
      return {
        items: [{ color: C.red, fn: (x) => mm * x + n }],
        overlay: (g) => {
          draw.circle(g, p, q, r, C.blue);
          draw.dashed(g, p, q, foot[0], foot[1], C.orange);
          draw.point(g, p, q, C.blue, `중심 (${frac(p)}, ${frac(q)})`);
          draw.point(g, foot[0], foot[1], C.orange, `d ≈ ${approx(d)}`);
          rr.real.forEach((x) => draw.point(g, x, mm * x + n, C.purple, `(${approx(x)}, ${approx(mm * x + n)})`));
        },
        info: `
          <p><b>방법 1. 거리로 비교</b><br>중심에서 직선까지의 거리 ${m('d = |ma − b + n| / √(m² + 1)')} = ${m(`|(${frac(mm)})(${frac(p)}) − (${frac(q)}) + (${frac(n)})| / √${frac(mm * mm + 1)}`)}<br>${sw(C.orange)}${m(`d ≈ ${approx(d)}`)}, 반지름 ${m(`r = ${frac(r)}`)}</p>
          <p><b>방법 2. 대입해서 판별식</b><br>${m(`${poly([[A, 'x²'], [B, 'x'], [Cc, '']])} = 0`)}, ${m(`D = ${frac(rr.D)}`)}</p>
          <div class="answer">${rel}</div>
          <p class="hint">두 방법의 결론이 항상 같아요: d &lt; r ⇔ D &gt; 0, d = r ⇔ D = 0, d &gt; r ⇔ D &lt; 0</p>`,
      };
    },
  });

  // 부등식을 연립방정식 다음으로 (일차 → 부등식 → 이차 순서)
  const ineq = scenes.findIndex((s) => s.id === 'inequality');
  scenes.splice(2, 0, scenes.splice(ineq, 1)[0]);
  window.EQ_SCENES = scenes;
  window.EqUtil = { frac, poly, quadRoots, solveIneq, draw };
})();
