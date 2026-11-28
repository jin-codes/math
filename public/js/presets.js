// 함수 프리셋: 식, 매개변수 범위, 개념 설명(매개변수에 따라 바뀜), 점근선
(function () {
  const f = (v) => window.Graph.fmt(v);
  const co = (v) => (v === 1 ? '' : v === -1 ? '−' : f(v)); // 계수 1, -1 생략
  const sgn = (v) => (v === 0 ? '' : v > 0 ? `+ ${f(v)}` : `− ${f(-v)}`); // 0이면 생략
  const xm = (p) => (p === 0 ? 'x' : p > 0 ? `x − ${f(p)}` : `x + ${f(-p)}`); // x − p
  const sq = (p) => (p === 0 ? 'x²' : `(${xm(p)})²`);
  // [[계수, 'x²'], ...] → "2x² − 3x + 1" (0인 항 생략)
  const poly = (terms) => {
    let out = '';
    for (const [c, v] of terms) {
      if (c === 0) continue;
      const body = (v && Math.abs(c) === 1 ? '' : f(Math.abs(c))) + v;
      out += out ? (c < 0 ? ` − ${body}` : ` + ${body}`) : (c < 0 ? `−${body}` : body);
    }
    return out || '0';
  };

  window.PRESETS = [
    {
      id: 'linear', group: 'Polynomial', name: 'Linear', expr: 'ax+b',
      params: { a: [-5, 5, 1], b: [-10, 10, 2] },
      info: ({ a, b }) => ({
        formula: `y = ${poly([[a, 'x'], [b, '']])}`,
        notes: [
          `<b>Slope</b> a = ${f(a)} → when x grows by 1, y ${a >= 0 ? 'increases' : 'decreases'} by ${f(Math.abs(a))}`,
          `<b>y-intercept</b> (0, ${f(b)})`,
          a !== 0 ? `<b>x-intercept</b> (${f(-b / a)}, 0)` : 'Slope 0 gives a line parallel to the x-axis',
          a > 0 ? 'The line rises to the right' : a < 0 ? 'The line falls to the right' : '',
        ],
      }),
    },
    {
      id: 'quad-vertex', group: 'Polynomial', name: 'Quadratic (vertex form)', expr: 'a(x-p)^2+q',
      params: { a: [-3, 3, 1], p: [-6, 6, 1], q: [-6, 6, -2] },
      info: ({ a, p, q }) => ({
        formula: `y = ${a === 0 ? '' : co(a) + sq(p)} ${a === 0 ? f(q) : sgn(q)}`,
        notes: [
          `<b>Vertex</b> (${f(p)}, ${f(q)})`,
          `<b>Axis of symmetry</b> x = ${f(p)}`,
          a > 0 ? `<b>a > 0</b> → opens upward (minimum ${f(q)})` : a < 0 ? `<b>a < 0</b> → opens downward (maximum ${f(q)})` : 'With a = 0 it is not a quadratic',
          `The larger |a|, the narrower the parabola (|a| = ${f(Math.abs(a))})`,
          `The graph of y = ${co(a)}x² shifted ${f(p)} along x and ${f(q)} along y`,
        ],
        lines: [{ type: 'v', v: p, label: `x = ${f(p)}` }],
      }),
    },
    {
      id: 'quad-general', group: 'Polynomial', name: 'Quadratic (standard form)', expr: 'ax^2+bx+c',
      params: { a: [-3, 3, 1], b: [-8, 8, -2], c: [-8, 8, -3] },
      info: ({ a, b, c }) => {
        const D = b * b - 4 * a * c;
        const notes = [`<b>Discriminant</b> D = b² − 4ac = ${f(D)}`];
        if (a === 0) notes.push('With a = 0 it becomes a linear function');
        else {
          notes.push(D > 0 ? 'D > 0 → meets the x-axis at <b>two points</b>' : D === 0 ? 'D = 0 → <b>touches</b> the x-axis' : 'D < 0 → <b>does not meet</b> the x-axis');
          const p = -b / (2 * a), q = c - (b * b) / (4 * a);
          notes.push(`<b>Vertex</b> (${f(p)}, ${f(q)}) — completing the square gives y = ${co(a)}${sq(p)} ${sgn(q)}`);
          notes.push(`<b>y-intercept</b> (0, ${f(c)})`);
          return { formula: `y = ${poly([[a, 'x²'], [b, 'x'], [c, '']])}`, notes, lines: [{ type: 'v', v: p, label: `x = ${f(p)}` }] };
        }
        return { formula: `y = ${poly([[a, 'x²'], [b, 'x'], [c, '']])}`, notes };
      },
    },
    {
      id: 'abs', group: 'Absolute value, rational & roots', name: 'Absolute value', expr: 'a*abs(x-p)+q',
      params: { a: [-3, 3, 1], p: [-6, 6, 0], q: [-6, 6, 0] },
      info: ({ a, p, q }) => ({
        formula: `y = ${co(a)}|${xm(p)}| ${sgn(q)}`,
        notes: [
          `<b>Corner</b> (${f(p)}, ${f(q)})`,
          `A V shape, symmetric about x = ${f(p)}`,
          a > 0 ? `V opens upward (minimum ${f(q)})` : a < 0 ? `Λ opens downward (maximum ${f(q)})` : '',
        ],
        lines: [{ type: 'v', v: p }],
      }),
    },
    {
      id: 'cubic', group: 'Polynomial', name: 'Cubic', expr: 'ax^3+bx^2+cx+d',
      params: { a: [-2, 2, 1], b: [-5, 5, 0], c: [-8, 8, -3], d: [-6, 6, 0] },
      info: ({ a, b, c, d }) => {
        // f'(x) = 3ax² + 2bx + c 의 판별식
        const D = 4 * b * b - 12 * a * c;
        return {
          formula: `y = ${poly([[a, 'x³'], [b, 'x²'], [c, 'x'], [d, '']])}`,
          notes: [
            `<b>Derivative</b> y' = ${poly([[3 * a, 'x²'], [2 * b, 'x'], [c, '']])}`,
            a === 0 ? 'With a = 0 it is not a cubic'
              : D > 0 ? "Discriminant of y' = 0 is positive → <b>a local max and a local min</b>" : "Discriminant of y' = 0 is ≤ 0 → no extrema, <b>always " + (a > 0 ? 'increasing' : 'decreasing') + '</b>',
            'Turn on “Show tangent line” and hover over a turning point: the slope is 0 there',
          ],
        };
      },
    },
    {
      id: 'rational', group: 'Absolute value, rational & roots', name: 'Rational', expr: 'k/(x-p)+q',
      params: { k: [-6, 6, 2], p: [-6, 6, 1], q: [-6, 6, 1] },
      info: ({ k, p, q }) => ({
        formula: `y = ${f(k)} / (${xm(p)}) ${sgn(q)}`,
        notes: [
          `<b>Asymptotes</b> x = ${f(p)}, y = ${f(q)}`,
          `<b>Domain</b> all reals except x = ${f(p)} / <b>Range</b> all reals except y = ${f(q)}`,
          k > 0 ? 'k > 0 → branches in quadrants I and III (relative to the asymptotes)' : k < 0 ? 'k < 0 → branches in quadrants II and IV (relative to the asymptotes)' : 'With k = 0 it becomes a line',
          `Symmetric about the point (${f(p)}, ${f(q)})`,
        ],
        lines: k === 0 ? [] : [{ type: 'v', v: p, label: `x = ${f(p)}` }, { type: 'h', v: q, label: `y = ${f(q)}` }],
      }),
    },
    {
      id: 'radical', group: 'Absolute value, rational & roots', name: 'Square root', expr: 'a*sqrt(x-p)+q',
      params: { a: [-3, 3, 1], p: [-6, 6, -2], q: [-6, 6, 0] },
      info: ({ a, p, q }) => ({
        formula: `y = ${co(a)}√(${xm(p)}) ${sgn(q)}`,
        notes: [
          `<b>Starting point</b> (${f(p)}, ${f(q)})`,
          `<b>Domain</b> x ≥ ${f(p)}`,
          `<b>Range</b> ${a >= 0 ? `y ≥ ${f(q)}` : `y ≤ ${f(q)}`}`,
          'Not defined (over the reals) where the expression under the root is negative',
        ],
      }),
    },
    {
      id: 'exp', group: 'Exponential, log & trig', name: 'Exponential', expr: 'a^x',
      params: { a: [0.1, 5, 2] },
      info: ({ a }) => ({
        formula: `y = ${f(a)}ˣ`,
        notes: [
          a > 1 ? '<b>a > 1</b> → y grows as x grows (increasing)' : a < 1 ? '<b>0 < a < 1</b> → y shrinks as x grows (decreasing)' : 'a = 1 gives y = 1 (constant)',
          'Always passes through <b>(0, 1)</b>',
          '<b>Asymptote</b> y = 0 (the x-axis)',
          'Range: all positive reals → y > 0',
        ],
        lines: [{ type: 'h', v: 0, label: 'y = 0' }],
      }),
    },
    {
      id: 'log', group: 'Exponential, log & trig', name: 'Logarithmic', expr: 'ln(x)/ln(a)',
      params: { a: [0.1, 5, 2] },
      info: ({ a }) => ({
        formula: `y = log<sub>${f(a)}</sub> x`,
        notes: [
          `The <b>inverse</b> of y = ${f(a)}ˣ → symmetric about the line y = x`,
          a > 1 ? '<b>a > 1</b> → increasing' : a < 1 ? '<b>0 < a < 1</b> → decreasing' : 'a = 1 cannot be a base',
          'Always passes through <b>(1, 0)</b>',
          '<b>Asymptote</b> x = 0 (the y-axis); domain x > 0',
          'Tip: add the functions <code>a^x</code> and <code>x</code> to compare',
        ],
        lines: [{ type: 'v', v: 0, label: 'x = 0' }],
      }),
    },
    {
      id: 'trig', group: 'Exponential, log & trig', name: 'Trigonometric', expr: 'a*sin(b(x-c))+d',
      params: { a: [-4, 4, 1], b: [0.2, 4, 1], c: [-3.2, 3.2, 0], d: [-4, 4, 0] },
      info: ({ a, b, c, d }) => ({
        formula: `y = ${co(a)} sin(${b === 1 ? xm(c) : c === 0 ? co(b) + 'x' : `${co(b)}(${xm(c)})`}) ${sgn(d)}`,
        notes: [
          `<b>Amplitude</b> |a| = ${f(Math.abs(a))} → max ${f(Math.abs(a) + d)}, min ${f(-Math.abs(a) + d)}`,
          `<b>Period</b> 2π / |b| = ${f((2 * Math.PI) / Math.abs(b))}`,
          `Shifted ${f(c)} along x and ${f(d)} along y`,
          'Try replacing sin with cos or tan',
        ],
        lines: [{ type: 'h', v: d }],
      }),
    },
  ];
})();
