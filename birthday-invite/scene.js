// Scene assembly — everything is a pure function of time:  renderAt(t)
(function () {
  const P = window.PROJECT, A = window.ART, C = A.C, TXT = P.text;
  const W = 1080, H = 1920, NS = "http://www.w3.org/2000/svg";

  // ── math helpers ────────────────────────────────────────────
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const prog = (t, a, b) => clamp((t - a) / (b - a));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeIn = (t) => t * t;
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const easeBack = (t) => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const beat = (n) => P.beatOffset + (n * 60) / P.bpm;
  const T1 = beat(P.cuts.reveal), T2 = beat(P.cuts.memories), T3 = beat(P.cuts.invite), T4 = beat(P.cuts.closing);
  const END = P.duration;
  const sceneAlpha = (t, a, b) => clamp((t - (a - 0.22)) / 0.44) * clamp((b + 0.22 - t) / 0.44);

  // ── dom helpers ─────────────────────────────────────────────
  const stage = document.getElementById("stage");
  function div(cls, parent, css) {
    const d = document.createElement("div");
    if (cls) d.className = cls;
    if (css) Object.assign(d.style, css);
    (parent || stage).appendChild(d);
    return d;
  }
  function svgEl(parent, w = W, h = H, css) {
    const s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", `0 0 ${w} ${h}`); s.setAttribute("width", w); s.setAttribute("height", h);
    s.style.position = "absolute"; s.style.left = "0"; s.style.top = "0"; s.style.overflow = "visible";
    if (css) Object.assign(s.style, css);
    parent.appendChild(s);
    return s;
  }
  function g(parent, inner, attrs) {
    const e = document.createElementNS(NS, "g");
    if (inner) e.innerHTML = inner;
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    parent.appendChild(e);
    return e;
  }
  // place a fixed-size element (butterfly/car svg) by centre/ground point
  function place(el, x, y, s, rot, ox, oy, flip) {
    el.style.transformOrigin = `${ox}px ${oy}px`;
    el.style.transform = `translate(${x - ox}px,${y - oy}px) rotate(${rot || 0}deg) scale(${flip ? -s : s},${s})`;
  }
  const abs = (el) => { el.style.position = "absolute"; el.style.left = "0"; el.style.top = "0"; el.style.zIndex = 8; return el; };
  const updaters = [];

  // ── 1. background garden ────────────────────────────────────
  const bgWrap = div("layer", stage);
  const bgSvg = svgEl(bgWrap);
  bgSvg.innerHTML = `
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe3f7"/><stop offset=".42" stop-color="#ffe9dc"/><stop offset=".62" stop-color="#ffd6dc"/><stop offset="1" stop-color="#ffd6dc"/></linearGradient>
      <radialGradient id="sun" cx=".5" cy=".42" r=".55"><stop offset="0" stop-color="#fff6d8" stop-opacity=".95"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient>
      <linearGradient id="lawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b5e3a6"/><stop offset="1" stop-color="#76c283"/></linearGradient>
      <radialGradient id="bok"><stop offset="0" stop-color="#fff3c4" stop-opacity=".95"/><stop offset=".5" stop-color="#ffe08a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd36b" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#sky)"/>
    <rect width="${W}" height="${H}" fill="url(#sun)"/>`;
  {
    const R = A.rng(7);
    // clouds
    g(bgSvg, `<ellipse cx="170" cy="470" rx="150" ry="34" fill="#fff" opacity=".55"/><ellipse cx="250" cy="450" rx="90" ry="34" fill="#fff" opacity=".55"/><ellipse cx="880" cy="600" rx="170" ry="34" fill="#fff" opacity=".5"/><ellipse cx="820" cy="580" rx="90" ry="30" fill="#fff" opacity=".5"/>`);
    // far trees + hills
    let far = `<path d="M0,1000 C200,930 380,960 540,985 C720,1010 900,930 1080,965 L1080,1500 L0,1500Z" fill="#d3ebc9"/>`;
    for (let i = 0; i < 16; i++) { const x = i * 74 + R() * 30, r = 42 + R() * 34; far += `<circle cx="${x}" cy="${960 + R() * 30}" r="${r}" fill="#bfe1b4" opacity=".85"/>`; }
    far += `<path d="M0,1060 C220,1010 420,1040 620,1068 C820,1096 950,1030 1080,1050 L1080,1500 L0,1500Z" fill="#bfe5b0"/>`;
    for (let i = 0; i < 14; i++) { const x = i * 84 + R() * 40, r = 34 + R() * 26; far += `<circle cx="${x}" cy="${1040 + R() * 24}" r="${r}" fill="#a9d99a" opacity=".9"/>`; }
    g(bgSvg, far);
    g(bgSvg, `<path d="M0,1130 C300,1090 700,1110 1080,1120 L1080,1920 L0,1920Z" fill="url(#lawn)"/>`);
    // lawn flowers
    let dots = "";
    for (let i = 0; i < 90; i++) {
      const y = 1160 + R() * 700, s = 0.5 + (y - 1160) / 700;
      const col = ["#ffb6c9", "#fff", "#ffd0a8", "#c7e4f8", "#e4d3fa"][(R() * 5) | 0];
      dots += `<g transform="translate(${R() * W},${y}) scale(${s})"><circle r="6" fill="${col}"/><circle r="2" fill="#f0c96a"/></g>`;
    }
    g(bgSvg, dots);
    // bokeh (twinkling)
    const bok = [];
    for (let i = 0; i < 46; i++) {
      const c = document.createElementNS(NS, "circle");
      const r = 10 + R() * 34;
      c.setAttribute("r", r); c.setAttribute("fill", "url(#bok)");
      c.dataset.x = R() * W; c.dataset.y = 60 + R() * 1500; c.dataset.p = R() * 6.28; c.dataset.f = 0.6 + R() * 1.4;
      c.setAttribute("cx", c.dataset.x); c.setAttribute("cy", c.dataset.y);
      bgSvg.appendChild(c); bok.push(c);
    }
    // fairy-light strings (top)
    const strings = [];
    const mk = (y0, sag, n, off) => {
      const path = document.createElementNS(NS, "path");
      path.setAttribute("d", `M-20,${y0} Q540,${y0 + sag} 1100,${y0 - 6}`);
      path.setAttribute("stroke", "#a48a5a"); path.setAttribute("stroke-width", 2.5); path.setAttribute("fill", "none");
      bgSvg.appendChild(path);
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5 + off) / (n + 0.5), x = lerp(-20, 1100, u);
        const y = (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * (y0 + sag) + u * u * (y0 - 6);
        const b = document.createElementNS(NS, "g");
        b.innerHTML = `<circle r="26" fill="url(#bok)"/><circle r="7" fill="#fff6c8" stroke="#e5b64d" stroke-width="2"/>`;
        b.setAttribute("transform", `translate(${x},${y + 10})`);
        bgSvg.appendChild(b); strings.push({ b, p: i * 1.7 + off * 5 });
      }
    };
    mk(120, 90, 13, 0); mk(190, 120, 12, 0.5);
    updaters.push((t) => {
      bok.forEach((c) => {
        const p = +c.dataset.p, f = +c.dataset.f;
        c.setAttribute("opacity", (0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * f * 1.6 + p))).toFixed(3));
        c.setAttribute("cy", +c.dataset.y + Math.sin(t * 0.3 + p) * 14);
        c.setAttribute("cx", +c.dataset.x + Math.cos(t * 0.25 + p) * 10);
      });
      strings.forEach(({ b, p }) => { b.setAttribute("opacity", (0.6 + 0.4 * Math.sin(t * 2.4 + p)).toFixed(3)); });
    });
  }

  // side foliage helper (leafy plants + flowers), sways with time
  function foliage(parent, x, y, rot, s, seed, flip) {
    const R = A.rng(seed);
    const grp = document.createElementNS(NS, "g");
    let inner = "";
    const n = 11;
    for (let i = 0; i < n; i++) {
      const ang = -100 + (i / (n - 1)) * 200 + (R() - 0.5) * 14;
      const len = 170 + R() * 130, w = 34 + R() * 20;
      inner += `<g transform="rotate(${ang - 90})">${A.leafSVG(len, w, i % 3 === 0)}</g>`;
    }
    for (let i = 0; i < 7; i++) {
      const ang = (-70 + R() * 140) * (Math.PI / 180), d = 150 + R() * 130;
      const fx = Math.sin(ang) * d, fy = -Math.cos(ang) * d;
      inner += `<g transform="translate(${fx},${fy}) rotate(${R() * 72})">${A.flowerSVG((R() * 6) | 0, 22 + R() * 14)}</g>`;
    }
    grp.innerHTML = inner;
    parent.appendChild(grp);
    updaters.push((t) => {
      const sw = Math.sin(t * 0.9 + seed) * 1.6;
      grp.setAttribute("transform", `translate(${x},${y}) rotate(${rot + sw}) scale(${flip ? -s : s},${s})`);
    });
  }
  const bgFol = svgEl(bgWrap);
  foliage(bgFol, -20, 1560, 12, 1.05, 11, false);
  foliage(bgFol, 1100, 1580, -12, 1.1, 23, true);
  foliage(bgFol, -40, 820, 62, 0.85, 31, false);
  foliage(bgFol, 1120, 700, -62, 0.85, 41, true);

  // ── petals (falling) ────────────────────────────────────────
  const petalLayer = div("layer", stage);
  const petals = [];
  {
    const R = A.rng(99), s = svgEl(petalLayer);
    for (let i = 0; i < 20; i++) {
      const gEl = document.createElementNS(NS, "g");
      const col = ["#ffb3c6", "#ffd0dc", "#ffcdb0", "#fff"][(R() * 4) | 0];
      gEl.innerHTML = `<path d="M0,-14 C12,-8 12,8 0,14 C-12,8 -12,-8 0,-14Z" fill="${col}" opacity=".9" stroke="rgba(200,90,120,.3)" stroke-width="1"/>`;
      s.appendChild(gEl);
      petals.push({ gEl, x: R() * W, y0: R() * 2100, sp: 60 + R() * 60, ph: R() * 6.28, sc: 0.7 + R() * 0.8, rot: 40 + R() * 90 });
    }
    updaters.push((t) => petals.forEach((p) => {
      const y = ((p.y0 + t * p.sp) % 2150) - 120;
      const x = p.x + Math.sin(t * 0.9 + p.ph) * 70;
      p.gEl.setAttribute("transform", `translate(${x},${y}) rotate(${t * p.rot + p.ph * 50}) scale(${p.sc},${p.sc * (0.55 + 0.45 * Math.cos(t * 1.7 + p.ph))})`);
    }));
  }

  // ── text-layer helper (word-by-word reveal) ─────────────────
  function textLayer(parent, cls, cx, top, width, lines, opt = {}) {
    const box = div("txt " + cls, parent, { left: cx - width / 2 + "px", top: top + "px", width: width + "px" });
    const words = [];
    lines.forEach((line) => {
      const l = div("line", box);
      line.split(" ").forEach((wd, i, arr) => {
        const sp = document.createElement("span");
        sp.className = "w" + (/\d/.test(wd) && opt.hilite ? " age" : "");
        sp.textContent = wd + (i < arr.length - 1 ? " " : "");
        l.appendChild(sp); words.push(sp);
      });
    });
    return {
      box,
      show(t, tin, tout = 1e9, stag = 0.09, dur = 0.5) {
        words.forEach((w, i) => {
          const a = easeOut(prog(t, tin + i * stag, tin + i * stag + dur)) * (1 - prog(t, tout, tout + 0.4));
          w.style.opacity = a.toFixed(3);
          w.style.transform = `translateY(${(1 - a) * 26}px)`;
        });
        box.style.display = t < tin || t > tout + 0.45 ? "none" : "block";
      },
    };
  }

  // ── flower cluster (used as corner bouquets) ───────────────
  function bouquet(parent, x, y, s, seed, rot) {
    const R = A.rng(seed), grp = div("", parent);
    abs(grp); const sv = svgEl(grp, 1, 1);
    let inner = "";
    for (let i = 0; i < 5; i++) inner += `<g transform="rotate(${-80 + i * 40 + R() * 20}) translate(20,0)">${A.leafSVG(70 + R() * 30, 18, i % 2)}</g>`;
    const pts = [[0, 0, 30], [-42, 14, 24], [40, 8, 24], [8, -40, 22], [-16, 42, 20], [48, -30, 18]];
    pts.forEach((p, i) => { inner += `<g transform="translate(${p[0]},${p[1]}) rotate(${R() * 72})">${A.flowerSVG(i + seed, p[2])}</g>`; });
    sv.innerHTML = `<g transform="translate(${x},${y}) rotate(${rot}) scale(${s})">${inner}</g>`;
    return grp;
  }

  // frame (arched, gold rim) — returns {root, inner}
  function archFrame(parent, x, y, w, h) {
    const root = div("frame", parent, { left: x + "px", top: y + "px", width: w + "px", height: h + "px", borderRadius: `${w / 2}px ${w / 2}px 30px 30px` });
    const inner = div("frame-in", root, { borderRadius: `${w / 2 - 12}px ${w / 2 - 12}px 20px 20px` });
    return { root, inner };
  }
  function coverImg(parent, src, w, h) {
    const im = document.createElement("img");
    im.src = src; im.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:${h}px;object-fit:cover;object-position:50% 0%;transform-origin:50% 0%`;
    parent.appendChild(im); return im;
  }

  // ═════════ SCENE 1 — magical opening ═════════
  const s1 = div("scene", stage);
  const s1Svg = svgEl(s1);
  {
    const R = A.rng(5);
    g(s1Svg, `<defs>
      <radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff8dc" stop-opacity=".95"/><stop offset="1" stop-color="#ffe7a8" stop-opacity="0"/></radialGradient>
      <linearGradient id="road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe6cc"/><stop offset="1" stop-color="#ffd0b2"/></linearGradient></defs>`);
    // road to the arch
    g(s1Svg, `<path d="M492,1240 L588,1240 L1080,1760 L1080,1920 L0,1920 L0,1760 Z" fill="url(#road)" stroke="${C.goldLight}" stroke-width="5" opacity=".95"/>`);
    // glowing doorway
    g(s1Svg, `<ellipse cx="540" cy="1000" rx="270" ry="360" fill="url(#glow)"/>`);
    // rangoli on the road
    g(s1Svg, `<g transform="translate(540,1320) scale(1.2,.34)">${A.rangoliSVG()}</g><g transform="translate(540,1620) scale(2.2,.62)" opacity=".9">${A.rangoliSVG()}</g>`);
    // arch (leaves first, flowers on top)
    const pts = [];
    const L1 = 360, L2 = Math.PI * 230, L3 = 360;
    const tot = L1 + L2 + L3, step = 21;
    for (let d = 0; d <= tot; d += step) {
      let x, y, nx, ny;
      if (d < L1) { x = 310; y = 1240 - d; nx = -1; ny = 0; }
      else if (d < L1 + L2) { const a = Math.PI + ((d - L1) / L2) * Math.PI; x = 540 + Math.cos(a) * 230; y = 880 + Math.sin(a) * 230; nx = Math.cos(a); ny = Math.sin(a); }
      else { x = 770; y = 880 + (d - L1 - L2); nx = 1; ny = 0; }
      pts.push([x, y, nx, ny]);
    }
    let leaves = "", flowers = "";
    pts.forEach(([x, y, nx, ny], i) => {
      for (let k = 0; k < 2; k++) {
        const ang = Math.atan2(ny, nx) * 180 / Math.PI + (R() - 0.5) * 140;
        leaves += `<g transform="translate(${x + (R() - 0.5) * 30},${y + (R() - 0.5) * 30}) rotate(${ang})">${A.leafSVG(46 + R() * 26, 13, R() > 0.6)}</g>`;
      }
    });
    pts.forEach(([x, y, nx, ny], i) => {
      const off = (R() - 0.5) * 34, r = 15 + R() * 13;
      flowers += `<g transform="translate(${x + nx * off},${y + ny * off}) rotate(${R() * 72})">${A.flowerSVG(i + ((R() * 3) | 0), r)}</g>`;
      if (i % 5 === 0) flowers += `<g transform="translate(${x + nx * 22},${y + ny * 22}) rotate(${R() * 72})">${A.flowerSVG(i + 2, r + 6)}</g>`;
    });
    g(s1Svg, leaves); g(s1Svg, flowers);
    // fairy lights on the arch
    let bulbs = "";
    for (let i = 0; i < pts.length; i += 3) bulbs += `<g transform="translate(${pts[i][0] + pts[i][2] * 26},${pts[i][1] + pts[i][3] * 26})"><circle r="16" fill="url(#bok)"/><circle r="4.5" fill="#fff8d0"/></g>`;
    const bulbG = g(s1Svg, bulbs);
    updaters.push((t) => { [...bulbG.children].forEach((c, i) => c.setAttribute("opacity", (0.55 + 0.45 * Math.sin(t * 3 + i)).toFixed(2))); });
  }
  const s1Trail = svgEl(s1);
  const trailDots = [];
  for (let i = 0; i < 10; i++) { const c = document.createElementNS(NS, "path"); c.setAttribute("d", "M0,-9 L2.4,-2.4 L9,0 L2.4,2.4 L0,9 L-2.4,2.4 L-9,0 L-2.4,-2.4Z"); c.setAttribute("fill", "#f6d98a"); s1Trail.appendChild(c); trailDots.push(c); }
  const s1Car = A.car(), s1Bf = A.butterfly();
  [s1Car.el, s1Bf.el].forEach((e) => { abs(e); s1.appendChild(e); });
  const s1Open1 = textLayer(s1, "script big", 540, 250, 940, [TXT.open1]);
  const s1Open2 = textLayer(s1, "serif mid", 540, 400, 860, [TXT.open2]);

  const CAR0 = { x: 300, y: 1490, s: 1.2 }, CAR1 = { x: 548, y: 1262, s: 0.34 };
  const DRIVE0 = 2.9;
  const roofOf = (c) => ({ x: c.x + 16 * c.s, y: c.y - 146 * c.s });
  function carState(t) {
    const u = easeIn(prog(t, DRIVE0, T1 + 0.1));
    const s = lerp(CAR0.s, CAR1.s, easeOut(u) * 0.55 + u * 0.45);
    return { x: lerp(CAR0.x, CAR1.x, u), y: lerp(CAR0.y, CAR1.y, u), s, u };
  }
  const bfKeys = [[-160, 640], [230, 500], [640, 700], [820, 980], [470, 1130], null];
  function bfPos(t) {
    const land = 2.5;
    const roof = roofOf(carState(Math.min(t, DRIVE0)));
    const end = { x: roof.x, y: roof.y - 42 * 0.8 };
    if (t >= land) { const c = carState(t), r = roofOf(c); const bs = 0.8 * (c.s / CAR0.s); return { x: r.x, y: r.y - 42 * bs, fly: 0, s: bs, rot: 0 }; }
    const pts = bfKeys.slice(0, 5).concat([[end.x, end.y]]);
    const u = easeInOut(clamp(t / land)) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(u)), f = u - i;
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (-a + 3 * b - 3 * c + d) * f * f * f);
    const calm = 1 - prog(t, land - 0.55, land);
    const x = cr(p0[0], p1[0], p2[0], p3[0]) + Math.sin(t * 6) * 14 * calm;
    const y = cr(p0[1], p1[1], p2[1], p3[1]) + Math.sin(t * 9.5) * 16 * calm;
    return { x, y, fly: calm, s: 0.8 + 0.08 * Math.sin(t * 3) * calm, rot: Math.sin(t * 4.5) * 14 * calm };
  }
  updaters.push((t) => {
    const a = sceneAlpha(t, -1, T1);
    // car
    const c = carState(t);
    const wob = t > DRIVE0 ? Math.sin(t * 15) * 2.4 * c.s : Math.sin(t * 2.4) * 1.4;
    place(s1Car.el, c.x, c.y + wob, c.s, 0, 160, 190);
    s1Car.setSpin(t > DRIVE0 ? (t - DRIVE0) * 520 * (0.3 + c.u) : 0);
    // butterfly
    const b = bfPos(t);
    const flap = b.fly > 0.02 ? 0.5 + 0.5 * Math.sin(t * 26) : 0.62 + 0.38 * Math.sin(t * 4.2);
    s1Bf.setFlap(b.fly > 0.02 ? flap : 0.75 + 0.25 * Math.sin(t * 3.4));
    place(s1Bf.el, b.x, b.y, b.s, b.rot, 105, 95);
    // sparkle trail
    trailDots.forEach((d, k) => {
      const tt = t - 0.05 * (k + 1), on = t < 2.6 && tt > 0;
      if (!on) { d.setAttribute("opacity", 0); return; }
      const p = bfPos(tt), sc = 0.9 - k * 0.07;
      d.setAttribute("transform", `translate(${p.x + Math.sin(k * 2.3) * 14},${p.y + 24 + k * 3}) scale(${sc}) rotate(${k * 22})`);
      d.setAttribute("opacity", (0.9 - k * 0.085).toFixed(2));
    });
    s1Open1.show(t, 0.5, T1 - 0.1, 0.16, 0.55);
    s1Open2.show(t, 2.95, T1 - 0.1, 0.1, 0.5);
    s1.style.opacity = a; s1.style.display = a <= 0 ? "none" : "block";
  });

  // ═════════ SCENE 2 — twins' reveal ═════════
  const s2 = div("scene", stage);
  const HF = { x: 220, y: 450, w: 640, h: 960 };
  const s2Names = textLayer(s2, "script huge", 540, 235, 960, [TXT.names]);
  const s2Frame = archFrame(s2, HF.x, HF.y, HF.w, HF.h);
  const s2Hero = coverImg(s2Frame.inner, P.media.hero, HF.w - 24, HF.h - 24);
  const s2Turn = textLayer(s2, "serif mid2", 540, 1440, 900, [TXT.turning], { hilite: true });
  const s2B1 = bouquet(s2, HF.x + 585, HF.y + 92, 1.05, 3, -20);
  const s2B2 = bouquet(s2, HF.x + 45, HF.y + 890, 1.05, 8, 160);
  const s2Bf = A.butterfly({ colors: ["#ff8fb8", "#ffd0a6", "#c2a6f5"] }), s2Car = A.car();
  [s2Bf.el, s2Car.el].forEach((e) => { abs(e); s2.appendChild(e); });
  const s2Stars = svgEl(s2), starEls = [];
  for (let i = 0; i < 16; i++) { const c = document.createElementNS(NS, "path"); c.setAttribute("d", "M0,-12 L3.2,-3.2 L12,0 L3.2,3.2 L0,12 L-3.2,3.2 L-12,0 L-3.2,-3.2Z"); c.setAttribute("fill", i % 2 ? "#f6d98a" : "#fff"); s2Stars.appendChild(c); starEls.push(c); }
  updaters.push((t) => {
    const a = sceneAlpha(t, T1, T2);
    const e = prog(t, T1 - 0.1, T1 + 0.9), ee = easeBack(e);
    const fs = lerp(0.82, 1, ee), rot = lerp(-4, 0, easeOut(e));
    const tr = `translate(0,${(1 - easeOut(e)) * 40}px) scale(${fs}) rotate(${rot}deg)`;
    [s2Frame.root, s2B1, s2B2].forEach((el) => { el.style.transformOrigin = `${HF.x + HF.w / 2}px ${HF.y + HF.h / 2}px`; el.style.transform = tr; el.style.opacity = easeOut(e); });
    const kb = prog(t, T1, T2);
    s2Hero.style.transform = `scale(${1 + 0.07 * kb}) translateY(${-kb * 18}px)`;
    // butterfly near Prisha (right), car near Praneel (left)
    const bp = prog(t, T1 + 0.5, T1 + 1.3);
    s2Bf.setFlap(0.5 + 0.5 * Math.sin(t * 13));
    place(s2Bf.el, 925 + Math.sin(t * 1.6) * 26, 830 + Math.cos(t * 2.1) * 30, 0.95 * easeOut(bp), Math.sin(t * 1.6) * 14, 105, 95);
    const cp = prog(t, T1 + 0.7, T1 + 1.6);
    place(s2Car.el, 140 + (1 - easeOut(cp)) * -200, 1395 + Math.sin(t * 5) * 1.6, 0.85, 0, 160, 190);
    s2Car.setSpin(t * 160);
    s2Names.show(t, T1 + 0.05, T2 - 0.1, 0.22, 0.6);
    s2Turn.show(t, T1 + 1.6, T2 - 0.1, 0.16, 0.5);
    starEls.forEach((s, i) => {
      const p = prog(t, T1 + 0.15, T1 + 1.4), ang = (i / 16) * 6.283 + 0.3, r = 200 + 340 * easeOut(p) + (i % 3) * 40;
      s.setAttribute("transform", `translate(${540 + Math.cos(ang) * r * 0.85},${930 + Math.sin(ang) * r * 0.95}) scale(${(1 - p) * (1.1 + (i % 3) * 0.3)}) rotate(${p * 180})`);
      s.setAttribute("opacity", p > 0 && p < 1 ? 1 : 0);
    });
    s2.style.opacity = a; s2.style.display = a <= 0 ? "none" : "block";
  });

  // ═════════ SCENE 3 — memories & rhyme ═════════
  const s3 = div("scene", stage);
  const MF = { x: 220, y: 250, w: 640, h: 920 };
  const s3Frame = archFrame(s3, MF.x, MF.y, MF.w, MF.h);
  const IW = MF.w - 24, IH = MF.h - 24;
  // media layers
  function loadClip(def) {
    const frames = [];
    for (let i = 1; i <= def.frames; i++) { const im = new Image(); im.src = `${def.dir}/${String(i).padStart(3, "0")}.jpg`; frames.push(im); }
    const cv = document.createElement("canvas"); cv.width = 478; cv.height = 685;
    cv.style.cssText = `position:absolute;left:0;top:0;width:${IW}px;height:${IH}px;transform-origin:50% 40%`;
    return { frames, cv, ctx: cv.getContext("2d"), last: -1 };
  }
  const clipA = loadClip(P.media.clipA), clipB = loadClip(P.media.clipB);
  const photo2 = coverImg(s3Frame.inner, P.media.memory1, IW, IH), photo3 = coverImg(s3Frame.inner, P.media.memory2, IW, IH);
  s3Frame.inner.appendChild(clipA.cv); s3Frame.inner.appendChild(clipB.cv);
  const slots = [
    { el: photo2, a: T2, b: beat(26), kind: "photo", mode: "iris" },
    { el: clipA.cv, clip: clipA, a: beat(26), b: beat(31), kind: "clip", mode: "wipeL" },
    { el: photo3, a: beat(31), b: beat(36), kind: "photo", mode: "iris" },
    { el: clipB.cv, clip: clipB, a: beat(36), b: T3, kind: "clip", mode: "wipeR" },
  ];
  slots.forEach((s, i) => (s.el.style.zIndex = i + 1));
  const s3B1 = bouquet(s3, MF.x + 585, MF.y + 100, 1.05, 4, -20);
  const s3B2 = bouquet(s3, MF.x + 45, MF.y + 870, 1.05, 9, 160);
  const s3Bf = A.butterfly({ colors: ["#ffa0c4", "#ffd7b2", "#b9a2f0"] }), s3Car = A.car();
  [s3Bf.el, s3Car.el].forEach((e) => { abs(e); s3.appendChild(e); });
  const poemCard = div("poemcard", s3, { left: "90px", top: "1235px", width: "900px", height: "232px" });
  const rl = svgEl(poemCard, 900, 30, { top: "auto", bottom: "-16px" });
  rl.innerHTML = `<g transform="translate(230,15)">${A.rangoliLine(440, 9)}</g>`;
  const poem1 = textLayer(s3, "serif poem", 540, 1268, 860, TXT.poem1);
  const poem2 = textLayer(s3, "serif poem", 540, 1268, 860, TXT.poem2);
  updaters.push((t) => {
    const a = sceneAlpha(t, T2, T3);
    const e = prog(t, T2 - 0.1, T2 + 0.8);
    s3Frame.root.style.opacity = easeOut(e);
    [s3Frame.root, s3B1, s3B2].forEach((el) => { el.style.opacity = easeOut(e); });
    slots.forEach((s, i) => {
      const local = t - s.a, dur = s.b - s.a;
      const enter = i === 0 ? 1 : easeInOut(prog(t, s.a - 0.05, s.a + 0.5));
      let clip = "none", op = 1;
      if (i > 0) {
        if (s.mode === "iris") clip = `circle(${enter * 75}% at 50% 45%)`;
        else if (s.mode === "wipeL") clip = `inset(0 ${(1 - enter) * 100}% 0 0)`;
        else clip = `inset(0 0 0 ${(1 - enter) * 100}%)`;
      }
      s.el.style.clipPath = clip;
      s.el.style.display = t + 0.1 < s.a && i > 0 ? "none" : "block";
      const kb = clamp(local / (dur + 0.4), 0, 1.2);
      if (s.kind === "photo") s.el.style.transform = `scale(${1.02 + 0.07 * kb}) translateY(${-kb * 60}px)`;
      else {
        s.el.style.transform = `scale(${1 + 0.03 * kb})`;
        const f = clamp(Math.floor(clamp(local, 0, 2.99) * 30), 0, s.clip.frames.length - 1);
        if (s.clip.last !== f && s.clip.frames[f].complete) { s.clip.ctx.drawImage(s.clip.frames[f], 0, 0); s.clip.last = f; }
      }
    });
    // decorative butterfly (right) & car (left)
    s3Bf.setFlap(0.5 + 0.5 * Math.sin(t * 12));
    place(s3Bf.el, 930 + Math.sin(t * 1.4) * 22, 560 + Math.cos(t * 1.9) * 34, 0.9, Math.sin(t * 1.4) * 12, 105, 95);
    place(s3Car.el, 135, 1185 + Math.sin(t * 5) * 1.5, 0.82, 0, 160, 190);
    s3Car.setSpin(t * 140);
    poem1.show(t, T2 + 0.7, beat(31) - 0.1, 0.11, 0.5);
    poem2.show(t, beat(31) + 0.25, T3 - 0.15, 0.11, 0.5);
    poemCard.style.opacity = easeOut(prog(t, T2 + 0.3, T2 + 1.0));
    s3.style.opacity = a; s3.style.display = a <= 0 ? "none" : "block";
  });

  // ═════════ SCENE 4 — invitation card ═════════
  const s4 = div("scene", stage);
  const CARD = { x: 100, y: 250, w: 880, h: 1190 };
  const card = div("card", s4, { left: CARD.x + "px", top: CARD.y + "px", width: CARD.w + "px", height: CARD.h + "px" });
  const cardCorners = [];
  {
    const cs = svgEl(card, CARD.w, CARD.h, { overflow: "hidden", borderRadius: "34px" });
    const spots = [[0, 0], [CARD.w, 0], [0, CARD.h], [CARD.w, CARD.h]];
    spots.forEach(([x, y], i) => { const gg = g(cs, `<g transform="scale(1.0)">${A.rangoliSVG()}</g>`); cardCorners.push({ gg, x, y, i }); });
    updaters.push((t) => cardCorners.forEach(({ gg, x, y, i }) => gg.setAttribute("transform", `translate(${x},${y}) rotate(${t * 4 * (i % 2 ? -1 : 1)})`)));
  }
  const cardIn = div("card-in", card);
  const orn = div("", s4); abs(orn);
  const miniBf = A.butterfly({ colors: ["#ff9ec0", "#ffd0a6", "#b9a2f0"] }), miniCar = A.car();
  [miniBf.el, miniCar.el].forEach((e) => { abs(e); e.style.zIndex = 13; s4.appendChild(e); });
  const dividers = svgEl(s4);
  dividers.innerHTML = `<g transform="translate(${CARD.x + 150},${CARD.y + 495})">${A.rangoliLine(580, 12)}</g><g transform="translate(${CARD.x + 150},${CARD.y + 1015})">${A.rangoliLine(580, 12)}</g>`;
  const icon = (d) => `<svg viewBox="0 0 32 32" width="40" height="40" fill="none" stroke="${C.gold}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICONS = {
    date: icon('<rect x="4" y="7" width="24" height="21" rx="4"/><path d="M4 14h24M11 3v7M21 3v7"/><circle cx="16" cy="21" r="2.4" fill="#d9a441"/>'),
    time: icon('<circle cx="16" cy="16" r="12"/><path d="M16 9v7l5 3"/>'),
    pin: icon('<path d="M16 29s-9-8.4-9-15a9 9 0 0118 0c0 6.600-9 15-9 15z"/><circle cx="16" cy="14" r="3.4"/>'),
  };
  function infoRow(top, icoKey, text, cls, parent) {
    const row = div("inforow " + cls, parent || s4, { top: top + "px", left: CARD.x + 60 + "px", width: CARD.w - 120 + "px" });
    row.innerHTML = `<span class="ico">${ICONS[icoKey]}</span><span class="tx"></span>`;
    row.querySelector(".tx").textContent = text;
    return row;
  }
  // small round portrait (real photo, unaltered) at the top of the card
  const portrait = div("portrait", s4, { left: 540 - 125 + "px", top: CARD.y + 62 + "px" });
  {
    const im = document.createElement("img"); im.src = P.media.hero;
    im.style.cssText = "position:absolute;width:490px;height:871px;left:-118px;top:-32px";
    portrait.appendChild(im);
  }
  const invText = textLayer(s4, "serif invite", 540, CARD.y + 335, 740, [TXT.invite]);
  const rowDate = TXT.date ? infoRow(CARD.y + 560, "date", TXT.date, "qs") : null;
  const rowTime = TXT.time ? infoRow(CARD.y + 685, "time", TXT.time, "qs") : null;
  const rowVenue = TXT.venue ? infoRow(CARD.y + 805, "pin", TXT.venue, "qs venue") : null;
  const rsvp = TXT.rsvp ? textLayer(s4, "serif rsvp", 540, CARD.y + 1055, 700, [TXT.rsvp]) : null;
  function fadeRow(row, t, t0, tout) {
    if (!row) return;
    const a = easeOut(prog(t, t0, t0 + 0.5)) * (1 - prog(t, tout, tout + 0.4));
    row.style.opacity = a; row.style.transform = `translateY(${(1 - a) * 22}px)`;
  }
  updaters.push((t) => {
    const a = sceneAlpha(t, T3, T4);
    const e = prog(t, T3 - 0.15, T3 + 0.7);
    const cs = lerp(0.9, 1, easeBack(e));
    card.style.transform = `scale(${cs})`; card.style.opacity = easeOut(e);
    bgWrap.style.filter = `blur(${(9 * sceneAlpha(t, T3, T4)).toFixed(2)}px)`;
    invText.show(t, T3 + 0.35, T4 - 0.1, 0.05, 0.4);
    fadeRow(rowDate, t, T3 + 0.95, T4 - 0.1); fadeRow(rowTime, t, T3 + 1.2, T4 - 0.1); fadeRow(rowVenue, t, T3 + 1.45, T4 - 0.1);
    if (rsvp) rsvp.show(t, T3 + 1.8, T4 - 0.1, 0.06, 0.4);
    miniBf.setFlap(0.55 + 0.45 * Math.sin(t * 5));
    place(miniBf.el, CARD.x + 190, CARD.y + 185, 0.42, -14, 105, 95);
    place(miniCar.el, CARD.x + CARD.w - 190, CARD.y + 235, 0.5, 0, 160, 190);
    miniCar.setSpin(t * 120);
    dividers.style.opacity = easeOut(prog(t, T3 + 0.7, T3 + 1.3));
    portrait.style.opacity = easeOut(prog(t, T3 + 0.1, T3 + 0.7));
    s4.style.opacity = a; s4.style.display = a <= 0 ? "none" : "block";
  });

  // ═════════ SCENE 5 — warm closing ═════════
  const s5 = div("scene", stage);
  const CF = { x: 515, y: 650, w: 470, h: 700 };
  const s5T1 = textLayer(s5, "script big2", 540, 235, 940, [TXT.close1]);
  const s5T2 = textLayer(s5, "serif mid3", 540, 525, 860, [TXT.close2]);
  const s5Frame = archFrame(s5, CF.x, CF.y, CF.w, CF.h);
  const s5Hero = coverImg(s5Frame.inner, P.media.hero, CF.w - 24, CF.h - 24);
  const s5B1 = bouquet(s5, CF.x + 430, CF.y + 82, 0.9, 6, -20);
  const s5B2 = bouquet(s5, CF.x + 40, CF.y + 660, 0.9, 12, 160);
  const s5Car = A.car(), s5Bf = A.butterfly({ colors: ["#ff8fb8", "#ffd0a6", "#c2a6f5"] });
  [s5Car.el, s5Bf.el].forEach((e) => { abs(e); s5.appendChild(e); });
  const s5Sig = textLayer(s5, "script sig", 540, 1410, 940, [TXT.signature]);
  const fade = div("", stage, { position: "absolute", inset: 0, background: "#fff6ec", opacity: 0, pointerEvents: "none", zIndex: 50 });
  const bloom = div("", stage, { position: "absolute", inset: 0, background: "radial-gradient(circle at 50% 46%, rgba(255,250,225,.95), rgba(255,240,205,0) 62%)", opacity: 0, pointerEvents: "none", zIndex: 40 });
  updaters.push((t) => {
    const a = sceneAlpha(t, T4, END + 1);
    const e = prog(t, T4 - 0.1, T4 + 0.8);
    [s5Frame.root, s5B1, s5B2].forEach((el) => { el.style.opacity = easeOut(e); el.style.transformOrigin = `${CF.x + CF.w / 2}px ${CF.y + CF.h / 2}px`; el.style.transform = `scale(${lerp(0.86, 1, easeBack(e))})`; });
    const kb = prog(t, T4, END);
    s5Hero.style.transform = `scale(${1 + 0.05 * kb})`;
    const car = { x: 268, y: 1350, s: 1.05 };
    const cp = prog(t, T4 + 0.2, T4 + 1.1);
    place(s5Car.el, car.x + (1 - easeOut(cp)) * -200, car.y, car.s, 0, 160, 190);
    s5Car.setSpin(t < T4 + 1.1 ? (t - T4) * 600 * (1 - cp) : 0);
    // butterfly rests on the car roof, wings slowly opening and closing
    const rf = roofOf(car);
    const settle = prog(t, T4 + 0.2, T4 + 1.4);
    const bx = lerp(rf.x + 160, rf.x, easeOut(settle)) + (1 - settle) * Math.sin(t * 5) * 20, by = lerp(rf.y - 260, rf.y - 34, easeOut(settle)) + (1 - settle) * Math.sin(t * 8) * 16;
    s5Bf.setFlap(settle < 1 ? 0.5 + 0.5 * Math.sin(t * 22) : 0.75 + 0.25 * Math.sin(t * 2.6));
    place(s5Bf.el, bx, by, 0.78, 0, 105, 95);
    s5T1.show(t, T4 + 0.15, 1e9, 0.16, 0.55);
    s5T2.show(t, T4 + 0.95, 1e9, 0.09, 0.5);
    s5Sig.show(t, T4 + 1.7, 1e9, 0.2, 0.6);
    s5.style.opacity = a; s5.style.display = a <= 0 ? "none" : "block";
    fade.style.opacity = Math.max(prog(t, END - 0.7, END - 0.05) * 0.95, 1 - prog(t, 0, 0.6));
    // bloom at scene cuts
    const pulse = Math.max(...[T1, T2, T3, T4].map((T) => clamp(1 - Math.abs(t - T) / 0.38)));
    bloom.style.opacity = (pulse * 0.6).toFixed(3);
  });

  // ═════════ STILL CARD (index.html?still) — static 1080×1920 invitation ═════════
  const STILL = /[?&]still/.test(location.search);
  const s6 = div("scene", stage);
  {
    const SF = { x: 260, y: 440, w: 560, h: 720 };
    const nm = textLayer(s6, "script huge", 540, 160, 960, [TXT.names]);
    const tn = textLayer(s6, "serif mid2", 540, 335, 900, [TXT.turning], { hilite: true });
    const fr = archFrame(s6, SF.x, SF.y, SF.w, SF.h);
    coverImg(fr.inner, P.media.hero, SF.w - 24, SF.h - 24);
    bouquet(s6, SF.x + 510, SF.y + 84, 1.0, 3, -20); bouquet(s6, SF.x + 40, SF.y + 690, 1.0, 8, 160);
    const bf = A.butterfly({ colors: ["#ff8fb8", "#ffd0a6", "#c2a6f5"] }), cr = A.car();
    [bf.el, cr.el].forEach((e) => { abs(e); s6.appendChild(e); });
    bf.setFlap(0.85); place(bf.el, 905, 690, 0.95, 12, 105, 95);
    place(cr.el, 150, 1160, 0.85, 0, 160, 190);
    const PN = { x: 90, y: 1215, w: 900, h: 560 };
    div("card", s6, { left: PN.x + "px", top: PN.y + "px", width: PN.w + "px", height: PN.h + "px", opacity: 1 });
    div("card-in", s6, { left: PN.x + 22 + "px", top: PN.y + 22 + "px", width: PN.w - 44 - 6 + "px", height: PN.h - 44 - 6 + "px", zIndex: 6 });
    const inv = textLayer(s6, "serif invite2", 540, PN.y + 50, 780, [TXT.invite]);
    const rows = [];
    let y = PN.y + 200;
    const row = (k, txt, cls) => { if (!txt) return; const r = infoRow(y, k, txt, cls, s6); r.style.opacity = 1; r.style.left = PN.x + 60 + "px"; r.style.width = PN.w - 120 + "px"; r.style.zIndex = 20; y += 82; };
    row("date", TXT.date, "qs still"); row("time", TXT.time, "qs still"); row("pin", TXT.venue, "qs venue still");
    const rv = TXT.rsvp ? textLayer(s6, "serif rsvp", 540, PN.y + PN.h - 105, 760, [TXT.rsvp]) : null;
    const all = [nm, tn, inv, rv].filter(Boolean);
    updaters.push((t) => {
      if (!STILL) { s6.style.display = "none"; return; }
      [s1, s2, s3, s4, s5, bloom, fade].forEach((e) => (e.style.display = "none"));
      bgWrap.style.filter = "none";
      all.forEach((l) => l.show(99, 0));
      s6.style.display = "block"; s6.style.opacity = 1;
    });
  }

  // ── clip preloading + entry point ───────────────────────────
  const imgs = [...document.images, ...clipA.frames, ...clipB.frames];
  window.ready = Promise.all([
    document.fonts.ready,
    ...["400 100px 'Great Vibes'", "700 40px 'Cormorant Garamond'", "700 40px 'Quicksand'", "600 40px 'Quicksand'"].map((f) => document.fonts.load(f, "AaBb01")),
    ...imgs.map((im) => (im.complete ? Promise.resolve() : new Promise((r) => { im.onload = im.onerror = r; }))),
    ...[...document.images].map((im) => im.decode().catch(() => {})),
    ...clipA.frames.concat(clipB.frames).map((im) => im.decode().catch(() => {})),
  ]);
  window.renderAt = function (t) {
    slots.forEach((s) => { if (s.clip) s.clip.last = -2; }); // force canvas refresh
    updaters.forEach((u) => u(t));
  };
  window.renderAt(0);
})();
