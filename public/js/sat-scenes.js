// SAT 요령 예제: 문제, 풀이 단계, 답, 처음에 넣어 둘 식 줄
(function () {
  window.SAT_TRICKS = [
    {
      id: 'equation', group: 'Solving', name: 'Solve an equation by graphing',
      problem: 'What is the positive solution to <span class="m">2x + 3 = x²</span>?',
      steps: [
        'Type the whole equation on one line, exactly as written. Each side is drawn as its own graph.',
        'The solutions are where the two graphs cross. <b>Click</b> a crossing point to see its coordinates.',
        'Only the <b>x</b>-coordinate matters: that is the value of x that makes both sides equal.',
      ],
      answer: '<span class="m">x = 3</span> (the other solution is x = −1)',
      rows: ['2x + 3 = x^2'],
      view: { cx: 1, cy: 4, scale: 40 },
    },
    {
      id: 'system', group: 'Solving', name: 'Systems of equations',
      problem: 'If <span class="m">3x + 2y = 12</span> and <span class="m">y = x − 4</span>, what is <span class="m">x + y</span>?',
      steps: [
        'Type each equation on its own line. You do <b>not</b> need to solve for y first.',
        'Click the intersection point to read (x, y).',
        'Then compute what the question asks for: here x + y.',
      ],
      answer: 'The lines meet at (4, 0), so <span class="m">x + y = 4</span>',
      rows: ['3x + 2y = 12', 'y = x - 4'],
      view: { cx: 2, cy: 1, scale: 40 },
    },
    {
      id: 'vertex', group: 'Functions', name: 'Maximum or minimum value',
      problem: '<span class="m">f(x) = −2x² + 8x + 3</span>. What is the maximum value of f?',
      steps: [
        'Type the function as given, including <span class="m">f(x) =</span>.',
        'Click the top of the parabola (the vertex).',
        'The maximum <b>value</b> is the y-coordinate. The x-coordinate is <i>where</i> it happens.',
      ],
      answer: 'Vertex (2, 11), so the maximum value is <span class="m">11</span>',
      rows: ['f(x) = -2x^2 + 8x + 3'],
      view: { cx: 2, cy: 5, scale: 32 },
    },
    {
      id: 'slider', group: 'Functions', name: 'Find a constant with a slider',
      problem: 'The line <span class="m">y = kx + 3</span> passes through the point <span class="m">(2, 11)</span>. What is k?',
      steps: [
        'Type the equation with the unknown letter. Any letter other than x and y becomes a <b>slider</b>.',
        'Plot the given point on its own line: <span class="m">(2, 11)</span>.',
        'Drag the slider until the line goes through the point, then read k.',
      ],
      answer: '<span class="m">k = 4</span>',
      rows: ['y = kx + 3', '(2, 11)'],
      params: { k: { value: 1, min: -10, max: 10, step: 0.5 } },
      view: { cx: 2, cy: 5, scale: 36 },
    },
    {
      id: 'one-solution', group: 'Functions', name: 'Number of solutions',
      problem: 'For what value of c does <span class="m">x² − 6x + c = 0</span> have exactly one real solution?',
      steps: [
        'Graph the left side as <span class="m">y = x² − 6x + c</span>. Real solutions are where it meets the x-axis.',
        'Drag the c slider: two crossings → touching → no crossing.',
        'Exactly one solution is the moment the parabola just <b>touches</b> the x-axis.',
      ],
      answer: '<span class="m">c = 9</span> (then x² − 6x + 9 = (x − 3)²)',
      rows: ['y = x^2 - 6x + c'],
      params: { c: { value: 2, min: -5, max: 15, step: 0.5 } },
      view: { cx: 3, cy: 0, scale: 36 },
    },
    {
      id: 'inequalities', group: 'Inequalities', name: 'Systems of inequalities',
      problem: 'Which point satisfies both <span class="m">y > 2x − 1</span> and <span class="m">y ≤ −x + 5</span>?<br>(A) (0, −2) &nbsp; (B) (3, 1) &nbsp; (C) (1, 3) &nbsp; (D) (−1, 7)',
      steps: [
        'Type each inequality on its own line. Each one shades its region. A dashed edge means the edge is not included (&lt; or &gt;).',
        'The answer must be in the region where the shadings <b>overlap</b>.',
        'Plot the answer choices as points and see which one sits in the overlap.',
      ],
      answer: '<b>(C) (1, 3)</b>',
      rows: ['y > 2x - 1', 'y <= -x + 5', '(0, -2)', '(3, 1)', '(1, 3)', '(-1, 7)'],
      view: { cx: 1, cy: 2, scale: 40 },
    },
    {
      id: 'circle', group: 'Circles', name: 'Circle: center and radius',
      problem: 'A circle has equation <span class="m">x² + y² − 6x + 4y = 12</span>. What is its radius?',
      steps: [
        'Type the equation exactly as given. No completing the square needed.',
        'Read the center from the picture and check it by plotting a point, e.g. <span class="m">(3, −2)</span>.',
        'Count from the center to the edge of the circle along a grid line: that distance is the radius.',
      ],
      answer: 'Center (3, −2), radius <span class="m">5</span>',
      rows: ['x^2 + y^2 - 6x + 4y = 12', '(3, -2)'],
      view: { cx: 3, cy: -2, scale: 34 },
    },
    {
      id: 'regression', group: 'Data', name: 'Line of best fit from a table',
      problem: 'A plant’s height y (cm) was measured after x weeks. Using a line of best fit, estimate the height after 7 weeks.',
      steps: [
        'Enter the data in a table. Each pair appears as a point.',
        'Choose <b>Linear</b> fit: the best-fit line and its equation appear.',
        'Plug in x = 7, or hover the line at x = 7 to read y.',
      ],
      answer: 'Best fit ≈ <span class="m">y = 1.99x + 0.05</span>, so about <span class="m">14 cm</span>',
      rows: [{ table: { xs: [1, 2, 3, 4, 5], ys: [2.1, 3.9, 6.2, 7.8, 10.1], fit: 'none' } }],
      view: { cx: 4, cy: 7, scale: 40 },
    },
  ];
})();
