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
      id: 'linear', group: T('fn.polynomial', 'Polynomial'), name: T('fn.linear', 'Linear'), expr: 'ax+b',
      params: { a: [-5, 5, 1], b: [-10, 10, 2] },
      info: ({ a, b }) => ({
        formula: `y = ${poly([[a, 'x'], [b, '']])}`,
        notes: [
          T('fn.slope-a-when-x', '<b>Slope</b> a = {0} → when x grows by 1, y {1} by {2}', f(a), a >= 0 ? T('fn.increases', 'increases') : T('fn.decreases', 'decreases'), f(Math.abs(a))),
          T('fn.y-intercept-0', '<b>y-intercept</b> (0, {0})', f(b)),
          a !== 0 ? T('fn.x-intercept-0', '<b>x-intercept</b> ({0}, 0)', f(-b / a)) : T('fn.slope-0-gives-a', 'Slope 0 gives a line parallel to the x-axis'),
          a > 0 ? T('fn.the-line-rises-to', 'The line rises to the right') : a < 0 ? T('fn.the-line-falls-to', 'The line falls to the right') : '',
        ],
      }),
    },
    {
      id: 'quad-vertex', group: T('fn.polynomial', 'Polynomial'), name: T('fn.quadratic-vertex-form', 'Quadratic (vertex form)'), expr: 'a(x-p)^2+q',
      params: { a: [-3, 3, 1], p: [-6, 6, 1], q: [-6, 6, -2] },
      info: ({ a, p, q }) => ({
        formula: `y = ${a === 0 ? '' : co(a) + sq(p)} ${a === 0 ? f(q) : sgn(q)}`,
        notes: [
          T('fn.vertex', '<b>Vertex</b> ({0}, {1})', f(p), f(q)),
          T('fn.axis-of-symmetry-x', '<b>Axis of symmetry</b> x = {0}', f(p)),
          a > 0 ? T('fn.a-0-opens-upward', '<b>a > 0</b> → opens upward (minimum {0})', f(q)) : a < 0 ? T('fn.a-opens-downward-maximum', '<b>a < 0</b> → opens downward (maximum {0})', f(q)) : T('fn.with-a-0-it', 'With a = 0 it is not a quadratic'),
          T('fn.the-larger-a-the', 'The larger |a|, the narrower the parabola (|a| = {0})', f(Math.abs(a))),
          T('fn.the-graph-of-y', 'The graph of y = {0}x² shifted {1} along x and {2} along y', co(a), f(p), f(q)),
        ],
        lines: [{ type: 'v', v: p, label: `x = ${f(p)}` }],
      }),
    },
    {
      id: 'quad-general', group: T('fn.polynomial', 'Polynomial'), name: T('fn.quadratic-standard-form', 'Quadratic (standard form)'), expr: 'ax^2+bx+c',
      params: { a: [-3, 3, 1], b: [-8, 8, -2], c: [-8, 8, -3] },
      info: ({ a, b, c }) => {
        const D = b * b - 4 * a * c;
        const notes = [T('fn.discriminant-d-b-4ac', '<b>Discriminant</b> D = b² − 4ac = {0}', f(D))];
        if (a === 0) notes.push(T('fn.with-a-0-it-2', 'With a = 0 it becomes a linear function'));
        else {
          notes.push(D > 0 ? T('fn.d-0-meets-the', 'D > 0 → meets the x-axis at <b>two points</b>') : D === 0 ? T('fn.d-0-touches-the', 'D = 0 → <b>touches</b> the x-axis') : T('fn.d-does-not-meet', 'D < 0 → <b>does not meet</b> the x-axis'));
          const p = -b / (2 * a), q = c - (b * b) / (4 * a);
          notes.push(T('fn.vertex-completing-the-square', '<b>Vertex</b> ({0}, {1}) — completing the square gives y = {2}{3} {4}', f(p), f(q), co(a), sq(p), sgn(q)));
          notes.push(T('fn.y-intercept-0', '<b>y-intercept</b> (0, {0})', f(c)));
          return { formula: `y = ${poly([[a, 'x²'], [b, 'x'], [c, '']])}`, notes, lines: [{ type: 'v', v: p, label: `x = ${f(p)}` }] };
        }
        return { formula: `y = ${poly([[a, 'x²'], [b, 'x'], [c, '']])}`, notes };
      },
    },
    {
      id: 'abs', group: T('fn.absolute-value-rational-roots', 'Absolute value, rational & roots'), name: T('fn.absolute-value', 'Absolute value'), expr: 'a*abs(x-p)+q',
      params: { a: [-3, 3, 1], p: [-6, 6, 0], q: [-6, 6, 0] },
      info: ({ a, p, q }) => ({
        formula: `y = ${co(a)}|${xm(p)}| ${sgn(q)}`,
        notes: [
          T('fn.corner', '<b>Corner</b> ({0}, {1})', f(p), f(q)),
          T('fn.a-v-shape-symmetric', 'A V shape, symmetric about x = {0}', f(p)),
          a > 0 ? T('fn.v-opens-upward-minimum', 'V opens upward (minimum {0})', f(q)) : a < 0 ? T('fn.opens-downward-maximum', 'Λ opens downward (maximum {0})', f(q)) : '',
        ],
        lines: [{ type: 'v', v: p }],
      }),
    },
    {
      id: 'cubic', group: T('fn.polynomial', 'Polynomial'), name: T('fn.cubic', 'Cubic'), expr: 'ax^3+bx^2+cx+d',
      params: { a: [-2, 2, 1], b: [-5, 5, 0], c: [-8, 8, -3], d: [-6, 6, 0] },
      info: ({ a, b, c, d }) => {
        // f'(x) = 3ax² + 2bx + c 의 판별식
        const D = 4 * b * b - 12 * a * c;
        return {
          formula: `y = ${poly([[a, 'x³'], [b, 'x²'], [c, 'x'], [d, '']])}`,
          notes: [
            T('fn.derivative-y', '<b>Derivative</b> y\' = {0}', poly([[3 * a, 'x²'], [2 * b, 'x'], [c, '']])),
            a === 0 ? T('fn.with-a-0-it-3', 'With a = 0 it is not a cubic')
              : D > 0 ? T('fn.discriminant-of-y-0', 'Discriminant of y\' = 0 is positive → <b>a local max and a local min</b>') : T('fn.discriminant-of-y-0-2', 'Discriminant of y\' = 0 is ≤ 0 → no extrema, <b>always ') + (a > 0 ? T('fn.increasing', 'increasing') : T('fn.decreasing', 'decreasing')) + '</b>',
            T('fn.turn-on-show-tangent', 'Turn on “Show tangent line” and hover over a turning point: the slope is 0 there'),
          ],
        };
      },
    },
    {
      id: 'rational', group: T('fn.absolute-value-rational-roots', 'Absolute value, rational & roots'), name: T('fn.rational', 'Rational'), expr: 'k/(x-p)+q',
      params: { k: [-6, 6, 2], p: [-6, 6, 1], q: [-6, 6, 1] },
      info: ({ k, p, q }) => ({
        formula: `y = ${f(k)} / (${xm(p)}) ${sgn(q)}`,
        notes: [
          T('fn.asymptotes-x-y', '<b>Asymptotes</b> x = {0}, y = {1}', f(p), f(q)),
          T('fn.domain-all-reals-except', '<b>Domain</b> all reals except x = {0} / <b>Range</b> all reals except y = {1}', f(p), f(q)),
          k > 0 ? T('fn.k-0-branches-in', 'k > 0 → branches in quadrants I and III (relative to the asymptotes)') : k < 0 ? T('fn.k-0-branches-in-2', 'k < 0 → branches in quadrants II and IV (relative to the asymptotes)') : T('fn.with-k-0-it', 'With k = 0 it becomes a line'),
          T('fn.symmetric-about-the-point', 'Symmetric about the point ({0}, {1})', f(p), f(q)),
        ],
        lines: k === 0 ? [] : [{ type: 'v', v: p, label: `x = ${f(p)}` }, { type: 'h', v: q, label: `y = ${f(q)}` }],
      }),
    },
    {
      id: 'radical', group: T('fn.absolute-value-rational-roots', 'Absolute value, rational & roots'), name: T('fn.square-root', 'Square root'), expr: 'a*sqrt(x-p)+q',
      params: { a: [-3, 3, 1], p: [-6, 6, -2], q: [-6, 6, 0] },
      info: ({ a, p, q }) => ({
        formula: `y = ${co(a)}√(${xm(p)}) ${sgn(q)}`,
        notes: [
          T('fn.starting-point', '<b>Starting point</b> ({0}, {1})', f(p), f(q)),
          T('fn.domain-x', '<b>Domain</b> x ≥ {0}', f(p)),
          T('fn.range', '<b>Range</b> {0}', a >= 0 ? `y ≥ ${f(q)}` : `y ≤ ${f(q)}`),
          T('fn.not-defined-over-the', 'Not defined (over the reals) where the expression under the root is negative'),
        ],
      }),
    },
    {
      id: 'exp', group: T('fn.exponential-log-trig', 'Exponential, log & trig'), name: T('fn.exponential', 'Exponential'), expr: 'a^x',
      params: { a: [0.1, 5, 2] },
      info: ({ a }) => ({
        formula: `y = ${f(a)}ˣ`,
        notes: [
          a > 1 ? T('fn.a-1-y-grows', '<b>a > 1</b> → y grows as x grows (increasing)') : a < 1 ? T('fn.0-y-shrinks-as', '<b>0 < a < 1</b> → y shrinks as x grows (decreasing)') : T('fn.a-1-gives-y', 'a = 1 gives y = 1 (constant)'),
          T('fn.always-passes-through-0', 'Always passes through <b>(0, 1)</b>'),
          T('fn.asymptote-y-0-the', '<b>Asymptote</b> y = 0 (the x-axis)'),
          T('fn.range-all-positive-reals', 'Range: all positive reals → y > 0'),
        ],
        lines: [{ type: 'h', v: 0, label: 'y = 0' }],
      }),
    },
    {
      id: 'log', group: T('fn.exponential-log-trig', 'Exponential, log & trig'), name: T('fn.logarithmic', 'Logarithmic'), expr: 'ln(x)/ln(a)',
      params: { a: [0.1, 5, 2] },
      info: ({ a }) => ({
        formula: `y = log<sub>${f(a)}</sub> x`,
        notes: [
          T('fn.the-inverse-of-y', 'The <b>inverse</b> of y = {0}ˣ → symmetric about the line y = x', f(a)),
          a > 1 ? T('fn.a-1-increasing', '<b>a > 1</b> → increasing') : a < 1 ? T('fn.0-decreasing', '<b>0 < a < 1</b> → decreasing') : T('fn.a-1-cannot-be', 'a = 1 cannot be a base'),
          T('fn.always-passes-through-1', 'Always passes through <b>(1, 0)</b>'),
          T('fn.asymptote-x-0-the', '<b>Asymptote</b> x = 0 (the y-axis); domain x > 0'),
          T('fn.tip-add-the-functions', 'Tip: add the functions <code>a^x</code> and <code>x</code> to compare'),
        ],
        lines: [{ type: 'v', v: 0, label: 'x = 0' }],
      }),
    },
    {
      id: 'trig', group: T('fn.exponential-log-trig', 'Exponential, log & trig'), name: T('fn.trigonometric', 'Trigonometric'), expr: 'a*sin(b(x-c))+d',
      params: { a: [-4, 4, 1], b: [0.2, 4, 1], c: [-3.2, 3.2, 0], d: [-4, 4, 0] },
      info: ({ a, b, c, d }) => ({
        formula: `y = ${co(a)} sin(${b === 1 ? xm(c) : c === 0 ? co(b) + 'x' : `${co(b)}(${xm(c)})`}) ${sgn(d)}`,
        notes: [
          T('fn.amplitude-a-max-min', '<b>Amplitude</b> |a| = {0} → max {1}, min {2}', f(Math.abs(a)), f(Math.abs(a) + d), f(-Math.abs(a) + d)),
          T('fn.period-2-b', '<b>Period</b> 2π / |b| = {0}', f((2 * Math.PI) / Math.abs(b))),
          T('fn.shifted-along-x-and', 'Shifted {0} along x and {1} along y', f(c), f(d)),
          T('fn.try-replacing-sin-with', 'Try replacing sin with cos or tan'),
        ],
        lines: [{ type: 'h', v: d }],
      }),
    },
  ];
})();
