// Vector art helpers — butterflies, car, flowers, leaves, rangoli, fairy lights.
// (All decorative; contains no text and never touches the children's photos.)
(function () {
  const C = {
    ink: "#5a2a4f", plum: "#7a3b66", rose: "#f08fa9", blush: "#ffd3dc", peach: "#ffcdb0",
    sky: "#a8d8f0", skyDeep: "#5fb0e0", leaf: "#5fae6b", leafDark: "#3f8f55", lime: "#a9dc9c",
    gold: "#d9a441", goldLight: "#f6d98a", cream: "#fff8ee", lilac: "#c9b4ee",
  };

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  let uid = 0;

  // ── butterfly ────────────────────────────────────────────────
  // returns {el, setFlap(0..1)}  ; viewBox is centred on the body
  function butterfly(opts = {}) {
    const id = "bf" + uid++;
    const [c1, c2, c3] = opts.colors || ["#ff9ec0", "#ffd0a6", "#b9a2f0"];
    const [d1, d2] = opts.lower || ["#8fd0f5", "#c7b6f5"];
    const ns = "http://www.w3.org/2000/svg";
    const wing = (m) => `
      <g transform="scale(${m} 1)">
        <path d="M3,-4 C10,-40 40,-90 80,-82 C106,-76 102,-34 80,-14 C62,0 28,4 3,4 Z" fill="url(#${id}u)" stroke="${C.gold}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M6,-2 C14,-30 40,-64 68,-60 C84,-56 80,-30 66,-16 C50,-4 26,2 6,2 Z" fill="#fff" opacity=".28"/>
        <circle cx="70" cy="-56" r="9" fill="${c3}" opacity=".85"/>
        <circle cx="52" cy="-30" r="5.5" fill="#fff" opacity=".8"/>
        <circle cx="36" cy="-14" r="3.5" fill="${C.gold}" opacity=".9"/>
        <path d="M3,0 C30,-20 55,-40 76,-70 M3,0 C34,-8 62,-16 92,-40" stroke="${C.gold}" stroke-width="1.4" fill="none" opacity=".55"/>
        <path d="M3,4 C30,6 64,12 72,36 C80,62 52,80 34,64 C16,52 6,28 3,4 Z" fill="url(#${id}l)" stroke="${C.gold}" stroke-width="2.2" stroke-linejoin="round"/>
        <circle cx="46" cy="42" r="8" fill="#fff" opacity=".6"/>
        <circle cx="46" cy="42" r="3.6" fill="${c1}"/>
        <circle cx="30" cy="26" r="3" fill="${C.gold}" opacity=".9"/>
      </g>`;
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "-105 -95 210 185");
    svg.setAttribute("width", 210); svg.setAttribute("height", 185);
    svg.style.overflow = "visible";
    svg.innerHTML = `
      <defs>
        <linearGradient id="${id}u" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="${c2}"/><stop offset=".55" stop-color="${c1}"/><stop offset="1" stop-color="${c3}"/></linearGradient>
        <linearGradient id="${id}l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${d2}"/><stop offset="1" stop-color="${d1}"/></linearGradient>
      </defs>
      <g class="wings">${wing(1)}${wing(-1)}</g>
      <ellipse cx="0" cy="6" rx="5.5" ry="34" fill="#6b3d5c"/>
      <circle cx="0" cy="-30" r="6.5" fill="#6b3d5c"/>
      <path d="M-2,-34 C-8,-58 -18,-70 -26,-74 M2,-34 C8,-58 18,-70 26,-74" stroke="#6b3d5c" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <circle cx="-26" cy="-74" r="3.4" fill="${C.gold}"/><circle cx="26" cy="-74" r="3.4" fill="${C.gold}"/>`;
    const g = svg.querySelector(".wings");
    const wingsEls = g.children;
    return {
      el: svg,
      // flap: 0 (closed edge-on) … 1 (fully open)
      setFlap(f) {
        const s = 0.18 + 0.82 * f;
        wingsEls[0].setAttribute("transform", `scale(${s} 1)`);
        wingsEls[1].setAttribute("transform", `scale(${-s} 1)`);
      },
    };
  }

  // ── car ──────────────────────────────────────────────────────
  function car(opts = {}) {
    const id = "car" + uid++;
    const body1 = opts.body1 || "#a9defa", body2 = opts.body2 || "#5fb0e0";
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 320 190");
    svg.setAttribute("width", 320); svg.setAttribute("height", 190);
    svg.style.overflow = "visible";
    const wheel = (cx) => `
      <g class="wheel" data-cx="${cx}">
        <circle cx="${cx}" cy="148" r="31" fill="#3d4a66"/>
        <circle cx="${cx}" cy="148" r="24" fill="#56658a"/>
        <circle cx="${cx}" cy="148" r="14" fill="#fff4dc" stroke="${C.gold}" stroke-width="3"/>
        <g class="spokes" stroke="${C.gold}" stroke-width="3" stroke-linecap="round">
          <line x1="${cx}" y1="139" x2="${cx}" y2="157"/><line x1="${cx - 9}" y1="148" x2="${cx + 9}" y2="148"/>
        </g>
      </g>`;
    svg.innerHTML = `
      <defs>
        <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${body1}"/><stop offset="1" stop-color="${body2}"/></linearGradient>
        <linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4fbff"/><stop offset="1" stop-color="#bfe6fa"/></linearGradient>
      </defs>
      <ellipse cx="164" cy="182" rx="140" ry="9" fill="rgba(60,40,70,.18)"/>
      <circle cx="84" cy="148" r="37" fill="#33405c"/><circle cx="240" cy="148" r="37" fill="#33405c"/>
      <path d="M16,132 C16,106 34,98 62,96 L92,92 C108,60 138,44 178,44 C214,44 240,58 254,90 L272,94 C298,100 308,114 308,134 L308,150 L16,150 Z" fill="url(#${id}b)" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>
      <path d="M112,92 C124,68 148,56 178,56 C206,56 224,68 236,92 Z" fill="url(#${id}g)" stroke="#fff" stroke-width="2"/>
      <line x1="174" y1="58" x2="174" y2="92" stroke="#fff" stroke-width="3"/>
      <path d="M126,84 C134,72 146,66 158,64" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".8"/>
      <path d="M20,124 L306,124" stroke="${C.peach}" stroke-width="7" stroke-linecap="round"/>
      <path d="M118,116 c-5,-7 -14,-1 -8,6 l8,7 l8,-7 c6,-7 -3,-13 -8,-6z" fill="#ff9db6" transform="translate(52 -10) scale(.9)"/>
      <circle cx="294" cy="112" r="11" fill="#ffe58a" stroke="${C.gold}" stroke-width="3"/>
      <circle cx="297" cy="109" r="4" fill="#fff"/>
      <circle cx="30" cy="114" r="8" fill="#ff9bb0" stroke="#fff" stroke-width="2"/>
      <rect x="10" y="140" width="304" height="11" rx="5.5" fill="${C.goldLight}" stroke="${C.gold}" stroke-width="2"/>
      <g class="wheels">${wheel(84)}${wheel(240)}</g>`;
    const wheels = [...svg.querySelectorAll(".wheel")];
    return {
      el: svg,
      setSpin(deg) {
        wheels.forEach((w) => {
          const cx = +w.dataset.cx;
          w.querySelector(".spokes").setAttribute("transform", `rotate(${deg} ${cx} 148)`);
        });
      },
    };
  }

  // ── flowers / leaves ─────────────────────────────────────────
  const FLOWER_COLORS = [
    ["#ff9fb8", "#ffd0dc"], ["#ffb996", "#ffe1cd"], ["#9fd4f5", "#dcf0fc"],
    ["#ffffff", "#ffe9ef"], ["#ffc4d6", "#fff0f5"], ["#c9b4ee", "#ece4fb"],
  ];
  function flowerSVG(k, r) {
    const [a, b] = FLOWER_COLORS[k % FLOWER_COLORS.length];
    const id = "fl" + uid++;
    let petals = "";
    for (let i = 0; i < 5; i++) petals += `<ellipse cx="0" cy="-${r * 0.52}" rx="${r * 0.4}" ry="${r * 0.55}" transform="rotate(${i * 72})" fill="url(#${id})" stroke="rgba(120,50,80,.18)" stroke-width="1"/>`;
    return `<defs><radialGradient id="${id}" cx=".5" cy=".85" r=".9"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs>${petals}<circle r="${r * 0.22}" fill="${C.goldLight}" stroke="${C.gold}" stroke-width="1.5"/>`;
  }
  function leafPath(len, w) {
    return `M0,0 C${len * 0.25},-${w} ${len * 0.7},-${w} ${len},0 C${len * 0.7},${w} ${len * 0.25},${w} 0,0 Z`;
  }
  function leafSVG(len, w, dark) {
    return `<path d="${leafPath(len, w)}" fill="${dark ? C.leafDark : C.leaf}" stroke="rgba(30,90,50,.35)" stroke-width="1.2"/><path d="M2,0 L${len * 0.92},0" stroke="rgba(255,255,255,.4)" stroke-width="1.5"/>`;
  }

  // ── rangoli mandala (viewBox -100..100) ─────────────────────
  function rangoliSVG() {
    let s = "";
    s += `<circle r="96" fill="none" stroke="${C.gold}" stroke-width="1.6" stroke-dasharray="2 6" stroke-linecap="round"/>`;
    for (let i = 0; i < 16; i++) {
      const a = i * 22.5;
      s += `<ellipse cx="0" cy="-72" rx="11" ry="22" transform="rotate(${a})" fill="${i % 2 ? C.peach : C.blush}" stroke="${C.gold}" stroke-width="1.6"/>`;
    }
    for (let i = 0; i < 16; i++) {
      const a = i * 22.5 + 11.25;
      s += `<circle cx="0" cy="-92" r="3" transform="rotate(${a})" fill="${C.rose}"/>`;
    }
    for (let i = 0; i < 8; i++) {
      const a = i * 45;
      s += `<path d="M0,-58 L9,-44 L0,-30 L-9,-44 Z" transform="rotate(${a})" fill="${i % 2 ? C.sky : C.lime}" stroke="${C.gold}" stroke-width="1.4"/>`;
    }
    for (let i = 0; i < 8; i++) {
      s += `<ellipse cx="0" cy="-20" rx="6.5" ry="13" transform="rotate(${i * 45 + 22.5})" fill="${C.rose}" opacity=".9"/>`;
    }
    s += `<circle r="12" fill="${C.goldLight}" stroke="${C.gold}" stroke-width="2"/><circle r="5" fill="${C.rose}"/>`;
    return s;
  }

  // border row: alternating diamonds + dots (rangoli line)
  function rangoliLine(w, n) {
    let s = "";
    const step = w / n;
    for (let i = 0; i < n; i++) {
      const x = step * (i + 0.5);
      s += `<path d="M${x},-9 L${x + 8},0 L${x},9 L${x - 8},0 Z" fill="${i % 2 ? C.rose : C.gold}" opacity=".9"/>`;
      if (i < n - 1) s += `<circle cx="${x + step / 2}" cy="0" r="3" fill="${C.sky}"/>`;
    }
    return s;
  }

  window.ART = { C, rng, butterfly, car, flowerSVG, leafSVG, leafPath, rangoliSVG, rangoliLine, FLOWER_COLORS };
})();
