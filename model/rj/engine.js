"use strict";
/* Rope jumping: a time model of the rig in 3D. Units: m, kg, s, N (the page shows kN).
   Every rope is a chain of point masses joined by elements that pull only (a rope does not push). It gives by itself:
   the weight of the ropes, the waves in them, the air on the ropes and on the jumper, the pendulum and the slack jump rope falling with the jumper.
   A rope that runs over a pulley (the pulley on the base, a redirect at an anchor) is two chains that meet at that node: rope passes from one
   to the other while their tensions differ by more than the friction of the pulley, e^(μθ), θ = how much the rope turns there. A knot between two
   tramos does not pass a pulley, so the pulley stops at it. Elements next to a pulley grow and shrink, and are split or joined as rope passes.
   Unloading follows a lower branch (hysteresis), and every later cycle loses energy too: only the rebound changes, not the first catch.
   Coordinates: x, y horizontal, z up; the exit is at (0, 0, 0), the ground at z = −H.
   Loaded by node (module.exports) and by the page; the page also runs it in a Worker (ui.js). */
const RJE = (() => {
  /* the constants shared with the highline calculator: ../phys.js */
  const PH = typeof PHYS !== "undefined" ? PHYS : require("../phys.js");
  const G = PH.G, RHO = PH.RHO, CD_ROPE = PH.CD_ROPE, BETA = 3e-4;
  /* the body in its harness is a spring between the rope end (harness, a little mass) and the rest of the body: 40 kN/m as in
     ../review/jolt.js, damping 0.3 of critical. It takes away the spikes of the waves, as a body does. */
  const K_BODY = PH.BODY_K, BODY_DAMP = PH.BODY_DAMP;

  /* ---------- materials ---------- */
  function material(def) {
    const pts = def.pts.filter(p => p[0] > 0).map(p => [p[0] * 1000, p[1]]);
    for (let i = 1; i < pts.length; i++) if (pts[i][1] <= pts[i - 1][1]) pts[i][1] = pts[i - 1][1] + 1e-6;
    const xs = [0, ...pts.map(p => p[1])], fs = [0, ...pts.map(p => p[0])], last = xs.length - 1;
    const tail = (fs[last] - fs[last - 1]) / (xs[last] - xs[last - 1]);
    const n = 2000, top = Math.max(xs[last] * 1.5, 0.01), step = top / n, F = new Float64Array(n + 1), S = new Float64Array(n + 1);
    for (let i = 0, j = 1; i <= n; i++) {
      const e = i * step;
      if (e >= xs[last]) { F[i] = fs[last] + tail * (e - xs[last]); S[i] = tail; continue; }
      while (xs[j] <= e) j++;
      const s = (fs[j] - fs[j - 1]) / (xs[j] - xs[j - 1]);
      F[i] = fs[j - 1] + s * (e - xs[j - 1]); S[i] = s;
    }
    const m = { F, S, n, step, inv: 1 / step, tail, top: n * step, r: def.r ?? 0.3, p: def.p ?? 1.5, gm: (def.gm || 0) / 1000, d: (def.d || 10) / 1000, mbs: def.mbs || 0, name: def.name || "" };
    m.k0 = Math.max(S[Math.min(n, Math.ceil(0.01 * m.inv))], 1);
    return m;
  }
  const OUT = new Float64Array(2);
  function load(m, e) {
    if (e <= 0) { OUT[0] = 0; OUT[1] = 0; return; }
    const q = e * m.inv;
    if (q >= m.n) { OUT[0] = m.F[m.n] + m.tail * (e - m.top); OUT[1] = m.tail; return; }
    const i = q | 0;
    OUT[0] = m.F[i] + (m.F[i + 1] - m.F[i]) * (q - i); OUT[1] = m.S[i];
  }
  /* loading branch above the largest strain so far; below it the force drops to zero at r·emax */
  function hyst(m, e, em) {
    if (e >= em) { load(m, e); return e; }
    const er = m.r * em;
    if (e <= er) { OUT[0] = 0; OUT[1] = 0; return em; }
    load(m, em);
    const Fm = OUT[0], q = (e - er) / (em - er), qp = Math.pow(q, m.p - 1);
    OUT[0] = Fm * qp * q; OUT[1] = Fm * m.p * qp / (em - er);
    return em;
  }
  /* every later cycle below the largest strain loses energy too (15.12.2026): reloading runs straight from the turning point up to
     the peak (never above the first loading), unloading falls from its turning point to zero at r·emax along q^p, as the first one.
     Without it a bounce went on for many seconds without losses and, at twice the pendulum's frequency, pumped the swing back to the wall.
     h: [strain before, strain at the turn, force at the turn, direction, force before] */
  function cyc(m, e, em, h) {
    if (e >= em) { load(m, e); h[0] = e; h[1] = e; h[2] = OUT[0]; h[3] = 1; h[4] = OUT[0]; return e; }
    if (h[3] >= 0 && e < h[0] - 1e-12) { h[1] = h[0]; h[2] = h[4]; h[3] = -1; }
    else if (h[3] < 0 && e > h[0] + 1e-12) { h[1] = h[0]; h[2] = h[4]; h[3] = 1; }
    const er = m.r * em;
    if (h[3] < 0) {
      const et = h[1], Ft = h[2];
      if (e <= er || et <= er || Ft <= 0) { OUT[0] = 0; OUT[1] = 0; }
      else { const q = (e - er) / (et - er), qp = Math.pow(q, m.p - 1); OUT[0] = Ft * qp * q; OUT[1] = Ft * m.p * qp / (et - er); }
    } else {
      load(m, em);
      const Fm = OUT[0], et = Math.max(h[1], er), Ft = h[1] >= er ? h[2] : 0;
      if (e <= et) { OUT[0] = Ft > 0 ? Ft : 0; OUT[1] = 0; }
      else {
        const k = (Fm - Ft) / Math.max(em - et, 1e-9), F = Ft + k * (e - et);
        load(m, e);
        /* the slope goes into the damping: a turn just under em made it nearly infinite, and one step read 5–12 kN in a base that
           held 2 (19.12.2026); it is no steeper than the unloading at its top */
        if (F < OUT[0]) { OUT[0] = F; OUT[1] = Math.min(k, Fm * m.p / (em - er)); }
      }
    }
    h[0] = e; h[4] = OUT[0];
    return em;
  }
  /* strain of a material at a force (N), loading branch */
  function strainAt(m, T) {
    if (T <= 0) return 0;
    if (T >= m.F[m.n]) return m.top + (T - m.F[m.n]) / m.tail;
    let lo = 0, hi = m.n;
    while (hi - lo > 1) { const k = (lo + hi) >> 1; if (m.F[k] < T) lo = k; else hi = k; }
    return (lo + (T - m.F[lo]) / ((m.F[hi] - m.F[lo]) || 1)) * m.step;
  }

  /* strain of a tramo at tension T; a bungee shares the load with its backup once that is straight */
  function strainUnder(t, T) {
    if (!t.back) return strainAt(t.mat, T);
    const pull = e => { load(t.mat, e); let F = OUT[0]; const eb = (1 + e) / (t.ratio || 1) - 1; if (eb > 0) { load(t.back, eb); F += OUT[0]; } return F; };
    let lo = 0, hi = 0.5;
    while (pull(hi) < T && hi < 50) hi *= 2;
    for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (pull(m) < T) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }

  /* ---------- the system ---------- */
  const ARRAYS = ["x", "y", "z", "vx", "vy", "vz", "fx", "fy", "fz", "m", "own", "inv", "area"];
  function System() {
    const S = { n: 0, chains: [], sliders: [], free: [], names: {}, links: [] };
    for (const a of ARRAYS) S[a] = new Float64Array(1024);
    S.fixed = new Uint8Array(1024);
    return S;
  }
  function grow(S) {
    const cap = S.x.length * 2;
    for (const a of ARRAYS) { const b = new Float64Array(cap); b.set(S[a]); S[a] = b; }
    const f = new Uint8Array(cap); f.set(S.fixed); S.fixed = f;
  }
  function node(S, p, fixed, own = 0, name) {
    const i = S.free.length ? S.free.pop() : S.n++;
    if (i >= S.x.length) grow(S);
    S.x[i] = p[0]; S.y[i] = p[1]; S.z[i] = p[2]; S.vx[i] = S.vy[i] = S.vz[i] = 0;
    S.fixed[i] = fixed ? 1 : 0; S.own[i] = own; S.m[i] = own; S.area[i] = 0;
    if (name) S.names[name] = i;
    return i;
  }
  const elMass = e => e.l0 * e.mu;
  function addMass(S, e, sign) { const h = sign * elMass(e) / 2; S.m[e.a] += h; S.m[e.b] += h; }
  function masses(S) {
    for (let i = 0; i < S.n; i++) S.m[i] = S.own[i];
    for (const c of S.chains) for (const e of c.els) addMass(S, e, 1);
    invs(S);
  }
  function invs(S) { for (let i = 0; i < S.n; i++) S.inv[i] = S.fixed[i] || !(S.m[i] > 0) ? 0 : 1 / S.m[i]; }

  /* pieces: [{l0, mat, back, ratio, tramo}] in order; a chain from node ja to node jb along a straight line, elements of about h */
  /* a rope longer than LONG metres is split into as many elements as one of LONG. The time step grows with them, so 3 km count no longer than
     200 m (user, 19.12.2026: ropes up to 3 km). At a 400 m exit G, the ground and the loads stay within 4 % of a split of 1 m */
  const LONG = 200;
  function chain(S, group, contour, label, ja, jb, pieces, h) {
    /* a finer or coarser split for one kind of rope (cfg.hk: rig.js HK, by rig; study of 16.12.2026) */
    if (S.hk) h *= S.hk[group.startsWith("ext") ? "ext" : group] ?? 1;
    const total = pieces.reduce((s, p) => s + p.l0, 0);
    if (total > LONG) h *= total / LONG;
    const c = { group, contour, label, nodes: [ja], els: [], h };
    const ax = S.x[ja], ay = S.y[ja], az = S.z[ja], dx = S.x[jb] - ax, dy = S.y[jb] - ay, dz = S.z[jb] - az;
    let at = 0;
    pieces.forEach((p, k) => {
      const n = Math.max(1, Math.round(p.l0 / h));
      for (let i = 0; i < n; i++) {
        at += p.l0 / n;
        const last = k === pieces.length - 1 && i === n - 1, f = at / total;
        const b = last ? jb : node(S, [ax + f * dx, ay + f * dy, az + f * dz], false);
        const mu = (p.mat.gm || 0) + (p.back ? p.back.gm * p.ratio : 0);
        c.els.push({ a: c.nodes[c.nodes.length - 1], b, l0: p.l0 / n, m: p.mat, bk: p.back || null, ratio: p.ratio || 1, mu, d: Math.max(p.mat.d, p.back ? p.back.d : 0), em: 0, bem: 0, tramo: p.tramo, T: 0, K: 0, ux: 0, uy: 0, uz: 1, L: 0, peak: 0 });
        c.nodes.push(b);
      }
    });
    S.chains.push(c);
    return c;
  }
  /* cut a list of pieces at material positions; returns one list per interval */
  function cut(pieces, at) {
    const out = [], cuts = [...at, Infinity];
    let k = 0, cur = [], pos = 0;
    for (const p of pieces) {
      let left = p.l0;
      while (left > 1e-9) {
        const room = cuts[k] - pos, take = Math.min(left, room);
        if (take > 1e-9) cur.push({ ...p, l0: take });
        pos += take; left -= take;
        if (pos >= cuts[k] - 1e-9 && k < at.length) { out.push(cur); cur = []; k++; }
      }
    }
    out.push(cur);
    return out;
  }

  /* ---------- forces ---------- */
  function forces(S, dyn, stats) {
    const { x, y, z, vx, vy, vz, fx, fy, fz, m, fixed } = S;
    for (let i = 0; i < S.n; i++) { fx[i] = fy[i] = 0; fz[i] = fixed[i] ? 0 : -m[i] * G; }
    for (const c of S.chains) if (!c.dead) for (const e of c.els) {
      const a = e.a, b = e.b, dx = x[b] - x[a], dy = y[b] - y[a], dz = z[b] - z[a], L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9;
      const ux = dx / L, uy = dy / L, uz = dz / L, eps = L / e.l0 - 1;
      let T = 0, K = 0;
      if (dyn) { if (!e.hs) e.hs = new Float64Array([eps, eps, 0, 1, 0]); e.em = cyc(e.m, eps, e.em, e.hs); T = OUT[0]; K = OUT[1]; }
      else { load(e.m, eps); T = OUT[0]; K = OUT[1]; if (eps > e.em) e.em = eps; }
      if (e.bk) {
        const eb = (1 + eps) / e.ratio - 1;
        if (eb > 0 || e.bem > 0) {
          if (dyn) { if (!e.bhs) e.bhs = new Float64Array([eb, eb, 0, 1, 0]); e.bem = cyc(e.bk, eb, e.bem, e.bhs); } else { load(e.bk, eb); if (eb > e.bem) e.bem = eb; }
          T += OUT[0]; K += OUT[1] / e.ratio;
        }
      }
      if (dyn) {
        const rv = (vx[b] - vx[a]) * ux + (vy[b] - vy[a]) * uy + (vz[b] - vz[a]) * uz;
        /* damping on the rate of strain: where rope passes a pulley the element changes length without stretching (15.12.2026: on the
           length alone it braked a pulley running along the base like a trolley) */
        const rate = rv / e.l0 - (e.dl0 ? L * e.dl0 / (e.l0 * e.l0 * S.dt) : 0);
        e.dl0 = 0;
        /* not next to a pulley: there the element changes all the time as rope passes, and the damping braked the pulley
           (15.12.2026: a pulley on a horizontal base stopped before the middle instead of running past it) */
        if (T > 0 && !(S.sn && (S.sn[e.a] || S.sn[e.b]))) T = Math.max(0, T + BETA * K * rate);
        /* air on the rope, across it */
        const Wd = S.wind, mx = (vx[a] + vx[b]) / 2 - (Wd ? Wd[0] : 0), my = (vy[a] + vy[b]) / 2 - (Wd ? Wd[1] : 0), mz = (vz[a] + vz[b]) / 2, along = mx * ux + my * uy + mz * uz;
        const nx = mx - along * ux, ny = my - along * uy, nz = mz - along * uz, vn = Math.sqrt(nx * nx + ny * ny + nz * nz);
        if (vn > 0) {
          const k = -0.25 * RHO * CD_ROPE * e.d * L * vn; /* half to each end */
          fx[a] += k * nx; fy[a] += k * ny; fz[a] += k * nz; fx[b] += k * nx; fy[b] += k * ny; fz[b] += k * nz;
        }
        if (T > e.peak) e.peak = T;
      }
      e.T = T; e.K = K; e.L = L; e.ux = ux; e.uy = uy; e.uz = uz;
      fx[a] += T * ux; fy[a] += T * uy; fz[a] += T * uz; fx[b] -= T * ux; fy[b] -= T * uy; fz[b] -= T * uz;
    }
    if (dyn) {
      /* harness to body */
      const a = S.H, b = S.J, dx = x[b] - x[a], dy = y[b] - y[a], dz = z[b] - z[a], d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      let F = 0, up = 0;
      if (d > 1e-6) {
        const ux = dx / d, uy = dy / d, uz = dz / d, rv = (vx[b] - vx[a]) * ux + (vy[b] - vy[a]) * uy + (vz[b] - vz[a]) * uz;
        F = Math.max(0, K_BODY * d + S.bodyC * rv);
        fx[a] += F * ux; fy[a] += F * uy; fz[a] += F * uz; fx[b] -= F * ux; fy[b] -= F * uy; fz[b] -= F * uz;
        up = -uz;
      }
      S.bodyF = F; S.bodyUp = up;
    }
    /* the air on the jumper: against his speed through the air, the wind taken off (user, 21.12.2026). Tracking: a lift (lift area S.lift, m², glide ratio × drag area),
       across the air flow and towards the heading away from the wall, while he falls free; it ends for good once the rope holds him (S.trackOff, set in run) */
    if (dyn) for (let i = 0; i < S.n; i++) if (S.area[i] > 0) {
      const Wd = S.wind, rx = vx[i] - (Wd ? Wd[0] : 0), ry = vy[i] - (Wd ? Wd[1] : 0), rz = vz[i], v = Math.sqrt(rx * rx + ry * ry + rz * rz), k = -0.5 * RHO * S.area[i] * v;
      fx[i] += k * rx; fy[i] += k * ry; fz[i] += k * rz;
      if (i === S.J && S.lift && !S.trackOff && v > 0.5) {
        const h = S.head, d = (h[0] * rx + h[1] * ry + h[2] * rz) / (v * v), lx = h[0] - d * rx, ly = h[1] - d * ry, lz = h[2] - d * rz, l = Math.sqrt(lx * lx + ly * ly + lz * lz);
        if (l > 1e-6) { const L = 0.5 * RHO * S.lift * v * v / l; fx[i] += L * lx; fy[i] += L * ly; fz[i] += L * lz; }
      }
    }
  }

  /* ---------- rope passing over pulleys ---------- */
  function split(S, c, k) {
    /* element k of chain c becomes two halves */
    const e = c.els[k], i = node(S, [(S.x[e.a] + S.x[e.b]) / 2, (S.y[e.a] + S.y[e.b]) / 2, (S.z[e.a] + S.z[e.b]) / 2], false);
    S.vx[i] = (S.vx[e.a] + S.vx[e.b]) / 2; S.vy[i] = (S.vy[e.a] + S.vy[e.b]) / 2; S.vz[i] = (S.vz[e.a] + S.vz[e.b]) / 2;
    addMass(S, e, -1);
    const e2 = { ...e, a: i, l0: e.l0 / 2, dl0: 0, hs: e.hs ? e.hs.slice() : null, bhs: e.bhs ? e.bhs.slice() : null };
    e.dl0 = 0;
    e.b = i; e.l0 /= 2;
    addMass(S, e, 1); addMass(S, e2, 1);
    c.els.splice(k + 1, 0, e2); c.nodes.splice(k + 1, 0, i);
    S.inv[e.a] = S.fixed[e.a] ? 0 : 1 / S.m[e.a]; S.inv[e2.b] = S.fixed[e2.b] ? 0 : 1 / S.m[e2.b]; S.inv[i] = 1 / S.m[i];
  }
  function join(S, c, k) {
    /* elements k and k+1 become one; their common node goes */
    const e = c.els[k], f = c.els[k + 1], gone = e.b;
    addMass(S, e, -1); addMass(S, f, -1);
    /* the strain history of the two, weighted by their lengths: the larger of the two made a merged element look unloaded */
    const w = f.l0 / (e.l0 + f.l0);
    e.em = e.em * (1 - w) + f.em * w; e.bem = e.bem * (1 - w) + f.bem * w;
    if (e.hs && e.L && f.L && (e.L + f.L) / (e.l0 + f.l0) - 1 >= e.em - 1e-6) e.hs = null;
    e.b = f.b; e.l0 += f.l0;
    addMass(S, e, 1);
    c.els.splice(k + 1, 1); c.nodes.splice(k + 1, 1);
    S.m[gone] = 0; S.inv[gone] = 0; S.fixed[gone] = 1; S.free.push(gone);
    S.inv[e.a] = S.fixed[e.a] ? 0 : 1 / S.m[e.a]; S.inv[e.b] = S.fixed[e.b] ? 0 : 1 / S.m[e.b];
  }
  /* the largest strain so far belongs to the rope, not to the element: rope that comes in brings its own. The element that
     takes rope gets the length-weighted mix of the two; if it is now at or above that, it is loading (15.12.2026) */
  function mix(to, from, d, eps) {
    if (!(d > 0) || !(to.l0 > 0)) return;
    const w = d / to.l0;
    to.em = to.em * (1 - w) + from.em * w;
    if (to.bk) to.bem = to.bem * (1 - w) + from.bem * w;
    if (to.hs && eps >= to.em - 1e-6) to.hs = null;
  }
  /* rope moves by d (unstretched) from chain B into chain A (d < 0: the other way); stops at a knot */
  function pass(S, s, d) {
    const A = s.a, B = s.b;
    let ea = A.els[A.els.length - 1], eb = B.els[0];
    if (ea.tramo !== eb.tramo) return 0;
    const lmin = 0.35 * Math.min(A.h, B.h);
    if (d > 0) {
      if (eb.l0 - d < lmin) {
        if (B.els.length > 1 && B.els[1].tramo === eb.tramo) { join(S, B, 0); eb = B.els[0]; }
        else d = Math.max(0, eb.l0 - lmin);
      }
    } else if (d < 0) {
      if (ea.l0 + d < lmin) {
        const k = A.els.length - 2;
        if (k >= 0 && A.els[k].tramo === ea.tramo) { join(S, A, k); ea = A.els[A.els.length - 1]; }
        else d = -Math.max(0, ea.l0 - lmin);
      }
    }
    if (!d) return 0;
    addMass(S, ea, -1); addMass(S, eb, -1);
    /* strain history follows the rope that moves */
    ea.l0 += d; eb.l0 -= d; ea.dl0 = (ea.dl0 || 0) + d; eb.dl0 = (eb.dl0 || 0) - d;
    if (ea.L && eb.L) {
      if (d > 0) mix(ea, eb, d, ea.L / ea.l0 - 1); else mix(eb, ea, -d, eb.L / eb.l0 - 1);
    }
    addMass(S, ea, 1); addMass(S, eb, 1);
    for (const i of [ea.a, ea.b, eb.b]) S.inv[i] = S.fixed[i] ? 0 : 1 / S.m[i];
    if (ea.l0 > 1.6 * A.h) split(S, A, A.els.length - 1);
    if (eb.l0 > 1.6 * B.h) split(S, B, 0);
    return d;
  }
  /* a knot on the rope that cannot pass the pulley: s.moved stays between s.min and s.max (the skate block) */
  const kept = (s, d) => s.max !== undefined && s.moved + d > s.max ? s.max - s.moved : s.min !== undefined && s.moved + d < s.min ? s.min - s.moved : d;
  function slide(S, relaxStep) { for (const s of S.sliders) slide1(S, s, relaxStep); }
  const VMAX = 0.5; /* m per step of the search for the rest: a slack rope starts with leaps of metres, and on inclined bases the search blew up or ended in a false place (19.12.2026) */
  const FF = !(typeof process !== "undefined" && process.env.NOFF);
  function slide1(S, s, relaxStep) {
    if (s.fixed) return; /* the jump rope tied to the base with a knot: nothing slides there */
    const ea = s.a.els[s.a.els.length - 1], eb = s.b.els[0];
    if (s.block && S.dt) { slideInert(S, s, ea, eb); return; }
    slideOnce(S, s, relaxStep, ea, eb);
  }
  /* the rope over the block has a speed: the two tensions (and the friction of the block) drive the rope of both sides.
     Shifted at once from the side that pulls more (as for a pulley rolling along a base) it lost energy the way friction does:
     ~8 m of rope run over the block in the catch, and the block system caught at 3,0 G instead of the 3,9 G of the energy
     balance of the book (Seregin p. 33); with a speed it is 3,66 G and 24,7 m against 3,90 G and 26,1 m (15.12.2026) */
  /* the friction of a pulley (one rule for the whole project, user 23.12.2026, PHYSICS.md «КПД блочка»): its efficiency η is given for 180°, as the makers
     measure it; a wheel loses in its axle by the force on it, T1 − T2 = c·|T1 + T2| (vectors), c = (1 − η)/(1 + η), as in the rope access engine.
     mu carries η as e^(−μπ) (rig.js muPulley); cosT: the cosine of the turn of the rope, 1 straight on. Returns how many times one side may pull
     harder than the other before the rope runs: 1/η at 180°, 1 straight on (Euler e^(μθ) before 23.12.2026: as much at 180°, less in between) */
  function wheel(mu, cosT) {
    if (!(mu > 0)) return 1;
    const e = Math.exp(-mu * Math.PI), c = (1 - e) / (1 + e), c2 = c * c, b = 1 - c2 * cosT;
    return (1 - c2) / (b - Math.sqrt(Math.max(0, b * b - (1 - c2) * (1 - c2))));
  }
  function slideInert(S, s, ea, eb) {
    if (ea.tramo !== eb.tramo) { s.v = 0; return; }
    if (s.mr === undefined) s.mr = [s.a, s.b].reduce((m, c) => m + c.els.reduce((q, e) => q + e.mu * e.l0, 0), 0) + 0.5;
    const cosT = Math.max(-1, Math.min(1, ea.ux * eb.ux + ea.uy * eb.uy + ea.uz * eb.uz)), k = wheel(s.mu, cosT);
    const ta = ea.T, tb = eb.T, v = s.v || 0;
    let F;
    if (v > 1e-4) F = ta - k * tb; else if (v < -1e-4) F = k * ta - tb;
    else F = ta > k * tb ? ta - k * tb : tb > k * ta ? -(tb - k * ta) : 0;
    let nv = v + S.dt * F / s.mr;
    if (v * nv < 0) nv = 0; /* friction stops it, it does not turn it round */
    s.v = nv;
    const d = Math.max(-0.1 * Math.min(ea.l0, eb.l0), Math.min(0.1 * Math.min(ea.l0, eb.l0), nv * S.dt));
    const moved = pass(S, s, kept(s, d));
    if (Math.abs(moved) < Math.abs(d) * 0.5) s.v = 0; /* the knot */
    s.moved += moved;
  }
  function slideOnce(S, s, relaxStep, ea, eb) {
    {
      if (ea.tramo !== eb.tramo) return;
      const cosT = Math.max(-1, Math.min(1, ea.ux * eb.ux + ea.uy * eb.uy + ea.uz * eb.uz)), k = wheel(s.mu, cosT);
      const ta = ea.T, tb = eb.T;
      let g = 0, kk = 1;
      if (ta > k * tb) { g = ta - k * tb; kk = k; }
      else if (tb > k * ta) { g = -(tb - k * ta); kk = k; }
      else return;
      const ka = Math.max(ea.K, ea.m.k0 * 0.05) * (1 + ea.L / ea.l0 - 1) / ea.l0, kb = Math.max(eb.K, eb.m.k0 * 0.05) * (eb.L / eb.l0) / eb.l0;
      let d = relaxStep * g / (ka + kk * kb);
      /* while it slides, the rope follows the pulley as it moves: the change of the two lengths since the last step, at the same strain
         (without it the rope lags behind and brakes a pulley running along the base) */
      if (FF && S.dt) {
        const P = s.node, vu = (u, sg) => sg * (S.vx[P] * u.ux + S.vy[P] * u.uy + S.vz[P] * u.uz) * S.dt;
        /* ea ends at the pulley, eb starts there */
        const ff = (vu(ea, 1) * ea.l0 / ea.L - vu(eb, -1) * eb.l0 / eb.L) / 2;
        if (ff * g > 0) d += ff;
      }
      const lim = 0.1 * Math.min(ea.l0, eb.l0);
      d = Math.max(-lim, Math.min(lim, d));
      s.moved += pass(S, s, d);
    }
  }

  const unitOf = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  /* ---------- building one rig ---------- */
  /* cfg: see README.md («Движок»). Returns the system with named nodes and the chains. */
  function build(cfg) {
    const S = System(), h0 = cfg.h || 1;
    S.hk = cfg.hk || null;
    const P = (v) => v.slice();
    const harness = Math.min(2, 0.05 * cfg.mass);
    const J = node(S, cfg.start || [0, 0, 0], true, cfg.mass - harness, "J"), Hn = node(S, cfg.start || [0, 0, 0], true, harness, "H");
    S.area[J] = cfg.cda ?? 0.4;
    S.J = J; S.H = Hn; S.bodyC = 2 * BODY_DAMP * Math.sqrt(K_BODY * cfg.mass); S.bodyF = 0;
    S.wind = cfg.wind && (cfg.wind[0] || cfg.wind[1]) ? cfg.wind : null; S.lift = cfg.lift || 0; S.trackOff = false; S.head = cfg.wall ? [cfg.wall.n[0], cfg.wall.n[1], 0] : [1, 0, 0];
    S.contours = [];
    cfg.contours.forEach((ct, ci) => {
      /* a pendulum: the jump rope tied straight to an anchor, no base and no pulley */
      if (ct.anchor) {
        const A = node(S, P(ct.anchor), true, 0), jl = ct.jump.tramos.reduce((s, t) => s + t.len, 0), hj = Math.max(1, Math.min(2, jl / 25)) * h0;
        let id = ci * 1000, FA = null;
        const jp = ct.jump.tramos.map(t => ({ l0: t.len, mat: t.mat, back: t.back || null, ratio: t.ratio || 1, tramo: ++id }));
        if (ct.ext) {
          /* the anchor turns the jump rope to a far anchor; the knot sits 0.5 m before the anchor, on the jumper's side */
          const lead = 0.5, e = ct.ext.tramos[0], len = Math.hypot(...ct.ext.far.map((v, k) => v - ct.anchor[k]));
          FA = node(S, P(ct.ext.far), true, 0);
          jp[0] = { ...jp[0], l0: Math.max(0.2, jp[0].l0 - lead) };
          const all = [{ l0: len + lead, mat: e.mat, back: e.back || null, ratio: e.ratio || 1, tramo: ++id }, ...jp];
          const [p1, p2] = cut(all, [len]);
          const c1 = chain(S, "extP", ci, "extP", FA, A, p1, hj), c2 = chain(S, "jump", ci, "jump", A, Hn, p2, hj);
          S.sliders.push({ a: c1, b: c2, node: A, mu: ct.ext.mu, moved: 0, pulley: false, redirect: true, fixed: false });
        } else chain(S, "jump", ci, "jump", A, Hn, jp, hj);
        S.contours.push({ A, B: null, P: A, RA: null, RB: null, FA, FB: null, S: null, SF: null, T0: 0, chains: S.chains.filter(c => c.contour === ci), slider: null, dir: [1, 0, 0], pendulum: true });
        return;
      }
      /* A-bases (user, 15.12.2026): two pairs of bases from the upper anchors A1, A2 down to B1, B2, far apart; a pulley on each of
         the four ropes, the four joined by slings to a ring (the spider), the two jump ropes from the ring. The jump pulls the spider
         down the bases, the slings pull the pairs together, the bases stretch and brake it. The whole rig is counted at once
         (full weight): the spider joins all the ropes, so it is not two equal halves. A contour here is one base rope with its pulley
         and its sling (contour index k = 0, 1 for pair 1, 2, 3 for pair 2); the jump ropes are chains of contours 0 and 1. */
      if (ct.spider) {
        const sp = ct.spider, R = node(S, P(sp.R), false, sp.ringMass ?? 0.15);
        let id = ci * 1000, k = 0;
        sp.pairs.forEach((pr, pi) => {
          const T0 = (pr.T0 || 1) * 1000, grp = pi ? "base2" : "base";
          for (let r = 0; r < 2; r++, k++) {
            const A = node(S, P(pr.A), true, 0), B = node(S, P(pr.B), true, 0), Q = node(S, P(pr.Q), false, ct.pulley?.mass ?? 0.27);
            const pieces = pr.tramos.map(t => ({ l0: t.len / (1 + strainUnder(t, T0)), mat: t.mat, back: t.back || null, ratio: t.ratio || 1, tramo: ++id }));
            const total = pieces.reduce((a, q) => a + q.l0, 0), LA = Math.hypot(...pr.Q.map((v, j) => v - pr.A[j])), LB = Math.hypot(...pr.Q.map((v, j) => v - pr.B[j]));
            const [p1, p2] = cut(pieces, [total * LA / (LA + LB)]), hb = Math.max(h0, Math.min(2, (LA + LB) / 40) * h0);
            const c1 = chain(S, grp, k, grp, A, Q, p1, hb), c2 = chain(S, grp, k, grp, Q, B, p2, hb);
            const sl = { a: c1, b: c2, node: Q, mu: ct.pulley?.mu ?? 0.0517, moved: 0, pulley: true, redirect: false, spider: true };
            S.sliders.push(sl);
            /* rigid slings (user, 16.12.2026): a link that only pulls, with no stretch and no mass; a dynamic spider: a chain of its rope.
               The stiff Dyneema chain needed a time step of 0,13 ms and gave nothing a rigid link does not */
            if (sp.sling.rigid) S.links.push({ a: Q, b: R, L: sp.sling.len, contour: k, group: "sling", j: 0, T: 0, peak: 0, dead: false });
            else chain(S, "sling", k, "sling", Q, R, [{ l0: sp.sling.len, mat: sp.sling.mat, back: null, ratio: 1, tramo: ++id }], sp.sling.len);
            S.contours.push({ A, B, P: Q, RA: null, RB: null, FA: null, FB: null, S: null, SF: null, T0, chains: [c1, c2], slider: sl, spider: true, names: [`A${pi + 1}`, `B${pi + 1}`], dir: unitOf(pr.B.map((v, j) => v - pr.A[j])) });
          }
        });
        const jl = ct.jump.tramos.reduce((a, t) => a + t.len, 0), hj = Math.max(1, Math.min(2, jl / 25)) * h0;
        for (let j = 0; j < 2; j++) chain(S, "jump", j, "jump", R, Hn, ct.jump.tramos.map(t => ({ l0: t.len, mat: t.mat, back: t.back || null, ratio: t.ratio || 1, tramo: ++id })), hj);
        S.spiderRing = R;
        return;
      }
      /* the block system (user, 15.12.2026): one line from the upper anchor A down to the lower anchor N with the block on it.
         The upper half-base is tied to the block, the lower one runs over it and goes on as the jump rope (the reverse, the upper
         one over the block, was tried on 15.12.2026 and taken out: the rope hardly ever ran over the block).
         A knot on the jump rope right at the block stops against it: before the jump the lower half-base is held as if tied
         to the block, so both half-bases have the same pretension; in the jump the rope runs from it over the block to the jumper
         once the jump rope pulls harder. In the model the knot is the end of the 0,3 m piece of the
         half-base past the block: shorter than the shortest element, so the rope cannot move towards the half-base at all. */
      if (ct.block) {
        const bl = ct.block, T0 = (bl.T0 || 1) * 1000;
        const A = node(S, P(bl.A), true, 0), N = node(S, P(bl.N), true, 0);
        const Pn = node(S, P(bl.P), false, ct.pulley?.mass ?? 0.3);
        let id = ci * 1000;
        const un = (t, T) => t.len / (1 + strainUnder(t, T));
        const part = (list, from) => {
          const L = Math.hypot(...bl.P.map((v, k) => v - from[k])), total = list.reduce((a, t) => a + t.len, 0);
          return list.map(t => ({ l0: un(t, T0) * L / total, mat: t.mat, back: t.back || null, ratio: t.ratio || 1, tramo: ++id }));
        };
        const Lu = Math.hypot(...bl.P.map((v, k) => v - bl.A[k])), Ln = Math.hypot(...bl.P.map((v, k) => v - bl.N[k]));
        const upP = part(bl.up, bl.A), lowP = part(bl.low, bl.N), gap = 0.3, last = lowP[lowP.length - 1];
        chain(S, "base", ci, "base", A, Pn, upP, Math.max(1, Math.min(3, Lu / 25)) * h0);
        const lc = chain(S, "stop", ci, "stop", N, Pn, lowP, Math.max(1, Math.min(3, Ln / 25)) * h0);
        const jl = ct.jump.tramos.reduce((a, t) => a + t.len, 0), hj = Math.max(1, Math.min(2, jl / 25)) * h0;
        const jp = [{ ...last, l0: gap }, ...ct.jump.tramos.map(t => ({ l0: t.len, mat: t.mat, back: t.back || null, ratio: t.ratio || 1, tramo: ++id }))];
        jp[1] = { ...jp[1], l0: Math.max(0.3, jp[1].l0 - gap) };
        const jc = chain(S, "jump", ci, "jump", Pn, Hn, jp, hj);
        S.sliders.push({ a: lc, b: jc, node: Pn, mu: ct.pulley?.mu ?? 0.0517, moved: 0, pulley: false, redirect: false, block: true });
        S.contours.push({ A, B: N, P: Pn, RA: null, RB: null, FA: null, FB: null, S: null, SF: null, T0, block: true, chains: S.chains.filter(c => c.contour === ci), slider: null, dir: unitOf(bl.N.map((v, k) => v - bl.A[k])) });
        return;
      }
      /* the skate block (user, 19.12.2026): one rope from the lower anchor N, where it is held, over the pulley of the block P, up over a
         pulley at the upper anchor A and back down to the block, tied there; the jump rope is tied to the block. Three chains of one rope
         that passes over both pulleys. Nothing can stretch it before the jump: hauled in, it only lifts the block. So it is rigged by the
         distance from A to the block at rest (pretension), and its tension then comes from the weight of the block and of the ropes */
      if (ct.skate) {
        const sk = ct.skate, dist = (a, b) => Math.hypot(...a.map((v, k) => v - b[k]));
        const A = node(S, P(sk.A), true, 0), N = node(S, P(sk.N), true, 0), Pn = node(S, P(sk.P), false, (ct.pulley?.mass ?? 0.3) + (sk.weight || 0));
        let id = ci * 1000;
        /* the jump rope and the end of the rope that comes back from A are tied together at K, on a sling from the pulley (user, 19.12.2026), as the
           stopper and the jump rope below a pulley. K stays on the side of A: the returning strand pulls it there, the rope to N pulls the pulley away */
        const Ln = sk.ln || dist(sk.P, sk.N), Lu = dist(sk.P, sk.A), leg = ct.leg > 0 ? Math.min(ct.leg, 0.8 * Lu) : 0, Kn = leg ? node(S, sk.P.map((v, k) => v + leg * (sk.A[k] - v) / Lu), false, 0.1) : Pn, total = sk.tramos.reduce((a, t) => a + t.len, 0);
        if (leg) S.links.push({ a: Pn, b: Kn, L: leg, contour: ci, group: "leg", j: 0, T: 0, peak: 0, dead: false });
        const pieces = sk.tramos.map(t => ({ l0: t.len * (Ln + 2 * Lu - leg) / total, mat: t.mat, back: t.back || null, ratio: t.ratio || 1, tramo: ++id }));
        const [p1, p2, p3] = cut(pieces, [Ln, Ln + Lu]), size = L => Math.max(1, Math.min(3, L / 25)) * h0;
        const c1 = chain(S, "base", ci, "base", N, Pn, p1, size(Ln)), c2 = chain(S, "base", ci, "base", Pn, A, p2, size(Lu)), c3 = chain(S, "base", ci, "base", A, Kn, p3, size(Lu));
        const jl = ct.jump.tramos.reduce((a, t) => a + t.len, 0), hj = Math.max(1, Math.min(2, jl / 25)) * h0;
        chain(S, "jump", ci, "jump", Kn, Hn, ct.jump.tramos.map(t => ({ l0: t.len, mat: t.mat, back: t.back || null, ratio: t.ratio || 1, tramo: ++id })), hj);
        const mu = ct.pulley?.mu ?? 0.0517;
        /* the knot (user, 19.12.2026) right above the pulley of the block: the rope cannot run out towards the lower anchor, so the block does not
           go up; running the other way it takes the knot to the pulley at A, which is as far as the block can go down: to twice the distance */
        S.sliders.push({ a: c1, b: c2, node: Pn, mu, moved: 0, pulley: false, redirect: false, block: true, skate: true, ...(sk.knot ? { max: 0 } : {}) }, { a: c2, b: c3, node: A, mu, moved: 0, pulley: false, redirect: false, block: true, skate: true, ...(sk.knot ? { min: 0.3 - Lu, room: Lu } : {}) });
        S.contours.push({ A, B: N, P: Pn, RA: null, RB: null, FA: null, FB: null, S: null, SF: null, T0: (sk.T0 || 0) * 1000, skate: sk.up, knot: !!sk.knot, chains: S.chains.filter(c => c.contour === ci), slider: null, dir: unitOf(sk.N.map((v, k) => v - sk.A[k])) });
        return;
      }
      /* the Polish rig (user, 16.12.2026): a pulley Q rolls freely on the inclined base A–B; the secondary base runs from its anchor C
         to Q and is tied there; a pulley R rolls freely on the secondary, the jump rope hangs from R. Nothing holds Q but the secondary,
         nothing holds R but the jump rope: before the jump Q has run down the base until the secondary is tight, R sits where the
         secondary sags most or where the jump rope, held at the exit, keeps it. In the jump the secondary takes the catch and passes it
         to the base, Q runs along the base, R along the secondary */
      if (ct.polish) {
        const pl = ct.polish, T0 = (pl.T0 || 1) * 1000, mu = ct.pulley?.mu ?? 0.0517, pm = ct.pulley?.mass ?? 0.27;
        const A = node(S, P(pl.A), true, 0), B = node(S, P(pl.B), true, 0), C = node(S, P(pl.C), true, 0);
        const Q = node(S, P(pl.Q), false, pm + 0.1), R = node(S, P(pl.R), false, ct.rMass ?? pm);
        let id = ci * 1000;
        const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), sum = ps => ps.reduce((a, q) => a + q.l0, 0);
        const mk = (t, l0) => ({ l0, mat: t.mat, back: t.back || null, ratio: t.ratio || 1, tramo: ++id });
        /* the base at its pretension, as the other bases; the secondary as long as it is tied (unstretched) */
        const bp = pl.tramos.map(t => mk(t, t.len / (1 + strainUnder(t, T0)))), LA = dist(pl.A, pl.Q), LB = dist(pl.Q, pl.B);
        const [b1, b2] = cut(bp, [sum(bp) * LA / (LA + LB)]), hb = Math.max(h0, Math.min(2, (LA + LB) / 40) * h0);
        const c1 = chain(S, "base", ci, "base", A, Q, b1, hb), c2 = chain(S, "base", ci, "base", Q, B, b2, hb);
        const sp = pl.sec.map(t => mk(t, t.len)), LC = dist(pl.C, pl.R), LQ = dist(pl.R, pl.Q);
        const [s1, s2] = cut(sp, [sum(sp) * LC / (LC + LQ)]), hs = Math.max(h0, Math.min(3, (LC + LQ) / 25) * h0);
        const d1 = chain(S, "sec", ci, "sec", C, R, s1, hs), d2 = chain(S, "sec", ci, "sec", R, Q, s2, hs);
        /* knot (18.12.2026): the jump rope tied to the secondary at R, nothing slides there */
        const sl = { a: c1, b: c2, node: Q, mu, moved: 0, pulley: true, redirect: false, free: true }, sr = { a: d1, b: d2, node: R, mu, moved: 0, pulley: true, redirect: false, free: true, rq: Q, fixed: !!ct.knot };
        S.sliders.push(sl, sr);
        const jl = ct.jump.tramos.reduce((a, t) => a + t.len, 0), hj = Math.max(1, Math.min(2, jl / 25)) * h0;
        let FJ = null;
        if (ct.jext) {
          /* the extension of the jump rope from the knot on the secondary, as on a base (below): one rope over the pulley at R to the anchor J */
          const e = ct.jext.tramos[0], lenE = dist(ct.jext.far, pl.R), jp = ct.jump.tramos.map(t => mk(t, t.len));
          const same = e.mat === ct.jump.tramos[0].mat && !e.back && !ct.jump.tramos[0].back, lead = same ? 0 : 0.5;
          FJ = node(S, P(ct.jext.far), true, 0);
          jp[0] = { ...jp[0], l0: Math.max(0.2, jp[0].l0 - lead) };
          const all = [{ l0: lenE + lead, mat: e.mat, back: e.back || null, ratio: e.ratio || 1, tramo: same ? jp[0].tramo : ++id }, ...jp];
          const [p1, p2] = cut(all, [lenE]);
          const e1 = chain(S, "extJ", ci, "extJ", FJ, R, p1, Math.max(hj, Math.min(3, lenE / 25) * h0)), e2 = chain(S, "jump", ci, "jump", R, Hn, p2, hj);
          S.sliders.push({ a: e1, b: e2, node: R, mu: ct.jext.mu, moved: 0, pulley: false, redirect: true, fixed: false });
        } else chain(S, "jump", ci, "jump", R, Hn, ct.jump.tramos.map(t => mk(t, t.len)), hj);
        S.contours.push({ A, B, P: Q, R, RA: null, RB: null, FA: null, FB: null, S: C, SF: null, FJ, T0, chains: S.chains.filter(c => c.contour === ci), slider: sl, polish: true, dir: unitOf(pl.B.map((v, k) => v - pl.A[k])) });
        return;
      }
      const b = ct.base, T0 = (b.T0 || 1) * 1000;
      const A = node(S, P(b.A), true, 0), B = node(S, P(b.B), true, 0);
      /* unstretched lengths at the pretension; one tramo id per tramo of the whole contour */
      let id = ci * 1000;
      const un = (t) => t.len / (1 + strainUnder(t, T0));
      const piece = (t, len) => ({ l0: len, mat: t.mat, back: t.back || null, ratio: t.ratio || 1, tramo: t.tramo });
      const exA = b.extA, exB = b.extB;
      const tramA = exA ? { ...exA.tramos[0], tramo: ++id } : null, tramB = exB ? { ...exB.tramos[0], tramo: ++id } : null;
      const baseTr = b.tramos.map(t => ({ ...t, tramo: ++id }));
      const lead = 0.5;
      const pieces = [];
      let sA = 0, sB = 0;
      if (tramA) { const lenA = Math.hypot(...exA.far.map((v, k) => v - b.A[k])); pieces.push(piece(tramA, un({ ...tramA, len: lenA + lead }))); sA = un({ ...tramA, len: lenA }); }
      const inner = baseTr.map((t, k) => {
        let len = t.len;
        if (k === 0 && tramA) len -= lead;
        if (k === baseTr.length - 1 && tramB) len -= lead;
        return piece(t, un({ ...t, len: Math.max(0.2, len) }));
      });
      if (tramA) inner[0] = { ...inner[0] };
      pieces.push(...inner);
      if (tramB) { const lenB = Math.hypot(...exB.far.map((v, k) => v - b.B[k])); pieces.push(piece(tramB, un({ ...tramB, len: lenB + lead }))); sB = un({ ...tramB, len: lenB }); }
      const total = pieces.reduce((s, p) => s + p.l0, 0);
      /* where the pulley sits at first: given (fraction of A–B), or in the middle */
      const baseLen = total - sA - sB, frac = ct.pulleyAt ?? 0.5;
      let sP = sA + frac * baseLen;
      /* not on a knot */
      let acc = 0;
      for (const p of pieces) { if (Math.abs(acc - sP) < 0.05) sP += 0.1; acc += p.l0; }
      const posP = b.A.map((v, k) => v + frac * (b.B[k] - v) - (k === 2 ? 0.02 * baseLen : 0));
      const Pn = node(S, posP, false, ct.pulley?.mass ?? 0.4);
      const cuts = [], joints = [];
      let RA = null, RB = null, FA = null, FB = null;
      if (tramA) { FA = node(S, P(exA.far), true, 0); RA = A; cuts.push(sA); joints.push(FA, RA); } else joints.push(A);
      cuts.push(sP); joints.push(Pn);
      if (tramB) { FB = node(S, P(exB.far), true, 0); RB = B; cuts.push(total - sB); joints.push(RB, FB); } else joints.push(B);
      /* at most 2 m (h0 1): a base of 200 m at 4 m was 1,7 % off in G, at 2 m 0,0 % (16.12.2026) */
      const parts = cut(pieces, cuts), hb = Math.max(h0, Math.min(2, baseLen / 40) * h0);
      const chains = parts.map((ps, k) => {
        const group = tramA && k === 0 ? "extA" : tramB && k === parts.length - 1 ? "extB" : "base";
        return chain(S, group, ci, group, joints[k], joints[k + 1], ps, group === "base" ? hb : Math.max(h0, hb));
      });
      chains.forEach((c, k) => {
        if (k < chains.length - 1) {
          const node = joints[k + 1], mu = node === Pn ? (ct.pulley?.mu ?? 0.05175) : node === RA ? exA.mu : exB.mu;
          S.sliders.push({ a: c, b: chains[k + 1], node, mu, moved: 0, pulley: node === Pn, redirect: node !== Pn, fixed: node === Pn && !!ct.knot });
        }
      });
      /* the stopper and the jump rope tied together below the pulley (user, 18.12.2026): a sling from the pulley to their knot K, a link
         that only pulls, with no stretch and no mass, as the slings of the spider; leg 0: both hang from the pulley itself */
      const leg = ct.stop && ct.leg > 0 ? ct.leg : 0;
      let Kn = Pn;
      if (leg) {
        const to = cfg.start || [0, 0, 0], d = to.map((v, k) => v - posP[k]), dl = Math.hypot(...d) || 1;
        Kn = node(S, posP.map((v, k) => v + leg * d[k] / dl), false, 0.1);
        S.links.push({ a: Pn, b: Kn, L: leg, contour: ci, group: "leg", j: 0, T: 0, peak: 0, dead: false });
      }
      /* jump rope from the pulley to the jumper */
      const jl = ct.jump.tramos.reduce((s, t) => s + t.len, 0), hj = Math.max(1, Math.min(2, jl / 25)) * h0;
      let FJ = null;
      if (ct.jext) {
        /* the extension of the jump rope (user, 16.12.2026): a pulley clipped into a knot on the base, the jump rope runs through it
           freely and goes on to its own anchor. One rope if the extension is of the jump rope's own rope (no knot); otherwise the
           two are tied 0,5 m before the pulley, on the jumper's side, as in the extension of the pendulum */
        const e = ct.jext.tramos[0], lenE = Math.hypot(...ct.jext.far.map((v, k) => v - posP[k])), jp = ct.jump.tramos.map(t => piece({ ...t, tramo: ++id }, t.len));
        const same = e.mat === ct.jump.tramos[0].mat && !e.back && !ct.jump.tramos[0].back, lead = same ? 0 : 0.5;
        FJ = node(S, P(ct.jext.far), true, 0);
        jp[0] = { ...jp[0], l0: Math.max(0.2, jp[0].l0 - lead) };
        const all = [{ l0: lenE + lead, mat: e.mat, back: e.back || null, ratio: e.ratio || 1, tramo: same ? jp[0].tramo : ++id }, ...jp];
        const [p1, p2] = cut(all, [lenE]);
        const c1 = chain(S, "extJ", ci, "extJ", FJ, Pn, p1, Math.max(hj, Math.min(3, lenE / 25) * h0)), c2 = chain(S, "jump", ci, "jump", Pn, Hn, p2, hj);
        S.sliders.push({ a: c1, b: c2, node: Pn, mu: ct.jext.mu, moved: 0, pulley: false, redirect: true, fixed: false });
      } else chain(S, "jump", ci, "jump", Kn, Hn, ct.jump.tramos.map(t => piece({ ...t, tramo: ++id }, t.len)), hj);
      /* stopper from the pulley to its anchor, maybe over a redirect */
      let Sa = null, SF = null;
      if (ct.stop) {
        const st = ct.stop;
        Sa = node(S, P(st.S), true, 0);
        const sp = st.tramos.map(t => piece({ ...t, tramo: ++id }, t.len)), hs = Math.max(1, Math.min(3, sp.reduce((s, p) => s + p.l0, 0) / 25)) * h0;
        if (st.ext) {
          SF = node(S, P(st.ext.far), true, 0);
          const tr = { ...st.ext.tramos[0], tramo: ++id }, len = Math.hypot(...st.ext.far.map((v, k) => v - st.S[k]));
          sp[sp.length - 1] = { ...sp[sp.length - 1], l0: Math.max(0.2, sp[sp.length - 1].l0 - lead) };
          const all = [...sp, piece(tr, un({ ...tr, len }) + lead)], at = sp.reduce((s, p) => s + p.l0, 0) + lead;
          /* the knot between the stopper and its extension sits 0.5 m before the redirect */
          const [p1, p2] = cut(all, [at]);
          const c1 = chain(S, "stop", ci, "stop", Kn, Sa, p1, hs), c2 = chain(S, "extS", ci, "extS", Sa, SF, p2, hs);
          S.sliders.push({ a: c1, b: c2, node: Sa, mu: st.ext.mu, moved: 0, pulley: false });
        } else chain(S, "stop", ci, "stop", Kn, Sa, sp, hs);
      }
      S.contours.push({ A, B, P: Pn, RA, RB, FA, FB, FJ, S: Sa, SF, T0, chains: S.chains.filter(c => c.contour === ci), slider: S.sliders.find(s => s.node === Pn), held: !!ct.held, dir: b.B.map((v, k) => (v - b.A[k]) / Math.hypot(...b.B.map((w, j) => w - b.A[j]))) });
    });
    masses(S);
    return S;
  }

  /* ---------- the rig at rest, the jumper holding the jump rope at the exit ---------- */
  function relax(S, maxIt, tolN) {
    const { fx, fy, fz } = S; let mf = new Float64Array(S.n + 256);
    let before = 0, it = 0, res = Infinity;
    const fict = () => {
      mf.fill(0);
      for (const c of S.chains) for (const e of c.els) {
        const k = (Math.max(e.K, e.m.k0) / e.l0 + e.T / Math.max(e.L, 1e-3)) * 1.2;
        mf[e.a] += k; mf[e.b] += k;
      }
    };
    for (it = 0; it < maxIt; it++) {
      const { x, y, z, vx, vy, vz } = S;
      forces(S, false);
      if (S.n > mf.length) mf = new Float64Array(S.n + 256);
      if (it % 20 === 0) fict();
      /* the stopper evens out over its redirect (no friction while rigging); the base pulley is placed by setup(),
         a base extension is tensioned on its own by pretension() */
      if (it % 4 === 0) for (const s of S.sliders) if (!s.skate && ((!s.pulley && !s.redirect) || s.spider || s.free)) { const mu = s.mu; s.mu = 0; slide1(S, s, s.block ? 0.25 : 0.5); s.mu = mu; }
      let ke = 0; res = 0;
      for (let i = 0; i < S.n; i++) {
        if (S.fixed[i] || !(mf[i] > 0)) continue;
        vx[i] += fx[i] / mf[i]; vy[i] += fy[i] / mf[i]; vz[i] += fz[i] / mf[i];
        const v = Math.sqrt(vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i]); if (v > VMAX) { vx[i] *= VMAX / v; vy[i] *= VMAX / v; vz[i] *= VMAX / v; }
        ke += mf[i] * (vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i]);
        res = Math.max(res, Math.abs(fx[i]), Math.abs(fy[i]), Math.abs(fz[i]));
      }
      if (res < tolN && it > 50) break;
      /* the rope of a skate block runs over its pulleys with a speed of its own, as the nodes do: metres of it have to pass under a pull of a few
         newtons, and shifted by the difference of the tensions alone it never got there */
      for (const s of S.sliders) if (s.skate) { const a = s.a.els[s.a.els.length - 1], b = s.b.els[0], k = 1.5 * (Math.max(a.K, a.m.k0) / a.l0 + Math.max(b.K, b.m.k0) / b.l0); s.rv = kept(s, (s.rv || 0) + (a.T - b.T) / k); ke += k * s.rv * s.rv; }
      if (ke < before) { for (let i = 0; i < S.n; i++) vx[i] = vy[i] = vz[i] = 0; for (const s of S.sliders) s.rv = 0; before = 0; continue; }
      for (const s of S.sliders) if (s.skate && s.rv) { const lim = 0.1 * Math.min(s.a.els[s.a.els.length - 1].l0, s.b.els[0].l0), d = Math.max(-lim, Math.min(lim, s.rv)); s.moved += pass(S, s, kept(s, d)); }
      before = ke;
      if (S.links.length) linkVel(S, 1, mf);
      for (let i = 0; i < S.n; i++) if (!S.fixed[i] && mf[i] > 0) { x[i] += vx[i]; y[i] += vy[i]; z[i] += vz[i]; }
    }
    for (let i = 0; i < S.n; i++) S.vx[i] = S.vy[i] = S.vz[i] = 0;
    return { it, res };
  }
  /* rigid links (the slings of a rigid spider): after the velocities of a step, impulses along each link keep it from getting longer
     than L at the end of the step; they only pull. Projected Gauss–Seidel, 8 sweeps (four links share the ring). In the rest
     (dynamic relaxation) dt = 1 and the fictitious masses: the impulse is then the force. T = impulse / dt */
  function linkVel(S, dt, mf) {
    const { x, y, z, vx, vy, vz } = S, L = S.links;
    const wOf = i => S.fixed[i] ? 0 : mf ? (mf[i] > 0 ? 1 / mf[i] : 0) : S.inv[i];
    for (const l of L) l.j = 0;
    for (let it = 0; it < 8; it++) for (const l of L) {
      if (l.dead) continue;
      const a = l.a, b = l.b, wa = wOf(a), wb = wOf(b), w = wa + wb;
      if (!w) continue;
      const dx = x[b] - x[a], dy = y[b] - y[a], dz = z[b] - z[a], d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d < 1e-9) continue;
      const ux = dx / d, uy = dy / d, uz = dz / d, rv = (vx[b] - vx[a]) * ux + (vy[b] - vy[a]) * uy + (vz[b] - vz[a]) * uz;
      const nj = Math.max(0, l.j + (rv - (l.L - d) / dt) / w), dj = nj - l.j;
      if (!dj) continue;
      l.j = nj;
      vx[a] += wa * dj * ux; vy[a] += wa * dj * uy; vz[a] += wa * dj * uz; vx[b] -= wb * dj * ux; vy[b] -= wb * dj * uy; vz[b] -= wb * dj * uz;
    }
    /* the peak over 5 ms: a light pulley snapping the link straight gives an impulse in one step that a real sling, stretching a
       little, spreads (b1 of the A-bases: 4,4 kN in one step) */
    for (const l of L) { l.T = l.j / dt; if (!mf) { l.Tf = (l.Tf || 0) + (l.T - (l.Tf || 0)) * Math.min(1, dt / 0.005); if (l.Tf > l.peak) l.peak = l.Tf; } }
  }
  const baseChains = ct => ct.chains.filter(c => c.group === "base");
  /* tension of the base at its upper anchor A (the anchor itself, or the redirect there, past the 0.5 m lead) */
  const tensionAtA = ct => { const els = baseChains(ct)[0].els, k = els.findIndex(e => e.tramo !== els[0].tramo); return els[ct.RA !== null && k > 0 ? k : 0].T; };
  /* the pulley sits where the base pulls equally from both sides (no friction while rigging) */
  const imbalance = ct => { const s = ct.slider; return s.a.els[s.a.els.length - 1].T - s.b.els[0].T; };
  function movePulley(S, ct, D) {
    const s = ct.slider, h = Math.min(s.a.h, s.b.h);
    let moved = 0;
    while (Math.abs(D - moved) > 1e-4) {
      const step = Math.max(-0.25 * h, Math.min(0.25 * h, D - moved)), got = pass(S, s, step);
      if (!got) break;
      moved += got;
    }
    S.x[ct.P] += moved * ct.dir[0]; S.y[ct.P] += moved * ct.dir[1]; S.z[ct.P] += moved * ct.dir[2];
    return moved;
  }
  /* every part (the base, each extension) is brought to the pretension on its own, by scaling its unstretched length:
     a straight series of springs needs δ = ΔT·Σ(l0/K)/Σl0; the sag makes it softer, so this undershoots and converges */
  function pretension(S) {
    let worst = 0;
    const fit = (chains, T, T0) => {
      const err = (T - T0) / T0;
      worst = Math.max(worst, Math.abs(err));
      if (Math.abs(err) < 0.01) return;
      let comp = 0, len = 0;
      for (const c of chains) for (const e of c.els) { const K = Math.max(e.K, e.m.k0 * 0.05) * (e.L / e.l0); comp += e.l0 / K; len += e.l0; }
      const sc = 1 + Math.max(-0.05, Math.min(0.05, (T - T0) * comp / len));
      for (const c of chains) for (const el of c.els) el.l0 *= sc;
    };
    for (const ct of S.contours) {
      if (ct.pendulum) continue;
      if (ct.skate) {
        /* rope in or out at the lower anchor until the block hangs `skate` metres from A; how far it goes per metre of rope: from the last try */
        if (ct.knot) { fit([ct.chains[0]], ct.chains[0].els[ct.chains[0].els.length - 1].T, ct.T0); continue; }
        const c = ct.chains[0], d = Math.hypot(S.x[ct.P] - S.x[ct.A], S.y[ct.P] - S.y[ct.A], S.z[ct.P] - S.z[ct.A]), err = (d - ct.skate) / ct.skate, sum = c => c.els.reduce((a, e) => a + e.l0, 0), L = sum(ct.chains[0]) + sum(ct.chains[1]) + sum(ct.chains[2]);
        worst = Math.max(worst, Math.abs(err));
        if (Math.abs(err) < 0.01) continue;
        const was = ct.fitS; let k = was?.k ?? 2;
        if (was && Math.abs(d - was.d) > 1e-4) k = Math.max(0.3, Math.min(40, (L - was.L) / (d - was.d)));
        ct.fitS = { L, d, k };
        const l1 = sum(c), dL = Math.max(-0.3 * l1, Math.min(0.3 * l1, (ct.skate - d) * k));
        for (const e of c.els) e.l0 *= 1 + dL / l1;
        continue;
      }
      if (ct.spider) { fit(ct.chains, ct.chains[0].els[0].T, ct.T0); continue; }
      fit(baseChains(ct), tensionAtA(ct), ct.T0);
      if (ct.block) { const c = ct.chains.find(c => c.group === "stop"); fit([c], c.els[c.els.length >> 1].T, ct.T0); continue; }
      for (const g of ["extA", "extB"]) {
        const c = ct.chains.find(c => c.group === g);
        if (c) fit([c], c.els[c.els.length >> 1].T, ct.T0);
      }
    }
    masses(S);
    return worst;
  }
  function setup(S) {
    let its = 0, info;
    const go = n => { info = relax(S, n, 0.2); its += info.it; };
    for (let round = 0; round < 12; round++) { go(round ? 4000 : 12000); if (pretension(S) < 0.01) break; }
    /* regula falsi on the place of each pulley */
    for (const ct of S.contours) {
      /* held: the jumper keeps the pulleys up the inclined base, the stopper still slack; they run once he jumps */
      if (!ct.slider || ct.slider.fixed || ct.held || ct.spider || ct.polish) continue;
      const tol = 0.3 + 2e-5 * ct.T0;
      let f = imbalance(ct);
      if (Math.abs(f) < tol) continue;
      let x = 0, lo = null, hi = null, step = 2 * Math.sign(f);
      for (let k = 0; k < 18 && Math.abs(f) >= tol; k++) {
        if (f > 0) lo = [x, f]; else hi = [x, f];
        let next;
        if (lo && hi) next = lo[0] - lo[1] * (hi[0] - lo[0]) / (hi[1] - lo[1]);
        else { next = x + step; step *= 2; }
        const moved = movePulley(S, ct, next - x);
        x += moved;
        go(4000);
        f = imbalance(ct);
        if (Math.abs(moved) < 1e-3 && Math.abs(next - x) > 1e-3) break; /* stopped by a knot or an end */
      }
    }
    /* pre: how far the pretension was off at the end (a base near the least tension its weight allows is not reached, 18.12.2026) */
    let pre = 1;
    for (let round = 0; round < 8; round++) { pre = pretension(S); if (pre < 0.01) break; go(4000); }
    /* the rope keeps the strain of the pretension as its history */
    for (const c of S.chains) for (const e of c.els) { e.em = Math.max(0, e.L / e.l0 - 1); e.bem = e.bk ? Math.max(0, (e.L / e.l0) / e.ratio - 1) : 0; e.peak = e.T; }
    return { it: its, res: info.res, pre };
  }

  /* ---------- the rig at rest, once for many jumps ---------- */
  /* the rest does not depend on the jumper (the exit holds the rope), so it is counted once and copied */
  function prepare(cfg) { const S = build(cfg); S.info = setup(S); return S; }
  function clone(S0, map = null) {
    const S = { ...S0, free: S0.free.slice(), names: { ...S0.names }, links: (S0.links || []).map(l => ({ ...l })) };
    for (const a of ARRAYS) S[a] = S0[a].slice();
    S.fixed = S0.fixed.slice();
    const cm = new Map();
    S.chains = S0.chains.map(c => { const d = { ...c, nodes: c.nodes.slice(), els: c.els.map(e => ({ ...e })) }; cm.set(c, d); return d; });
    S.sliders = S0.sliders.map(s => ({ ...s, a: cm.get(s.a), b: cm.get(s.b) }));
    S.contours = S0.contours.map(ct => ({ ...ct, chains: ct.chains.map(c => cm.get(c)), slider: ct.slider ? S.sliders[S0.sliders.indexOf(ct.slider)] : null }));
    return S;
  }
  /* two equal contours from one: every node of the first, but the jumper, is copied */
  function twin(S0) {
    const S = clone(S0);
    while (S.x.length < S.n * 2 + 64) grow(S);
    const map = new Map([[S.J, S.J], [S.H, S.H]]), copy = i => {
      if (!map.has(i)) {
        const j = S.n++;
        for (const a of ["x", "y", "z", "vx", "vy", "vz", "m", "own", "inv", "area"]) S[a][j] = S[a][i];
        S.fixed[j] = S.fixed[i]; map.set(i, j);
      }
      return map.get(i);
    };
    const cm = new Map();
    for (const c of S.chains.filter(c => c.contour === 0)) {
      const d = { ...c, contour: 1, nodes: c.nodes.map(copy), els: c.els.map(e => ({ ...e, a: copy(e.a), b: copy(e.b), tramo: e.tramo + 1e5 })) };
      cm.set(c, d); S.chains.push(d);
    }
    for (const l of S.links.slice()) if (l.contour === 0) S.links.push({ ...l, a: copy(l.a), b: copy(l.b), contour: 1 });
    for (const s of S.sliders.slice()) if (cm.has(s.a)) S.sliders.push({ ...s, a: cm.get(s.a), b: cm.get(s.b), node: copy(s.node) });
    const ct = S.contours[0], m = i => i === null || i === undefined ? i : copy(i);
    S.contours.push({ ...ct, A: m(ct.A), B: m(ct.B), P: m(ct.P), R: m(ct.R), RA: m(ct.RA), RB: m(ct.RB), FA: m(ct.FA), FB: m(ct.FB), S: m(ct.S), SF: m(ct.SF), chains: [...cm.values()], slider: ct.slider ? S.sliders[S.sliders.length - S0.sliders.length + S0.sliders.indexOf(ct.slider)] : null });
    masses(S);
    return S;
  }

  /* ---------- the jump ---------- */
  /* distance along the rope from a pulley to the nearest knot (a change of tramo); an anchor at the end is not a knot */
  function knotGap(s) {
    const tr = s.a.els[s.a.els.length - 1].tramo;
    let a = 0, b = 0, ka = Infinity, kb = Infinity;
    for (let k = s.a.els.length - 1; k >= 0; k--) { const e = s.a.els[k]; if (e.tramo !== tr) { ka = a; break; } a += e.L; }
    for (const e of s.b.els) { if (e.tramo !== tr) { kb = b; break; } b += e.L; }
    return Math.min(ka, kb);
  }
  /* time step: the stiffest element against its lightest node */
  /* 5 µs (2e-5 before 23.12.2026): the ropes of the catalogue ask for 20 µs and more; lighter and stiffer ones of the user's are counted
     up to 4 times slower instead of wrongly. A step 6 times longer than the rope asks for still held in the tests; beyond it the run is unstable */
  const DT_MIN = 5e-6, DT_OVER = 6;
  function stepOf(S) {
    let dt = 2e-3;
    const sliding = new Set(S.sliders.flatMap(s => [s.a, s.b]));
    for (const c of S.chains) if (!c.dead) for (const e of c.els) {
      load(e.m, Math.max((e.L || e.l0) / e.l0 - 1, 0.02) * 1.5);
      /* next to a pulley an element can shrink to 0.35 of its size */
      const l = sliding.has(c) ? Math.min(e.l0, 0.35 * c.h) : e.l0, k = 2 * (Math.max(OUT[1], e.m.k0) + (e.bk ? e.bk.k0 : 0)) / l;
      const mn = Math.min(S.m[e.a] || Infinity, S.m[e.b] || Infinity, e.mu * l || Infinity);
      if (mn < Infinity) dt = Math.min(dt, 0.35 * Math.sqrt(mn / k), 0.5 * mn / (BETA * k));
    }
    /* the floor keeps a run short; below it the step is too long for the rope, so the least step asked for is kept (review 23.12.2026:
       a light stiff rope of the user's ran away or gave three times the force with no sign) */
    S.dtNeed = Math.min(S.dtNeed ?? Infinity, dt);
    return Math.max(dt, DT_MIN);
  }
  /* after the catch the jumper swings slowly: elements twice as long allow a step twice as long (15.12.2026: a jump from
     hundreds of metres swings for a minute, and the first catch needs the fine rope only while it lasts) */
  function coarsen(S) {
    for (const c of S.chains) {
      if (c.dead || c.els.length < 6) continue;
      for (let k = c.els.length - 3; k >= 1; k -= 2) if (c.els[k].tramo === c.els[k + 1].tramo && !c.els[k].bk && !c.els[k + 1].bk) join(S, c, k);
      c.h *= 2;
    }
    masses(S);
  }
  function run(cfg, prepared) {
    const t0 = Date.now();
    let S;
    if (prepared) {
      S = (cfg.contours.length > 1 && prepared.contours.length === 1) ? twin(prepared) : clone(prepared);
      const harness = Math.min(2, 0.05 * cfg.mass);
      S.own[S.J] = cfg.mass - harness; S.own[S.H] = harness; S.area[S.J] = cfg.cda ?? 0.4; S.bodyC = 2 * BODY_DAMP * Math.sqrt(K_BODY * cfg.mass);
      S.wind = cfg.wind && (cfg.wind[0] || cfg.wind[1]) ? cfg.wind : null; S.lift = cfg.lift || 0; S.trackOff = false; S.head = cfg.wall ? [cfg.wall.n[0], cfg.wall.n[1], 0] : [1, 0, 0];
    } else { S = build(cfg); S.info = setup(S); }
    const info = S.info, J = S.J, mass = cfg.mass;
    const rest = snapshot(S);
    /* a part that breaks as the jump starts (the same as at the start of the catch: nothing pulls before) */
    for (const br of cfg.breaks || []) {
      for (const c of S.chains) if (c.contour === br.contour && c.group === br.group) c.dead = true;
      for (const l of S.links) if (l.contour === br.contour && l.group === br.group) l.dead = true;
    }
    for (const l of S.links) l.peak = 0;
    /* the jumper lets go */
    S.fixed[J] = 0; S.fixed[S.H] = 0; masses(S);
    const v0 = cfg.v0 || [0, 0, 0];
    for (const i of [J, S.H]) { S.vx[i] = v0[0]; S.vy[i] = v0[1]; S.vz[i] = v0[2]; }
    let dt = stepOf(S);
    S.dt = dt;
    S.sn = new Uint8Array(S.n); for (const s of S.sliders) S.sn[s.node] = 1;
    /* rope passed while rigging is not a strain rate */
    for (const c of S.chains) for (const e of c.els) { e.dl0 = 0; e.hs = null; e.bhs = null; }
    const H = cfg.H, low = cfg.bodyLow ?? 1.5, wall = cfg.wall || null, tEnd = cfg.tEnd || 12;
    const pulleys = S.sliders.filter(s => s.pulley && !s.fixed);
    const r = { knots: pulleys.map(knotGap), knotsRest: pulleys.map(knotGap), dt, rest, setupIt: info.it, setupPre: info.pre ?? 0, peakF: 0, tPeak: 0, t1: null, freeFall: null, taut: null, lowZ: Infinity, tLow: 0, lowAt: null, peaks: {}, anchors: {}, pulley: 0, series: [], frames: [], wallMin: Infinity, wallT: null, wallV: 0, away: false, slides: [] };
    const rec = 0.005, frameEvery = cfg.frames ? 1 / 25 : Infinity, jumpCh = S.chains.filter(c => c.group === "jump");
    let next = 0, nextFrame = 0, steps = 0;
    const anchorNodes = [];
    for (const ct of S.contours) {
      const add = (name, i) => { if (i !== null && i !== undefined) anchorNodes.push([name + (S.contours.length > 1 && !ct.names ? " " + (S.contours.indexOf(ct) + 1) : ""), i]); };
      add(ct.names ? ct.names[0] : "A", ct.A); add(ct.names ? ct.names[1] : "B", ct.B); add("S", ct.S); add("A2", ct.FA); add("B2", ct.FB); add("S2", ct.SF); add("J", ct.FJ);
    }
    const fxA = new Float64Array(anchorNodes.length);
    let coarse = 0, lastCoarse = 0, held = 0;
    for (let t = 0; t <= tEnd; t += dt, steps++) {
      /* coarser rope once the catch is over and a long swing is left */
      if (coarse < 2 && r.taut !== null && t > r.tPeak + 1.5 && t - lastCoarse > 3 && tEnd - t > 6 && S.bodyF < 0.6 * r.peakF && !cfg.fine) {
        coarsen(S); coarse++; lastCoarse = t; dt = Math.min(2 * dt, stepOf(S)); S.dt = dt; r.coarse = (r.coarse || []).concat([+t.toFixed(2)]);
      }
      forces(S, true);
      slide(S, 0.25);
      /* the force on the jumper: the jump ropes at the jumper */
      const F = S.bodyF;
      /* tracking ends when the rope holds the jumper up with half his weight on the average of 0,2 s: a short jerk of a slack rope does not end it */
      if (S.lift && !S.trackOff) { held += (Math.max(0, F * S.bodyUp) - held) * Math.min(1, dt / 0.2); if (held > 0.5 * mass * G) { S.trackOff = true; r.trackEnd = t; } }
      if (F > r.peakF) { r.peakF = F; r.tPeak = t; }
      /* the free fall ends where the rope turns from pulling the jumper down (a long jump rope falls folded beside him and drags him)
         to holding him up (user, 15.12.2026): the last moment the rope did not pull up. It counts once the rope has held him up
         for 0,1 s without a break and with 0,1 G at least, so that a short jerk of the falling rope does not end the free fall */
      if (r.taut === null) {
        if (F * S.bodyUp <= 0.02 * mass * G) { r.upT = t; r.upZ = -S.z[J]; }
        else if (F * S.bodyUp > 0.1 * mass * G && t - (r.upT ?? 0) >= 0.1) { r.taut = r.upT ?? t; r.freeFall = r.upZ ?? -S.z[J]; }
      }
      if (steps % 20 === 0) pulleys.forEach((s, k) => { const d = knotGap(s); if (d < r.knots[k]) r.knots[k] = d; });
      /* the Polish rig: the pulley of the jump rope R against the end of the secondary, tied to the pulley Q (user, 18.12.2026).
         Each arrival at the end: how fast R closed in just before (along R → Q) and the force of the jump rope on the jumper then;
         the arrival with the largest product of the two is kept */
      if (steps % 20 === 0) for (const s of S.sliders) if (s.rq !== undefined && !s.b.dead) {
        const R = s.node, Q = s.rq, d = Math.hypot(S.x[Q] - S.x[R], S.y[Q] - S.y[R], S.z[Q] - S.z[R]) || 1e-9;
        const lmin = 0.35 * Math.min(s.a.h, s.b.h), end = s.b.els.length === 1 && s.b.els[0].l0 <= 1.05 * lmin;
        const v = ((S.vx[R] - S.vx[Q]) * (S.x[Q] - S.x[R]) + (S.vy[R] - S.vy[Q]) * (S.y[Q] - S.y[R]) + (S.vz[R] - S.vz[Q]) * (S.z[Q] - S.z[R])) / d;
        if (d < (r.rqGap ?? Infinity)) r.rqGap = d;
        if (end && !s.rqAt) {
          const hit = { v: Math.max(0, s.rqV || 0), F: S.bodyF / 1000, t, after: S.bodyF / 1000 };
          s.rqLast = hit;
          if (!r.rqHit || hit.v * hit.F > r.rqHit.v * r.rqHit.F) r.rqHit = hit;
        }
        /* the force on the jumper in the 0,5 s after an arrival: the jerk of the stop */
        if (s.rqLast && t - s.rqLast.t <= 0.5) s.rqLast.after = Math.max(s.rqLast.after, S.bodyF / 1000);
        s.rqAt = end; s.rqV = v;
      }
      /* the block systems: how much rope went over the block towards the jumper, at the most */
      if (steps % 20 === 0) for (const s of S.sliders) if (s.block) { r.passed = Math.max(r.passed || 0, -s.moved); if (s.room) r.knotTop = Math.min(r.knotTop ?? Infinity, s.room + s.moved); }
      /* reactions at the anchors */
      for (let k = 0; k < anchorNodes.length; k++) { const i = anchorNodes[k][1]; const f = Math.hypot(S.fx[i], S.fy[i], S.fz[i]); if (f > fxA[k]) fxA[k] = f; }
      /* the load on the pulley: the rope it rolls on, both sides (the base; on the Polish rig also R on the secondary) */
      for (const ct of S.contours) if (ct.skate) {
        const [c1, c2, c3] = ct.chains, at = (u, w) => { const e = u.els[u.els.length - 1], q = w.els[0]; return Math.hypot(q.T * q.ux - e.T * e.ux, q.T * q.uy - e.T * e.uy, q.T * q.uz - e.T * e.uz); };
        /* P on the block, A at the upper anchor */
        if (!c1.dead) { r.pulleyP = Math.max(r.pulleyP || 0, at(c1, c2)); r.pulleyA = Math.max(r.pulleyA || 0, at(c2, c3)); r.pulley = Math.max(r.pulleyP, r.pulleyA); }
      } else for (const [P, g1, g2] of ct.R !== undefined && ct.R !== null ? [[ct.P, "base", "base2"], [ct.R, "sec", "sec"]] : [[ct.P, "base", "base2"]]) {
        let px = 0, py = 0, pz = 0;
        for (const c of ct.chains) if (!c.dead && (c.group === g1 || c.group === g2)) {
          if (c.nodes[0] === P) { const e = c.els[0]; px += e.T * e.ux; py += e.T * e.uy; pz += e.T * e.uz; }
          if (c.nodes[c.nodes.length - 1] === P) { const e = c.els[c.els.length - 1]; px -= e.T * e.ux; py -= e.T * e.uy; pz -= e.T * e.uz; }
        }
        const F = Math.hypot(px, py, pz); r.pulley = Math.max(r.pulley, F);
        /* the Polish rig has two, each with its own load, for the dynamometer standing on one of them (22.12.2026) */
        if (ct.polish) { const k = P === ct.R ? "pulleyR" : "pulleyQ"; r[k] = Math.max(r[k] || 0, F); }
      }
      /* step */
      const { x, y, z, vx, vy, vz, fx, fy, fz, inv } = S;
      if (S.links.length) {
        for (let i = 0; i < S.n; i++) { const w = inv[i]; if (w) { vx[i] += dt * fx[i] * w; vy[i] += dt * fy[i] * w; vz[i] += dt * fz[i] * w; } }
        linkVel(S, dt, null);
        for (let i = 0; i < S.n; i++) if (inv[i]) { x[i] += dt * vx[i]; y[i] += dt * vy[i]; z[i] += dt * vz[i]; }
      } else for (let i = 0; i < S.n; i++) {
        const w = inv[i];
        if (!w) continue;
        vx[i] += dt * fx[i] * w; vy[i] += dt * fy[i] * w; vz[i] += dt * fz[i] * w;
        x[i] += dt * vx[i]; y[i] += dt * vy[i]; z[i] += dt * vz[i];
      }
      const zl = z[J] - low;
      if (zl < r.lowZ) { r.lowZ = zl; r.tLow = t; r.lowAt = [x[J], y[J], z[J]]; }
      if (wall) {
        const s = (x[J] - wall.at[0]) * wall.n[0] + (y[J] - wall.at[1]) * wall.n[1];
        if (s > 2) r.away = true;
        /* the way back counts only after the jumper has turned: before, the closest point was where he first passed 2 m
           out, and a long jump rope (where 5 % of it is over 2 m) read as a return to the wall every time (15.12.2026) */
        if (s > (r.sMax ?? -Infinity)) r.sMax = s;
        if (r.away && s < r.sMax - 0.5 && z[J] < -1 && s < r.wallMin) { r.wallMin = s; r.wallT = t; r.wallV = Math.hypot(vx[J], vy[J], vz[J]); r.wallZ = z[J]; }
      }
      if (t >= next) {
        /* the most loaded element of each part, kN per rope */
        let bT = 0, sT = 0, jT = 0;
        for (const c of S.chains) if (!c.dead) {
          const g = c.group;
          if (g === "base" || g === "base2" || g === "stop" || g === "sec" || g === "jump") { let m = 0; for (const e of c.els) if (e.T > m) m = e.T; if (g === "base") bT = Math.max(bT, m); else if (g === "stop" || g === "base2" || g === "sec") sT = Math.max(sT, m); else jT = Math.max(jT, m); }
        }
        r.series.push([+t.toFixed(3), F / (mass * G), +(bT / 1000).toFixed(3), +(sT / 1000).toFixed(3), +(jT / 1000).toFixed(3), +Math.hypot(vx[J], vy[J], vz[J]).toFixed(2)]); next += rec;
        if (cfg.trace) (r.trace || (r.trace = [])).push([t, ...anchorNodes.map(([, i]) => Math.hypot(S.fx[i], S.fy[i], S.fz[i]))]);
      }
      /* after the catch the slow swing is drawn 5 times a second, not 25: a long jump stays light to send and to draw */
      if (t >= nextFrame) { r.frames.push(frame(S, t, F / (mass * G))); nextFrame += coarse ? 5 * frameEvery : frameEvery; }
      if (!(Math.abs(z[J]) < 1e4)) { r.blowup = true; break; }
    }
    r.steps = steps; r.dtNeed = S.dtNeed;
    if (S.dtNeed * DT_OVER < DT_MIN) r.blowup = true;
    r.peakG = r.peakF / (mass * G);
    /* the rise to the peak starts where the force last passed 1 G */
    for (const [t, g] of r.series) { if (t > r.tPeak) break; if (g < 1) r.t1 = t; }
    r.onset = r.t1 !== null && r.tPeak > r.t1 ? (r.peakG - 1) / (r.tPeak - r.t1) : 0;
    /* the steepest rise over 50 ms, for the record */
    let steep = 0;
    for (let i = 10; i < r.series.length; i++) steep = Math.max(steep, (r.series[i][1] - r.series[i - 10][1]) / (r.series[i][0] - r.series[i - 10][0]));
    r.steepest = steep;
    r.clearance = H + r.lowZ;
    for (const c of S.chains) {
      const key = c.group + (S.contours.length > 1 ? " " + (c.contour + 1) : "");
      for (const e of c.els) r.peaks[key] = Math.max(r.peaks[key] || 0, e.peak);
      /* the largest strain of a bungee, by its tramo (a bungee is the tramo with a backup) */
      for (const e of c.els) if (e.bk) { const k = c.group + ":" + e.tramo % 1000; (r.bungee || (r.bungee = {}))[k] = Math.max(r.bungee[k] || 0, e.em); }
    }
    for (const l of S.links) { const key = l.group + (S.contours.length > 1 ? " " + (l.contour + 1) : ""); r.peaks[key] = Math.max(r.peaks[key] || 0, l.peak); }
    anchorNodes.forEach(([name], k) => { r.anchors[name] = Math.max(r.anchors[name] || 0, fxA[k]); });
    r.slides = S.sliders.map(s => s.moved);
    r.anchorNames = anchorNodes.map(a => a[0]);
    r.ms = Date.now() - t0;
    return r;
  }

  function snapshot(S) {
    const out = { contours: [] }, J = S.J;
    for (const ct of S.contours) {
      const base = baseChains(ct), at = (i) => [S.x[i], S.y[i], S.z[i]];
      const peak = {};
      for (const c of ct.chains) for (const e of c.els) peak[c.group] = Math.max(peak[c.group] || 0, e.T);
      const tA = base.length ? tensionAtA(ct) : 0, tB = base.length ? base[base.length - 1].els[base[base.length - 1].els.length - 1].T : 0;
      const l0 = {};
      for (const c of ct.chains) l0[c.group] = (l0[c.group] || 0) + c.els.reduce((s, e) => s + e.l0, 0);
      out.contours.push({ P: at(ct.P), tA, tB, tension: peak, l0, sag: null });
    }
    out.J = [S.x[J], S.y[J], S.z[J]];
    out.frame = frame(S, 0, 0);
    return out;
  }
  function frame(S, t, g) {
    const f = { t: +t.toFixed(3), g, J: [S.x[S.J], S.y[S.J], S.z[S.J]], chains: [] };
    for (const c of S.chains) {
      if (c.dead) continue; /* a broken part falls away: not drawn */
      const pts = new Array(c.nodes.length * 3);
      c.nodes.forEach((i, k) => { pts[3 * k] = +S.x[i].toFixed(2); pts[3 * k + 1] = +S.y[i].toFixed(2); pts[3 * k + 2] = +S.z[i].toFixed(2); });
      f.chains.push({ g: c.group, c: c.contour, p: pts, T: Math.max(...c.els.map(e => e.T)) });
    }
    for (const l of S.links || []) if (!l.dead) f.chains.push({ g: l.group, c: l.contour, p: [l.a, l.b].flatMap(i => [+S.x[i].toFixed(2), +S.y[i].toFixed(2), +S.z[i].toFixed(2)]), T: l.T });
    return f;
  }

  return { G, material, strainAt, strainUnder, build, setup, prepare, clone, twin, run, cut, wheel };
})();

if (typeof module !== "undefined") module.exports = RJE;
