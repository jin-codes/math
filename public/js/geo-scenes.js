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
    let byAngle = Math.abs(max - 90) < 0.5 ? T('geo.right-triangle', 'right triangle') : max > 90 ? T('geo.obtuse-triangle', 'obtuse triangle') : T('geo.acute-triangle', 'acute triangle');
    let bySide = eq(sides[0], sides[1]) && eq(sides[1], sides[2]) ? T('geo.equilateral', 'equilateral')
      : eq(sides[0], sides[1]) || eq(sides[1], sides[2]) || eq(sides[0], sides[2]) ? T('geo.isosceles', 'isosceles') : '';
    return { angs, max, byAngle, bySide };
  }

  const scenes = [];

  // ---------------------------------------------------------------- 1. 삼각형의 각
  scenes.push({
    id: 'tri-angles', group: T('geo.triangles', 'Triangles'), name: T('geo.interior-exterior-angles', 'Interior & exterior angles'),
    init: () => ({ points: { A: P(-1, 3), B: P(-4, -2), C: P(4, -2) }, drag: ['A', 'B', 'C'] }),
    controls: [
      { type: 'check', id: 'ext', label: T('geo.show-exterior-angle-at', 'Show exterior angle (at C)'), value: true },
      { type: 'check', id: 'len', label: T('geo.show-side-lengths', 'Show side lengths'), value: false },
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
          ${T('geo.however-you-move-the', '<li>However you move the points, <b>the interior angles always add up to 180°</b></li>')}
          ${o.ext ? T('geo.exterior-angle-sum-of', '<li>{0}<b>Exterior angle</b> = sum of the two opposite interior angles (∠A + ∠B = {1})</li>', sw(C.purple), dg(a + bb)) : ''}
          <li>${k.bySide ? T('geo.current-shape', 'Current shape: <b>{0} {1}</b>', k.bySide, k.byAngle) : T('geo.current-shape-2', 'Current shape: <b>{0}</b>', k.byAngle)}</li>
        </ul>`;
    },
  });

  // ---------------------------------------------------------------- 2. 삼각형의 오심
  scenes.push({
    id: 'tri-centers', group: T('geo.triangles', 'Triangles'), name: T('geo.triangle-centers', 'Triangle centers'),
    init: () => ({ points: { A: P(-1, 3.5), B: P(-4.5, -2.5), C: P(4, -2.5) }, drag: ['A', 'B', 'C'] }),
    controls: [
      { type: 'check', id: 'O', label: T('geo.circumcenter-o-perpendicular-bisectors', 'Circumcenter O (perpendicular bisectors, circumcircle)'), value: true, color: C.red },
      { type: 'check', id: 'I', label: T('geo.incenter-i-angle-bisectors', 'Incenter I (angle bisectors, incircle)'), value: false, color: C.green },
      { type: 'check', id: 'G', label: T('geo.centroid-g-medians', 'Centroid G (medians)'), value: false, color: C.purple },
      { type: 'check', id: 'H', label: T('geo.orthocenter-h-altitudes', 'Orthocenter H (altitudes)'), value: false, color: C.orange },
      { type: 'check', id: 'euler', label: T('geo.euler-line-o-g', 'Euler line (O, G, H)'), value: false },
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
        const where = k.byAngle === T('geo.right-triangle', 'right triangle') ? T('geo.at-the-midpoint-of', 'at the midpoint of the hypotenuse') : k.byAngle === T('geo.obtuse-triangle', 'obtuse triangle') ? T('geo.outside-the-triangle', 'outside the triangle') : T('geo.inside-the-triangle', 'inside the triangle');
        notes.push(T('geo.circumcenter-o-where-the', '{0}<b>Circumcenter O</b>: where the perpendicular bisectors of the sides meet. OA = OB = OC = <b>{1}</b> (the circumradius). This is {2} {3}, so O lies <b>{4}</b>.', sw(C.red), r1(R), /^[ao]/.test(k.byAngle) ? 'an' : 'a', k.byAngle, where));
      }
      if (o.I) {
        const s = (dist(A, B) + dist(B, Cc) + dist(Cc, A)) / 2, r = G.area(A, B, Cc) / s;
        b.circle(I, r, { color: C.green, width: 1.5, fill: fill(C.green, 0.06) });
        for (let i = 0; i < 3; i++) {
          b.segment(V[i], I, { color: C.green, width: 1, dash: true });
          const p = V[i], q = V[(i + 1) % 3], f = G.foot(I, p, q);
          b.segment(I, f, { color: C.green, width: 1, alpha: 0.6 });
        }
        notes.push(T('geo.incenter-i-where-the', '{0}<b>Incenter I</b>: where the angle bisectors meet. Its distance to every side is <b>{1}</b> (the inradius). Always <b>inside</b> the triangle.', sw(C.green), r1(r)));
      }
      if (o.G) {
        for (let i = 0; i < 3; i++) b.segment(V[i], mid(V[(i + 1) % 3], V[(i + 2) % 3]), { color: C.purple, width: 1.2, dash: true });
        for (let i = 0; i < 3; i++) b.point(mid(V[(i + 1) % 3], V[(i + 2) % 3]), '', { color: C.purple });
        const ma = mid(B, Cc);
        notes.push(T('geo.centroid-g-where-the', '{0}<b>Centroid G</b>: where the medians meet. It splits each median <b>2 : 1</b> from the vertex (AG : GM = {1} : {2}).', sw(C.purple), r1(dist(A, g)), r1(dist(g, ma))));
      }
      if (o.H && H) {
        for (let i = 0; i < 3; i++) {
          const p = V[i], q = V[(i + 1) % 3], r = V[(i + 2) % 3], f = G.foot(p, q, r);
          b.line(p, sub(f, p), { color: C.orange, width: 1, dash: true, alpha: 0.6 });
          b.segment(q, f, { color: C.gray, width: 1, dash: true, alpha: 0.4 }); // 변의 연장선
          // 직각삼각형이면 수선의 발이 꼭짓점과 겹치니, 겹치지 않는 쪽 꼭짓점으로 직각 표시
          b.angle(f, p, dist(f, q) > 0.05 ? q : r, { color: C.orange, label: false });
        }
        notes.push(T('geo.orthocenter-h-where-the', '{0}<b>Orthocenter H</b>: where the altitudes from the three vertices meet.', sw(C.orange)));
      }
      if (o.euler && O && H && dist(O, H) > 0.05) {
        b.line(O, sub(H, O), { color: '#1f2430', width: 1.5, alpha: 0.5 });
        notes.push(T('geo.euler-line-the-circumcenter', '<b>Euler line</b>: the circumcenter, centroid and orthocenter always lie on one line, with OG : GH = 1 : 2.'));
      }

      b.polygon(V, { color: '#1f2430' });
      if (o.O && O) b.point(O, 'O', { color: C.red, labelColor: C.red, dir: P(0.7, 0.7) });
      if (o.I) b.point(I, 'I', { color: C.green, labelColor: C.green, dir: P(-0.7, 0.7) });
      if (o.G || o.euler) b.point(g, 'G', { color: C.purple, labelColor: C.purple, dir: P(0.7, -0.7) });
      if ((o.H || o.euler) && H) b.point(H, 'H', { color: C.orange, labelColor: C.orange, dir: P(-0.7, -0.7) });
      V.forEach((p, i) => b.point(p, names[i], { away: g }));

      if (!notes.length) notes.push(T('geo.pick-a-center-to', 'Pick a center to show on the left.'));
      return `<ul>${notes.map((n) => `<li>${n}</li>`).join('')}</ul>
        ${T('geo.make-the-triangle-nearly', '<p class="hint">Make the triangle nearly equilateral and the centers merge into one point.</p>')}`;
    },
  });

  // ---------------------------------------------------------------- 3. 피타고라스 정리
  function outwardSquare(p, q, r) {
    let n = mul(norm(perp(sub(q, p))), dist(p, q));
    if (dot(n, sub(r, p)) > 0) n = mul(n, -1);
    return [p, q, add(q, n), add(p, n)];
  }
  scenes.push({
    id: 'pythagoras', group: T('geo.triangles', 'Triangles'), name: T('geo.pythagorean-theorem', 'Pythagorean theorem'),
    init: () => ({ points: { A: P(-1.6, -0.4), B: P(2.4, -0.4), C: P(0.96, 1.52) }, drag: ['A', 'B', 'C'] }),
    controls: [
      { type: 'check', id: 'sq', label: T('geo.draw-squares-on-the', 'Draw squares on the sides'), value: true },
      { type: 'check', id: 'thales', label: T('geo.show-the-circle-with', 'Show the circle with the hypotenuse as diameter'), value: false },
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
          ${T('geo.in-a-right-triangle', '<li>In a right triangle (∠C = 90°), the squares on the two legs add up to the square on the hypotenuse</li>')}
          ${T('geo.point-c-only-moves', '<li>Point C only moves on <b>the circle with diameter AB</b> → so ∠C is always 90°</li>')}
          ${T('geo.try-making-pythagorean-triples', '<li>Try making <b>Pythagorean triples</b> like 3 : 4 : 5 or 5 : 12 : 13</li>')}
        </ul>`;
    },
  });

  // ---------------------------------------------------------------- 4. 삼각비
  const SPECIAL = [30, 45, 60];
  scenes.push({
    id: 'trig-ratio', group: T('geo.triangles', 'Triangles'), name: T('geo.trig-ratios-sin-cos', 'Trig ratios (sin, cos, tan)'),
    init: () => ({ points: { A: P(-4, -2.5), B: P(2, 1.5) }, drag: ['B'] }),
    controls: [
      { type: 'check', id: 'snap', label: T('geo.snap-to-special-angles', 'Snap to special angles (30°, 45°, 60°)'), value: true },
      { type: 'check', id: 'sim', label: T('geo.show-a-similar-triangle', 'Show a similar triangle'), value: false },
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
      b.lengthLabel(B, Cc, T('geo.opposite', 'opposite {0}', r1(opp)), g, C.red);
      b.lengthLabel(A, Cc, T('geo.adjacent', 'adjacent {0}', r1(adj)), g, C.blue);
      b.lengthLabel(A, B, T('geo.hypotenuse', 'hypotenuse {0}', r1(hyp)), g, C.green);
      b.point(A, 'A', { away: g }); b.point(Cc, 'C', { away: g }); b.point(B, 'B', { away: g });
      const t = deg(th);
      const special = SPECIAL.find((s) => Math.abs(t - s) < 0.01);
      const exact = { 30: ['1/2', '√3/2', '1/√3'], 45: ['1/√2', '1/√2', '1'], 60: ['√3/2', '1/2', '√3'] }[special];
      const row = (name, col1, col2, v, ex) => `<tr><td><b>${name} θ</b></td><td>= ${sw(col1)}/${sw(col2)}</td><td>= <b>${v.toFixed(3)}</b></td><td>${ex ? `(${ex})` : ''}</td></tr>`;
      return `
        <div class="big">θ = <b>${dg(t)}</b>${special ? T('geo.a-special-angle', ' — a special angle!') : ''}</div>
        <table>
          ${row('sin', C.red, C.green, opp / hyp, exact && exact[0])}
          ${row('cos', C.blue, C.green, adj / hyp, exact && exact[1])}
          ${row('tan', C.red, C.blue, opp / adj, exact && exact[2])}
        </table>
        <ul>
          ${T('geo.opposite-adjacent-hypotenuse-relative', '<li>{0}opposite {1}adjacent {2}hypotenuse (relative to θ)</li>', sw(C.red), sw(C.blue), sw(C.green))}
          ${T('geo.move-b-farther-or', '<li>Move B <b>farther or closer along the same direction</b>. The size changes, but with the same θ the ratios stay the same (similar triangles).</li>')}
          <li>sin²θ + cos²θ = ${((opp / hyp) ** 2 + (adj / hyp) ** 2).toFixed(3)}</li>
        </ul>`;
    },
  });

  // ---------------------------------------------------------------- 5. 원주각
  scenes.push({
    id: 'inscribed', group: T('geo.circles', 'Circles'), name: T('geo.inscribed-central-angles', 'Inscribed & central angles'),
    init: () => ({
      points: { O: P(0, 0), A: G.onCircle(P(0, 0), 4, P(-3, -2.4)), B: G.onCircle(P(0, 0), 4, P(3.2, -2.2)), P: G.onCircle(P(0, 0), 4, P(-1, 4)), Q: G.onCircle(P(0, 0), 4, P(3, 3)) },
      drag: ['A', 'B', 'P', 'Q'],
    }),
    controls: [
      { type: 'check', id: 'central', label: T('geo.show-central-angle', 'Show central angle'), value: true },
      { type: 'check', id: 'q', label: T('geo.add-another-inscribed-angle', 'Add another inscribed angle on the same arc (Q)'), value: false },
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
        ${T('geo.inscribed-angle-apb', '<div class="big">{0}Inscribed angle ∠APB = <b>{1}</b></div>', sw(C.blue), dg(ins))}
        ${o.central ? T('geo.central-angle-aob', '<div class="big">{0}Central angle ∠AOB = <b>{1}</b></div>', sw(C.red), dg(2 * ins)) : ''}
        ${o.q ? `<div class="big">${sw(C.green)}∠AQB = <b>${dg(qAng)}</b></div>` : ''}
        <ul>
          ${T('geo.on-the-same-arc', '<li>On the same arc, <b>inscribed angle = ½ × central angle</b></li>')}
          ${T('geo.moving-p-around-the', '<li>Moving P around the circle (while it stays off arc AB) <b>does not change</b> the inscribed angle</li>')}
          ${o.q ? `<li>${qSame ? T('geo.p-and-q-are', 'P and Q are on the same side → inscribed angles on the same arc are equal') : T('geo.p-and-q-are-2', 'P and Q are on opposite sides of AB → the two angles add up to 180° (a cyclic quadrilateral)')}</li>` : ''}
          ${diameter ? T('geo.ab-is-a-diameter', '<li><b>AB is a diameter!</b> An angle inscribed in a semicircle is always 90°</li>') : T('geo.try-placing-a-and', '<li>Try placing A and B at the two ends of a diameter</li>')}
        </ul>`;
    },
  });

  // ---------------------------------------------------------------- 6. 내분점과 외분점
  scenes.push({
    id: 'division', group: T('geo.coordinates', 'Coordinates'), name: T('geo.dividing-a-segment', 'Dividing a segment'),
    init: () => ({ points: { A: P(-4, -2), B: P(3, 2) }, drag: ['A', 'B'], snap: 1, grid: true }),
    controls: [
      { type: 'range', id: 'm', label: 'm', min: 1, max: 6, step: 1, value: 2 },
      { type: 'range', id: 'n', label: 'n', min: 1, max: 6, step: 1, value: 1 },
      { type: 'check', id: 'ext', label: T('geo.show-external-division-point', 'Show external division point'), value: false },
      { type: 'check', id: 'dist', label: T('geo.distance-between-the-points', 'Distance between the points'), value: false },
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
        ${T('geo.internal-division-point-p', '<div class="big">{0}<b>Internal division point</b> P (m : n = {1} : {2})</div>', sw(C.red), m, n)}
        <div>P = ( (m·x₂ + n·x₁)/(m+n), (m·y₂ + n·y₁)/(m+n) )</div>
        <div>x = (${m}·${pr(B.x)} + ${n}·${pr(A.x)}) / ${m + n} = <b>${frac(m * B.x + n * A.x, m + n)}</b></div>
        <div>y = (${m}·${pr(B.y)} + ${n}·${pr(A.y)}) / ${m + n} = <b>${frac(m * B.y + n * A.y, m + n)}</b></div>
        ${m === n ? T('geo.when-m-n-p', '<p>When m = n, P is the <b>midpoint</b>.</p>') : ''}
        ${o.ext ? (m === n ? T('geo.when-m-n-there', '<p>When m = n there is no external division point.</p>') : `
          ${T('geo.external-division-point-q', '<div class="big" style="margin-top:10px">{0}<b>External division point</b> Q</div>', sw(C.purple))}
          <div>Q = ( (m·x₂ − n·x₁)/(m−n), (m·y₂ − n·y₁)/(m−n) ) = <b>(${r1(Q.x)}, ${r1(Q.y)})</b></div>
          ${T('geo.x', '<p>{0}.</p>', m > n ? T('geo.with-m-n-it', 'With m > n it lies beyond B') : T('geo.with-m-n-it-2', 'With m < n it lies beyond A'))}`) : ''}
        ${o.dist ? `<div class="big" style="margin-top:10px">AB = √((${ng(B.x)} − ${pr(A.x)})² + (${ng(B.y)} − ${pr(A.y)})²) = √${d2} ≈ <b>${r1(Math.sqrt(d2))}</b></div>` : ''}
        ${T('geo.a-and-b-snap', '<p class="hint">A and B snap to grid points.</p>')}`;
    },
  });

  // ---------------------------------------------------------------- 삼각함수: 단위원 → 사인 곡선
  // 화면 크기에 맞춘 배치: 왼쪽 단위원(반지름 R이 1을 뜻함), 오른쪽 θ축(라디안 1당 k)
  function ucLayout(tlx, brx, top, bot) {
    const W = brx - tlx, H = top - bot;
    const R = Math.max(1.2, Math.min(2.4, H / 2 - 1, W / 8));
    const O = P(tlx + 1.4 + R, (top + bot) / 2); // 왼쪽 여백: P 글자가 잘리지 않게
    const gx0 = O.x + R + 1.4, k = (brx - 0.8 - gx0) / (2 * Math.PI);
    return { R, O, gx0, k };
  }
  let ucL = ucLayout(-9.375, 9.375, 6.25, -6.25); // 처음(그리기 전) 기본값
  let ucAng = rad(40);
  const ucAt = (a) => add(ucL.O, P(ucL.R * Math.cos(a), ucL.R * Math.sin(a)));
  // 특수각의 정확한 값: [sin, cos] (0° ~ 90°), 나머지는 기준각 + 부호
  const EXACT = { 0: ['0', '1'], 30: ['1/2', '√3/2'], 45: ['√2/2', '√2/2'], 60: ['√3/2', '1/2'], 90: ['1', '0'] };
  function exactTrig(d) {
    if (!Number.isInteger(d) || (d % 30 && d % 45)) return null;
    const ref = d <= 90 ? d : d <= 180 ? 180 - d : d <= 270 ? d - 180 : 360 - d;
    const [s, c] = EXACT[ref];
    const sgn = (v, neg) => (v === '0' || !neg ? v : `−${v}`);
    return [sgn(s, d > 180), sgn(c, d > 90 && d < 270)];
  }
  // 각도 → π 꼴 (150° → 5π/6)
  function piFrac(d) {
    if (!Number.isInteger(d)) return `${(rad(d)).toFixed(2)}`;
    if (d === 0) return '0';
    const g = (a, b) => (b ? g(b, a % b) : a), q = g(d, 180), n = d / q, den = 180 / q;
    return `${n === 1 ? '' : n}π${den === 1 ? '' : `/${den}`}`;
  }

  scenes.push({
    id: 'unit-circle', group: T('geo.trig', 'Trig functions'), name: T('geo.uc.name', 'Unit circle → sine curve'),
    init: () => { ucAng = rad(40); return { points: { P: ucAt(ucAng) }, drag: ['P'] }; },
    controls: [
      { type: 'check', id: 'snap', label: T('geo.uc.snap', 'Snap to special angles (multiples of 30° and 45°)'), value: true },
      { type: 'check', id: 'cos', label: T('geo.uc.showCos', 'Also draw the cosine curve'), value: false },
    ],
    constrain(name, p, pts, o) {
      let a = Math.atan2(p.y - ucL.O.y, p.x - ucL.O.x);
      if (a < 0) a += 2 * Math.PI;
      if (o.snap) {
        const d = deg(a), near = [...Array(25).keys()].map((i) => i * 15).filter((s) => s % 30 === 0 || s % 45 === 0)
          .find((s) => Math.abs(d - s) < 4);
        if (near != null) a = rad(near % 360);
      }
      ucAng = a;
      return ucAt(a);
    },
    draw(b, pts, o) {
      const tl = b.world(0, 0), br = b.world(b.w, b.h);
      ucL = ucLayout(tl.x, br.x, tl.y, br.y);
      const { R, O, gx0, k } = ucL;
      const Pt = ucAt(ucAng); pts.P = Pt; // 화면 크기가 바뀌어도 원 위에
      const th = ucAng, d = Math.round(deg(th) * 10) / 10, s = Math.sin(th), c = Math.cos(th);
      const ctx = b.ctx, gx = (t) => gx0 + t * k, gp = (t, v) => P(gx(t), O.y + R * v);
      const axis = { color: '#4a5060', width: 1.5 };

      // 왼쪽: 단위원
      b.segment(P(O.x - R - 0.5, O.y), P(O.x + R + 0.5, O.y), axis);
      b.segment(P(O.x, O.y - R - 0.5), P(O.x, O.y + R + 0.5), axis);
      b.circle(O, R, { color: C.gray, width: 1.5, fill: 'rgba(0,0,0,0.02)' });
      b.text(b.px(P(O.x + R + 0.18, O.y - 0.28)), '1', { color: C.gray, size: 11 });
      b.text(b.px(P(O.x - 0.2, O.y + R + 0.22)), '1', { color: C.gray, size: 11 });
      if (d > 0.05) b.angle(P(O.x + 1, O.y), O, Pt, { color: C.orange, label: `θ`, r: 24, big: d > 180, noRight: true });
      const foot = P(Pt.x, O.y);
      b.segment(O, foot, { color: C.blue, width: 3 });
      b.segment(foot, Pt, { color: C.red, width: 3 });
      b.segment(O, Pt, { color: C.gray, width: 1.5 });

      // 오른쪽: θ를 가로축에 펼친 그래프
      b.segment(P(gx0 - 0.3, O.y), P(gx(2 * Math.PI) + 0.4, O.y), axis);
      b.segment(P(gx0, O.y - R - 0.4), P(gx0, O.y + R + 0.4), axis);
      [[Math.PI / 2, 'π/2'], [Math.PI, 'π'], [1.5 * Math.PI, '3π/2'], [2 * Math.PI, '2π']].forEach(([t, l]) => {
        b.segment(P(gx(t), O.y - 0.12), P(gx(t), O.y + 0.12), axis);
        b.text(b.px(P(gx(t), O.y - 0.38)), l, { color: C.gray, size: 11 });
      });
      [1, -1].forEach((v) => {
        b.segment(P(gx0 - 0.12, O.y + R * v), P(gx0 + 0.12, O.y + R * v), axis);
        b.text(b.px(P(gx0 - 0.35, O.y + R * v)), String(v).replace('-', '−'), { color: C.gray, size: 11 });
      });
      const curve = (fn, t0, t1, st) => {
        b._style(st); ctx.beginPath();
        for (let i = 0; i <= 160; i++) {
          const t = t0 + ((t1 - t0) * i) / 160, q = b.px(gp(t, fn(t)));
          i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y);
        }
        ctx.stroke(); b._reset();
      };
      if (o.cos) {
        curve(Math.cos, 0, 2 * Math.PI, { color: C.blue, width: 2, alpha: 0.55 });
        b.point(gp(th, c), '', { color: C.blue, label: '' });
      }
      curve(Math.sin, th, 2 * Math.PI, { color: C.gray, width: 1.5, dash: true, alpha: 0.6 }); // 아직 안 그린 부분
      if (th > 0) curve(Math.sin, 0, th, { color: C.red, width: 3 });                         // 지금까지 그린 부분
      const G1 = gp(th, s);
      b.segment(Pt, G1, { color: C.red, width: 1.2, dash: true, alpha: 0.7 });  // 같은 높이를 옮겨 오기
      b.segment(P(G1.x, O.y), G1, { color: C.red, width: 3 });
      b.text(b.px(P(G1.x, O.y + (s >= 0 ? -0.38 : 0.38))), 'θ', { color: C.orange, size: 13, weight: 700 });
      b.point(G1, '', { color: C.red, label: '' });
      b.point(Pt, 'P', { away: O });

      // ---- 설명
      const ex = exactTrig(Math.round(d) === d ? d : NaN);
      const num = (v) => (Math.abs(v) < 5e-4 ? '0.000' : v.toFixed(3).replace('-', '−'));
      const row = (name, col, v, e) => `<tr><td>${sw(col)}<b>${name} θ</b></td><td>= <b>${e || num(v)}</b></td><td>${e && e !== '0' && e !== '1' && e !== '−1' ? `≈ ${num(v)}` : ''}</td></tr>`;
      const sign = (v) => (Math.abs(v) < 1e-9 ? '=' : v > 0 ? '>' : '<');
      return `
        <div class="big">θ = <b>${dg(d)}</b> = <b>${piFrac(d)}</b> rad</div>
        <table>
          ${row('sin', C.red, s, ex && ex[0])}
          ${row('cos', C.blue, c, ex && ex[1])}
        </table>
        <ul>
          <li>${T('geo.uc.idea', 'On a circle of radius 1, the point at angle θ is <b>P = (cos θ, sin θ)</b>: the {0}height is sin θ and the {1}horizontal distance is cos θ.', sw(C.red), sw(C.blue))}</li>
          <li>${T('geo.uc.unroll', 'On the right, θ is laid out along the axis. Carry the height of P across (dashed) for every θ and you draw the sine curve.')}</li>
          <li>${T('geo.uc.signs', 'Here sin θ {0} 0 and cos θ {1} 0. Past 90° the point is left of the center, so cos θ turns negative; past 180° it is below, so sin θ does too.', sign(s), sign(c))}</li>
          <li>${T('geo.uc.period', 'After 360° (2π) P is back where it started, so the wave repeats: the period is 2π.')}</li>
          ${o.cos ? `<li>${T('geo.uc.cos', 'The {0}cosine curve is the same wave shifted left by 90° (π/2): cos θ = sin(θ + 90°).', sw(C.blue))}</li>` : ''}
          <li>sin²θ + cos²θ = ${(s * s + c * c).toFixed(3)} ${T('geo.uc.pyth', '(Pythagoras on the triangle in the circle)')}</li>
        </ul>
        <p class="hint">${T('geo.uc.drag', 'Drag P around the circle, or press Space and use the arrow keys.')}</p>`;
    },
  });

  // ---------------------------------------------------------------- 탄젠트: 접선 x = 1 위의 높이
  let tanL = ucLayout(-9.375, 9.375, 6.25, -6.25);
  let tanAng = rad(40);
  const tanAt = (a) => add(tanL.O, P(tanL.R * Math.cos(a), tanL.R * Math.sin(a)));
  const TAN_EX = { 0: '0', 30: '√3/3', 45: '1', 60: '√3' };

  scenes.push({
    id: 'tangent', group: T('geo.trig', 'Trig functions'), name: T('geo.tan.name', 'Tangent (the tangent line x = 1)'),
    init: () => { tanAng = rad(40); return { points: { P: tanAt(tanAng) }, drag: ['P'] }; },
    controls: [
      { type: 'check', id: 'snap', label: T('geo.uc.snap', 'Snap to special angles (multiples of 30° and 45°)'), value: true },
      { type: 'check', id: 'sim', label: T('geo.tan.showSim', 'Show the two similar triangles (tan = sin / cos)'), value: true },
    ],
    constrain(name, p, pts, o) {
      let a = Math.atan2(p.y - tanL.O.y, p.x - tanL.O.x);
      if (a < 0) a += 2 * Math.PI;
      if (o.snap) {
        const near = [...Array(25).keys()].map((i) => i * 15).filter((s) => s % 30 === 0 || s % 45 === 0).find((s) => Math.abs(deg(a) - s) < 4);
        if (near != null) a = rad(near % 360);
      }
      tanAng = a;
      return tanAt(a);
    },
    draw(b, pts, o) {
      const tl = b.world(0, 0), br = b.world(b.w, b.h);
      tanL = ucLayout(tl.x, br.x, tl.y, br.y);
      const { R, O, gx0, k } = tanL, th = tanAng, ctx = b.ctx;
      const Pt = tanAt(th); pts.P = Pt;
      const s = Math.sin(th), c = Math.cos(th), vert = Math.abs(c) < 1e-9; // 90°, 270°: OP가 접선과 평행
      const t = vert ? NaN : s / c;
      const ymax = Math.max(1.2, (tl.y - O.y - 0.6) / R);        // 화면에 들어가는 tan 범위
      const clip = (v) => Math.max(-ymax, Math.min(ymax, v));
      const axis = { color: '#4a5060', width: 1.5 };
      const X1 = O.x + R; // 접선 x = 1

      // 왼쪽: 단위원 + 접선
      b.segment(P(O.x - R - 0.5, O.y), P(X1 + 0.6, O.y), axis);
      b.segment(P(O.x, O.y - R - 0.5), P(O.x, O.y + R + 0.5), axis);
      b.circle(O, R, { color: C.gray, width: 1.5, fill: 'rgba(0,0,0,0.02)' });
      b.segment(P(X1, O.y - ymax * R - 0.3), P(X1, O.y + ymax * R + 0.3), { color: C.teal, width: 1.5 });
      b.text(b.px(P(X1 + 0.15, O.y + ymax * R + 0.1)), 'x = 1', { color: C.teal, size: 12, align: 'left', weight: 600 });
      if (th > 0.05) b.angle(P(O.x + 1, O.y), O, Pt, { color: C.orange, label: 'θ', r: 22, big: th > Math.PI, noRight: true });
      const Tp = vert ? null : P(X1, O.y + R * t);
      if (Tp) {
        const Tv = P(X1, O.y + R * clip(t));
        // OP를 늘여 접선까지 (2·3사분면은 O 뒤쪽으로 늘임)
        b.segment(O, Tv, { color: '#1f2430', width: 1.5, dash: c < 0 });
        if (o.sim) {
          b.segment(O, P(Pt.x, O.y), { color: C.blue, width: 3 });
          b.segment(P(Pt.x, O.y), Pt, { color: C.red, width: 3 });
        }
        b.segment(P(X1, O.y), Tv, { color: C.green, width: 4 });
        b.point(Tv, 'T', { color: C.green, dir: P(1, 0), labelColor: C.green });
        if (Math.abs(t) > ymax) b.text(b.px(P(X1 + 0.2, Tv.y + (t > 0 ? -0.4 : 0.4))), `tan θ ≈ ${t.toFixed(1)} ↕`, { color: C.green, size: 11, align: 'left', bg: true });
      } else {
        b.segment(P(O.x, O.y - R - 0.4), P(O.x, O.y + R + 0.4), { color: '#1f2430', width: 1.5, dash: true });
      }
      b.segment(O, Pt, { color: '#1f2430', width: 1.5 });
      b.point(Pt, 'P', { away: O });

      // 오른쪽: tan 그래프 (θ를 가로축에)
      const gx = (a) => gx0 + a * k, gp = (a, v) => P(gx(a), O.y + R * v);
      b.segment(P(gx0 - 0.3, O.y), P(gx(2 * Math.PI) + 0.4, O.y), axis);
      b.segment(P(gx0, O.y - ymax * R - 0.3), P(gx0, O.y + ymax * R + 0.3), axis);
      [[Math.PI / 2, 'π/2'], [Math.PI, 'π'], [1.5 * Math.PI, '3π/2'], [2 * Math.PI, '2π']].forEach(([a, l]) => {
        b.segment(P(gx(a), O.y - 0.12), P(gx(a), O.y + 0.12), axis);
        b.text(b.px(P(gx(a) + (a % Math.PI ? 0.35 : 0), O.y - 0.38)), l, { color: C.gray, size: 11 });
      });
      [1, -1].forEach((v) => {
        b.segment(P(gx0 - 0.12, O.y + R * v), P(gx0 + 0.12, O.y + R * v), axis);
        b.text(b.px(P(gx0 - 0.35, O.y + R * v)), String(v).replace('-', '−'), { color: C.gray, size: 11 });
      });
      [Math.PI / 2, 1.5 * Math.PI].forEach((a) => b.segment(P(gx(a), O.y - ymax * R - 0.3), P(gx(a), O.y + ymax * R + 0.3), { color: C.gray, width: 1.2, dash: true }));
      // 곡선: 점근선마다 끊어서, 지나온 부분은 진하게
      const curve = (a0, a1, st) => {
        if (a1 <= a0) return;
        b._style(st); ctx.beginPath();
        let started = false;
        for (let i = 0; i <= 240; i++) {
          const a = a0 + ((a1 - a0) * i) / 240, v = Math.tan(a);
          if (!isFinite(v) || Math.abs(v) > ymax * 1.05) { started = false; continue; }
          const q = b.px(gp(a, v));
          if (started) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y);
          started = true;
        }
        ctx.stroke(); b._reset();
      };
      const pieces = [[0, Math.PI / 2], [Math.PI / 2, 1.5 * Math.PI], [1.5 * Math.PI, 2 * Math.PI]].map(([a0, a1]) => [a0 + 1e-4, a1 - 1e-4]);
      for (const [a0, a1] of pieces) {
        curve(Math.max(a0, th), a1, { color: C.gray, width: 1.5, dash: true, alpha: 0.6 });
        curve(a0, Math.min(a1, th), { color: C.green, width: 3 });
      }
      if (Tp) {
        const G1 = gp(th, clip(t));
        if (Math.abs(t) <= ymax) b.segment(P(gx(th), O.y), G1, { color: C.green, width: 3 });
        b.segment(P(X1, O.y + R * clip(t)), G1, { color: C.green, width: 1.2, dash: true, alpha: 0.7 }); // 같은 높이를 그래프로
        b.point(G1, '', { color: C.green, label: '' });
      }
      b.text(b.px(P(gx(th), O.y + (t >= 0 || vert ? -0.38 : 0.38))), 'θ', { color: C.orange, size: 13, weight: 700 });

      // ---- 설명
      const d = Math.round(deg(th) * 10) / 10, di = Math.round(d);
      let ex = null;
      if (Math.abs(d - di) < 1e-9 && !(di % 30 && di % 45) && !vert) {
        const ref = di <= 90 ? di : di <= 180 ? 180 - di : di <= 270 ? di - 180 : 360 - di;
        ex = TAN_EX[ref] === '0' || t > 0 ? TAN_EX[ref] : `−${TAN_EX[ref]}`;
      }
      const n3 = (v) => (Math.abs(v) < 5e-4 ? '0.000' : v.toFixed(3).replace('-', '−'));
      const quad = t > 1e-9 ? T('geo.tan.pos', 'P is in the 1st or 3rd quadrant: sin and cos have the same sign, so tan θ > 0.')
        : t < -1e-9 ? T('geo.tan.neg', 'P is in the 2nd or 4th quadrant: sin and cos have opposite signs, so tan θ < 0.') : '';
      return `
        <div class="big">θ = <b>${dg(d)}</b> = <b>${piFrac(Math.abs(d - di) < 1e-9 ? di : d)}</b> rad</div>
        ${vert ? `<div class="answer">${T('geo.tan.undef', '<b>tan θ does not exist</b>: OP is vertical, parallel to the tangent line, so they never meet. On the graph this is an asymptote.')}</div>`
          : `<table><tr><td>${sw(C.green)}<b>tan θ</b></td><td>= <b>${ex || n3(t)}</b></td><td>${ex && ex !== '0' && ex !== '1' && ex !== '−1' ? `≈ ${n3(t)}` : ''}</td></tr></table>`}
        <ul>
          <li>${T('geo.tan.idea', 'Draw the tangent line x = 1 to the unit circle and extend OP until it hits it at T. The {0}height of T is tan θ.', sw(C.green))}</li>
          ${o.sim && !vert ? `<li>${T('geo.tan.sim', 'Why: the small triangle ({0}cos θ, {1}sin θ) and the big one (1, {2}tan θ) are similar, so tan θ / 1 = sin θ / cos θ.', sw(C.blue), sw(C.red), sw(C.green))}</li>` : ''}
          ${c < -1e-9 && !vert ? `<li>${T('geo.tan.back', 'Past 90° the line OP has to be extended backwards through O (dashed) to reach the tangent line.')}</li>` : ''}
          ${quad ? `<li>${quad}</li>` : ''}
          <li>${T('geo.tan.asym', 'Near 90° and 270°, OP turns almost vertical and T shoots off to infinity: those are the asymptotes θ = π/2 and θ = 3π/2.')}</li>
          <li>${T('geo.tan.period', 'P and the point opposite it (θ + 180°) lie on the same line through O, so they give the same T. That is why tan repeats every π, not every 2π.')}</li>
        </ul>
        <p class="hint">${T('geo.uc.drag', 'Drag P around the circle, or press Space and use the arrow keys.')}</p>`;
    },
  });

  // ---------------------------------------------------------------- 라디안: 반지름 몇 개만큼의 호인가
  function radLayout(tlx, brx, top, bot) {
    const W = brx - tlx, H = top - bot;
    const R = Math.max(1, Math.min(2.4, H / 2 - 1.4, (W - 3.8) / (2 + 2 * Math.PI)));
    const O = P(tlx + 1.4 + R, (top + bot) / 2 + 0.3);
    return { R, O, bx0: O.x + R + 1.4 };
  }
  let radL = radLayout(-9.375, 9.375, 6.25, -6.25);
  let radAng = 1; // 라디안
  const radAt = (a) => add(radL.O, P(radL.R * Math.cos(a), radL.R * Math.sin(a)));
  const PIECE = ['#f76b15', '#8e4ec6']; // 반지름 하나 길이의 끈 조각: 번갈아 칠하기

  scenes.push({
    id: 'radian', group: T('geo.trig', 'Trig functions'), name: T('geo.rad.name', 'Radians (wrap the radius)'),
    init: () => { radAng = 1; return { points: { P: radAt(radAng) }, drag: ['P'] }; },
    controls: [
      { type: 'check', id: 'snap', label: T('geo.rad.snap', 'Snap to 1, 2, 3 … rad and to special angles'), value: true },
      { type: 'check', id: 'sector', label: T('geo.rad.showSector', 'Arc length & sector area'), value: false },
    ],
    constrain(name, p, pts, o) {
      let a = Math.atan2(p.y - radL.O.y, p.x - radL.O.x);
      if (a < 0) a += 2 * Math.PI;
      if (o.snap) {
        const cands = [...Array(7).keys()].slice(1).map((k) => k) // 1 ~ 6 rad
          .concat([...Array(25).keys()].map((i) => i * 15).filter((s) => s % 30 === 0 || s % 45 === 0).map(rad));
        const near = cands.find((c) => Math.abs(c - a) < rad(3));
        if (near != null) a = near % (2 * Math.PI) || (a > Math.PI ? 2 * Math.PI : 0);
      }
      radAng = a;
      return radAt(a);
    },
    draw(b, pts, o) {
      const tl = b.world(0, 0), br = b.world(b.w, b.h);
      radL = radLayout(tl.x, br.x, tl.y, br.y);
      const { R, O, bx0 } = radL, th = radAng, ctx = b.ctx;
      const Pt = radAt(th); pts.P = Pt;
      const A = P(O.x + R, O.y);
      const arc = (a0, a1, rr, st) => {
        const c = b.px(O); b._style(st); ctx.beginPath();
        ctx.arc(c.x, c.y, rr * b.scale, -a0, -a1, true); ctx.stroke(); b._reset();
      };

      // 부채꼴
      if (o.sector && th > 0) {
        const c = b.px(O); ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.arc(c.x, c.y, R * b.scale, 0, -th, true); ctx.closePath();
        ctx.fillStyle = fill(C.orange, 0.12); ctx.fill();
      }
      b.circle(O, R, { color: C.gray, width: 1.2, alpha: 0.6 });
      // 원둘레의 1 rad 눈금 (반지름 하나 길이마다)
      for (let k = 1; k <= 6; k++) {
        const u = P(Math.cos(k), Math.sin(k)), on = k <= th + 1e-9;
        b.segment(add(O, mul(u, R - 0.12)), add(O, mul(u, R + 0.12)), { color: on ? '#1f2430' : C.gray, width: 1.5 });
        b.text(b.px(add(O, mul(u, R + 0.42))), String(k), { color: on ? '#1f2430' : C.gray, size: 11, weight: 600 });
      }
      // 지나온 호: 반지름 길이 조각마다 색을 번갈아
      for (let k = 0; k < th; k++) arc(k, Math.min(k + 1, th), R, { color: PIECE[k % 2], width: 5 });
      b.segment(O, A, { color: C.blue, width: 3 });
      b.segment(O, Pt, { color: '#1f2430', width: 1.5 });
      b.lengthLabel(O, A, 'r', P(O.x + R / 2, O.y + 1), C.blue);
      if (th > 0.05) b.angle(A, O, Pt, { color: '#1f2430', fill: 'rgba(0,0,0,0.05)', label: 'θ', r: 22, big: th > Math.PI, noRight: true });
      b.point(O, 'O', { dir: P(-0.7, -0.7) });
      b.point(Pt, 'P', { away: O });

      // 오른쪽: 호를 곧게 편 끈 (단위: 반지름)
      const by = O.y - 0.2, X = (L) => bx0 + L * R;
      b.segment(P(bx0, by), P(X(2 * Math.PI) + 0.3, by), { color: '#4a5060', width: 1.5 });
      for (let k = 0; k < th; k++) b.segment(P(X(k), by), P(X(Math.min(k + 1, th)), by), { color: PIECE[k % 2], width: 7 });
      for (let k = 0; k <= 6; k++) {
        b.segment(P(X(k), by - 0.15), P(X(k), by + 0.15), { color: '#4a5060', width: 1.5 });
        b.text(b.px(P(X(k), by - 0.45)), k ? `${k}r` : '0', { color: '#4a5060', size: 11 });
      }
      [[Math.PI, 'π r'], [2 * Math.PI, '2π r']].forEach(([L, l]) => {
        b.segment(P(X(L), by - 0.25), P(X(L), by + 0.6), { color: C.red, width: 1.5, dash: true });
        b.text(b.px(P(X(L), by + 0.85)), l, { color: C.red, size: 12, weight: 700 });
      });
      // 반지름 막대 하나 (이 길이로 잰다)
      b.segment(P(bx0, by + 1.6), P(X(1), by + 1.6), { color: C.blue, width: 4 });
      b.text(b.px(P(X(1) + 0.25, by + 1.6)), T('geo.rad.stick', '= r (one radius)'), { color: C.blue, size: 12, align: 'left' });
      b.text(b.px(P(X(th), by - 0.95)), `${th.toFixed(2)} r`, { color: '#1f2430', size: 12, weight: 700, bg: true });

      // ---- 설명
      const d = Math.round(deg(th) * 100) / 100, dInt = Math.abs(d - Math.round(d)) < 1e-6;
      const isK = Math.abs(th - Math.round(th)) < 1e-9 && Math.round(th) > 0;
      const head = dInt && (Math.round(d) % 15 === 0)
        ? `${dg(Math.round(d))} = <b>${piFrac(Math.round(d))}</b> rad ≈ ${th.toFixed(2)} rad`
        : `<b>${th.toFixed(2)} rad</b> ≈ ${dg(d)}`;
      const mth = (s) => `<span class="m">${s}</span>`;
      return `
        <div class="big">θ = ${head}</div>
        <ul>
          <li>${T('geo.rad.idea', 'A radian measures an angle by the arc it cuts off, <b>counted in radii</b>: θ (rad) = arc length ÷ r.')}</li>
          <li>${T('geo.rad.now', 'Here the arc is {0} radii long, so θ = {0} rad. Each colored piece is one radius of string bent onto the circle.', th.toFixed(2))}</li>
          ${isK && Math.round(th) === 1 ? `<li>${T('geo.rad.one', '<b>1 rad</b>: the arc is exactly as long as the radius. That is about 57.3°, a little less than 60°, because the string has to bend.')}</li>` : ''}
          <li>${T('geo.rad.full', 'All the way around takes 2π ≈ 6.28 radii (six pieces and a little bit). So 360° = 2π rad and 180° = π rad.')}</li>
          <li>${T('geo.rad.conv', 'Degrees → radians: multiply by π/180. {0}', mth(`${dg(dInt ? Math.round(d) : d)} × π/180 ≈ ${th.toFixed(2)}`))}</li>
          ${o.sector ? `<li>${T('geo.rad.sector', 'With θ in radians the formulas are clean: arc {0}, sector area {1}. For r = 1: arc ≈ {2}, area ≈ {3}.', mth('s = rθ'), mth('S = ½ r²θ'), th.toFixed(2), (th / 2).toFixed(2))}</li>` : ''}
        </ul>
        <p class="hint">${T('geo.rad.why', 'This is why the sine graph has π on its axis: the axis measures how far P has travelled around a circle of radius 1.')}</p>
        <p class="hint">${T('geo.uc.drag', 'Drag P around the circle, or press Space and use the arrow keys.')}</p>`;
    },
  });

  // ---------------------------------------------------------------- 각의 대칭: 점을 뒤집어 좌표 읽기
  function symLayout(tlx, brx, top, bot) {
    const R = Math.max(1.5, Math.min(3.4, (top - bot) / 2 - 1.3, (brx - tlx) / 2 - 1.5));
    return { R, O: P((tlx + brx) / 2, (top + bot) / 2) };
  }
  let symL = symLayout(-9.375, 9.375, 6.25, -6.25);
  let symAng = rad(35);
  const symAt = (a) => add(symL.O, P(symL.R * Math.cos(a), symL.R * Math.sin(a)));
  // 짝 각: 이름, 각 계산, 색, 거울, sin·cos·tan 공식
  const SYM = [
    { id: 'neg', name: '−θ', f: (a) => -a, color: C.teal, mirror: 'x',
      ids: ['sin(−θ) = −sin θ', 'cos(−θ) = cos θ', 'tan(−θ) = −tan θ'] },
    { id: 'pmt', name: 'π − θ', f: (a) => Math.PI - a, color: C.purple, mirror: 'y',
      ids: ['sin(π − θ) = sin θ', 'cos(π − θ) = −cos θ', 'tan(π − θ) = −tan θ'] },
    { id: 'ppt', name: 'π + θ', f: (a) => Math.PI + a, color: C.orange, mirror: 'o',
      ids: ['sin(π + θ) = −sin θ', 'cos(π + θ) = −cos θ', 'tan(π + θ) = tan θ'] },
    { id: 'hpt', name: 'π/2 − θ', f: (a) => Math.PI / 2 - a, color: C.green, mirror: 'd',
      ids: ['sin(π/2 − θ) = cos θ', 'cos(π/2 − θ) = sin θ', 'tan(π/2 − θ) = 1 / tan θ'] },
  ];
  const MIRROR = {
    x: T('geo.sym.mx', 'Reflect P in the <b>x-axis</b>: the height flips sign, the horizontal distance stays.'),
    y: T('geo.sym.my', 'Reflect P in the <b>y-axis</b>: the horizontal distance flips sign, the height stays.'),
    o: T('geo.sym.mo', 'Turn P half a turn about <b>O</b> (point symmetry): both coordinates flip sign. The line through O stays the same, so tan does not change.'),
    d: T('geo.sym.md', 'Reflect P in the line <b>y = x</b>: the two coordinates swap, so sin and cos trade places.'),
  };

  scenes.push({
    id: 'trig-sym', group: T('geo.trig', 'Trig functions'), name: T('geo.sym.name', 'Angle symmetries (−θ, π − θ, …)'),
    init: () => { symAng = rad(35); return { points: { P: symAt(symAng) }, drag: ['P'] }; },
    controls: [
      ...SYM.map((s, i) => ({ type: 'check', id: s.id, label: `${s.name}  ${T(`geo.sym.c.${s.id}`, { neg: '(mirror: x-axis)', pmt: '(mirror: y-axis)', ppt: '(half turn about O)', hpt: '(mirror: y = x)' }[s.id])}`, value: i === 1, color: s.color })),
      { type: 'check', id: 'snap', label: T('geo.uc.snap', 'Snap to special angles (multiples of 30° and 45°)'), value: true },
    ],
    constrain(name, p, pts, o) {
      let a = Math.atan2(p.y - symL.O.y, p.x - symL.O.x);
      if (a < 0) a += 2 * Math.PI;
      if (o.snap) {
        const near = [...Array(25).keys()].map((i) => i * 15).filter((s) => s % 30 === 0 || s % 45 === 0).find((s) => Math.abs(deg(a) - s) < 4);
        if (near != null) a = rad(near % 360);
      }
      symAng = a;
      return symAt(a);
    },
    draw(b, pts, o) {
      const tl = b.world(0, 0), br = b.world(b.w, b.h);
      symL = symLayout(tl.x, br.x, tl.y, br.y);
      const { R, O } = symL, th = symAng;
      const Pt = symAt(th); pts.P = Pt;
      const axis = { color: '#4a5060', width: 1.5 };
      const on = SYM.filter((s) => o[s.id]);

      // 축, 원, 거울선
      b.segment(P(O.x - R - 0.8, O.y), P(O.x + R + 0.8, O.y), axis);
      b.segment(P(O.x, O.y - R - 0.8), P(O.x, O.y + R + 0.8), axis);
      b.circle(O, R, { color: C.gray, width: 1.5, fill: 'rgba(0,0,0,0.02)' });
      b.text(b.px(P(O.x + R + 0.2, O.y - 0.3)), '1', { color: C.gray, size: 11 });
      b.text(b.px(P(O.x - 0.25, O.y + R + 0.25)), '1', { color: C.gray, size: 11 });
      for (const s of on) {
        const st = { color: s.color, width: 3, alpha: 0.35 };
        if (s.mirror === 'x') b.segment(P(O.x - R - 0.8, O.y), P(O.x + R + 0.8, O.y), st);
        if (s.mirror === 'y') b.segment(P(O.x, O.y - R - 0.8), P(O.x, O.y + R + 0.8), st);
        if (s.mirror === 'd') b.segment(add(O, P(-R - 0.6, -R - 0.6)), add(O, P(R + 0.6, R + 0.6)), { ...st, dash: true, alpha: 0.6 });
      }
      // 점 하나의 좌표를 다리 두 개로: 가로(cos, 파랑) · 세로(sin, 빨강)
      const legs = (Q, dash) => {
        const F = P(Q.x, O.y);
        b.segment(O, F, { color: C.blue, width: dash ? 2 : 3, dash });
        b.segment(F, Q, { color: C.red, width: dash ? 2 : 3, dash });
        b.segment(O, Q, { color: '#1f2430', width: 1.2, alpha: dash ? 0.5 : 1 });
      };
      for (const s of on) {
        const Q = symAt(s.f(th));
        legs(Q, true);
        b.segment(Pt, Q, { color: s.color, width: 1.2, dash: true, alpha: 0.6 });
        b.point(Q, '', { color: s.color, label: '' });
        const off = norm(sub(Q, O));
        b.text(b.px(add(Q, mul(off, 0.55))), s.name, { color: s.color, size: 13, weight: 700, bg: true });
      }
      legs(Pt, false);
      if (th > 0.05) b.angle(P(O.x + 1, O.y), O, Pt, { color: '#1f2430', fill: 'rgba(0,0,0,0.05)', label: 'θ', r: 22, big: th > Math.PI, noRight: true });
      b.point(Pt, 'P', { away: O });

      // ---- 설명
      const d = Math.round(deg(th) * 10) / 10;
      const n3 = (v) => (Math.abs(v) < 5e-4 ? '0.000' : v.toFixed(3).replace('-', '−'));
      const s0 = Math.sin(th), c0 = Math.cos(th);
      const tn = (v) => (Math.abs(v) > 1e6 || !isFinite(v) ? '—' : n3(v)); // tan: 90°·270°에서는 값 없음
      const t0 = s0 / c0;
      const RHS = { neg: [-s0, c0, -t0], pmt: [s0, -c0, -t0], ppt: [-s0, -c0, t0], hpt: [c0, s0, 1 / t0] };
      const blocks = on.map((s) => {
        const a = s.f(th), lhs = [Math.sin(a), Math.cos(a), Math.sin(a) / Math.cos(a)], rhs = RHS[s.id];
        const rows = s.ids.map((id, i) => {
          const L = i === 2 ? tn(lhs[i]) : n3(lhs[i]), Rv = i === 2 ? tn(rhs[i]) : n3(rhs[i]);
          return `<tr><td>${id}</td><td>${L === '—' || Rv === '—' ? '' : `${L} = ${Rv}`}</td></tr>`;
        }).join('');
        return `<p style="margin:10px 0 4px">${sw(s.color)}<b>${s.name}</b> — ${MIRROR[s.mirror]}</p><table>${rows}</table>`;
      }).join('');
      return `
        <div class="big">θ = <b>${dg(d)}</b> &nbsp; P = (cos θ, sin θ) = (${n3(c0)}, ${n3(s0)})</div>
        <ul>
          <li>${T('geo.sym.idea', 'Every one of these formulas is just the coordinates of a mirrored point. Find the mirror, flip the point, and read off {0}cos (across) and {1}sin (up).', sw(C.blue), sw(C.red))}</li>
          ${on.length ? '' : `<li>${T('geo.sym.pick', 'Tick one of the angles above to see its mirror image.')}</li>`}
        </ul>
        ${blocks}
        <p class="hint">${T('geo.sym.tip', 'Tip: sin is the height, so it only changes sign when the point crosses the x-axis; cos is the horizontal distance, so it changes sign across the y-axis.')}</p>
        <p class="hint">${T('geo.uc.drag', 'Drag P around the circle, or press Space and use the arrow keys.')}</p>`;
    },
  });

  // 삼각함수 묶음 순서: 라디안 → 단위원 → 탄젠트
  scenes.splice(scenes.findIndex((x) => x.id === 'unit-circle'), 0, scenes.splice(scenes.findIndex((x) => x.id === 'radian'), 1)[0]);

  window.GEO_SCENES = scenes;
})();
