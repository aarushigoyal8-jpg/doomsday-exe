// DOOMSDAY.exe content script: Loki, the spoiler shield and the dagger cursor.
// Works as an extension content script, and also as a plain <script> on the demo page.
(() => {
  if (window.__DDX__) return;
  window.__DDX__ = true;
  if (window.top !== window) return; // top frame only

  const D = window.DDX_DATA;
  const hasChrome = typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.id;
  const asset = (p) => hasChrome ? chrome.runtime.getURL("assets/" + p) : (window.DDX_ASSET_BASE || "assets/") + p;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  // ---------- settings (chrome.storage, or localStorage on the demo) ----------
  const DEFAULTS = { shield: true, loki: true, cursor: true, counter: true, seen: false };
  const store = {
    get(cb) {
      if (hasChrome && chrome.storage) chrome.storage.sync.get(DEFAULTS, cb);
      else cb(Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem("ddx") || "{}")));
    },
    onChange(cb) {
      if (hasChrome && chrome.storage) chrome.storage.onChanged.addListener((c, area) => { if (area === "sync") store.get(cb); });
      else window.addEventListener("ddx-settings", () => store.get(cb));
    }
  };
  function reportBlocked() {
    if (hasChrome) { try { chrome.runtime.sendMessage({ type: "blocked" }); } catch (e) {} }
    else { const n = +(localStorage.getItem("ddx-count") || 0) + 1; localStorage.setItem("ddx-count", n); window.dispatchEvent(new CustomEvent("ddx-count", { detail: n })); }
  }

  // ---------- one shadow root for all our UI ----------
  const host = document.createElement("ddx-root");
  host.style.cssText = "all:initial;position:fixed;inset:0;pointer-events:none;z-index:2147483646;";
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
  <style>
    :host{all:initial}
    *{box-sizing:border-box}
    .fx{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none}
    .loki{position:fixed;bottom:0;left:0;height:var(--h,230px);pointer-events:auto;cursor:inherit;
      transform-origin:50% 100%;transition:opacity .35s ease, filter .35s ease;user-select:none;-webkit-user-drag:none}
    .loki img{height:100%;display:block;filter:drop-shadow(0 6px 14px rgba(0,0,0,.45));pointer-events:none;
      animation:breathe 3.2s ease-in-out infinite;transform-origin:50% 100%}
    .loki .glow{position:absolute;left:50%;bottom:-6px;width:70%;height:18px;transform:translateX(-50%);
      background:radial-gradient(closest-side,rgba(110,255,120,.35),transparent);filter:blur(4px);pointer-events:none}
    .loki.gone{opacity:0;filter:blur(8px) brightness(2) hue-rotate(20deg)}
    @keyframes breathe{0%,100%{transform:scale(1,1)}50%{transform:scale(1.006,1.014)}}
    .bubble{position:fixed;max-width:240px;padding:10px 14px;border-radius:14px;background:rgba(10,18,10,.92);
      color:#e9ffe0;font:600 14px/1.35 Inter,system-ui,-apple-system,sans-serif;border:1px solid rgba(120,255,120,.45);
      box-shadow:0 0 24px rgba(80,255,110,.25);opacity:0;transform:translateY(6px) scale(.96);transition:.25s ease;pointer-events:none}
    .bubble.on{opacity:1;transform:none}
    @property --ang{syntax:"<angle>";initial-value:0deg;inherits:false}
    .ov{position:fixed;pointer-events:auto;border-radius:16px;overflow:hidden;isolation:isolate;
      display:flex;flex-direction:column;justify-content:center;gap:10px;padding:16px 20px;
      background:rgba(3,10,5,.78);backdrop-filter:blur(22px) saturate(.6) brightness(.55);-webkit-backdrop-filter:blur(22px) saturate(.6) brightness(.55);
      color:#e9f7e4;font:400 15px/1.45 Inter,system-ui,-apple-system,"Segoe UI",sans-serif;
      clip-path:inset(0 100% 0 0 round 16px);animation:wipe .7s cubic-bezier(.7,0,.2,1) forwards}
    @keyframes wipe{to{clip-path:inset(0 0 0 0 round 16px)}}
    .ov.out{animation:dissolve .5s ease forwards}
    @keyframes dissolve{to{opacity:0;filter:blur(10px) brightness(2);transform:scale(1.02)}}
    /* rotating emerald rune border */
    .ov::before{content:"";position:absolute;inset:0;border-radius:16px;padding:1.5px;z-index:2;pointer-events:none;
      background:conic-gradient(from var(--ang),rgba(60,140,60,.25),#9dff7a 12%,rgba(60,140,60,.25) 28%,rgba(60,140,60,.25) 60%,#e2c46a 70%,rgba(60,140,60,.25) 82%);
      -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;
      animation:spin 6s linear infinite}
    @keyframes spin{to{--ang:360deg}}
    /* green scan line that sweeps once when he steals it */
    .ov::after{content:"";position:absolute;top:0;bottom:0;width:120px;left:-140px;z-index:1;pointer-events:none;
      background:linear-gradient(90deg,transparent,rgba(140,255,120,.35),transparent);animation:scan 1.1s .15s ease-out forwards}
    @keyframes scan{to{left:110%}}
    /* drifting smoke inside the card */
    .ov .smk{position:absolute;inset:-30%;z-index:-1;pointer-events:none;opacity:.9;
      background:radial-gradient(closest-side at 30% 60%,rgba(40,160,70,.28),transparent),radial-gradient(closest-side at 75% 35%,rgba(20,110,50,.25),transparent),
      radial-gradient(closest-side at 55% 85%,rgba(200,170,80,.08),transparent);filter:blur(18px);animation:drift 14s ease-in-out infinite alternate}
    @keyframes drift{from{transform:translate(-4%,2%) rotate(0deg)}to{transform:translate(5%,-3%) rotate(8deg)}}
    .ov .runes{position:absolute;right:14px;bottom:8px;font:600 22px/1 serif;letter-spacing:6px;color:rgba(140,255,120,.12);pointer-events:none;z-index:0}
    .ov .hd{display:flex;align-items:center;gap:11px;position:relative;z-index:3}
    .ov .av{width:44px;height:44px;border-radius:50%;flex:none;background-size:cover;background-position:center;
      box-shadow:0 0 0 2px #0b1a0d,0 0 0 3.5px #7ee05e,0 0 18px rgba(120,255,100,.55)}
    .ov .nm{font-weight:800;font-size:15px;color:#fff;display:flex;align-items:center;gap:5px}
    .ov .nm svg{width:15px;height:15px}
    .ov .hn{color:#86a880;font-size:13px}
    .ov .lie{position:relative;z-index:3;font-weight:700;font-size:18px;line-height:1.35;letter-spacing:-.01em;color:#f3fff0;
      text-shadow:0 0 18px rgba(120,255,100,.25);max-width:680px}
    .ov .lie .rn{color:#7dff5a;opacity:.85}
    .ov .ft{position:relative;z-index:3;display:flex;align-items:center;gap:14px;flex-wrap:wrap;font-size:12px;color:#8fb487}
    .ov .tag{display:inline-flex;align-items:center;gap:6px;padding:4px 9px;border-radius:99px;background:rgba(125,255,90,.1);
      border:1px solid rgba(125,255,90,.3);color:#b9f5a6;font-weight:700;letter-spacing:.01em}
    .ov .tag i{width:6px;height:6px;border-radius:50%;background:#7dff5a;box-shadow:0 0 8px #7dff5a;animation:blink 1.6s ease-in-out infinite}
    @keyframes blink{50%{opacity:.25}}
    .ov button{all:unset;cursor:pointer;font:600 12px/1 Inter,system-ui,sans-serif;color:#cfeec5;opacity:.75;
      border-bottom:1px dashed rgba(200,255,190,.45);padding-bottom:2px}
    .ov button:hover{opacity:1;color:#fff}
    .ov .ft button{margin-left:auto}
    /* medium posts: tighter card, the button stays on the footer row */
    .ov.mid{gap:6px;padding:10px 16px}
    .ov.mid .av{width:34px;height:34px}
    .ov.mid .nm{font-size:14px}.ov.mid .hn{font-size:12px}
    .ov.mid .lie{font-size:15px;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
    .ov.mid .ft span:not(.tag),.ov.mid .runes{display:none}
    .ov.mid .ft{flex-wrap:nowrap}
    /* short posts: one tidy row */
    .ov.small{flex-direction:row;align-items:center;gap:12px;padding:8px 14px}
    .ov.small .hd .who,.ov.small .runes,.ov.small .ft .tag{display:none}
    .ov.small .av{width:30px;height:30px}
    .ov.small .lie{font-size:14px;line-height:1.3;flex:1;min-width:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
    .ov.small .ft span:not(.tag){display:none}
    .ov.small .ft{flex:none}
    .clone{position:fixed;width:32px;height:32px;pointer-events:none;opacity:0;transition:opacity .4s ease;
      filter:drop-shadow(0 0 6px rgba(110,255,120,.8))}
    .clone.on{opacity:.55}
    .hud{position:fixed;bottom:18px;display:none;align-items:center;gap:10px;padding:8px 14px 8px 10px;border-radius:14px;
      background:rgba(6,16,8,.9);border:1px solid rgba(120,255,120,.45);box-shadow:0 0 22px rgba(80,255,110,.22);
      color:#dfffd4;font:600 12px/1.15 Inter,system-ui,-apple-system,sans-serif;pointer-events:none;transform-origin:100% 100%}
    .hud.on{display:flex}
    .hud .rune{width:26px;height:26px;flex:none;filter:drop-shadow(0 0 5px rgba(120,255,120,.8))}
    .hud .n{display:block;font:900 22px/1 Inter,system-ui,sans-serif;color:#9dff7a;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
    .hud .l{display:block;color:#9cc391;font-size:11px;font-weight:600}
    .hud .w{display:none;margin-top:3px;color:#e2c46a;font-size:11px;font-weight:700}
    .hud.pop{animation:pop .6s cubic-bezier(.2,1.6,.4,1)}
    @keyframes pop{0%{transform:scale(1)}30%{transform:scale(1.22);box-shadow:0 0 40px rgba(120,255,120,.7)}100%{transform:scale(1)}}
    .fly{position:fixed;width:10px;height:10px;border-radius:50%;background:#b6ff8c;box-shadow:0 0 14px 4px rgba(120,255,110,.8);pointer-events:none}
  </style>
  <div class="ovs"></div>
  <canvas class="fx"></canvas>
  <div class="loki" style="display:none"><div class="glow"></div><img alt=""></div>
  <div class="bubble"></div>
  <div class="hud"><svg class="rune" viewBox="0 0 24 24"><path d="M12 2v20M12 7l-6-4M12 7l6-4M12 13l-6 4M12 13l6 4" stroke="#9dff7a" stroke-width="2" fill="none" stroke-linecap="round"/></svg><div><b class="n">0</b><span class="l">spoilers stolen</span><span class="w"></span></div></div>
  <div class="clones"></div>`;
  const $ = (s) => root.querySelector(s);
  const canvas = $(".fx"), ctx = canvas.getContext("2d");
  const hud = $(".hud"), hudN = hud.querySelector(".n"), hudL = hud.querySelector(".l"), hudW = hud.querySelector(".w");
  const lokiEl = $(".loki"), lokiImg = lokiEl.querySelector("img"), bubble = $(".bubble"), ovLayer = $(".ovs"), cloneLayer = $(".clones");

  function mount() { (document.body || document.documentElement).appendChild(host); }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);

  // ---------- particles: green smoke + sparks ----------
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  let parts = [], fxRunning = false;
  function sizeCanvas() { canvas.width = innerWidth * DPR; canvas.height = innerHeight * DPR; }
  sizeCanvas(); addEventListener("resize", sizeCanvas);
  function smoke(x, y, n = 70, spread = 60) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = Math.random() * 2.2 + .4;
      parts.push({ x: x + (Math.random() - .5) * spread, y: y + (Math.random() - .5) * spread * 1.6,
        vx: Math.cos(a) * s * .8, vy: Math.sin(a) * s * .6 - 1.1, r: Math.random() * 18 + 8, life: 1, decay: Math.random() * .014 + .011,
        hue: 110 + Math.random() * 30, kind: "smoke" });
    }
    runFx();
  }
  function sparks(x, y, n = 18) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = Math.random() * 5 + 2;
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: Math.random() * 2 + 1, life: 1, decay: Math.random() * .03 + .03, hue: 100 + Math.random() * 40, kind: "spark" });
    }
    runFx();
  }
  // light pages (white YouTube, LinkedIn...) need normal blending; glow blending vanishes on white
  let light = false;
  function lum(c) { const m = c.match(/[\d.]+/g); if (!m || (m[3] !== undefined && +m[3] < .5)) return null; return (.2126 * m[0] + .7152 * m[1] + .0722 * m[2]) / 255; }
  function detectTheme() {
    let el = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    while (el && el !== document.documentElement) { if (el === host) { el = document.body; continue; } const L = lum(getComputedStyle(el).backgroundColor); if (L !== null) { light = L > .6; return; } el = el.parentElement; }
    const L = lum(getComputedStyle(document.body || document.documentElement).backgroundColor);
    light = L !== null ? L > .6 : !matchMedia("(prefers-color-scheme: dark)").matches;
  }
  setTimeout(detectTheme, 800); setInterval(detectTheme, 3000);
  function embers(x, y) {
    for (let i = 0; i < 2; i++) parts.push({ x: x + (Math.random() - .5) * 6, y: y + (Math.random() - .5) * 6, vx: (Math.random() - .5) * .8, vy: -Math.random() * .9 - .2,
      r: Math.random() * 2.2 + 1.2, life: 1, decay: Math.random() * .03 + .03, hue: Math.random() < .3 ? 45 : 118 + Math.random() * 20, kind: "ember" });
    runFx();
  }
  function slash(x, y) {
    parts.push({ x, y, vx: 0, vy: 0, r: 0, life: 1, decay: .07, a: Math.random() * Math.PI * 2, kind: "slash" });
    sparks(x, y, 12);
  }
  function runFx() {
    if (fxRunning) return; fxRunning = true;
    const step = () => {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      ctx.globalCompositeOperation = light ? "source-over" : "lighter";
      parts = parts.filter((p) => p.life > 0);
      for (const p of parts) {
        p.x += p.vx; p.y += p.vy; p.life -= p.decay;
        const al = Math.max(p.life, 0);
        if (p.kind === "slash") {
          const rad = 14 + (1 - al) * 22;
          ctx.lineCap = "round";
          ctx.strokeStyle = light ? `hsla(130,85%,30%,${al})` : `hsla(115,100%,72%,${al})`;
          ctx.lineWidth = 4 * al + .5;
          ctx.shadowColor = light ? "rgba(0,60,10,.4)" : "rgba(120,255,110,.9)"; ctx.shadowBlur = 12;
          ctx.beginPath(); ctx.arc(p.x, p.y, rad, p.a, p.a + 1.9 * (1.2 - al * .6)); ctx.stroke();
          ctx.shadowBlur = 0;
          continue;
        }
        if (p.kind === "smoke") { p.vx = p.vx * .97 + Math.sin(p.y * .03 + p.life * 6) * .12; p.vy = p.vy * .97 - .035; p.r *= 1.022; }
        else if (p.kind === "ember") { p.vx *= .96; p.vy -= .01; }
        else { p.vx *= .92; p.vy = p.vy * .92 + .15; }
        const hot = p.kind !== "smoke";
        const lt = light ? (hot ? 38 : 30) : (hot ? 72 : 55);
        const a0 = light ? (hot ? .95 : .14) : (hot ? 1 : .09);
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * (hot ? 2 : 1));
        g.addColorStop(0, `hsla(${p.hue},${light ? 80 : 100}%,${lt}%,${al * al * a0})`);
        g.addColorStop(1, `hsla(${p.hue},100%,40%,0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (hot ? 2 : 1), 0, Math.PI * 2); ctx.fill();
      }
      if (parts.length) requestAnimationFrame(step);
      else { ctx.clearRect(0, 0, innerWidth, innerHeight); fxRunning = false; }
    };
    requestAnimationFrame(step);
  }

  // ---------- Loki ----------
  const POSES = { lean: asset("loki-lean.webp"), stand: asset("loki-stand.webp"), finger: asset("loki-finger.webp"), crouch: asset("loki-crouch.webp") };
  const POSE_H = { lean: 1, stand: 1, finger: 1, crouch: .74 }; // relative height so he crouches lower
  Object.values(POSES).forEach((u) => { const i = new Image(); i.src = u; });
  let lokiX = null, lokiOn = false, bubbleTimer = null, poseTimer = null;
  function lokiRect() { return lokiEl.getBoundingClientRect(); }
  function placeLoki(x) {
    const w = lokiRect().width || 120;
    lokiX = Math.max(8, Math.min(innerWidth - w - 8, x));
    lokiEl.style.left = lokiX + "px";
    placeHud();
  }
  let baseH = 230;
  function setPose(p, ms) {
    lokiImg.src = POSES[p];
    lokiEl.style.height = Math.round(baseH * POSE_H[p]) + "px";
    clearTimeout(poseTimer);
    if (ms) poseTimer = setTimeout(() => setPose("lean"), ms);
  }
  function say(text, ms = 2600) {
    if (!lokiOn) return;
    const r = lokiRect();
    bubble.textContent = text;
    const bw = Math.min(240, text.length * 8 + 30);
    let left = r.left + r.width * .5 - bw * .5;
    left = Math.max(10, Math.min(innerWidth - bw - 10, left));
    bubble.style.left = left + "px";
    bubble.style.top = Math.max(10, r.top - 54) + "px";
    bubble.classList.add("on");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubble.classList.remove("on"), ms);
  }
  function showLoki() {
    if (lokiOn) return; lokiOn = true;
    lokiEl.style.display = "block";
    baseH = innerWidth < 700 ? Math.round(Math.max(120, innerHeight * .17)) : Math.round(Math.min(300, Math.max(190, innerHeight * .32)));
    setPose("lean");
    if (lokiX === null) placeLoki(innerWidth - baseH * .55 - 24);
    requestAnimationFrame(() => {
      placeLoki(lokiX);
      const r = lokiRect(); smoke(r.left + r.width / 2, r.top + r.height * .6, 60);
    });
  }
  function hideLoki() { lokiOn = false; lokiEl.style.display = "none"; bubble.classList.remove("on"); placeHud(); }

  // ---------- the stolen-spoiler counter, next to Loki ----------
  let counterOn = true, shown = 0;
  function placeHud() {
    const hw = hud.offsetWidth || 160;
    if (lokiOn && lokiX !== null) {
      const left = lokiX - hw - 6;
      hud.style.left = (left > 8 ? left : Math.min(innerWidth - hw - 8, lokiX + (lokiRect().width || 120) + 6)) + "px";
    } else hud.style.left = innerWidth - hw - 18 + "px";
  }
  let worldTotal = 0;
  function renderCount(total, today) {
    if (total > shown && shown > 0) { hud.classList.remove("pop"); void hud.offsetWidth; hud.classList.add("pop"); }
    shown = total;
    hudN.textContent = total.toLocaleString();
    hudL.textContent = (total === 1 ? "spoiler stolen" : "spoilers stolen") + (today != null && today !== total ? " · " + today + " today" : "");
    hudW.textContent = worldTotal ? worldTotal.toLocaleString() + " stolen worldwide" : "";
    hudW.style.display = worldTotal ? "block" : "none";
    placeHud();
  }
  function loadCount() {
    if (hasChrome && chrome.storage) {
      const t = new Date().toISOString().slice(0, 10);
      chrome.storage.local.get({ total: 0, todayCount: 0, day: "", worldTotal: 0 }, (c) => { worldTotal = c.worldTotal; renderCount(c.total, c.day === t ? c.todayCount : 0); });
    } else {
      renderCount(+(localStorage.getItem("ddx-count") || 0));
      if (window.DDX_WORLD_API) fetch(window.DDX_WORLD_API).then((r) => r.json()).then((j) => { worldTotal = j.total || 0; renderCount(shown); }).catch(() => {});
    }
  }
  if (hasChrome && chrome.storage) chrome.storage.onChanged.addListener((c, area) => { if (area === "local" && (c.total || c.worldTotal)) loadCount(); });
  if (hasChrome) { try { chrome.runtime.sendMessage({ type: "world" }); } catch (e) {} }
  else window.addEventListener("ddx-count", loadCount);
  loadCount();
  // a spark flies from the blocked post into the counter
  function flyToHud(fromX, fromY) {
    if (!counterOn) return;
    const h = hud.getBoundingClientRect(), dot = document.createElement("div");
    dot.className = "fly"; root.appendChild(dot);
    const tx = h.left + 22, ty = h.top + h.height / 2, t0 = performance.now(), dur = 700;
    const midX = (fromX + tx) / 2 + (Math.random() - .5) * 200, midY = Math.min(fromY, ty) - 120;
    (function step(now) {
      const k = Math.min(1, (now - t0) / dur), e = k * k * (3 - 2 * k);
      const x = (1 - e) * (1 - e) * fromX + 2 * (1 - e) * e * midX + e * e * tx;
      const y = (1 - e) * (1 - e) * fromY + 2 * (1 - e) * e * midY + e * e * ty;
      dot.style.transform = `translate(${x - 5}px,${y - 5}px)`;
      if (k < 1) requestAnimationFrame(step); else { dot.remove(); sparks(tx, ty, 10); }
    })(t0);
  }
  // vanish and reappear somewhere else along the bottom
  function vanish(line) {
    const r = lokiRect();
    smoke(r.left + r.width / 2, r.top + r.height * .55, 110, r.width * .5);
    lokiEl.classList.add("gone"); bubble.classList.remove("on");
    setTimeout(() => {
      placeLoki(Math.random() * (innerWidth - r.width));
      const n = lokiRect();
      smoke(n.left + n.width / 2, n.top + n.height * .55, 80, n.width * .4);
      lokiEl.classList.remove("gone");
      setPose("crouch", 2400);
      if (line) setTimeout(() => say(line), 350);
    }, 650);
  }
  // click = vanish, drag = move
  let drag = null;
  lokiEl.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, start: lokiX, moved: false }; lokiEl.setPointerCapture(e.pointerId); });
  lokiEl.addEventListener("pointermove", (e) => {
    if (!drag) return; const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 4) drag.moved = true;
    if (drag.moved) placeLoki(drag.start + dx);
  });
  lokiEl.addEventListener("pointerup", () => { if (drag && !drag.moved) vanish(pick(D.TAUNTS.poke)); drag = null; });
  addEventListener("resize", () => { if (lokiOn && lokiX !== null) placeLoki(lokiX); });
  // occasional idle line
  setInterval(() => { if (lokiOn && !document.hidden && Math.random() < .35) say(pick(D.TAUNTS.idle)); }, 60000);

  // ---------- spoiler shield ----------
  const host_ = location.hostname;
  const SITE_SELECTORS = [
    [/(^|\.)(x|twitter)\.com$/, 'article[data-testid="tweet"]'],
    [/(^|\.)reddit\.com$/, 'shreddit-post, shreddit-comment > [slot="comment"], [data-testid="post-container"], .Comment, faceplate-batch article'],
    [/(^|\.)youtube\.com$/, "ytd-rich-item-renderer, ytd-video-renderer, ytd-compact-video-renderer, ytd-comment-thread-renderer #comment, ytd-reel-item-renderer, yt-lockup-view-model"],
    [/(^|\.)instagram\.com$/, "article, ul li, div[role='dialog'] li"],
    [/(^|\.)facebook\.com$/, "div[role='article']"],
    [/(^|\.)linkedin\.com$/, "div.feed-shared-update-v2, div[data-urn^='urn:li:activity'], article.comments-comment-item, article.comments-comment-entity"],
    [/(^|\.)threads\.(net|com)$/, "div[data-pressable-container]"]
  ];
  const DEMO = !!window.DDX_DEMO;
  const siteSel = DEMO ? ".post" : (SITE_SELECTORS.find(([re]) => re.test(host_)) || [null, "article, [role='article']"])[1];
  let shieldOn = true;
  const blocked = new Map(); // element -> {ov, text}
  let seenText = new WeakMap();
  let lieDeck = [];

  const RUNES = "ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ";
  const BADGE = '<svg viewBox="0 0 24 24"><path d="M12 1l2.6 2.2 3.4-.4.9 3.3 3 1.7-1.2 3.2 1.2 3.2-3 1.7-.9 3.3-3.4-.4L12 23l-2.6-2.2-3.4.4-.9-3.3-3-1.7L3.3 13 2.1 9.8l3-1.7.9-3.3 3.4.4z" fill="#3fbf3a"/><path d="M7.5 12.3l3 3 6-6.3" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  let stolenNo = 0;
  // the lie decodes out of runes, left to right
  function decode(node, text) {
    const t0 = performance.now(), dur = Math.min(1400, 400 + text.length * 14);
    (function step(now) {
      const k = Math.min(1, (now - t0) / dur), n = Math.floor(text.length * k);
      let html = "";
      const esc = (c) => c === "<" ? "&lt;" : c === "&" ? "&amp;" : c;
      for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (i < n || c === " ") html += esc(c);
        else html += '<span class="rn">' + RUNES[(Math.random() * RUNES.length) | 0] + "</span>";
      }
      node.innerHTML = html;
      if (k < 1) requestAnimationFrame(step); else node.textContent = text;
    })(t0);
  }
  function makeOverlay(el) {
    const ov = document.createElement("div");
    ov.className = "ov";
    if (!lieDeck.length) lieDeck = D.LIES.slice().sort(() => Math.random() - .5); // shuffled deck: no repeats until all are used
    const lie = lieDeck.pop().replace(/^Spoiler:\s*/, "");
    stolenNo = (shown || 0) + 1;
    ov.innerHTML = `
      <div class="smk"></div>
      <div class="runes">ᛚᛟᚲᛁ</div>
      <div class="hd"><div class="av"></div><div class="who"><div class="nm">Loki ${BADGE}</div><div class="hn">@godofmischief · just now</div></div></div>
      <div class="lie"></div>
      <div class="ft"><span class="tag"><i></i>Spoiler stolen</span><span>The real post is in his pocket.</span><button type="button">Give it back</button></div>`;
    ov.querySelector(".av").style.backgroundImage = `url("${asset("loki-face.webp")}")`;
    decode(ov.querySelector(".lie"), "Spoiler: " + lie);
    ov.querySelector("button").addEventListener("click", (e) => {
      e.preventDefault(); e.stopPropagation();
      el.dataset.ddxRevealed = "1";
      ov.classList.add("out");
      setTimeout(() => unblock(el), 480);
      say(pick(D.TAUNTS.reveal));
    });
    ov.addEventListener("click", (e) => e.stopPropagation());
    ovLayer.appendChild(ov);
    return ov;
  }
  function block(el, text) {
    if (blocked.has(el)) return;
    const ov = makeOverlay(el);
    const entry = { ov, text }; blocked.set(el, entry);
    setTimeout(() => { entry.h = 0; }, 1200); // re-fit once the lie has decoded and fonts are in
    el.dataset.ddxBlocked = "1";
    positionOverlays(); startTracking();
    reportBlocked();
    { const r = el.getBoundingClientRect(); flyToHud(r.left + r.width / 2, Math.max(20, r.top + Math.min(r.height, 160) / 2)); }
    if (lokiOn) {
      setPose("finger", 2800);
      const r = el.getBoundingClientRect();
      sparks(r.left + r.width / 2, r.top + Math.min(r.height, 200) / 2, 26);
      say(pick(D.TAUNTS.eat));
    }
  }
  function unblock(el) {
    const b = blocked.get(el); if (!b) return;
    b.ov.remove(); blocked.delete(el); delete el.dataset.ddxBlocked;
  }
  function textOf(el) { return (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim(); }
  function check(el) {
    if (!shieldOn || el.dataset.ddxRevealed) return;
    if (el.closest("[data-ddx-blocked]") && !blocked.has(el)) return;
    const t = textOf(el);
    if (seenText.get(el) === t) return;
    seenText.set(el, t);
    if (blocked.has(el)) { if (blocked.get(el).text !== t) unblock(el); else return; } // recycled node
    if (D.isSpoiler(t)) {
      if (el.querySelector("[data-ddx-blocked]")) return;
      const r = el.getBoundingClientRect();
      if (r.width < 60 || r.height < 24) return;
      block(el, t);
    }
  }
  let scanQueued = false;
  function scan() {
    scanQueued = false;
    if (!shieldOn) return;
    document.querySelectorAll(siteSel).forEach(check);
  }
  function queueScan() { if (!scanQueued) { scanQueued = true; setTimeout(scan, 300); } }
  new MutationObserver(queueScan).observe(document.documentElement, { childList: true, subtree: true, characterData: true });

  // overlays follow their posts (works with any site layout, never touches the site's DOM tree)
  let tracking = false;
  function positionOverlays() {
    for (const [el, b] of blocked) {
      if (!el.isConnected) { unblock(el); continue; }
      const r = el.getBoundingClientRect();
      const vis = r.bottom > 0 && r.top < innerHeight && r.width > 0;
      b.ov.style.display = vis ? "flex" : "none";
      if (!vis) continue;
      Object.assign(b.ov.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
      // pick the roomiest layout that fits the post: full, mid, then one row
      if (b.h !== Math.round(r.height) || b.w !== Math.round(r.width)) {
        b.h = Math.round(r.height); b.w = Math.round(r.width);
        b.ov.classList.remove("small", "mid");
        const fits = () => { const o = b.ov.getBoundingClientRect(), a = b.ov.querySelector(".hd").getBoundingClientRect(), z = b.ov.querySelector(".ft").getBoundingClientRect();
          return a.top >= o.top + 6 && z.bottom <= o.bottom - 6; };
        if (r.height < 118) b.ov.classList.add("small");
        else if (!fits()) { b.ov.classList.add("mid"); if (!fits()) { b.ov.classList.remove("mid"); b.ov.classList.add("small"); } }
      }
    }
  }
  function startTracking() {
    if (tracking) return; tracking = true;
    const loop = () => { if (!blocked.size) { tracking = false; return; } positionOverlays(); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  // ---------- dagger cursor + illusion clones ----------
  // Drawn at 64 units, shown at 32 px (sharp on retina). Thick dark outline so it reads on white and black pages.
  function daggerSVG(glow) {
    const O = "#040b05";
    return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
    <defs>
      <linearGradient id="bl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2ffe6"/><stop offset=".35" stop-color="#7cf06a"/><stop offset="1" stop-color="#0d6b2a"/></linearGradient>
      <linearGradient id="gd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b0"/><stop offset=".5" stop-color="#e2b14a"/><stop offset="1" stop-color="#8a5a12"/></linearGradient>
      <radialGradient id="gm" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#d8ffc8"/><stop offset=".4" stop-color="#36d64e"/><stop offset="1" stop-color="#05501b"/></radialGradient>
      <filter id="gl" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2.4"/></filter>
    </defs>
    ${glow ? '<path d="M3 3 C15 8 25 15 32 25 L25 32 C15 25 8 15 3 3Z" fill="#6dff5a" opacity=".9" filter="url(#gl)"/>' : ""}
    <g stroke="${O}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" fill="${O}">
      <path d="M3 3 C15 8 25 15 32 25 L25 32 C15 25 8 15 3 3Z"/>
      <path d="M33 35 L48 50"/><circle cx="52" cy="52" r="5.5"/>
      <path d="M21 41 L41 21"/><path d="M21 41 c-6 -1 -8 -8 -2 -10 c4 -1 6 3 3 5"/><path d="M41 21 c-1 -6 -8 -8 -10 -2 c-1 4 3 6 5 3"/>
    </g>
    <path d="M3 3 C15 8 25 15 32 25 L25 32 C15 25 8 15 3 3Z" fill="url(#bl)"/>
    <path d="M4.5 4.5 L27 27" stroke="#f6fff0" stroke-width="1.3" opacity=".85" stroke-linecap="round"/>
    <path d="M33 35 L48 50" stroke="#3a2412" stroke-width="5.5" stroke-linecap="round"/>
    <path d="M36 38l2.5-2.5M40 42l2.5-2.5M44 46l2.5-2.5" stroke="#7a5424" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M21 41 L41 21" stroke="url(#gd)" stroke-width="4.2" stroke-linecap="round"/>
    <path d="M21 41 c-6 -1 -8 -8 -2 -10 c4 -1 6 3 3 5" stroke="url(#gd)" stroke-width="2.8" fill="none" stroke-linecap="round"/>
    <path d="M41 21 c-1 -6 -8 -8 -10 -2 c-1 4 3 6 5 3" stroke="url(#gd)" stroke-width="2.8" fill="none" stroke-linecap="round"/>
    <circle cx="52" cy="52" r="4.6" fill="url(#gd)"/><circle cx="52" cy="52" r="3" fill="url(#gm)"/>
    <circle cx="31" cy="31" r="2" fill="url(#gm)" stroke="${O}" stroke-width=".8"/>
    </svg>`;
  }
  const svgURL = (glow) => "data:image/svg+xml;base64," + btoa(daggerSVG(glow));
  const daggerURL = svgURL(false);
  // rasterise to crisp 1x / 2x PNGs for the real cursor
  function raster(glow) {
    return new Promise((res) => {
      const img = new Image();
      img.onload = () => {
        const out = {};
        for (const px of [32, 64]) { const c = document.createElement("canvas"); c.width = c.height = px; c.getContext("2d").drawImage(img, 0, 0, px, px); out[px] = c.toDataURL("image/png"); }
        res(out);
      };
      img.onerror = () => res(null);
      img.src = svgURL(glow);
    });
  }
  const NOT_TEXT = ':not(input):not(textarea):not(select):not([contenteditable="true"]):not([contenteditable=""])';
  const cursorStyle = document.createElement("style");
  function cursorCSS(n, h) {
    const set = (u) => u ? `image-set(url("${u[32]}") 1x, url("${u[64]}") 2x)` : null;
    const base = set(n) || `url("${daggerURL}")`, hov = set(h) || base;
    return `html, html *${NOT_TEXT} { cursor: ${base} 2 2, auto !important; }
      html a, html a *, html button, html button *, html [role="button"], html [role="button"] *, html [role="link"], html [role="link"] *, html summary, html label${NOT_TEXT} { cursor: ${hov} 2 2, pointer !important; }`;
  }
  cursorStyle.textContent = cursorCSS();
  Promise.all([raster(false), raster(true)]).then(([n, h]) => { if (n) cursorStyle.textContent = cursorCSS(n, h); });
  let cursorOn = false;
  function setCursor(on) {
    cursorOn = on;
    if (on) (document.head || document.documentElement).appendChild(cursorStyle); else cursorStyle.remove();
    if (!on) clearClones();
  }
  let mx = innerWidth / 2, my = innerHeight / 2, idleTimer = null, clones = [], clonesSaid = false;
  function clearClones() {
    clones.forEach((c) => { const r = c.getBoundingClientRect(); sparks(r.left + 4, r.top + 4, 6); c.remove(); });
    clones = [];
  }
  function spawnClones() {
    if (!cursorOn || clones.length) return;
    const offs = [[-46, -22], [38, -34], [12, 40]];
    offs.forEach(([dx, dy], i) => {
      const c = document.createElement("img");
      c.className = "clone"; c.src = daggerURL;
      c.style.left = mx + dx + "px"; c.style.top = my + dy + "px";
      cloneLayer.appendChild(c); clones.push(c);
      setTimeout(() => c.classList.add("on"), 60 + i * 140);
    });
    if (lokiOn) { setPose("stand", 3000); if (!clonesSaid) { clonesSaid = true; say(pick(D.TAUNTS.clones)); } }
  }
  let trailDist = 0, lastX = null, lastY = null;
  addEventListener("pointermove", (e) => {
    if (cursorOn && lastX !== null) {
      trailDist += Math.hypot(e.clientX - lastX, e.clientY - lastY);
      if (trailDist > 9) { trailDist = 0; embers(e.clientX + 7, e.clientY + 7); }
    }
    lastX = e.clientX; lastY = e.clientY;
    mx = e.clientX; my = e.clientY;
    if (clones.length) clearClones();
    clearTimeout(idleTimer);
    idleTimer = setTimeout(spawnClones, 4000);
  }, { passive: true });
  addEventListener("pointerdown", (e) => { if (cursorOn) slash(e.clientX + 2, e.clientY + 2); }, true);

  // ---------- apply settings ----------
  function apply(s) {
    shieldOn = s.shield && !s.seen;
    if (!shieldOn) { for (const el of [...blocked.keys()]) unblock(el); seenText = new WeakMap(); } else queueScan();
    if (s.loki) showLoki(); else hideLoki();
    counterOn = s.counter !== false; hud.classList.toggle("on", counterOn); placeHud();
    setCursor(!!s.cursor);
  }
  store.get(apply);
  store.onChange(apply);

  // messages from the popup / background
  if (hasChrome) chrome.runtime.onMessage.addListener((m) => {
    if (m.type === "say") say(m.text, 3200);
    if (m.type === "summon") { if (!lokiOn) showLoki(); else vanish("You called?"); }
  });
  window.DDX = { say, vanish, smoke, sparks, scan };
})();
