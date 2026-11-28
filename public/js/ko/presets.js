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
      id: 'linear', group: '다항함수', name: '일차함수', expr: 'ax+b',
      params: { a: [-5, 5, 1], b: [-10, 10, 2] },
      info: ({ a, b }) => ({
        formula: `y = ${poly([[a, 'x'], [b, '']])}`,
        notes: [
          `<b>기울기</b> a = ${f(a)} → x가 1 늘 때 y는 ${f(Math.abs(a))}만큼 ${a >= 0 ? '증가' : '감소'}`,
          `<b>y절편</b> (0, ${f(b)})`,
          a !== 0 ? `<b>x절편</b> (${f(-b / a)}, 0)` : '기울기가 0이면 x축과 평행한 직선',
          a > 0 ? '오른쪽 위로 향하는 직선' : a < 0 ? '오른쪽 아래로 향하는 직선' : '',
        ],
      }),
    },
    {
      id: 'quad-vertex', group: '다항함수', name: '이차함수 (표준형)', expr: 'a(x-p)^2+q',
      params: { a: [-3, 3, 1], p: [-6, 6, 1], q: [-6, 6, -2] },
      info: ({ a, p, q }) => ({
        formula: `y = ${a === 0 ? '' : co(a) + sq(p)} ${a === 0 ? f(q) : sgn(q)}`,
        notes: [
          `<b>꼭짓점</b> (${f(p)}, ${f(q)})`,
          `<b>축의 방정식</b> x = ${f(p)}`,
          a > 0 ? `<b>a > 0</b> → 아래로 볼록 (최솟값 ${f(q)})` : a < 0 ? `<b>a < 0</b> → 위로 볼록 (최댓값 ${f(q)})` : 'a = 0 이면 이차함수가 아니에요',
          `|a|가 클수록 폭이 좁아져요 (|a| = ${f(Math.abs(a))})`,
          `y = ${co(a)}x² 의 그래프를 x축으로 ${f(p)}, y축으로 ${f(q)}만큼 평행이동`,
        ],
        lines: [{ type: 'v', v: p, label: `x = ${f(p)}` }],
      }),
    },
    {
      id: 'quad-general', group: '다항함수', name: '이차함수 (일반형)', expr: 'ax^2+bx+c',
      params: { a: [-3, 3, 1], b: [-8, 8, -2], c: [-8, 8, -3] },
      info: ({ a, b, c }) => {
        const D = b * b - 4 * a * c;
        const notes = [`<b>판별식</b> D = b² − 4ac = ${f(D)}`];
        if (a === 0) notes.push('a = 0 이면 일차함수가 돼요');
        else {
          notes.push(D > 0 ? 'D > 0 → x축과 <b>두 점</b>에서 만남' : D === 0 ? 'D = 0 → x축에 <b>접함</b>' : 'D < 0 → x축과 <b>만나지 않음</b>');
          const p = -b / (2 * a), q = c - (b * b) / (4 * a);
          notes.push(`<b>꼭짓점</b> (${f(p)}, ${f(q)}) — 완전제곱식으로 바꾸면 y = ${co(a)}${sq(p)} ${sgn(q)}`);
          notes.push(`<b>y절편</b> (0, ${f(c)})`);
          return { formula: `y = ${poly([[a, 'x²'], [b, 'x'], [c, '']])}`, notes, lines: [{ type: 'v', v: p, label: `x = ${f(p)}` }] };
        }
        return { formula: `y = ${poly([[a, 'x²'], [b, 'x'], [c, '']])}`, notes };
      },
    },
    {
      id: 'abs', group: '절댓값·유리·무리함수', name: '절댓값 함수', expr: 'a*abs(x-p)+q',
      params: { a: [-3, 3, 1], p: [-6, 6, 0], q: [-6, 6, 0] },
      info: ({ a, p, q }) => ({
        formula: `y = ${co(a)}|${xm(p)}| ${sgn(q)}`,
        notes: [
          `<b>꺾이는 점</b> (${f(p)}, ${f(q)})`,
          `x = ${f(p)} 를 기준으로 좌우 대칭인 V자 모양`,
          a > 0 ? `아래로 꺾인 V (최솟값 ${f(q)})` : a < 0 ? `위로 꺾인 Λ (최댓값 ${f(q)})` : '',
        ],
        lines: [{ type: 'v', v: p }],
      }),
    },
    {
      id: 'cubic', group: '다항함수', name: '삼차함수', expr: 'ax^3+bx^2+cx+d',
      params: { a: [-2, 2, 1], b: [-5, 5, 0], c: [-8, 8, -3], d: [-6, 6, 0] },
      info: ({ a, b, c, d }) => {
        // f'(x) = 3ax² + 2bx + c 의 판별식
        const D = 4 * b * b - 12 * a * c;
        return {
          formula: `y = ${poly([[a, 'x³'], [b, 'x²'], [c, 'x'], [d, '']])}`,
          notes: [
            `<b>도함수</b> y' = ${poly([[3 * a, 'x²'], [2 * b, 'x'], [c, '']])}`,
            a === 0 ? 'a = 0 이면 삼차함수가 아니에요'
              : D > 0 ? "y' = 0 의 판별식 > 0 → <b>극대·극소가 있어요</b>" : "y' = 0 의 판별식 ≤ 0 → 극값 없이 <b>항상 " + (a > 0 ? '증가' : '감소') + '</b>',
            '‘접선 보기’를 켜고 극점 위에 마우스를 대면 기울기가 0인 걸 확인할 수 있어요',
          ],
        };
      },
    },
    {
      id: 'rational', group: '절댓값·유리·무리함수', name: '유리함수', expr: 'k/(x-p)+q',
      params: { k: [-6, 6, 2], p: [-6, 6, 1], q: [-6, 6, 1] },
      info: ({ k, p, q }) => ({
        formula: `y = ${f(k)} / (${xm(p)}) ${sgn(q)}`,
        notes: [
          `<b>점근선</b> x = ${f(p)}, y = ${f(q)}`,
          `<b>정의역</b> x ≠ ${f(p)}인 실수 전체 / <b>치역</b> y ≠ ${f(q)}인 실수 전체`,
          k > 0 ? 'k > 0 → 그래프가 제1·3사분면 쪽(점근선 기준)' : k < 0 ? 'k < 0 → 그래프가 제2·4사분면 쪽(점근선 기준)' : 'k = 0 이면 직선이 돼요',
          `점 (${f(p)}, ${f(q)})에 대해 대칭`,
        ],
        lines: k === 0 ? [] : [{ type: 'v', v: p, label: `x = ${f(p)}` }, { type: 'h', v: q, label: `y = ${f(q)}` }],
      }),
    },
    {
      id: 'radical', group: '절댓값·유리·무리함수', name: '무리함수', expr: 'a*sqrt(x-p)+q',
      params: { a: [-3, 3, 1], p: [-6, 6, -2], q: [-6, 6, 0] },
      info: ({ a, p, q }) => ({
        formula: `y = ${co(a)}√(${xm(p)}) ${sgn(q)}`,
        notes: [
          `<b>시작점</b> (${f(p)}, ${f(q)})`,
          `<b>정의역</b> x ≥ ${f(p)}`,
          `<b>치역</b> ${a >= 0 ? `y ≥ ${f(q)}` : `y ≤ ${f(q)}`}`,
          '근호 안이 음수가 되면 실수 범위에서 정의되지 않아요',
        ],
      }),
    },
    {
      id: 'exp', group: '지수·로그·삼각함수', name: '지수함수', expr: 'a^x',
      params: { a: [0.1, 5, 2] },
      info: ({ a }) => ({
        formula: `y = ${f(a)}ˣ`,
        notes: [
          a > 1 ? '<b>a > 1</b> → x가 커지면 y도 커짐 (증가함수)' : a < 1 ? '<b>0 < a < 1</b> → x가 커지면 y는 작아짐 (감소함수)' : 'a = 1 이면 y = 1 (상수함수)',
          '항상 점 <b>(0, 1)</b>을 지나요',
          '<b>점근선</b> y = 0 (x축)',
          '치역은 양의 실수 전체 → y > 0',
        ],
        lines: [{ type: 'h', v: 0, label: 'y = 0' }],
      }),
    },
    {
      id: 'log', group: '지수·로그·삼각함수', name: '로그함수', expr: 'ln(x)/ln(a)',
      params: { a: [0.1, 5, 2] },
      info: ({ a }) => ({
        formula: `y = log<sub>${f(a)}</sub> x`,
        notes: [
          `y = ${f(a)}ˣ 의 <b>역함수</b> → 직선 y = x 에 대해 대칭`,
          a > 1 ? '<b>a > 1</b> → 증가함수' : a < 1 ? '<b>0 < a < 1</b> → 감소함수' : 'a = 1 은 밑이 될 수 없어요',
          '항상 점 <b>(1, 0)</b>을 지나요',
          '<b>점근선</b> x = 0 (y축), 정의역 x > 0',
          '팁: 함수 추가로 <code>a^x</code> 와 <code>x</code> 를 같이 그려 보세요',
        ],
        lines: [{ type: 'v', v: 0, label: 'x = 0' }],
      }),
    },
    {
      id: 'trig', group: '지수·로그·삼각함수', name: '삼각함수', expr: 'a*sin(b(x-c))+d',
      params: { a: [-4, 4, 1], b: [0.2, 4, 1], c: [-3.2, 3.2, 0], d: [-4, 4, 0] },
      info: ({ a, b, c, d }) => ({
        formula: `y = ${co(a)} sin(${b === 1 ? xm(c) : c === 0 ? co(b) + 'x' : `${co(b)}(${xm(c)})`}) ${sgn(d)}`,
        notes: [
          `<b>진폭</b> |a| = ${f(Math.abs(a))} → 최댓값 ${f(Math.abs(a) + d)}, 최솟값 ${f(-Math.abs(a) + d)}`,
          `<b>주기</b> 2π / |b| = ${f((2 * Math.PI) / Math.abs(b))}`,
          `x축 방향으로 ${f(c)}, y축 방향으로 ${f(d)}만큼 평행이동`,
          'sin을 cos, tan으로 바꿔서도 그려 보세요',
        ],
        lines: [{ type: 'h', v: d }],
      }),
    },
  ];
})();
