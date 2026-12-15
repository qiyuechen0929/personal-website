/* ==========================================================================
   ChenQiyue 的书房 · V4《一扇门，变形出整间书房》
   · 压叠画册舞台（零空白断层）× 6 大连续变形转场（全本地 Lenis + GSAP）
   · 零贴纸 · 零暗幕遮视频 · 3D PBT 机械键帽 · 机械翻牌序号 · 物理拉绳
   ========================================================================== */
(function initStudy2D() {
  const siteEl = document.getElementById('site');
  if (!siteEl) return;
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TOUCH = window.matchMedia('(hover: none)').matches || window.innerWidth <= 960;

  /* -------------------- 0. 探索进度与极简 Toast -------------------- */
  const DISCOVERED = new Set(JSON.parse(sessionStorage.getItem('study_disc') || '[]'));
  const toastEl = document.createElement('div');
  toastEl.id = 'study-toast';
  toastEl.innerHTML = '<span class="st-mark"></span><span class="st-msg"></span><small class="st-cnt"></small>';
  document.body.appendChild(toastEl);
  let toastTimer = null;

  function showToast(msg, countText) {
    toastEl.querySelector('.st-msg').textContent = msg;
    toastEl.querySelector('.st-cnt').textContent = countText || '';
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('on'), 2800);
  }
  function unlock(key, label) {
    if (DISCOVERED.has(key)) return;
    DISCOVERED.add(key);
    try { sessionStorage.setItem('study_disc', JSON.stringify([...DISCOVERED])); } catch {}
    const n = DISCOVERED.size;
    showToast(n >= 5 ? '已解锁「书房常客」火漆印章 — 感谢你把屋子翻了个遍' : ('发现桌边机关：' + label), n + ' / 5');
  }

  /* -------------------- 1. 纯 Web Audio 合成微音效 -------------------- */
  const SFX = {
    on: localStorage.getItem('study_sfx') === '1',
    ctx: null, rainNode: null, rainOn: false,
    ensure() {
      if (!this.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) this.ctx = new AC(); }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    },
    click() {
      if (!this.on) return;
      const c = this.ensure(); if (!c) return;
      const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(1150, t); o.frequency.exponentialRampToValueAtTime(240, t + 0.045);
      g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.12, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.06);
    },
    keyThock(force) {
      if (!this.on && !force) return;
      const c = this.ensure(); if (!c) return;
      const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(290, t); o.frequency.exponentialRampToValueAtTime(92, t + 0.032);
      g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.14, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.042);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.045);
      const buf = c.createBuffer(1, Math.floor(c.sampleRate * 0.014), c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length * 0.2));
      const src = c.createBufferSource(); src.buffer = buf;
      const flt = c.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = 2400;
      const g2 = c.createGain(); g2.gain.value = 0.06;
      src.connect(flt).connect(g2).connect(c.destination); src.start(t);
    },
    woodTap() {
      if (!this.on) return;
      const c = this.ensure(); if (!c) return;
      const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(160, t + 0.035);
      g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.045);
    },
    paperSlap() {
      if (!this.on) return;
      const c = this.ensure(); if (!c) return;
      const buf = c.createBuffer(1, Math.floor(c.sampleRate * 0.07), c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.25));
      const src = c.createBufferSource(); src.buffer = buf;
      const flt = c.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = 1400;
      const g = c.createGain(); g.gain.value = 0.09;
      src.connect(flt).connect(g).connect(c.destination); src.start();
    },
    shutterMotor(force) {
      if (!this.on && !force) return;
      const c = this.ensure(); if (!c) return;
      const t = c.currentTime;
      // 1) 机械快门咔嚓
      const b1 = c.createBuffer(1, Math.floor(c.sampleRate * 0.035), c.sampleRate);
      const d1 = b1.getChannelData(0);
      for (let i = 0; i < d1.length; i++) d1[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d1.length * 0.18));
      const s1 = c.createBufferSource(); s1.buffer = b1;
      const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 2600;
      const g1 = c.createGain(); g1.gain.value = 0.16;
      s1.connect(f1).connect(g1).connect(c.destination); s1.start(t);
      // 2) 电动卷片马达滋——（0.42s）
      const o = c.createOscillator(), g2 = c.createGain(), f2 = c.createBiquadFilter();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(165, t + 0.05);
      o.frequency.linearRampToValueAtTime(195, t + 0.32);
      o.frequency.linearRampToValueAtTime(125, t + 0.48);
      f2.type = 'lowpass'; f2.frequency.value = 720;
      g2.gain.setValueAtTime(0.0001, t + 0.04);
      g2.gain.linearRampToValueAtTime(0.045, t + 0.08);
      g2.gain.setValueAtTime(0.045, t + 0.36);
      g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.49);
      o.connect(f2).connect(g2).connect(c.destination);
      o.start(t + 0.05); o.stop(t + 0.5);
    },
    toggleRain() {
      const c = this.ensure(); if (!c) return false;
      if (this.rainOn && this.rainNode) { try { this.rainNode.stop(); } catch {} this.rainNode = null; this.rainOn = false; return false; }
      const len = c.sampleRate * 3, buf = c.createBuffer(1, len, c.sampleRate), ch = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029; b1 = 0.985 * b1 + w * 0.032; b2 = 0.950 * b2 + w * 0.048;
        ch[i] = (b0 + b1 + b2 + w * 0.018) * 0.45;
      }
      const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
      const flt = c.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 950;
      const g = c.createGain(); g.gain.value = 0.09;
      src.connect(flt).connect(g).connect(c.destination); src.start();
      this.rainNode = src; this.rainOn = true; return true;
    }
  };

  /* -------------------- 2. 顶栏问候 + ⌘K / 音效 + 底部 IDE 状态条 -------------------- */
  function updateTimeGreeting() {
    const sm = document.querySelector('#site-top .sb small');
    if (!sm) return;
    const now = new Date(), h = now.getHours();
    const hh = String(h).padStart(2, '0'), mm = String(now.getMinutes()).padStart(2, '0');
    sm.textContent = h >= 5 && h < 11 ? `${hh}:${mm} · 早安，窗台刚透进光`
      : h >= 11 && h < 17 ? `${hh}:${mm} · 午后书桌，欢迎坐坐`
      : h >= 17 && h < 21 ? `${hh}:${mm} · 傍晚，台灯刚亮起`
      : `${hh}:${mm} · 深夜书房，为你留着灯`;
  }
  updateTimeGreeting(); setInterval(updateTimeGreeting, 30000);

  const siteTools = document.getElementById('site-tools');
  if (siteTools) {
    const cmdBtn = document.createElement('button');
    cmdBtn.className = 'tbtn glass'; cmdBtn.id = 'st-cmd'; cmdBtn.title = '快捷指令面板（Ctrl + K）';
    cmdBtn.innerHTML = '<span>⌘K</span>'; cmdBtn.addEventListener('click', () => openCmdPalette());
    siteTools.insertBefore(cmdBtn, siteTools.firstChild);

    const sfxBtn = document.createElement('button');
    sfxBtn.className = 'tbtn glass' + (SFX.on ? ' on' : ''); sfxBtn.id = 'st-sfx';
    sfxBtn.title = '桌边微音效'; sfxBtn.setAttribute('aria-label', '桌边微音效');
    sfxBtn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.8a9 9 0 0 1 0 12.4"/></svg>';
    sfxBtn.addEventListener('click', () => {
      SFX.on = !SFX.on; localStorage.setItem('study_sfx', SFX.on ? '1' : '0');
      sfxBtn.classList.toggle('on', SFX.on); if (SFX.on) SFX.click();
      showToast(SFX.on ? '桌边微音效已开启' : '桌边微音效已静音');
    });
    siteTools.insertBefore(sfxBtn, document.getElementById('st-theme'));
  }

  const ideBar = document.createElement('div');
  ideBar.id = 'ide-status';
  ideBar.innerHTML = `<div class="is-g"><span><i class="is-dot"></i>main*</span><span id="is-err">0 errors</span><span>SE · 2026</span></div><div class="is-g"><span id="is-sec">00 · 门厅</span><span>23.02°N · 东莞</span><span id="is-pct">0%</span></div>`;
  document.body.appendChild(ideBar);
  const isErr = document.getElementById('is-err');

  /* -------------------- 3. View Transitions 圆形光波切昼夜 -------------------- */
  let internalThemeClick = false;
  function toggleThemeWithWave(originX, originY) {
    const themeBtn = document.getElementById('st-theme');
    if (!themeBtn) return;
    const x = typeof originX === 'number' ? originX : window.innerWidth - 110;
    const y = typeof originY === 'number' ? originY : 32;
    const maxR = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    if (!REDUCED && document.startViewTransition) {
      const vt = document.startViewTransition(() => { themeBtn.click(); });
      vt.ready.then(() => {
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${maxR}px at ${x}px ${y}px)`] },
          { duration: 640, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
        );
      }).catch(() => {});
    } else themeBtn.click();
  }
  const rawThemeBtn = document.getElementById('st-theme');
  if (rawThemeBtn) {
    rawThemeBtn.addEventListener('click', (e) => {
      if (internalThemeClick) return;
      e.stopImmediatePropagation();
      const r = rawThemeBtn.getBoundingClientRect();
      internalThemeClick = true; toggleThemeWithWave(r.left + r.width / 2, r.top + r.height / 2);
      setTimeout(() => { internalThemeClick = false; }, 50);
    }, true);
  }

  /* -------------------- 4. 0.75s 开场灯泡点亮幕布 -------------------- */
  (function runPreloader() {
    if (REDUCED || sessionStorage.getItem('study_intro_seen') || location.search.includes('goto=')) return;
    sessionStorage.setItem('study_intro_seen', '1');
    const pre = document.createElement('div');
    pre.id = 'study-preloader';
    pre.innerHTML = '<div class="sp-core"><img class="sp-bulb" src="favicon-192.png?v=2" alt=""><span class="sp-cap">ChenQiyue · Study</span></div>';
    document.body.appendChild(pre);
    requestAnimationFrame(() => {
      setTimeout(() => pre.classList.add('lit'), 110);
      setTimeout(() => pre.classList.add('done'), 650);
      setTimeout(() => pre.remove(), 1500);
    });
  })();

  /* -------------------- 5. 建筑黄铜金线 SVG -------------------- */
  const threadSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  threadSvg.id = 'brass-thread';
  threadSvg.setAttribute('viewBox', '0 0 100 1000');
  threadSvg.setAttribute('preserveAspectRatio', 'none');
  threadSvg.innerHTML = '<path id="bt-path" d="M 96 0 C 96 140, 88 220, 92 360 C 96 500, 86 640, 92 780 C 96 890, 92 950, 92 1000" fill="none" stroke="var(--accent)" stroke-width="0.22" stroke-linecap="round"/>';
  document.body.appendChild(threadSvg);
  const btPath = threadSvg.querySelector('#bt-path');
  let btLen = 1100;
  try { btLen = btPath.getTotalLength(); btPath.style.strokeDasharray = btLen; btPath.style.strokeDashoffset = btLen; } catch {}

  /* -------------------- 6. 物理单摆黄铜拉绳 -------------------- */
  let cordPullCount = 0, cordLastPull = 0;
  (function initPullCord() {
    const wrap = document.createElement('div');
    wrap.id = 'pull-cord-wrap'; wrap.innerHTML = '<canvas id="pull-cord" width="192" height="440"></canvas>';
    document.body.appendChild(wrap);
    const bubble = document.createElement('div'); bubble.id = 'cord-bubble'; document.body.appendChild(bubble);
    let bubbleTimer = null;
    function sayCord(msg) { bubble.textContent = msg; bubble.classList.add('on'); clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => bubble.classList.remove('on'), 2600); }
    const cvs = wrap.querySelector('#pull-cord'), ctx = cvs.getContext('2d');
    const W = 96, H = 220, anchor = { x: W / 2, y: 0 }, restLen = 104;
    const bob = { x: W / 2 + 12, y: restLen, vx: -1.8, vy: 0 };
    let dragging = false, armed = false;
    cvs.setAttribute('data-ctx', 'PULL ↓');
    const getLocal = (e) => { const r = cvs.getBoundingClientRect(); return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) }; };
    cvs.addEventListener('pointerdown', (e) => { const p = getLocal(e); if (Math.hypot(p.x - bob.x, p.y - bob.y) > 34) return; dragging = true; armed = false; cvs.classList.add('grabbing'); cvs.setPointerCapture(e.pointerId); });
    cvs.addEventListener('pointermove', (e) => { if (!dragging) return; const p = getLocal(e); bob.x = Math.max(14, Math.min(W - 14, p.x)); bob.y = Math.max(46, Math.min(H - 22, p.y)); bob.vx = 0; bob.vy = 0; if (Math.hypot(bob.x - anchor.x, bob.y - anchor.y) > restLen + 36) armed = true; });
    function release() {
      if (!dragging) return; dragging = false; cvs.classList.remove('grabbing');
      if (armed) {
        armed = false; SFX.click();
        const r = cvs.getBoundingClientRect(); internalThemeClick = true;
        toggleThemeWithWave(r.left + (bob.x / W) * r.width, r.top + (bob.y / H) * r.height);
        setTimeout(() => { internalThemeClick = false; }, 60); unlock('cord', '物理黄铜拉绳');
        const now = Date.now(); cordPullCount = (now - cordLastPull < 6000) ? cordPullCount + 1 : 1; cordLastPull = now;
        if (cordPullCount === 3) sayCord('手感还不错吧？');
        else if (cordPullCount >= 5) { cordPullCount = 0; sayCord('别拽啦，灯绳快被你拉断了！'); setTimeout(() => triggerGravityCollapse(), 420); }
      }
      bob.vy -= 5.5;
    }
    cvs.addEventListener('pointerup', release); cvs.addEventListener('pointercancel', release);
    (function draw() {
      if (!dragging) {
        const dx = bob.x - anchor.x, dy = bob.y - anchor.y, dist = Math.hypot(dx, dy) || 1, stretch = dist - restLen, k = 0.085;
        bob.vx += (-dx / dist) * stretch * k; bob.vy += (-dy / dist) * stretch * k + 0.58;
        bob.vx *= 0.93; bob.vy *= 0.90; bob.x += bob.vx; bob.y += bob.vy;
      }
      ctx.save(); ctx.scale(2, 2); ctx.clearRect(0, 0, W, H);
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      ctx.beginPath(); ctx.moveTo(anchor.x, anchor.y); ctx.quadraticCurveTo((anchor.x + bob.x) / 2 + bob.vx * 1.4, (anchor.y + bob.y) / 2 + (dragging ? 2 : 6), bob.x, bob.y - 10);
      ctx.strokeStyle = isDark ? 'rgba(226,184,120,0.72)' : 'rgba(92,70,46,0.58)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.beginPath(); ctx.arc(anchor.x, 4, 3.2, 0, Math.PI * 2); ctx.fillStyle = isDark ? '#d9a45b' : '#8b6236'; ctx.fill();
      const grd = ctx.createLinearGradient(bob.x - 7, bob.y - 11, bob.x + 7, bob.y + 11);
      if (armed) { grd.addColorStop(0, '#fff2cf'); grd.addColorStop(1, '#d98a36'); }
      else { grd.addColorStop(0, isDark ? '#f0c888' : '#c89352'); grd.addColorStop(1, isDark ? '#9e6828' : '#7b5022'); }
      ctx.beginPath(); ctx.roundRect(bob.x - 6, bob.y - 11, 12, 20, 6); ctx.fillStyle = grd; ctx.fill();
      ctx.strokeStyle = isDark ? 'rgba(255,245,220,0.45)' : 'rgba(40,28,16,0.28)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath(); ctx.arc(bob.x, bob.y + 12, 4.2, 0, Math.PI * 2); ctx.strokeStyle = isDark ? '#e6ba74' : '#8c5d2c'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.restore(); requestAnimationFrame(draw);
    })();
  })();

  /* -------------------- 7. 深夜台灯手电筒 + 语境胶囊光标 -------------------- */
  if (!TOUCH && !REDUCED) {
    const torch = document.createElement('div'); torch.id = 'dark-torch'; document.body.appendChild(torch);
    const cc = document.createElement('div'); cc.id = 'ctx-cursor'; cc.innerHTML = '<span class="cc-pill"></span>'; document.body.appendChild(cc);
    const pill = cc.querySelector('.cc-pill');
    let mx = -100, my = -100, cx = -100, cy = -100;
    window.addEventListener('pointermove', (e) => {
      mx = e.clientX; my = e.clientY;
      torch.style.setProperty('--tx', mx + 'px'); torch.style.setProperty('--ty', my + 'px');
      cc.classList.add('vis');
      const t = e.target && e.target.closest && e.target.closest('[data-ctx], #projCards .card, #doorway, #open-space, #open-space-2, #life .books .book, .pbt-key');
      let label = '';
      if (t) {
        if (t.dataset && t.dataset.ctx) label = t.dataset.ctx;
        else if (t.matches('#projCards .card')) label = 'VIEW ↗';
        else if (t.matches('#doorway, #open-space, #open-space-2')) label = 'ENTER';
        else if (t.matches('#life .books .book')) label = '抽出一看';
        else if (t.matches('.pbt-key')) label = 'PRESS';
      }
      if (label) { pill.textContent = label; cc.classList.add('labeled'); } else cc.classList.remove('labeled');
    }, { passive: true });
    (function loopCursor() { cx += (mx - cx) * 0.22; cy += (my - cy) * 0.22; cc.style.transform = `translate3d(${cx}px, ${cy}px, 0)`; requestAnimationFrame(loopCursor); })();
  }

  /* -------------------- 8. 丝绸书签进度轨 -------------------- */
  const ribbon = document.createElement('div');
  ribbon.id = 'silk-ribbon';
  ribbon.innerHTML = '<div class="sr-track"><div class="sr-fill"></div></div><div class="sr-meta">00 · 门厅</div>';
  document.body.appendChild(ribbon);
  const srFill = ribbon.querySelector('.sr-fill'), srMeta = ribbon.querySelector('.sr-meta');
  const isSec = document.getElementById('is-sec'), isPct = document.getElementById('is-pct');

  function updateProgressUI() {
    const max = Math.max(1, siteEl.scrollHeight - siteEl.clientHeight);
    const ratio = Math.min(1, Math.max(0, siteEl.scrollTop / max));
    srFill.style.height = (ratio * 100).toFixed(1) + '%';
    if (btPath) btPath.style.strokeDashoffset = (btLen * (1 - ratio)).toFixed(1);
    if (isPct) isPct.textContent = Math.round(ratio * 100) + '%';
    const secs = [...document.querySelectorAll('#site section[data-nav]')];
    let cur = '00 · 门厅';
    const mid = siteEl.scrollTop + siteEl.clientHeight * 0.36;
    secs.forEach((s, i) => { if (s.offsetTop <= mid) cur = String(i).padStart(2, '0') + ' · ' + s.getAttribute('data-nav'); });
    srMeta.textContent = cur; if (isSec) isSec.textContent = cur;
  }
  siteEl.addEventListener('scroll', updateProgressUI, { passive: true });
  updateProgressUI();

  /* -------------------- 9. 关于区：滚轮刷墨 + 桌面控制台 + 3D PBT 键帽 -------------------- */
  const aboutSec = document.getElementById('about');
  let inkChars = [];
  if (aboutSec) {
    const grid = aboutSec.querySelector('.about-grid');
    if (grid) {
      const stage = document.createElement('div');
      stage.className = 'ink-quote-stage';
      const wrapChars = (str, cls) => [...str].map((ch) => `<span class="ik ${cls || ''}">${ch}</span>`).join('');
      stage.innerHTML = `<div class="ink-quote-kicker">MANIFESTO · SCROLL TO INK</div><div class="ink-quote-text">${wrapChars('有些项目解决问题，有些项目制造问题。')}<br>${wrapChars('我主要负责把它们做出来。', 'em')}</div>`;
      grid.parentNode.insertBefore(stage, grid);
      inkChars = [...stage.querySelectorAll('.ik')];
      if (REDUCED || TOUCH) inkChars.forEach((c) => c.classList.add('lit'));
    }
  }

  const FORTUNES = [
    '【上上签】宜重构积灰旧代码，忌周五晚上十点上线。',
    '【中吉】今天写出来的第一个 Bug，十分钟内就能定位。',
    '【上签】宜把脑子里的怪点子立刻敲成原型，别问有没有用。',
    '【吉】适合泡一杯热咖啡，把文档里没补完的那一段写完。',
    '【大吉】你正在折腾的东西，比你以为的更有意思。'
  ];
  const factsEl = document.querySelector('#about .facts');
  if (factsEl) {
    const con = document.createElement('div');
    con.id = 'desk-console';
    con.innerHTML = `
      <div class="dc-bar"><b>DESK CONSOLE</b><span>软件工程工作台</span></div>
      <div class="dc-chips">
        <button type="button" class="dc-chip" data-cmd="fortune">抽今日签</button>
        <button type="button" class="dc-chip" data-cmd="coffee">手冲咖啡</button>
        <button type="button" class="dc-chip" data-cmd="rain">窗外微雨</button>
        <button type="button" class="dc-chip" data-cmd="gravity">书桌失重</button>
        <button type="button" class="dc-chip" data-cmd="whoami">whoami</button>
      </div>
      <div class="dc-out" id="dc-out"><div class="dc-line">工作台就绪。敲击下方实体键帽或输入 help。</div></div>
      <form class="dc-input-row" id="dc-form"><span>&gt;</span><input type="text" id="dc-in" placeholder="fortune / rain / build / gravity / enter" autocomplete="off"></form>
      <div class="keycap-dock">
        <span class="keycap-dock-lbl">PBT MECHANICAL · 3-KEY</span>
        <div class="keycap-row">
          <button type="button" class="pbt-key" data-k="esc" title="清空终端"><span>ESC</span></button>
          <button type="button" class="pbt-key accent" data-k="run" title="模拟编译构建"><span>RUN</span></button>
          <button type="button" class="pbt-key" data-k="coffee" title="续杯咖啡"><span>☕</span></button>
        </div>
      </div>
    `;
    factsEl.appendChild(con);
    const out = con.querySelector('#dc-out'), inp = con.querySelector('#dc-in');
    function printLine(text, isCmd) {
      const d = document.createElement('div');
      d.className = 'dc-line' + (isCmd ? ' dc-cmd' : ''); d.textContent = text;
      out.appendChild(d); out.scrollTop = out.scrollHeight;
      return d;
    }
    function runConsole(raw) {
      const cmd = (raw || '').trim().toLowerCase();
      if (!cmd) return;
      printLine('> ' + cmd, true);
      if (cmd === 'help') printLine('可用暗号：whoami / fortune / coffee / build / rain / lights / gravity / enter / clear');
      else if (cmd === 'whoami') printLine('ChenQiyue · 软件工程学生 · 坐标东莞 · 喜欢折腾 AI / 开源 / Web / 3D。');
      else if (cmd === 'fortune') { printLine(FORTUNES[Math.floor(Math.random() * FORTUNES.length)]); SFX.paperSlap(); unlock('fortune', '书桌今日签筒'); }
      else if (cmd === 'coffee') printLine('    ( (\n     ) )\n  ........\n  |      |]\n  \\      /\n   `----`  一杯热手冲已端上桌。');
      else if (cmd === 'build' || cmd === 'run') {
        const line = printLine('Building ChenQiyue... [          ] 0%');
        let p = 0;
        const iv = setInterval(() => {
          p += 20;
          const filled = '█'.repeat(p / 10) + ' '.repeat(10 - p / 10);
          line.textContent = p < 100 ? `Building ChenQiyue... [${filled}] ${p}%` : `Building ChenQiyue... [██████████] 100% · 好奇心溢出`;
          if (p >= 100) clearInterval(iv);
        }, 70);
      } else if (cmd === 'rain') {
        const on = SFX.toggleRain();
        con.querySelector('[data-cmd="rain"]').classList.toggle('active', on);
        printLine(on ? '窗外开始下起细雨（纯 Web Audio 实时合成）。' : '雨停了，屋里恢复安静。');
      } else if (cmd === 'lights') { toggleThemeWithWave(); printLine('已为你拨动书房灯光。'); }
      else if (cmd === 'gravity') { printLine('警告：书桌重力场失效...'); setTimeout(() => triggerGravityCollapse(), 240); }
      else if (cmd === 'enter') { printLine('正在推开书房门...'); document.getElementById('open-space')?.click(); }
      else if (cmd === 'clear') out.innerHTML = '';
      else printLine(`未识别的暗号「${cmd}」，输入 help 看看能玩什么。`);
    }
    con.querySelectorAll('.dc-chip').forEach((b) => b.addEventListener('click', () => runConsole(b.dataset.cmd)));
    con.querySelector('#dc-form').addEventListener('submit', (e) => { e.preventDefault(); runConsole(inp.value); inp.value = ''; });
    con.querySelectorAll('.pbt-key').forEach((k) => {
      k.addEventListener('click', () => {
        SFX.keyThock(true);
        const act = k.dataset.k;
        if (act === 'esc') runConsole('clear');
        else if (act === 'run') { runConsole('build'); unlock('keycap', '实体 PBT 机械键帽'); }
        else if (act === 'coffee') { runConsole('coffee'); unlock('keycap', '实体 PBT 机械键帽'); }
      });
    });
  }

  /* -------------------- 10. 书架真·抽书 + 批注 -------------------- */
  const BOOK_NOTES = [
    '「把每次踩坑和灵光一闪都记下来，几年后回头翻，比任何简历都真实。」— 书房主人的持续手记',
    '「好的代码不是写给机器跑的，是写给半年后忘了上下文的自己看的。」— 常翻常新的工程案头书',
    '「人是为了活着本身而活着的，而不是为了活着之外的任何事物所活着。」— 每次觉得焦虑时翻两页',
    '「人类之所以能走到今天，靠的是相信共同虚构的故事——而软件也是把想象变成现实的魔法。」'
  ];
  document.querySelectorAll('#life .books .book').forEach((bk, idx) => {
    bk.addEventListener('pointerenter', () => SFX.woodTap());
    bk.addEventListener('click', () => {
      const next = bk.nextElementSibling;
      if (next && next.classList.contains('book-note')) { next.remove(); bk.classList.remove('pulled'); return; }
      document.querySelectorAll('#life .books .book-note').forEach((n) => n.remove());
      document.querySelectorAll('#life .books .book.pulled').forEach((b) => b.classList.remove('pulled'));
      bk.classList.add('pulled');
      const note = document.createElement('div');
      note.className = 'book-note';
      note.innerHTML = `${BOOK_NOTES[idx] || '屋子里的每一本书，都留着一点折角和批注。'}<small>书脊批注 · 再次点击收起</small>`;
      bk.after(note); SFX.paperSlap(); unlock('book', '书架抽书批注');
    });
  });

  /* -------------------- 11. 软木板手写便签墙（直连 /api/notes） -------------------- */
  const contactSec = document.getElementById('contact');
  if (contactSec) {
    const noteSec = document.createElement('section');
    noteSec.className = 'sec'; noteSec.id = 'notes-sec'; noteSec.setAttribute('data-nav', '便签');
    noteSec.innerHTML = `
      <div class="sec-head rv in"><span class="idx">05</span><h2>桌角便签墙</h2><p>GUESTBOOK</p></div>
      <div class="cork-grid">
        <form class="cork-composer" id="cork-form">
          <label for="cork-text">留一张便签（会同步出现在 3D 书房的书桌上）</label>
          <textarea id="cork-text" maxlength="160" placeholder="写点什么都行 —— 路过打招呼、吐槽、或者留一句你喜欢的句子..." required></textarea>
          <div style="margin-top:10px"><input type="text" id="cork-name" maxlength="24" placeholder="署名（选填，默认 路过的访客）"></div>
          <div class="cork-row">
            <div class="paper-swatches" id="paper-swatches">
              <button type="button" class="paper-swatch on" data-tone="p-cream" style="background:#f7ecc8" title="奶油黄"></button>
              <button type="button" class="paper-swatch" data-tone="p-kraft" style="background:#e8d5b7" title="牛皮纸"></button>
              <button type="button" class="paper-swatch" data-tone="p-sage"  style="background:#d6e4da" title="青瓷绿"></button>
              <button type="button" class="paper-swatch" data-tone="p-rose"  style="background:#eed8d4" title="复古粉"></button>
            </div>
            <button type="submit" class="cork-submit" id="cork-btn">拍到墙上</button>
          </div>
        </form>
        <div class="cork-board" id="cork-board"></div>
      </div>
    `;
    contactSec.parentNode.insertBefore(noteSec, contactSec);
    const lIdx = document.querySelector('#life .sec-head .idx'); if (lIdx) lIdx.textContent = '05';
    const nIdx = noteSec.querySelector('.sec-head .idx'); if (nIdx) nIdx.textContent = '06';
    const cIdx = contactSec.querySelector('.sec-head .idx'); if (cIdx) cIdx.textContent = '07';
    const bIdx = document.querySelector('#thinking .sec-head .idx'); if (bIdx) bIdx.textContent = '08';

    let pickedTone = 'p-cream';
    const tones = ['p-cream', 'p-kraft', 'p-sage', 'p-rose'];
    noteSec.querySelectorAll('.paper-swatch').forEach((sw) => {
      sw.addEventListener('click', () => {
        noteSec.querySelectorAll('.paper-swatch').forEach((x) => x.classList.remove('on'));
        sw.classList.add('on'); pickedTone = sw.dataset.tone;
      });
    });

    const board = noteSec.querySelector('#cork-board');
    function makeCard(item, idx, slap) {
      const div = document.createElement('div');
      div.className = `sticky-note ${item.tone || tones[idx % tones.length]}` + (slap ? ' slap' : '');
      div.style.setProperty('--rot', ((((idx * 37) % 7) - 3) * 0.75).toFixed(2) + 'deg');
      div.style.setProperty('--tape-rot', ((((idx * 19) % 5) - 2) * 1.4).toFixed(1) + 'deg');
      const p = document.createElement('p'); p.textContent = item.text || '';
      const ft = document.createElement('div'); ft.className = 'sn-foot';
      const who = document.createElement('span'); who.textContent = item.author || item.name || '访客';
      const dt = document.createElement('span');
      const ts = item.ts || item.createdAt || item.time || '';
      dt.textContent = ts ? String(ts).slice(0, 10) : '刚刚';
      ft.append(who, dt); div.append(p, ft); return div;
    }

    (async () => {
      try {
        const res = await fetch('/api/notes?limit=9');
        if (!res.ok) throw new Error('status');
        const data = await res.json();
        const list = (data.notes || []).filter((n) => n && n.text && !/\uFFFD/.test(n.text));
        board.innerHTML = '';
        if (!list.length) board.appendChild(makeCard({ text: '门没锁，欢迎留下第一张纸条。', author: 'ChenQiyue', ts: '2026' }, 0, false));
        else list.slice(0, 9).forEach((n, i) => board.appendChild(makeCard(n, i, false)));
      } catch {
        board.innerHTML = '';
        board.appendChild(makeCard({ text: '门没锁，欢迎留下第一张纸条。', author: 'ChenQiyue', ts: '2026' }, 0, false));
      }
    })();

    const form = noteSec.querySelector('#cork-form'), txtEl = noteSec.querySelector('#cork-text'), nameEl = noteSec.querySelector('#cork-name'), btnEl = noteSec.querySelector('#cork-btn');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = txtEl.value.trim(), author = nameEl.value.trim() || '路过的访客';
      if (!text) return;
      btnEl.disabled = true; btnEl.textContent = '贴上去中...';
      try { await fetch('/api/notes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, author }) }); } catch {}
      board.prepend(makeCard({ text, author, tone: pickedTone, ts: '刚刚' }, Math.floor(Math.random() * 10), true));
      SFX.paperSlap(); unlock('note', '软木板拍便签');
      txtEl.value = ''; btnEl.disabled = false; btnEl.textContent = '拍到墙上';
    });
  }

  /* -------------------- 12. 物理重力坍塌彩蛋 -------------------- */
  let gravityActive = false, gravityItems = [];
  const restoreBtn = document.createElement('button');
  restoreBtn.id = 'gravity-restore'; restoreBtn.textContent = '收拾书桌（恢复原样）';
  document.body.appendChild(restoreBtn);
  function restoreGravity() {
    if (!gravityActive) return;
    gravityActive = false; restoreBtn.classList.remove('on');
    gravityItems.forEach((it) => {
      it.el.style.transition = 'transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)';
      it.el.style.transform = ''; it.el.style.zIndex = ''; it.el.style.cursor = '';
      setTimeout(() => { it.el.style.transition = ''; }, 700);
    });
    gravityItems = []; showToast('书桌已收拾整齐');
  }
  restoreBtn.addEventListener('click', restoreGravity);
  function triggerGravityCollapse() {
    if (gravityActive) return;
    const targets = [...document.querySelectorAll('#projCards .card, #about .fact, #life .book, .sticky-note')]
      .filter((el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight + 120; });
    if (!targets.length) { showToast('滚到作品区、关于区或书架区再试试失重彩蛋'); return; }
    gravityActive = true; restoreBtn.classList.add('on'); unlock('gravity', '书桌失重坍塌');
    gravityItems = targets.map((el) => {
      const r = el.getBoundingClientRect();
      return { el, ox: r.left, oy: r.top, w: r.width, h: r.height, x: 0, y: 0, vx: (Math.random() - 0.5) * 9, vy: -Math.random() * 4, rot: 0, vrot: (Math.random() - 0.5) * 3.5, grab: false };
    });
    gravityItems.forEach((it) => {
      it.el.style.zIndex = '400'; it.el.style.cursor = 'grab';
      it.el.onpointerdown = (e) => {
        if (!gravityActive) return;
        e.preventDefault(); it.grab = true; it.lx = e.clientX; it.ly = e.clientY;
        const onMove = (ev) => { const dx = ev.clientX - it.lx, dy = ev.clientY - it.ly; it.x += dx; it.y += dy; it.vx = dx * 0.7; it.vy = dy * 0.7; it.lx = ev.clientX; it.ly = ev.clientY; };
        const onUp = () => { it.grab = false; window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); };
        window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp);
      };
    });
    (function step() {
      if (!gravityActive) return;
      const floorY = window.innerHeight - 34;
      for (const it of gravityItems) {
        if (!it.grab) {
          it.vy += 0.62; it.x += it.vx; it.y += it.vy; it.rot += it.vrot;
          if (it.oy + it.y + it.h > floorY) { it.y = floorY - it.oy - it.h; it.vy *= -0.42; it.vx *= 0.84; it.vrot *= 0.78; if (Math.abs(it.vy) < 0.8) it.vy = 0; }
          if (it.ox + it.x < 10) { it.x = 10 - it.ox; it.vx *= -0.5; }
          if (it.ox + it.x + it.w > window.innerWidth - 10) { it.x = window.innerWidth - 10 - it.w - it.ox; it.vx *= -0.5; }
        }
        it.el.style.transform = `translate3d(${it.x.toFixed(1)}px, ${it.y.toFixed(1)}px, 0) rotate(${it.rot.toFixed(1)}deg)`;
      }
      requestAnimationFrame(step);
    })();
  }

  /* -------------------- 13. Ctrl + K 指令面板 -------------------- */
  const backdrop = document.createElement('div');
  backdrop.id = 'cmd-backdrop';
  backdrop.innerHTML = `<div id="cmd-palette" role="dialog" aria-label="快捷指令"><div class="cmd-head"><input type="text" id="cmd-input" placeholder="输入命令或搜索板块（作品、书架、便签、失重、进书房）..." autocomplete="off"><kbd>ESC</kbd></div><div class="cmd-list" id="cmd-list"></div><div class="cmd-foot"><span>↑↓ 选择 · Enter 执行</span><span>ChenQiyue Study Palette</span></div></div>`;
  document.body.appendChild(backdrop);
  const cmdInput = backdrop.querySelector('#cmd-input'), cmdList = backdrop.querySelector('#cmd-list');
  let selIdx = 0;

  function scrollToSec(sel) {
    const el = document.querySelector(sel);
    if (!el) return;
    if (window.__lenis) window.__lenis.scrollTo(el, { duration: 1.15 });
    else el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  const COMMANDS = [
    { name: '推门进入 3D 书房', hint: 'enter', kw: '3d room enter 书房 推门', run: () => document.getElementById('open-space')?.click() },
    { name: '拉动灯绳（切换昼夜光波）', hint: 'lights', kw: 'theme dark light 灯 昼夜 主题', run: () => toggleThemeWithWave() },
    { name: '前往 · 3D 弧形作品长廊', hint: '#work', kw: 'projects work 作品 项目', run: () => scrollToSec('#work') },
    { name: '前往 · 复古拍立得相片桌', hint: '#polaroid-sec', kw: 'polaroid camera 拍立得 相机 照片', run: () => scrollToSec('#polaroid-sec') },
    { name: '前往 · 架子上的书', hint: '#life', kw: 'books life 书架 阅读', run: () => scrollToSec('#life') },
    { name: '前往 · 桌角便签墙', hint: '#notes-sec', kw: 'notes guestbook 便签 留言', run: () => scrollToSec('#notes-sec') },
    { name: '摇一张今日书房签文', hint: 'fortune', kw: 'fortune 签文 运势', run: () => { scrollToSec('#about'); document.querySelector('[data-cmd="fortune"]')?.click(); } },
    { name: '开启 / 关闭窗外微雨白噪音', hint: 'rain', kw: 'rain music sound 雨声 白噪音', run: () => { const on = SFX.toggleRain(); showToast(on ? '窗外微雨已开启' : '窗外微雨已关闭'); } },
    { name: '彩蛋 · 书桌失重坍塌', hint: 'gravity', kw: 'gravity 失重 彩蛋 物理', run: () => triggerGravityCollapse() },
    { name: '打开复古桌面博客（060929.xyz）', hint: 'blog', kw: 'blog 博客 060929', run: () => window.open('https://060929.xyz', '_blank') }
  ];
  function renderCmds(q) {
    const key = (q || '').trim().toLowerCase();
    const list = COMMANDS.filter((c) => !key || c.name.toLowerCase().includes(key) || c.kw.toLowerCase().includes(key));
    selIdx = 0; cmdList.innerHTML = '';
    list.forEach((c, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'cmd-item' + (i === 0 ? ' sel' : '');
      b.innerHTML = `<span>${c.name}</span><small>${c.hint}</small>`;
      b.addEventListener('click', () => { closeCmdPalette(); c.run(); });
      cmdList.appendChild(b);
    });
    cmdList._items = list;
  }
  function openCmdPalette() { backdrop.classList.add('open'); cmdInput.value = ''; renderCmds(''); setTimeout(() => cmdInput.focus(), 20); }
  function closeCmdPalette() { backdrop.classList.remove('open'); }
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeCmdPalette(); });
  cmdInput.addEventListener('input', () => renderCmds(cmdInput.value));
  cmdInput.addEventListener('keydown', (e) => {
    const items = cmdList._items || [];
    if (e.key === 'ArrowDown') { e.preventDefault(); selIdx = (selIdx + 1) % Math.max(1, items.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); selIdx = (selIdx - 1 + items.length) % Math.max(1, items.length); }
    else if (e.key === 'Enter' && items[selIdx]) { e.preventDefault(); closeCmdPalette(); items[selIdx].run(); return; }
    else if (e.key === 'Escape') { closeCmdPalette(); return; }
    cmdList.querySelectorAll('.cmd-item').forEach((el, i) => el.classList.toggle('sel', i === selIdx));
  });
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); backdrop.classList.contains('open') ? closeCmdPalette() : openCmdPalette(); }
    else if (e.key === 'Escape' && backdrop.classList.contains('open')) closeCmdPalette();
  });

  /* -------------------- 14. 拱门吸入光圈 + 活体标签页 -------------------- */
  const archWarp = document.createElement('div'); archWarp.id = 'arch-warp'; document.body.appendChild(archWarp);
  ['#open-space', '#open-space-2', '#doorway'].forEach((sel) => {
    const el = document.querySelector(sel); if (!el) return;
    el.addEventListener('click', () => {
      if (REDUCED) return;
      const r = el.getBoundingClientRect();
      archWarp.style.setProperty('--ax', (r.left + r.width / 2) + 'px');
      archWarp.style.setProperty('--ay', (r.top + r.height / 2) + 'px');
      archWarp.classList.add('go'); unlock('enter', '推门进入书房');
      setTimeout(() => archWarp.classList.remove('go'), 820);
    }, true);
  });
  const origTitle = document.title;
  document.addEventListener('visibilitychange', () => { document.title = document.hidden ? '书房的灯还亮着呢…' : origTitle; });

  /* -------------------- 15. 本地化 Lenis + GSAP：6 大连续变形压叠转场 -------------------- */
  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = src; s.async = false;
      s.onload = res; s.onerror = rej; document.head.appendChild(s);
    });
  }

  function wrapSection(sel, sticky) {
    const sec = document.querySelector(sel);
    if (!sec) return null;
    const inner = document.createElement('div');
    inner.className = 'cine-inner';
    while (sec.firstChild) inner.appendChild(sec.firstChild);
    if (sticky) {
      const stage = document.createElement('div');
      stage.className = 'cine-stage';
      stage.appendChild(inner);
      sec.appendChild(stage);
      return stage;
    }
    sec.appendChild(inner);
    return inner;
  }

  if (!REDUCED && !TOUCH) {
    loadScript('assets/vendor/lenis.min.js')
      .then(() => loadScript('assets/vendor/gsap.min.js'))
      .then(() => loadScript('assets/vendor/ScrollTrigger.min.js'))
      .then(() => {
        if (!window.Lenis || !window.gsap || !window.ScrollTrigger) return;
        const gsap = window.gsap, ST = window.ScrollTrigger;
        gsap.registerPlugin(ST);
        document.body.classList.add('cine-ready');

        // 创建独立板块：04 书桌拍立得（与 03 3D 弧形作品长廊共存！）
        const workSecEl = document.getElementById('work');
        let polaroidSecEl = document.getElementById('polaroid-sec');
        if (workSecEl && !polaroidSecEl) {
          polaroidSecEl = document.createElement('section');
          polaroidSecEl.className = 'sec';
          polaroidSecEl.id = 'polaroid-sec';
          polaroidSecEl.setAttribute('data-nav', '拍立得');
          polaroidSecEl.innerHTML = '<div class="sec-head rv in"><span class="idx">04</span><h2>桌上的拍立得</h2><p>POLAROID · 3D</p></div><div id="polaroid-mount"></div>';
          workSecEl.after(polaroidSecEl);
        }

        // 1) 为所有章节套上压叠画页容器
        const heroStage = wrapSection('#hero', true);
        const reelStage = wrapSection('#reel', true);
        wrapSection('#about', false);
        const workStage = wrapSection('#work', true);
        const polaroidStage = wrapSection('#polaroid-sec', true);
        const lifeStage = wrapSection('#life', true);
        wrapSection('#notes-sec', false);
        wrapSection('#contact', false);
        wrapSection('#thinking', false);

        // 2) 初始化本地 Lenis 单时钟阻尼滚轮 + 超速吐槽彩蛋
        const contentEl = siteEl.querySelector('main.wrap');
        const lenis = new window.Lenis({
          wrapper: siteEl, content: contentEl,
          lerp: 0.08, wheelMultiplier: 0.92, smoothWheel: true
        });
        window.__lenis = lenis;
        let scrollVel = 0, warnTimer = null;
        lenis.on('scroll', (e) => {
          scrollVel = e.velocity || 0;
          ST.update();
          updateProgressUI();
          if (isErr && Math.abs(scrollVel) > 26) {
            isErr.textContent = '1 warn: 滚太快了，慢点看嘛';
            isErr.classList.add('warn');
            clearTimeout(warnTimer);
            warnTimer = setTimeout(() => {
              isErr.textContent = '0 errors';
              isErr.classList.remove('warn');
            }, 900);
          }
        });
        gsap.ticker.add((time) => { if (!document.body.classList.contains('mode-space')) lenis.raf(time * 1000); });
        gsap.ticker.lagSmoothing(0);

        // 3) 全局：每个章节顶部细线画笔拉出
        document.querySelectorAll('#site .sec-head').forEach((hd) => {
          gsap.fromTo(hd, { '--line-p': 0 }, {
            '--line-p': 1, ease: 'none',
            scrollTrigger: { trigger: hd, scroller: '#site', start: 'top 90%', end: 'top 55%', scrub: true }
          });
        });

        // 4) 转场 1：门厅 → 短片（金色拱门横向拉宽变形 + 压退 + 短片明亮开画幅，零暗幕！）
        const heroLeft = document.querySelector('#hero .left');
        const heroArch = document.querySelector('#hero .stage-right');
        const heroCue = document.querySelector('#hero .scroll-cue');
        if (heroLeft && heroArch) {
          const tl1 = gsap.timeline({
            scrollTrigger: { trigger: '#hero', scroller: '#site', start: 'top top', end: 'bottom top', scrub: true }
          });
          tl1
            .to(heroLeft,  { x: -70, opacity: 0, filter: 'blur(4px)', ease: 'none' }, 0)
            .to(heroCue,   { opacity: 0, y: 16, ease: 'none' }, 0)
            .to(heroArch,  { scaleX: 1.95, scaleY: 1.15, x: -160, opacity: 0.15, ease: 'power1.inOut' }, 0.06)
            .to(heroStage, { scale: 0.94, ease: 'none' }, 0.45);
        }

        // 5) 转场 2：短片（明亮开画幅）→ 关于我（短片 3D 翻面 rotateY 变成右侧书桌控制台！）
        const reelShell = document.getElementById('reelShell');
        if (reelShell && reelStage) {
          gsap.fromTo(reelShell,
            { clipPath: 'inset(10% 18% round 28px)', scale: 0.9 },
            {
              clipPath: 'inset(0% 0% round 14px)', scale: 1, ease: 'none',
              scrollTrigger: { trigger: '#reel', scroller: '#site', start: 'top 92%', end: 'top 8%', scrub: true }
            }
          );
          const tlReelOut = gsap.timeline({
            scrollTrigger: { trigger: '#reel', scroller: '#site', start: '55% top', end: 'bottom top', scrub: true }
          });
          tlReelOut
            .to(reelShell, { rotateY: -75, x: 140, scale: 0.72, opacity: 0.15, ease: 'power1.in' }, 0)
            .to(reelStage, { scale: 0.94, opacity: 0.55, ease: 'none' }, 0.25);
        }

        // 关于我：滚轮刷墨 + 右侧书桌从 rotateY(75deg) 翻面落位（承接短片翻面！）
        if (inkChars.length) {
          ST.create({
            trigger: '.ink-quote-stage', scroller: '#site',
            start: 'top 85%', end: 'bottom 36%', scrub: true,
            onUpdate: (self) => {
              const litCount = Math.round(self.progress * inkChars.length);
              for (let i = 0; i < inkChars.length; i++) inkChars[i].classList.toggle('lit', i < litCount);
            }
          });
        }
        if (factsEl) {
          gsap.fromTo(factsEl,
            { rotateY: 72, opacity: 0.2, scale: 0.88 },
            {
              rotateY: 0, opacity: 1, scale: 1, ease: 'power2.out',
              scrollTrigger: { trigger: factsEl, scroller: '#site', start: 'top 92%', end: 'top 34%', scrub: true }
            }
          );
        }

        // 6A) 第 3 幕：保留 3D 弧形作品展牌长廊 + 机械翻牌序号 + 可拖拽甩动
        const projCards = document.getElementById('projCards');
        const rawCards = projCards ? [...projCards.querySelectorAll('.card')] : [];
        const projects = rawCards.map((c, i) => ({
          idx: i + 1,
          name: (c.querySelector('h3')?.textContent || '').trim(),
          tag: (c.querySelector('.tag')?.textContent || 'Code').trim(),
          desc: (c.querySelector('p')?.textContent || '').trim(),
          link: c.getAttribute('href') || 'https://github.com/qiyuechen0929'
        }));

        if (projCards && workStage && rawCards.length > 1) {
          projCards.classList.add('rail-mode');
          const vp = document.createElement('div'); vp.className = 'rail-viewport';
          const wmWrap = document.createElement('div'); wmWrap.className = 'rail-wm-wrap';
          const wmReel = document.createElement('div'); wmReel.className = 'rail-wm-reel';
          wmReel.innerHTML = rawCards.map((_, i) => `<span>${String(i + 1).padStart(2, '0')}</span>`).join('');
          wmWrap.appendChild(wmReel);
          projCards.parentNode.insertBefore(vp, projCards);
          vp.append(wmWrap, projCards);

          const workHead = workStage.querySelector('.sec-head');
          let counterEl = null;
          if (workHead) {
            counterEl = document.createElement('span'); counterEl.className = 'rail-counter';
            counterEl.innerHTML = `<b>01</b> / ${String(rawCards.length).padStart(2, '0')}`;
            workHead.appendChild(counterEl);
          }
          const hint = document.createElement('div'); hint.className = 'rail-hint';
          hint.innerHTML = '<span>滚轮推进或直接横向拖拽长廊</span><span>3D FAN-OUT & PERSPECTIVE RAIL</span>';
          vp.after(hint);

          const stepW = 378, maxShift = (rawCards.length - 1) * stepW;
          let railProg = 0, dragOffset = 0, isDrag = false, dragStartX = 0, dragStartOff = 0;

          function layoutRail(p) {
            const fanT = Math.min(1, p / 0.14);
            const cruiseP = Math.max(0, Math.min(1, (p - 0.14) / 0.74));
            const foldT = Math.max(0, (p - 0.88) / 0.12);
            const totalX = Math.max(0, Math.min(maxShift, cruiseP * maxShift + dragOffset));
            const skew = Math.max(-5, Math.min(5, scrollVel * -0.11));
            projCards.style.transform = `translate3d(${-totalX.toFixed(1)}px, 0, 0) skewX(${skew.toFixed(2)}deg)`;

            const activeIdx = Math.round(totalX / stepW);
            wmReel.style.transform = `translateY(${-activeIdx}em)`;
            if (counterEl) counterEl.innerHTML = `<b>${String(activeIdx + 1).padStart(2, '0')}</b> / ${String(rawCards.length).padStart(2, '0')}`;

            rawCards.forEach((c, i) => {
              const dist = (i * stepW - totalX) / stepW;
              const abs = Math.abs(dist);
              const stackPull = (1 - fanT) * (-i * 220);
              const fanRot = (1 - fanT) * ((i - 1) * 5);
              const rotY = Math.max(-28, Math.min(28, dist * -15 - foldT * 24));
              const scX = Math.max(0.7, (1.03 - abs * 0.11) * (1 - foldT * 0.2));
              const scY = Math.max(0.86, 1.03 - abs * 0.11);
              const op = Math.max(0.42, 1 - abs * 0.3);
              const bl = abs < 0.38 ? 0 : Math.min(2, (abs - 0.38) * 1.3);
              c.style.transform = `translate3d(${stackPull.toFixed(1)}px, 0, 0) rotate(${fanRot.toFixed(1)}deg) rotateY(${rotY.toFixed(1)}deg) scale(${scX.toFixed(3)}, ${scY.toFixed(3)})`;
              c.style.opacity = op.toFixed(2);
              c.style.filter = bl > 0.05 ? `blur(${bl.toFixed(1)}px)` : 'none';
              c.classList.toggle('focus', abs < 0.45 && fanT > 0.7);
            });
          }
          layoutRail(0);

          ST.create({
            trigger: '#work', scroller: '#site',
            start: 'top top', end: 'bottom bottom', scrub: true,
            onUpdate: (self) => { railProg = self.progress; layoutRail(railProg); }
          });
          gsap.to(workStage, {
            scale: 0.94, opacity: 0.55, ease: 'none',
            scrollTrigger: { trigger: '#polaroid-sec', scroller: '#site', start: 'top bottom', end: 'top top', scrub: true }
          });

          vp.addEventListener('pointerdown', (e) => {
            if (e.target.closest('a')) return;
            isDrag = true; dragStartX = e.clientX; dragStartOff = dragOffset;
            vp.classList.add('dragging'); vp.setPointerCapture(e.pointerId);
          });
          vp.addEventListener('pointermove', (e) => {
            if (!isDrag) return;
            dragOffset = dragStartOff + (dragStartX - e.clientX) * 1.15;
            layoutRail(railProg);
          });
          const endDrag = () => { isDrag = false; vp.classList.remove('dragging'); };
          vp.addEventListener('pointerup', endDrag); vp.addEventListener('pointercancel', endDrag);
        }

        // 6B) 第 4 幕：独立 Blender 5.0 Cycles 复古拍立得工作台（与作品长廊共存！）
        const polaroidMount = document.getElementById('polaroid-mount');
        if (polaroidMount && polaroidStage && projects.length) {
          {
            const studio = document.createElement('div');
            studio.className = 'polaroid-studio';
            studio.innerHTML = `
              <div class="polaroid-cam-col">
                <div class="polaroid-cam-box">
                  <img id="polaroid-seq-img" src="assets/polaroid/p_00.webp" alt="复古拍立得相机">
                  <div class="polaroid-flash" id="polaroid-flash"></div>
                  <button type="button" class="polaroid-shutter-hit" id="polaroid-shutter-hit" data-ctx="SHUTTER 咔嚓" aria-label="按下拍立得红色快门"></button>
                </div>
                <div class="polaroid-controls">
                  <button type="button" class="p-btn primary" id="p-shoot-btn">按下快门出片</button>
                  <button type="button" class="p-btn ghost" id="p-burst-btn">全部连拍</button>
                </div>
                <div class="p-film-meta">FILM <b id="p-film-cnt">00</b> / ${String(projects.length).padStart(2, '0')} · 晃动相纸可加速显影</div>
              </div>
              <div class="polaroid-desk" id="polaroid-desk">
                <div class="polaroid-desk-empty">
                  <span>按下左侧红色快门，或继续往下滚动滚轮</span>
                  <span>相纸吐出后可自由拖拽 · 晃动加速显影 · 点击翻面看笔记</span>
                </div>
              </div>
            `;
            polaroidMount.appendChild(studio);

            const seqImg = studio.querySelector('#polaroid-seq-img');
            const flashEl = studio.querySelector('#polaroid-flash');
            const desk = studio.querySelector('#polaroid-desk');
            const cntEl = studio.querySelector('#p-film-cnt');
            const shootBtn = studio.querySelector('#p-shoot-btn');
            const burstBtn = studio.querySelector('#p-burst-btn');
            const hitBtn = studio.querySelector('#polaroid-shutter-hit');

            // 预加载 24 帧透明 WebP 序列帧
            const FRAME_COUNT = 24;
            const frameSrcs = Array.from({ length: FRAME_COUNT }, (_, i) => `assets/polaroid/p_${String(i).padStart(2, '0')}.webp`);
            frameSrcs.forEach((u) => { const im = new Image(); im.src = u; });

            const PALETTES = [
              ['#2d241c', '#18130e'], ['#20302b', '#121b18'], ['#38231c', '#1e120e'], ['#252a36', '#14171f'],
              ['#33281d', '#1c150f'], ['#2b2330', '#17121a'], ['#223026', '#131b15'], ['#36261d', '#1d140f']
            ];
            let shotIdx = 0, topZ = 10, bonusShot = false;

            function ejectPhoto(proj, isBonus) {
              desk.classList.add('has-shots');
              flashEl.classList.remove('pop'); void flashEl.offsetWidth; flashEl.classList.add('pop');
              SFX.shutterMotor(true);

              const card = document.createElement('div');
              card.className = 'p-shot';
              card.style.zIndex = String(++topZ);
              const pal = PALETTES[(proj.idx - 1) % PALETTES.length];
              // 初始位置在左侧靠近相机出片口，随后飞落到桌面自然位置
              card.style.left = '-140px';
              card.style.top = '180px';
              card.style.transform = 'scale(0.65) rotate(-14deg)';
              card.innerHTML = `
                <div class="p-shot-inner">
                  <div class="p-face p-front">
                    <div class="p-img-win" style="--p-c1:${pal[0]};--p-c2:${pal[1]};--dev:0">
                      <div class="pw-top"><span>#${String(proj.idx).padStart(2, '0')}</span><span>${proj.tag}</span></div>
                      <h4>${proj.name}</h4>
                      <div class="pw-desc">${proj.desc}</div>
                      <div class="p-dev-badge">显影中 · 晃动加速</div>
                    </div>
                    <div class="p-chin">
                      <b>${proj.name}</b>
                      <button type="button" class="p-flip-btn" data-flip="1">↻ 翻面</button>
                    </div>
                  </div>
                  <div class="p-face p-back">
                    <div class="pb-head"><span>PROJECT #${String(proj.idx).padStart(2, '0')}</span><span>${proj.tag}</span></div>
                    <p>${proj.desc}</p>
                    <div class="pb-foot">
                      <a href="${proj.link}" target="_blank" rel="noopener">GitHub 打开 ↗</a>
                      <button type="button" class="p-flip-btn" data-flip="1">↻ 正面</button>
                    </div>
                  </div>
                </div>
              `;
              desk.appendChild(card);

              // 计算自然散落桌面坐标（4列×2行微随机，不超出桌面）
              const idx = proj.idx - 1;
              const col = idx % 4, row = Math.floor(idx / 4);
              const deskW = Math.max(460, desk.clientWidth - 224);
              const targetX = isBonus ? deskW * 0.42 : Math.round((col / 3) * deskW + (Math.random() - 0.5) * 26);
              const targetY = isBonus ? 120 : Math.round(24 + row * 218 + (Math.random() - 0.5) * 22);
              const rot = ((idx % 2 === 0 ? -1 : 1) * (1.8 + Math.random() * 4.2)).toFixed(1);

              requestAnimationFrame(() => {
                card.style.left = Math.max(10, Math.min(deskW, targetX)) + 'px';
                card.style.top = Math.max(10, targetY) + 'px';
                card.style.transform = `scale(1) rotate(${rot}deg)`;
              });

              // 自动显影 + 鼠标晃动（Shake-to-Develop）加速显影！
              const winEl = card.querySelector('.p-img-win');
              let dev = 0, lastMx = 0, lastMy = 0;
              const devTimer = setInterval(() => {
                dev = Math.min(1, dev + 0.045);
                winEl.style.setProperty('--dev', dev.toFixed(3));
                if (dev >= 1) clearInterval(devTimer);
              }, 110);

              card.addEventListener('pointermove', (e) => {
                if (dev < 1 && lastMx) {
                  const speed = Math.hypot(e.clientX - lastMx, e.clientY - lastMy);
                  if (speed > 8) {
                    dev = Math.min(1, dev + speed * 0.008);
                    winEl.style.setProperty('--dev', dev.toFixed(3));
                    if (dev >= 1) { clearInterval(devTimer); unlock('polaroid', '甩拍立得加速显影'); }
                  }
                }
                lastMx = e.clientX; lastMy = e.clientY;
              });

              // 3D 翻面按钮
              card.querySelectorAll('[data-flip]').forEach((fb) => {
                fb.addEventListener('click', (e) => {
                  e.stopPropagation();
                  card.classList.toggle('flipped');
                  card.style.zIndex = String(++topZ);
                  SFX.paperSlap();
                });
              });

              // 桌面自由拖拽相纸
              let dragging = false, sx = 0, sy = 0, sl = 0, st = 0;
              card.addEventListener('pointerdown', (e) => {
                if (e.target.closest('button, a')) return;
                dragging = true;
                card.style.zIndex = String(++topZ);
                card.classList.add('dragging');
                sx = e.clientX; sy = e.clientY;
                sl = parseFloat(card.style.left) || 0;
                st = parseFloat(card.style.top) || 0;
                card.setPointerCapture(e.pointerId);
              });
              card.addEventListener('pointermove', (e) => {
                if (!dragging) return;
                card.style.left = (sl + e.clientX - sx) + 'px';
                card.style.top = (st + e.clientY - sy) + 'px';
              });
              const endDrag = () => { if (!dragging) return; dragging = false; card.classList.remove('dragging'); };
              card.addEventListener('pointerup', endDrag);
              card.addEventListener('pointercancel', endDrag);
            }

            function shootNext(isUserClick) {
              if (shotIdx < projects.length) {
                ejectPhoto(projects[shotIdx], false);
                shotIdx++;
                cntEl.textContent = String(shotIdx).padStart(2, '0');
                if (shotIdx >= projects.length) shootBtn.textContent = '再按快门（彩蛋）';
              } else if (!bonusShot && isUserClick) {
                bonusShot = true;
                ejectPhoto({
                  idx: projects.length + 1,
                  name: '胶卷拍完啦',
                  tag: 'FILM 08/08',
                  desc: '这盒胶卷已经全部拍完，更多折腾中的源码与实验都在我的 GitHub 主页。',
                  link: 'https://github.com/qiyuechen0929'
                }, true);
                shootBtn.textContent = '装一盒新胶卷';
                showToast('胶卷拍完啦 — 已加印彩蛋相纸');
              } else if (isUserClick) {
                // 重新装卷
                desk.querySelectorAll('.p-shot').forEach((s) => s.remove());
                desk.classList.remove('has-shots');
                shotIdx = 0; bonusShot = false;
                cntEl.textContent = '00';
                shootBtn.textContent = '按下快门出片';
                SFX.click();
              }
            }

            shootBtn.addEventListener('click', () => shootNext(true));
            hitBtn.addEventListener('click', () => shootNext(true));
            burstBtn.addEventListener('click', () => {
              const iv = setInterval(() => {
                if (shotIdx >= projects.length) { clearInterval(iv); return; }
                shootNext(false);
              }, 260);
            });

            // 滚轮驱动：前 25% 丝滑旋转拍立得机身（24帧 Cycles WebP），后 75% 随滚轮自动逐张吐相纸！
            ST.create({
              trigger: '#polaroid-sec', scroller: '#site',
              start: 'top 80%', end: 'bottom bottom', scrub: true,
              onUpdate: (self) => {
                const fIdx = Math.min(FRAME_COUNT - 1, Math.floor(Math.min(1, self.progress * 2.2) * (FRAME_COUNT - 1)));
                if (seqImg.dataset.f !== String(fIdx)) {
                  seqImg.dataset.f = String(fIdx);
                  seqImg.src = frameSrcs[fIdx];
                }
                const wantShots = Math.min(projects.length, Math.floor(Math.max(0, (self.progress - 0.14) / 0.78) * projects.length));
                while (shotIdx < wantShots) shootNext(false);
              }
            });

            gsap.to(polaroidStage, {
              scale: 0.94, opacity: 0.55, ease: 'none',
              scrollTrigger: { trigger: '#life', scroller: '#site', start: 'top bottom', end: 'top top', scrub: true }
            });
          }
        }

        // 7) 转场 4：书架粘滞弹出 + 爱好标签波浪浮起 + 压退
        const books = [...document.querySelectorAll('#life .books .book')];
        const chips = [...document.querySelectorAll('#life .chips .chip')];
        if (chips.length) {
          gsap.fromTo(chips, { y: 18, opacity: 0 }, {
            y: 0, opacity: 1, stagger: 0.06, ease: 'power2.out',
            scrollTrigger: { trigger: '#life', scroller: '#site', start: 'top 75%', end: 'top 25%', scrub: true }
          });
        }
        if (books.length) {
          ST.create({
            trigger: '#life', scroller: '#site',
            start: 'top top', end: 'bottom bottom', scrub: true,
            onUpdate: (self) => {
              const idx = Math.min(books.length - 1, Math.floor(self.progress * books.length));
              books.forEach((b, i) => {
                if (b.classList.contains('pulled')) return;
                b.style.transform = i === idx ? 'translateX(22px) scale(1.02)' : 'translateX(0px) scale(1)';
                b.style.borderColor = i === idx ? 'var(--accent)' : '';
              });
            }
          });
        }
        if (lifeStage) {
          gsap.to(lifeStage, {
            scale: 0.94, opacity: 0.55, ease: 'none',
            scrollTrigger: { trigger: '#notes-sec', scroller: '#site', start: 'top bottom', end: 'top top', scrub: true }
          });
        }

        // 8) 转场 5：软木板便签「啪啪」依次飞贴上墙
        const noteBoard = document.getElementById('cork-board');
        if (noteBoard) {
          setTimeout(() => {
            const notes = gsap.utils.toArray('#cork-board .sticky-note');
            if (!notes.length) return;
            gsap.fromTo(notes,
              { y: -38, scale: 1.16, opacity: 0 },
              {
                y: 0, scale: 1, opacity: 1, stagger: 0.08, ease: 'power2.out',
                scrollTrigger: { trigger: '#notes-sec', scroller: '#site', start: 'top 82%', end: 'top 22%', scrub: true }
              }
            );
          }, 350);
        }

        // 9) 转场 6：敲敲窗多米诺 3D 翻正 + 终极拱门升起 + 博客画卷展开
        const socials = gsap.utils.toArray('#contact .social');
        if (socials.length) {
          gsap.fromTo(socials,
            { rotateX: 38, y: 26, opacity: 0 },
            {
              rotateX: 0, y: 0, opacity: 1, stagger: 0.06, ease: 'power2.out',
              scrollTrigger: { trigger: '#contact', scroller: '#site', start: 'top 84%', end: 'top 34%', scrub: true }
            }
          );
        }
        const blogCard = document.querySelector('#thinking .tweet');
        if (blogCard) {
          gsap.fromTo(blogCard,
            { clipPath: 'inset(100% 0% 0% 0% round 16px)', y: 24 },
            {
              clipPath: 'inset(0% 0% 0% 0% round 16px)', y: 0, ease: 'none',
              scrollTrigger: { trigger: '#thinking', scroller: '#site', start: 'top 88%', end: 'top 38%', scrub: true }
            }
          );
        }

        ST.refresh();
      }).catch((e) => { console.warn('[study-2d] fallback:', e); });
  }
})();
