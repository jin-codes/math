// 수식 파서: 문자열 → 평가 함수 (eval 사용 안 함)
// 지원: + - * / ^, 괄호, 암묵적 곱셈(2x, 3(x+1), x sin(x)), 함수, 상수 pi/e, 매개변수(한 글자)
(function () {
  const FUNCS = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan,
    asin: Math.asin, acos: Math.acos, atan: Math.atan,
    sqrt: Math.sqrt, abs: Math.abs, exp: Math.exp,
    ln: Math.log, log: Math.log10, floor: Math.floor, ceil: Math.ceil,
  };
  const CONSTS = { pi: Math.PI, e: Math.E };

  function tokenize(src) {
    const s = src.replace(/\s+/g, '').replace(/π/g, 'pi').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
    const tokens = [];
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/[0-9.]/.test(c)) {
        let j = i;
        while (j < s.length && /[0-9.]/.test(s[j])) j++;
        const num = parseFloat(s.slice(i, j));
        if (isNaN(num)) throw new Error(T('err.number', 'Invalid number'));
        tokens.push({ t: 'num', v: num });
        i = j;
      } else if (/[a-zA-Z]/.test(c)) {
        let j = i;
        while (j < s.length && /[a-zA-Z]/.test(s[j])) j++;
        let word = s.slice(i, j);
        // 단어를 함수/상수/한 글자 변수로 쪼개기 (예: "ax" → a, x / "xsin" → x, sin)
        while (word.length) {
          let matched = null;
          for (const name of Object.keys(FUNCS).sort((a, b) => b.length - a.length)) {
            if (word.startsWith(name)) { matched = { t: 'func', v: name }; break; }
          }
          if (!matched && word.startsWith('pi')) matched = { t: 'const', v: 'pi' };
          if (matched) {
            tokens.push(matched);
            word = word.slice(matched.v.length);
          } else {
            const ch = word[0];
            tokens.push(ch === 'e' ? { t: 'const', v: 'e' } : { t: 'var', v: ch });
            word = word.slice(1);
          }
        }
        i = j;
      } else if ('+-*/^(),'.includes(c)) {
        tokens.push({ t: 'op', v: c });
        i++;
      } else {
        throw new Error(T('err.char', 'Unknown character: {0}', c));
      }
    }
    // 암묵적 곱셈 삽입
    const out = [];
    for (let k = 0; k < tokens.length; k++) {
      const a = tokens[k - 1], b = tokens[k];
      const aEnds = a && (a.t === 'num' || a.t === 'var' || a.t === 'const' || (a.t === 'op' && a.v === ')'));
      const bStarts = b.t === 'num' || b.t === 'var' || b.t === 'const' || b.t === 'func' || (b.t === 'op' && b.v === '(');
      if (aEnds && bStarts) out.push({ t: 'op', v: '*', implicit: true });
      out.push(b);
    }
    return out;
  }

  // 재귀 하강 파서 → AST
  function parse(src) {
    const tokens = tokenize(src);
    let pos = 0;
    const peek = () => tokens[pos];
    const isOp = (v) => peek() && peek().t === 'op' && peek().v === v;
    const expect = (v) => {
      if (!isOp(v)) throw new Error(T('err.missing', "Missing '{0}'", v));
      pos++;
    };

    function expr() {
      let node = term();
      while (isOp('+') || isOp('-')) {
        const op = tokens[pos++].v;
        node = { k: 'bin', op, a: node, b: term() };
      }
      return node;
    }
    function term() {
      let node = unary();
      while (isOp('*') || isOp('/')) {
        const op = tokens[pos++].v;
        node = { k: 'bin', op, a: node, b: unary() };
      }
      return node;
    }
    function unary() {
      if (isOp('-')) { pos++; return { k: 'neg', a: unary() }; }
      if (isOp('+')) { pos++; return unary(); }
      return power();
    }
    function power() {
      const base = atom();
      if (isOp('^')) { pos++; return { k: 'bin', op: '^', a: base, b: unary() }; }
      return base;
    }
    function atom() {
      const tk = peek();
      if (!tk) throw new Error(T('err.incomplete', 'The expression is incomplete'));
      pos++;
      if (tk.t === 'num') return { k: 'num', v: tk.v };
      if (tk.t === 'const') return { k: 'num', v: CONSTS[tk.v], name: tk.v }; // 이름은 내보내기(.ggb)용
      if (tk.t === 'var') return { k: 'var', v: tk.v };
      if (tk.t === 'func') {
        let arg;
        if (isOp('(')) { pos++; arg = expr(); expect(')'); }
        else {
          // 괄호 없는 표기: sin x, sin2x(= sin(2x)), cos2πx. 생략된 곱셈으로 이어진 숫자·문자까지 인수로 봄
          arg = power();
          while (peek() && peek().implicit && tokens[pos + 1] && tokens[pos + 1].t !== 'func' && !(tokens[pos + 1].t === 'op' && tokens[pos + 1].v === '(')) {
            pos++;
            arg = { k: 'bin', op: '*', a: arg, b: power() };
          }
        }
        return { k: 'call', f: tk.v, a: arg };
      }
      if (tk.t === 'op' && tk.v === '(') {
        const n = expr();
        expect(')');
        return n;
      }
      throw new Error(T('err.unexpected', "Unexpected '{0}'", tk.v));
    }

    const ast = expr();
    if (pos < tokens.length) throw new Error(T('err.near', "Check near '{0}'", tokens[pos].v));
    return ast;
  }

  function collectVars(node, set = new Set()) {
    if (!node) return set;
    if (node.k === 'var') set.add(node.v);
    if (node.a) collectVars(node.a, set);
    if (node.b) collectVars(node.b, set);
    return set;
  }

  function evaluate(node, scope) {
    switch (node.k) {
      case 'num': return node.v;
      case 'var': return node.v in scope ? scope[node.v] : NaN;
      case 'neg': return -evaluate(node.a, scope);
      case 'call': return FUNCS[node.f](evaluate(node.a, scope));
      case 'bin': {
        const a = evaluate(node.a, scope), b = evaluate(node.b, scope);
        switch (node.op) {
          case '+': return a + b;
          case '-': return a - b;
          case '*': return a * b;
          case '/': return a / b;
          case '^': {
            // 음수의 '분모가 홀수인 분수' 거듭제곱 (예: x^(1/3), x^(2/3)) → 실수 거듭제곱근으로 계산
            if (a < 0 && !Number.isInteger(b)) {
              for (let q = 3; q <= 15; q += 2) {
                const num = b * q;
                if (Math.abs(num - Math.round(num)) < 1e-9) {
                  const r = Math.pow(-a, b);
                  return Math.round(num) % 2 ? -r : r;
                }
              }
            }
            return Math.pow(a, b);
          }
        }
      }
    }
    return NaN;
  }

  // "y = ..." 또는 "f(x) = ..." 앞부분 제거
  function stripLhs(src) {
    const m = src.match(/^\s*(y|[a-z]\s*\(\s*x\s*\))\s*=(.*)$/i);
    return m ? m[2] : src;
  }

  function compile(src) {
    const ast = parse(stripLhs(src));
    const vars = collectVars(ast);
    vars.delete('x');
    const params = [...vars].sort();
    return {
      params,
      fn: (x, scope) => evaluate(ast, Object.assign({ x }, scope)),
      ast, // 식 구조 (GeoGebra 내보내기에서 씀)
    };
  }

  window.MathParser = { compile };
})();
