// 좌표평면 그리기: 격자, 축, 함수 곡선, 특징점, 점근선, 마우스 추적, 접선
(function () {
  function niceStep(raw) {
    const p = Math.pow(10, Math.floor(Math.log10(raw)));
    const n = raw / p;
    return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * p;
  }

  function fmt(v) {
    if (Math.abs(v) < 1e-9) return '0';
    const r = Math.round(v * 100) / 100;
    return String(r);
  }

  class Graph {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.view = { cx: 0, cy: 0, scale: 50 }; // scale: 1 단위당 픽셀
      this.items = [];       // { color, fn(x), lines:[], visible }
      this.options = { points: true, tangent: false };
      this.mouse = null;
      this.onHover = null;
      this._bind();
      this._keys();
      this.resize();
      new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
    }

    resize() {
      const dpr = window.devicePixelRatio || 1;
      const r = this.canvas.parentElement.getBoundingClientRect();
      this.w = r.width; this.h = r.height;
      this.canvas.width = r.width * dpr;
      this.canvas.height = r.height * dpr;
      this.canvas.style.width = r.width + 'px';
      this.canvas.style.height = r.height + 'px';
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.draw();
    }

    toPx(x, y) {
      return [this.w / 2 + (x - this.view.cx) * this.view.scale, this.h / 2 - (y - this.view.cy) * this.view.scale];
    }
    toWorld(px, py) {
      return [(px - this.w / 2) / this.view.scale + this.view.cx, -(py - this.h / 2) / this.view.scale + this.view.cy];
    }

    resetView() { this.view = { cx: 0, cy: 0, scale: 50 }; this.draw(); }
    zoom(f, px = this.w / 2, py = this.h / 2) {
      const [wx, wy] = this.toWorld(px, py);
      this.view.scale = Math.min(5000, Math.max(2, this.view.scale * f));
      const [nx, ny] = this.toWorld(px, py);
      this.view.cx += wx - nx; this.view.cy += wy - ny;
      this.draw();
    }

    // 키보드: 캔버스에 초점이 있을 때 화살표 = 이동, + / − = 확대·축소, 0 = 처음 모습
    _keys() {
      const c = this.canvas;
      if (!c.hasAttribute('tabindex')) c.tabIndex = 0;
      c.addEventListener('keydown', (e) => {
        const step = 60 / this.view.scale; // 한 번에 60픽셀만큼
        const pan = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
        if (pan) { this.view.cx += pan[0]; this.view.cy += pan[1]; this.draw(); }
        else if (e.key === '+' || e.key === '=') this.zoom(1.25);
        else if (e.key === '-' || e.key === '_') this.zoom(0.8);
        else if (e.key === '0') this.resetView();
        else return;
        e.preventDefault();
      });
    }

    _bind() {
      const c = this.canvas;
      let drag = null;
      c.addEventListener('pointerdown', (e) => {
        drag = { x: e.clientX, y: e.clientY, cx: this.view.cx, cy: this.view.cy };
        c.setPointerCapture(e.pointerId);
        c.classList.add('dragging');
      });
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        this.mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
        if (drag) {
          this.view.cx = drag.cx - (e.clientX - drag.x) / this.view.scale;
          this.view.cy = drag.cy + (e.clientY - drag.y) / this.view.scale;
        }
        this.draw();
      });
      const end = () => { drag = null; c.classList.remove('dragging'); };
      c.addEventListener('pointerup', (e) => {
        // 거의 안 움직였으면 '클릭'으로 처리 (onClick(px, py))
        if (drag && this.onClick && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) {
          const r = c.getBoundingClientRect();
          this.onClick(e.clientX - r.left, e.clientY - r.top);
        }
        end();
      });
      c.addEventListener('pointercancel', end);
      c.addEventListener('pointerleave', () => { this.mouse = null; this.draw(); });
      c.addEventListener('wheel', (e) => {
        e.preventDefault();
        const r = c.getBoundingClientRect();
        this.zoom(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
      }, { passive: false });
    }

    draw() {
      if (!this.w) return;
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);
      this._grid();
      for (const it of this.items) if (it.visible) this._lines(it);
      for (const it of this.items) if (it.visible) this._curve(it);
      if (this.options.points) for (const it of this.items) if (it.visible) this._keyPoints(it);
      if (this.overlay) this.overlay(this, ctx);
      if (this.options.hover !== false) this._hover();
    }

    _grid() {
      const ctx = this.ctx, s = this.view.scale;
      const step = niceStep(80 / s), minor = step / 5;
      const [x0, y1] = this.toWorld(0, 0), [x1, y0] = this.toWorld(this.w, this.h);

      const lines = (st, color) => {
        ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.beginPath();
        for (let x = Math.ceil(x0 / st) * st; x <= x1; x += st) {
          const [px] = this.toPx(x, 0); ctx.moveTo(Math.round(px) + 0.5, 0); ctx.lineTo(Math.round(px) + 0.5, this.h);
        }
        for (let y = Math.ceil(y0 / st) * st; y <= y1; y += st) {
          const [, py] = this.toPx(0, y); ctx.moveTo(0, Math.round(py) + 0.5); ctx.lineTo(this.w, Math.round(py) + 0.5);
        }
        ctx.stroke();
      };
      lines(minor, '#f0f1f4');
      lines(step, '#dfe2e8');

      // 축
      const [ox, oy] = this.toPx(0, 0);
      ctx.strokeStyle = '#4a5060'; ctx.lineWidth = 1.5; ctx.beginPath();
      ctx.moveTo(0, oy); ctx.lineTo(this.w, oy); ctx.moveTo(ox, 0); ctx.lineTo(ox, this.h); ctx.stroke();

      // 눈금 숫자 (축이 화면 밖이면 가장자리에 고정)
      ctx.fillStyle = '#6b7280'; ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
      const ly = Math.min(Math.max(oy + 4, 4), this.h - 16);
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) {
        if (Math.abs(x) < step / 2) continue;
        ctx.fillText(fmt(x), this.toPx(x, 0)[0], ly);
      }
      const lx = Math.min(Math.max(ox - 6, 30), this.w - 4);
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) {
        if (Math.abs(y) < step / 2) continue;
        ctx.fillText(fmt(y), lx, this.toPx(0, y)[1]);
      }
      ctx.textAlign = 'right'; ctx.textBaseline = 'top';
      ctx.fillText('O', ox - 4, oy + 4);
      ctx.font = 'italic 14px "Times New Roman", serif'; ctx.fillStyle = '#4a5060';
      ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
      ctx.fillText('x', this.w - 6, oy - 4);
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('y', ox + 6, 6);
    }

    _lines(it) {
      if (!it.lines) return;
      const ctx = this.ctx;
      ctx.save();
      ctx.setLineDash([6, 5]); ctx.lineWidth = 1.5; ctx.strokeStyle = it.color; ctx.globalAlpha = 0.6;
      for (const l of it.lines) {
        ctx.beginPath();
        if (l.type === 'v') { const [px] = this.toPx(l.v, 0); ctx.moveTo(px, 0); ctx.lineTo(px, this.h); }
        else if (l.type === 'h') { const [, py] = this.toPx(0, l.v); ctx.moveTo(0, py); ctx.lineTo(this.w, py); }
        ctx.stroke();
        if (l.label) {
          ctx.globalAlpha = 0.9; ctx.fillStyle = it.color; ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
          if (l.type === 'v') { const [px] = this.toPx(l.v, 0); ctx.textAlign = 'left'; ctx.fillText(l.label, px + 5, 18); }
          else { const [, py] = this.toPx(0, l.v); ctx.textAlign = 'right'; ctx.fillText(l.label, this.w - 8, py - 6); }
          ctx.globalAlpha = 0.6;
        }
      }
      ctx.restore();
    }

    _curve(it) {
      const ctx = this.ctx;
      ctx.strokeStyle = it.color; ctx.lineWidth = it.width || 2.5; ctx.lineJoin = 'round';
      ctx.setLineDash(it.dash ? [7, 5] : []);
      ctx.beginPath();
      let prev = null;
      const stepPx = 1;
      for (let px = -stepPx; px <= this.w + stepPx; px += stepPx) {
        const [x] = this.toWorld(px, 0);
        const y = it.fn(x);
        if (!isFinite(y)) { prev = null; continue; }
        const py = this.toPx(0, y)[1];
        // 불연속(점근선) 감지: 화면 높이보다 크게 튀면 끊기
        if (prev && Math.abs(py - prev.py) > this.h * 1.5) {
          const yMid = it.fn(x - (stepPx / 2) / this.view.scale);
          const between = (yMid - prev.y) * (y - yMid) < 0 || !isFinite(yMid);
          if (between || Math.abs(py - prev.py) > this.h * 4) prev = null;
        } else if (prev && Math.abs(py - prev.py) > 12) {
          // 계단 모양 끊김(floor, |x|/x 등): 중간값이 한쪽 끝에 붙어 있으면 연결하지 않음
          const yMid = it.fn(x - (stepPx / 2) / this.view.scale), jump = Math.abs(y - prev.y);
          if (!isFinite(yMid) || Math.abs(yMid - prev.y) < jump * 0.05 || Math.abs(yMid - y) < jump * 0.05) prev = null;
        }
        const cpy = Math.max(-1e4, Math.min(1e4, py));
        if (prev) ctx.lineTo(px, cpy); else ctx.moveTo(px, cpy);
        prev = { py, y };
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // x절편, y절편, 극값 찾기 (화면 범위 안)
    findKeyPoints(fn) {
      const [x0] = this.toWorld(0, 0), [x1] = this.toWorld(this.w, 0);
      const N = 600, dx = (x1 - x0) / N, pts = [];
      const tol = 1e-10;
      const bisect = (f, a, b) => {
        let fa = f(a);
        for (let i = 0; i < 60; i++) {
          const m = (a + b) / 2, fm = f(m);
          if (fa * fm <= 0) b = m; else { a = m; fa = fm; }
        }
        return (a + b) / 2;
      };
      const y0 = fn(0);
      if (isFinite(y0) && x0 <= 0 && 0 <= x1) pts.push({ x: 0, y: y0, kind: 'y-int' });

      const h = Math.max(1e-5, Math.abs(dx) * 1e-3);
      const d = (x) => (fn(x + h) - fn(x - h)) / (2 * h);
      let px = x0, py = fn(px), pd = d(px);
      for (let i = 1; i <= N; i++) {
        const x = x0 + i * dx, y = fn(x), dd = d(x);
        if (isFinite(py) && isFinite(y)) {
          const jump = Math.abs(y - py) > (this.h / this.view.scale);
          if (!jump) {
            if (py === 0) { /* 처리됨 */ }
            else if (Math.abs(y) < tol) pts.push({ x, y: 0, kind: 'x-int' });
            else if (py * y < 0) { const r = bisect(fn, px, x); pts.push({ x: r, y: 0, kind: 'x-int' }); }
            if (isFinite(pd) && isFinite(dd) && pd * dd < 0) {
              const r = bisect(d, px, x), ry = fn(r);
              if (isFinite(ry)) pts.push({ x: r, y: ry, kind: pd > 0 ? 'max' : 'min' });
            }
          }
        }
        px = x; py = y; pd = dd;
      }
      // 중복 제거
      const out = [];
      for (const p of pts) if (!out.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 1e-6 * (1 + Math.abs(p.x)))) out.push(p);
      return out.slice(0, 40);
    }

    _keyPoints(it) {
      const ctx = this.ctx;
      const pts = this.findKeyPoints(it.fn);
      ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
      for (const p of pts) {
        const [x, y] = this.toPx(p.x, p.y);
        ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = it.color; ctx.stroke();
        const label = `(${fmt(p.x)}, ${fmt(p.y)})`;
        ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
        const tw = ctx.measureText(label).width;
        ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(x + 6, y - 20, tw + 6, 16);
        ctx.fillStyle = '#374151'; ctx.fillText(label, x + 9, y - 5);
      }
    }

    _hover() {
      if (!this.mouse) { this.onHover && this.onHover(null); return; }
      const [mx, my] = this.toWorld(this.mouse.x, this.mouse.y);
      // 커서와 세로 거리가 가장 가까운 곡선 선택
      let best = null;
      for (const it of this.items) {
        if (!it.visible) continue;
        const y = it.fn(mx);
        if (!isFinite(y)) continue;
        const dist = Math.abs(this.toPx(0, y)[1] - this.mouse.y);
        if (!best || dist < best.dist) best = { it, y, dist };
      }
      const ctx = this.ctx;
      // 커서 위치 세로선
      ctx.save();
      ctx.strokeStyle = 'rgba(100,110,130,0.35)'; ctx.setLineDash([3, 4]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(this.mouse.x, 0); ctx.lineTo(this.mouse.x, this.h); ctx.stroke();
      ctx.restore();

      if (!best || best.dist > 120) { this.onHover && this.onHover({ x: mx, y: my }); return; }
      const { it, y } = best;
      const [px, py] = this.toPx(mx, y);
      let slope = null;
      if (this.options.tangent) {
        const h = 1e-4 * Math.max(1, Math.abs(mx));
        slope = (it.fn(mx + h) - it.fn(mx - h)) / (2 * h);
        if (isFinite(slope)) {
          const L = 4000 / this.view.scale;
          const [ax, ay] = this.toPx(mx - L, y - slope * L), [bx, by] = this.toPx(mx + L, y + slope * L);
          ctx.save(); ctx.strokeStyle = '#111827'; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.7;
          ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.restore();
        }
      }
      ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fillStyle = it.color; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
      this.onHover && this.onHover({ x: mx, y, slope, on: it });
    }
  }

  Graph.fmt = fmt;
  window.Graph = Graph;
})();
