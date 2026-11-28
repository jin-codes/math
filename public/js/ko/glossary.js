// 한국어판 전용: 헷갈리는 영어 수학 용어 총정리 (검색, 분야 필터, 맞혀보기 모드)
(function () {
  // en: 영어, ko: 우리말, d: 뜻, ex: 예시, trap: 헷갈리는 포인트
  const TERMS = [
    // ---------------- 수와 연산
    { c: '수와 연산', en: 'sum', ko: '합', d: '더한 결과', ex: 'The sum of 3 and 5 is 8.' },
    { c: '수와 연산', en: 'difference', ko: '차', d: '뺀 결과', ex: 'The difference of 9 and 4 is 5.', trap: '“차이”라서 늘 큰 수 − 작은 수일 것 같지만, 문장 순서대로 빼요: “the difference of a and b” = a − b' },
    { c: '수와 연산', en: 'product', ko: '곱', d: '곱한 결과', ex: 'The product of 4 and 6 is 24.', trap: '“제품”이 아니에요. 문제에 product가 나오면 곱셈' },
    { c: '수와 연산', en: 'quotient', ko: '몫', d: '나눈 결과', ex: 'The quotient of 20 and 4 is 5.' },
    { c: '수와 연산', en: 'remainder', ko: '나머지', d: '나누고 남은 수', ex: '17 ÷ 5 = 3, remainder 2' },
    { c: '수와 연산', en: 'factor', ko: '약수 / 인수', d: '나누어떨어지게 하는 수. 동사로는 “인수분해하다”', ex: 'Factors of 12: 1, 2, 3, 4, 6, 12', trap: 'factor ↔ multiple 반대 개념! 3은 12의 factor, 12는 3의 multiple' },
    { c: '수와 연산', en: 'multiple', ko: '배수', d: '어떤 수에 정수를 곱한 수', ex: 'Multiples of 4: 4, 8, 12, …', trap: '“multiple choice”의 multiple(여러 개)과 같은 단어지만, 수학에서는 배수' },
    { c: '수와 연산', en: 'prime number', ko: '소수(素數)', d: '1과 자기 자신만을 약수로 갖는 1보다 큰 자연수', ex: '2, 3, 5, 7, 11, …', trap: '소수점(decimal)의 “소수”와 다른 말! 0.5는 decimal, 7은 prime' },
    { c: '수와 연산', en: 'integer', ko: '정수', d: '…, −2, −1, 0, 1, 2, …', ex: '−3 is an integer; 2.5 is not.', trap: '음수와 0도 포함. “positive integer”라고 하면 1, 2, 3, …' },
    { c: '수와 연산', en: 'whole number', ko: '0 이상의 정수', d: '0, 1, 2, 3, …', ex: '0 is a whole number.', trap: 'natural number(자연수)는 보통 1부터, whole number는 0부터' },
    { c: '수와 연산', en: 'even / odd', ko: '짝수 / 홀수', d: '2로 나누어떨어지면 even, 아니면 odd', ex: '0 is even.', trap: '0은 짝수(even)예요' },
    { c: '수와 연산', en: 'consecutive integers', ko: '연속하는 정수', d: '1씩 차이 나는 정수들', ex: 'n, n + 1, n + 2', trap: '“consecutive even integers”는 2씩 차이: n, n + 2, n + 4' },
    { c: '수와 연산', en: 'digit', ko: '자릿수의 숫자', d: '0~9 중 하나. 수를 이루는 각 숫자', ex: '472 has three digits: 4, 7, 2.', trap: 'number(수)와 구별: 472는 number, 4·7·2는 digit' },
    { c: '수와 연산', en: 'reciprocal', ko: '역수', d: '곱해서 1이 되는 수', ex: 'The reciprocal of 2/3 is 3/2.', trap: 'opposite(반대수, 부호만 바꾼 수)와 다름: 2의 opposite는 −2, reciprocal은 1/2' },
    { c: '수와 연산', en: 'absolute value', ko: '절댓값', d: '0으로부터의 거리', ex: '|−7| = 7' },
    { c: '수와 연산', en: 'exponent / base / power', ko: '지수 / 밑 / 거듭제곱', d: 'bⁿ에서 b가 base, n이 exponent, bⁿ 전체가 power', ex: '2⁵: base 2, exponent 5', trap: '“the fifth power of 2” = 2⁵. power가 지수 자체를 가리킬 때도 있어 문맥으로 판단' },
    { c: '수와 연산', en: 'square root / radical', ko: '제곱근 / 근호', d: '√ 기호와 그 안의 식', ex: '√49 = 7', trap: 'SAT에서 √49는 7 하나(양수). x² = 49의 해는 ±7' },
    { c: '수와 연산', en: 'rational / irrational', ko: '유리수 / 무리수', d: '분수로 나타낼 수 있으면 rational', ex: '√2 and π are irrational.' },

    // ---------------- 문장 → 식 (번역 함정)
    { c: '문장 → 식', en: 'less than', ko: '~보다 작은 / ~보다 … 적은', d: '순서가 뒤집혀요', ex: '5 less than x → x − 5', trap: '“5 less than x”를 5 − x로 쓰면 틀려요! 빼는 수가 뒤로 가요' },
    { c: '문장 → 식', en: 'more than', ko: '~보다 … 많은', d: '덧셈', ex: '3 more than twice n → 2n + 3' },
    { c: '문장 → 식', en: 'is less than', ko: '~보다 작다 (부등식)', d: '“is”가 붙으면 부등호', ex: 'x is less than 5 → x < 5', trap: '“5 less than x”(식: x − 5) vs “x is less than 5”(부등식: x < 5)' },
    { c: '문장 → 식', en: 'at least', ko: '적어도, 최소', d: '이상 (≥)', ex: 'at least 10 → x ≥ 10', trap: '“least”라서 ≤로 착각하기 쉬워요. 최소 10이면 10 이상' },
    { c: '문장 → 식', en: 'at most', ko: '많아야, 최대', d: '이하 (≤)', ex: 'at most 10 → x ≤ 10' },
    { c: '문장 → 식', en: 'no more than', ko: '~를 넘지 않는', d: '이하 (≤)', ex: 'no more than 8 hours → h ≤ 8' },
    { c: '문장 → 식', en: 'no less than', ko: '~보다 적지 않은', d: '이상 (≥)', ex: 'no less than 20 → x ≥ 20' },
    { c: '문장 → 식', en: 'exceeds', ko: '초과하다', d: '보다 크다 (>)', ex: 'x exceeds 7 → x > 7', trap: '같으면 안 돼요: exceeds는 >, “at least”는 ≥' },
    { c: '문장 → 식', en: 'times as many as', ko: '~의 몇 배', d: '곱셈. 어느 쪽에 곱할지 주의', ex: 'Ann has 3 times as many books as Ben → A = 3B', trap: 'A = 3B를 3A = B로 거꾸로 쓰는 실수가 아주 흔해요. 숫자를 넣어 확인!' },
    { c: '문장 → 식', en: 'of', ko: '~의 (곱하기)', d: '분수·퍼센트 뒤의 of는 곱셈', ex: '20% of 50 → 0.2 × 50' },
    { c: '문장 → 식', en: 'is', ko: '~이다 (등호)', d: '문장의 is는 보통 =', ex: 'Twice a number is 14 → 2n = 14' },
    { c: '문장 → 식', en: 'per', ko: '~당', d: '나눗셈 / 비율', ex: '60 miles per hour → 60 mi/h' },
    { c: '문장 → 식', en: 'percent increase', ko: '증가율', d: '(새 값 − 원래 값) / 원래 값 × 100', ex: '50 → 60 is a 20% increase.', trap: '분모는 “원래 값”. 60 → 50은 20%가 아니라 약 16.7% 감소' },
    { c: '문장 → 식', en: 'the quantity', ko: '(괄호로 묶은) 식', d: '말로 괄호를 표현', ex: 'twice the quantity x plus 3 → 2(x + 3)', trap: '“twice x plus 3”은 2x + 3, “twice the quantity x plus 3”은 2(x + 3)' },
    { c: '문장 → 식', en: 'twice / triple / half', ko: '2배 / 3배 / 절반', d: '곱셈', ex: 'half of y → y/2' },

    // ---------------- 대수
    { c: '대수', en: 'expression', ko: '식 (등호 없는)', d: '등호가 없는 식', ex: '3x + 2', trap: 'equation(방정식)은 등호가 있어요: 3x + 2 = 8' },
    { c: '대수', en: 'equation', ko: '방정식, 등식', d: '등호(=)가 있는 식', ex: '3x + 2 = 8' },
    { c: '대수', en: 'term', ko: '항', d: '+, −로 나뉘는 각 부분', ex: '3x² − 5x + 2 has three terms.', trap: '“terms”는 기간·조건이라는 뜻도 있지만 식에서는 항' },
    { c: '대수', en: 'coefficient', ko: '계수', d: '문자 앞에 곱해진 수', ex: 'In −5x, the coefficient is −5.', trap: '부호까지 포함! −5x의 계수는 5가 아니라 −5' },
    { c: '대수', en: 'constant', ko: '상수(항)', d: '문자가 없는 수', ex: 'In 2x + 7, the constant is 7.' },
    { c: '대수', en: 'like terms', ko: '동류항', d: '문자와 차수가 같은 항', ex: '3x and −8x are like terms.' },
    { c: '대수', en: 'evaluate', ko: '값을 구하다', d: '주어진 값을 대입해 계산', ex: 'Evaluate 2x + 1 for x = 3 → 7', trap: 'solve(해를 구하다)와 다름. evaluate는 x 값이 이미 주어져요' },
    { c: '대수', en: 'simplify', ko: '간단히 하다', d: '동류항 정리 등으로 식을 짧게', ex: '2x + 3x → 5x' },
    { c: '대수', en: 'solve', ko: '풀다, 해를 구하다', d: '식을 참으로 만드는 값을 찾기', ex: 'Solve 2x = 10 → x = 5' },
    { c: '대수', en: 'expand / distribute', ko: '전개하다 / 분배하다', d: '괄호를 풀기', ex: '3(x + 2) → 3x + 6' },
    { c: '대수', en: 'solution / root / zero / x-intercept', ko: '해 / 근 / 영점 / x절편', d: '모두 비슷한 대상을 가리켜요', ex: 'x² − 4 = 0: solutions/roots ±2, zeros of f(x) = x² − 4 are ±2, x-intercepts (±2, 0)', trap: 'x-intercept는 점 (2, 0)으로, root·zero는 수 2로 답하는 경우가 많아요' },
    { c: '대수', en: 'no solution / infinitely many solutions', ko: '해가 없음 / 해가 무수히 많음', d: '연립방정식: 평행 / 일치', ex: 'x + y = 2 and x + y = 5 → no solution' },
    { c: '대수', en: 'inequality', ko: '부등식', d: '<, >, ≤, ≥ 가 있는 식', ex: '2x − 1 > 5', trap: '음수를 곱하거나 나누면 부등호 방향이 바뀌어요' },
    { c: '대수', en: 'proportional', ko: '비례하는', d: 'y = kx 꼴 (원점을 지나는 직선)', ex: 'y is proportional to x.', trap: 'y = 2x + 3은 linear지만 proportional은 아니에요 (원점을 안 지남)' },

    // ---------------- 함수
    { c: '함수', en: 'domain', ko: '정의역', d: '넣을 수 있는 x(입력) 값 전체', ex: 'f(x) = √x has domain x ≥ 0.' },
    { c: '함수', en: 'range (function)', ko: '치역', d: '나올 수 있는 y(출력) 값 전체', ex: 'f(x) = x² has range y ≥ 0.', trap: '통계의 range(범위 = 최댓값 − 최솟값)와 같은 단어! 문맥으로 구별' },
    { c: '함수', en: 'slope', ko: '기울기', d: 'y의 변화량 ÷ x의 변화량 (rise over run)', ex: 'y = 3x − 1 has slope 3.' },
    { c: '함수', en: 'rate of change', ko: '변화율', d: '단위당 변화량. 직선에서는 기울기와 같음', ex: 'The cost increases $4 per ticket.' },
    { c: '함수', en: 'y-intercept', ko: 'y절편', d: '그래프가 y축과 만나는 점 (x = 0)', ex: 'y = 2x + 5 → (0, 5)', trap: '문장제에서는 “처음 값(initial value)”을 뜻하는 경우가 많아요' },
    { c: '함수', en: 'vertex', ko: '꼭짓점', d: '포물선이 꺾여 돌아가는 점', ex: 'y = (x − 2)² + 3 → vertex (2, 3)', trap: '도형의 vertex(다각형의 꼭짓점)와 같은 단어' },
    { c: '함수', en: 'axis of symmetry', ko: '대칭축', d: '포물선을 좌우로 나누는 세로선', ex: 'x = 2' },
    { c: '함수', en: 'maximum / minimum', ko: '최댓값 / 최솟값', d: '함숫값(y) 중 가장 큰 / 작은 값', ex: 'y = −(x − 1)² + 4 has maximum 4.', trap: '“maximum value”는 y값, “where the maximum occurs”는 x값' },
    { c: '함수', en: 'increasing / decreasing', ko: '증가 / 감소', d: 'x가 커질 때 y가 커지면 increasing', ex: 'y = −2x is decreasing.' },
    { c: '함수', en: 'linear / quadratic / exponential', ko: '일차 / 이차 / 지수', d: '같은 간격마다 일정하게 더해지면 linear, 일정하게 곱해지면 exponential', ex: '5, 8, 11, 14 → linear; 3, 6, 12, 24 → exponential' },
    { c: '함수', en: 'growth / decay', ko: '증가 / 감소 (지수)', d: 'y = a·bˣ에서 b > 1이면 growth, 0 < b < 1이면 decay', ex: 'decreases by 15% each year → 0.85ˣ', trap: '15% 감소면 곱하는 수는 0.15가 아니라 0.85' },
    { c: '함수', en: 'f(x) notation', ko: '함수 표기', d: 'f(3)은 x = 3을 넣은 값', ex: 'f(x) = 2x + 1 → f(3) = 7', trap: 'f(x)는 f × x(곱셈)가 아니에요' },

    // ---------------- 도형
    { c: '도형', en: 'parallel', ko: '평행한', d: '만나지 않는, 기울기가 같은 직선', ex: 'y = 2x + 1 ∥ y = 2x − 4' },
    { c: '도형', en: 'perpendicular', ko: '수직인', d: '90°로 만나는. 기울기의 곱이 −1', ex: 'slopes 2 and −1/2', trap: '수직이면 기울기가 “역수의 반대 부호(negative reciprocal)”' },
    { c: '도형', en: 'acute / right / obtuse', ko: '예각 / 직각 / 둔각', d: '90° 미만 / 90° / 90° 초과', ex: 'An obtuse triangle has one angle > 90°.' },
    { c: '도형', en: 'complementary / supplementary', ko: '여각 / 보각', d: '합이 90° / 합이 180°', ex: '30° and 60° are complementary.', trap: '헷갈리면: complementary는 Corner(90°), supplementary는 Straight(180°)' },
    { c: '도형', en: 'congruent', ko: '합동인', d: '모양과 크기가 모두 같은', ex: 'congruent triangles' },
    { c: '도형', en: 'similar', ko: '닮은', d: '모양이 같고 크기는 다를 수 있는 (각이 같고 변이 비례)', ex: 'similar triangles have proportional sides', trap: '일상 영어 “similar(비슷한)”보다 엄격한 뜻이에요' },
    { c: '도형', en: 'isosceles / equilateral', ko: '이등변 / 정(삼각형)', d: '두 변이 같음 / 세 변이 같음', ex: 'equilateral triangle: all angles 60°' },
    { c: '도형', en: 'hypotenuse / legs', ko: '빗변 / 직각을 낀 두 변', d: '직각삼각형에서 가장 긴 변 / 나머지 두 변', ex: 'a² + b² = c² (c = hypotenuse)' },
    { c: '도형', en: 'radius / diameter', ko: '반지름 / 지름', d: '지름 = 반지름 × 2', ex: 'diameter 10 → radius 5', trap: '원의 넓이 πr²에는 반지름! 지름을 넣는 실수 주의' },
    { c: '도형', en: 'circumference', ko: '원의 둘레', d: '2πr', ex: 'r = 3 → 6π' },
    { c: '도형', en: 'arc / chord / sector', ko: '호 / 현 / 부채꼴', d: '원 위의 곡선 부분 / 원 위 두 점을 잇는 선분 / 두 반지름과 호로 둘러싸인 부분', ex: 'arc length = 2πr × (θ/360)' },
    { c: '도형', en: 'area / perimeter', ko: '넓이 / 둘레', d: '평면을 덮는 크기 / 테두리 길이', ex: '3 × 4 rectangle: area 12, perimeter 14' },
    { c: '도형', en: 'volume / surface area', ko: '부피 / 겉넓이', d: '입체 안의 공간 / 겉면 넓이의 합', ex: 'cube of side 2: volume 8, surface area 24' },
    { c: '도형', en: 'tangent', ko: '접선 / 탄젠트', d: '원에 한 점에서 닿는 직선, 또는 삼각비 tan', ex: 'A tangent line is perpendicular to the radius.', trap: '같은 단어가 두 뜻! 도형 문제면 접선, 삼각비면 tan' },
    { c: '도형', en: 'radian', ko: '라디안', d: '각의 단위. π radians = 180°', ex: '90° = π/2 radians' },
    { c: '도형', en: 'bisect / midpoint', ko: '이등분하다 / 중점', d: '반으로 나누다 / 선분의 가운데 점', ex: 'midpoint of (0, 0) and (4, 6) is (2, 3)' },

    // ---------------- 통계·확률
    { c: '통계·확률', en: 'mean (average)', ko: '평균', d: '합 ÷ 개수', ex: '2, 4, 9 → mean 5' },
    { c: '통계·확률', en: 'median', ko: '중앙값', d: '크기순으로 늘어놓았을 때 가운데 값', ex: '1, 3, 8, 10 → median 5.5', trap: '반드시 크기순으로 정렬한 뒤! 개수가 짝수면 가운데 두 값의 평균' },
    { c: '통계·확률', en: 'mode', ko: '최빈값', d: '가장 자주 나오는 값', ex: '2, 3, 3, 7 → mode 3' },
    { c: '통계·확률', en: 'range (data)', ko: '범위', d: '최댓값 − 최솟값', ex: '4, 9, 15 → range 11', trap: '함수의 range(치역)와 같은 단어!' },
    { c: '통계·확률', en: 'standard deviation', ko: '표준편차', d: '자료가 평균에서 얼마나 흩어져 있는지', ex: 'Values close together → small SD', trap: 'SAT는 보통 계산 대신 “어느 쪽이 더 퍼져 있나”를 물어요' },
    { c: '통계·확률', en: 'outlier', ko: '이상값', d: '다른 값들과 동떨어진 값', ex: 'Removing a large outlier lowers the mean.', trap: '이상값은 mean을 크게 바꾸지만 median은 거의 안 바꿔요' },
    { c: '통계·확률', en: 'sample / population', ko: '표본 / 모집단', d: '조사한 일부 / 전체 대상', ex: 'Survey 200 of 5,000 students.' },
    { c: '통계·확률', en: 'margin of error', ko: '오차 한계', d: '추정값 ± 오차 범위', ex: '45% ± 3% → between 42% and 48%' },
    { c: '통계·확률', en: 'probability', ko: '확률', d: '원하는 경우의 수 ÷ 전체 경우의 수', ex: 'P(heads) = 1/2' },
    { c: '통계·확률', en: 'at random', ko: '무작위로', d: '모든 대상이 뽑힐 가능성이 같게', ex: 'chosen at random from the class' },
    { c: '통계·확률', en: 'scatterplot / line of best fit', ko: '산점도 / 최적선(추세선)', d: '점으로 나타낸 자료 / 그 경향을 가장 잘 나타내는 직선', ex: 'The slope of the line of best fit is the predicted change per unit.' },
    { c: '통계·확률', en: 'positive / negative correlation', ko: '양 / 음의 상관관계', d: '같이 커지면 positive, 하나가 커질 때 다른 것이 작아지면 negative', ex: 'Hours studied vs. score: positive', trap: '상관관계(correlation)는 인과관계(causation)가 아니에요' },
  ];

  const $ = (s) => document.querySelector(s);
  const cats = ['전체', ...new Set(TERMS.map((t) => t.c))];
  const st = { cat: '전체', q: '', trapsOnly: false, quiz: false, revealed: new Set() };

  const norm = (s) => s.toLowerCase().replace(/\s+/g, ' ');
  function matches(t) {
    if (st.cat !== '전체' && t.c !== st.cat) return false;
    if (st.trapsOnly && !t.trap) return false;
    if (!st.q) return true;
    const q = norm(st.q);
    return [t.en, t.ko, t.d, t.ex, t.trap || ''].some((f) => norm(f).includes(q));
  }

  function renderFilters() {
    const box = $('#gl-cats');
    box.innerHTML = '';
    for (const c of cats) {
      const b = document.createElement('button');
      const n = c === '전체' ? TERMS.length : TERMS.filter((t) => t.c === c).length;
      b.className = 'chip' + (st.cat === c ? ' active' : '');
      b.textContent = `${c} ${n}`;
      b.addEventListener('click', () => { st.cat = c; renderFilters(); renderCards(); });
      box.append(b);
    }
  }

  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  function renderCards() {
    const list = TERMS.filter(matches);
    const box = $('#gl-cards');
    $('#gl-count').textContent = `${list.length}개 용어`;
    if (!list.length) { box.innerHTML = '<p class="hint">찾는 용어가 없어요. 다른 말로 검색해 보세요.</p>'; return; }
    box.innerHTML = list.map((t) => {
      const i = TERMS.indexOf(t);
      const hidden = st.quiz && !st.revealed.has(i);
      return `<article class="gl-card${hidden ? ' hidden-ans' : ''}" data-i="${i}">
        <div class="gl-top"><h3>${esc(t.en)}</h3><span class="gl-cat">${t.c}</span></div>
        ${hidden ? '<p class="gl-tap">눌러서 뜻 보기</p>' : `
          <div class="gl-ko">${esc(t.ko)}</div>
          <p class="gl-d">${esc(t.d)}</p>
          <p class="gl-ex">${esc(t.ex)}</p>
          ${t.trap ? `<p class="gl-trap"><b>헷갈림 주의</b> ${esc(t.trap)}</p>` : ''}`}
      </article>`;
    }).join('');
  }

  $('#gl-cards').addEventListener('click', (e) => {
    const card = e.target.closest('.gl-card');
    if (!card || !st.quiz) return;
    const i = +card.dataset.i;
    st.revealed.has(i) ? st.revealed.delete(i) : st.revealed.add(i);
    renderCards();
  });
  $('#gl-search').addEventListener('input', (e) => { st.q = e.target.value.trim(); renderCards(); });
  $('#gl-traps').addEventListener('change', (e) => { st.trapsOnly = e.target.checked; renderCards(); });
  $('#gl-quiz').addEventListener('change', (e) => { st.quiz = e.target.checked; st.revealed.clear(); renderCards(); });

  $('#gl-total').textContent = TERMS.length;
  $('#gl-trap-total').textContent = TERMS.filter((t) => t.trap).length;
  renderFilters();
  renderCards();
})();
