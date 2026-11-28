// 도형 장면들. 각 장면은 점의 처음 위치, 드래그 제약, 그리기, 설명(HTML)을 가짐
(function () {
  const { sub, add, mul, mid, dist, norm, perp, dot, deg, rad } = G;
  const C = {
    red: '#e5484d', blue: '#3e63dd', green: '#30a46c', orange: '#f76b15', purple: '#8e4ec6', teal: '#0090a8', gray: '#8a90a0',
  };
  const fill = (hex, a) => {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  };
  const r1 = window.r1;
  const dg = (v) => `${Math.round(v * 10) / 10}°`;
  const sw = (c) => `<span class="swatch" style="background:${c}"></span>`;
  const P = (x, y) => ({ x, y });

  // 세 점이 거의 한 직선이면 삼각형이 안 되니 막기
  function keepTriangle(name, p, pts) {
    const others = ['A', 'B', 'C'].filter((n) => n !== name).map((n) => pts[n]);
    const area = Math.abs(G.cross(sub(others[1], others[0]), sub(p, others[0]))) / 2;
    if (area < 0.3 || others.some((o) => dist(o, p) < 0.6)) return pts[name];
    return snapRight(p, others[0], others[1]);
  }

  // 어느 각이든 90°에 가까우면(±2°) 끌고 있는 점을 옮겨 정확히 직각으로 맞춤
  const SNAP_DEG = 2;
  function snapRight(p, q, r) {
    const near90 = (V, X, Y) => Math.abs(deg(G.angle(V, X, Y)) - 90) < SNAP_DEG;
    const cands = [];
    // 끌고 있는 점에서의 각: q, r을 지름으로 하는 원 위로
    if (near90(p, q, r)) cands.push(G.onCircle(mid(q, r), dist(q, r) / 2, p));
    // 다른 꼭짓점 V에서의 각: V를 지나고 VW에 수직인 직선 위로
    for (const [V, W] of [[q, r], [r, q]]) {
      if (near90(V, p, W)) cands.push(G.foot(p, V, add(V, perp(sub(W, V)))));
    }
    if (!cands.length) return p;
    return cands.reduce((best, c) => (dist(c, p) < dist(best, p) ? c : best));
  }

  function triangleKind(A, B, Cc) {
    const angs = [G.angle(A, B, Cc), G.angle(B, A, Cc), G.angle(Cc, A, B)].map(deg);
    const max = Math.max(...angs);
    const sides = [dist(B, Cc), dist(Cc, A), dist(A, B)];
    const eq = (a, b) => Math.abs(a - b) < 0.05;
    let byAngle = Math.abs(max - 90) < 0.5 ? 'right triangle' : max > 90 ? 'obtuse triangle' : 'acute triangle';
    let bySide = eq(sides[0], sides[1]) && eq(sides[1], sides[2]) ? 'equilateral'
      : eq(sides[0], sides[1]) || eq(sides[1], sides[2]) || eq(sides[0], sides[2]) ? 'isosceles' : '';
    return { angs, max, byAngle, bySide };
  }

  const scenes = [];

  // ---------------------------------------------------------------- 1. 삼각형의 각
  scenes.push({
    id: 'tri-angles', group: 'Triangles', name: 'Interior & exterior angles',
    init: () => ({ points: { A: P(-1, 3), B: P(-4, -2), C: P(4, -2) }, drag: ['A', 'B', 'C'] }),
    controls: [
      { type: 'check', id: 'ext', label: 'Show exterior angle (at C)', value: true },
      { type: 'check', id: 'len', label: 'Show side lengths', value: false },
    ],
    constrain: keepTriangle,
    draw(b, { A, B, C: Cc }, o) {
      const g = G.centroid(A, B, Cc);
      b.polygon([A, B, Cc], { fill: 'rgba(62,99,221,0.06)', color: '#1f2430' });
      const a = b.angle(A, B, Cc, { color: C.red, fill: fill(C.red, 0.15) });
      const bb = b.angle(B, Cc, A, { color: C.green, fill: fill(C.green, 0.15) });
      const c = b.angle(Cc, A, B, { color: C.blue, fill: fill(C.blue, 0.15) });
      if (o.ext) {
        const far = add(Cc, mul(norm(sub(Cc, B)), 3));
        b.segment(Cc, far, { color: C.gray, dash: true });
        b.angle(Cc, A, far, { color: C.purple, fill: fill(C.purple, 0.12), r: 40, label: `${dg(a + bb)} = ∠A + ∠B` });
      }
      if (o.len) {
        b.lengthLabel(B, Cc, r1(dist(B, Cc)), g); b.lengthLabel(Cc, A, r1(dist(Cc, A)), g); b.lengthLabel(A, B, r1(dist(A, B)), g);
      }
      for (const [n, p] of [['A', A], ['B', B], ['C', Cc]]) b.point(p, n, { away: g });
      const k = triangleKind(A, B, Cc);
      return `
        <table>
          <tr><td>${sw(C.red)}∠A</td><td><b>${dg(a)}</b></td></tr>
          <tr><td>${sw(C.green)}∠B</td><td><b>${dg(bb)}</b></td></tr>
          <tr><td>${sw(C.blue)}∠C</td><td><b>${dg(c)}</b></td></tr>
        </table>
        <div class="big">∠A + ∠B + ∠C = <b>${dg(a + bb + c)}</b></div>
        <ul>
          <li>However you move the points, <b>the interior angles always add up to 180°</b></li>
          ${o.ext ? `<li>${sw(C.purple)}<b>Exterior angle</b> = sum of the two opposite interior angles (∠A + ∠B = ${dg(a + bb)})</li>` : ''}
          <li>Current shape: <b>${k.bySide ? k.bySide + ' ' : ''}${k.byAngle}</b></li>
        </ul>`;
    },
  });

  // ---------------------------------------------------------------- 2. 삼각형의 오심
  scenes.push({
    id: 'tri-centers', group: 'Triangles', name: 'Triangle centers',
    init: () => ({ points: { A: P(-1, 3.5), B: P(-4.5, -2.5), C: P(4, -2.5) }, drag: ['A', 'B', 'C'] }),
    controls: [
      { type: 'check', id: 'O', label: 'Circumcenter O (perpendicular bisectors, circumcircle)', value: true, color: C.red },
      { type: 'check', id: 'I', label: 'Incenter I (angle bisectors, incircle)', value: false, color: C.green },
      { type: 'check', id: 'G', label: 'Centroid G (medians)', value: false, color: C.purple },
      { type: 'check', id: 'H', label: 'Orthocenter H (altitudes)', value: false, color: C.orange },
      { type: 'check', id: 'euler', label: 'Euler line (O, G, H)', value: false },
    ],
    constrain: keepTriangle,
    draw(b, { A, B, C: Cc }, o) {
      const V = [A, B, Cc], names = ['A', 'B', 'C'];
      const g = G.centroid(A, B, Cc);
      const O = G.circumcenter(A, B, Cc), I = G.incenter(A, B, Cc), H = G.orthocenter(A, B, Cc);
      const notes = [];

      if (o.O && O) {
        const R = dist(O, A);
        b.circle(O, R, { color: C.red, width: 1.5, alpha: 0.7 });
        for (let i = 0; i < 3; i++) {
          const p = V[i], q = V[(i + 1) % 3], m = mid(p, q);
          b.line(m, perp(sub(q, p)), { color: C.red, width: 1, dash: true, alpha: 0.6 });
          b.segment(O, p, { color: C.red, width: 1.2, alpha: 0.5 });
        }
        const k = triangleKind(A, B, Cc);
        const where = k.byAngle === 'right triangle' ? 'at the midpoint of the hypotenuse' : k.byAngle === 'obtuse triangle' ? 'outside the triangle' : 'inside the triangle';
        notes.push(`${sw(C.red)}<b>Circumcenter O</b>: where the perpendicular bisectors of the sides meet. OA = OB = OC = <b>${r1(R)}</b> (the circumradius). This is ${/^[ao]/.test(k.byAngle) ? 'an' : 'a'} ${k.byAngle}, so O lies <b>${where}</b>.`);
      }
      if (o.I) {
        const s = (dist(A, B) + dist(B, Cc) + dist(Cc, A)) / 2, r = G.area(A, B, Cc) / s;
        b.circle(I, r, { color: C.green, width: 1.5, fill: fill(C.green, 0.06) });
        for (let i = 0; i < 3; i++) {
          b.segment(V[i], I, { color: C.green, width: 1, dash: true });
          const p = V[i], q = V[(i + 1) % 3], f = G.foot(I, p, q);
          b.segment(I, f, { color: C.green, width: 1, alpha: 0.6 });
        }
        notes.push(`${sw(C.green)}<b>Incenter I</b>: where the angle bisectors meet. Its distance to every side is <b>${r1(r)}</b> (the inradius). Always <b>inside</b> the triangle.`);
      }
      if (o.G) {
        for (let i = 0; i < 3; i++) b.segment(V[i], mid(V[(i + 1) % 3], V[(i + 2) % 3]), { color: C.purple, width: 1.2, dash: true });
        for (let i = 0; i < 3; i++) b.point(mid(V[(i + 1) % 3], V[(i + 2) % 3]), '', { color: C.purple });
        const ma = mid(B, Cc);
        notes.push(`${sw(C.purple)}<b>Centroid G</b>: where the medians meet. It splits each median <b>2 : 1</b> from the vertex (AG : GM = ${r1(dist(A, g))} : ${r1(dist(g, ma))}).`);
      }
      if (o.H && H) {
        for (let i = 0; i < 3; i++) {
          const p = V[i], q = V[(i + 1) % 3], r = V[(i + 2) % 3], f = G.foot(p, q, r);
          b.line(p, sub(f, p), { color: C.orange, width: 1, dash: true, alpha: 0.6 });
          b.segment(q, f, { color: C.gray, width: 1, dash: true, alpha: 0.4 }); // 변의 연장선
          // 직각삼각형이면 수선의 발이 꼭짓점과 겹치니, 겹치지 않는 쪽 꼭짓점으로 직각 표시
          b.angle(f, p, dist(f, q) > 0.05 ? q : r, { color: C.orange, label: false });
        }
        notes.push(`${sw(C.orange)}<b>Orthocenter H</b>: where the altitudes from the three vertices meet.`);
      }
      if (o.euler && O && H && dist(O, H) > 0.05) {
        b.line(O, sub(H, O), { color: '#1f2430', width: 1.5, alpha: 0.5 });
        notes.push('<b>Euler line</b>: the circumcenter, centroid and orthocenter always lie on one line, with OG : GH = 1 : 2.');
      }

      b.polygon(V, { color: '#1f2430' });
      if (o.O && O) b.point(O, 'O', { color: C.red, labelColor: C.red, dir: P(0.7, 0.7) });
      if (o.I) b.point(I, 'I', { color: C.green, labelColor: C.green, dir: P(-0.7, 0.7) });
      if (o.G || o.euler) b.point(g, 'G', { color: C.purple, labelColor: C.purple, dir: P(0.7, -0.7) });
      if ((o.H || o.euler) && H) b.point(H, 'H', { color: C.orange, labelColor: C.orange, dir: P(-0.7, -0.7) });
      V.forEach((p, i) => b.point(p, names[i], { away: g }));

      if (!notes.length) notes.push('Pick a center to show on the left.');
      return `<ul>${notes.map((n) => `<li>${n}</li>`).join('')}</ul>
        <p class="hint">Make the triangle nearly equilateral and the centers merge into one point.</p>`;
    },
  });

  // ---------------------------------------------------------------- 3. 피타고라스 정리
  function outwardSquare(p, q, r) {
    let n = mul(norm(perp(sub(q, p))), dist(p, q));
    if (dot(n, sub(r, p)) > 0) n = mul(n, -1);
    return [p, q, add(q, n), add(p, n)];
  }
  scenes.push({
    id: 'pythagoras', group: 'Triangles', name: 'Pythagorean theorem',
    init: () => ({ points: { A: P(-1.6, -0.4), B: P(2.4, -0.4), C: P(0.96, 1.52) }, drag: ['A', 'B', 'C'] }),
    controls: [
      { type: 'check', id: 'sq', label: 'Draw squares on the sides', value: true },
      { type: 'check', id: 'thales', label: 'Show the circle with the hypotenuse as diameter', value: false },
    ],
    // C는 AB를 지름으로 하는 원 위에서만 움직임 → ∠C는 항상 90°
    constrain(name, p, pts) {
      const next = { ...pts, [name]: p };
      if (dist(next.A, next.B) < 1) return pts[name];
      const O = mid(next.A, next.B), R = dist(next.A, next.B) / 2;
      let c = G.onCircle(O, R, name === 'C' ? p : pts.C);
      // C가 A나 B에 너무 붙지 않게
      if (dist(c, next.A) < 0.4 || dist(c, next.B) < 0.4) {
        if (name === 'C') return pts.C;
        c = add(O, mul(norm(perp(sub(next.B, next.A))), R));
      }
      if (name === 'C') return c;
      pts.C = c;
      return p;
    },
    draw(b, { A, B, C: Cc }, o) {
      const a = dist(B, Cc), bb = dist(Cc, A), c = dist(A, B);
      if (o.thales) b.circle(mid(A, B), c / 2, { color: C.gray, width: 1, dash: true });
      if (o.sq) {
        const sqs = [[B, Cc, A, C.red, a], [Cc, A, B, C.blue, bb], [A, B, Cc, C.green, c]];
        for (const [p, q, r, col, s] of sqs) {
          const sq = outwardSquare(p, q, r);
          b.polygon(sq, { color: col, fill: fill(col, 0.14), width: 1.5 });
          const ctr = mul(add(add(sq[0], sq[1]), add(sq[2], sq[3])), 0.25);
          b.text(b.px(ctr), `${r1(s * s)}`, { color: col, size: 15, weight: 700 });
        }
      }
      b.polygon([A, B, Cc], { fill: '#fff', color: '#1f2430' });
      b.angle(Cc, A, B, { color: '#1f2430' });
      const g = G.centroid(A, B, Cc);
      b.lengthLabel(B, Cc, `a = ${r1(a)}`, g, C.red);
      b.lengthLabel(Cc, A, `b = ${r1(bb)}`, g, C.blue);
      b.lengthLabel(A, B, `c = ${r1(c)}`, g, C.green);
      [['A', A], ['B', B], ['C', Cc]].forEach(([n, p]) => b.point(p, n, { away: g }));
      return `
        <div class="big">${sw(C.red)}a² + ${sw(C.blue)}b² = ${sw(C.green)}c²</div>
        <div class="big">${r1(a * a)} + ${r1(bb * bb)} = <b>${r1(a * a + bb * bb)}</b> &nbsp;/&nbsp; c² = <b>${r1(c * c)}</b></div>
        <ul>
          <li>In a right triangle (∠C = 90°), the squares on the two legs add up to the square on the hypotenuse</li>
          <li>Point C only moves on <b>the circle with diameter AB</b> → so ∠C is always 90°</li>
          <li>Try making <b>Pythagorean triples</b> like 3 : 4 : 5 or 5 : 12 : 13</li>
        </ul>`;
    },
  });

  // ---------------------------------------------------------------- 4. 삼각비
  const SPECIAL = [30, 45, 60];
  scenes.push({
    id: 'trig-ratio', group: 'Triangles', name: 'Trig ratios (sin, cos, tan)',
    init: () => ({ points: { A: P(-4, -2.5), B: P(2, 1.5) }, drag: ['B'] }),
    controls: [
      { type: 'check', id: 'snap', label: 'Snap to special angles (30°, 45°, 60°)', value: true },
      { type: 'check', id: 'sim', label: 'Show a similar triangle', value: false },
    ],
    constrain(name, p, pts, o) {
      const A = pts.A;
      let v = sub(p, A);
      v.x = Math.max(0.5, v.x); v.y = Math.max(0.3, v.y);
      let th = Math.atan2(v.y, v.x), r = Math.hypot(v.x, v.y);
      th = Math.min(rad(80), Math.max(rad(10), th));
      if (o.snap) for (const s of SPECIAL) if (Math.abs(deg(th) - s) < 3) th = rad(s);
      return add(A, P(r * Math.cos(th), r * Math.sin(th)));
    },
    draw(b, { A, B }, o) {
      const Cc = P(B.x, A.y);
      const th = Math.atan2(B.y - A.y, B.x - A.x);
      const opp = B.y - A.y, adj = B.x - A.x, hyp = Math.hypot(opp, adj);
      if (o.sim) {
        const k = 0.5, B2 = add(A, mul(sub(B, A), k)), C2 = P(B2.x, A.y);
        b.polygon([A, B2, C2], { color: C.gray, dash: true, fill: 'rgba(0,0,0,0.03)' });
        b.angle(C2, A, B2, { color: C.gray, label: false });
      }
      b.polygon([A, B, Cc], { fill: 'rgba(62,99,221,0.05)', stroke: false });
      b.segment(B, Cc, { color: C.red, width: 3 });
      b.segment(A, Cc, { color: C.blue, width: 3 });
      b.segment(A, B, { color: C.green, width: 3 });
      b.angle(Cc, A, B, { color: '#1f2430' });
      b.angle(A, Cc, B, { label: 'θ', r: 34 });
      const g = G.centroid(A, B, Cc);
      b.lengthLabel(B, Cc, `opposite ${r1(opp)}`, g, C.red);
      b.lengthLabel(A, Cc, `adjacent ${r1(adj)}`, g, C.blue);
      b.lengthLabel(A, B, `hypotenuse ${r1(hyp)}`, g, C.green);
      b.point(A, 'A', { away: g }); b.point(Cc, 'C', { away: g }); b.point(B, 'B', { away: g });
      const t = deg(th);
      const special = SPECIAL.find((s) => Math.abs(t - s) < 0.01);
      const exact = { 30: ['1/2', '√3/2', '1/√3'], 45: ['1/√2', '1/√2', '1'], 60: ['√3/2', '1/2', '√3'] }[special];
      const row = (name, col1, col2, v, ex) => `<tr><td><b>${name} θ</b></td><td>= ${sw(col1)}/${sw(col2)}</td><td>= <b>${v.toFixed(3)}</b></td><td>${ex ? `(${ex})` : ''}</td></tr>`;
      return `
        <div class="big">θ = <b>${dg(t)}</b>${special ? ' — a special angle!' : ''}</div>
        <table>
          ${row('sin', C.red, C.green, opp / hyp, exact && exact[0])}
          ${row('cos', C.blue, C.green, adj / hyp, exact && exact[1])}
          ${row('tan', C.red, C.blue, opp / adj, exact && exact[2])}
        </table>
        <ul>
          <li>${sw(C.red)}opposite ${sw(C.blue)}adjacent ${sw(C.green)}hypotenuse (relative to θ)</li>
          <li>Move B <b>farther or closer along the same direction</b>. The size changes, but with the same θ the ratios stay the same (similar triangles).</li>
          <li>sin²θ + cos²θ = ${((opp / hyp) ** 2 + (adj / hyp) ** 2).toFixed(3)}</li>
        </ul>`;
    },
  });

  // ---------------------------------------------------------------- 5. 원주각
  scenes.push({
    id: 'inscribed', group: 'Circles', name: 'Inscribed & central angles',
    init: () => ({
      points: { O: P(0, 0), A: G.onCircle(P(0, 0), 4, P(-3, -2.4)), B: G.onCircle(P(0, 0), 4, P(3.2, -2.2)), P: G.onCircle(P(0, 0), 4, P(-1, 4)), Q: G.onCircle(P(0, 0), 4, P(3, 3)) },
      drag: ['A', 'B', 'P', 'Q'],
    }),
    controls: [
      { type: 'check', id: 'central', label: 'Show central angle', value: true },
      { type: 'check', id: 'q', label: 'Add another inscribed angle on the same arc (Q)', value: false },
    ],
    constrain(name, p, pts, o) {
      const c = G.onCircle(pts.O, 4, p);
      for (const n of o.q ? ['A', 'B', 'P', 'Q'] : ['A', 'B', 'P']) if (n !== name && dist(c, pts[n]) < 0.35) return pts[name];
      return c;
    },
    draw(b, pts, o) {
      const { O, A, B } = pts, Pp = pts.P, Q = pts.Q;
      b.circle(O, 4, { color: '#1f2430', width: 1.5 });
      // 호 AB 강조 (P가 없는 쪽)
      const side = (X) => G.cross(sub(B, A), sub(X, A));
      const samePO = side(Pp) * side(O) > 0;
      const ins = deg(G.angle(Pp, A, B));
      if (o.central) {
        b.segment(O, A, { color: C.red, width: 1.5 }); b.segment(O, B, { color: C.red, width: 1.5 });
        b.angle(O, A, B, { color: C.red, fill: fill(C.red, 0.12), r: 30, big: !samePO, label: `${dg(2 * ins)}` });
      }
      b.segment(Pp, A, { color: C.blue, width: 2 }); b.segment(Pp, B, { color: C.blue, width: 2 });
      b.angle(Pp, A, B, { color: C.blue, fill: fill(C.blue, 0.15), r: 30, noRight: false });
      let qAng = null;
      if (o.q) {
        b.segment(Q, A, { color: C.green, width: 2 }); b.segment(Q, B, { color: C.green, width: 2 });
        qAng = deg(G.angle(Q, A, B));
        b.angle(Q, A, B, { color: C.green, fill: fill(C.green, 0.15), r: 30 });
      }
      b.segment(A, B, { color: C.gray, width: 1, dash: true });
      b.draggable = new Set(o.q ? ['A', 'B', 'P', 'Q'] : ['A', 'B', 'P']);
      b.point(O, 'O', { dir: P(0.6, -0.8) });
      for (const n of ['A', 'B', 'P'].concat(o.q ? ['Q'] : [])) b.point(pts[n], n, { away: O });
      const diameter = Math.abs(dist(A, B) - 8) < 0.05;
      const qSame = o.q && side(Q) * side(Pp) > 0;
      return `
        <div class="big">${sw(C.blue)}Inscribed angle ∠APB = <b>${dg(ins)}</b></div>
        ${o.central ? `<div class="big">${sw(C.red)}Central angle ∠AOB = <b>${dg(2 * ins)}</b></div>` : ''}
        ${o.q ? `<div class="big">${sw(C.green)}∠AQB = <b>${dg(qAng)}</b></div>` : ''}
        <ul>
          <li>On the same arc, <b>inscribed angle = ½ × central angle</b></li>
          <li>Moving P around the circle (while it stays off arc AB) <b>does not change</b> the inscribed angle</li>
          ${o.q ? `<li>${qSame ? 'P and Q are on the same side → inscribed angles on the same arc are equal' : 'P and Q are on opposite sides of AB → the two angles add up to 180° (a cyclic quadrilateral)'}</li>` : ''}
          ${diameter ? '<li><b>AB is a diameter!</b> An angle inscribed in a semicircle is always 90°</li>' : '<li>Try placing A and B at the two ends of a diameter</li>'}
        </ul>`;
    },
  });

  // ---------------------------------------------------------------- 6. 내분점과 외분점
  scenes.push({
    id: 'division', group: 'Coordinates', name: 'Dividing a segment',
    init: () => ({ points: { A: P(-4, -2), B: P(3, 2) }, drag: ['A', 'B'], snap: 1, grid: true }),
    controls: [
      { type: 'range', id: 'm', label: 'm', min: 1, max: 6, step: 1, value: 2 },
      { type: 'range', id: 'n', label: 'n', min: 1, max: 6, step: 1, value: 1 },
      { type: 'check', id: 'ext', label: 'Show external division point', value: false },
      { type: 'check', id: 'dist', label: 'Distance between the points', value: false },
    ],
    constrain(name, p, pts) {
      const other = pts[name === 'A' ? 'B' : 'A'];
      return dist(p, other) < 1 ? pts[name] : p;
    },
    draw(b, { A, B }, o) {
      const { m, n } = o;
      const Pp = P((m * B.x + n * A.x) / (m + n), (m * B.y + n * A.y) / (m + n));
      b.segment(A, B, { color: '#1f2430', width: 2.5 });
      // m, n 부분 표시
      b.segment(A, Pp, { color: C.blue, width: 5, alpha: 0.35 });
      b.segment(Pp, B, { color: C.orange, width: 5, alpha: 0.35 });
      const nrm = norm(perp(sub(B, A)));
      b.text(b.px(add(mid(A, Pp), mul(nrm, 0.45))), `m = ${m}`, { color: C.blue, weight: 700, bg: true });
      b.text(b.px(add(mid(Pp, B), mul(nrm, 0.45))), `n = ${n}`, { color: C.orange, weight: 700, bg: true });

      let Q = null;
      if (o.ext && m !== n) {
        Q = P((m * B.x - n * A.x) / (m - n), (m * B.y - n * A.y) / (m - n));
        const from = m > n ? B : A;
        b.segment(from, Q, { color: C.purple, width: 1.5, dash: true });
        b.point(Q, 'Q', { color: C.purple, labelColor: C.purple, dir: P(0, 1) });
        b.text(b.px(add(Q, P(0, -0.6))), `(${r1(Q.x)}, ${r1(Q.y)})`, { color: C.purple, size: 12, bg: true });
      }
      b.point(Pp, 'P', { color: C.red, labelColor: C.red, dir: P(-nrm.x, -nrm.y) });
      b.text(b.px(add(Pp, mul(nrm, -0.95))), `(${r1(Pp.x)}, ${r1(Pp.y)})`, { color: C.red, size: 12, bg: true });
      b.point(A, 'A', { dir: P(-0.7, -0.7) }); b.point(B, 'B', { dir: P(0.7, 0.7) });
      b.text(b.px(add(A, P(0, -0.75))), `(${A.x}, ${A.y})`, { size: 12, bg: true });
      b.text(b.px(add(B, P(0, 0.75))), `(${B.x}, ${B.y})`, { size: 12, bg: true });

      const ng = (v) => String(v).replace('-', '−');
      const pr = (v) => (v < 0 ? `(${ng(v)})` : ng(v)); // 음수는 괄호
      const frac = (num, den) => {
        if (num % den === 0) return ng(num / den);
        let g = Math.abs(num), h = Math.abs(den); while (h) [g, h] = [h, g % h]; // 약분
        return `${num < 0 ? '−' : ''}${Math.abs(num) / g}/${den / g} = ${ng(r1(num / den))}`;
      };
      const d2 = (B.x - A.x) ** 2 + (B.y - A.y) ** 2;
      return `
        <div class="big">${sw(C.red)}<b>Internal division point</b> P (m : n = ${m} : ${n})</div>
        <div>P = ( (m·x₂ + n·x₁)/(m+n), (m·y₂ + n·y₁)/(m+n) )</div>
        <div>x = (${m}·${pr(B.x)} + ${n}·${pr(A.x)}) / ${m + n} = <b>${frac(m * B.x + n * A.x, m + n)}</b></div>
        <div>y = (${m}·${pr(B.y)} + ${n}·${pr(A.y)}) / ${m + n} = <b>${frac(m * B.y + n * A.y, m + n)}</b></div>
        ${m === n ? '<p>When m = n, P is the <b>midpoint</b>.</p>' : ''}
        ${o.ext ? (m === n ? '<p>When m = n there is no external division point.</p>' : `
          <div class="big" style="margin-top:10px">${sw(C.purple)}<b>External division point</b> Q</div>
          <div>Q = ( (m·x₂ − n·x₁)/(m−n), (m·y₂ − n·y₁)/(m−n) ) = <b>(${r1(Q.x)}, ${r1(Q.y)})</b></div>
          <p>${m > n ? 'With m > n it lies beyond B' : 'With m < n it lies beyond A'}.</p>`) : ''}
        ${o.dist ? `<div class="big" style="margin-top:10px">AB = √((${ng(B.x)} − ${pr(A.x)})² + (${ng(B.y)} − ${pr(A.y)})²) = √${d2} ≈ <b>${r1(Math.sqrt(d2))}</b></div>` : ''}
        <p class="hint">A and B snap to grid points.</p>`;
    },
  });

  window.GEO_SCENES = scenes;
})();
