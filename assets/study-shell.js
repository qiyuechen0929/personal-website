/* ChenQiyue 2D Landing Shell + On-Demand 3D Loader */
(function initShellGlobals() {
  "use strict";
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.REDUCED = REDUCED;
  let toastTimer = null;
  window.toast = function toast(msg) {
    if (window.__toast3D) return window.__toast3D(msg);
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("on"), 2600);
  };
  let threePromise = null;
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("Failed to load " + src));
      document.head.appendChild(s);
    });
  }
  window.load3DRuntime = function load3DRuntime() {
    if (window.__study3D) return Promise.resolve(window.__study3D);
    if (!threePromise) {
      threePromise = (window.THREE ? Promise.resolve() : loadScript("vendor/three.min.js"))
        .then(() => loadScript("assets/study-3d.js?v=1"))
        .then(() => window.__study3D)
        .catch((err) => { threePromise = null; throw err; });
    }
    return threePromise;
  };
})();

/* ==================================================================
   2D 个人主页（门厅）  —  由 Ekko 追加
   · 整段包在 IIFE 里，避免与原有代码重名；对外只暴露 window.__site
   · 自定义光标 / 尘埃 / 滚动进度 / 房间导航 / 揭示 / 卡片倾斜 / 磁吸
   · 推门转场（门厅→空间）、回门厅转场（空间→门厅）
   · 3D 懒初始化；门厅模式下不渲染，省电
   ================================================================== */
(function () {
  let mode = "site";        // site（门厅） | space（3D 空间）
  let busy = false;         // 转场中
  let ready = false;        // 3D 是否已初始化
  let initing = false;      // 正在初始化（防重入）
  let retried = false;      // 是否已经自动重试过一次

  const siteEl = document.getElementById("site");
  const $i = (s) => document.querySelector(s);

  /* ---------------------- 自定义光标 ---------------------- */
  (function initCursor() {
    const dot = document.getElementById("cursor"), ring = document.getElementById("cursor-ring");
    if (!dot || matchMedia("(hover:none)").matches) return;
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
    addEventListener("pointermove", (e) => {
      x = e.clientX; y = e.clientY;
      dot.style.opacity = ring.style.opacity = "1";
      dot.style.transform = `translate(${x - 3}px, ${y - 3}px)`;
      const t = e.target.closest && e.target.closest("a,button,.card,.doorway,.book,.social,[data-cursor]");
      document.body.classList.toggle("cursor-hot", !!t && mode === "site");
    }, { passive: true });
    addEventListener("pointerdown", () => { ring.style.width = ring.style.height = "22px"; });
    addEventListener("pointerup", () => { ring.style.width = ring.style.height = ""; });
    (function loop() {
      rx += (x - rx) * 0.18; ry += (y - ry) * 0.18;
      const w = ring.offsetWidth / 2;
      ring.style.transform = `translate(${rx - w}px, ${ry - w}px)`;
      requestAnimationFrame(loop);
    })();
  })();

  /* ---------------------- 尘埃粒子 ---------------------- */
  (function initDust() {
    const c = document.getElementById("dust");
    if (!c) return;
    const g = c.getContext("2d");
    let W = 0, H = 0;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    let ps = [];
    function size() {
      W = innerWidth; H = innerHeight;
      c.width = W * dpr; c.height = H * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      ps = Array.from({ length: Math.round(W / 16) }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        r: Math.random() * 1.6 + 0.3, s: Math.random() * 0.22 + 0.04,
        a: Math.random() * 0.5 + 0.12, ph: Math.random() * 6.28
      }));
    }
    size(); addEventListener("resize", size);
    (function loop() {
      if (mode === "site") {
        g.clearRect(0, 0, W, H);
        for (const p of ps) {
          p.y -= p.s; p.ph += 0.02;
          if (p.y < -6) { p.y = H + 6; p.x = Math.random() * W; }
          const a = p.a * (0.55 + 0.45 * Math.sin(p.ph));
          g.beginPath(); g.fillStyle = "rgba(255,214,160," + a.toFixed(3) + ")";
          g.arc(p.x + Math.sin(p.ph) * 6, p.y, p.r, 0, 6.283); g.fill();
        }
      }
      requestAnimationFrame(loop);
    })();
  })();

  /* ---------------------- 滚动进度 / 房间导航 / 揭示 ---------------------- */
  const SECTIONS = [...document.querySelectorAll("[data-nav]")];
  (function initScrollUI() {
    const bar = document.querySelector("#progress i"), rooms = document.getElementById("rooms");
    SECTIONS.forEach((sec) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", sec.dataset.nav);
      b.innerHTML = "<span>" + sec.dataset.nav + "</span>";
      b.addEventListener("click", () => sec.scrollIntoView({ behavior: window.REDUCED ? "auto" : "smooth", block: "start" }));
      rooms.appendChild(b);
    });
    const btns = [...rooms.children];
    function onScroll() {
      const max = siteEl.scrollHeight - siteEl.clientHeight;
      bar.style.width = (max > 0 ? (siteEl.scrollTop / max) * 100 : 0) + "%";
      const mid = siteEl.scrollTop + siteEl.clientHeight * 0.38;
      let active = 0;
      SECTIONS.forEach((s, i) => { if (s.offsetTop <= mid) active = i; });
      btns.forEach((b, i) => b.classList.toggle("on", i === active));
    }
    siteEl.addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    onScroll();

    // —— 揭示：主动判定（不依赖 IntersectionObserver，任何环境都稳）——
    function revealPass() {
      const h = siteEl.clientHeight;
      const sr = siteEl.getBoundingClientRect();
      document.querySelectorAll(".rv:not(.in)").forEach((el) => {
        const r = el.getBoundingClientRect();
        const top = r.top - sr.top, bottom = r.bottom - sr.top;
        if (bottom > -40 && top < h + 40) el.classList.add("in");
      });
    }
    siteEl.addEventListener("scroll", revealPass, { passive: true });
    addEventListener("resize", revealPass);
    requestAnimationFrame(revealPass);
    [120, 400, 1000, 1800].forEach((d) => setTimeout(revealPass, d));
    addEventListener("load", revealPass);
  })();

  /* ---------------------- 卡片 3D 倾斜 ---------------------- */
  document.querySelectorAll("[data-tilt]").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      if (matchMedia("(hover:none)").matches) return;
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      card.style.setProperty("--mx", px * 100 + "%");
      card.style.setProperty("--my", py * 100 + "%");
      card.style.transform = "perspective(760px) rotateY(" + ((px - .5) * 9).toFixed(2) + "deg) rotateX(" + ((.5 - py) * 9).toFixed(2) + "deg) translateY(-4px)";
    });
    card.addEventListener("pointerleave", () => { card.style.transform = ""; });
  });

  /* ---------------------- 磁吸按钮 ---------------------- */
  document.querySelectorAll(".btn").forEach((b) => {
    b.addEventListener("pointermove", (e) => {
      if (matchMedia("(hover:none)").matches || window.REDUCED) return;
      const r = b.getBoundingClientRect();
      b.style.translate = (((e.clientX - r.left) / r.width - .5) * 8).toFixed(1) + "px " + (((e.clientY - r.top) / r.height - .5) * 6).toFixed(1) + "px";
    });
    b.addEventListener("pointerleave", () => { b.style.translate = ""; });
  });

  /* ---------------------- 开灯 / 关灯（联动屋子昼夜） ---------------------- */
  function applyTheme(dark) {
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    try { localStorage.setItem("site_theme", dark ? "dark" : "light"); localStorage.setItem("room_day", dark ? "0" : "1"); } catch (e) {}
    if (ready && window.__study3D) window.__study3D.applyDayNight(dark ? 0 : 1, window.__study3D.clock.elapsedTime);
  }
  (function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem("site_theme"); } catch (e) {}
    document.documentElement.setAttribute("data-theme", saved ? saved : "light");
  })();
  const themeBtn = document.getElementById("st-theme");
  if (themeBtn) themeBtn.addEventListener("click", () => applyTheme(document.documentElement.getAttribute("data-theme") !== "dark"));
  const soundBtn = document.getElementById("st-sound");
  if (soundBtn) soundBtn.addEventListener("click", () => {
    load3DRuntime().then(() => {
      ensureRoom();
      if (!ready || !window.__study3D) return;
      window.__study3D.toggleMusic();
      toast(window.__study3D.Audio8.on ? "声音已开启" : "声音已关闭");
    }).catch(() => toast("音频引擎加载失败，请稍后重试"));
  });

  /* ---------------------- 3D 懒初始化 ---------------------- */
  function ensureRoom() {
    if (ready) return true;
    if (!window.__study3D) return false;
    if (initing) return false;          // 防重入：three 场景只建一次
    initing = true;
    const S3 = window.__study3D;
    try { S3.initThree(); }
    catch (e) {
      // 兜底：不让整屏遮罩挡住主页，只提示并把入口变灰
      try { console.error("[room] initThree 失败：", e && (e.stack || e.message || e)); } catch (_) {}
      initing = false;
      if (!retried) {                   // 首屏偶发失败（例如上下文被占用）：1.5 秒后自动再试一次
        retried = true;
        setTimeout(() => { try { ensureRoom(); } catch (_) {} }, 1500);
        return false;
      }
      if (typeof toast === "function") toast("这间屋子需要 WebGL，暂时进不去（主页照常逛）");
      document.querySelectorAll("#open-space,#open-space-2,#doorway,#door-big,[data-enter]").forEach((el) => {
        el.style.opacity = ".5"; el.style.pointerEvents = "none"; el.style.filter = "grayscale(.5)";
      });
      return false;
    }
    S3.applyDayNight(document.documentElement.getAttribute("data-theme") === "dark" ? 0 : 1, 0);
    S3.animate();
    const portrait = innerHeight > innerWidth;
    const cam = S3.cam;
    cam.yaw = cam.gyaw = .9; cam.pitch = cam.gpitch = portrait ? .255 : .42; cam.radius = cam.gradius = portrait ? 9.4 : 11.5;
    cam.tx = cam.gtx = 1.2; cam.ty = cam.gty = 1.2; cam.tz = cam.gtz = -.5;
    initing = false;
    ready = true;
    // 安装 3D 扩展包（挂钟 / 鱼缸 / 吉他 / 窗台气象 / 纸飞机 / 地球仪）
    try { if (window.__site3) window.__site3.install(); } catch (e) { console.error("[room-ext] 安装失败：", e); }
    try { if (window.__site6) window.__site6.install(); } catch (e) { console.error("[room-ext2] 安装失败：", e); }
    // 把便签墙上最新的那张画到桌上
    try { loadTopNote(); } catch (e) {}
    return true;
  }

  /* ---------------------- 转场工具 ---------------------- */
  const root = document.documentElement;
  function setOrigin(el) {
    let x = innerWidth / 2, y = innerHeight / 2;
    if (el && el.getBoundingClientRect) {
      const r = el.getBoundingClientRect();
      x = r.left + r.width / 2; y = r.top + r.height / 2;
    } else if (el && typeof el.x === "number") { x = el.x; y = el.y; }
    root.style.setProperty("--ox", x + "px");
    root.style.setProperty("--oy", y + "px");
    return { x, y };
  }
  function portalFlash(on) {
    const f = document.getElementById("portal-flash");
    if (f) f.classList.toggle("on", !!on);
  }

  /* ---------------------- 进门：门厅 → 3D 空间 ---------------------- */
  function loadTopNote(){
    const S3 = window.__study3D;
    if(!S3 || !S3.room.noteTex) return;
    fetch("/api/notes?limit=1").then(r=>r.json()).then(d=>{
      const n=(d.notes||[])[0];
      if(n && n.text && !/\uFFFD/.test(n.text)) S3.fnPaintNote(n.text);
    }).catch(()=>{});
  }

  function enterSpace(origin) {
    if (busy || mode === "space") return;
    if (!window.__study3D) {
      busy = true;
      const tipTimer = setTimeout(() => toast("正在推开 3D 书房…"), 180);
      load3DRuntime().then(() => {
        clearTimeout(tipTimer);
        busy = false;
        enterSpace(origin);
      }).catch(() => {
        clearTimeout(tipTimer);
        busy = false;
        toast("3D 书房加载失败，请刷新重试");
      });
      return;
    }
    const S3 = window.__study3D;
    S3.enterImmersive();
    busy = true;
    setOrigin(origin);
    if (!ensureRoom()) { busy = false; return; }

    S3.Audio8.init(); S3.Audio8.creak();
    document.body.classList.add("warp");                       // 门厅塌缩进门
    S3.tween({ dur: window.REDUCED ? 10 : 1100, ease: S3.easeOut, onU: (e) => { S3.room.doorPivot.rotation.y = -e * .5; },
      onC: () => S3.tween({ dur: window.REDUCED ? 10 : 1500, ease: S3.easeIO, onU: (e) => { S3.room.doorPivot.rotation.y = S3.lerp(-.5, 0, e); } }) });
    S3.lampOn = false; S3.applyDayNight(S3.dayMix, 0);
    setTimeout(() => { S3.Audio8.lampClick(); S3.lampOn = true; S3.applyDayNight(S3.dayMix, S3.clock.elapsedTime); }, window.REDUCED ? 40 : 880);
    setTimeout(() => portalFlash(1), window.REDUCED ? 10 : 880);
    S3.flyTo(S3.HOME, window.REDUCED ? 10 : 2600);                   // 运镜进屋

    setTimeout(() => {
      document.body.classList.replace("mode-site", "mode-space");
      siteEl.style.visibility = "hidden";
      document.body.classList.remove("warp");
      const tb = document.getElementById("topbar"), hint = document.getElementById("hint");
      if (tb) tb.classList.add("on");
      if (hint) { hint.classList.add("on"); setTimeout(() => hint.classList.remove("on"), 9000); }
      portalFlash(0);
      mode = "space";
      busy = false;
      setTimeout(S3.showRotateHint, 600);
    }, window.REDUCED ? 120 : 1500);
  }

  /* ---------------------- 出门：3D 空间 → 门厅 ---------------------- */
  const OUTSIDE = { yaw: .9, pitch: .42, radius: 11.5, tx: 1.2, ty: 1.2, tz: -.5 };
  function exitSpace(origin) {
    if (busy || mode !== "space") return;
    const S3 = window.__study3D;
    if (S3 && S3.lateNight) S3.setLateNight(false);
    if (S3) S3.exitImmersive();
    busy = true;
    const o = origin || document.getElementById("st-enter");
    const p = setOrigin(o);

    if (S3) {
      S3.Audio8.creak();
      S3.tween({ dur: window.REDUCED ? 10 : 900, ease: S3.easeOut, onU: (e) => { S3.room.doorPivot.rotation.y = -e * .5; } });
      S3.flyTo(OUTSIDE, window.REDUCED ? 10 : 1300, () => {
        S3.tween({ dur: window.REDUCED ? 10 : 700, ease: S3.easeIO, onU: (e) => { S3.room.doorPivot.rotation.y = S3.lerp(-.5, 0, e); } });
      });
    }

    // 门厅从门外炸开
    siteEl.style.visibility = "visible";
    siteEl.style.transition = "none";
    siteEl.style.clipPath = "circle(0px at " + p.x + "px " + p.y + "px)";
    siteEl.style.transform = "scale(1.08)";
    siteEl.style.filter = "blur(10px) brightness(1.3)";
    siteEl.style.opacity = "1";
    void siteEl.offsetWidth;
    siteEl.style.transition = "clip-path 1.15s cubic-bezier(.22,.61,.36,1), transform 1.15s cubic-bezier(.22,.61,.36,1), filter .95s cubic-bezier(.22,.61,.36,1)";
    siteEl.style.clipPath = "circle(175% at " + p.x + "px " + p.y + "px)";
    siteEl.style.transform = "none";
    siteEl.style.filter = "none";

    setTimeout(() => {
      document.body.classList.replace("mode-space", "mode-site");
      siteEl.style.cssText = "";
      siteEl.scrollTo({ top: 0, behavior: "auto" });
      mode = "site";
      busy = false;
    }, window.REDUCED ? 150 : 1250);
  }

  /* ---------------------- 入口绑定 ---------------------- */
  ["#open-space", "#open-space-2", "#doorway", "#st-enter"].forEach((sel) => {
    const el = document.querySelector(sel);
    if (el) {
      el.addEventListener("pointerenter", () => { load3DRuntime().catch(() => {}); }, { once: true });
      el.addEventListener("click", (e) => enterSpace(e.currentTarget));
    }
  });
  document.querySelectorAll("[data-enter]").forEach((el) =>
    el.addEventListener("click", (e) => enterSpace(e.currentTarget)));

  // 3D 顶栏：回门厅
  (function injectExitBtn() {
    const tools = document.getElementById("tools");
    if (tools && !document.getElementById("btn-exit")) {
      const b = document.createElement("button");
      b.className = "tbtn glass"; b.id = "btn-exit"; b.title = "回到门厅（Esc）";
      b.setAttribute("aria-label", "回到门厅");
      b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4"/><path d="M21 12H10"/><path d="M13 8l-4 4 4 4"/></svg>';
      b.addEventListener("click", (e) => exitSpace(e.currentTarget));
      tools.insertBefore(b, tools.firstChild);
    }
  })();
  addEventListener("keydown", (e) => { if (e.key === "Escape" && mode === "space") exitSpace(); });

  /* ---------------------- 彩蛋：敲「cat」撸猫 ---------------------- */
  (function easterEgg() {
    let buf = "";
    addEventListener("keydown", (e) => {
      if (mode !== "site" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (!/^[a-zA-Z]$/.test(e.key)) return;
      buf = (buf + e.key.toLowerCase()).slice(-3);
      if (buf !== "cat") return;
      buf = "";
      meow();
      const d = document.getElementById("doorway");
      if (d && d.animate) d.animate([{ transform: "scale(1)" }, { transform: "scale(1.06)" }, { transform: "scale(1)" }], { duration: 520, easing: "cubic-bezier(.34,1.56,.64,1)" });
      toast("喵 —— 屋里的猫说：进来坐坐？");
    });
    function meow() {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        const ctx = new AC(), t = ctx.currentTime;
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(760, t);
        o.frequency.exponentialRampToValueAtTime(430, t + .28);
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime(.06, t + .04);
        g.gain.exponentialRampToValueAtTime(.0001, t + .34);
        o.connect(g).connect(ctx.destination);
        o.start(t); o.stop(t + .36);
        setTimeout(() => ctx.close(), 600);
      } catch (e) {}
    }
  })();

  /* ---------------------- 自测钩子（?selftest=enter / =exit 自动跑一遍） ---------------------- */
  (function selftest() {
    // 预览用：?goto=work|life|cta 直接滚到某段；?selftest=enter 自动推门
    const goto = new URLSearchParams(location.search).get("goto");
    if (goto) setTimeout(() => {
      const el = document.getElementById(goto === "cta" ? "portal-cta" : goto);
      if (el) el.scrollIntoView({ behavior: "auto", block: goto === "cta" ? "center" : "start" });
    }, 500);
    // 预览用：?demo=tank / guitar / clock / weather / plane / globe 自动触发该玩法
    const demo = new URLSearchParams(location.search).get("demo");
    if (demo) {
      const fire = () => {
        const R = window.__room;
        if (!R || !R.interact) return false;
        const h = R.interact.find((x) => x.id === demo);
        if (!h) return false;
        try { h.action(h); } catch (e) { console.error(e); }
        return true;
      };
      // 必须等"推门飞行"彻底结束再触发，否则会被入门运镜覆盖（这就是之前 demo 看不到效果的原因）
      let readyAt = 0, fired = false, waited = 0;
      const timer = setInterval(() => {
        if (fired) { clearInterval(timer); return; }
        waited += 300;
        if (waited > 20000) { clearInterval(timer); return; }
        const S = window.__site;
        if (!S || S.mode !== "space" || S.busy) { readyAt = 0; return; }
        if (!readyAt) { readyAt = Date.now(); return; }        // 过渡刚结束，再稳 700ms
        if (Date.now() - readyAt < 700) return;
        if (fire()) { fired = true; clearInterval(timer); }
      }, 300);
    }
    const q = new URLSearchParams(location.search).get("selftest");
    if (!q) return;
    setTimeout(() => {
      if (q === "enter") enterSpace(document.getElementById("open-space"));
      else if (q === "exit") { ensureRoom(); enterSpace(document.getElementById("open-space")); }
    }, 900);
  })();

  /* ---------------------- 门厅为默认模式 + 对外接口 ---------------------- */
  document.body.classList.add("mode-site");
  window.__site = {
    get mode() { return mode; },
    get ready() { return ready; },
    get busy() { return busy; },
    enter: enterSpace,
    exit: exitSpace,
    ensureRoom,
  };
})();

/* ==================================================================
   作品卡片渲染器（数据来自 CONFIG.projects，由 GitHub 同步任务自动更新）
   · 页面里的静态卡片是兜底：这段脚本一旦可用就用数据重渲染一遍
   ================================================================== */
(function () {
  var done = false;
  function ready() {
    try {
      var box = document.getElementById('projCards');
      if (!box) return false;
      var cfg = (typeof CONFIG !== 'undefined' && CONFIG) ? CONFIG : (window.CONFIG || null);
      if (!cfg || !cfg.projects || !cfg.projects.length) return false;
      var html = cfg.projects.map(function (p, i) {
        var n = (i + 1 < 10 ? '0' : '') + (i + 1);
        var cls = 'card rv d' + ((i % 3) + 1);
        var open = p.link ? '<a class="' + cls + '" href="' + p.link + '" target="_blank" rel="noopener">' : '<div class="' + cls + '">';
        var close = p.link ? '</a>' : '</div>';
        var go = p.link ? 'GitHub 上看看 →' : '更多都在 GitHub →';
        return open +
          '<span class="num">' + n + '</span><span class="tag">' + (p.tag || 'Code') + '</span>' +
          '<h3>' + (p.name || '') + '</h3><p>' + (p.desc || '') + '</p>' +
          '<span class="go">' + go + '</span>' + close;
      }).join('');
      box.innerHTML = html;
      var rvs = box.querySelectorAll('.rv');
      for (var k = 0; k < rvs.length; k++) {
        (function (el, i) { setTimeout(function () { el.classList.add('in'); }, 70 + i * 70); })(rvs[k], k);
      }
      return true;
    } catch (e) { return false; }
  }
  function boot() { if (done) return; if (ready()) done = true; }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.addEventListener('load', boot);
})();

/* ==================================================================
   2D 升级包（动效 + 可玩性）  —  由 Ekko 追加，独立 IIFE
   · UI 音效开关 / 跟随光标的光与拖尾 / 逐字揭示 / Hero 视差
   · 跑马灯 / 大门口"镜头前置"/ 暗角
   · 角落的猫：眼睛追光标、会眨眼、可撸（计数 + 呼噜 + 爱心）
   ================================================================== */
(function () {
  const siteEl = document.getElementById("site");
  if (!siteEl) return;
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouch = matchMedia("(hover:none)").matches;
  const $ = (s) => document.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------------- UI 音效 ---------------- */
  const Sfx = (function () {
    let ctx = null;
    let on = true;
    try { on = localStorage.getItem("site_sound") !== "0"; } catch (e) {}
    function ac() {
      if (!ctx) { try { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ctx = new AC(); } catch (e) {} }
      if (ctx && ctx.state === "suspended") ctx.resume();
      return ctx;
    }
    function tone(f, d, type, g, to) {
      const c = ac(); if (!c || !on) return;
      const t = c.currentTime, o = c.createOscillator(), gg = c.createGain();
      o.type = type || "sine"; o.frequency.setValueAtTime(f, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
      gg.gain.setValueAtTime(.0001, t);
      gg.gain.exponentialRampToValueAtTime(g || .02, t + .012);
      gg.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(gg).connect(c.destination); o.start(t); o.stop(t + d + .02);
    }
    function noise(d, g, cut) {
      const c = ac(); if (!c || !on) return;
      const n = Math.floor(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), ch = b.getChannelData(0);
      for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const s = c.createBufferSource(); s.buffer = b;
      const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = cut || 900; f.Q.value = .9;
      const gg = c.createGain(); gg.gain.value = g || .06;
      s.connect(f).connect(gg).connect(c.destination); s.start();
    }
    return {
      get on() { return on; },
      unlock() { ac(); },
      toggle() { on = !on; try { localStorage.setItem("site_sound", on ? "1" : "0"); } catch (e) {} if (on) { ac(); tone(880, .08, "triangle", .03); } return on; },
      hover() { tone(1240, .045, "triangle", .012); },
      click() { tone(300, .07, "triangle", .035, 180); noise(.09, .03, 700); },
      enter() { tone(140, .5, "sawtooth", .05, 70); noise(.45, .07, 420); },
      purr() {
        const c = ac(); if (!c || !on) return;
        const t = c.currentTime, o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain();
        o.type = "sawtooth"; o.frequency.value = 54;
        l.frequency.value = 24; lg.gain.value = .022; l.connect(lg).connect(g.gain);
        g.gain.value = .028; o.connect(g).connect(c.destination);
        o.start(t); l.start(t); o.stop(t + .8); l.stop(t + .8);
      },
      meow() {
        const c = ac(); if (!c || !on) return;
        const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
        o.type = "sawtooth"; o.frequency.setValueAtTime(720, t); o.frequency.exponentialRampToValueAtTime(430, t + .3);
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.05, t + .05); g.gain.exponentialRampToValueAtTime(.0001, t + .36);
        o.connect(g).connect(c.destination); o.start(t); o.stop(t + .38);
      }
    };
  })();
  addEventListener("pointerdown", () => Sfx.unlock(), { once: true });

  // 顶部声音按钮：同时管 BGM 与 UI 音效
  const soundBtn = document.getElementById("st-sound");
  if (soundBtn) {
    const dot = document.createElement("i");
    dot.className = "badge";
    soundBtn.style.position = "relative";
    soundBtn.appendChild(dot);
    soundBtn.classList.toggle("off", !Sfx.on);
    soundBtn.addEventListener("click", () => { setTimeout(() => soundBtn.classList.toggle("off", !Sfx.on), 0); });
  }

  /* 悬停 / 点击音效 */
  document.querySelectorAll("a,button,.card,.book,.social,.chip,#door-big,#doorway").forEach((el) => {
    el.addEventListener("pointerenter", () => Sfx.hover());
    el.addEventListener("click", () => Sfx.click());
  });

  /* ---------------- 跟随光标的光 + 拖尾 ---------------- */
  (function initLightTrail() {
    const light = $("#light"), trail = $("#trail");
    if (!light || !trail || isTouch) return;
    const N = 7, dots = [];
    for (let i = 0; i < N; i++) { const d = document.createElement("i"); trail.appendChild(d); dots.push({ el: d, x: innerWidth / 2, y: innerHeight / 2 }); }
    let x = innerWidth / 2, y = innerHeight / 2, lx = x, ly = y;
    addEventListener("pointermove", (e) => { x = e.clientX; y = e.clientY; light.style.opacity = "1"; }, { passive: true });
    (function loop() {
      lx += (x - lx) * .12; ly += (y - ly) * .12;
      light.style.transform = "translate(" + lx + "px," + ly + "px)";
      let px = x, py = y;
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        d.x += (px - d.x) * .3; d.y += (py - d.y) * .3;
        d.el.style.transform = "translate(" + d.x + "px," + d.y + "px)";
        d.el.style.opacity = (0.30 * (1 - i / dots.length)).toFixed(3);
        d.el.style.width = d.el.style.height = (5 - i * .5) + "px";
        px = d.x; py = d.y;
      }
      requestAnimationFrame(loop);
    })();
  })();

  /* ---------------- Hero：逐字揭示 + 视差 ---------------- */
  (function initHeroMotion() {
    const h1 = document.querySelector("#hero h1");
    if (h1) {
      const walk = (node) => {
        [...node.childNodes].forEach((n) => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            [...n.textContent].forEach((ch, i) => {
              const s = document.createElement("span");
              s.className = "ch"; s.textContent = ch;
              s.style.animationDelay = (0.06 * i + 0.1).toFixed(2) + "s";
              frag.appendChild(s);
            });
            node.replaceChild(frag, n);
          } else if (n.nodeType === 1 && n.tagName !== "BR") walk(n);
        });
      };
      walk(h1);

      // 逐字渐变：按每个字在 h1 里的横向偏移摆放渐变，视觉上仍是整行一条渐变
      function alignGradient() {
        const box = h1.getBoundingClientRect();
        h1.querySelectorAll(".ch").forEach((sp) => {
          const r = sp.getBoundingClientRect();
          sp.style.backgroundSize = box.width.toFixed(1) + "px 100%";
          sp.style.backgroundPosition = "-" + (r.left - box.left).toFixed(1) + "px 0";
        });
      }
      const sweep = document.createElement("i");
      sweep.className = "sweep";
      h1.appendChild(sweep);
      requestAnimationFrame(alignGradient);
      addEventListener("resize", alignGradient);
      setTimeout(alignGradient, 400);
      setTimeout(alignGradient, 1200);
    }
    if (isTouch || REDUCED) return;
    const right = document.querySelector("#hero .stage-right"), orbs = document.querySelectorAll("#hero .glow-orb");
    addEventListener("pointermove", (e) => {
      if (window.__site && window.__site.mode !== "site") return;
      const nx = (e.clientX / innerWidth - .5) * 2, ny = (e.clientY / innerHeight - .5) * 2;
      right && right.style.setProperty("--px", nx.toFixed(3));
      right && right.style.setProperty("--py", ny.toFixed(3));
      orbs.forEach((o, i) => { o.style.transform = "translate(" + (nx * (10 + i * 8)).toFixed(1) + "px," + (ny * (8 + i * 6)).toFixed(1) + "px)"; });
    }, { passive: true });
  })();

  /* ---------------- 跑马灯 ---------------- */
  (function initMarquee() {
    const hero = document.getElementById("hero");
    if (!hero) return;
    const items = ["写代码", "做工具", "看文档", "喝咖啡", "深夜爱好者", "细节控", "持续学习", "Three.js", "Flutter", "手搓 HTML", "零素材纯代码", "把工具做温柔一点"];
    const box = document.createElement("div");
    box.id = "marquee";
    const track = document.createElement("div");
    track.className = "track";
    const one = () => items.map((t) => "<span>" + t + "</span>").join("");
    track.innerHTML = one() + one();      // 复制一份做无缝循环
    box.appendChild(track);
    hero.insertAdjacentElement("afterend", box);
  })();

  /* ---------------- 大门口"镜头前置" + 暗角 ---------------- */
  (function initDoorApproach() {
    const cta = document.getElementById("portal-cta");
    const vig = document.getElementById("vignette");
    if (!cta) return;
    const door = document.createElement("div");
    door.id = "door-big";
    door.setAttribute("role", "button");
    door.setAttribute("tabindex", "0");
    door.innerHTML = '' +
      '<div class="hint">推门进去 · 里面是我的空间</div>';
    cta.insertBefore(door, cta.firstChild);
    const go = (e) => { if (window.__site) { Sfx.enter(); window.__site.enter(door); } e.stopPropagation(); };
    door.addEventListener("click", go);
    door.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") go(e); });

    function pass() {
      const r = cta.getBoundingClientRect();
      const vh = siteEl.clientHeight;
      const p = clamp(1 - (r.top - vh * .18) / (vh * .72), 0, 1);
      door.style.setProperty("--dl", p.toFixed(3));
      if (vig) vig.style.opacity = (p * (document.documentElement.getAttribute("data-theme") === "dark" ? .72 : .34)).toFixed(3);
    }
    siteEl.addEventListener("scroll", pass, { passive: true });
    addEventListener("resize", pass);
    requestAnimationFrame(pass);
  })();

  /* ---------------- 角落的猫：追眼睛 / 眨眼 / 可撸 ---------------- */
  (function initPet() {
    const pet = document.getElementById("pet");
    if (!pet) return;
    const eyes = pet.querySelectorAll(".peye"), blinks = pet.querySelectorAll(".pblink");
    let cx = 0, cy = 0;
    function measure() { const r = pet.getBoundingClientRect(); cx = r.left + r.width * .62; cy = r.top + r.height * .5; }
    measure(); addEventListener("resize", measure); addEventListener("scroll", measure, true);
    addEventListener("pointermove", (e) => {
      if (matchMedia("(hover:none)").matches) return;
      const dx = clamp((e.clientX - cx) / 160, -1, 1), dy = clamp((e.clientY - cy) / 160, -1, 1);
      eyes.forEach((el) => { el.style.transform = "translate(" + (dx * 2.4).toFixed(2) + "px," + (dy * 2).toFixed(2) + "px)"; });
    }, { passive: true });
    (function blinkLoop() {
      setTimeout(() => {
        blinks.forEach((b) => (b.style.height = "9px"));
        setTimeout(() => blinks.forEach((b) => (b.style.height = "0px")), 110);
        blinkLoop();
      }, 2600 + Math.random() * 4200);
    })();

    let count = 0;
    try { count = parseInt(localStorage.getItem("pet_count") || "0", 10) || 0; } catch (e) {}
    function petIt(e) {
      pet.classList.add("pet");
      setTimeout(() => pet.classList.remove("pet"), 1000);
      Sfx.purr();
      const r = pet.getBoundingClientRect();
      for (let i = 0; i < 4; i++) {
        const h = document.createElement("span");
        h.className = "hearts";
        h.textContent = ["❤️", "💛", "🧡", "💙"][i % 4];
        h.style.left = (r.left + r.width * .5 + (Math.random() * 40 - 20)) + "px";
        h.style.top = (r.top + 10) + "px";
        h.style.setProperty("--hx", (Math.random() * 60 - 30) + "px");
        h.style.animationDelay = (i * .08) + "s";
        document.body.appendChild(h);
        setTimeout(() => h.remove(), 1600);
      }
      count++;
      try { localStorage.setItem("pet_count", String(count)); } catch (e) {}
      if (typeof toast === "function" && count % 5 === 0) toast("喵～ 已经被摸 " + count + " 次了");
      else if (count === 1 && typeof toast === "function") toast("呼噜噜… 它认得你了");
    }
    pet.addEventListener("click", petIt);
    pet.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") petIt(e); });
  })();
})();


/* ==================================================================
   访客计数：你是第几位来到这间屋子的人
   —  由 Ekko 追加，独立 IIFE（只暴露 window.__visit 便于自测）

   两种模式（自动切换，无需改前端逻辑）：
     1) 接后端：CONFIG.visitor.api 有值时 → GET {api}?sid=xxx
        返回 { count, pv, todayUv, todayPv, isNew, mine }
        · count = 全站累计"人数"（不同设备数）→ 就是"你是第几位"
        同域部署（server.mjs 同时托管本站）直接写 "/api/hit"
     2) 兜底：没配接口 / 接口挂了 → 本机 localStorage 计数
        （每台设备自己数，仍能正常显示，绝不空白、绝不报错）
   ================================================================== */
(function () {
  var siteEl = document.getElementById("site");
  if (!siteEl || /[?&]visit=off/.test(String(location.search || ""))) return;

  var cfg = (function () {
    try { return (typeof CONFIG !== "undefined" && CONFIG && CONFIG.visitor) || {}; } catch (e) { return {}; }
  })();
  var API = (cfg.api || "").trim();
  /* 自测/离线钩子：?visit=local 强制本机计数；?visit=off 不显示 */
  var Q = String(location.search || "");
  if (/[?&]visit=local/.test(Q)) API = "";
  if (/[?&]visit=off/.test(Q)) { window.__visitOff = 1; }
  var REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;

  var K = { sid: "vp_sid", total: "vp_total", visits: "vp_visits", dot: "vp_dot" };
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function ssGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  function fmt(n) { try { return Number(n).toLocaleString("zh-CN"); } catch (e) { return String(n); } }

  /* 设备标识：只用来算"第几位人"，不含任何个人信息 */
  var sid = lsGet(K.sid);
  if (!sid) { sid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36); lsSet(K.sid, sid); }

  /* 这是你第几次来（本机） */
  var visits = parseInt(lsGet(K.visits) || "0", 10) || 0;
  if (ssGet(K.dot) !== "1") { visits++; lsSet(K.visits, String(visits)); ssSet(K.dot, "1"); }

  /* ---------------- 轻响（复用同一套静音开关） ---------------- */
  var actx = null;
  function soundOn() { try { return localStorage.getItem("site_sound") !== "0"; } catch (e) { return true; } }
  function tick(up) {
    if (!soundOn()) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      if (!actx) actx = new AC();
      if (actx.state === "suspended") actx.resume();
      var t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
      o.type = "triangle"; o.frequency.setValueAtTime(up ? 660 : 880, t);
      o.frequency.exponentialRampToValueAtTime(up ? 1320 : 1180, t + .09);
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(.016, t + .01);
      g.gain.exponentialRampToValueAtTime(.0001, t + .13);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + .15);
    } catch (e) {}
  }

  /* ---------------- DOM ---------------- */
  var hero = document.createElement("div");
  hero.id = "visit-hero";
  hero.className = "rv d3";
  hero.innerHTML = '<span class="vc-dot"></span><span>你是第 <b class="vc-num">···</b> 位来到这里的人</span><span class="vc-sub"></span>';

  var pill = document.createElement("div");
  pill.id = "visit-pill";
  pill.innerHTML = '<span class="vc-dot"></span><b class="vc-num">···</b><span>位访客</span><span class="vc-sep vc-extra">·</span><span class="vc-extra">今天 <b class="vc-today">—</b> 人</span>';

  var cta = document.querySelector("#open-space");
  var row = cta ? cta.closest(".cta-row") : null;
  if (row && row.parentNode) row.parentNode.insertBefore(hero, row.nextSibling);
  else (document.querySelector("#hero .left") || siteEl).appendChild(hero);
  (document.body || siteEl).appendChild(pill);

  var numHero = hero.querySelector(".vc-num"), sub = hero.querySelector(".vc-sub");
  var numPill = pill.querySelector(".vc-num"), todayPill = pill.querySelector(".vc-today");
  var heroNum = 0;

  /* ---------------- 数字滚动 ---------------- */
  function roll(el, to) {
    if (!el) return;
    if (REDUCED) { el.textContent = fmt(to); return; }
    var from = Math.max(0, to - Math.max(6, Math.round(to * .05)));
    var t0 = performance.now(), dur = 1150;
    function step(t) {
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(from + (to - from) * e));
      if (p < 1) requestAnimationFrame(step);
      else { el.textContent = fmt(to); el.classList.add("pop"); }
    }
    requestAnimationFrame(step);
  }

  function paint(d) {
    if (d.count === heroNum) { if (d.todayUv != null) todayPill.textContent = fmt(d.todayUv); return; }
    heroNum = d.count;
    roll(numHero, d.count); roll(numPill, d.count);

    var bits = [];
    if (d.local) {
      bits.push("本机计数 · 接上服务器后自动变全站实时");
    } else {
      if (d.todayUv != null) bits.push("今天来了 " + fmt(d.todayUv) + " 人");
      if (d.pv != null) bits.push("这间屋子被推开过 " + fmt(d.pv) + " 次");
      bits.push("这是你第 " + fmt(d.mine || visits) + " 次来");
    }
    sub.textContent = bits.join(" · ");
    if (d.todayUv != null) todayPill.textContent = fmt(d.todayUv);
    setTimeout(function () { tick(true); }, 1050);
    setTimeout(function () { pill.classList.add("on"); }, 700);
  }

  /* ---------------- 兜底：本机计数 ---------------- */
  function localCount() {
    var t = parseInt(lsGet(K.total) || String(cfg.localBase || 0), 10) || 0;
    if (ssGet(K.dot) !== "1" || !API) {
      if (ssGet(K.totaled) !== "1") { t++; lsSet(K.total, String(t)); ssSet(K.totaled, "1"); }
    }
    paint({ count: Math.max(t, 1), local: true, mine: visits });
  }

  /* ---------------- 走接口 ---------------- */
  function load() {
    if (!API) { localCount(); return; }
    var url = API + (API.indexOf("?") < 0 ? "?" : "&") + "sid=" + encodeURIComponent(sid);
    var ctl = ("AbortController" in window) ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 4000);
    fetch(url, { cache: "no-store", signal: ctl ? ctl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (d) {
        clearTimeout(timer);
        if (!d || typeof d.count !== "number") throw new Error("bad payload");
        paint({
          count: d.count, pv: d.pv, todayUv: d.todayUv,
          mine: d.mine, isNew: d.isNew
        });
      })
      .catch(function () { clearTimeout(timer); localCount(); });
  }

  window.__visit = {
    get api() { return API; },
    get sid() { return sid; },
    get visits() { return visits; },
    get count() { return heroNum; },
    reload: load
  };

  load();
})();

/* ==================================================================
   Ekko 追加 · 2D 玩法升级包 v2（独立 IIFE，只暴露 window.__explore）
   1) 探索成就：2D 区段 + 3D 热区，进度徽章 / 清单 / 集齐彩带
   2) 隐藏小游戏「抓 Bug」：上上下下左右左右 BA
   3) 导航切换的"开门"过场
   4) 进门时"穿过门框"的镜头
   5) 按真实时间自动决定明暗（夜里落地就是夜色）
   ================================================================== */
(function () {
  const siteEl = document.getElementById("site");
  if (!siteEl) return;
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s) => document.querySelector(s);
  const Q = String(location.search || "");
  const TESTMODE = /[?&](selftest|demo|goto)=/.test(Q);

  /* ---------------- 小音效（跟随网站的音效开关） ---------------- */
  let actx = null;
  const soundOn = () => { try { return localStorage.getItem("site_sound") !== "0"; } catch (e) { return true; } };
  function beep(f, d, type, g, to) {
    if (!soundOn()) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      if (!actx) actx = new AC();
      if (actx.state === "suspended") actx.resume();
      const t = actx.currentTime, o = actx.createOscillator(), gg = actx.createGain();
      o.type = type || "triangle"; o.frequency.setValueAtTime(f, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
      gg.gain.setValueAtTime(.0001, t);
      gg.gain.exponentialRampToValueAtTime(g || .03, t + .015);
      gg.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(gg).connect(actx.destination); o.start(t); o.stop(t + d + .04);
    } catch (e) {}
  }

  /* ---------------- 小 toast ---------------- */
  let toastEl = document.getElementById("toast");
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.id = "toast";
      toastEl.style.cssText = "position:fixed;left:50%;bottom:38px;transform:translate(-50%,20px);z-index:9800;padding:12px 20px;border-radius:14px;font-size:13.5px;max-width:82vw;text-align:center;opacity:0;transition:opacity .35s, transform .35s;background:rgba(16,19,28,.9);border:1px solid rgba(255,255,255,.14);color:#e9edf7;backdrop-filter:blur(14px)";
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    requestAnimationFrame(() => { toastEl.style.opacity = "1"; toastEl.style.transform = "translate(-50%,0)"; });
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { toastEl.style.opacity = "0"; toastEl.style.transform = "translate(-50%,20px)"; }, 3400);
  }

  /* ==================================================================
     一、探索成就（2D 与 3D 共用一份进度）
     ================================================================== */
  const BASE_ITEMS = [
    { k: "sec:hero", t: "走进门厅" },
    { k: "sec:about", t: "读一读「关于」" },
    { k: "sec:work", t: "翻翻桌子上的作品" },
    { k: "sec:life", t: "看一眼书架与爱好" },
    { k: "sec:contact", t: "敲敲窗（联系方式）" },
    { k: "sec:thinking", t: "去「我的博客」看看" },
    { k: "act:theme", t: "开一次灯 / 关一次灯" },
    { k: "act:sound", t: "打开或关掉声音" },
    { k: "act:entry", t: "走到门的另一边（进 3D 房间）" },
    { k: "act:konami", t: "输入 ↑↑↓↓←→←→ B A" },
    { k: "act:game", t: "玩一局「抓 Bug」" }
  ];
  let hotItems = [];
  const KEY = "ekko_explore_v1";
  let got = [];
  try { got = JSON.parse(localStorage.getItem(KEY) || "[]") || []; } catch (e) { got = []; }
  const has = (k) => got.indexOf(k) >= 0;
  const listeners = [];

  window.__explore = {
    has,
    mark(k) {
      if (!k || has(k)) return false;
      got.push(k);
      try { localStorage.setItem(KEY, JSON.stringify(got)); } catch (e) {}
      const base = got.filter((x) => x.indexOf("hot:") !== 0).length;
      if (base === BASE_ITEMS.length && hotItems.length && got.filter((x) => x.indexOf("hot:") === 0).length === hotItems.length) fire("all");
      fire("change");
      return true;
    },
    setHotspots(list) { hotItems = list || []; fire("change"); },
    get count() { return got.length; },
    get total() { return BASE_ITEMS.length + hotItems.length; },
    get items() { return BASE_ITEMS.concat(hotItems); },
    get done() { return hotItems.length > 0 && got.length >= BASE_ITEMS.length + hotItems.length; },
    on(fn) { listeners.push(fn); },
    reset() { got = []; try { localStorage.setItem(KEY, "[]"); } catch (e) {} fire("change"); }
  };
  function fire(what) { listeners.forEach((f) => { try { f(what); } catch (e) {} }); }

  /* ==================================================================
     二、探索清单 UI 已移除（保留彩带与 window.__explore 兼容接口）
     ================================================================== */
  const canvas = document.createElement("canvas");
  canvas.id = "confetti";
  document.body.appendChild(canvas);

  function confetti() {
    const ctx = canvas.getContext("2d");
    canvas.width = innerWidth; canvas.height = innerHeight;
    canvas.classList.add("on");
    const cols = ["#f0a35e", "#7ee0a8", "#8ab4ff", "#ffd166", "#ff8fa3"];
    const ps = new Array(140).fill(0).map(() => ({
      x: innerWidth / 2 + (Math.random() - .5) * 220, y: innerHeight * .42,
      vx: (Math.random() - .5) * 9, vy: -Math.random() * 11 - 4,
      s: 3 + Math.random() * 5, c: cols[(Math.random() * cols.length) | 0], r: Math.random() * 6, vr: (Math.random() - .5) * .3
    }));
    let t0 = performance.now();
    beep(660, .18, "triangle", .04, 990); setTimeout(() => beep(990, .3, "sine", .035, 1320), 140);
    (function step(now) {
      const dt = Math.min((now - t0) / 1000, .05); t0 = now;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ps.forEach((p) => {
        p.vy += 26 * dt; p.x += p.vx * dt * 8; p.y += p.vy * dt * 8; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
        ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * .6); ctx.restore();
      });
      if (ps.some((p) => p.y < innerHeight + 40)) requestAnimationFrame(step);
      else { canvas.classList.remove("on"); ctx.clearRect(0, 0, canvas.width, canvas.height); }
    })(performance.now());
    setTimeout(() => toast("秘密全被你翻出来了 —— 这间屋子没有别的了 🎉"), 500);
  }

  /* ==================================================================
     三、2D 区段 & 交互点亮
     ================================================================== */
  (function watchSections() {
    const secs = ["hero", "about", "work", "life", "contact", "thinking"];
    const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting && e.intersectionRatio > .35) window.__explore.mark("sec:" + e.target.id); });
    }, { threshold: [.35, .6] }) : null;
    secs.forEach((id) => { const el = document.getElementById(id); if (el && io) io.observe(el); });
    if (!io) secs.forEach((id) => window.__explore.mark("sec:" + id));
    addEventListener("scroll", () => {
      if (innerHeight + scrollY >= document.body.scrollHeight - 40) {
        window.__explore.mark("sec:contact"); window.__explore.mark("sec:thinking");
      }
    }, { passive: true });
  })();

  ["#st-theme", "#st-sound", "#st-enter", "#open-space", "#open-space-2"].forEach((sel) => {
    const el = $(sel);
    if (!el) return;
    el.addEventListener("click", () => {
      if (sel === "#st-theme") window.__explore.mark("act:theme");
      if (sel === "#st-sound") window.__explore.mark("act:sound");
      if (sel === "#st-enter" || sel === "#open-space" || sel === "#open-space-2") window.__explore.mark("act:entry");
    });
  });
  const pet = $("#pet");
  if (pet) pet.addEventListener("click", () => window.__explore.mark("act:cat"));

  /* ==================================================================
     四、导航「开门」过场 + 进门「穿过门框」
     ================================================================== */
  const wipe = document.createElement("div");
  wipe.id = "nav-wipe";
  document.body.appendChild(wipe);
  function navWipe() {
    wipe.classList.remove("on"); void wipe.offsetWidth; wipe.classList.add("on");
    beep(520, .16, "sine", .02, 900);
  }
  document.querySelectorAll("#rooms button, #to-work, .card").forEach((b) => {
    b.addEventListener("click", () => { if (!REDUCED) navWipe(); });
  });

  ["#open-space", "#open-space-2", "#doorway", "#st-enter"].forEach((sel) => {
    const el = $(sel);
    if (!el) return;
    el.addEventListener("pointerdown", () => {
      if (REDUCED) return;
      siteEl.classList.add("door-dive");
      setTimeout(() => siteEl.classList.remove("door-dive"), 1300);
      beep(1200, .22, "sine", .03, 220);
    }, true);
  });

  /* ==================================================================
     五、首次访问默认保持明亮的白天书房（可随时点右上角切换黑夜）
     ================================================================== */
  (function timeTheme() {
    try { localStorage.setItem("ekko_first_visit", "1"); } catch (e) {}
  })();

  /* ==================================================================
     六、隐藏小游戏「抓 Bug」
     ================================================================== */
  const game = document.createElement("div");
  game.id = "buggame";
  game.innerHTML = '<canvas></canvas><div id="bug-hud"><span>得分<b data-s>0</b></span><span>剩余<b data-l>3</b></span><span>最佳<b data-b>0</b></span></div><button id="bug-quit">退出 (Esc)</button><div id="bug-title">点点点，把掉下来的 BUG 全敲掉 · ☕ 是加分道具</div>';
  document.body.appendChild(game);
  const gcv = game.querySelector("canvas"), gctx = gcv.getContext("2d");
  let gRun = false, gScore = 0, gLife = 3, gBest = +(localStorage.getItem("ekko_bug_best") || 0), gT0 = 0, gItems = [], gRaf = 0;
  const GLYPHS = [
    { t: "🐛", p: 1, c: "#8de0a8" }, { t: "🐛", p: 1, c: "#8de0a8" }, { t: "🐛", p: 1, c: "#8de0a8" },
    { t: "NaN", p: 1, c: "#ff9f9f" }, { t: "</>", p: 1, c: "#9fc9ff" }, { t: "undefined", p: 1, c: "#ffd166" },
    { t: "null", p: 1, c: "#c9a9ff" }, { t: "☕", p: 3, c: "#ffcf8f" }
  ];
  game.querySelector("[data-b]").textContent = gBest;

  function gSpawn() {
    const g = GLYPHS[(Math.random() * GLYPHS.length) | 0];
    gItems.push({ x: 40 + Math.random() * (gcv.width - 80), y: -30, vy: 46 + Math.random() * 70, s: 20 + Math.random() * 12, g, rot: (Math.random() - .5) });
  }
  function gLoop(now) {
    if (!gRun) return;
    const dt = Math.min((now - gT0) / 1000, .05); gT0 = now;
    gctx.clearRect(0, 0, gcv.width, gcv.height);
    if (Math.random() < .022 + Math.min(.02, gScore / 4000)) gSpawn();
    let lost = 0;
    gItems = gItems.filter((it) => {
      it.y += it.vy * dt; it.vy += 12 * dt; it.rot += dt * .8;
      if (it.y > gcv.height + 30) { if (it.g.p === 1) lost++; return false; }
      gctx.save(); gctx.translate(it.x, it.y); gctx.rotate(Math.sin(it.rot) * .25);
      gctx.font = "600 " + it.s + "px system-ui, 'Segoe UI', sans-serif";
      gctx.fillStyle = it.g.c; gctx.textAlign = "center"; gctx.textBaseline = "middle";
      gctx.shadowColor = it.g.c; gctx.shadowBlur = 12;
      gctx.fillText(it.g.t, 0, 0); gctx.restore();
      return true;
    });
    if (lost) { gLife -= lost; game.querySelector("[data-l]").textContent = Math.max(0, gLife); beep(160, .18, "square", .03, 90); }
    if (gLife <= 0) return endGame();
    gRaf = requestAnimationFrame(gLoop);
  }
  function hit(px, py) {
    for (let i = gItems.length - 1; i >= 0; i--) {
      const it = gItems[i];
      if (Math.hypot(px - it.x, py - it.y) < it.s * .8) {
        gItems.splice(i, 1);
        gScore += it.g.p === 3 ? 5 : 1;
        game.querySelector("[data-s]").textContent = gScore;
        beep(it.g.p === 3 ? 1320 : 880, .07, "triangle", .025, it.g.p === 3 ? 1760 : 1180);
        if (it.g.p === 3) { gLife++; game.querySelector("[data-l]").textContent = gLife; }
        return true;
      }
    }
    return false;
  }
  gcv.addEventListener("pointerdown", (e) => {
    const r = gcv.getBoundingClientRect();
    if (!hit(e.clientX - r.left, e.clientY - r.top)) { gScore = Math.max(0, gScore - 1); game.querySelector("[data-s]").textContent = gScore; beep(220, .06, "sawtooth", .02); }
  });
  function startGame() {
    if (gRun) return;
    gRun = true; gScore = 0; gLife = 3; gItems = [];
    gcv.width = innerWidth; gcv.height = innerHeight;
    game.querySelector("[data-s]").textContent = "0";
    game.querySelector("[data-l]").textContent = "3";
    game.classList.add("on");
    window.__explore.mark("act:game");
    gT0 = performance.now();
    gRaf = requestAnimationFrame(gLoop);
  }
  function endGame() {
    gRun = false; cancelAnimationFrame(gRaf);
    if (gScore > gBest) { gBest = gScore; try { localStorage.setItem("ekko_bug_best", String(gBest)); } catch (e) {} }
    game.querySelector("[data-b]").textContent = gBest;
    gItems = []; gctx.clearRect(0, 0, gcv.width, gcv.height);
    game.classList.remove("on");
    toast(gScore >= 25 ? "抓 Bug 高手：这一局 " + gScore + " 分 🏆" : "这局抓掉 " + gScore + " 个 Bug（最佳 " + gBest + "）");
    beep(520, .5, "triangle", .03, 300);
  }
  game.querySelector("#bug-quit").addEventListener("click", endGame);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && gRun) endGame(); });

  (function konami() {
    const seq = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
    let i = 0;
    addEventListener("keydown", (e) => {
      if (gRun) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === seq[i]) {
        i++;
        if (i === seq.length) {
          i = 0;
          window.__explore.mark("act:konami");
          beep(660, .1, "square", .03, 1320);
          setTimeout(startGame, 260);
        }
      } else i = (k === seq[0]) ? 1 : 0;
    });
  })();

  /* 演示 / 自测钩子：?game=1 直接开小游戏 */
  if (/[?&]game=1\b/.test(Q)) setTimeout(startGame, 900);

  window.__site5 = { toast, startGame, get playing() { return gRun; } };
  console.log("[site5] 探索成就 / 抓 Bug / 导航过场 / 穿过门框 / 时间感知 已就绪");
})();


(function initReel(){
  const shell = document.getElementById("reelShell");
  const stage = document.getElementById("reelStage");
  const v = document.getElementById("reelVideo");
  const btn = document.getElementById("reelPlay");
  const txt = document.getElementById("reelBtnTxt");
  const seek = document.getElementById("reelSeek");
  const fill = document.getElementById("reelFill");
  const buf = document.getElementById("reelBuf");
  const thumb = document.getElementById("reelThumb");
  const tip = document.getElementById("reelTip");
  const toggle = document.getElementById("reelToggle");
  const curEl = document.getElementById("reelCur");
  const durEl = document.getElementById("reelDur");
  const zoomWrap = document.getElementById("reelZoom");
  const zoomIn = document.getElementById("reelZoomIn");
  const zoomOut = document.getElementById("reelZoomOut");
  const zoomReset = document.getElementById("reelZoomReset");
  const muteBtn = document.getElementById("reelMute");
  const fsBtn = document.getElementById("reelFs");
  if (!shell || !stage || !v || !btn || !seek || !toggle) return;

  const SRC = { wide: "vendor/reel/reel-1080.mp4?v=5", narrow: "vendor/reel/reel-720.mp4?v=5" };
  let loaded = false;
  const scrollRoot = document.getElementById("site");

  function pickSrc(){
    // 窄屏 / 省流量：用 720p（约 7MB，秒开流畅）
    const small = matchMedia("(max-width: 820px)").matches;
    return small ? SRC.narrow : SRC.wide;
  }
  function ensureSrc(eager){
    if (loaded) {
      if (eager && v.preload !== "auto") v.preload = "auto";
      return;
    }
    loaded = true;
    v.preload = eager ? "auto" : "metadata";
    v.src = pickSrc();
    v.load();
  }
  // 监听 #site 滚动容器：靠近短片区时提前预缓冲，点击即播零卡顿
  function near(){
    const r = shell.getBoundingClientRect();
    return r.top < innerHeight + 900 && r.bottom > -400;
  }
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { ensureSrc(true); io.disconnect(); }
    }, { root: scrollRoot, rootMargin: "900px 0px" });
    io.observe(shell);
  } else if (near()) ensureSrc(true);

  /* ---------- 图标 ---------- */
  const ICON_VOL = muteBtn.innerHTML.trim();
  const ICON_MUTED = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.6L13 19V5L7.6 9.5z"/><path d="M16.6 9.4l4.8 5.2M21.4 9.4l-4.8 5.2"/></svg>';
  const ICON_FS = fsBtn.innerHTML.trim();
  const ICON_FS_EXIT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 4.5v5h-5M14.5 4.5v5h5M9.5 19.5v-5h-5M14.5 19.5v-5h5"/></svg>';

  /* ---------- 播放 / 暂停 ---------- */
  function start(){
    ensureSrc(true);
    // 站里的芯片音乐和片子配乐别打架
    try { if (window.Audio8 && Audio8.on) Audio8.musicStop(); } catch (e) {}
    if (v.ended || (isFinite(v.duration) && v.duration > 0 && v.currentTime >= v.duration - 0.08)) {
      try { v.currentTime = 0; } catch (e) {}
      if (zi !== 0 || px || py) { zi = 0; px = 0; py = 0; applyZoom(); }
    }
    const p = v.play();
    if (p && p.catch) p.catch(() => { updatePlayState(); });
  }
  function togglePlay(){
    if (v.paused || v.ended) start(); else v.pause();
  }
  function updatePlayState(){
    const playing = !v.paused && !v.ended;
    shell.classList.toggle("playing", playing);
    updateLang();
  }
  btn.addEventListener("click", start);
  toggle.addEventListener("click", togglePlay);
  v.addEventListener("play", () => {
    shell.classList.add("started");
    updatePlayState();
    startTick();
  });
  v.addEventListener("pause", updatePlayState);
  v.addEventListener("ended", () => {
    shell.classList.remove("started", "playing");
    const en = document.documentElement.getAttribute("data-lang") === "en";
    if (txt) txt.innerHTML = en ? "Watch Again<small>90s · With Audio</small>" : "再看一遍<small>90 秒 · 有声音</small>";
    if (zi !== 0 || px || py) { zi = 0; px = 0; py = 0; applyZoom(); }
    updatePlayState();
    paintProgress();
  });

  /* ---------- 进度条 ---------- */
  const fmt = (t) => {
    if (!isFinite(t) || t < 0) t = 0;
    const s = Math.floor(t), m = Math.floor(s / 60), ss = s % 60;
    return m + ":" + String(ss).padStart(2, "0");
  };
  const durValue = () => (isFinite(v.duration) && v.duration > 0) ? v.duration : 90;
  const clamp01 = (x) => x < 0 ? 0 : x > 1 ? 1 : x;
  let scrubbing = false, wasPlaying = false, scrubT = 0;

  function paintProgress(overrideT){
    const d = durValue();
    const t = (overrideT !== undefined) ? overrideT : (scrubbing ? scrubT : (v.currentTime || 0));
    const p = clamp01(t / d);
    const pct = (p * 100).toFixed(3) + "%";
    fill.style.width = pct;
    thumb.style.left = pct;
    if (curEl) curEl.textContent = fmt(Math.min(t, d));
    if (durEl) durEl.textContent = fmt(d);
    seek.setAttribute("aria-valuemax", d.toFixed(1));
    seek.setAttribute("aria-valuenow", t.toFixed(1));
    seek.setAttribute("aria-valuetext", fmt(t) + " / " + fmt(d));
    let end = 0;
    try {
      for (let i = 0; i < v.buffered.length; i++) {
        if (v.buffered.start(i) <= t + 0.35) end = Math.max(end, v.buffered.end(i));
      }
    } catch (e) {}
    if (buf) buf.style.width = (clamp01(end / d) * 100).toFixed(2) + "%";
  }
  let raf = 0;
  function startTick(){
    if (raf) return;
    const step = () => {
      raf = 0;
      paintProgress();
      if (!v.paused && !v.ended) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  ["loadedmetadata", "durationchange", "progress", "seeking", "seeked", "timeupdate", "canplay"].forEach((ev) => {
    v.addEventListener(ev, () => { if (!scrubbing) paintProgress(); });
  });

  function showTip(clientX, t){
    const r = seek.getBoundingClientRect();
    const x = Math.max(24, Math.min(Math.max(24, r.width - 24), clientX - r.left));
    tip.style.left = x + "px";
    tip.textContent = fmt(t);
    tip.classList.add("on");
  }
  function hideTip(){ tip.classList.remove("on"); }
  function seekRatio(clientX){
    const r = seek.getBoundingClientRect();
    return { r, ratio: clamp01((clientX - r.left) / Math.max(1, r.width)) };
  }
  seek.addEventListener("pointerdown", (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    scrubbing = true;
    wasPlaying = !v.paused;
    seek.classList.add("drag");
    try { seek.setPointerCapture(e.pointerId); } catch (err) {}
    try { if (wasPlaying) v.pause(); } catch (err) {}
    scrubT = seekRatio(e.clientX).ratio * durValue();
    try { v.currentTime = scrubT; } catch (err) {}
    paintProgress();
    showTip(e.clientX, scrubT);
  });
  seek.addEventListener("pointermove", (e) => {
    const t = seekRatio(e.clientX).ratio * durValue();
    if (scrubbing) {
      scrubT = t;
      try { v.currentTime = t; } catch (err) {}
      paintProgress();
    }
    showTip(e.clientX, t);
  });
  function endScrub(e){
    if (!scrubbing) return;
    scrubbing = false;
    seek.classList.remove("drag");
    try { seek.releasePointerCapture(e.pointerId); } catch (err) {}
    try { v.currentTime = scrubT; } catch (err) {}
    paintProgress();
    hideTip();
    if (wasPlaying) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
  }
  seek.addEventListener("pointerup", endScrub);
  seek.addEventListener("pointercancel", endScrub);
  seek.addEventListener("pointerleave", () => { if (!scrubbing) hideTip(); });
  seek.addEventListener("keydown", (e) => {
    const d = durValue();
    let t = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") t = Math.min(d, (v.currentTime || 0) + 5);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") t = Math.max(0, (v.currentTime || 0) - 5);
    else if (e.key === "PageUp") t = Math.min(d, (v.currentTime || 0) + 15);
    else if (e.key === "PageDown") t = Math.max(0, (v.currentTime || 0) - 15);
    else if (e.key === "Home") t = 0;
    else if (e.key === "End") t = Math.max(0, d - 0.1);
    else if (e.key === " " || e.key === "Enter") { e.preventDefault(); togglePlay(); return; }
    if (t !== null) {
      e.preventDefault();
      try { v.currentTime = t; } catch (err) {}
      paintProgress();
    }
  });

  /* ---------- 放大 / 缩小 + 拖动画面 ---------- */
  const ZOOMS = [1, 1.25, 1.5, 1.75, 2, 2.5];
  let zi = 0, px = 0, py = 0;
  function applyZoom(){
    const z = ZOOMS[zi];
    const w = stage.clientWidth || 1, h = stage.clientHeight || 1;
    const mx = (z - 1) * w / 2, my = (z - 1) * h / 2;
    px = Math.max(-mx, Math.min(mx, px));
    py = Math.max(-my, Math.min(my, py));
    v.style.transform = "translate3d(" + px.toFixed(2) + "px," + py.toFixed(2) + "px,0) scale(" + z + ")";
    shell.classList.toggle("zoomed", z > 1.001);
    zoomWrap.classList.toggle("on", z > 1.001);
    zoomReset.textContent = Math.round(z * 100) + "%";
    zoomIn.disabled = zi >= ZOOMS.length - 1;
    zoomOut.disabled = zi <= 0;
  }
  zoomIn.addEventListener("click", () => { if (zi < ZOOMS.length - 1) { zi++; applyZoom(); } });
  zoomOut.addEventListener("click", () => { if (zi > 0) { zi--; applyZoom(); } });
  zoomReset.addEventListener("click", () => { zi = 0; px = 0; py = 0; applyZoom(); });
  window.addEventListener("resize", applyZoom);

  let panning = false, moved = false, panMoved = false, sx = 0, sy = 0, ox = 0, oy = 0;
  stage.addEventListener("pointerdown", (e) => {
    if (ZOOMS[zi] <= 1.001) return;
    if (e.button !== undefined && e.button !== 0) return;
    if (e.isPrimary === false) return;
    panning = true; moved = false;
    sx = e.clientX; sy = e.clientY; ox = px; oy = py;
    shell.classList.add("panning");
    try { stage.setPointerCapture(e.pointerId); } catch (err) {}
  });
  stage.addEventListener("pointermove", (e) => {
    if (!panning) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
    px = ox + dx; py = oy + dy;
    applyZoom();
  });
  function endPan(e){
    if (!panning) return;
    panning = false;
    shell.classList.remove("panning");
    try { stage.releasePointerCapture(e.pointerId); } catch (err) {}
    if (moved) { panMoved = true; setTimeout(() => { panMoved = false; }, 80); }
  }
  stage.addEventListener("pointerup", endPan);
  stage.addEventListener("pointercancel", endPan);
  stage.addEventListener("click", () => {
    if (panMoved) { panMoved = false; return; }
    togglePlay();
  });
  stage.addEventListener("dblclick", toggleFs);

  /* ---------- 静音 ---------- */
  function isMuted(){ return v.muted || v.volume === 0; }
  function syncMute(){
    muteBtn.innerHTML = isMuted() ? ICON_MUTED : ICON_VOL;
    updateLang();
  }
  muteBtn.addEventListener("click", () => {
    v.muted = !v.muted;
    if (!v.muted && v.volume === 0) v.volume = 1;
    syncMute();
  });
  v.addEventListener("volumechange", syncMute);

  /* ---------- 全屏 ---------- */
  function isFs(){ return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function toggleFs(){
    if (isFs()) {
      const fn = document.exitFullscreen || document.webkitExitFullscreen;
      if (fn) { try { fn.call(document); } catch (err) {} }
    } else if (shell.requestFullscreen) {
      shell.requestFullscreen().catch(() => {});
    } else if (shell.webkitRequestFullscreen) {
      try { shell.webkitRequestFullscreen(); } catch (err) {}
    } else if (v.webkitEnterFullscreen) {
      try { v.webkitEnterFullscreen(); } catch (err) {}
    }
  }
  fsBtn.addEventListener("click", toggleFs);
  function onFsChange(){
    fsBtn.innerHTML = isFs() ? ICON_FS_EXIT : ICON_FS;
    updateLang();
    requestAnimationFrame(applyZoom);
  }
  document.addEventListener("fullscreenchange", onFsChange);
  document.addEventListener("webkitfullscreenchange", onFsChange);

  /* ---------- 滚动离开自动暂停 ---------- */
  if ("IntersectionObserver" in window) {
    const io2 = new IntersectionObserver((es) => {
      es.forEach((e) => { if (!e.isIntersecting && !v.paused) v.pause(); });
    }, { root: scrollRoot, threshold: 0.25 });
    io2.observe(shell);
  }

  /* ---------- 双语标签 ---------- */
  function updateLang(){
    const en = document.documentElement.getAttribute("data-lang") === "en";
    const playing = !v.paused && !v.ended;
    const muted = isMuted();
    const fs = isFs();
    seek.setAttribute("aria-label", en ? "Seek" : "播放进度");
    toggle.setAttribute("aria-label", en ? (playing ? "Pause" : "Play") : (playing ? "暂停" : "播放"));
    toggle.title = toggle.getAttribute("aria-label");
    muteBtn.setAttribute("aria-label", en ? (muted ? "Unmute" : "Mute") : (muted ? "取消静音" : "静音"));
    muteBtn.title = muteBtn.getAttribute("aria-label");
    fsBtn.setAttribute("aria-label", en ? (fs ? "Exit fullscreen" : "Fullscreen") : (fs ? "退出全屏" : "全屏"));
    fsBtn.title = fsBtn.getAttribute("aria-label");
    zoomIn.setAttribute("aria-label", en ? "Zoom in" : "放大画面");
    zoomIn.title = zoomIn.getAttribute("aria-label");
    zoomOut.setAttribute("aria-label", en ? "Zoom out" : "缩小画面");
    zoomOut.title = zoomOut.getAttribute("aria-label");
    zoomReset.setAttribute("aria-label", en ? "Reset zoom" : "重置缩放");
    zoomReset.title = en ? "Reset zoom" : "还原 100%";
    zoomWrap.setAttribute("aria-label", en ? "Zoom" : "画面缩放");
  }
  try {
    new MutationObserver(updateLang).observe(document.documentElement, { attributes: true, attributeFilter: ["data-lang"] });
  } catch (e) {}

  syncMute();
  applyZoom();
  paintProgress();
})();
