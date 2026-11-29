// 도형 모듈의 기반: 기하 계산(G)과 드래그 가능한 점이 있는 캔버스(Board)
(function () {
  // ---------- 기하 계산 ----------
  const G = {
    add: (p, q) => ({ x: p.x + q.x, y: p.y + q.y }),
    sub: (p, q) => ({ x: p.x - q.x, y: p.y - q.y }),
    mul: (p, k) => ({ x: p.x * k, y: p.y * k }),
    mid: (p, q) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }),
    dist: (p, q) => Math.hypot(p.x - q.x, p.y - q.y),
    len: (v) => Math.hypot(v.x, v.y),
    norm: (v) => { const l = Math.hypot(v.x, v.y) || 1; return { x: v.x / l, y: v.y / l }; },
    perp: (v) => ({ x: -v.y, y: v.x }),
    dot: (a, b) => a.x * b.x + a.y * b.y,
    cross: (a, b) => a.x * b.y - a.y * b.x,
    deg: (r) => (r * 180) / Math.PI,
    rad: (d) => (d * Math.PI) / 180,
    // 꼭짓점 V에서 P, Q 사이 각 (0~π)
    angle(V, P, Q) {
      const a = G.sub(P, V), b = G.sub(Q, V);
      return Math.acos(Math.max(-1, Math.min(1, G.dot(a, b) / ((G.len(a) * G.len(b)) || 1))));
    },
    // 두 직선(p1+t*d1, p2+s*d2)의 교점
    intersect(p1, d1, p2, d2) {
      const den = G.cross(d1, d2);
      if (Math.abs(den) < 1e-12) return null;
      const t = G.cross(G.sub(p2, p1), d2) / den;
      return G.add(p1, G.mul(d1, t));
    },
    foot(P, A, B) { // P에서 직선 AB에 내린 수선의 발
      const d = G.sub(B, A), t = G.dot(G.sub(P, A), d) / (G.dot(d, d) || 1);
      return G.add(A, G.mul(d, t));
    },
    centroid: (A, B, C) => ({ x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 }),
    circumcenter(A, B, C) {
      return G.intersect(G.mid(A, B), G.perp(G.sub(B, A)), G.mid(B, C), G.perp(G.sub(C, B)));
    },
    incenter(A, B, C) {
      const a = G.dist(B, C), b = G.dist(C, A), c = G.dist(A, B), s = a + b + c;
      return { x: (a * A.x + b * B.x + c * C.x) / s, y: (a * A.y + b * B.y + c * C.y) / s };
    },
    orthocenter(A, B, C) {
      return G.intersect(A, G.perp(G.sub(C, B)), B, G.perp(G.sub(C, A)));
    },
    area: (A, B, C) => Math.abs(G.cross(G.sub(B, A), G.sub(C, A))) / 2,
    onCircle(O, r, P) { const d = G.norm(G.sub(P, O)); return { x: O.x + d.x * r, y: O.y + d.y * r }; },
  };

  const r1 = (v) => (Math.abs(v) < 0.005 ? '0' : String(Math.round(v * 100) / 100));

  // ---------- 캔버스 ----------
  class Board {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.scale = 48;           // 1 단위당 픽셀
      this.origin = { x: 0, y: 0 };
      this.points = {};          // 이름 → {x, y}
      this.draggable = new Set();
      this.onDrag = null;        // (name, 새 위치) → 제약 적용
      this.render = null;        // 매 프레임 그리기
      this.snap = 0;             // 0이면 끔, 1이면 정수 좌표
      this._bind();
      new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
    }

    resize() {
      const dpr = window.devicePixelRatio || 1;
      const r = this.canvas.parentElement.getBoundingClientRect();
      if (!r.width) return;
      this.w = r.width; this.h = r.height;
      this.canvas.width = r.width * dpr; this.canvas.height = r.height * dpr;
      this.canvas.style.width = r.width + 'px'; this.canvas.style.height = r.height + 'px';
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // 화면 크기에 맞춰 대략 가로 16칸, 세로 12칸 이상 보이게
      this.scale = Math.max(24, Math.min(64, Math.min(this.w / 16, this.h / 12)));
      this.draw();
    }

    px(p) { return { x: this.w / 2 + (p.x - this.origin.x) * this.scale, y: this.h / 2 - (p.y - this.origin.y) * this.scale }; }
    world(x, y) { return { x: (x - this.w / 2) / this.scale + this.origin.x, y: -(y - this.h / 2) / this.scale + this.origin.y }; }

    _hit(mx, my) {
      let best = null, bd = 16;
      for (const n of this.draggable) {
        const p = this.px(this.points[n]);
        const d = Math.hypot(p.x - mx, p.y - my);
        if (d < bd) { bd = d; best = n; }
      }
      return best;
    }

    _bind() {
      const c = this.canvas;
      let drag = null;
      const pos = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      c.addEventListener('pointerdown', (e) => {
        const [mx, my] = pos(e);
        const n = this._hit(mx, my);
        if (!n) return;
        drag = n; c.setPointerCapture(e.pointerId); c.classList.add('dragging');
        this.hover = n;
      });
      c.addEventListener('pointermove', (e) => {
        const [mx, my] = pos(e);
        if (drag) {
          let p = this.world(mx, my);
          if (this.snap) p = { x: Math.round(p.x / this.snap) * this.snap, y: Math.round(p.y / this.snap) * this.snap };
          p.x = Math.max(-40, Math.min(40, p.x)); p.y = Math.max(-40, Math.min(40, p.y));
          this.points[drag] = this.onDrag ? this.onDrag(drag, p, this.points) || p : p;
          this.draw();
        } else {
          const n = this._hit(mx, my);
          if (n !== this.hover) { this.hover = n; c.classList.toggle('can-drag', !!n); this.draw(); }
        }
      });
      const end = () => { drag = null; c.classList.remove('dragging'); };
      c.addEventListener('pointerup', end);
      c.addEventListener('pointercancel', end);
      this._keys();
    }

    // 키보드로 점 옮기기: 캔버스에 초점 → 스페이스/엔터로 점 고르기, 화살표로 이동 (Shift = 크게)
    _keys() {
      const c = this.canvas;
      if (!c.hasAttribute('tabindex')) c.tabIndex = 0;
      // 화면 낭독기에 지금 고른 점과 좌표를 알려 주는 숨은 칸
      this.live = document.createElement('div');
      this.live.className = 'sr-only';
      this.live.setAttribute('aria-live', 'polite');
      c.after(this.live);
      const names = () => [...this.draggable].filter((n) => this.points[n]);
      const say = () => {
        const p = this.points[this.kbPoint];
        if (p) this.live.textContent = `${this.kbPoint} (${Math.round(p.x * 100) / 100}, ${Math.round(p.y * 100) / 100})`;
      };
      c.addEventListener('focus', () => {
        if (!names().includes(this.kbPoint)) this.kbPoint = names()[0] || null;
        this.focused = true; this.draw(); say();
      });
      c.addEventListener('blur', () => { this.focused = false; this.draw(); });
      c.addEventListener('keydown', (e) => {
        const list = names();
        if (!list.length) return;
        if (!list.includes(this.kbPoint)) this.kbPoint = list[0]; // 장면이 바뀌었거나 아직 안 골랐으면 첫 점
        this.focused = true;
        if (e.key === ' ' || e.key === 'Enter') {
          this.kbPoint = list[(list.indexOf(this.kbPoint) + 1) % list.length];
          e.preventDefault(); this.draw(); say(); return;
        }
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
        if (!d || !this.kbPoint) return;
        e.preventDefault();
        const step = this.snap || (e.shiftKey ? 1 : 0.25);
        const cur = this.points[this.kbPoint];
        let p = { x: cur.x + d[0] * step, y: cur.y + d[1] * step };
        p.x = Math.max(-40, Math.min(40, p.x)); p.y = Math.max(-40, Math.min(40, p.y));
        this.points[this.kbPoint] = this.onDrag ? this.onDrag(this.kbPoint, p, this.points) || p : p;
        this.draw(); say();
      });
    }

    draw() {
      // 아직 크기를 못 잡았으면 지금 재 보고 (탭이 막 보일 때), 그래도 0이면 그리지 않음
      if (!this.w) { this.resize(); return; }
      this.ctx.clearRect(0, 0, this.w, this.h);
      if (this.render) this.render(this);
    }

    // ---------- 그리기 도구 ----------
    grid(withAxes = true) {
      const ctx = this.ctx, s = this.scale;
      const tl = this.world(0, 0), br = this.world(this.w, this.h);
      ctx.lineWidth = 1; ctx.strokeStyle = '#eceef2'; ctx.beginPath();
      for (let x = Math.ceil(tl.x); x <= br.x; x++) { const X = Math.round(this.px({ x, y: 0 }).x) + 0.5; ctx.moveTo(X, 0); ctx.lineTo(X, this.h); }
      for (let y = Math.ceil(br.y); y <= tl.y; y++) { const Y = Math.round(this.px({ x: 0, y }).y) + 0.5; ctx.moveTo(0, Y); ctx.lineTo(this.w, Y); }
      ctx.stroke();
      if (!withAxes) return;
      const o = this.px({ x: 0, y: 0 });
      ctx.strokeStyle = '#4a5060'; ctx.lineWidth = 1.5; ctx.beginPath();
      ctx.moveTo(0, o.y); ctx.lineTo(this.w, o.y); ctx.moveTo(o.x, 0); ctx.lineTo(o.x, this.h); ctx.stroke();
      ctx.fillStyle = '#8a90a0'; ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      const step = s < 34 ? 2 : 1;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (let x = Math.ceil(tl.x / step) * step; x <= br.x; x += step) if (x) ctx.fillText(x, this.px({ x, y: 0 }).x, o.y + 4);
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (let y = Math.ceil(br.y / step) * step; y <= tl.y; y += step) if (y) ctx.fillText(y, o.x - 5, this.px({ x: 0, y }).y);
      ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.fillText('O', o.x - 4, o.y + 4);
    }

    _style(st = {}) {
      const ctx = this.ctx;
      ctx.strokeStyle = st.color || '#1f2430';
      ctx.lineWidth = st.width || 2;
      ctx.setLineDash(st.dash ? [6, 5] : []);
      ctx.globalAlpha = st.alpha == null ? 1 : st.alpha;
    }
    _reset() { this.ctx.setLineDash([]); this.ctx.globalAlpha = 1; }

    segment(P, Q, st) {
      const a = this.px(P), b = this.px(Q), ctx = this.ctx;
      this._style(st); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); this._reset();
    }
    // 점 P를 지나고 방향이 d인 직선 (화면 끝까지)
    line(P, d, st) {
      const L = (this.w + this.h) / this.scale * 2, n = G.norm(d);
      this.segment(G.add(P, G.mul(n, -L)), G.add(P, G.mul(n, L)), st);
    }
    ray(P, Q, st) { const L = (this.w + this.h) / this.scale * 2; this.segment(P, G.add(P, G.mul(G.norm(G.sub(Q, P)), L)), st); }
    circle(O, r, st = {}) {
      const c = this.px(O), ctx = this.ctx;
      this._style(st); ctx.beginPath(); ctx.arc(c.x, c.y, r * this.scale, 0, Math.PI * 2);
      if (st.fill) { ctx.fillStyle = st.fill; ctx.fill(); }
      ctx.stroke(); this._reset();
    }
    polygon(pts, st = {}) {
      const ctx = this.ctx; this._style(st); ctx.beginPath();
      pts.forEach((p, i) => { const q = this.px(p); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); });
      ctx.closePath();
      if (st.fill) { ctx.fillStyle = st.fill; ctx.fill(); }
      if (st.stroke !== false) ctx.stroke();
      this._reset();
    }
    // 꼭짓점 V에서 P→Q 방향의 각 표시 (작은 쪽). 90°면 직각 표시
    angle(V, P, Q, st = {}) {
      const ctx = this.ctx, v = this.px(V);
      const a1 = Math.atan2(-(P.y - V.y), P.x - V.x), a2 = Math.atan2(-(Q.y - V.y), Q.x - V.x);
      let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      if (st.big) d = d > 0 ? d - 2 * Math.PI : d + 2 * Math.PI; // 큰 쪽(180° 넘는 각)
      const r = st.r || 26, deg = Math.abs(G.deg(d));
      ctx.save();
      ctx.strokeStyle = st.color || '#f76b15'; ctx.fillStyle = st.fill || 'rgba(247,107,21,0.15)'; ctx.lineWidth = 1.8;
      // 직각 표시는 정말 90°일 때만 (끌기 중엔 2° 안쪽이면 90°로 맞춰짐), 그때 숫자도 90°
      const isRight = Math.abs(deg - 90) < 0.05 && !st.noRight;
      if (isRight) {
        const u = G.norm({ x: Math.cos(a1), y: Math.sin(a1) }), w = G.norm({ x: Math.cos(a2), y: Math.sin(a2) }), k = 14;
        ctx.beginPath(); ctx.moveTo(v.x + u.x * k, v.y + u.y * k); ctx.lineTo(v.x + (u.x + w.x) * k, v.y + (u.y + w.y) * k); ctx.lineTo(v.x + w.x * k, v.y + w.y * k);
        ctx.stroke();
      } else {
        ctx.beginPath(); ctx.moveTo(v.x, v.y); ctx.arc(v.x, v.y, r, a1, a1 + d, d < 0); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.arc(v.x, v.y, r, a1, a1 + d, d < 0); ctx.stroke();
      }
      if (st.label !== false) {
        const mid = a1 + d / 2, lr = r + 16;
        ctx.fillStyle = st.color || '#c2540a'; ctx.font = '600 12px ui-sans-serif, system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(st.label || (isRight ? '90°' : `${Math.round(deg * 10) / 10}°`), v.x + Math.cos(mid) * lr, v.y + Math.sin(mid) * lr);
      }
      ctx.restore();
      return deg;
    }
    // 선분 가운데 길이 표시 (도형 바깥쪽으로)
    lengthLabel(P, Q, text, away, color = '#4b5263') {
      const m = G.mid(P, Q);
      let n = G.norm(G.perp(G.sub(Q, P)));
      if (away && G.dot(n, G.sub(m, away)) < 0) n = G.mul(n, -1);
      const p = this.px(G.add(m, G.mul(n, 14 / this.scale)));
      this.text(p, text, { color, size: 12, bg: true });
    }
    text(p, s, st = {}) {
      const ctx = this.ctx;
      ctx.font = `${st.weight || 500} ${st.size || 13}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = st.align || 'center'; ctx.textBaseline = 'middle';
      if (st.bg) {
        const w = ctx.measureText(s).width + 8, x = st.align === 'left' ? p.x - 4 : p.x - w / 2;
        ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.fillRect(x, p.y - 9, w, 18);
      }
      ctx.fillStyle = st.color || '#1f2430'; ctx.fillText(s, p.x, p.y);
    }
    // 점 그리기. away: 라벨을 이 점 반대쪽에 둠
    point(P, name, st = {}) {
      const ctx = this.ctx, p = this.px(P);
      const drag = this.draggable.has(name) && st.drag !== false;
      const r = drag ? (this.hover === name ? 8 : 6.5) : 4.5;
      if (drag) { ctx.beginPath(); ctx.arc(p.x, p.y, r + 5, 0, Math.PI * 2); ctx.fillStyle = 'rgba(62,99,221,0.15)'; ctx.fill(); }
      if (drag && this.focused && this.kbPoint === name) { // 키보드로 고른 점: 진한 테두리
        ctx.beginPath(); ctx.arc(p.x, p.y, r + 7, 0, Math.PI * 2); ctx.lineWidth = 2.5; ctx.strokeStyle = '#1f2430'; ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = st.color || (drag ? '#3e63dd' : '#1f2430'); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
      const label = st.label != null ? st.label : name;
      if (label) {
        let off = { x: 0, y: 1 };
        if (st.away) off = G.norm(G.sub(P, st.away));
        if (st.dir) off = st.dir;
        const q = { x: p.x + off.x * 18, y: p.y - off.y * 18 };
        ctx.font = 'italic 600 16px "Times New Roman", serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = st.labelColor || '#1f2430'; ctx.fillText(label, q.x, q.y);
      }
    }
  }

  window.G = G;
  window.Board = Board;
  window.r1 = r1;
})();
