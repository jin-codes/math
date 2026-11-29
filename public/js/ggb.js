// GeoGebra 파일(.ggb) 내보내기. 라이브러리 없이 브라우저에서 만듦
//   .ggb = zip 파일 안에 geogebra.xml 하나 (압축하지 않고 그대로 담아도 GeoGebra가 열어요)
// 식은 MathParser 의 구조(ast)를 GeoGebra 문법으로 다시 써요: log → lg(밑 10), 생략된 곱셈 → *, pi → π
(function () {
  // ---------- 식 → GeoGebra 문법 ----------
  const FN = { log: 'lg' }; // 이름이 다른 함수 (나머지는 같은 이름: sin, cos, tan, asin, acos, atan, sqrt, abs, exp, ln, floor, ceil)
  const PREC = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 };
  const num = (v) => {
    if (!isFinite(v)) return 'NaN';
    const s = String(Math.round(v * 1e10) / 1e10);
    return s.includes('e') ? v.toPrecision(12) : s;
  };
  function expr(node, rename = {}, parent = 0, right = false) {
    switch (node.k) {
      case 'num': {
        if (node.name === 'pi') return 'π';
        if (node.name === 'e') return 'ℯ';
        const s = num(node.v);
        return node.v < 0 && parent > 0 ? `(${s})` : s;
      }
      case 'var': return rename[node.v] || node.v;
      case 'neg': { const s = '-' + expr(node.a, rename, 2); return right || parent >= 3 ? `(${s})` : s; } // 맨 앞(-2x)은 그대로, 오른쪽·지수 안은 괄호
      case 'call': return `${FN[node.f] || node.f}(${expr(node.a, rename)})`;
      case 'bin': {
        const p = PREC[node.op];
        // ^ 는 오른쪽 결합, - 와 / 는 오른쪽에 같은 순위가 오면 괄호
        const L = expr(node.a, rename, node.op === '^' ? p + 1 : p);
        const R = expr(node.b, rename, node.op === '^' ? p + 1 : p, true); // 지수 안의 식은 늘 괄호: x^(2^3)
        const s = `${L} ${node.op} ${R}`.replace(' ^ ', '^');
        const need = p < parent || (right && p === parent && node.op !== '^') || (parent === 3 && p === 3 && !right);
        return need ? `(${s})` : s;
      }
    }
    return '?';
  }
  // 텍스트 한 줄 → GeoGebra 식. 관계식(=, <, ≤ …)과 점 (a, b)도 처리
  function line(text, rename = {}) {
    const s = text.trim().replace(/<=/g, '≤').replace(/>=/g, '≥');
    const conv = (t) => expr(window.MathParser.compile(t).ast, rename);
    const pt = s.match(/^\((.+),(.+)\)$/);
    if (pt && depth0Comma(s.slice(1, -1))) return { kind: 'point', exp: `(${conv(pt[1])}, ${conv(pt[2])})` };
    const m = topRelation(s);
    if (!m) return { kind: 'function', exp: conv(s) };
    const [lhs, op, rhs] = m;
    if (op === '=' && /^\s*(y|[a-z]\s*\(\s*x\s*\))\s*$/i.test(lhs) && !/y/.test(rhs)) return { kind: 'function', exp: conv(rhs) };
    return { kind: 'relation', exp: `${conv(lhs)} ${op} ${conv(rhs)}` };
  }
  function depth0Comma(s) { let d = 0; for (const c of s) { if (c === '(') d++; else if (c === ')') d--; else if (c === ',' && d === 0) return true; } return false; }
  function topRelation(s) {
    let d = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === '(') d++; else if (c === ')') d--;
      else if (d === 0 && '=<>≤≥'.includes(c)) return [s.slice(0, i), c, s.slice(i + 1)];
    }
    return null;
  }

  // ---------- XML ----------
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return `r="${n >> 16}" g="${(n >> 8) & 255}" b="${n & 255}"`; };

  // doc: { view: {w, h, cx, cy, scale}, sliders: [{name, value, min, max, step}],
  //        objects: [{label, exp, color, kind: 'function'|'relation'|'point'|'list'|'fit', hidden}] }
  function xml(doc) {
    const v = doc.view;
    const out = [];
    out.push('<?xml version="1.0" encoding="utf-8"?>');
    out.push('<geogebra format="5.0" version="5.0.0.0" app="classic" platform="w" xmlns="" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="http://www.geogebra.org/apps/xsd/ggb.xsd">');
    out.push('<euclidianView>');
    out.push(`  <size width="${Math.round(v.w)}" height="${Math.round(v.h)}"/>`);
    out.push(`  <coordSystem xZero="${num(v.w / 2 - v.cx * v.scale)}" yZero="${num(v.h / 2 + v.cy * v.scale)}" scale="${num(v.scale)}" yscale="${num(v.scale)}"/>`);
    out.push('  <evSettings axes="true" grid="true" gridIsBold="false" pointCapturing="3" rightAngleStyle="1" checkboxSize="26" gridType="3"/>');
    out.push('</euclidianView>');
    out.push('<construction title="Math Visualizer" author="" date="">');
    doc.sliders.forEach((s, i) => {
      out.push(`<element type="numeric" label="${esc(s.name)}">`);
      out.push(`  <value val="${num(s.value)}"/>`);
      out.push(`  <slider min="${num(s.min)}" max="${num(s.max)}" width="200" x="${30}" y="${40 + i * 45}" fixed="true" horizontal="true" showAlgebra="true"/>`);
      out.push(`  <animation step="${num(s.step || 0.1)}" speed="1" type="0" playing="false"/>`);
      out.push('  <show object="true" label="true"/>');
      out.push('  <labelMode val="1"/>');
      out.push('</element>');
    });
    for (const o of doc.objects) {
      const exp = o.kind === 'function' ? `${o.label}(x) = ${o.exp}` : o.exp; // 함수는 f(x) = … 꼴로 분명하게
      out.push(`<expression label="${esc(o.label)}" exp="${esc(exp)}"/>`);
      const type = { function: 'function', relation: 'implicitpoly', point: 'point', list: 'list', fit: 'function' }[o.kind] || 'function';
      out.push(`<element type="${type}" label="${esc(o.label)}">`);
      out.push(`  <show object="${o.hidden ? 'false' : 'true'}" label="${o.kind === 'point' ? 'true' : 'false'}"/>`);
      if (o.color) out.push(`  <objColor ${rgb(o.color)} alpha="${o.kind === 'relation' ? '0.25' : '0'}"/>`);
      out.push(o.kind === 'point' || o.kind === 'list' ? '  <pointSize val="5"/>' : '  <lineStyle thickness="5" type="0"/>');
      out.push('</element>');
    }
    out.push('</construction>');
    out.push('</geogebra>');
    return out.join('\n');
  }

  // ---------- zip (압축 없이 저장) ----------
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  function zip(files) { // files: [{ name, data: Uint8Array }]
    const enc = new TextEncoder(), parts = [], central = [];
    let offset = 0;
    for (const f of files) {
      const name = enc.encode(f.name), crc = crc32(f.data), size = f.data.length;
      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true); local.setUint16(6, 0x0800, true); // UTF-8 이름
      local.setUint16(8, 0, true); local.setUint32(14, crc, true); local.setUint32(18, size, true); local.setUint32(22, size, true);
      local.setUint16(26, name.length, true);
      parts.push(new Uint8Array(local.buffer), name, f.data);
      const cd = new DataView(new ArrayBuffer(46));
      cd.setUint32(0, 0x02014b50, true); cd.setUint16(4, 20, true); cd.setUint16(6, 20, true); cd.setUint16(8, 0x0800, true);
      cd.setUint32(16, crc, true); cd.setUint32(20, size, true); cd.setUint32(24, size, true);
      cd.setUint16(28, name.length, true); cd.setUint32(42, offset, true);
      central.push(new Uint8Array(cd.buffer), name);
      offset += 30 + name.length + size;
    }
    const cdSize = central.reduce((n, p) => n + p.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    const all = [...parts, ...central, new Uint8Array(end.buffer)];
    const outBytes = new Uint8Array(all.reduce((n, p) => n + p.length, 0));
    let i = 0; for (const p of all) { outBytes.set(p, i); i += p.length; }
    return outBytes;
  }

  function file(doc) {
    return zip([{ name: 'geogebra.xml', data: new TextEncoder().encode(xml(doc)) }]);
  }
  function download(doc, filename) {
    const url = URL.createObjectURL(new Blob([file(doc)], { type: 'application/vnd.geogebra.file' }));
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // 이름 짓기: 함수·관계식은 f, g, h …, 점은 A, B, C … (매개변수 글자와 겹치지 않게)
  function namer(taken) {
    const used = new Set(taken);
    const pools = { lower: 'fghrstuvw'.split(''), upper: 'ABCDEFGHIJKLMNOPQRSTUVW'.split('') };
    let n = 1;
    return (kind) => {
      for (const c of pools[kind === 'point' ? 'upper' : 'lower']) if (!used.has(c)) { used.add(c); return c; }
      let name; do { name = `${kind === 'point' ? 'P' : 'f'}_{${n++}}`; } while (used.has(name));
      used.add(name); return name;
    };
  }

  window.GGB = { expr, line, xml, zip, file, download, namer, crc32 };
})();
