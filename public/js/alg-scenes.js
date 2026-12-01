// 대수 장면 (영어·한국어 공용: 글자는 모두 T('키', '영어')로, 한국어는 js/ko/strings.js)
(function () {
  const { poly, frac, quadRoots } = window.EqUtil;
  const C = { x2: '#3e63dd', x: '#30a46c', one: '#f76b15', neg: '#e5484d', ink: '#1f2430', gray: '#8a90a0' };
  const m = (s) => `<span class="m">${s}</span>`;
  const par = (v) => (v < 0 ? `(${frac(v)})` : frac(v)); // 음수는 괄호
  const sw = (c) => `<span class="swatch" style="background:${c}"></span>`;

  // 음수 타일 빗금: 색을 못 구분해도, 라벨이 안 들어가는 작은 타일이어도 음수인 걸 알 수 있게
  function hatch(ctx, x, y, w, h, col) {
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.strokeStyle = col; ctx.globalAlpha = 0.45; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let d = -h; d < w; d += 7) { ctx.moveTo(x + d, y + h); ctx.lineTo(x + d + h, y); }
    ctx.stroke(); ctx.restore();
  }

  // ---------- 넓이 모형 그리기 ----------
  // cols / rows: [{ len: 'x' | 1, sign: ±1 }, ...]  →  각 칸이 타일 하나
  function drawAreaModel(ctx, w, h, cols, rows, X, topLabel, leftLabel) {
    const len = (s) => (s.len === 'x' ? X : 1);
    const W = cols.reduce((a, s) => a + len(s), 0), H = rows.reduce((a, s) => a + len(s), 0);
    const pad = { l: 92, r: 30, t: 86, b: 30 };
    const k = Math.min((w - pad.l - pad.r) / W, (h - pad.t - pad.b) / H, 100);
    const ox = pad.l + ((w - pad.l - pad.r) - W * k) / 2, oy = pad.t + ((h - pad.t - pad.b) - H * k) / 2;

    // 위쪽·왼쪽 변 길이 표시
    ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let cx = ox;
    for (const s of cols) {
      const L = len(s) * k;
      ctx.fillStyle = s.sign < 0 ? C.neg : '#4b5263';
      ctx.fillText(s.len === 'x' ? (s.sign < 0 ? '−x' : 'x') : (s.sign < 0 ? '−1' : '1'), cx + L / 2, oy - 14);
      ctx.strokeStyle = '#c3c8d2'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx, oy - 24); ctx.lineTo(cx, oy - 4); ctx.stroke();
      cx += L;
    }
    ctx.beginPath(); ctx.moveTo(cx, oy - 24); ctx.lineTo(cx, oy - 4); ctx.stroke();
    let cy = oy;
    for (const s of rows) {
      const L = len(s) * k;
      ctx.fillStyle = s.sign < 0 ? C.neg : '#4b5263'; ctx.textAlign = 'right';
      ctx.fillText(s.len === 'x' ? (s.sign < 0 ? '−x' : 'x') : (s.sign < 0 ? '−1' : '1'), ox - 12, cy + L / 2);
      cy += L;
    }
    ctx.textAlign = 'center';
    ctx.font = 'italic 600 17px "Times New Roman", serif'; ctx.fillStyle = C.ink;
    ctx.fillText(topLabel, ox + (W * k) / 2, oy - 48);
    ctx.save(); ctx.translate(ox - 56, oy + (H * k) / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(leftLabel, 0, 0); ctx.restore();

    // 타일
    cy = oy;
    for (const r of rows) {
      cx = ox;
      for (const c of cols) {
        const tw = len(c) * k, th = len(r) * k, sign = r.sign * c.sign;
        const kind = r.len === 'x' && c.len === 'x' ? 'x2' : r.len === 'x' || c.len === 'x' ? 'x' : 'one';
        const col = sign < 0 ? C.neg : C[kind];
        ctx.fillStyle = col; ctx.globalAlpha = sign < 0 ? 0.2 : 0.22; ctx.fillRect(cx, cy, tw, th);
        if (sign < 0) { ctx.globalAlpha = 1; hatch(ctx, cx, cy, tw, th, col); }
        ctx.globalAlpha = 1; ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.strokeRect(cx + 0.75, cy + 0.75, tw - 1.5, th - 1.5);
        if (Math.min(tw, th) > 13) {
          const name = kind === 'x2' ? 'x²' : kind === 'x' ? 'x' : '1';
          ctx.fillStyle = col; ctx.font = `600 ${Math.max(10, Math.min(15, Math.min(tw, th) * 0.45))}px ui-sans-serif, system-ui, sans-serif`;
          ctx.fillText((sign < 0 ? '−' : '') + name, cx + tw / 2, cy + th / 2);
        }
        cx += tw;
      }
      cy += len(r) * k;
    }
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.strokeRect(ox, oy, W * k, H * k);
  }

  // 타일을 직사각형으로 못 만들 때: 종류별로 늘어놓기
  function drawLooseTiles(ctx, w, h, p, q, r, X) {
    const k = Math.min(40, (w - 80) / (Math.max(1, p) * (X + 0.4) + Math.abs(q) * 1.4 + 2));
    let x = 40;
    const y = h / 2 - (X * k) / 2;
    const tile = (tw, th, col, label) => {
      ctx.fillStyle = col; ctx.globalAlpha = 0.22; ctx.fillRect(x, y, tw, th); ctx.globalAlpha = 1;
      if (col === C.neg) hatch(ctx, x, y, tw, th, col);
      ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, tw, th);
      ctx.fillStyle = col; ctx.font = '600 12px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (Math.min(tw, th) > 12) ctx.fillText(label, x + tw / 2, y + th / 2);
      x += tw + 6;
    };
    for (let i = 0; i < Math.abs(p); i++) tile(X * k, X * k, p < 0 ? C.neg : C.x2, (p < 0 ? '−' : '') + 'x²');
    x += 10;
    for (let i = 0; i < Math.abs(q); i++) tile(k, X * k, q < 0 ? C.neg : C.x, (q < 0 ? '−' : '') + 'x');
    x += 10;
    const ones = Math.abs(r);
    for (let i = 0; i < ones; i++) {
      const row = Math.floor(i / 4), colI = i % 4;
      const sx = x + colI * (k + 3), sy = y + row * (k + 3);
      const col = r < 0 ? C.neg : C.one;
      ctx.fillStyle = col; ctx.globalAlpha = 0.22; ctx.fillRect(sx, sy, k, k); ctx.globalAlpha = 1;
      if (col === C.neg) hatch(ctx, sx, sy, k, k, col);
      ctx.strokeStyle = col; ctx.strokeRect(sx, sy, k, k);
    }
  }

  const segs = (a, b) => [
    ...Array.from({ length: Math.abs(a) }, () => ({ len: 'x', sign: Math.sign(a) })),
    ...Array.from({ length: Math.abs(b) }, () => ({ len: 1, sign: Math.sign(b) })),
  ];

  // px² + qx + r = (ax + b)(cx + d) 인 정수 찾기 (a, c > 0)
  function factorInt(p, q, r) {
    if (p <= 0) return null;
    for (let a = 1; a <= p; a++) {
      if (p % a) continue;
      const c = p / a;
      for (let b = -20; b <= 20; b++) for (let d = -20; d <= 20; d++) {
        if (b * d === r && a * d + b * c === q) return { a, b, c, d };
      }
    }
    return null;
  }

  const scenes = [];

  // ---------------------------------------------------------------- 넓이 모형: 전개·인수분해
  scenes.push({
    id: 'area-model', group: T('alg.g.poly', 'Polynomials'), name: T('alg.area.name', 'Expanding & factoring (area model)'),
    select: { id: 'mode', options: [['expand', T('alg.area.expand', 'Expand')], ['factor', T('alg.area.factor', 'Factor')]], value: 'expand' },
    params: [
      { id: 'a', label: 'a', min: 1, max: 3, value: 1, show: (v) => v.mode === 'expand' },
      { id: 'b', label: 'b', min: -5, max: 6, value: 2, show: (v) => v.mode === 'expand' },
      { id: 'c', label: 'c', min: 1, max: 3, value: 1, show: (v) => v.mode === 'expand' },
      { id: 'd', label: 'd', min: -5, max: 6, value: 3, show: (v) => v.mode === 'expand' },
      { id: 'p', label: 'p', min: 1, max: 6, value: 1, show: (v) => v.mode === 'factor' },
      { id: 'q', label: 'q', min: -10, max: 12, value: 5, show: (v) => v.mode === 'factor' },
      { id: 'r', label: 'r', min: -12, max: 20, value: 6, show: (v) => v.mode === 'factor' },
      { id: 'X', label: 'x', min: 1.5, max: 5, step: 0.1, value: 2.6, hint: T('alg.area.xhint', 'length of x (only for the picture)') },
    ],
    equation: (v) => (v.mode === 'expand'
      ? `(${poly([[v.a, 'x'], [v.b, '']])})(${poly([[v.c, 'x'], [v.d, '']])})`
      : `${poly([[v.p, 'x²'], [v.q, 'x'], [v.r, '']])}`),
    draw(ctx, w, h, v) {
      let a, b, c, d, found = true;
      if (v.mode === 'expand') ({ a, b, c, d } = v);
      else {
        const f = factorInt(v.p, v.q, v.r);
        if (f) ({ a, b, c, d } = f); else found = false;
      }
      if (!found) {
        drawLooseTiles(ctx, w, h, v.p, v.q, v.r, v.X);
        const D = v.q * v.q - 4 * v.p * v.r;
        return `
          <p>${T('alg.area.tiles', 'Tiles')}: ${sw(C.x2)}x² × ${v.p} &nbsp; ${sw(v.q < 0 ? C.neg : C.x)}x × ${v.q} &nbsp; ${sw(v.r < 0 ? C.neg : C.one)}1 × ${v.r}</p>
          <div class="answer">${T('alg.area.noRect', 'These tiles cannot form a rectangle with whole-number sides, so it does not factor over the integers.')}</div>
          <p class="hint">${T('alg.area.disc', 'Check: discriminant D = q² − 4pr = {0}. It factors over the integers only when D is a perfect square.', frac(D))}</p>`;
      }
      drawAreaModel(ctx, w, h, segs(a, b), segs(c, d), v.X, `${poly([[a, 'x'], [b, '']])}`, `${poly([[c, 'x'], [d, '']])}`);
      const ac = a * c, mid = a * d + b * c, bd = b * d;
      const posX = (a * Math.max(d, 0) + Math.max(b, 0) * c), negX = (a * Math.max(-d, 0) + Math.max(-b, 0) * c);
      const zero = posX > 0 && negX > 0;
      const f1 = `(${poly([[a, 'x'], [b, '']])})`, f2 = `(${poly([[c, 'x'], [d, '']])})`;
      const factored = f1 === f2 ? `${f1}²` : f1 + f2; // 같은 인수 두 번이면 제곱으로
      // 전개식의 각 항을 해당 타일 색으로 (그림과 식을 바로 잇기)
      const cpoly = (terms) => terms.filter(([k]) => k !== 0).map(([k, v, col], i) =>
        `${i ? (k < 0 ? ' − ' : ' + ') : k < 0 ? '−' : ''}<span style="color:${col}">${poly([[Math.abs(k), v]])}</span>`).join('') || '0';
      const expanded = cpoly([[ac, 'x²', C.x2], [mid, 'x', mid < 0 ? C.neg : C.x], [bd, '', bd < 0 ? C.neg : C.one]]);
      const hasNeg = b < 0 || d < 0;
      const cnt = (v, col) => `<b class="cnt" style="color:${col}">${frac(v)}</b>`;
      return `
        <div class="big">${m(`${factored} = ${expanded}`)}</div>
        <div class="key">${T('alg.area.idea', 'The rectangle’s <b>width × height</b> is the product, and the <b>sum of the tiles</b> is the expanded form. Factoring is the same picture read backwards.')}</div>
        <table class="tiles">
          <tr><td>${sw(C.x2)}x² ${T('alg.area.tile', 'tiles')}</td><td>a × c = ${cnt(ac, C.x2)}</td></tr>
          <tr><td>${sw(C.x)}x ${T('alg.area.tile', 'tiles')}</td><td>a × d + b × c = ${par(a)}·${par(d)} + ${par(b)}·${par(c)} = ${cnt(mid, mid < 0 ? C.neg : C.x)}</td></tr>
          <tr><td>${sw(C.one)}1 ${T('alg.area.tile', 'tiles')}</td><td>b × d = ${cnt(bd, bd < 0 ? C.neg : C.one)}</td></tr>
        </table>
        <ul>
          ${hasNeg ? `<li>${T('alg.area.neg', '{0}Red tiles are negative (one side is negative).', sw(C.neg))}</li>` : ''}
          ${zero ? `<li>${T('alg.area.zero', 'There are both + and − x tiles: each pair cancels out (a <b>zero pair</b>), leaving {0}.', poly([[mid, 'x']]))}</li>` : ''}
          <li>${T('alg.area.x', 'Move the x slider: the picture changes but the identity always holds, because x can be any number.')}</li>
        </ul>`;
    },
  });

  // ---------------------------------------------------------------- 완전제곱식 만들기
  // 타일 하나 그리기 (단위: 픽셀)
  function tileRect(ctx, x, y, tw, th, col, label, o = {}) {
    ctx.fillStyle = col; ctx.globalAlpha = o.alpha ?? 0.22; ctx.fillRect(x, y, tw, th); ctx.globalAlpha = 1;
    if (col === C.neg && !o.dash) hatch(ctx, x, y, tw, th, col); // 점선(방금 뺀 타일)은 빼고
    ctx.strokeStyle = col; ctx.lineWidth = o.lw || 1.5;
    if (o.dash) ctx.setLineDash(o.dash);
    ctx.strokeRect(x + 0.75, y + 0.75, tw - 1.5, th - 1.5);
    ctx.setLineDash([]);
    if (label && Math.min(tw, th) > 13) {
      ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `600 ${Math.max(10, Math.min(15, Math.min(tw, th) * 0.45))}px ui-sans-serif, system-ui, sans-serif`;
      ctx.fillText(label, x + tw / 2, y + th / 2);
    }
  }

  function drawCompleteSquare(ctx, w, h, v) {
    const hh = v.b / 2, k = Math.abs(hh), step = +v.step;
    const X = hh < 0 ? Math.max(v.X, k + 1.5) : v.X; // 빼는 그림은 x가 h보다 커야 보여요
    const cN = Math.abs(v.c), cCols = Math.min(4, Math.max(1, cN));
    const cW = cN ? cCols + 1.2 : 0;
    // 그림 전체 크기 (단위 길이)
    const mainW = step === 1 ? X + (k ? 0.6 + Math.abs(v.b) * 1.25 : 0) : X + (hh > 0 ? k : 0);
    const mainH = step === 1 ? X : X + (hh > 0 ? k : 0);
    const pad = { l: 70, r: 30, t: 70, b: 40 };
    const s = Math.min((w - pad.l - pad.r) / (mainW + cW), (h - pad.t - pad.b) / Math.max(mainH, Math.ceil(cN / 4)), 100);
    const ox = pad.l + ((w - pad.l - pad.r) - (mainW + cW) * s) / 2, oy = pad.t + ((h - pad.t - pad.b) - mainH * s) / 2;
    const xCol = hh < 0 ? C.neg : C.x, xLab = hh < 0 ? '−x' : 'x';
    const label = (t, x, y, col = '#4b5263', bg = false) => {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif';
      if (bg) { const tw = ctx.measureText(t).width + 10; ctx.fillStyle = '#fff'; ctx.fillRect(x - tw / 2, y - 10, tw, 20); }
      ctx.fillStyle = col; ctx.fillText(t, x, y);
    };

    if (step === 1) {
      tileRect(ctx, ox, oy, X * s, X * s, C.x2, 'x²');
      let x = ox + (X + 0.6) * s;
      for (let i = 0; i < Math.abs(v.b); i++) { tileRect(ctx, x, oy, s, X * s, xCol, xLab); x += 1.25 * s; }
    } else if (hh >= 0) {
      // x² 정사각형 + 오른쪽·아래로 h개씩 나눠 붙이기
      tileRect(ctx, ox, oy, X * s, X * s, C.x2, 'x²');
      for (let i = 0; i < k; i++) tileRect(ctx, ox + (X + i) * s, oy, s, X * s, C.x, 'x');
      for (let i = 0; i < k; i++) tileRect(ctx, ox, oy + (X + i) * s, X * s, s, C.x, 'x');
      const cx = ox + X * s, cy = oy + X * s;
      if (k) {
        if (step === 2) {
          ctx.setLineDash([6, 5]); ctx.strokeStyle = C.one; ctx.lineWidth = 2; ctx.strokeRect(cx, cy, k * s, k * s); ctx.setLineDash([]);
          label('?', cx + (k * s) / 2, cy + (k * s) / 2, C.one);
        } else {
          for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) tileRect(ctx, cx + i * s, cy + j * s, s, s, C.one, '1', { alpha: 0.4, lw: 2 });
        }
      }
      // 변 길이
      label('x', ox + (X * s) / 2, oy - 14); if (k) label(frac(k), cx + (k * s) / 2, oy - 14, C.x);
      label('x', ox - 14, oy + (X * s) / 2); if (k) label(frac(k), ox - 14, cy + (k * s) / 2, C.x);
      if (step === 3) {
        ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5; ctx.strokeRect(ox, oy, (X + k) * s, (X + k) * s);
        ctx.font = 'italic 600 17px "Times New Roman", serif'; ctx.fillStyle = C.ink; ctx.textAlign = 'center';
        ctx.fillText(`x + ${frac(k)}`, ox + ((X + k) * s) / 2, oy - 40);
      }
    } else {
      // (x − h)²: x² 정사각형 안에서 오른쪽·아래 띠를 빼기. 모서리는 두 번 빠짐
      tileRect(ctx, ox, oy, X * s, X * s, C.x2, '', { alpha: 0.12 });
      label('x²', ox + 16, oy + 14, C.x2);
      const ix = ox + (X - k) * s, iy = oy + (X - k) * s;
      for (let i = 0; i < k; i++) tileRect(ctx, ix + i * s, oy, s, X * s, C.neg, '', { alpha: 0.18 });
      for (let i = 0; i < k; i++) tileRect(ctx, ox, iy + i * s, X * s, s, C.neg, '', { alpha: 0.18 });
      label('−x', ix + (k * s) / 2, oy + ((X - k) * s) / 2, C.neg, true);
      label('−x', ox + ((X - k) * s) / 2, iy + (k * s) / 2, C.neg, true);
      if (step === 2) label('×2', ix + (k * s) / 2, iy + (k * s) / 2, C.neg, true);
      else {
        for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) tileRect(ctx, ix + i * s, iy + j * s, s, s, C.one, '+1', { alpha: 0.4, lw: 2 });
        ctx.strokeStyle = C.x2; ctx.lineWidth = 3; ctx.strokeRect(ox, oy, (X - k) * s, (X - k) * s);
        ctx.font = 'italic 600 17px "Times New Roman", serif'; ctx.fillStyle = C.x2; ctx.textAlign = 'center';
        ctx.fillText(`(x − ${frac(k)})²`, ox + ((X - k) * s) / 2, oy + ((X - k) * s) / 2);
      }
      label('x', ox + (X * s) / 2, oy - 34);
      label(frac(k), ix + (k * s) / 2, oy - 14, C.neg);
      label(`x − ${frac(k)}`, ox + ((X - k) * s) / 2, oy - 14, C.x2);
      ctx.strokeStyle = '#c3c8d2'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ix, oy - 24); ctx.lineTo(ix, oy - 4); ctx.stroke();
    }

    // 상수항 c 타일: 오른쪽에 따로
    if (cN) {
      const bx = ox + (mainW + 1.2) * s, cs = Math.min(s, 36);
      const col = v.c < 0 ? C.neg : C.one;
      for (let i = 0; i < cN; i++) tileRect(ctx, bx + (i % 4) * (cs + 3), oy + Math.floor(i / 4) * (cs + 3), cs, cs, col, '', { alpha: 0.18 });
      label(`c = ${frac(v.c)}`, bx + (cCols * (cs + 3)) / 2, oy - 14, col);
    }
  }

  scenes.push({
    id: 'complete-square', group: T('alg.g.poly', 'Polynomials'), name: T('alg.cs.name', 'Completing the square'),
    select: { id: 'step', options: [['1', T('alg.cs.s1', '1. Tiles')], ['2', T('alg.cs.s2', '2. Split in half')], ['3', T('alg.cs.s3', '3. Fill the corner')]], value: '1' },
    params: [
      { id: 'b', label: 'b', min: -10, max: 10, step: 2, value: 6, hint: T('alg.cs.bhint', 'even numbers only, so the tiles split evenly') },
      { id: 'c', label: 'c', min: -10, max: 12, value: 5 },
      { id: 'X', label: 'x', min: 1.5, max: 6, step: 0.1, value: 3, hint: T('alg.area.xhint', 'length of x (only for the picture)') },
    ],
    equation: (v) => poly([[1, 'x²'], [v.b, 'x'], [v.c, '']]),
    draw(ctx, w, h, v) {
      drawCompleteSquare(ctx, w, h, v);
      const hh = v.b / 2, k = Math.abs(hh), sq = hh * hh, step = +v.step;
      const xh = hh === 0 ? 'x' : `x ${hh < 0 ? '−' : '+'} ${frac(k)}`;
      const rest = v.c - sq;
      const vertex = `(${xh})²${rest ? (rest < 0 ? ` − ${frac(-rest)}` : ` + ${frac(rest)}`) : ''}`;
      if (v.b === 0) {
        return `<p>${T('alg.cs.zero', 'With b = 0 there are no x tiles: x² + c is already in completed form.')}</p>
          <div class="big">${m(`${poly([[1, 'x²'], [v.c, '']])}`)}</div>`;
      }
      const steps = [
        `<li${step === 1 ? ' class="now"' : ''}>${T('alg.cs.i1', 'Lay out one x² tile and {0} x tiles. They do not make a square yet.', frac(Math.abs(v.b)))}</li>`,
        `<li${step === 2 ? ' class="now"' : ''}>${hh > 0
          ? T('alg.cs.i2', 'Split the x tiles in half: {0} on the right, {0} on the bottom. Half of b is {0}.', frac(k))
          : T('alg.cs.i2n', 'b is negative, so cut {0} strips off the right and {0} off the bottom of the x² square. The corner is cut away twice.', frac(k))}</li>`,
        `<li${step === 3 ? ' class="now"' : ''}>${hh > 0
          ? T('alg.cs.i3', 'The corner is missing {0} × {0} = {1} unit tiles. Add them and you have a square: x² + {2}x + {1} = (x + {0})².', frac(k), frac(sq), frac(v.b))
          : T('alg.cs.i3n', 'Add the {1} unit tiles back to the corner. What is left is a square: x² − {2}x + {1} = (x − {0})².', frac(k), frac(sq), frac(-v.b))}</li>`,
      ];
      let solve = '';
      if (step === 3) {
        const r = quadRoots(1, v.b, v.c);
        const rhs = sq - v.c;
        solve = `
          <h3>${T('alg.cs.solve', 'Solving {0} = 0', poly([[1, 'x²'], [v.b, 'x'], [v.c, '']]))}</h3>
          <p>${m(`(${xh})² = ${frac(rhs)}`)}</p>
          <div class="answer">${rhs < 0
            ? T('alg.cs.noReal', 'A square cannot be negative, so there is no real solution.')
            : rhs === 0 ? m(`x = ${frac(-hh)}`) + ` (${T('alg.cs.double', 'double root')})`
            : m(`x = ${r.text.join(', ')}`)}</div>`;
      }
      return `
        <div class="big">${m(`${poly([[1, 'x²'], [v.b, 'x'], [v.c, '']])} = ${vertex}`)}</div>
        <ol class="steps">${steps.join('')}</ol>
        <p>${T('alg.cs.adjust', 'We added {0} to make the square, so we also subtract it: c − {0} = {1}.', frac(sq), frac(rest))}</p>
        <p class="hint">${T('alg.cs.vertex', 'This is the vertex form: the parabola y = {0} has its vertex at ({1}, {2}).', poly([[1, 'x²'], [v.b, 'x'], [v.c, '']]), frac(-hh), frac(rest))}</p>
        ${solve}`;
    },
  });

  // ---------------------------------------------------------------- 저울로 일차방정식 풀기
  // ax + b = cx + d 를 단계별 상태로: [{ L: {x, one}, R: {x, one}, eq }, ...]
  function balanceSteps(a, b, c, d) {
    const st = [{ L: { x: a, one: b }, R: { x: c, one: d }, kind: 'start' }];
    const A = Math.abs(a - c), xLeft = a >= c;
    const mn = Math.min(a, c);
    let cur = st[0];
    if (mn > 0) {
      cur = { L: { x: a - mn, one: b }, R: { x: c - mn, one: d }, kind: 'x', n: mn };
      st.push(cur);
    }
    if (A === 0) return { st, A, xLeft };
    const own = xLeft ? cur.L.one : cur.R.one;
    if (own !== 0) {
      const L = { ...cur.L, one: cur.L.one - own }, R = { ...cur.R, one: cur.R.one - own };
      cur = { L, R, kind: 'one', n: own };
      st.push(cur);
    }
    const e = xLeft ? cur.R.one : cur.L.one;
    if (A !== 1) {
      const v = e / A;
      cur = xLeft ? { L: { x: 1, one: 0 }, R: { x: 0, one: v }, kind: 'div', n: A } : { L: { x: 0, one: v }, R: { x: 1, one: 0 }, kind: 'div', n: A };
      st.push(cur);
    }
    return { st, A, xLeft, sol: e / A };
  }

  // 접시 위 물건 그리기. prev가 있으면 빠진 것은 점선 유령, 새로 생긴 것은 굵은 테두리
  function drawPan(ctx, cx, panY, cur, prev, s) {
    const items = [];
    const xs = cur.x, ps = prev ? prev.x : xs;
    for (let i = 0; i < Math.max(xs, ps); i++) items.push({ kind: 'x', ghost: i >= xs });
    const isInt = Number.isInteger(cur.one) && Math.abs(cur.one) <= 15;
    if (!isInt) items.push({ kind: 'val', v: cur.one });
    else {
      const n = cur.one, p = prev ? prev.one : n;
      const same = Math.sign(n) === Math.sign(p) || p === 0;
      const cnt = Math.abs(n);
      for (let i = 0; i < cnt; i++) items.push({ kind: 'one', neg: n < 0, fresh: prev && (!same || i >= Math.abs(p)) });
      if (prev && Number.isInteger(p) && Math.sign(n) === Math.sign(p) && Math.abs(p) > cnt) {
        for (let i = cnt; i < Math.abs(p); i++) items.push({ kind: 'one', neg: p < 0, ghost: true });
      } else if (prev && Number.isInteger(p) && p !== 0 && n !== 0 && Math.sign(n) !== Math.sign(p)) {
        for (let i = 0; i < Math.abs(p); i++) items.push({ kind: 'one', neg: p < 0, ghost: true });
      } else if (prev && Number.isInteger(p) && p !== 0 && n === 0) {
        for (let i = 0; i < Math.abs(p); i++) items.push({ kind: 'one', neg: p < 0, ghost: true });
      }
    }
    // 아래부터 쌓기: x 상자 한 줄, 그 위로 1 타일 5개씩
    const xBox = s * 1.5, unit = s * 0.85, gap = 4;
    const xItems = items.filter((it) => it.kind === 'x'), rest = items.filter((it) => it.kind !== 'x');
    let y = panY - 4;
    const drawItem = (it, x, yTop, size) => {
      const col = it.kind === 'x' ? C.x2 : it.neg ? C.neg : C.one;
      if (it.kind === 'val') {
        const t = frac(it.v), tw = Math.max(size * 1.6, ctx.measureText(t).width + 18);
        tileRect(ctx, x - tw / 2 + size / 2, yTop, tw, size, it.v < 0 ? C.neg : C.one, '', { alpha: 0.3, lw: 2 });
        ctx.fillStyle = it.v < 0 ? C.neg : C.one; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '700 14px ui-sans-serif, system-ui, sans-serif'; ctx.fillText(t, x + size / 2, yTop + size / 2);
        return;
      }
      const label = it.kind === 'x' ? 'x' : it.neg ? '−1' : '1';
      if (it.ghost) { ctx.globalAlpha = 0.45; tileRect(ctx, x, yTop, size, size, col, label, { alpha: 0.05, dash: [4, 3] }); ctx.globalAlpha = 1; }
      else tileRect(ctx, x, yTop, size, size, col, label, { alpha: it.kind === 'x' ? 0.3 : 0.25, lw: it.fresh ? 3 : 1.5 });
      if (it.ghost) { ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + 3, yTop + size - 3); ctx.lineTo(x + size - 3, yTop + 3); ctx.stroke(); }
    };
    if (xItems.length) {
      const W = xItems.length * (xBox + gap) - gap;
      xItems.forEach((it, i) => drawItem(it, cx - W / 2 + i * (xBox + gap), y - xBox, xBox));
      y -= xBox + gap;
    }
    const perRow = 5;
    for (let r = 0; r * perRow < rest.length; r++) {
      const row = rest.slice(r * perRow, r * perRow + perRow);
      ctx.font = '700 14px ui-sans-serif, system-ui, sans-serif';
      const W = row.length * (unit + gap) - gap;
      row.forEach((it, i) => drawItem(it, cx - W / 2 + i * (unit + gap), y - unit, unit));
      y -= unit + gap;
    }
  }

  function drawBalance(ctx, w, h, cur, prev) {
    const s = Math.min(34, w / 22, h / 15);
    const hang = s * 5.6 + 30; // 접시가 막대 아래로 매달린 깊이 (물건이 들어갈 자리)
    const px = w / 2, baseY = h - 30, pivotY = Math.max(60, (h - hang) * 0.4), R = Math.min(w * 0.3, 260);
    // 받침대: 기둥 + 바닥판
    ctx.fillStyle = '#c9ced8';
    ctx.fillRect(px - 7, pivotY, 14, baseY - pivotY);
    ctx.beginPath(); ctx.moveTo(px - 70, baseY); ctx.lineTo(px + 70, baseY); ctx.lineTo(px + 50, baseY - 16); ctx.lineTo(px - 50, baseY - 16); ctx.closePath(); ctx.fill();
    // 막대 (항상 수평: 등식이니까)
    ctx.strokeStyle = '#4b5263'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px - R, pivotY); ctx.lineTo(px + R, pivotY); ctx.stroke();
    ctx.fillStyle = '#4b5263'; ctx.beginPath(); ctx.arc(px, pivotY, 8, 0, Math.PI * 2); ctx.fill();
    ctx.lineCap = 'butt';
    for (const side of [-1, 1]) {
      const cx = px + side * R, panY = pivotY + hang, pw = Math.min(R * 0.95, 210);
      ctx.strokeStyle = '#8a90a0'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx, pivotY); ctx.lineTo(cx - pw / 2, panY); ctx.moveTo(cx, pivotY); ctx.lineTo(cx + pw / 2, panY); ctx.stroke();
      ctx.strokeStyle = '#4b5263'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx - pw / 2, panY); ctx.quadraticCurveTo(cx, panY + 18, cx + pw / 2, panY); ctx.stroke();
      drawPan(ctx, cx, panY, side < 0 ? cur.L : cur.R, prev && (side < 0 ? prev.L : prev.R), s);
    }
    ctx.fillStyle = C.ink; ctx.font = 'italic 600 26px "Times New Roman", serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('=', px, pivotY - 28);
  }

  const side = (o) => poly([[o.x, 'x'], [o.one, '']]);
  scenes.push({
    id: 'balance', group: T('alg.g.eq', 'Equations'), name: T('alg.bal.name', 'Solving with a balance'),
    select: {
      id: 'step', value: '0',
      options: (v) => balanceSteps(v.a, v.b, v.c, v.d).st.map((_, k) => [String(k), k === 0 ? T('alg.bal.s0', 'Start') : T(`alg.bal.s${k}`, `Step ${k}`)]),
    },
    params: [
      { id: 'a', label: 'a', min: 0, max: 4, value: 3 },
      { id: 'b', label: 'b', min: -6, max: 9, value: 2 },
      { id: 'c', label: 'c', min: 0, max: 4, value: 1 },
      { id: 'd', label: 'd', min: -6, max: 9, value: 8 },
    ],
    equation: (v) => `${side({ x: v.a, one: v.b })} = ${side({ x: v.c, one: v.d })}`,
    draw(ctx, w, h, v) {
      const { st, A, xLeft, sol } = balanceSteps(v.a, v.b, v.c, v.d);
      const i = Math.min(+v.step, st.length - 1);
      drawBalance(ctx, w, h, st[i], i > 0 ? st[i - 1] : null);
      const desc = (S) => {
        if (S.kind === 'start') return T('alg.bal.d0', 'Each side of the equation goes on a pan. They weigh the same, so the beam is level.');
        if (S.kind === 'x') return T('alg.bal.dx', 'Take {0} from <b>both</b> sides. The beam stays level.', poly([[S.n, 'x']]));
        if (S.kind === 'one') return S.n > 0
          ? T('alg.bal.dsub', 'Take {0} from <b>both</b> sides, so the x side has only x left.', frac(S.n))
          : T('alg.bal.dadd', 'Add {0} to <b>both</b> sides: each −1 is cancelled by a +1 (a zero pair).', frac(-S.n));
        return T('alg.bal.ddiv', 'Split each side into {0} equal groups and keep one group: divide both sides by {0}.', S.n);
      };
      const list = st.map((S, k) => `<li${k === i ? ' class="now"' : ''}>${m(`${side(S.L)} = ${side(S.R)}`)}<br>${desc(S)}</li>`).join('');
      let end;
      if (A === 0) {
        end = v.b === v.d
          ? `<div class="answer">${T('alg.bal.all', 'Both sides are exactly the same: every x works (an identity).')}</div>`
          : `<div class="answer">${T('alg.bal.none', 'The x tiles are gone but {0} ≠ {1}: no x can balance this, so there is no solution.', frac(v.b), frac(v.d))}</div>`;
      } else {
        end = `<div class="answer">${m(`x = ${frac(sol)}`)}</div>
          <p class="hint">${T('alg.bal.check', 'Check: put x = {0} back in. Left = {1}, right = {2}.', frac(sol), frac(v.a * sol + v.b), frac(v.c * sol + v.d))}</p>`;
      }
      return `
        <ol class="steps">${list}</ol>
        ${i === st.length - 1 ? end : ''}
        <ul>
          <li>${T('alg.bal.rule', 'The rule: whatever you do to one pan, do the same to the other. Then the balance never tips.')}</li>
          <li>${T('alg.bal.ghost', 'Dashed, crossed-out tiles were just removed; tiles with a thick border were just added.')}</li>
        </ul>`;
    },
  });

  // ---------------------------------------------------------------- 수직선 공통
  // 수직선 그리기 → 값을 픽셀로 바꾸는 함수 X(v) 를 돌려줘요
  function axis(ctx, L, R, y, lo, hi, name) {
    const X = (v) => L + ((v - lo) / (hi - lo)) * (R - L);
    ctx.strokeStyle = '#4b5263'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(L - 14, y); ctx.lineTo(R + 14, y); ctx.stroke();
    for (const [x, d] of [[L - 18, -1], [R + 18, 1]]) {
      ctx.fillStyle = '#4b5263'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - d * 9, y - 5); ctx.lineTo(x - d * 9, y + 5); ctx.closePath(); ctx.fill();
    }
    const span = hi - lo, step = span <= 28 ? 1 : span <= 60 ? 2 : span <= 140 ? 5 : 10;
    const px = (R - L) / (span / step), every = px < 22 ? 2 : 1;
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (let v = Math.ceil(lo / step) * step, i = 0; v <= hi; v += step, i++) {
      const x = X(v), major = v === 0;
      ctx.strokeStyle = major ? '#4b5263' : '#9aa1b0'; ctx.lineWidth = major ? 2 : 1;
      ctx.beginPath(); ctx.moveTo(x, y - (major ? 8 : 5)); ctx.lineTo(x, y + (major ? 8 : 5)); ctx.stroke();
      if ((v / step) % every === 0) { ctx.fillStyle = major ? C.ink : '#6b7180'; ctx.fillText(frac(v), x, y + 10); }
    }
    if (name) {
      ctx.font = 'italic 600 16px "Times New Roman", serif'; ctx.fillStyle = C.ink; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(name, L - 30, y);
    }
    return X;
  }

  // 해 칠하기: pieces = [{ lo, hi, loC, hiC }] (±Infinity = 끝없이)
  function shade(ctx, X, y, pieces, lo, hi, col) {
    for (const p of pieces) {
      const a = Math.max(p.lo, lo - 0.6), b = Math.min(p.hi, hi + 0.6);
      ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.globalAlpha = 0.75; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(X(a), y); ctx.lineTo(X(b), y); ctx.stroke(); ctx.globalAlpha = 1; ctx.lineCap = 'butt';
      for (const [v, closed, inf, d] of [[p.lo, p.loC, p.lo === -Infinity, -1], [p.hi, p.hiC, p.hi === Infinity, 1]]) {
        if (inf) {
          const x = X(d < 0 ? a : b) + d * 4;
          ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x + d * 10, y); ctx.lineTo(x, y - 9); ctx.lineTo(x, y + 9); ctx.closePath(); ctx.fill();
        } else if (v >= lo - 0.01 && v <= hi + 0.01) {
          ctx.beginPath(); ctx.arc(X(v), y, 7, 0, Math.PI * 2);
          ctx.fillStyle = closed ? col : '#fff'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke();
        }
      }
    }
  }

  // 구간 표기 / 부등식 표기
  function pieceText(pieces) {
    if (!pieces.length) return { ineq: T('alg.nl.empty', 'no solution'), interval: '∅' };
    const iv = pieces.map((p) => {
      if (p.lo === p.hi) return `{${frac(p.lo)}}`;
      return `${p.loC ? '[' : '('}${p.lo === -Infinity ? '−∞' : frac(p.lo)}, ${p.hi === Infinity ? '∞' : frac(p.hi)}${p.hiC ? ']' : ')'}`;
    }).join(' ∪ ');
    const iq = pieces.map((p) => {
      if (p.lo === p.hi) return `x = ${frac(p.lo)}`;
      if (p.lo === -Infinity && p.hi === Infinity) return T('alg.nl.all', 'every x');
      if (p.lo === -Infinity) return `x ${p.hiC ? '≤' : '<'} ${frac(p.hi)}`;
      if (p.hi === Infinity) return `x ${p.loC ? '≥' : '>'} ${frac(p.lo)}`;
      return `${frac(p.lo)} ${p.loC ? '≤' : '<'} x ${p.hiC ? '≤' : '<'} ${frac(p.hi)}`;
    }).join(` ${T('alg.nl.or', 'or')} `);
    return { ineq: iq, interval: iv };
  }
  const test = (u, op, c) => (op === '<' ? u < c - 1e-9 : op === '≤' ? u <= c + 1e-9 : op === '>' ? u > c + 1e-9 : op === '≥' ? u >= c - 1e-9 : Math.abs(u - c) < 1e-9);
  const ok = (good) => (good ? `<b style="color:${C.x}">✓</b>` : `<b style="color:${C.neg}">✗</b>`);
  const OPS = ['<', '≤', '>', '≥'];
  // 캔버스에서 누른 x 픽셀 → 시험 점 t (0.5 단위)
  let liAxis = null;
  function tFromX(px, ax, min, max) {
    if (!ax) return null;
    const v = ax.lo + ((px - ax.L) / (ax.R - ax.L)) * (ax.hi - ax.lo);
    return { t: Math.min(max, Math.max(min, Math.round(v * 2) / 2)) };
  }

  // ---------------------------------------------------------------- 절댓값 = 거리
  function absPieces(p, r, op) {
    if (op === '=') return r === 0 ? [{ lo: p, hi: p, loC: true, hiC: true }] : [{ lo: p - r, hi: p - r, loC: true, hiC: true }, { lo: p + r, hi: p + r, loC: true, hiC: true }];
    if (op === '<') return r > 0 ? [{ lo: p - r, hi: p + r, loC: false, hiC: false }] : [];
    if (op === '≤') return [{ lo: p - r, hi: p + r, loC: true, hiC: true }];
    if (op === '≥' && r === 0) return [{ lo: -Infinity, hi: Infinity }];
    const c = op === '≥';
    return [{ lo: -Infinity, hi: p - r, loC: false, hiC: c }, { lo: p + r, hi: Infinity, loC: c, hiC: false }];
  }
  const absExpr = (p) => (p === 0 ? '|x|' : `|x ${p < 0 ? '+' : '−'} ${frac(Math.abs(p))}|`);

  scenes.push({
    id: 'abs-dist', group: T('alg.g.ineq', 'Number line'), name: T('alg.abs.name', 'Absolute value as distance'),
    select: { id: 'op', options: [['<', '<'], ['≤', '≤'], ['=', '='], ['≥', '≥'], ['>', '>']], value: '<' },
    params: [
      { id: 'p', label: 'p', min: -6, max: 6, value: 3 },
      { id: 'r', label: 'r', min: 0, max: 6, value: 2 },
      { id: 't', label: 't', min: -12, max: 12, step: 0.5, value: 0, hint: T('alg.nl.thint', 'test point: drag it here or click the number line') },
    ],
    equation: (v) => `${absExpr(v.p)} ${v.op} ${v.r}`,
    pointer: (x, y, w, h, v) => tFromX(x, { L: 70, R: w - 40, lo: -12, hi: 12 }, -12, 12),
    draw(ctx, w, h, v) {
      const lo = -12, hi = 12, y = h * 0.55;
      const X = axis(ctx, 70, w - 40, y, lo, hi, 'x');
      const pieces = absPieces(v.p, v.r, v.op);
      shade(ctx, X, y, pieces, lo, hi, C.x2);
      // 중심 p 와 거리 r 화살표
      const arc = (a, b, yy, col, text) => {
        ctx.strokeStyle = col; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(X(a), yy + 8); ctx.lineTo(X(a), yy); ctx.lineTo(X(b), yy); ctx.lineTo(X(b), yy + 8); ctx.stroke();
        ctx.fillStyle = col; ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.fillText(text, (X(a) + X(b)) / 2, yy - 3);
      };
      if (v.r > 0) { arc(v.p - v.r, v.p, y - 44, '#8e4ec6', `${v.r}`); arc(v.p, v.p + v.r, y - 44, '#8e4ec6', `${v.r}`); }
      ctx.fillStyle = '#8e4ec6'; ctx.beginPath(); ctx.arc(X(v.p), y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText(`p = ${frac(v.p)}`, X(v.p), y - 66);
      // 시험 점 t
      const d = Math.abs(v.t - v.p), good = test(d, v.op, v.r), tc = good ? C.x : C.neg;
      ctx.fillStyle = tc; ctx.beginPath(); ctx.moveTo(X(v.t), y - 10); ctx.lineTo(X(v.t) - 7, y - 22); ctx.lineTo(X(v.t) + 7, y - 22); ctx.closePath(); ctx.fill();
      ctx.font = '700 14px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText(good ? '✓' : '✗', X(v.t), y - 24); // 색만으로 구분하지 않게
      if (d > 0) {
        const yy = y + 46;
        ctx.strokeStyle = tc; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.moveTo(X(v.p), y + 26); ctx.lineTo(X(v.p), yy); ctx.lineTo(X(v.t), yy); ctx.lineTo(X(v.t), y + 26); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = tc; ctx.textBaseline = 'top'; ctx.fillText(`${T('alg.abs.dist', 'distance')} ${frac(d)}`, (X(v.p) + X(v.t)) / 2, yy + 4);
      }
      const { ineq, interval } = pieceText(pieces);
      const opWord = { '<': T('alg.abs.lt', 'less than'), '≤': T('alg.abs.le', 'at most'), '=': T('alg.abs.eq', 'exactly'), '≥': T('alg.abs.ge', 'at least'), '>': T('alg.abs.gt', 'more than') }[v.op];
      return `
        <p>${T('alg.abs.read', '{0} means <b>the distance between x and {1}</b>.', m(absExpr(v.p)), frac(v.p))}</p>
        ${v.p < 0 ? `<p class="hint">${T('alg.abs.plus', 'A plus sign hides a negative: {0} = |x − ({1})|, so the center is {1}.', m(absExpr(v.p)), frac(v.p))}</p>` : ''}
        <p>${T('alg.abs.sent', 'So {0} asks: which x are {1} {2} away from {3}?', m(`${absExpr(v.p)} ${v.op} ${v.r}`), opWord, v.r, frac(v.p))}</p>
        <div class="answer">${m(ineq)}<br><span class="hint">${T('alg.nl.interval', 'interval')}: ${interval}</span></div>
        <p>${T('alg.nl.test', 'Test point t = {0}:', frac(v.t))} ${m(`${absExpr(v.p).replace('x', frac(v.t))} = ${frac(d)}`)} ${ok(good)}</p>
        <ul>
          <li>${T('alg.abs.shape', '“Less than” gives one piece between the two ends; “greater than” gives two pieces going outward.')}</li>
          <li>${T('alg.nl.dots', 'Filled dot: the end is included (≤, ≥). Open dot: not included (<, >).')}</li>
        </ul>`;
    },
  });

  // ---------------------------------------------------------------- 일차부등식: 음수로 나누면 방향이 바뀌는 이유
  scenes.push({
    id: 'lin-ineq', group: T('alg.g.ineq', 'Number line'), name: T('alg.li.name', 'Linear inequalities (why the sign flips)'),
    select: { id: 'op', options: OPS.map((o) => [o, o]), value: '<' },
    params: [
      { id: 'a', label: 'a', min: -4, max: 4, value: -2 },
      { id: 'b', label: 'b', min: -6, max: 6, value: 1 },
      { id: 'c', label: 'c', min: -6, max: 6, value: 5 },
      { id: 't', label: 't', min: -10, max: 10, step: 0.5, value: 1, hint: T('alg.nl.thint', 'test point: drag it here or click the number line') },
    ],
    equation: (v) => `${poly([[v.a, 'x'], [v.b, '']])} ${v.op} ${v.c}`,
    pointer: (x) => tFromX(x, liAxis, -10, 10),
    draw(ctx, w, h, v) {
      const { a, b, c, op } = v;
      const lhs = poly([[a, 'x'], [b, '']]);
      if (a === 0) {
        const good = test(b, op, c);
        axis(ctx, 70, w - 40, h * 0.6, -10, 10, 'x');
        return `<p>${T('alg.li.zero', 'With a = 0 there is no x: the statement {0} is simply {1}.', m(`${frac(b)} ${op} ${frac(c)}`), good ? T('alg.li.true', 'true, so every x works') : T('alg.li.false', 'false, so no x works'))}</p>`;
      }
      const f = (x) => a * x + b, k = (c - b) / a;
      const flip = { '<': '>', '≤': '≥', '>': '<', '≥': '≤' };
      const op2 = a < 0 ? flip[op] : op;
      const closed = op2 === '≤' || op2 === '≥';
      const pieces = op2 === '<' || op2 === '≤' ? [{ lo: -Infinity, hi: k, loC: false, hiC: closed }] : [{ lo: k, hi: Infinity, loC: closed, hiC: false }];
      // 위: ax + b 의 값, 아래: x. x = −10..10 이 위로 어디에 가는지 선으로 연결
      ctx.font = 'italic 600 16px "Times New Roman", serif';
      const lo = -10, hi = 10, L = Math.max(70, ctx.measureText(lhs).width + 48), R = w - 40;
      liAxis = { L, R, lo, hi };
      const flo = Math.min(f(lo), f(hi)), fhi = Math.max(f(lo), f(hi));
      const yT = h * 0.28, yB = h * 0.7;
      // 연결선 먼저 (축 아래에 깔리게)
      const Xb = (x) => L + ((x - lo) / (hi - lo)) * (R - L), Xt = (u) => L + ((u - flo) / (fhi - flo)) * (R - L);
      for (let x = lo; x <= hi; x += 2) {
        ctx.strokeStyle = test(f(x), op, c) ? 'rgba(48,164,108,0.45)' : 'rgba(138,144,160,0.35)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(Xb(x), yB - 8); ctx.lineTo(Xt(f(x)), yT + 8); ctx.stroke();
      }
      const XT = axis(ctx, L, R, yT, flo, fhi, lhs);
      const XB = axis(ctx, L, R, yB, lo, hi, 'x');
      shade(ctx, XT, yT, op === '<' || op === '≤' ? [{ lo: -Infinity, hi: c, loC: false, hiC: op === '≤' }] : [{ lo: c, hi: Infinity, loC: op === '≥', hiC: false }], flo, fhi, C.one);
      shade(ctx, XB, yB, pieces, lo, hi, C.x2);
      // 경계와 시험 점 연결
      if (k >= lo && k <= hi) {
        ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.moveTo(XB(k), yB - 8); ctx.lineTo(XT(c), yT + 8); ctx.stroke(); ctx.setLineDash([]);
      }
      const good = test(f(v.t), op, c), tc = good ? C.x : C.neg;
      ctx.strokeStyle = tc; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(XB(v.t), yB - 8); ctx.lineTo(XT(f(v.t)), yT + 8); ctx.stroke();
      for (const [x, yy] of [[XB(v.t), yB], [XT(f(v.t)), yT]]) { ctx.fillStyle = tc; ctx.beginPath(); ctx.arc(x, yy, 5, 0, Math.PI * 2); ctx.fill(); }
      ctx.font = '700 14px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText(good ? '✓' : '✗', XT(f(v.t)), yT - 30); // 색만으로 구분하지 않게
      ctx.fillStyle = C.one; ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText(`c = ${frac(c)}`, XT(c), yT - 14);

      const { ineq, interval } = pieceText(pieces);
      return `
        <ol class="steps">
          <li>${m(`${lhs} ${op} ${frac(c)}`)}</li>
          ${b ? `<li>${m(`${poly([[a, 'x']])} ${op} ${frac(c - b)}`)} &nbsp;<span class="hint">${T('alg.li.s1', '(subtract {0} from both sides)', par(b))}</span></li>` : ''}
          <li>${m(`x ${op2} ${frac(k)}`)} &nbsp;<span class="hint">${T('alg.li.s2', '(divide both sides by {0})', par(a))}</span></li>
        </ol>
        ${a < 0 ? `<div class="answer">${T('alg.li.flip', 'a is negative, so the sign flips: {0} becomes {1}.', op, op2)}</div>` : `<div class="answer">${m(ineq)}</div>`}
        ${a < 0 ? `<p>${m(ineq)} &nbsp;(${interval})</p>` : `<p class="hint">${T('alg.nl.interval', 'interval')}: ${interval}</p>`}
        <p>${T('alg.nl.test', 'Test point t = {0}:', frac(v.t))} ${m(`${par(a)}·${par(v.t)}${b ? (b < 0 ? ' − ' : ' + ') + frac(Math.abs(b)) : ''}`)} = ${frac(f(v.t))} ${op} ${frac(c)} ${ok(good)}</p>
        <ul>
          <li>${T('alg.li.pic', 'Each line connects an x (bottom) to its value {0} (top). Green lines land in the orange part, where the inequality is true.', m(lhs))}</li>
          <li>${a < 0
            ? T('alg.li.cross', 'Because a is negative, the lines <b>cross</b>: bigger x gives a smaller value. The order is reversed, which is why the sign must flip.')
            : T('alg.li.par', 'Because a is positive, the lines do not cross: bigger x gives a bigger value, so the sign stays. Try a negative a.')}</li>
        </ul>`;
    },
  });

  // ---------------------------------------------------------------- 수열
  const SUB = '₀₁₂₃₄₅₆₇₈₉';
  const sub = (n) => String(n).split('').map((c) => SUB[+c]).join('');
  const num = (v) => (Math.abs(v) >= 1e5 ? v.toExponential(2).replace('-', '−') : frac(v));

  scenes.push({
    id: 'seq', group: T('alg.g.seq', 'Sequences'), name: T('alg.seq.name', 'Arithmetic & geometric sequences'),
    select: { id: 'kind', options: [['ar', T('alg.seq.ar', 'Arithmetic (+d)')], ['ge', T('alg.seq.ge', 'Geometric (×r)')]], value: 'ar' },
    params: [
      { id: 'a1', label: 'a₁', min: -6, max: 10, value: 2 },
      { id: 'd', label: 'd', min: -4, max: 5, value: 3, show: (v) => v.kind === 'ar' },
      { id: 'r', label: 'r', min: -2, max: 3, step: 0.1, value: 2, show: (v) => v.kind === 'ge' },
      { id: 'n', label: 'n', min: 3, max: 12, value: 8 },
    ],
    equation: (v) => (v.kind === 'ar' ? 'aₙ = a₁ + (n − 1)d' : 'aₙ = a₁ · rⁿ⁻¹'),
    draw(ctx, w, h, v) {
      const ar = v.kind === 'ar', r = Math.round(v.r * 10) / 10;
      const pr = r < 0 || !Number.isInteger(r) ? `(${frac(r)})` : frac(r);
      const vals = Array.from({ length: v.n }, (_, i) => (ar ? v.a1 + i * v.d : v.a1 * Math.pow(r, i)));
      const vmax = Math.max(0, ...vals), vmin = Math.min(0, ...vals);
      const pad = { l: 40, r: 30, t: 60, b: 64 };
      const span = vmax - vmin || 1, H = h - pad.t - pad.b;
      const Y = (u) => pad.t + ((vmax - u) / span) * H;
      const slot = (w - pad.l - pad.r) / v.n, bw = Math.min(slot * 0.6, 60);
      const Xc = (i) => pad.l + slot * (i + 0.5);
      // 기준선
      ctx.strokeStyle = '#4b5263'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(pad.l - 10, Y(0)); ctx.lineTo(w - pad.r + 10, Y(0)); ctx.stroke();
      const col = ar ? C.x2 : C.x;
      ctx.font = '600 12px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'center';
      vals.forEach((u, i) => {
        const y0 = Y(0), y1 = Y(u), c = u < 0 ? C.neg : col;
        ctx.fillStyle = c; ctx.globalAlpha = 0.25; ctx.fillRect(Xc(i) - bw / 2, Math.min(y0, y1), bw, Math.abs(y1 - y0)); ctx.globalAlpha = 1;
        ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.strokeRect(Xc(i) - bw / 2, Math.min(y0, y1), bw, Math.abs(y1 - y0));
        ctx.fillStyle = c; ctx.textBaseline = u < 0 ? 'top' : 'bottom';
        if (slot > 26) ctx.fillText(num(u), Xc(i), u < 0 ? y1 + 4 : y1 - 4);
        ctx.fillStyle = '#6b7180'; ctx.textBaseline = 'top';
        ctx.fillText(`a${sub(i + 1)}`, Xc(i), Y(vmin) + (vmin < 0 ? 24 : 8));
      });
      // 이웃한 항 사이: +d 또는 ×r
      ctx.font = '600 11px ui-sans-serif, system-ui, sans-serif';
      for (let i = 0; i + 1 < vals.length && slot > 30; i++) {
        const ya = Y(vals[i]), yb = Y(vals[i + 1]);
        ctx.strokeStyle = '#8e4ec6'; ctx.lineWidth = 1.2; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(Xc(i) + bw / 2, ya); ctx.lineTo(Xc(i + 1) - bw / 2, yb); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#8e4ec6'; ctx.textBaseline = 'bottom';
        ctx.fillText(ar ? (v.d < 0 ? `−${-v.d}` : `+${v.d}`) : `×${pr}`, (Xc(i) + Xc(i + 1)) / 2, Math.min(ya, yb) - 16);
      }
      const an = vals[v.n - 1];
      const list = vals.map(num).join(', ');
      const sum = vals.reduce((s, u) => s + u, 0);
      return ar ? `
        <div class="big">${m(`aₙ = ${v.a1} + (n − 1)·${par(v.d)}`)}</div>
        <p>${list}</p>
        <p>${T('alg.seq.an', 'Term {0}: {1}', v.n, m(`a${sub(v.n)} = ${v.a1} + ${v.n - 1}·${par(v.d)} = ${num(an)}`))}</p>
        <ul>
          <li>${T('alg.seq.arIdea', 'Each step <b>adds</b> the same number d. To reach term n you add d exactly n − 1 times (there are n − 1 gaps between n bars).')}</li>
          <li>${T('alg.seq.arLine', 'The tops of the bars lie on a straight line: an arithmetic sequence is a linear function of n with slope d.')}</li>
        </ul>` : `
        <div class="big">${m(`aₙ = ${v.a1} · ${pr}ⁿ⁻¹`)}</div>
        <p>${list}</p>
        <p>${T('alg.seq.an', 'Term {0}: {1}', v.n, m(`a${sub(v.n)} = ${v.a1} · ${pr}^${v.n - 1} = ${num(an)}`))}</p>
        <p class="hint">${T('alg.seq.sum', 'Sum of these {0} terms: {1}', v.n, num(sum))}</p>
        <ul>
          <li>${T('alg.seq.geIdea', 'Each step <b>multiplies</b> by the same number r, so the change keeps growing (or shrinking): exponential, not linear.')}</li>
          <li>${Math.abs(r) < 1 ? T('alg.seq.small', '|r| < 1: the terms shrink toward 0.') : r < 0 ? T('alg.seq.negr', 'r < 0: the sign flips every step, so the bars alternate up and down.') : T('alg.seq.big', '|r| > 1: the terms grow faster and faster. Compare with the arithmetic mode.')}</li>
        </ul>`;
    },
  });

  // ---------------------------------------------------------------- 등차수열의 합: 거꾸로 하나 더 붙이기
  scenes.push({
    id: 'arith-sum', group: T('alg.g.seq', 'Sequences'), name: T('alg.sum.name', 'Sum of an arithmetic sequence'),
    select: { id: 'step', options: [['1', T('alg.sum.s1', '1. Stairs')], ['2', T('alg.sum.s2', '2. Add a flipped copy')], ['3', T('alg.sum.s3', '3. Halve')]], value: '1' },
    params: [
      { id: 'a1', label: 'a₁', min: 1, max: 6, value: 1 },
      { id: 'd', label: 'd', min: 0, max: 3, value: 1 },
      { id: 'n', label: 'n', min: 2, max: 12, value: 6 },
    ],
    equation: () => 'Sₙ = a₁ + a₂ + … + aₙ',
    draw(ctx, w, h, v) {
      const { a1, d, n } = v, step = +v.step;
      const a = (i) => a1 + i * d, an = a(n - 1), top = a1 + an;
      const k = Math.min((w - 100) / n, (h - 110) / (step === 1 ? an : top), 40);
      const ox = (w - n * k) / 2, base = h - 50;
      for (let i = 0; i < n; i++) {
        const x = ox + i * k;
        for (let j = 0; j < a(i); j++) tileRect(ctx, x, base - (j + 1) * k, k, k, C.x2, '', { alpha: 0.28, lw: 1 });
        if (step >= 2) {
          const b = a(n - 1 - i); // 거꾸로 놓은 복사본: 위에 쌓기
          for (let j = 0; j < b; j++) tileRect(ctx, x, base - (a(i) + j + 1) * k, k, k, C.one, '', { alpha: step === 3 ? 0.12 : 0.3, lw: 1, dash: step === 3 ? [3, 3] : null });
        }
        ctx.fillStyle = '#6b7180'; ctx.font = '600 11px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText(`a${sub(i + 1)}`, x + k / 2, base + 6);
      }
      ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
      if (step >= 2) {
        ctx.strokeRect(ox, base - top * k, n * k, top * k);
        ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif'; ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.fillText(`n = ${n}`, ox + (n * k) / 2, base - top * k - 6);
        ctx.save(); ctx.translate(ox - 14, base - (top * k) / 2); ctx.rotate(-Math.PI / 2); ctx.textBaseline = 'bottom';
        ctx.fillText(`a₁ + aₙ = ${a1} + ${an} = ${top}`, 0, 0); ctx.restore();
      }
      const S = (n * top) / 2;
      const terms = Array.from({ length: n }, (_, i) => a(i));
      const sumText = terms.length > 8 ? `${terms.slice(0, 3).join(' + ')} + … + ${terms.slice(-2).join(' + ')}` : terms.join(' + ');
      const rev = terms.length > 8 ? `${[...terms].reverse().slice(0, 3).join(' + ')} + … + ${terms.slice(0, 2).reverse().join(' + ')}` : [...terms].reverse().join(' + ');
      const lines = [
        `<li${step === 1 ? ' class="now"' : ''}>${T('alg.sum.i1', 'Stack each term as a column of unit squares. The blue stairs are the sum we want: {0}.', m(`S = ${sumText}`))}</li>`,
        `<li${step === 2 ? ' class="now"' : ''}>${T('alg.sum.i2', 'Put the same stairs on top, upside down (orange). Every column now has the same height {0}, so together they make a rectangle.', m(`a₁ + aₙ = ${top}`))}
          <br>${m(`S = ${sumText}`)}<br>${m(`S = ${rev}`)}<br>${m(`2S = ${Array(Math.min(n, 4)).fill(top).join(' + ')}${n > 4 ? ' + …' : ''} = ${n} × ${top}`)}</li>`,
        `<li${step === 3 ? ' class="now"' : ''}>${T('alg.sum.i3', 'The rectangle is two copies of the sum, so take half.')}</li>`,
      ];
      return `
        <ol class="steps">${lines.join('')}</ol>
        ${step === 3 ? `<div class="answer">${m(`S = n(a₁ + aₙ) / 2 = ${n} × ${top} / 2 = ${frac(S)}`)}</div>` : ''}
        <p class="hint">${T('alg.sum.gauss', 'The same trick gives 1 + 2 + … + 100 = 100 × 101 / 2 = 5050.')}</p>`;
    },
  });

  // ---------------------------------------------------------------- 지수 법칙: 같은 수를 몇 번 곱했는지 세기
  const SUPD = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
  const sup = (e) => String(e).split('').map((c) => SUPD[c]).join('');
  const pw = (a, e) => `${a}${sup(e)}`; // 2³
  const pval = (a, e) => (e >= 0 ? num(Math.pow(a, e)) : `1/${num(Math.pow(a, -e))}`); // 8, 1/8

  // 인수 상자 한 줄: a × a × … (상자 하나 = 곱하는 a 하나)
  function factorRow(ctx, x, y, count, k, col, a, o = {}) {
    for (let i = 0; i < count; i++) {
      const bx = x + i * (k + 4);
      tileRect(ctx, bx, y, k, k, col, String(a), { alpha: o.faded ? 0.08 : 0.24, dash: o.faded ? [3, 3] : null });
      if (o.faded) { // 약분: 빗금 하나
        ctx.strokeStyle = '#8a90a0'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(bx + 4, y + k - 4); ctx.lineTo(bx + k - 4, y + 4); ctx.stroke();
      }
    }
    return count * (k + 4) - 4;
  }
  // 가로 괄호: 아래(dir 1) 또는 위(dir −1)에 글자
  function bracket(ctx, x1, x2, y, dir, text, col) {
    ctx.strokeStyle = col; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x1, y - 6 * dir); ctx.lineTo(x1, y); ctx.lineTo(x2, y); ctx.lineTo(x2, y - 6 * dir); ctx.stroke();
    ctx.fillStyle = col; ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.textBaseline = dir > 0 ? 'top' : 'bottom';
    ctx.fillText(text, (x1 + x2) / 2, y + 6 * dir);
  }
  function bigText(ctx, s, x, y, align = 'center') {
    ctx.fillStyle = C.ink; ctx.font = '600 22px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
  }

  scenes.push({
    id: 'exp-laws', group: T('alg.g.explog', 'Exponents & logs'), name: T('alg.exp.name', 'Exponent laws (count the factors)'),
    select: { id: 'law', options: [
      ['mul', T('alg.exp.mul', 'Multiply')], ['div', T('alg.exp.div', 'Divide')],
      ['pow', T('alg.exp.pow', 'Power')], ['zero', T('alg.exp.zero', '0 & negative')],
    ], value: 'mul' },
    params: [
      { id: 'a', label: 'a', min: 2, max: 5, value: 2 },
      { id: 'm', label: 'm', min: 1, max: 6, value: 3, show: (v) => v.law === 'mul' },
      { id: 'n', label: 'n', min: 1, max: 6, value: 2, show: (v) => v.law === 'mul' },
      { id: 'p', label: 'm', min: 0, max: 6, value: 5, show: (v) => v.law === 'div' },
      { id: 'q', label: 'n', min: 0, max: 6, value: 2, show: (v) => v.law === 'div' },
      { id: 'r', label: 'm', min: 1, max: 4, value: 3, show: (v) => v.law === 'pow' },
      { id: 's', label: 'n', min: 1, max: 4, value: 2, show: (v) => v.law === 'pow' },
      { id: 'k', label: 'k', min: -3, max: 3, value: 0, show: (v) => v.law === 'zero' },
    ],
    equation: (v) => ({ mul: 'a<sup>m</sup> · a<sup>n</sup> = a<sup>m+n</sup>', div: 'a<sup>m</sup> ÷ a<sup>n</sup> = a<sup>m−n</sup>', pow: '(a<sup>m</sup>)<sup>n</sup> = a<sup>mn</sup>', zero: 'a<sup>0</sup> = 1,&nbsp; a<sup>−n</sup> = 1/a<sup>n</sup>' }[v.law]),
    draw(ctx, w, h, v) {
      const a = v.a;
      if (v.law === 'mul') {
        const { m: M, n: N } = v, tot = M + N;
        const k = Math.min(58, (w - 80 - 24) / tot - 4);
        const W = tot * (k + 4) - 4 + 24, x0 = (w - W) / 2, y = h / 2 - k / 2;
        const w1 = factorRow(ctx, x0, y, M, k, C.x2, a);
        const x2 = x0 + w1 + 4 + 24;
        bigText(ctx, '·', x0 + w1 + 14, y + k / 2);
        const w2 = factorRow(ctx, x2, y, N, k, C.x, a);
        bracket(ctx, x0, x0 + w1, y + k + 12, 1, T('alg.exp.nf', '{0} factors', M) + ` = ${pw(a, M)}`, C.x2);
        bracket(ctx, x2, x2 + w2, y + k + 12, 1, T('alg.exp.nf', '{0} factors', N) + ` = ${pw(a, N)}`, C.x);
        bracket(ctx, x0, x2 + w2, y - 14, -1, T('alg.exp.nf', '{0} factors', `${M} + ${N} = ${tot}`), C.ink);
        return `
          <div class="big">${m(`${pw(a, M)} · ${pw(a, N)} = ${pw(a, tot)}`)}</div>
          <ul>
            <li>${T('alg.exp.mulIdea', '{0} means {1} multiplied together. Each box on the canvas is one factor {2}.', m(pw(a, M)), T('alg.exp.copies', '{0} copies of {1}', M, a), m(a))}</li>
            <li>${T('alg.exp.mulJoin', 'Multiplying just puts the two rows side by side, so the factors add up: {0} + {1} = {2}.', M, N, tot)}</li>
          </ul>
          <div class="answer">${m(`${pw(a, M)} · ${pw(a, N)} = ${pval(a, M)} × ${pval(a, N)} = ${pval(a, tot)} = ${pw(a, tot)}`)}</div>
          <p class="hint">${T('alg.exp.mulWarn', 'The exponents add only when the base is the same. {0} cannot be combined this way.', m('2³ · 3²'))}</p>`;
      }
      if (v.law === 'div') {
        const { p: M, q: N } = v, c = Math.min(M, N), e = M - N, cols = Math.max(M, N, 1);
        const k = Math.min(58, (w * 0.62 - 40) / cols - 4);
        const W = cols * (k + 4) - 4, x0 = Math.max(30, w * 0.36 - W / 2), mid = h / 2;
        const yTop = mid - 14 - k, yBot = mid + 14;
        // 분자·분모: 위아래로 짝지은 a는 약분
        const row = (count, y) => {
          if (!count) { bigText(ctx, '1', x0 + W / 2, y + k / 2); return; }
          factorRow(ctx, x0, y, c, k, C.gray, a, { faded: true });
          factorRow(ctx, x0 + c * (k + 4), y, count - c, k, count === M ? C.x2 : C.x, a);
        };
        row(M, yTop); row(N, yBot);
        ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0 - 10, mid); ctx.lineTo(x0 + W + 10, mid); ctx.stroke();
        const res = e > 0 ? `= ${pw(a, e)}` : e === 0 ? '= 1' : `= 1/${pw(a, -e)}`;
        bigText(ctx, res, x0 + W + 30, mid, 'left');
        if (c) bracket(ctx, x0, x0 + c * (k + 4) - 4, yTop - 12, -1, T('alg.exp.cancel', '{0} pairs cancel', c), C.gray);
        const why = e > 0
          ? T('alg.exp.divLeftTop', '{0} factors are left on top, so the answer is {1}.', e, m(pw(a, e)))
          : e === 0
            ? T('alg.exp.divAll', 'Everything cancels and 1 is left. The rule gives {0}, so {1} must mean 1.', m(`${pw(a, M)} ÷ ${pw(a, N)} = ${a}${sup(0)}`), m(`${a}⁰`))
            : T('alg.exp.divLeftBot', '{0} factors are left on the bottom: {1}. The rule gives {2}, so a negative exponent means "1 over".', -e, m(`1/${pw(a, -e)}`), m(pw(a, e)));
        return `
          <div class="big">${m(`${pw(a, M)} ÷ ${pw(a, N)} = ${pw(a, e)}`)}</div>
          <ul>
            <li>${T('alg.exp.divIdea', 'Write the division as a fraction: {0} factors on top, {1} on the bottom.', M, N)}</li>
            <li>${T('alg.exp.divCancel', 'Each a on top cancels one a on the bottom ({0} ÷ {0} = 1). {1} pairs disappear, so the exponents subtract.', a, c)}</li>
            <li>${why}</li>
          </ul>
          <div class="answer">${m(`${pval(a, M)} ÷ ${pval(a, N)} = ${pval(a, e)}`)}</div>`;
      }
      if (v.law === 'pow') {
        const { r: M, s: N } = v;
        const k = Math.min(52, (w - 220) / M - 4, (h - 140) / N - 8);
        const W = M * (k + 4) - 4, x0 = (w - W) / 2 + 20, H = N * (k + 8) - 8, y0 = (h - H) / 2;
        for (let i = 0; i < N; i++) {
          const y = y0 + i * (k + 8), col = i % 2 ? C.x : C.x2;
          factorRow(ctx, x0, y, M, k, col, a);
          ctx.fillStyle = col; ctx.font = '600 15px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
          ctx.fillText(`(${pw(a, M)})`, x0 - 12, y + k / 2);
        }
        // 오른쪽 세로 괄호: n묶음
        const bx = x0 + W + 12;
        ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(bx - 6, y0); ctx.lineTo(bx, y0); ctx.lineTo(bx, y0 + H); ctx.lineTo(bx - 6, y0 + H); ctx.stroke();
        ctx.fillStyle = C.ink; ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'left';
        ctx.fillText(T('alg.exp.groups', '{0} groups', N), bx + 8, y0 + H / 2);
        bracket(ctx, x0, x0 + W, y0 + H + 12, 1, T('alg.exp.nf', '{0} factors', `${N} × ${M} = ${N * M}`), C.ink);
        return `
          <div class="big">${m(`(${pw(a, M)})${sup(N)} = ${pw(a, M * N)}`)}</div>
          <ul>
            <li>${T('alg.exp.powIdea', '{0} means {1} multiplied together {2} times. Each row on the canvas is one {1}.', m(`(${pw(a, M)})${sup(N)}`), m(pw(a, M)), N)}</li>
            <li>${T('alg.exp.powGrid', 'The boxes form a {0} × {1} rectangle, so there are {2} factors: the exponents multiply.', N, M, N * M)}</li>
          </ul>
          <div class="answer">${m(`(${pw(a, M)})${sup(N)} = ${pval(a, M)}${sup(N)} = ${pval(a, M * N)} = ${pw(a, M * N)}`)}</div>
          <p class="hint">${T('alg.exp.powWarn', 'Compare: {0} adds exponents (one row after another), {1} multiplies them (rows stacked n times).', m('aᵐ · aⁿ'), m('(aᵐ)ⁿ'))}</p>`;
      }
      // zero: 오른쪽에서 왼쪽으로 한 칸 갈 때마다 ÷a
      const E = [-3, -2, -1, 0, 1, 2, 3], top = Math.pow(a, 3);
      const pad = { l: 40, r: 40, t: 90, b: 70 };
      const slot = (w - pad.l - pad.r) / E.length, bw = Math.min(slot * 0.55, 54);
      const base = h - pad.b, H = base - pad.t;
      const Xc = (i) => pad.l + slot * (i + 0.5);
      ctx.strokeStyle = '#4b5263'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(pad.l - 10, base); ctx.lineTo(w - pad.r + 10, base); ctx.stroke();
      E.forEach((e, i) => {
        const val = Math.pow(a, e), bh = Math.max(2, (val / top) * H), on = e === v.k;
        const col = e > 0 ? C.x2 : e === 0 ? C.one : C.x;
        ctx.fillStyle = col; ctx.globalAlpha = on ? 0.45 : 0.22; ctx.fillRect(Xc(i) - bw / 2, base - bh, bw, bh); ctx.globalAlpha = 1;
        ctx.strokeStyle = on ? C.ink : col; ctx.lineWidth = on ? 2.5 : 1.5; ctx.strokeRect(Xc(i) - bw / 2, base - bh, bw, bh);
        ctx.fillStyle = col; ctx.font = `600 ${on ? 15 : 13}px ui-sans-serif, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.fillText(pval(a, e), Xc(i), base - bh - 6);
        ctx.fillStyle = on ? C.ink : '#6b7180'; ctx.textBaseline = 'top';
        ctx.fillText(pw(a, e), Xc(i), base + 8);
      });
      ctx.font = '600 11px ui-sans-serif, system-ui, sans-serif'; ctx.fillStyle = '#8e4ec6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let i = 0; i + 1 < E.length; i++) ctx.fillText(`← ÷${a}`, (Xc(i) + Xc(i + 1)) / 2, pad.t - 40);
      const k = v.k;
      const now = k > 0
        ? T('alg.exp.zPos', '{0}: {1} factors of {2}.', m(`${pw(a, k)} = ${pval(a, k)}`), k, a)
        : k === 0
          ? T('alg.exp.zZero', '{0}: one step left of {1}, so {2}. No factors at all leaves 1, not 0.', m(`${a}⁰ = 1`), m(`${a}¹ = ${a}`), m(`${a} ÷ ${a} = 1`))
          : T('alg.exp.zNeg', '{0}: keep dividing by {1} past 1, and you get fractions.', m(`${pw(a, k)} = ${pval(a, k)}`), a);
      return `
        <div class="big">${m(`${pw(a, k)} = ${pval(a, k)}`)}</div>
        <ul>
          <li>${T('alg.exp.zIdea', 'Read the bars from right to left: lowering the exponent by 1 always divides by {0}.', a)}</li>
          <li>${now}</li>
          <li>${T('alg.exp.zRule', 'Keep the pattern going and the definitions are forced: {0} and {1}. That is also why {2} works when n > m.', m('a⁰ = 1'), m('a⁻ⁿ = 1/aⁿ'), m('aᵐ ÷ aⁿ = aᵐ⁻ⁿ'))}</li>
        </ul>
        <p class="hint">${T('alg.exp.zDrag', 'Change the exponent slider to highlight a bar.')}</p>`;
    },
  });

  // ---------------------------------------------------------------- 로그 법칙: 로그 자 (위 = 지수, 아래 = 값)
  scenes.push({
    id: 'log-laws', group: T('alg.g.explog', 'Exponents & logs'), name: T('alg.log.name', 'Log laws (the log ruler)'),
    select: { id: 'law', options: [
      ['def', T('alg.log.def', 'Meaning')], ['mul', T('alg.log.mul', 'Product')],
      ['div', T('alg.log.div', 'Quotient')], ['pow', T('alg.log.pow', 'Power')],
    ], value: 'def' },
    params: [
      { id: 'a', label: 'a', min: 2, max: 10, value: 2 },
      { id: 'y', label: 'y', min: -3, max: 6, value: 3, show: (v) => v.law === 'def' },
      { id: 'M', label: 'M', min: 1, max: 16, value: 4, show: (v) => v.law !== 'def' },
      { id: 'N', label: 'N', min: 1, max: 16, value: 8, show: (v) => v.law === 'mul' || v.law === 'div' },
      { id: 'k', label: 'k', min: 1, max: 4, value: 3, show: (v) => v.law === 'pow' },
    ],
    equation: (v) => ({
      def: 'log<sub>a</sub> x = y &nbsp;⇔&nbsp; a<sup>y</sup> = x',
      mul: 'log<sub>a</sub> MN = log<sub>a</sub> M + log<sub>a</sub> N',
      div: 'log<sub>a</sub> (M/N) = log<sub>a</sub> M − log<sub>a</sub> N',
      pow: 'log<sub>a</sub> M<sup>k</sup> = k · log<sub>a</sub> M',
    }[v.law]),
    draw(ctx, w, h, v) {
      const a = v.a, L = (x) => Math.log(x) / Math.log(a);
      const lg = (x) => `log${sub(a)} ${x}`;
      const fq = (q) => (Number.isInteger(q) ? frac(q) : `(${frac(q)})`); // log₂ (3/8)
      const isI = (u) => Math.abs(u - Math.round(u)) < 1e-9;
      const fv = (u) => (isI(u) ? frac(Math.round(u)) : (Math.round(u * 100) / 100).toFixed(2).replace('-', '−')); // 정수 또는 소수 둘째 자리
      const big = (x) => (isI(x) ? String(Math.round(x)) : num(x)); // 10⁶ 도 1000000 으로
      const val = (x) => (x >= 1 ? big(x) : isI(1 / x) ? `1/${big(1 / x)}` : frac(x));

      // 장면별: 자 위의 화살표 [시작 지수, 끝 지수, 색, 글자] 와 표시할 값
      let arrows = [], marks = [], total = null;
      const { M, N, k } = v;
      if (v.law === 'def') {
        const y = v.y, s = Math.sign(y);
        for (let i = 0; i < Math.abs(y); i++) arrows.push([i * s, (i + 1) * s, y > 0 ? C.x2 : C.x, y > 0 ? `×${a}` : `÷${a}`]);
        marks = [[Math.pow(a, y), C.ink]];
      } else if (v.law === 'mul') {
        arrows = [[0, L(M), C.x2, lg(M)], [L(M), L(M) + L(N), C.x, lg(N)]];
        marks = [[M, C.x2], [M * N, C.ink]]; total = [0, L(M * N), lg(M * N)];
      } else if (v.law === 'div') {
        arrows = [[0, L(M), C.x2, lg(M)], [L(M), L(M) - L(N), C.neg, `− ${lg(N)}`]];
        marks = [[M, C.x2], [M / N, C.ink]]; total = [0, L(M / N), lg(fq(M / N))];
      } else {
        for (let i = 0; i < k; i++) arrows.push([i * L(M), (i + 1) * L(M), i % 2 ? C.x : C.x2, lg(M)]);
        marks = [[M, C.x2], [Math.pow(M, k), C.ink]]; total = [0, k * L(M), lg(`${M}${sup(k)}`)];
      }
      const us = [0, 1, ...arrows.flatMap((r) => [r[0], r[1]])];
      const lo = Math.floor(Math.min(...us) + 1e-9), hi = Math.max(lo + 1, Math.ceil(Math.max(...us) - 1e-9));
      const x0 = 50, W = w - 100, axisY = Math.round(h * 0.6);
      const X = (u) => x0 + ((u - lo) / (hi - lo)) * W;

      // 자: 같은 간격 = ×a.  위: 지수, 아래: 값
      ctx.strokeStyle = '#4b5263'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x0 - 10, axisY); ctx.lineTo(x0 + W + 10, axisY); ctx.stroke();
      ctx.font = '600 12px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'center';
      const step = Math.ceil((hi - lo) / Math.max(1, Math.floor(W / 46))); // 큰 눈금 글자가 겹치지 않게
      for (let e = lo; e <= hi; e++) {
        ctx.strokeStyle = '#4b5263'; ctx.beginPath(); ctx.moveTo(X(e), axisY - 9); ctx.lineTo(X(e), axisY + 9); ctx.stroke();
        if ((e - lo) % step) continue;
        ctx.fillStyle = '#8a90a0'; ctx.textBaseline = 'bottom'; ctx.fillText(String(e).replace('-', '−'), X(e), axisY - 12);
        ctx.fillStyle = '#4b5263'; ctx.textBaseline = 'top'; ctx.fillText(val(Math.pow(a, e)), X(e), axisY + 12);
      }
      // 작은 눈금: 사이의 정수 (계산자처럼 오른쪽으로 갈수록 촘촘)
      const vmax = Math.pow(a, hi);
      if (vmax <= 2000) {
        ctx.strokeStyle = '#c3c8d2'; ctx.lineWidth = 1;
        for (let n = 2; n < vmax; n++) {
          const px = X(L(n)), gap = X(L(n + 1)) - px;
          if (gap < 3) break;
          if (isI(L(n))) continue;
          ctx.beginPath(); ctx.moveTo(px, axisY); ctx.lineTo(px, axisY + 5); ctx.stroke();
        }
      }
      ctx.fillStyle = '#8a90a0'; ctx.font = '600 11px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.fillText(T('alg.log.topAxis', 'exponent (log)'), x0 - 10, axisY - 30);
      ctx.textBaseline = 'top';
      ctx.fillText(T('alg.log.botAxis', 'value'), x0 - 10, axisY + 30);

      // 화살표: 한 줄씩 위로 (def는 한 줄에 이어서)
      const arrow = (u1, u2, y, col, label) => {
        const p1 = X(u1), p2 = X(u2), d = Math.sign(p2 - p1) || 1;
        ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(p1, y); ctx.lineTo(p2, y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(p2, y); ctx.lineTo(p2 - 8 * d, y - 5); ctx.lineTo(p2 - 8 * d, y + 5); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.arc(p1, y, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.font = '600 12px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        if (Math.abs(p2 - p1) > 24) ctx.fillText(label, (p1 + p2) / 2, y - 5);
      };
      const lane = (i) => axisY - 52 - i * 34;
      arrows.forEach((r, i) => arrow(r[0], r[1], v.law === 'def' ? lane(0) : lane(i), r[2], r[3]));
      if (total) {
        const y = lane(arrows.length) - 6, p1 = X(total[0]), p2 = X(total[1]);
        ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.moveTo(p1, y); ctx.lineTo(p2, y); ctx.stroke(); ctx.setLineDash([]);
        ctx.beginPath(); ctx.moveTo(p1, y - 5); ctx.lineTo(p1, y + 5); ctx.moveTo(p2, y - 5); ctx.lineTo(p2, y + 5); ctx.stroke();
        ctx.fillStyle = C.ink; ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.fillText(`${total[2]} ${isI(total[1]) ? '=' : '≈'} ${fv(total[1])}`, (p1 + p2) / 2, y - 6);
      }
      // 표시할 값: 자 아래에 점선과 함께
      marks.forEach(([x, col], i) => {
        const px = X(L(x)), y = axisY + 50 + i * 22;
        ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.setLineDash([2, 3]);
        ctx.beginPath(); ctx.moveTo(px, axisY + 28); ctx.lineTo(px, y - 2); ctx.stroke(); ctx.setLineDash([]); // 축 글자는 피해서
        ctx.beginPath(); ctx.fillStyle = col; ctx.arc(px, axisY, 4, 0, Math.PI * 2); ctx.fill();
        ctx.font = '700 13px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText(val(x), px, y);
      });

      // ---- 설명
      const ruler = `<p class="hint">${T('alg.log.ruler', 'On the ruler, the top numbers are exponents (evenly spaced) and the bottom numbers are values. One step to the right always multiplies the value by {0}.', a)}</p>`;
      if (v.law === 'def') {
        const y = v.y, x = Math.pow(a, y);
        const now = y > 0
          ? T('alg.log.defPos', 'From 1, multiply by {0} exactly {1} times to reach {2}, so {3}.', a, y, val(x), m(`${lg(val(x))} = ${y}`))
          : y === 0
            ? T('alg.log.def0', 'No steps at all: you are still at 1. So {0} for every base.', m(`log${sub(a)} 1 = 0`))
            : T('alg.log.defNeg', 'To get below 1, divide instead (steps to the left), so the log is negative: {0}.', m(`${lg(val(x))} = ${frac(y)}`));
        return `
          <div class="big">${m(`${lg(val(x))} = ${frac(y)}`)} &nbsp;⇔&nbsp; ${m(`${pw(a, y)} = ${val(x)}`)}</div>
          <ul>
            <li>${T('alg.log.defIdea', 'A log asks: what power of the base gives this number? It is the exponent, read backwards.')}</li>
            <li>${now}</li>
          </ul>${ruler}`;
      }
      if (v.law === 'mul') {
        const P = M * N;
        return `
          <div class="big">${m(`${lg(P)} = ${lg(M)} + ${lg(N)}`)}</div>
          <ul>
            <li>${T('alg.log.mulIdea', 'Going right by {0} multiplies by {1}. Going right again by {2} multiplies by {3}. The lengths add, the values multiply.', m(lg(M)), M, m(lg(N)), N)}</li>
            <li>${T('alg.log.mulTie', 'This is the exponent law {0} read backwards: multiplying powers adds exponents.', m('aᵐ · aⁿ = aᵐ⁺ⁿ'))}</li>
          </ul>
          <div class="answer">${m(`${fv(L(M))} + ${fv(L(N))} ${isI(L(P)) ? '=' : '≈'} ${fv(L(P))} = ${lg(P)}`)}</div>
          <p class="hint">${T('alg.log.slide', 'A slide rule multiplies exactly this way: it slides one log ruler along another and adds lengths.')}</p>
          <p class="hint">${T('alg.log.mulWarn', 'Careful: {0} is not {1}. Logs turn products into sums, not sums into sums.', m(`${lg(`(${M} + ${N})`)}`), m(`${lg(M)} + ${lg(N)}`))}</p>`;
      }
      if (v.law === 'div') {
        const Q = M / N, LQ = L(M) - L(N);
        return `
          <div class="big">${m(`${lg(fq(Q))} = ${lg(M)} − ${lg(N)}`)}</div>
          <ul>
            <li>${T('alg.log.divIdea', 'Dividing by {0} is the same step backwards: go left by {1}.', N, m(lg(N)))}</li>
            <li>${Q < 1
              ? T('alg.log.divNeg', 'The result {0} is less than 1, so you end up left of 0: its log is negative.', m(frac(Q)))
              : Q === 1 ? T('alg.log.divOne', 'M = N: you come back to exactly 1, and log 1 = 0.')
                : T('alg.log.divPos', 'The result {0} is more than 1, so you stay right of 0.', m(frac(Q)))}</li>
          </ul>
          <div class="answer">${m(`${fv(L(M))} − ${fv(L(N))} ${isI(LQ) ? '=' : '≈'} ${fv(LQ)} = ${lg(fq(Q))}`)}</div>${ruler}`;
      }
      const Pk = Math.pow(M, k);
      return `
        <div class="big">${m(`${lg(`${M}${sup(k)}`)} = ${k} · ${lg(M)}`)}</div>
        <ul>
          <li>${T('alg.log.powIdea', '{0} means {1} multiplied together {2} times, so take the same step {3} {2} times.', m(`${M}${sup(k)} = ${num(Pk)}`), M, k, m(lg(M)))}</li>
          <li>${T('alg.log.powTie', 'This is the exponent law {0} read backwards.', m('(aᵐ)ⁿ = aᵐⁿ'))}</li>
        </ul>
        <div class="answer">${m(`${k} × ${fv(L(M))} ${isI(k * L(M)) ? '=' : '≈'} ${fv(k * L(M))} = ${lg(num(Pk))}`)}</div>${ruler}`;
    },
  });

  // 설명 칸에서는 ⁻³ 같은 위첨자 글자가 띄엄띄엄 보여서 <sup>로 바꿔요 (캔버스는 그대로)
  {
    const SUPR = Object.fromEntries(Object.entries(SUPD).map(([d, s]) => [s, d === '-' ? '−' : d]));
    for (const ex of scenes.filter((s) => s.id === 'exp-laws' || s.id === 'log-laws')) {
      const raw = ex.draw;
      ex.draw = (...args) => raw.apply(ex, args).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, (r) => `<sup>${[...r].map((c) => SUPR[c]).join('')}</sup>`);
    }
  }

  window.ALG_SCENES = scenes;
})();
