/* ══════════════════════════════════════════════════════════════
   C. Sai Hallie — shared script for the pause-menu pages (Library, Programming)
   Menu + preview panel, EN / 日本語 switch, scramble titles, and the WebGL layer:
   the khaki paper, the BLAME!-style hanging-forest intro (home page, once per visit)
   and the ink-triangle sweep between pages.
   Each page sets window.NIER_PAGE = { entries, stage(entry, ctx), intro } before loading this file.
   ══════════════════════════════════════════════════════════════ */
(() => {
  const PAGE = window.NIER_PAGE || { entries: [], stage: () => "" };
  const ENTRIES = PAGE.entries;

  /* On saihallie.com (or opened locally) the real players embed; anywhere else a preview card links out. */
  const LIVE = location.protocol === "file:" || /(^|\.)saihallie\.com$|^localhost$|^127\./.test(location.hostname);
  const reduced = (() => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } })();
  const root = document.documentElement;
  const $ = id => document.getElementById(id);
  /* The paper, ink drawing and triangle transitions: one fragment shader shared by both renderers */
  const COMPOSITE_FRAG = `
        precision highp float;
        varying vec2 vUv;
        uniform vec2 uRes, uTex, uVP; uniform float uVoidGlow, uDpr, uTime, uCell, uHasScene, uIntro, uCover, uLines, uAberr, uLeave, uBgInk, uBgHatch, uManga;
        uniform sampler2D uScene;
        uniform vec3 uPaper, uPaperHi, uInk, uSoft, uWarm, uWash, uPanelHi, uGridline;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
        float fbm(vec2 p){ return vnoise(p) * 0.55 + vnoise(p * 2.1) * 0.3 + vnoise(p * 4.3) * 0.15; }
        float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
        // The menu's paper, built from my pieces: bleached ground, a blue-lavender wash, the peach band,
        // white pixel grids, vertical scratches, ink blots and specks.
        // Screentone: 45-degree dot grid whose dot size follows the tone value
        float tone(vec2 p, float v){
          vec2 q = vec2(p.x + p.y, p.y - p.x) * 0.7071 / 5.0;
          float r = sqrt(clamp(v, 0.0, 1.0)) * 0.62;
          return 1.0 - smoothstep(r - 0.07, r + 0.07, length(fract(q) - 0.5));
        }
        vec3 paperAt(vec2 p, vec2 uv){
          vec3 c = mix(uPaper, uPaperHi, smoothstep(0.1, 0.9, 1.0 - length((uv - vec2(0.35, 0.6)) * vec2(1.0, 1.2))) * 0.8);
          float n = fbm(p / 260.0);
          float washA = smoothstep(0.5, 0.95, n * 0.75 + uv.x * 0.45);
          vec2 A = vec2(uRes.x * 0.38, -uRes.y * 0.05), B = vec2(uRes.x * 1.05, uRes.y * 0.42);
          vec2 dir = normalize(B - A);
          float d = abs(dot(p - A, vec2(-dir.y, dir.x))) + (fbm(p / 38.0) - 0.5) * 46.0;
          float w = uRes.y * 0.06 + 34.0;
          float bandA = 1.0 - smoothstep(w - 4.0, w + 4.0, d);
          if (uManga > 0.5) {
            c = mix(c, uInk, tone(p, washA * 0.16) * 0.85);
            c = mix(c, uInk, tone(p, bandA * 0.3) * bandA);
          } else {
            c = mix(c, uWash, washA * 0.42);
            c = mix(c, uWarm, bandA * 0.85);
          }
          vec2 gp = mod(p, 9.0);
          float sq = step(2.0, gp.x) * step(2.0, gp.y);
          float r1 = step(uRes.x * 0.66, p.x) * step(p.y, uRes.y * 0.12);
          float r2 = step(uRes.x * 0.8, p.x) * step(uRes.y * 0.86, p.y);
          float r3 = step(p.x, uRes.x * 0.09) * step(uRes.y * 0.3, p.y) * step(p.y, uRes.y * 0.42);
          c = mix(c, mix(uGridline, uPanelHi, sq), clamp(r1 + r2 + r3, 0.0, 1.0) * 0.9);
          for (int i = 0; i < 9; i++) {
            float fi = float(i);
            vec2 a = vec2(hash(vec2(fi, 1.3)), hash(vec2(fi, 2.7))) * uRes;
            float ang = 1.45 + (hash(vec2(fi, 3.1)) - 0.5) * 0.3, len = 80.0 + hash(vec2(fi, 4.9)) * 320.0;
            float s = 1.0 - smoothstep(0.3, 1.0, seg(p, a, a + vec2(cos(ang), sin(ang)) * len));
            c = mix(c, mod(fi, 2.0) < 0.5 ? uPanelHi : uSoft, s * 0.4);
          }
          for (int i = 0; i < 6; i++) {
            float fi = float(i);
            vec2 ctr = vec2(hash(vec2(fi, 7.7)), hash(vec2(fi, 8.3)));
            ctr = vec2(mod(fi, 2.0) < 0.5 ? 0.01 + ctr.x * 0.05 : 0.94 + ctr.x * 0.05, 0.2 + ctr.y * 0.75) * uRes;
            float r = (7.0 + hash(vec2(fi, 9.1)) * 16.0) * clamp(uRes.x / 1100.0, 0.45, 1.0);
            float bd = length(p - ctr) + (fbm(p / 7.0 + fi * 13.0) - 0.5) * r * 0.8;
            c = mix(c, uInk, (1.0 - smoothstep(r - 1.0, r + 1.0, bd)) * 0.9);
          }
          vec2 cell = floor(p / 28.0); vec2 off = vec2(hash(cell + 3.1), hash(cell + 5.7)) * 28.0;
          float sp = step(0.988, hash(cell)) * (1.0 - smoothstep(0.6, 1.8, length(mod(p, 28.0) - off)));
          c = mix(c, uInk, sp * 0.6);
          return c;
        }
        vec4 tri(vec2 p, float size){
          float H = size * 0.8660254;
          float yy = p.y / H; float xx = p.x / size - yy * 0.5;
          vec2 c = floor(vec2(xx, yy)); vec2 f = fract(vec2(xx, yy));
          float up = step(1.0, f.x + f.y);
          vec3 b = mix(vec3(1.0 - f.x - f.y, f.x, f.y), vec3(f.x + f.y - 1.0, 1.0 - f.y, 1.0 - f.x), up);
          return vec4(c, up, min(b.x, min(b.y, b.z)));
        }
        float cover(vec2 p, float size, float prog, float seed){
          if (prog <= 0.0) return 0.0;
          if (prog >= 1.0) return 1.0;
          vec4 t = tri(p, size);
          float H = size * 0.8660254;
          vec2 cc = t.xy + mix(vec2(1.0/3.0), vec2(2.0/3.0), t.z);
          vec2 cp = vec2((cc.x + cc.y * 0.5) * size, cc.y * H);
          float d = clamp(dot(cp / uRes, vec2(0.45, 0.55)), 0.0, 1.0);
          float r = hash(t.xy + t.z * 17.0 + seed * 31.0);
          float local = clamp((prog - (d * 0.55 + r * 0.25) * 0.75) / 0.4, 0.0, 1.0);
          float s = local * local * (3.0 - 2.0 * local);
          return step((1.0 - s) / 3.0 - 0.0001, t.w);
        }
        float hl(float x, float period){ float d = abs(fract(x / period + 0.5) - 0.5) * period; return 1.0 - smoothstep(0.25, 0.9, d); }
        // Ink drawing of the cathedral: x = outline, y = hatching, z = how far it has sunk into the void
        vec3 inkAt(vec2 uv){
          vec2 p = vec2(uv.x, 1.0 - uv.y) * uRes;
          vec2 wob = (vec2(vnoise(p * 0.06), vnoise(p * 0.06 + 9.0)) - 0.5) * 1.6 * uTex;   // shaky pen
          vec4 c = texture2D(uScene, uv + wob);
          float d = c.g;
          vec2 o = uTex * mix(2.1, 1.0, smoothstep(0.03, 0.22, d));                          // heavier line up close
          vec4 a = texture2D(uScene, uv + wob + vec2(o.x, 0.0)), b = texture2D(uScene, uv + wob - vec2(o.x, 0.0));
          vec4 e = texture2D(uScene, uv + wob + vec2(0.0, o.y)), f = texture2D(uScene, uv + wob - vec2(0.0, o.y));
          float dn = min(min(a.g, b.g), min(e.g, f.g));
          float dd = max(max(abs(a.g - d), abs(b.g - d)), max(abs(e.g - d), abs(f.g - d))) / max(min(d, dn), 0.002);
          float nd = max(max(length(a.ba - c.ba), length(b.ba - c.ba)), max(length(e.ba - c.ba), length(f.ba - c.ba)));
          float dm = min(d, dn);
          float fog = smoothstep(0.2, 0.78, d);
          float edge = max(step(0.04, dd), step(0.24, nd)) * (1.0 - smoothstep(0.3, 0.85, dm));
          if (d >= 0.999) return vec3(edge, 0.0, 1.0);
          vec2 pj = p + vec2(sin(p.y * 0.045) * 0.9, sin(p.x * 0.038) * 0.9);
          float lum = c.r;
          float b1 = step(0.3, vnoise(vec2(floor(pj.x / 5.0) * 7.3, pj.y / 26.0)));          // strokes break like a dry pen
          float b2 = step(0.3, vnoise(vec2(floor((pj.x + pj.y) * 0.7071 / 6.0) * 5.1, (pj.x - pj.y) / 30.0)));
          float h1 = hl(pj.x + pj.y * 0.04, 5.0) * (1.0 - smoothstep(0.5, 0.62, lum)) * b1;
          float h2 = hl((pj.x + pj.y) * 0.7071, 6.0) * (1.0 - smoothstep(0.3, 0.4, lum)) * b2;
          float h3 = hl((pj.x - pj.y) * 0.7071, 6.0) * (1.0 - smoothstep(0.18, 0.26, lum));
          float solid = 1.0 - smoothstep(0.12, 0.17, lum);
          float hatch = max(max(h1, h2), max(h3, solid)) * (1.0 - smoothstep(0.12, 0.6, d));
          return vec3(edge, hatch, fog);
        }
        // The void: a printed grey tone that clears to bare paper where the light comes in at the far end
        vec3 voidAt(vec2 p, vec3 paperC, vec3 deep){
          float glow = uVoidGlow * exp(-length((p - uVP * uRes) / uRes.y * vec2(0.8, 1.0)) * 3.0);
          vec3 c = mix(paperC, uPaperHi, glow * 0.9);
          return mix(c, deep, tone(p, mix(0.3, 0.0, smoothstep(0.05, 0.6, glow))) * 0.7);
        }
        vec3 pageAt(vec2 uv, vec2 p, vec3 paperC, vec3 deep){
          vec3 k = inkAt(uv);
          vec3 c = mix(paperC, voidAt(p, paperC, deep), k.z);
          float ink = max(k.x * (1.0 - k.z * 0.75), k.y);
          ink = max(step(0.9, ink), tone(p, ink * 0.85));                                      // faint ink prints as dots, never as grey
          return mix(c, deep, ink);
        }
        // Ink spatter and spray, gathered in a few places like the drawn pages
        float spatter(vec2 p){
          float s = 0.0;
          for (int i = 0; i < 4; i++) {
            float fi = float(i);
            vec2 ctr = vec2(hash(vec2(fi, 21.0)), hash(vec2(fi, 23.0))) * uRes;
            float pr = exp(-length(p - ctr) / (uRes.y * 0.16));
            vec2 g = floor(p / 2.0);
            s = max(s, step(1.0 - 0.09 * pr, hash(g + fi * 7.0)));
            vec2 gc = floor(p / 14.0); vec2 off = vec2(hash(gc + fi), hash(gc + fi + 3.0)) * 14.0;
            s = max(s, step(1.0 - 0.12 * pr, hash(gc * 1.7 + fi)) * (1.0 - smoothstep(1.0, 2.6, length(mod(p, 14.0) - off))));
          }
          return s;
        }
        void main(){
          vec2 px = gl_FragCoord.xy / uDpr;
          vec2 p = vec2(px.x, uRes.y - px.y);
          float vg = 1.0 - length((vUv - vec2(0.5, 0.55)) * vec2(1.0, 1.25));
          vec3 paper = mix(uPaper, uPaperHi, smoothstep(0.2, 0.9, vg) * 0.85);
          float grain = (hash(p + fract(uTime) * 91.0) - 0.5) * 0.04;
          vec3 menu = paperAt(p, vUv) + grain;
          vec3 col = menu;
          if (uIntro > 0.5) {
            vec3 deep = uInk * 0.5;
            vec3 ic;
            if (uAberr > 0.0) {
              vec2 o = vec2(uAberr, 0.0);
              ic = vec3(pageAt(vUv + o, p, paper, deep).r, pageAt(vUv, p, paper, deep).g, pageAt(vUv - o, p, paper, deep).b);
            } else ic = pageAt(vUv, p, paper, deep);
            ic = mix(ic, deep, spatter(p) * 0.9);
            // drawn as a manga panel: a hand-ruled border inside a paper gutter
            float gm = uRes.x < 700.0 ? 9.0 : 16.0;
            vec2 q = min(p, uRes - p) - gm;
            float inside = step(0.0, min(q.x, q.y));
            float rule = 1.0 - smoothstep(1.1, 2.0, abs(min(q.x, q.y) - 1.0 + (vnoise(p * 0.08) - 0.5) * 0.8));
            ic = mix(uPaperHi, ic, inside);
            ic = mix(ic, deep, rule);
            vec4 big = tri(p + vec2(0.0, uTime * 40.0), uCell * 3.0);
            float lat = 1.0 - smoothstep(0.5, 1.4, big.w * uCell * 3.0 * 0.8660254);
            ic = mix(ic, vec3(0.97, 0.96, 0.92), lat * uLines * 0.85) + grain;
            col = mix(ic, menu, cover(p, uCell, uCover, 0.0));
          }
          col = mix(col, uInk, cover(p, uCell, uLeave, 1.0));
          gl_FragColor = vec4(col, 1.0);
        }`;

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---------- Language: remembered per visitor and shared by every page ---------- */
  const LANG_KEY = "saihallie_lang";
  let lang = "en";
  try { const v = localStorage.getItem(LANG_KEY); if (v === "en" || v === "ja") lang = v; } catch (e) {}
  const T = (en, ja) => (lang === "ja" && ja != null ? ja : en);
  const pick = (e, k) => T(e[k], e[k + "Ja"]);
  const ctx = () => ({ lang, LIVE, T, esc });

  /* ---------- Scramble: my scramble script, made reusable ----------
     Each character fades in, flickers through random characters every 3 frames,
     and settles after `settle` frames (32 in the original). */
  const SCR = [...'!@£$%&}{":;?><][+=-_qwertyuiopasdfghjklzxcvbnmアイウオカキクケコサシスセソガギグゲゴパピプペポ'];
  function scramble(el, text, { delay = 0, settle = 32 } = {}) {
    const token = (el._scr = (el._scr || 0) + 1);
    if (reduced) { el.textContent = text; return; }
    const chars = [...text];
    el.setAttribute("aria-label", text);
    el.innerHTML = chars.map(ch => `<span class="scr-ch" aria-hidden="true">${ch === " " ? "&nbsp;" : esc(ch)}</span>`).join("");
    const spans = [...el.children];
    let idx = 0, frame = 0;
    const step = () => {
      if (el._scr !== token) return;                          // a newer scramble took over
      if (idx >= chars.length) { el.textContent = text; el.removeAttribute("aria-label"); return; }
      const s = spans[idx], ch = chars[idx];
      s.classList.add("on");
      if (frame % 3 === 0 && ch !== " ") s.textContent = SCR[Math.floor(Math.random() * SCR.length)];
      if (frame % settle === 0 && frame !== 0) { s.textContent = ch === " " ? "\u00a0" : ch; idx++; }
      frame++;
      requestAnimationFrame(step);
    };
    setTimeout(() => requestAnimationFrame(step), delay);
  }
  const textOf = el => (el.dataset.en ? (lang === "ja" ? el.dataset.ja : el.dataset.en) : (el.dataset.text || (el.dataset.text = el.textContent.trim())));
  const isFoot = el => !!el.closest(".foot");
  function scrambleTitles() {
    document.querySelectorAll(".title-row .scramble").forEach((el, i) => scramble(el, textOf(el), { delay: 400 + i * 200 }));
  }
  // Footer text scrambles in when it scrolls into view (faster settle, it is longer)
  const footDone = new WeakSet();
  const footObs = "IntersectionObserver" in window ? new IntersectionObserver(entries => entries.forEach(en => {
    if (!en.isIntersecting || !root.classList.contains("ready")) return;
    footObs.unobserve(en.target); footDone.add(en.target);
    scramble(en.target, textOf(en.target), { delay: 120 + (+en.target.dataset.order || 0) * 160, settle: 5 });
  }), { threshold: 0.2 }) : null;

  /* ---------- Menu ---------- */
  const list = $("list"), cursor = $("cursor"), stage = $("stage");
  function paintList() {
    list.innerHTML = ENTRIES.map((e, i) =>
      (e.group ? `<li class="group" role="presentation" data-g="${i}"><span>${esc(pick(e, "group"))}</span></li>` : "") +
      `<li><button class="item" id="item-${i}" style="--i:${i}" data-i="${i}"><span class="sq"></span><span class="t">${esc(pick(e, "title"))}</span><span class="y${e.yClass ? " " + e.yClass : ""}">${esc(pick(e, "year") || "")}</span></button></li>`).join("");
  }
  paintList();
  let sel = -1, loadTimer = null, typeTimer = null;

  function typeText(text) {
    const el = $("desc");
    clearInterval(typeTimer);
    if (reduced) { el.textContent = text; return; }
    let n = 0; el.textContent = "";
    typeTimer = setInterval(() => { n += 2; el.textContent = text.slice(0, n); if (n >= text.length) clearInterval(typeTimer); }, 16);
  }
  function fillStage(e) { stage.innerHTML = PAGE.stage(e, ctx()); }
  function placeCursor() {
    const b = $("item-" + sel); if (!b) return;
    cursor.style.transform = `translateY(${b.offsetTop - list.scrollTop + 4}px)`;
  }
  function relabel(e) {
    $("pTitle").textContent = pick(e, "title");
    $("pKind").textContent = pick(e, "kind");
    $("pNet").textContent = "NET " + (e.net || e.title.toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_|_$/g, ""));
  }
  const narrow = () => { try { return matchMedia("(max-width: 860px)").matches; } catch (e) { return false; } };

  function select(i, opts = {}) {
    i = Math.max(0, Math.min(ENTRIES.length - 1, i));
    if (i === sel && !opts.force) return;
    if (sel >= 0) { const old = $("item-" + sel); old.removeAttribute("aria-current"); old.querySelector(".trail")?.remove(); }
    sel = i;
    const btn = $("item-" + i), e = ENTRIES[i];
    btn.setAttribute("aria-current", "true");
    const tr = document.createElement("span"); tr.className = "trail"; btn.appendChild(tr);
    if (list.scrollHeight > list.clientHeight + 2) {
      const top = btn.offsetTop, bot = top + btn.offsetHeight;
      if (top < list.scrollTop) list.scrollTop = top - 4;
      else if (bot > list.scrollTop + list.clientHeight) list.scrollTop = bot - list.clientHeight + 4;
    }
    placeCursor();
    relabel(e);
    typeText(pick(e, "desc"));
    clearTimeout(loadTimer);
    loadTimer = setTimeout(() => fillStage(e), opts.now ? 0 : 220);
    if (opts.focus) btn.focus({ preventScroll: true });
    // On phones the panel and the list are stacked: bring the panel into view after a tap
    if (opts.tap && narrow()) {
      const panel = stage.closest(".panel"), r = panel.getBoundingClientRect();
      if (r.top < 0 || r.top > innerHeight * 0.6) panel.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }
  }
  list.addEventListener("click", ev => { const b = ev.target.closest(".item"); if (b) select(+b.dataset.i, { now: true, tap: true }); });
  list.addEventListener("scroll", placeCursor);
  addEventListener("resize", placeCursor);       // only move the pointer: refilling would restart a playing video

  /* ---------- EN / 日本語 ---------- */
  function applyLang(l) {
    lang = l; root.lang = l;
    const ready = root.classList.contains("ready");
    document.querySelectorAll("[data-en][data-ja]").forEach(el => {
      const text = l === "ja" ? el.dataset.ja : el.dataset.en;
      if (el.tagName === "TITLE") { document.title = text; return; }
      if (el.classList.contains("scramble") && ready && (!isFoot(el) || footDone.has(el))) scramble(el, text, { settle: isFoot(el) ? 5 : 32 });
      else el.textContent = text;
    });
    document.querySelectorAll("[data-label-en]").forEach(el => el.setAttribute("aria-label", l === "ja" ? el.dataset.labelJa : el.dataset.labelEn));
    document.querySelectorAll(".lang-toggle").forEach(btn => {
      btn.querySelectorAll(".lang-option").forEach(o => o.classList.toggle("on", o.dataset.lang === l));
      btn.setAttribute("aria-label", l === "ja" ? "Switch to English" : "日本語に切り替える");
    });
    ENTRIES.forEach((e, i) => { const g = list.querySelector(`.group[data-g="${i}"] span`); if (g) g.textContent = pick(e, "group"); const b = $("item-" + i); if (b) { b.querySelector(".t").textContent = pick(e, "title"); b.querySelector(".y").textContent = pick(e, "year") || ""; } });
    if (sel >= 0) {
      const e = ENTRIES[sel];
      relabel(e); typeText(pick(e, "desc"));
      if (!(LIVE && e.player)) fillStage(e);      // don't reload a player that may be playing
    }
    try { localStorage.setItem(LANG_KEY, l); } catch (e) {}
  }
  applyLang(lang);
  document.querySelectorAll(".lang-toggle").forEach(btn => btn.addEventListener("click", ev => {
    const opt = ev.target.closest(".lang-option");
    const next = (opt && opt.dataset.lang) || (lang === "ja" ? "en" : "ja");
    if (next !== lang) applyLang(next);
  }));

  /* ---------- Intro quality: full detail on computers, lighter on phones ---------- */
  const PRESETS = {
    full:  { name: "Computer", scale: 1,   dpr: 2, density: 1.4, note: "Full resolution and the densest city." },
    light: { name: "Phone",    scale: 0.75, dpr: 1, density: 0.7, note: "Three-quarter resolution and a lighter city." },
  };
  const phoneLike = (() => { try { return matchMedia("(hover: none)").matches || innerWidth < 700; } catch (e) { return innerWidth < 700; } })();
  let presetKey = phoneLike ? "light" : "full";

  /* ---------- WebGL background and transitions ---------- */
  /* ---------- WebGL ----------
     three.js (about 600 KB) is only downloaded when the intro is going to play: the home page, once per visit.
     Every other page draws the same paper and ink transitions with a small plain-WebGL renderer below. */
  const canvas = $("gl");
  const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js";
  let gl = null;
  let seen = false;
  try { seen = sessionStorage.getItem("csh-intro") === "1"; } catch (e) {}
  const wantIntro = !!PAGE.intro && !reduced && (!LIVE || !seen);

  function loadThree() {
    return new Promise((resolve, reject) => {
      if (window.THREE) return resolve();
      const s = document.createElement("script");
      s.src = THREE_URL; s.async = true;
      s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
      setTimeout(() => reject(new Error("three.js took too long")), 6000);  // slow network: skip the intro
    });
  }

  /* ---- Paper without three.js: the same composite shader drawn on one full-screen quad ---- */
  function setupLiteGL() {
    const g = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!g) return null;
    const compile = (type, src) => {
      const sh = g.createShader(type); g.shaderSource(sh, src); g.compileShader(sh);
      if (!g.getShaderParameter(sh, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(sh));
      return sh;
    };
    const prog = g.createProgram();
    g.attachShader(prog, compile(g.VERTEX_SHADER, "attribute vec2 position; varying vec2 vUv; void main(){ vUv = position * 0.5 + 0.5; gl_Position = vec4(position, 0.0, 1.0); }"));
    g.attachShader(prog, compile(g.FRAGMENT_SHADER, COMPOSITE_FRAG));
    g.linkProgram(prog);
    if (!g.getProgramParameter(prog, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(prog));
    g.useProgram(prog);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
    const pos = g.getAttribLocation(prog, "position");
    g.enableVertexAttribArray(pos); g.vertexAttribPointer(pos, 2, g.FLOAT, false, 0, 0);

    const css = getComputedStyle(root);
    const rgb = name => {
      let h = css.getPropertyValue(name).trim().replace("#", "");
      if (h.length === 3) h = h.replace(/./g, "$&$&");
      const n = parseInt(h, 16);
      return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
    };
    const U = {
      uRes: { value: [1, 1] }, uTex: { value: [1, 1] }, uVP: { value: [0.5, 0.45] }, uDpr: { value: 1 }, uTime: { value: 0 }, uCell: { value: 88 },
      uHasScene: { value: 0 }, uIntro: { value: 0 }, uCover: { value: 1 }, uLines: { value: 0 }, uAberr: { value: 0 }, uLeave: { value: 0 },
      uBgInk: { value: 0 }, uBgHatch: { value: 0 }, uVoidGlow: { value: 0 }, uManga: { value: 0 },
      uPaper: { value: rgb("--paper") }, uPaperHi: { value: rgb("--paper-hi") }, uInk: { value: rgb("--ink") }, uSoft: { value: rgb("--ink-soft") },
      uWarm: { value: rgb("--warm") }, uWash: { value: rgb("--wash") }, uPanelHi: { value: rgb("--panel-hi") }, uGridline: { value: rgb("--gridline") },
    };
    const where = {};
    for (const k in U) where[k] = g.getUniformLocation(prog, k);
    const upload = () => {
      for (const k in U) {
        const v = U[k].value, at = where[k];
        if (!at) continue;
        if (Array.isArray(v)) (v.length === 2 ? g.uniform2fv : g.uniform3fv).call(g, at, v);
        else g.uniform1f(at, v);
      }
    };

    let dirty = true, anim = null;
    const t0 = performance.now();
    function resize() {
      const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, PRESETS[presetKey].dpr);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      g.viewport(0, 0, canvas.width, canvas.height);
      U.uRes.value = [w, h]; U.uDpr.value = dpr; U.uCell.value = w < 700 ? 56 : 88;
      dirty = true;
    }
    addEventListener("resize", resize);
    function frame(now) {
      requestAnimationFrame(frame);
      if (!anim && !dirty) return;                      // a still page costs nothing
      dirty = false;
      U.uTime.value = (now - t0) / 1000;
      if (anim) anim(now);
      upload();
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    }
    resize();
    requestAnimationFrame(frame);

    return {
      U, lite: true,
      redraw() { dirty = true; },
      sweep(from, to, ms, done) {
        const start = performance.now();
        anim = now => {
          const k = Math.min(1, (now - start) / ms);
          U.uLeave.value = from + (to - from) * k;
          if (k >= 1) { anim = null; dirty = true; done && done(); }
          else dirty = true;
        };
      },
    };
  }
  function useLite() {
    try { gl = setupLiteGL(); } catch (err) { gl = null; }
    if (!gl) root.classList.add("no-gl");
  }

  function setupGL() {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "low-power" });
    const isGL2 = renderer.capabilities.isWebGL2;
    const css = getComputedStyle(root);
    const col = name => new THREE.Color(css.getPropertyValue(name).trim());
    const FAR = 1100;

    /* ---- The hanging cathedral, drawn into a buffer: R = light, G = depth, BA = view normal ----
       A ribbed, bone-like vault over a long nave, its colonnade dropping into a void, and on both sides
       a forest of towers hanging from a lattice ceiling. A thin bridge runs down the middle. */
    const sceneVert = `
      varying vec3 vLocal; varying vec3 vPos; varying vec3 vScale; varying vec3 vObjN; varying vec3 vWorldN; varying vec3 vViewN; varying float vDepth;
      uniform float uFar;
      mat3 m3(mat4 m){ return mat3(m[0].xyz, m[1].xyz, m[2].xyz); }
      void main(){
        mat4 im = mat4(1.0);
        #ifdef USE_INSTANCING
          im = instanceMatrix;
        #endif
        vec3 s = vec3(length(im[0].xyz), length(im[1].xyz), length(im[2].xyz));
        vLocal = position * s; vPos = position; vScale = s;
        vObjN = normal;
        vec3 wn = m3(modelMatrix) * (m3(im) * normal);
        vWorldN = normalize(wn);
        vViewN = normalize(m3(viewMatrix) * wn);
        vec4 vp = viewMatrix * modelMatrix * im * vec4(position, 1.0);
        vDepth = -vp.z / uFar;
        gl_Position = projectionMatrix * vp;
      }`;
    const sceneFrag = `
      varying vec3 vLocal; varying vec3 vPos; varying vec3 vScale; varying vec3 vObjN; varying vec3 vWorldN; varying vec3 vViewN; varying float vDepth;
      uniform float uKind, uCyl, uNearDark; uniform vec3 uLight;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main(){
        vec3 n = normalize(vWorldN);
        float shade = 0.16 + 0.84 * max(dot(n, normalize(uLight)), 0.0);
        if (n.y < -0.55) shade = 0.05;                                         // undersides are solid ink
        float u = uCyl > 0.5 ? atan(vPos.z, vPos.x) * vScale.x : (abs(vObjN.x) > 0.5 ? vLocal.z : vLocal.x);
        float v = vLocal.y;
        float side = 1.0 - step(0.5, abs(vObjN.y));
        float near = 1.0 - smoothstep(0.04, 0.3, vDepth);
        shade *= mix(1.0, uNearDark, near);                                          // the foreground sinks into black
        if (uKind < 0.5) {                                                     // columns: long dry-brush streaks
          float st = vnoise(vec2(u * 0.85, v * 0.012 + u * 2.7));
          shade = mix(shade, 0.92, smoothstep(0.64, 0.72, st) * side * (0.55 + 0.45 * near));
          shade *= mix(1.0, 0.25, smoothstep(0.34, 0.26, st) * side);
          shade *= 1.0 - step(fract(v / 26.0), 0.02) * side * 0.8;
        } else if (uKind < 1.5) {                                              // coiled, ribbed sleeves
          float b = fract(v / 2.3);
          float hi = smoothstep(0.5, 0.58, b) * smoothstep(0.96, 0.86, b);
          shade = side > 0.5 ? mix(0.04, 0.35 + 0.6 * max(shade, 0.35), hi) : shade;
        } else if (uKind < 2.5) {                                              // machinery: windows and seams
          float w = step(0.25, fract(u / 3.4)) * step(fract(u / 3.4), 0.7) * step(0.3, fract(v / 5.0)) * step(fract(v / 5.0), 0.78);
          float seam = max(step(fract(v / 17.0), 0.05), step(fract(u / 13.0), 0.06));
          shade = mix(shade, shade * 0.22, max(w * step(0.45, hash(floor(vec2(u / 3.4, v / 5.0)))), seam * 0.8) * side);
        } else if (uKind < 3.5) {                                              // bone: lumpy, a few marks
          shade *= 0.75 + 0.5 * vnoise(vLocal.xz * 0.35 + vLocal.y * 0.2);
        } else if (uKind < 4.5) {                                              // grating
          shade = mix(shade, shade * 0.3, step(fract(vLocal.z / 1.3), 0.4) * side);
        } else shade = 0.0;                                                    // silhouettes
        gl_FragColor = vec4(shade, vDepth, normalize(vViewN).xy * 0.5 + 0.5);
      }`;
    // Two intro scenes: the hanging cathedral, and the hanging forest drawn from the single spread
    const SCENES = {
      forest:    { light: [-0.72, 0.6, 0.1], nearDark: 0.7, glow: 0, P0: [2, 15, 72], P1: [1, 13, 46], LOOK: [0, 24, -900], FAR: [0, 14, -1100], roll: [0.012, -0.008] },
      cathedral: { light: [-0.32, 0.8, -0.5], nearDark: 0.5, glow: 1, P0: [2.5, -32, 108], P1: [1.5, -35, 80], LOOK: [-8, -38, -800], FAR: [0, -10, -980], roll: [-0.05, 0.025] },
    };
    let sceneKey = "forest";
    const SU = { uLight: { value: new THREE.Vector3() }, uNearDark: { value: 0.5 } };
    const mkMat = (k, cylinder) => new THREE.ShaderMaterial({ vertexShader: sceneVert, fragmentShader: sceneFrag, uniforms: { ...SU, uKind: { value: k }, uCyl: { value: cylinder ? 1 : 0 }, uFar: { value: FAR } } });
    const mats = [0, 1, 2, 3, 4, 5].map(k => mkMat(k, false)), cmats = [0, 1, 2, 3, 4, 5].map(k => mkMat(k, true));
    const lineMat = new THREE.ShaderMaterial({
      uniforms: { uFar: { value: FAR } },
      vertexShader: `varying float vDepth; uniform float uFar; void main(){ vec4 vp = viewMatrix * modelMatrix * vec4(position, 1.0); vDepth = -vp.z / uFar; gl_Position = projectionMatrix * vp; }`,
      fragmentShader: `varying float vDepth; void main(){ gl_FragColor = vec4(0.0, vDepth, 0.5, 0.5); }`,
    });

    let city = null, cam3d = null, rt = null, cfg = PRESETS[presetKey], builtDensity = 0, builtScene = null, pieces = 0;
    function buildCity(density) {
      if (city) city.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      builtDensity = density; builtScene = sceneKey;
      city = new THREE.Scene();
      { const sc = SCENES[sceneKey]; SU.uLight.value.set(...sc.light); SU.uNearDark.value = sc.nearDark; U.uVoidGlow.value = sc.glow; }
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const Z0 = 170, Z1 = -980, LEN = Z0 - Z1, ZM = (Z0 + Z1) / 2;      // nave runs down -z
      const NW = 44, SPRING = 0, APEX = 100, CEIL = 178, BOTTOM = -760, DECK = -60;
      const boxes = [[], [], [], [], [], []], cyls = [[], [], [], [], [], []], seg = [];
      const e = new THREE.Euler(), q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
      const mtx = (x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => { e.set(rx, ry, rz); q.setFromEuler(e); return new THREE.Matrix4().compose(P.set(x, y, z), q, S.set(sx, sy, sz)); };
      const box = (k, ...a) => boxes[k].push(mtx(...a));
      const cyl = (k, x, y, z, r, h, rx = 0, ry = 0, rz = 0) => cyls[k].push(mtx(x, y, z, r, h, r, rx, ry, rz));
      const cable = (ax, ay, az, bx, by, bz, sag = 0, n = 14) => {
        let px = ax, py = ay, pz = az;
        for (let k = 1; k <= n; k++) { const t = k / n, nx = ax + (bx - ax) * t, nz = az + (bz - az) * t, ny = ay + (by - ay) * t - sag * 4 * t * (1 - t); seg.push(px, py, pz, nx, ny, nz); px = nx; py = ny; pz = nz; }
      };
      const archY = x => SPRING + (APEX - SPRING) * Math.pow(Math.max(0, 1 - (x / NW) ** 2), 0.42);
      // Lumpy tube: thick where it springs, swollen at the joints, like bone
      const boneTube = (curve, segs, rad, bulbs, radial = 8) => {
        const g = new THREE.TubeGeometry(curve, segs, rad, radial, false), pos = g.attributes.position, uv = g.attributes.uv, c = new THREE.Vector3(), v = new THREE.Vector3();
        for (let i = 0; i < pos.count; i++) {
          const t = uv.getX(i); curve.getPointAt(t, c); v.fromBufferAttribute(pos, i).sub(c);
          const f = 1 + 0.75 * Math.pow(Math.abs(Math.sin(t * Math.PI * bulbs)), 8) + 1.6 * (1 - Math.min(1, Math.min(t, 1 - t) / 0.12));
          pos.setXYZ(i, c.x + v.x * f, c.y + v.y * f, c.z + v.z * f);
        }
        g.computeVertexNormals(); return g;
      };

      if (sceneKey === "cathedral") {
      // Transverse ribs of the vault, and the colonnade they spring from, dropping into the void
      const ribPts = []; for (let i = 0; i <= 40; i++) { const x = -NW + (2 * NW * i) / 40; ribPts.push(new THREE.Vector3(x, archY(x), 0)); }
      const ribGeo = boneTube(new THREE.CatmullRomCurve3(ribPts), 80, 2.3, 5);
      const ribs = [];
      // Every other rib gets a column. The columns never reach a floor: they hang into the void and end in ragged tips.
      const hangCol = (x, z, r, top, bot) => {
        cyl(0, x, (top + bot) / 2, z, r, top - bot);
        if (rnd() < 0.5) cyl(1, x, bot + 8 + rnd() * (top - bot - 30), z, r * 1.25, 6 + rnd() * 16);
        let ty = bot, tw = r;
        for (let k = 0, nk = 1 + Math.floor(rnd() * 3); k < nk; k++) { tw *= 0.5 + rnd() * 0.25; const th = 4 + rnd() * 14; cyl(rnd() < 0.5 ? 1 : 0, x, ty - th / 2, z, tw, th); ty -= th; }
        cyl(0, x, ty - 6, z, 0.3, 12 + rnd() * 14);
        if (rnd() < 0.6) cable(x, bot, z, x + (rnd() - 0.5) * 6, bot - 15 - rnd() * 50, z + (rnd() - 0.5) * 6);
      };
      let ri = 0;
      for (let z = Z0; z > Z1; z -= 15, ri++) {
        ribs.push(new THREE.Matrix4().makeTranslation(0, 0, z));
        if (ri % 2) continue;
        for (const s of [-1, 1]) {
          hangCol(s * NW, z, 2.4 + rnd() * 1.3, SPRING, DECK - 18 - Math.pow(rnd(), 2) * 260);
          if (rnd() < 0.3) hangCol(s * (NW + 5 + rnd() * 3), z + (rnd() - 0.5) * 6, 0.8 + rnd() * 1.1, SPRING - 4, DECK - 10 - rnd() * 200);
        }
      }
      const rm = new THREE.InstancedMesh(ribGeo, mats[3], ribs.length); ribs.forEach((m, i) => rm.setMatrixAt(i, m)); rm.frustumCulled = false; city.add(rm);
      // Longitudinal ribs, wavering, so the vault reads as a ribcage with oval openings
      for (const fx of [-0.82, -0.5, 0, 0.5, 0.82]) {
        const pts = []; for (let z = Z0; z >= Z1; z -= 7.5) { const x = fx * NW + Math.sin(z * 0.21 + fx * 5) * 2.2; pts.push(new THREE.Vector3(x, archY(x) - 1.5 + Math.sin(z * 0.418) * 1.4, z)); }
        city.add(new THREE.Mesh(boneTube(new THREE.CatmullRomCurve3(pts), 900, 1.2, LEN / 15, 6), mats[3]));
      }
      // Pendants hanging from the vault, ending well above the bridge
      for (let i = 0, n = Math.round(16 * density); i < n; i++) {
        const x = (rnd() - 0.5) * 56, z = -60 - rnd() * 860, top = archY(x) + 4, L = 25 + rnd() * 40, r0 = 2 + rnd() * 3.5;
        for (let s = 0; s < 4; s++) { const h = L / 4; cyl(s % 2 ? 0 : 1, x, top - h * (s + 0.5), z, r0 * (1 - s * 0.2), h); }
        cyl(0, x, top - L - 6, z, 0.45, 12);
        for (let c = 0; c < 2; c++) cable(x + (rnd() - 0.5) * r0, top - L, z, x + (rnd() - 0.5) * 4, top - L - 12 - rnd() * 30, z + (rnd() - 0.5) * 4);
      }

      // Aisles: a lattice ceiling and a forest of towers hanging from it
      const tips = [];
      for (const s of [-1, 1]) {
        for (let x = NW + 10; x < NW + 260; x += 12 + rnd() * 6) box(rnd() < 0.5 ? 0 : 2, s * x, CEIL - rnd() * 10, ZM, 3 + rnd() * 3, 4 + rnd() * 6, LEN);
        for (let z = Z0; z > Z1; z -= 18 + rnd() * 10) box(rnd() < 0.5 ? 0 : 2, s * (NW + 135), CEIL - 9 - rnd() * 8, z, 270, 3 + rnd() * 4, 2 + rnd() * 3);
        for (let i = 0, n = Math.round(160 * density); i < n; i++) box(2, s * (NW + 12 + rnd() * 240), CEIL - 18 - rnd() * 8, Z0 - rnd() * LEN, 3 + rnd() * 12, 3 + rnd() * 8, 3 + rnd() * 12);
        for (let i = 0, n = Math.round(85 * density); i < n; i++) {
          const x = s * (NW + 14 + rnd() * 235), z = Z0 - 30 - rnd() * (LEN - 30);
          const L = 70 + Math.pow(rnd(), 0.7) * 420, bot = CEIL - L, round = rnd() < 0.45, w = round ? 2 + rnd() * 4 : 4 + rnd() * 9;
          if (round) cyl(rnd() < 0.6 ? 0 : 1, x, CEIL - L / 2, z, w, L); else box(rnd() < 0.5 ? 2 : 0, x, CEIL - L / 2, z, w, L, w * (0.6 + rnd() * 0.6));
          for (let g = 0, ng = 2 + Math.floor(rnd() * 6 * density); g < ng; g++) {   // boxes clamped to the shaft
            const bw = 2 + rnd() * 6, bh = 5 + rnd() * 22, by = bot + 10 + rnd() * (L - 30), dir = rnd() < 0.5 ? -1 : 1, alongX = rnd() < 0.5;
            const off = w / 2 + bw / 2 - 0.8;
            box(rnd() < 0.6 ? 2 : 0, x + (alongX ? dir * off : (rnd() - 0.5) * w), by, z + (alongX ? (rnd() - 0.5) * w : dir * off), alongX ? bw : bw * 0.8, bh, alongX ? bw * 0.8 : bw);
          }
          if (rnd() < 0.5) cyl(1, x, bot + 20 + rnd() * (L - 40), z, w * 0.75, 8 + rnd() * 26);   // ribbed sleeve
          let ty = bot, tw = w;                                                                // ragged, tapering tip
          for (let k = 0, nk = 1 + Math.floor(rnd() * 3); k < nk; k++) { tw *= 0.45 + rnd() * 0.25; const th = 5 + rnd() * 18; box(rnd() < 0.5 ? 0 : 2, x + (rnd() - 0.5) * w * 0.4, ty - th / 2, z + (rnd() - 0.5) * w * 0.4, tw, th, tw); ty -= th; }
          cyl(0, x, ty - 5, z, 0.35, 10 + rnd() * 18);
          for (let c = 0, nc = Math.floor(rnd() * 3); c < nc; c++) cable(x + (rnd() - 0.5) * w, bot, z + (rnd() - 0.5) * w, x + (rnd() - 0.5) * 8, bot - 10 - rnd() * 55, z + (rnd() - 0.5) * 8);
          tips.push([x, bot, z]);
        }
      }
      for (let i = 0, n = Math.round(60 * density); i < n; i++) {                          // cables slung between towers
        const a = tips[Math.floor(rnd() * tips.length)], b = tips[Math.floor(rnd() * tips.length)];
        if (a === b || Math.hypot(a[0] - b[0], a[2] - b[2]) > 70 || Math.sign(a[0]) !== Math.sign(b[0])) continue;
        const ya = a[1] + 10 + rnd() * 60, yb = b[1] + 10 + rnd() * 60;
        cable(a[0], ya, a[2], b[0], yb, b[2], 8 + rnd() * 25, 16);
      }

      // The bridge down the nave, its pipes, hangers, and a few crossings far below
      box(2, 0, DECK - 1.1, ZM, 7, 2.2, LEN);
      for (const s of [-1, 1]) {
        box(4, s * 3.4, DECK + 0.9, ZM, 0.3, 0.25, LEN);
        cyl(1, s * 2.1, DECK - 3.4, ZM, 1.05, LEN, Math.PI / 2);
        for (let z = Z0 - 10; z > Z1; z -= 45) cable(s * 3.4, DECK + 0.9, z, s * (NW - 3), archY(NW - 3) + 1, z + (rnd() - 0.5) * 10, 0, 6);
        for (let z = Z0; z > Z1; z -= 3) box(4, s * 3.4, DECK + 0.4, z, 0.18, 1.0, 0.18);
      }
      for (let i = 0; i < 8; i++) {
        const y = -260 + rnd() * 170, z = -110 - rnd() * 760;
        box(rnd() < 0.5 ? 2 : 0, 0, y, z, 560, 2.5 + rnd() * 3, 4 + rnd() * 6, 0, 0, (rnd() - 0.5) * 0.12);
      }
      // A lone figure on the bridge, for scale
      { const fz = -52, fx = 0.9, fy = DECK, k = 1.6, part = (x, y, w, h, d) => box(5, fx + x * k, fy + y * k, fz, w * k, h * k, d * k);
        part(-0.22, 0.95, 0.32, 1.9, 0.35); part(0.22, 0.95, 0.32, 1.9, 0.35);                // legs
        part(0, 2.35, 1.0, 2.0, 0.55); part(0, 1.5, 1.2, 1.3, 0.7);                           // body, coat
        part(-0.62, 2.3, 0.24, 1.6, 0.3); part(0.62, 2.3, 0.24, 1.6, 0.3);                    // arms
        part(0, 3.65, 0.5, 0.6, 0.5); }                                                        // head
      // Foreground: one huge coiled column on the right, a cluster of thin ones on the left
      cyl(1, 34, (CEIL + BOTTOM) / 2, 36, 8.5, CEIL - BOTTOM);
      cyl(0, 42.5, (CEIL + BOTTOM) / 2, 28, 2.2, CEIL - BOTTOM);
      cyl(0, -33, (CEIL + BOTTOM) / 2, 52, 3.4, CEIL - BOTTOM);
      cyl(0, -37.8, (CEIL + BOTTOM) / 2, 58, 1.7, CEIL - BOTTOM);
      cyl(1, -30.4, (CEIL + BOTTOM) / 2, 63, 1.3, CEIL - BOTTOM);
      } else {
      // The hanging forest: a vast lattice ceiling, towers hanging from it into a flat grey void,
      // a scaffolded building on the right, and one figure falling past it.
      const TOP = 110, XS = 640, ZA = 70, ZB = -1150, ZL = ZA - ZB, ZC = (ZA + ZB) / 2;
      box(0, 0, TOP + 18, ZC, 2 * XS, 6, ZL);                                                        // the dark mass above
      for (let x = -XS; x <= XS; x += 14 + rnd() * 10) box(rnd() < 0.5 ? 0 : 2, x, TOP + 4 + rnd() * 8, ZC, 2.5 + rnd() * 3, 3 + rnd() * 5, ZL);
      for (let z = ZA; z > ZB; z -= 12 + rnd() * 10) box(rnd() < 0.5 ? 0 : 2, 0, TOP - 4 - rnd() * 6, z, 2 * XS, 2.5 + rnd() * 4, 2 + rnd() * 3);
      for (let i = 0, n = Math.round(700 * density); i < n; i++) box(2, (rnd() - 0.5) * 2 * XS, TOP - 12 - rnd() * 10, ZA - rnd() * ZL, 3 + rnd() * 14, 2 + rnd() * 8, 3 + rnd() * 14);
      for (let i = 0, n = Math.round(160 * density); i < n; i++) box(rnd() < 0.5 ? 0 : 4, (rnd() - 0.5) * 2 * XS, TOP - 8 - rnd() * 14, ZA - rnd() * ZL, 40 + rnd() * 60, 1.4 + rnd() * 2, 1.6 + rnd() * 2, 0, rnd() * Math.PI, (rnd() - 0.5) * 0.5);
      for (let i = 0, n = Math.round(110 * density); i < n; i++) { const r = 0.7 + rnd() * 1.6; cyl(1, (rnd() - 0.5) * 2 * XS, TOP - 16 - rnd() * 12, ZA - rnd() * ZL, r, 60 + rnd() * 160, Math.PI / 2, rnd() * Math.PI, 0); }
      for (let i = 0, n = Math.round(120 * density); i < n; i++) {                                      // cables sagging under the ceiling
        const x = (rnd() - 0.5) * 2 * XS, z = ZA - rnd() * ZL, a = rnd() * Math.PI, l = 30 + rnd() * 70;
        cable(x, TOP - 14, z, x + Math.cos(a) * l, TOP - 14 - rnd() * 10, z + Math.sin(a) * l, 6 + rnd() * 22, 12);
      }
      // One hanging tower: shaft, boxes clamped on, sleeves, a ragged tip and loose cables
      const tower = (x, z, bot, w, round, detail) => {
        const L = TOP - bot;
        if (round) cyl(rnd() < 0.85 ? 0 : 1, x, TOP - L / 2, z, w, L); else box(rnd() < 0.5 ? 2 : 0, x, TOP - L / 2, z, w, L, w * (0.6 + rnd() * 0.6));
        for (let g = 0, ng = Math.floor((2 + rnd() * 7) * detail); g < ng; g++) {
          const bw = 2 + rnd() * w, bh = 4 + rnd() * 20, by = bot + 6 + rnd() * (L - 16), dir = rnd() < 0.5 ? -1 : 1, alongX = rnd() < 0.5, off = w / 2 + bw / 2 - 0.8;
          box(rnd() < 0.55 ? 2 : 0, x + (alongX ? dir * off : (rnd() - 0.5) * w), by, z + (alongX ? (rnd() - 0.5) * w : dir * off), alongX ? bw : bw * 0.8, bh, alongX ? bw * 0.8 : bw);
        }
        if (detail > 0.5 && rnd() < 0.5) cyl(1, x, bot + 10 + rnd() * Math.max(1, L - 30), z, w * 0.75, 6 + rnd() * 20);
        if (detail > 0.5 && rnd() < 0.4) { const px = x + (rnd() < 0.5 ? -1 : 1) * (w / 2 + 1.2); cyl(0, px, TOP - L * 0.45, z, 0.6 + rnd() * 0.6, L * 0.9); }  // a pipe down its side
        let ty = bot, tw = w;
        for (let k = 0, nk = 1 + Math.floor(rnd() * 3); k < nk; k++) { tw *= 0.45 + rnd() * 0.3; const th = 3 + rnd() * 14; box(rnd() < 0.5 ? 0 : 2, x + (rnd() - 0.5) * w * 0.4, ty - th / 2, z + (rnd() - 0.5) * w * 0.4, tw, th, tw); ty -= th; }
        if (rnd() < 0.7) cyl(0, x + (rnd() - 0.5) * w * 0.3, ty - 4, z, 0.3, 6 + rnd() * 16);
        if (detail > 0.5) for (let c = 0, nc = Math.floor(rnd() * 3); c < nc; c++) cable(x + (rnd() - 0.5) * w, bot + rnd() * 10, z + (rnd() - 0.5) * w, x + (rnd() - 0.5) * 6, bot - 8 - rnd() * 40, z + (rnd() - 0.5) * 6);
      };
      // The field: tips gather near eye level, a few run far down
      const step = 26;
      for (let x = -XS + 10; x < XS; x += step) for (let z = ZA - 40; z > ZB; z -= step) {
        if (rnd() > 0.36 * density) continue;
        const tx = x + (rnd() - 0.5) * step, tz = z + (rnd() - 0.5) * step;
        if (Math.hypot(tx * 0.8, tz - 60) < 115) continue;                                                  // keep the air around the lens clear
        if (tx > 50 && tx < 120 && tz > -60) continue;                                               // room for the building
        const far = Math.hypot(tx, tz - 40);
        const bot = 14 + (rnd() - 0.5) * 70 - Math.pow(rnd(), 3) * 220;
        tower(tx, tz, bot, rnd() < 0.4 ? 1.5 + rnd() * 3.5 : 3 + rnd() * 9, rnd() < 0.4, far > 520 ? 0.2 : far > 260 ? 0.6 : 1);
      }
      // Two big towers in front, the left one stacked with pale blocks
      tower(-40, -40, -70, 11, false, 2.2);
      for (let k = 0; k < 6; k++) box(0, -40 + (rnd() - 0.5) * 3, 22 + k * 14 + rnd() * 5, -33 + rnd() * 2, 9 + rnd() * 5, 6 + rnd() * 9, 4 + rnd() * 3);
      tower(14, -120, -150, 7, false, 1.6);
      tower(-8, -75, -10, 4.5, false, 1.6);
      tower(-95, -20, 0, 6, true, 1.4);
      tower(-72, -150, -40, 5, true, 1.4);
      // The building on the right: window grid, scaffolding, a crane arm reaching out
      box(2, 84, 0, 30, 18, 520, 90);
      for (let z = -14; z <= 74; z += 5) box(4, 74.5, 0, z, 0.5, 520, 0.5);
      for (let y = -250; y <= 250; y += 6) box(4, 74.5, y, 30, 0.5, 0.5, 88);
      for (let i = 0; i < 12; i++) box(2, 73 - rnd() * 3, -40 + rnd() * 140, -10 + rnd() * 80, 2 + rnd() * 3, 4 + rnd() * 8, 4 + rnd() * 8);
      box(2, 67, 30, -6, 16, 5, 7, 0, 0.5, -0.35);
      box(0, 61, 26, -11, 5, 9, 6, 0, 0.5, -0.2);
      // The figure, falling, a cable trailing back to the building
      { const G = new THREE.Matrix4().compose(new THREE.Vector3(48, 8, -40), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, 0.5, 1.15)), new THREE.Vector3(1.7, 1.7, 1.7));
        const part = (x, y, w, h, d, rz = 0) => boxes[5].push(G.clone().multiply(mtx(x, y, 0, w, h, d, 0, 0, rz)));
        part(0, 0, 1.0, 1.9, 0.55); part(0, -0.8, 1.2, 1.0, 0.7, 0.2);                             // body, coat
        part(-0.45, -1.9, 0.3, 1.8, 0.35, 0.5); part(0.4, -1.8, 0.3, 1.8, 0.35, -0.3);            // legs
        part(-0.9, 0.9, 0.25, 1.6, 0.3, 0.9); part(0.9, 0.5, 0.25, 1.6, 0.3, -1.2);               // arms
        part(0, 1.3, 0.5, 0.6, 0.5);                                                               // head
        const hand = new THREE.Vector3(-1.5, 1.4, 0).applyMatrix4(G);
        cable(hand.x, hand.y, hand.z, 62, 30, -9, 2, 10); }
      }

      const boxGeo = new THREE.BoxGeometry(1, 1, 1), cylGeo = new THREE.CylinderGeometry(1, 1, 1, 18, 1, false);
      pieces = 0;
      [[boxes, boxGeo, mats], [cyls, cylGeo, cmats]].forEach(([lists, geo, ms]) => lists.forEach((list, k) => {
        if (!list.length) return;
        const m = new THREE.InstancedMesh(geo, ms[k], list.length);
        list.forEach((mm, i) => m.setMatrixAt(i, mm)); m.frustumCulled = false; city.add(m); pieces += list.length;
      }));
      const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(seg, 3));
      const lines = new THREE.LineSegments(lg, lineMat); lines.frustumCulled = false; city.add(lines);
      pieces += seg.length / 6;
      if (!cam3d) cam3d = new THREE.PerspectiveCamera(84, 1, 0.3, FAR);
      if (!rt) rt = new THREE.WebGLRenderTarget(2, 2, { type: isGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: true });
    }
    // The city exists only while the intro plays; afterwards the menu sits on plain paper
    function disposeCity() {
      if (!city) return;
      city.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      rt.dispose(); city = null; rt = null; builtDensity = 0;
      U.uScene.value = null; U.uHasScene.value = 0;
    }

    /* ---- Composite: paper, ink drawing, triangle transitions ---- */
    const U = {
      uRes: { value: new THREE.Vector2(1, 1) }, uDpr: { value: 1 }, uTime: { value: 0 }, uCell: { value: 88 },
      uScene: { value: null }, uTex: { value: new THREE.Vector2(1, 1) }, uHasScene: { value: 0 },
      uIntro: { value: 0 }, uCover: { value: 1 }, uLines: { value: 0 }, uAberr: { value: 0 }, uLeave: { value: 0 },
      uBgInk: { value: 0 }, uBgHatch: { value: 0 }, uVP: { value: new THREE.Vector2(0.5, 0.45) }, uVoidGlow: { value: 1 },
      uPaper: { value: col("--paper") }, uPaperHi: { value: col("--paper-hi") }, uInk: { value: col("--ink") }, uSoft: { value: col("--ink-soft") },
      uWarm: { value: col("--warm") }, uWash: { value: col("--wash") }, uPanelHi: { value: col("--panel-hi") }, uGridline: { value: col("--gridline") },
      uManga: { value: root.dataset.palette === "manga" ? 1 : 0 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: U, depthTest: false, depthWrite: false,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: COMPOSITE_FRAG,
    });
    const comp = new THREE.Scene();
    comp.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
    const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const clearScene = new THREE.Color(1, 1, 0.5);

    let dirty = true;
    function resize() {
      const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, cfg.dpr);
      renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
      U.uRes.value.set(w, h); U.uDpr.value = dpr; U.uCell.value = w < 700 ? 56 : 88;
      if (cam3d) { cam3d.aspect = w / h; cam3d.fov = w < h ? 100 : 84; cam3d.updateProjectionMatrix(); }   // super wide angle, like a manga spread
      if (rt) { const k = cfg.scale; const rw = Math.round(w * k), rh = Math.round(h * k); rt.setSize(rw, rh); U.uTex.value.set(1 / rw, 1 / rh); }
      dirty = true;
    }
    addEventListener("resize", resize);

    // Camera: a very wide lens with a slight tilt, set per scene. It only creeps forward during the intro.
    const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), camUp = new THREE.Vector3();
    const V = a => new THREE.Vector3(...a), vp = new THREE.Vector3();
    let introK = 0;
    function pose(k) {
      const sc = SCENES[sceneKey];
      camPos.lerpVectors(V(sc.P0), V(sc.P1), k);
      camLook.copy(V(sc.LOOK));
      const roll = sc.roll[0] + k * sc.roll[1];
      camUp.set(Math.sin(roll), Math.cos(roll), 0);
    }

    let anim = null;
    const t0 = performance.now();
    function frame(now) {
      requestAnimationFrame(frame);
      if (!anim && !dirty) return;                      // nothing moves after the intro: no redraws
      dirty = false;
      U.uTime.value = (now - t0) / 1000;
      if (anim) anim(now);
      if (city) {
        pose(introK);
        cam3d.position.copy(camPos); cam3d.up.copy(camUp); cam3d.lookAt(camLook);
        renderer.setRenderTarget(rt); renderer.setClearColor(clearScene, 0.5); renderer.clear(); renderer.render(city, cam3d);
        renderer.setRenderTarget(null);
        U.uScene.value = rt.texture; U.uHasScene.value = 1;
        vp.copy(V(SCENES[sceneKey].FAR)).project(cam3d); U.uVP.value.set((vp.x + 1) / 2, (1 - vp.y) / 2);
      }
      renderer.render(comp, ortho);
    }
    resize();
    requestAnimationFrame(frame);

    const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    return {
      U,
      redraw() { dirty = true; },
      setPreset(key) { cfg = PRESETS[key]; disposeCity(); resize(); },
      setScene(key) { sceneKey = key; disposeCity(); },
      scenes: SCENES,
      refreshColors() {
        const c2 = getComputedStyle(root);
        const map = { uPaper: "--paper", uPaperHi: "--paper-hi", uInk: "--ink", uSoft: "--ink-soft", uWarm: "--warm", uWash: "--wash", uPanelHi: "--panel-hi", uGridline: "--gridline" };
        for (const k in map) U[k].value.set(c2.getPropertyValue(map[k]).trim());
        U.uManga.value = root.dataset.palette === "manga" ? 1 : 0;
        dirty = true;
      },
      intro(done) {
        if (!city || builtDensity !== cfg.density || builtScene !== sceneKey) { disposeCity(); buildCity(cfg.density); }
        resize();
        U.uIntro.value = 1; U.uCover.value = 0; U.uLines.value = 0; U.uAberr.value = 0;
        let start = null, prev = 0, finished = false;
        const END = 3.0;
        const skip = () => { start = performance.now() - END * 1000; prev = performance.now(); };
        addEventListener("keydown", skip, { once: true }); addEventListener("pointerdown", skip, { once: true });
        anim = now => {
          if (start === null) { start = now; prev = now; }
          if (now - prev > 1000) start += now - prev - 16;         // the tab was hidden: carry on where it stopped
          prev = now;
          const tl = (now - start) / 1000;
          introK = smooth(0, END, tl);
          U.uLines.value = smooth(1.55, 1.85, tl) * (1 - smooth(2.6, 2.9, tl));
          U.uAberr.value = 0.0022 * smooth(1.5, 1.95, tl);
          U.uCover.value = Math.min(1, Math.max(0, (tl - 1.9) / 0.95));
          if (tl >= END && !finished) {
            finished = true; anim = null; introK = 0;
            U.uIntro.value = 0; U.uCover.value = 1; U.uAberr.value = 0;
            disposeCity(); dirty = true;
            removeEventListener("keydown", skip); removeEventListener("pointerdown", skip);
            done();
          }
        };
      },
      sweep(from, to, ms, done) {
        const start = performance.now();
        anim = now => {
          const k = Math.min(1, (now - start) / ms);
          U.uLeave.value = from + (to - from) * k;
          if (k >= 1) { anim = null; dirty = true; done && done(); }
          else dirty = true;
        };
      },
    };
  }

  /* ---------- Floating page scrollbar (mouse and trackpad only) ---------- */
  (function floatBar() {
    let fine = false;
    try { fine = matchMedia("(hover: hover) and (pointer: fine)").matches; } catch (e) {}
    if (!fine) return;                                   // touch screens keep their own fading scrollbar
    root.classList.add("float-scroll");
    const bar = document.createElement("div");
    bar.className = "fbar"; bar.setAttribute("aria-hidden", "true");
    bar.innerHTML = '<div class="fbar-thumb"></div>';
    document.body.appendChild(bar);
    const thumb = bar.firstChild;
    let hideTimer = null, drag = null, thumbH = 40;
    const metrics = () => ({ sh: root.scrollHeight, ch: innerHeight, track: bar.clientHeight });
    function update() {
      const { sh, ch, track } = metrics();
      bar.classList.toggle("none", sh <= ch + 1);
      if (sh <= ch + 1) return;
      thumbH = Math.max(40, track * ch / sh);
      thumb.style.height = thumbH + "px";
      thumb.style.transform = `translateY(${(scrollY / (sh - ch)) * (track - thumbH)}px)`;
    }
    function show() {
      bar.classList.add("on");
      clearTimeout(hideTimer);
      hideTimer = setTimeout(function hide() {
        if (drag || bar.matches(":hover")) { hideTimer = setTimeout(hide, 600); return; }
        bar.classList.remove("on");
      }, 1100);
    }
    addEventListener("scroll", () => { update(); show(); }, { passive: true });
    addEventListener("resize", update);
    if ("ResizeObserver" in window) new ResizeObserver(update).observe(document.body);
    addEventListener("mousemove", ev => { if (innerWidth - ev.clientX < 32) show(); }, { passive: true });
    thumb.addEventListener("pointerdown", ev => {
      ev.preventDefault();
      drag = { y: ev.clientY, top: scrollY };
      thumb.setPointerCapture(ev.pointerId); bar.classList.add("drag");
    });
    thumb.addEventListener("pointermove", ev => {
      if (!drag) return;
      const { sh, ch, track } = metrics();
      scrollTo(0, drag.top + (ev.clientY - drag.y) * (sh - ch) / Math.max(1, track - thumbH));
    });
    const end = () => { drag = null; bar.classList.remove("drag"); show(); };
    thumb.addEventListener("pointerup", end); thumb.addEventListener("pointercancel", end);
    bar.addEventListener("pointerdown", ev => {           // click the rail to jump a screen up or down
      if (ev.target !== bar) return;
      const r = thumb.getBoundingClientRect();
      scrollBy({ top: (ev.clientY < r.top ? -1 : 1) * innerHeight * 0.9, behavior: reduced ? "auto" : "smooth" });
    });
    update();
  })();

  /* ---------- Start ---------- */
  let fallback = null, revealed = false;
  function reveal() {
    clearTimeout(fallback);
    if (revealed) return; revealed = true;
    root.classList.add("ready");
    try { sessionStorage.setItem("csh-intro", "1"); } catch (e) {}
    select(0, { force: true });
    scrambleTitles();
    if (footObs) document.querySelectorAll(".foot .scramble").forEach((el, i) => { el.dataset.order = i; footObs.observe(el); });
  }
  // Only start the intro once the page is actually on screen, so a tab opened in the background still gets it
  function startIntro() {
    fallback = setTimeout(reveal, 6000);
    gl.intro(reveal);
  }
  function arrive() {                               // coming from another page: the ink triangles clear away
    gl.U.uLeave.value = 1;
    fallback = setTimeout(reveal, 3000);
    gl.sweep(1, 0, 520, reveal);
  }
  const whenVisible = fn => {
    if (!document.hidden) fn();
    else addEventListener("visibilitychange", function once() { if (!document.hidden) { removeEventListener("visibilitychange", once); fn(); } });
  };
  function begin(playIntro) {
    if (playIntro) whenVisible(startIntro);
    else if (gl && !reduced) whenVisible(arrive);
    else reveal();
  }
  if (wantIntro) {
    loadThree().then(() => {
      try { gl = setupGL(); } catch (err) { gl = null; }
      if (gl) begin(true); else { useLite(); begin(false); }
    }, () => { useLite(); begin(false); });
  } else {
    useLite();
    begin(false);
  }

  /* ---------- Leaving: ink triangles sweep over, then navigate ---------- */
  const tabs = [...document.querySelectorAll(".tab")];
  const current = tabs.findIndex(t => t.getAttribute("aria-current") === "page");
  let leaving = false;
  const previewNote = a => typeText(T(`Preview: this link opens ${a.textContent.trim()} on saihallie.com.`, `プレビュー：このリンクはsaihallie.comで「${a.textContent.trim()}」を開きます。`));
  function go(a) {
    if (leaving) return;
    if (!gl || reduced) { if (LIVE) location.href = a.href; else previewNote(a); return; }
    leaving = true; root.classList.add("leaving");
    gl.sweep(0, 1, 560, () => {
      if (LIVE) { location.href = a.href; return; }
      setTimeout(() => gl.sweep(1, 0, 480, () => { root.classList.remove("leaving"); leaving = false; previewNote(a); }), 200);
    });
  }
  document.querySelectorAll(".tab, .foot-nav a").forEach(a => a.addEventListener("click", ev => {
    if (a.getAttribute("aria-current") === "page" || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return;
    ev.preventDefault(); go(a);
  }));
  addEventListener("pageshow", ev => { if (ev.persisted && gl) { gl.U.uLeave.value = 0; gl.redraw(); root.classList.remove("leaving"); leaving = false; } });

  addEventListener("keydown", ev => {
    if (ev.altKey || ev.ctrlKey || ev.metaKey || !root.classList.contains("ready")) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "")) return;
    const k = ev.key;
    if (k === "ArrowDown" || k === "ArrowUp") { ev.preventDefault(); select(sel + (k === "ArrowDown" ? 1 : -1), { focus: true }); }
    else if (k === "Enter" && document.activeElement?.classList.contains("item")) { clearTimeout(loadTimer); fillStage(ENTRIES[sel]); }
    else if ((k === "q" || k === "Q") && current > 0) go(tabs[current - 1]);
    else if ((k === "e" || k === "E") && current < tabs.length - 1) go(tabs[current + 1]);
  });
})();
