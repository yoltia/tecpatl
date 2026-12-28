/* Motor 3D mínimo en Canvas 2D: cámara orbital con perspectiva, caras con sombreado de Lambert,
   esferas con brillo, segmentos y etiquetas; orden de pintor por profundidad y eliminación de caras traseras
   en sólidos cerrados. Coordenadas del modelo: x, y horizontales; z hacia arriba.
   Uso: const V = L.g3.view(canvas, {yaw, pitch, dist, scale}); L.g3.draw(c, w, h, V, primitivas).
   Lo usan Materiales 2D (redes y bandas) y Hojas de datos (encapsulados y chips). */
(function () {
  const L = window.LAB;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const norm = a => {
    const n = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / n, a[1] / n, a[2] / n];
  };
  const hex = h => {
    if (h[0] === '#') {
      const n = parseInt(
        h.length === 4
          ? h
              .slice(1)
              .split('')
              .map(x => x + x)
              .join('')
          : h.slice(1),
        16
      );
      return [n >> 16, (n >> 8) & 255, n & 255];
    }
    const m = h.match(/[\d.]+/g);
    return [+m[0], +m[1], +m[2]];
  };
  const rgb = (c, f, a = 1) =>
    `rgba(${Math.min(255, Math.round(c[0] * f))},${Math.min(255, Math.round(c[1] * f))},${Math.min(255, Math.round(c[2] * f))},${a})`;
  const reduce = () => {
    try {
      return matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {
      return false;
    }
  };

  /* ---------- primitivas ---------- */
  // cara: lista de vértices; ctr = centro del sólido (para orientar la normal hacia afuera y descartar caras traseras)
  const face = (pts, col, o = {}) => ({
    t: 'f',
    pts,
    col,
    a: o.a ?? 1,
    ctr: o.ctr,
    edge: o.edge,
    glow: o.glow
  });
  function box(x0, x1, y0, y1, z0, z1, col, o = {}) {
    const ctr = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2],
      P = (x, y, z) => [x, y, z];
    return [
      [P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0)],
      [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)],
      [P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1)],
      [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)],
      [P(x0, y0, z0), P(x0, y1, z0), P(x0, y1, z1), P(x0, y0, z1)],
      [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)]
    ].map(p => face(p, col, Object.assign({ ctr }, o)));
  }
  // prisma: polígono en el plano xy (o en el plano dado por eje) extruido entre z0 y z1
  function prism(poly, z0, z1, col, o = {}) {
    const n = poly.length,
      cx = poly.reduce((a, p) => a + p[0], 0) / n,
      cy = poly.reduce((a, p) => a + p[1], 0) / n,
      ctr = [cx, cy, (z0 + z1) / 2],
      out = [];
    out.push(
      face(
        poly.map(([x, y]) => [x, y, z0]),
        col,
        Object.assign({ ctr }, o)
      ),
      face(
        poly.map(([x, y]) => [x, y, z1]),
        col,
        Object.assign({ ctr }, o)
      )
    );
    for (let i = 0; i < n; i++) {
      const a = poly[i],
        b = poly[(i + 1) % n];
      out.push(
        face(
          [
            [a[0], a[1], z0],
            [b[0], b[1], z0],
            [b[0], b[1], z1],
            [a[0], a[1], z1]
          ],
          col,
          Object.assign({ ctr }, o)
        )
      );
    }
    return out;
  }
  // cilindro entre p0 y p1
  function cyl(p0, p1, r, col, o = {}) {
    const n = o.n || 18,
      ax = norm(sub(p1, p0)),
      tmp = Math.abs(ax[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0],
      u = norm(cross(ax, tmp)),
      v = cross(ax, u);
    const ring = (p, rr) =>
      Array.from({ length: n }, (_, i) => {
        const t = (2 * Math.PI * i) / n,
          cs = Math.cos(t) * rr,
          sn = Math.sin(t) * rr;
        return [p[0] + u[0] * cs + v[0] * sn, p[1] + u[1] * cs + v[1] * sn, p[2] + u[2] * cs + v[2] * sn];
      });
    const r1 = o.r1 ?? r,
      A = ring(p0, r),
      B = ring(p1, r1),
      ctr = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2],
      out = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      out.push(face([A[i], A[j], B[j], B[i]], col, Object.assign({ ctr }, o)));
    }
    if (o.caps !== false) {
      out.push(face(A.slice(), o.capCol || col, Object.assign({ ctr }, o)));
      out.push(face(B.slice(), o.capCol || col, Object.assign({ ctr }, o)));
    }
    return out;
  }
  const sph = (p, r, col, o = {}) => ({ t: 's', p, r, col, a: o.a ?? 1, ring: o.ring });
  const seg = (a, b, col, w = 2, o = {}) => ({ t: 'l', a, b, col, w, a2: o.a ?? 1, dash: o.dash });
  const lab = (p, text, col, o = {}) => ({
    t: 't',
    p,
    text,
    col,
    px: o.px || 12,
    wt: o.wt || 700,
    align: o.align || 'center',
    top: o.top !== false,
    dy: o.dy || 0,
    halo: o.halo ?? !/^#(fff|e8ebf2)/i.test(col || '')
  });
  // curva suave (Bézier cuadrática) como polilínea: hilos de conexión
  const wire = (a, b, h, col, w = 1.5, dir = [0, 0, 1]) => {
    const m = [
        (a[0] + b[0]) / 2 + dir[0] * h,
        (a[1] + b[1]) / 2 + dir[1] * h,
        (dir[2] ? Math.max(a[2], b[2]) : (a[2] + b[2]) / 2) + dir[2] * h
      ],
      out = [];
    let prev = a;
    for (let i = 1; i <= 12; i++) {
      const t = i / 12,
        q = [0, 1, 2].map(k => (1 - t) * (1 - t) * a[k] + 2 * t * (1 - t) * m[k] + t * t * b[k]);
      out.push(seg(prev, q, col, w));
      prev = q;
    }
    return out;
  };

  // corte transversal: rectángulos [x0, x1, z0, z1, color] en el plano xz (el último manda donde se enciman),
  // extruidos de y = 0 a y = D. Solo se emiten las caras exteriores (y las que dan a una región transparente): sin caras internas que estorben al orden de pintor.
  function section(rects, D, o = {}) {
    const xs = [...new Set(rects.flatMap(r => [r[0], r[1]]))].sort((a, b) => a - b),
      zs = [...new Set(rects.flatMap(r => [r[2], r[3]]))].sort((a, b) => a - b);
    const nx = xs.length - 1,
      nz = zs.length - 1,
      R = (i, j) => {
        if (i < 0 || j < 0 || i >= nx || j >= nz) return null;
        const x = (xs[i] + xs[i + 1]) / 2,
          z = (zs[j] + zs[j + 1]) / 2;
        let r = null;
        for (const q of rects) if (x > q[0] && x < q[1] && z > q[2] && z < q[3]) r = q;
        return r;
      };
    const g = Array.from({ length: nx }, (_, i) => Array.from({ length: nz }, (_, j) => R(i, j))),
      out = [],
      key = r => r && (r[5] || r[4]);
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const r = g[i][j];
        if (!r) continue;
        const x0 = xs[i],
          x1 = xs[i + 1],
          z0 = zs[j],
          z1 = zs[j + 1],
          ctr = [(x0 + x1) / 2, D / 2, (z0 + z1) / 2],
          op = { ctr, a: r[6] ?? 1 };
        out.push(
          face(
            [
              [x0, 0, z0],
              [x1, 0, z0],
              [x1, 0, z1],
              [x0, 0, z1]
            ],
            r[4],
            op
          )
        );
        if (o.back !== false)
          out.push(
            face(
              [
                [x0, D, z0],
                [x1, D, z0],
                [x1, D, z1],
                [x0, D, z1]
              ],
              r[4],
              op
            )
          );
        const nb = (ii, jj) => {
          const q = ii >= 0 && ii < nx && jj >= 0 && jj < nz ? g[ii][jj] : null;
          return !q || (key(q) !== key(r) && ((q[6] ?? 1) < 1 || (r[6] ?? 1) < 1));
        };
        if (nb(i - 1, j))
          out.push(
            face(
              [
                [x0, 0, z0],
                [x0, D, z0],
                [x0, D, z1],
                [x0, 0, z1]
              ],
              r[4],
              op
            )
          );
        if (nb(i + 1, j))
          out.push(
            face(
              [
                [x1, 0, z0],
                [x1, D, z0],
                [x1, D, z1],
                [x1, 0, z1]
              ],
              r[4],
              op
            )
          );
        if (nb(i, j - 1))
          out.push(
            face(
              [
                [x0, 0, z0],
                [x1, 0, z0],
                [x1, D, z0],
                [x0, D, z0]
              ],
              r[4],
              op
            )
          );
        if (nb(i, j + 1))
          out.push(
            face(
              [
                [x0, 0, z1],
                [x1, 0, z1],
                [x1, D, z1],
                [x0, D, z1]
              ],
              r[4],
              op
            )
          );
      }
    return out;
  }

  /* ---------- cámara ---------- */
  function view(cv, o = {}) {
    const V = {
      yaw: o.yaw ?? -0.6,
      pitch: o.pitch ?? 0.45,
      dist: o.dist ?? 60,
      scale: o.scale ?? 10,
      zoom: 1,
      tx: o.tx || [0, 0, 0],
      spin: o.spin ?? !reduce(),
      dirty: true,
      drag: false,
      idle: 0
    };
    if (cv && !cv._g3) {
      cv._g3 = 1;
      cv.style.touchAction = 'pan-y';
      cv.style.cursor = 'grab';
      let last = null;
      cv.addEventListener('pointerdown', e => {
        last = [e.clientX, e.clientY];
        V.drag = true;
        V.idle = 0;
        cv.style.cursor = 'grabbing';
        try {
          cv.setPointerCapture(e.pointerId);
        } catch (x) {}
      });
      cv.addEventListener('pointermove', e => {
        if (!last) return;
        const dx = e.clientX - last[0],
          dy = e.clientY - last[1];
        last = [e.clientX, e.clientY];
        V.yaw += dx * 0.01;
        if (e.pointerType === 'mouse') V.pitch = Math.max(-0.2, Math.min(1.45, V.pitch + dy * 0.008));
        V.dirty = true;
      });
      const end = () => {
        last = null;
        V.drag = false;
        V.idle = 0;
        cv.style.cursor = 'grab';
      };
      cv.addEventListener('pointerup', end);
      cv.addEventListener('pointercancel', end);
      cv.addEventListener(
        'wheel',
        e => {
          if (!e.ctrlKey && !e.altKey) return;
          e.preventDefault();
          V.zoom = Math.max(0.4, Math.min(4, V.zoom * Math.exp(-e.deltaY * 0.0015)));
          V.dirty = true;
        },
        { passive: false }
      );
      cv.addEventListener('dblclick', () => {
        V.zoom = 1;
        V.dirty = true;
      });
    }
    return V;
  }
  // avanza el giro automático (solo si no se arrastra y el usuario no pidió menos movimiento); devuelve si hay que redibujar
  function tick(V, dt) {
    if (V.spin && !V.drag) {
      V.idle += dt;
      if (V.idle > 0.4) {
        V.yaw += dt * 0.25;
        V.dirty = true;
      }
    }
    const d = V.dirty;
    V.dirty = false;
    return d;
  }

  /* ---------- dibujo ---------- */
  function draw(c, w, h, V, prims, o = {}) {
    const cy = Math.cos(V.yaw),
      sy = Math.sin(V.yaw),
      cp = Math.cos(V.pitch),
      sp = Math.sin(V.pitch),
      T = V.tx;
    const S = (V.scale * V.zoom * Math.min(w, h)) / 40,
      D = V.dist,
      ox = w / 2 + (o.ox || 0),
      oy = h / 2 + (o.oy || 0);
    // del modelo a la cámara: giro en z (yaw), luego inclinación (pitch). Cámara: x derecha, y profundidad, z arriba
    const cam = p => {
      const x = p[0] - T[0],
        y = p[1] - T[1],
        z = p[2] - T[2];
      const x1 = cy * x - sy * y,
        y1 = sy * x + cy * y;
      return [x1, cp * y1 - sp * z, sp * y1 + cp * z];
    };
    const pr = q => {
      const f = D / (D + q[1]);
      return [ox + q[0] * S * f, oy - q[2] * S * f, f];
    };
    const eye = [0, -D, 0],
      Ld = norm(o.light || [-0.4, -0.7, 0.8]),
      amb = o.amb ?? 0.42,
      list = [],
      tops = [];
    for (const p of prims) {
      if (p.t === 'f') {
        const q = p.pts.map(cam);
        let n = norm(cross(sub(q[1], q[0]), sub(q[2], q[0])));
        const m = q.reduce(
          (a, v) => [a[0] + v[0] / q.length, a[1] + v[1] / q.length, a[2] + v[2] / q.length],
          [0, 0, 0]
        );
        if (p.ctr) {
          const cc = cam(p.ctr);
          if (dot(n, sub(m, cc)) < 0) n = n.map(x => -x);
          if (p.a >= 1 && dot(n, sub(eye, m)) <= 0) continue;
        } else if (dot(n, sub(eye, m)) < 0) n = n.map(x => -x);
        let maxd = q[0][1];
        for (let i = 1; i < q.length; i++) if (q[i][1] > maxd) maxd = q[i][1];
        const lit = amb + (1 - amb) * Math.max(0, dot(n, Ld));
        list.push({ k: p.a < 1 ? m[1] - 1e-3 : m[1] * 0.7 + maxd * 0.3, p, s: q.map(pr), lit });
      } else if (p.t === 's') {
        const q = cam(p.p);
        list.push({ k: q[1], p, s: pr(q) });
      } else if (p.t === 'l') {
        const a = cam(p.a),
          b = cam(p.b);
        list.push({ k: (a[1] + b[1]) / 2 - 0.01, p, s: [pr(a), pr(b)] });
      } else if (p.t === 't') {
        const q = cam(p.p);
        (p.top ? tops : list).push({ k: q[1] - 0.02, p, s: pr(q) });
      }
    }
    list.sort((a, b) => b.k - a.k);
    const pal = L.pal || {},
      txt = e =>
        L.text(c, e.p.text, e.s[0], e.s[1] + e.p.dy, e.p.col || pal.ink, e.p.px, e.p.align, e.p.wt, e.p.halo);
    for (const e of list) {
      const p = e.p;
      if (p.t === 'f') {
        const col = p._c || (p._c = hex(p.col));
        c.beginPath();
        e.s.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
        c.closePath();
        c.fillStyle = rgb(col, p.glow ? 1 : e.lit * 1.12, p.a);
        c.fill();
        if (p.edge) {
          c.strokeStyle = p.edge;
          c.lineWidth = 0.8;
          c.stroke();
        } else if (p.a >= 1) {
          c.strokeStyle = rgb(col, e.lit * 1.12, 0.9);
          c.lineWidth = 0.6;
          c.stroke();
        }
      } else if (p.t === 's') {
        const [x, y, f] = e.s,
          r = Math.max(1.2, p.r * S * f),
          col = p._c || (p._c = hex(p.col)),
          g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
        g.addColorStop(0, rgb(col, 1.6, p.a));
        g.addColorStop(0.45, rgb(col, 1.0, p.a));
        g.addColorStop(1, rgb(col, 0.5, p.a));
        c.beginPath();
        c.arc(x, y, r, 0, 7);
        c.fillStyle = g;
        c.fill();
        if (p.ring) {
          c.strokeStyle = p.ring;
          c.lineWidth = 2;
          c.stroke();
        }
      } else if (p.t === 'l') {
        c.beginPath();
        c.moveTo(e.s[0][0], e.s[0][1]);
        c.lineTo(e.s[1][0], e.s[1][1]);
        c.strokeStyle = p.col;
        c.globalAlpha = p.a2;
        c.lineWidth = p.w * Math.sqrt((e.s[0][2] + e.s[1][2]) / 2);
        c.lineCap = 'round';
        if (p.dash) c.setLineDash(p.dash);
        c.stroke();
        c.setLineDash([]);
        c.globalAlpha = 1;
      } else txt(e);
    }
    tops.forEach(txt);
    return { S, pr: q => pr(cam(q)) };
  }

  // botones comunes: girar / detener y restablecer la vista
  function controls(host, V, reset) {
    if (!host) return;
    host.innerHTML = `<button type="button" class="btn" data-g="spin">${V.spin ? 'Detener el giro' : 'Girar solo'}</button><button type="button" class="btn" data-g="zi" aria-label="Acercar">＋</button><button type="button" class="btn" data-g="zo" aria-label="Alejar">−</button><button type="button" class="btn" data-g="rs">Vista inicial</button>`;
    host.addEventListener('click', e => {
      const b = e.target.closest('button[data-g]');
      if (!b) return;
      const g = b.dataset.g;
      if (g === 'spin') {
        V.spin = !V.spin;
        b.textContent = V.spin ? 'Detener el giro' : 'Girar solo';
      }
      if (g === 'zi') V.zoom = Math.min(4, V.zoom * 1.25);
      if (g === 'zo') V.zoom = Math.max(0.4, V.zoom / 1.25);
      if (g === 'rs') reset();
      V.dirty = true;
    });
  }

  L.g3 = { view, tick, draw, controls, box, prism, cyl, sph, seg, lab, wire, face, hex, section };
})();
