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
    const langBtn = document.createElement('button');
    langBtn.className = 'tbtn glass'; langBtn.id = 'st-lang'; langBtn.title = '切换中英文（ZH / EN）';
    langBtn.textContent = 'EN';
    siteTools.insertBefore(langBtn, siteTools.firstChild);

    const cmdBtn = document.createElement('button');
    cmdBtn.className = 'tbtn glass'; cmdBtn.id = 'st-cmd'; cmdBtn.title = '快捷指令面板（Ctrl + K）';
    cmdBtn.innerHTML = '<span>⌘K</span>'; cmdBtn.addEventListener('click', () => openCmdPalette());
    siteTools.insertBefore(cmdBtn, langBtn.nextSibling);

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
  ideBar.innerHTML = `<div class="is-g"><span><i class="is-dot"></i>main*</span><span id="is-err">0 errors</span><a href="https://github.com/qiyuechen0929/personal-website/releases/tag/v3.1.0" target="_blank" rel="noopener" style="color:inherit;text-decoration:none;border-bottom:1px dotted var(--ctl-line)">v3.1.0</a><button type="button" id="is-resume" style="color:inherit;font:inherit;cursor:pointer;border-bottom:1px dotted var(--ctl-line)">Resume / PDF</button></div><div class="is-g"><span id="is-sec">00 · 门厅</span><span>23.02°N · 东莞</span><span id="is-pct">0%</span></div>`;
  document.body.appendChild(ideBar);
  const isErr = document.getElementById('is-err');

  // 同步手机浏览器状态栏颜色（theme-color）与昼夜主题联动
  const metaTheme = document.getElementById('meta-theme-color');
  function syncMetaTheme() {
    if (!metaTheme) return;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    metaTheme.setAttribute('content', isDark ? '#0e0d0b' : '#f5f1e8');
  }
  syncMetaTheme();
  new MutationObserver(syncMetaTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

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
    let cur = '00 · 门厅', activeIdx = 0;
    const mid = siteEl.scrollTop + siteEl.clientHeight * 0.36;
    secs.forEach((s, i) => { if (s.offsetTop <= mid) { cur = String(i).padStart(2, '0') + ' · ' + s.getAttribute('data-nav'); activeIdx = i; } });
    srMeta.textContent = cur; if (isSec) isSec.textContent = cur;
    const roomBtns = document.querySelectorAll('#rooms button');
    roomBtns.forEach((b, i) => b.classList.toggle('on', i === activeIdx));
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
      <div class="sec-head rv in"><span class="idx">06</span><h2>桌角访客手记簿</h2><p>GUESTBOOK · 3D</p></div>
      <div class="guestbook-scene">
        <div class="guestbook-3d" id="guestbook-3d">
          <div class="gb-ribbon" aria-hidden="true"></div>
          <div class="gb-cover" id="gb-cover" aria-hidden="true">
            <div class="gb-cover-front">
              <div class="gbc-frame">
                <h3>书房访客簿</h3>
                <small>CHENQIYUE · STUDY LOG</small>
              </div>
            </div>
            <div class="gb-cover-back"></div>
          </div>
          <div class="gb-left">
            <form class="cork-composer" id="cork-form" style="--pad-bg:#f7ecc8">
              <label for="cork-text" style="display:flex;justify-content:space-between"><span>写一张纸条撕下贴进手记（同步 3D 书桌）</span><span id="cork-cnt">0 / 48</span></label>
              <textarea id="cork-text" maxlength="48" placeholder="写点什么都行（最多 48 字）—— 路过打招呼、吐槽、或者留一句话..." required></textarea>
              <div style="margin-top:10px"><input type="text" id="cork-name" maxlength="12" placeholder="署名（选填，最多 12 字）"></div>
              <div class="cork-row">
                <div class="paper-swatches" id="paper-swatches">
                  <button type="button" class="paper-swatch on" data-tone="p-cream" data-hex="#f7ecc8" style="background:#f7ecc8" title="奶油黄"></button>
                  <button type="button" class="paper-swatch" data-tone="p-kraft" data-hex="#e8d5b7" style="background:#e8d5b7" title="牛皮纸"></button>
                  <button type="button" class="paper-swatch" data-tone="p-sage"  data-hex="#d6e4da" style="background:#d6e4da" title="青瓷绿"></button>
                  <button type="button" class="paper-swatch" data-tone="p-rose"  data-hex="#eed8d4" style="background:#eed8d4" title="复古粉"></button>
                </div>
                <button type="submit" class="cork-submit" id="cork-btn">撕下贴上去</button>
              </div>
            </form>
          </div>
          <div class="gb-right">
            <div class="cork-board" id="cork-board"></div>
            <div class="gb-pager" id="gb-pager">
              <button type="button" class="gb-page-btn" id="gb-prev">← 上一页</button>
              <span id="gb-page-info">第 1 / 1 页</span>
              <button type="button" class="gb-page-btn" id="gb-next">下一页 →</button>
            </div>
          </div>
        </div>
      </div>
    `;
    contactSec.parentNode.insertBefore(noteSec, contactSec);
    const lIdx = document.querySelector('#life .sec-head .idx'); if (lIdx) lIdx.textContent = '05';
    const nIdx = noteSec.querySelector('.sec-head .idx'); if (nIdx) nIdx.textContent = '06';
    const cIdx = contactSec.querySelector('.sec-head .idx'); if (cIdx) cIdx.textContent = '07';
    const bIdx = document.querySelector('#thinking .sec-head .idx'); if (bIdx) bIdx.textContent = '08';

    let pickedTone = 'p-cream';
    const tones = ['p-cream', 'p-kraft', 'p-sage', 'p-rose'];
    const composerEl = noteSec.querySelector('#cork-form');
    noteSec.querySelectorAll('.paper-swatch').forEach((sw) => {
      sw.addEventListener('click', () => {
        noteSec.querySelectorAll('.paper-swatch').forEach((x) => x.classList.remove('on'));
        sw.classList.add('on'); pickedTone = sw.dataset.tone;
        if (composerEl && sw.dataset.hex) composerEl.style.setProperty('--pad-bg', sw.dataset.hex);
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
      const stamp = document.createElement('button');
      stamp.type = 'button'; stamp.className = 'sn-stamp'; stamp.textContent = '同感';
      stamp.addEventListener('click', () => {
        stamp.classList.add('stamped');
        stamp.textContent = '已印';
        SFX.woodTap();
      });
      ft.append(who, stamp); div.append(p, ft); return div;
    }

    const prevBtn = noteSec.querySelector('#gb-prev');
    const nextBtn = noteSec.querySelector('#gb-next');
    const pageInfo = noteSec.querySelector('#gb-page-info');
    const PAGE_SIZE = 4;
    let allNotes = [];
    let curPage = 0;

    function renderNotesPage(dir, slapFirst) {
      const totalPages = Math.max(1, Math.ceil(allNotes.length / PAGE_SIZE));
      curPage = Math.max(0, Math.min(totalPages - 1, curPage));
      const slice = allNotes.slice(curPage * PAGE_SIZE, (curPage + 1) * PAGE_SIZE);
      board.classList.remove('turn-next', 'turn-prev');
      if (dir) { void board.offsetWidth; board.classList.add(dir === 'next' ? 'turn-next' : 'turn-prev'); }
      board.innerHTML = '';
      if (!slice.length) {
        board.appendChild(makeCard({ text: '门没锁，欢迎留下第一张纸条。', author: 'ChenQiyue', ts: '2026' }, 0, false));
      } else {
        slice.forEach((n, i) => board.appendChild(makeCard(n, curPage * PAGE_SIZE + i, slapFirst && i === 0)));
      }
      if (pageInfo) pageInfo.textContent = `第 ${curPage + 1} / ${totalPages} 页 · 共 ${allNotes.length} 条`;
      if (prevBtn) prevBtn.disabled = curPage <= 0;
      if (nextBtn) nextBtn.disabled = curPage >= totalPages - 1;
    }

    if (prevBtn) prevBtn.addEventListener('click', () => { if (curPage > 0) { curPage--; SFX.paperSlap(); renderNotesPage('prev', false); } });
    if (nextBtn) nextBtn.addEventListener('click', () => { const tp = Math.ceil(allNotes.length / PAGE_SIZE); if (curPage < tp - 1) { curPage++; SFX.paperSlap(); renderNotesPage('next', false); } });

    (async () => {
      try {
        const res = await fetch('/api/notes?limit=60');
        if (!res.ok) throw new Error('status');
        const data = await res.json();
        allNotes = (data.notes || []).filter((n) => n && n.text && !/\uFFFD/.test(n.text));
        renderNotesPage(null, false);
      } catch {
        allNotes = [{ text: '门没锁，欢迎留下第一张纸条。', author: 'ChenQiyue', ts: '2026' }];
        renderNotesPage(null, false);
      }
    })();

    const form = noteSec.querySelector('#cork-form'), txtEl = noteSec.querySelector('#cork-text'), nameEl = noteSec.querySelector('#cork-name'), btnEl = noteSec.querySelector('#cork-btn'), cntSpan = noteSec.querySelector('#cork-cnt');
    if (txtEl && cntSpan) txtEl.addEventListener('input', () => { cntSpan.textContent = `${txtEl.value.length} / 48`; });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = txtEl.value.trim().slice(0, 48), author = nameEl.value.trim().slice(0, 12) || '路过的访客';
      if (!text) return;
      btnEl.disabled = true; btnEl.textContent = '贴上去中...';
      try {
        const r = await fetch('/api/notes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, name: author }) });
        if (!r.ok) {
          const j = await r.json().catch(() => ({}));
          showToast(r.status === 429 ? '发太快啦，请稍等几十秒再贴下一张' : (j.error || '发送失败，请稍后重试'));
          btnEl.disabled = false; btnEl.textContent = '撕下贴上去';
          return;
        }
      } catch {}
      allNotes.unshift({ text, author, tone: pickedTone, ts: '刚刚' });
      curPage = 0;
      renderNotesPage(null, true);
      SFX.paperSlap(); unlock('note', '软木板拍便签');
      txtEl.value = ''; if (cntSpan) cntSpan.textContent = '0 / 48';
      btnEl.disabled = false; btnEl.textContent = '撕下贴上去';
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
    { name: '切换中 / 英文界面（ZH / EN）', hint: 'lang', kw: 'lang english chinese 英文 中文 双语', run: () => document.getElementById('st-lang')?.click() },
    { name: '查看极简简历 / 导出 PDF', hint: 'resume', kw: 'resume cv pdf 简历 导出', run: () => openResumeModal() },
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

  /* -------------------- 14.5 无条件挂载独立板块 04 桌上的拍立得 + 同步右侧导航点（桌面与手机通用） -------------------- */
  const workSecGlobal = document.getElementById('work');
  if (workSecGlobal && !document.getElementById('polaroid-sec')) {
    const pSec = document.createElement('section');
    pSec.className = 'sec';
    pSec.id = 'polaroid-sec';
    pSec.setAttribute('data-nav', '拍立得');
    pSec.innerHTML = '<div class="sec-head rv in"><span class="idx">04</span><h2>桌上的拍立得</h2><p>POLAROID · 3D</p></div><div id="polaroid-mount"></div>';
    workSecGlobal.after(pSec);
  }
  // 重建右侧 #rooms 导航点，确保包含「拍立得」和「便签」且走 Lenis 丝滑跳转
  const roomsNav = document.getElementById('rooms');
  if (roomsNav) {
    const allSecs = [...document.querySelectorAll('#site section[data-nav]')];
    roomsNav.innerHTML = '';
    allSecs.forEach((s, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      if (i === 0) b.className = 'on';
      b.setAttribute('aria-label', s.getAttribute('data-nav'));
      b.innerHTML = `<span>${s.getAttribute('data-nav')}</span>`;
      b.addEventListener('click', () => scrollToSec('#' + s.id));
      roomsNav.appendChild(b);
    });
  }
  updateProgressUI();

  /* -------------------- 14.55 书房 18 款典藏明信片库（随机 6 张一盒 · 桌面与移动端共享） -------------------- */
  const PACK_SIZE = 6;
  const nowDGlobal = new Date();
  const PC_DATE = `${nowDGlobal.getFullYear()}.${String(nowDGlobal.getMonth() + 1).padStart(2, '0')}.${String(nowDGlobal.getDate()).padStart(2, '0')}`;
  const PC_TIME = `${String(nowDGlobal.getHours()).padStart(2, '0')}:${String(nowDGlobal.getMinutes()).padStart(2, '0')}`;
  const getVisitorNoGlobal = () => (document.querySelector('#vc b, #vc strong')?.textContent || '').trim() || '340+';

  const POSTCARD_POOL = [
    {
      id: 1, title: '午后窗台光束', tag: 'STUDY · 01', stamp: 'SUN\n15:20', c1: '#b8763e', c2: '#4c2913', glow: 'rgba(255,226,168,0.34)',
      quote: '一扇门，开成一间屋子。推门进来，光正好落在橡木地板上。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><polygon points="62,22 138,22 192,190 8,190" fill="rgba(255,236,192,0.22)"/><polygon points="78,22 122,22 152,190 48,190" fill="rgba(255,244,214,0.14)"/><path d="M68,126V60a32,32 0 0 1 64,0v66z" fill="none" stroke="rgba(255,244,218,0.72)" stroke-width="1.5"/><path d="M74,122V61a26,26 0 0 1 52,0v61z" fill="none" stroke="rgba(255,244,218,0.26)" stroke-width="0.9"/><line x1="100" y1="28" x2="100" y2="126" stroke="rgba(255,244,218,0.45)" stroke-width="1"/><line x1="68" y1="80" x2="132" y2="80" stroke="rgba(255,244,218,0.45)" stroke-width="1"/><circle cx="122" cy="96" r="1.4" fill="#fff3d6" opacity="0.8"/><circle cx="88" cy="112" r="1" fill="#fff3d6" opacity="0.65"/><circle cx="140" cy="134" r="1.3" fill="#fff3d6" opacity="0.5"/></svg>`
    },
    {
      id: 2, title: '深夜留灯书桌', tag: 'MIDNIGHT · 02', stamp: '02:30\nLAMP', c1: '#26201b', c2: '#0f0c0a', glow: 'rgba(235,176,88,0.26)',
      quote: '大部分看起来还不错的点子，都是凌晨两点半一拍脑袋开始敲的。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><polygon points="94,46 158,190 36,190" fill="rgba(242,184,96,0.18)"/><polygon points="98,48 134,190 62,190" fill="rgba(255,222,150,0.11)"/><path d="M74,48 Q98,28 124,48 Z" fill="#dca052"/><line x1="99" y1="0" x2="99" y2="34" stroke="rgba(220,160,82,0.55)" stroke-width="1.2"/><line x1="42" y1="130" x2="158" y2="130" stroke="rgba(245,224,186,0.34)" stroke-width="1"/><path d="M156,34 A11,11 0 1 1 144,46 A8.5,8.5 0 1 0 156,34 Z" fill="rgba(255,235,190,0.65)"/><circle cx="44" cy="48" r="1.2" fill="#f7e2b5" opacity="0.7"/><circle cx="58" cy="34" r="0.9" fill="#f7e2b5" opacity="0.5"/></svg>`
    },
    {
      id: 3, title: '好奇心供电灯泡', tag: 'SPARK · 03', stamp: 'WATT\n220V', c1: '#3a291b', c2: '#17100a', glow: 'rgba(255,198,96,0.34)',
      quote: '看到新鲜想法，第一反应不是有没有用，而是这玩意儿能不能做出来。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><circle cx="100" cy="74" r="54" fill="rgba(245,192,98,0.1)"/><circle cx="100" cy="74" r="38" fill="rgba(245,192,98,0.14)"/><circle cx="100" cy="74" r="26" fill="none" stroke="rgba(255,235,188,0.78)" stroke-width="1.5"/><line x1="100" y1="26" x2="100" y2="38" stroke="rgba(255,235,188,0.45)" stroke-width="1"/><line x1="56" y1="74" x2="66" y2="74" stroke="rgba(255,235,188,0.45)" stroke-width="1"/><line x1="134" y1="74" x2="144" y2="74" stroke="rgba(255,235,188,0.45)" stroke-width="1"/><rect x="89" y="102" width="22" height="13" rx="3" fill="none" stroke="rgba(226,162,84,0.8)" stroke-width="1.4"/><line x1="89" y1="108" x2="111" y2="108" stroke="rgba(226,162,84,0.5)" stroke-width="1"/><path d="M90,77 L96,63 L103,79 L110,65" fill="none" stroke="#fff3cf" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`
    },
    {
      id: 4, title: '架子上的第 42 本书', tag: 'ARCHIVE · 04', stamp: 'VOL.\n042', c1: '#1f362d', c2: '#0e1915', glow: 'rgba(130,196,162,0.2)',
      quote: '有些项目解决问题，有些项目制造问题。我主要负责把它们做出来。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><rect x="44" y="48" width="21" height="80" rx="2" fill="rgba(196,88,58,0.8)"/><line x1="44" y1="60" x2="65" y2="60" stroke="rgba(255,236,204,0.5)" stroke-width="1.2"/><rect x="69" y="38" width="23" height="90" rx="2" fill="rgba(54,132,114,0.82)"/><line x1="69" y1="52" x2="92" y2="52" stroke="rgba(255,236,204,0.5)" stroke-width="1.2"/><line x1="69" y1="114" x2="92" y2="114" stroke="rgba(255,236,204,0.45)" stroke-width="1"/><g transform="rotate(11 114 126)"><rect x="100" y="44" width="22" height="84" rx="2" fill="rgba(232,178,86,0.9)"/><line x1="100" y1="58" x2="122" y2="58" stroke="rgba(50,36,20,0.4)" stroke-width="1.2"/></g><line x1="26" y1="129" x2="174" y2="129" stroke="rgba(242,226,196,0.55)" stroke-width="2"/><line x1="26" y1="133" x2="174" y2="133" stroke="rgba(242,226,196,0.18)" stroke-width="1"/></svg>`
    },
    {
      id: 5, title: '复古信号站 060929', tag: 'SIGNAL · 05', stamp: 'CRT\n60HZ', c1: '#252b3d', c2: '#10131d', glow: 'rgba(148,178,242,0.22)',
      quote: '一直在折腾，偶尔有结果。踩过的坑和凌晨胡言乱语，都留在博客里。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><rect x="46" y="38" width="108" height="78" rx="10" fill="none" stroke="rgba(235,226,208,0.62)" stroke-width="1.6"/><rect x="57" y="48" width="86" height="54" rx="5" fill="rgba(240,186,102,0.12)" stroke="rgba(240,186,102,0.45)" stroke-width="1"/><line x1="57" y1="75" x2="143" y2="75" stroke="rgba(240,186,102,0.2)" stroke-width="0.8" stroke-dasharray="2 3"/><line x1="100" y1="48" x2="100" y2="102" stroke="rgba(240,186,102,0.2)" stroke-width="0.8" stroke-dasharray="2 3"/><path d="M62,75 Q74,56 86,75 T110,75 T138,75" fill="none" stroke="#f5cc8c" stroke-width="1.7"/><path d="M62,75 Q74,88 86,75 T110,75 T138,75" fill="none" stroke="rgba(164,206,255,0.45)" stroke-width="1"/><circle cx="140" cy="108" r="2.2" fill="#e2a254"/></svg>`
    },
    {
      id: 6, title: '书房到访纪念凭证', tag: 'PASS · 06', stamp: '23°N\n113°E', c1: '#7e351e', c2: '#33140a', glow: 'rgba(248,176,120,0.26)',
      quote: '感谢你推门走进 ChenQiyue 的书房。这张明信片只印给此刻的你。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><circle cx="100" cy="78" r="46" fill="none" stroke="rgba(255,235,198,0.48)" stroke-width="1.2" stroke-dasharray="3 3"/><circle cx="100" cy="78" r="35" fill="none" stroke="rgba(255,235,198,0.8)" stroke-width="1.4"/><circle cx="100" cy="78" r="24" fill="none" stroke="rgba(255,235,198,0.32)" stroke-width="0.9"/><line x1="42" y1="78" x2="62" y2="78" stroke="rgba(255,235,198,0.5)" stroke-width="1"/><line x1="138" y1="78" x2="158" y2="78" stroke="rgba(255,235,198,0.5)" stroke-width="1"/><text x="100" y="75" text-anchor="middle" fill="#fff2d6" font-size="9.5" font-family="monospace" letter-spacing="2">DONGGUAN</text><text x="100" y="88" text-anchor="middle" fill="rgba(255,242,214,0.72)" font-size="7" font-family="monospace" letter-spacing="1.2">23.02°N · STUDY</text></svg>`
    },
    {
      id: 7, title: '窗外微雨白噪音', tag: 'RAIN · 07', stamp: 'RAIN\nLO-FI', c1: '#2e4152', c2: '#131d26', glow: 'rgba(168,210,236,0.22)',
      quote: '耳机里是窗外微雨，终端里是绿色的通过，这是写代码最安静的时刻。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><circle cx="144" cy="54" r="18" fill="rgba(246,204,132,0.16)"/><circle cx="62" cy="72" r="11" fill="rgba(168,212,240,0.16)"/><circle cx="122" cy="86" r="7" fill="rgba(246,204,132,0.18)"/><g stroke="rgba(218,236,248,0.45)" stroke-width="1" stroke-linecap="round"><line x1="48" y1="24" x2="36" y2="54"/><line x1="82" y1="20" x2="68" y2="58"/><line x1="118" y1="28" x2="104" y2="66"/><line x1="158" y1="22" x2="144" y2="60"/><line x1="66" y1="74" x2="54" y2="108"/><line x1="106" y1="78" x2="92" y2="116"/><line x1="146" y1="80" x2="134" y2="112"/></g><circle cx="74" cy="96" r="2.2" fill="rgba(230,245,255,0.65)"/><circle cx="132" cy="64" r="1.6" fill="rgba(230,245,255,0.55)"/></svg>`
    },
    {
      id: 8, title: '手冲咖啡与编译', tag: 'BREW · 08', stamp: '0 ERR\nBUILD', c1: '#efe4d0', c2: '#dfd0b6', glow: 'rgba(255,250,238,0.55)', light: true,
      quote: '豆子刚闷蒸出香气，屏幕左下角刚好跳出 0 errors。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><circle cx="100" cy="78" r="44" fill="none" stroke="rgba(138,84,42,0.16)" stroke-width="8"/><circle cx="100" cy="78" r="44" fill="none" stroke="rgba(138,84,42,0.34)" stroke-width="1.2" stroke-dasharray="18 6"/><path d="M74,64 H122 V92 A22,22 0 0 1 74,92 Z" fill="none" stroke="#5c391e" stroke-width="1.8"/><path d="M122,70 H130 A7,7 0 0 1 130,84 H122" fill="none" stroke="#5c391e" stroke-width="1.6"/><path d="M88,54 Q84,44 90,36" fill="none" stroke="rgba(138,84,42,0.58)" stroke-width="1.3" stroke-linecap="round"/><path d="M100,52 Q96,40 102,32" fill="none" stroke="rgba(138,84,42,0.68)" stroke-width="1.3" stroke-linecap="round"/><path d="M112,54 Q108,44 114,36" fill="none" stroke="rgba(138,84,42,0.5)" stroke-width="1.3" stroke-linecap="round"/></svg>`
    },
    {
      id: 9, title: '青花蓝图 · 架构草稿', tag: 'BLUEPRINT · 09', stamp: 'ARCH\n1:100', c1: '#1a436e', c2: '#0d2542', glow: 'rgba(130,196,255,0.24)',
      quote: '所有复杂的系统，最初都只是餐巾纸背面画歪的三条连线。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><g stroke="rgba(186,224,255,0.14)" stroke-width="0.7"><line x1="0" y1="40" x2="200" y2="40"/><line x1="0" y1="80" x2="200" y2="80"/><line x1="0" y1="120" x2="200" y2="120"/><line x1="50" y1="0" x2="50" y2="190"/><line x1="100" y1="0" x2="100" y2="190"/><line x1="150" y1="0" x2="150" y2="190"/></g><polygon points="100,34 142,58 100,82 58,58" fill="rgba(186,224,255,0.12)" stroke="rgba(224,242,255,0.85)" stroke-width="1.4"/><polygon points="58,58 100,82 100,124 58,100" fill="none" stroke="rgba(224,242,255,0.62)" stroke-width="1.2"/><polygon points="142,58 100,82 100,124 142,100" fill="none" stroke="rgba(224,242,255,0.75)" stroke-width="1.2"/><line x1="46" y1="58" x2="54" y2="58" stroke="#c8e6ff" stroke-width="1"/><line x1="146" y1="58" x2="154" y2="58" stroke="#c8e6ff" stroke-width="1"/></svg>`
    },
    {
      id: 10, title: '机械键帽 · 凌晨敲击', tag: 'TACTILE · 10', stamp: 'PBT\n65%', c1: '#35312c', c2: '#1a1714', glow: 'rgba(226,158,92,0.22)',
      quote: '每一声清脆的段落感，都是把脑海里的画面敲进现实的倒计时。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><rect x="34" y="54" width="38" height="38" rx="6" fill="rgba(201,98,52,0.86)" stroke="rgba(255,228,200,0.45)" stroke-width="1.2"/><text x="53" y="77" text-anchor="middle" fill="#fff5e6" font-size="9.5" font-family="monospace" font-weight="700">ESC</text><rect x="81" y="54" width="38" height="38" rx="6" fill="rgba(242,235,222,0.14)" stroke="rgba(242,235,222,0.58)" stroke-width="1.2"/><text x="100" y="77" text-anchor="middle" fill="#f5efe2" font-size="12" font-family="monospace">⌘</text><rect x="128" y="54" width="38" height="38" rx="6" fill="rgba(242,235,222,0.14)" stroke="rgba(242,235,222,0.58)" stroke-width="1.2"/><text x="147" y="77" text-anchor="middle" fill="#f5efe2" font-size="11" font-family="monospace">↵</text><rect x="52" y="100" width="96" height="18" rx="4" fill="rgba(242,235,222,0.1)" stroke="rgba(242,235,222,0.34)" stroke-width="1"/></svg>`
    },
    {
      id: 11, title: '黑胶唱片 · 书房 BGM', tag: 'VINYL · 11', stamp: '33⅓\nRPM', c1: '#231c1b', c2: '#0e0b0a', glow: 'rgba(218,128,84,0.24)',
      quote: '放一张慢速旋转的黑胶，让 120 BPM 的节拍替书房打底。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><circle cx="96" cy="78" r="46" fill="rgba(255,255,255,0.03)" stroke="rgba(255,240,220,0.42)" stroke-width="1.2"/><circle cx="96" cy="78" r="38" fill="none" stroke="rgba(255,240,220,0.18)" stroke-width="0.9"/><circle cx="96" cy="78" r="30" fill="none" stroke="rgba(255,240,220,0.22)" stroke-width="0.9"/><circle cx="96" cy="78" r="18" fill="rgba(196,92,52,0.85)"/><circle cx="96" cy="78" r="3.5" fill="#181210"/><line x1="152" y1="36" x2="128" y2="86" stroke="rgba(242,222,190,0.72)" stroke-width="1.8" stroke-linecap="round"/><circle cx="152" cy="36" r="5" fill="none" stroke="rgba(242,222,190,0.65)" stroke-width="1.4"/></svg>`
    },
    {
      id: 12, title: '纸飞机 · 开源漂流', tag: 'OPEN · 12', stamp: 'MIT\nFREE', c1: '#f0e9dc', c2: '#dfd5c3', glow: 'rgba(255,250,240,0.55)', light: true,
      quote: '把代码折成纸飞机扔向 GitHub，说不定会落在某位陌生人的桌前。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><circle cx="144" cy="48" r="16" fill="rgba(201,98,52,0.22)"/><path d="M24,124 Q74,110 104,76" fill="none" stroke="rgba(54,44,34,0.38)" stroke-width="1.2" stroke-dasharray="3 4"/><polygon points="88,68 150,48 112,92" fill="rgba(54,44,34,0.1)" stroke="#362c22" stroke-width="1.5" stroke-linejoin="round"/><line x1="150" y1="48" x2="102" y2="81" stroke="#362c22" stroke-width="1.2"/><line x1="102" y1="81" x2="104" y2="96" stroke="#362c22" stroke-width="1.2"/></svg>`
    },
    {
      id: 13, title: '东方古建 · 飞檐斗拱', tag: 'HERITAGE · 13', stamp: '3D\nROOF', c1: '#592320', c2: '#230d0c', glow: 'rgba(242,172,110,0.28)',
      quote: '用 Python 与 Blender 把千年飞檐一寸寸算出来，传统与代码也能同框。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><circle cx="100" cy="68" r="32" fill="rgba(245,198,128,0.22)"/><path d="M40,86 Q100,68 160,86 Q136,70 100,50 Q64,70 40,86 Z" fill="rgba(255,236,204,0.2)" stroke="rgba(255,236,204,0.82)" stroke-width="1.4"/><path d="M52,106 Q100,92 148,106" fill="none" stroke="rgba(255,236,204,0.72)" stroke-width="1.5"/><line x1="72" y1="86" x2="72" y2="122" stroke="rgba(255,236,204,0.48)" stroke-width="1.2"/><line x1="100" y1="84" x2="100" y2="122" stroke="rgba(255,236,204,0.48)" stroke-width="1.2"/><line x1="128" y1="86" x2="128" y2="122" stroke="rgba(255,236,204,0.48)" stroke-width="1.2"/><line x1="48" y1="122" x2="152" y2="122" stroke="rgba(255,236,204,0.55)" stroke-width="1.5"/></svg>`
    },
    {
      id: 14, title: '视觉之桥 · 给文字装眼', tag: 'VISION · 14', stamp: 'f/1.4\n50MM', c1: '#1d2d35', c2: '#0d151a', glow: 'rgba(130,214,204,0.24)',
      quote: '让看不见图的纯文本模型，也能一秒看懂屏幕上的光影与像素。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><circle cx="100" cy="78" r="44" fill="none" stroke="rgba(188,236,230,0.5)" stroke-width="1.3"/><circle cx="100" cy="78" r="32" fill="none" stroke="rgba(188,236,230,0.28)" stroke-width="1" stroke-dasharray="4 3"/><polygon points="100,52 122,65 122,91 100,104 78,91 78,65" fill="rgba(130,214,204,0.14)" stroke="rgba(220,248,244,0.82)" stroke-width="1.4"/><circle cx="100" cy="78" r="9" fill="none" stroke="#f3cf8a" stroke-width="1.5"/><circle cx="103" cy="75" r="2.2" fill="#fff5d8"/></svg>`
    },
    {
      id: 15, title: '胶片色带 · 35MM 显影', tag: 'PORTRA · 15', stamp: 'ISO\n400', c1: '#8b4e2f', c2: '#2f1912', glow: 'rgba(255,192,126,0.34)',
      quote: '有些瞬间不必完美对焦，带着一点暖色漏光和颗粒感反而更真实。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><rect x="30" y="42" width="140" height="72" rx="3" fill="rgba(20,12,8,0.35)" stroke="rgba(255,232,196,0.58)" stroke-width="1.3"/><rect x="46" y="54" width="108" height="48" fill="rgba(255,204,138,0.12)" stroke="rgba(255,232,196,0.38)" stroke-width="1"/><g fill="rgba(255,232,196,0.52)"><rect x="36" y="46" width="6" height="4" rx="1"/><rect x="52" y="46" width="6" height="4" rx="1"/><rect x="68" y="46" width="6" height="4" rx="1"/><rect x="84" y="46" width="6" height="4" rx="1"/><rect x="100" y="46" width="6" height="4" rx="1"/><rect x="116" y="46" width="6" height="4" rx="1"/><rect x="132" y="46" width="6" height="4" rx="1"/><rect x="148" y="46" width="6" height="4" rx="1"/><rect x="36" y="106" width="6" height="4" rx="1"/><rect x="52" y="106" width="6" height="4" rx="1"/><rect x="68" y="106" width="6" height="4" rx="1"/><rect x="84" y="106" width="6" height="4" rx="1"/><rect x="100" y="106" width="6" height="4" rx="1"/><rect x="116" y="106" width="6" height="4" rx="1"/><rect x="132" y="106" width="6" height="4" rx="1"/><rect x="148" y="106" width="6" height="4" rx="1"/></g><text x="100" y="82" text-anchor="middle" fill="#ffe9c2" font-size="11" font-family="monospace" letter-spacing="3">36A · EXP</text></svg>`
    },
    {
      id: 16, title: '星图坐标 · 23.02°N', tag: 'ATLAS · 16', stamp: 'STAR\nMAP', c1: '#1d2238', c2: '#0b0d18', glow: 'rgba(182,194,255,0.22)',
      quote: '从东莞的一盏台灯出发，把每一个好奇的坐标连成自己的星图。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><circle cx="100" cy="78" r="48" fill="none" stroke="rgba(210,220,255,0.22)" stroke-width="0.9"/><ellipse cx="100" cy="78" rx="48" ry="18" fill="none" stroke="rgba(210,220,255,0.26)" stroke-width="0.9" transform="rotate(-18 100 78)"/><polyline points="58,92 84,64 108,74 134,48 148,86" fill="none" stroke="rgba(246,218,154,0.68)" stroke-width="1.2"/><circle cx="58" cy="92" r="2.2" fill="#fff2cf"/><circle cx="84" cy="64" r="2.8" fill="#fff2cf"/><circle cx="108" cy="74" r="2" fill="#fff2cf"/><circle cx="134" cy="48" r="3" fill="#f5cc78"/><circle cx="148" cy="86" r="2.2" fill="#fff2cf"/></svg>`
    },
    {
      id: 17, title: '烫金典藏 · 门没锁', tag: 'FOIL · NO.17', stamp: 'GOLD\nED.I', c1: '#1e1914', c2: '#0b0907', glow: 'rgba(242,202,116,0.34)', rare: true,
      quote: '屋里的灯一直为你留着。推开门，书桌、相框和代码都随你翻阅。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><rect x="44" y="26" width="112" height="104" rx="2" fill="none" stroke="rgba(232,190,104,0.35)" stroke-width="1"/><path d="M72,122V62a28,28 0 0 1 56,0v60z" fill="rgba(232,190,104,0.12)" stroke="#e8be68" stroke-width="1.8"/><path d="M80,118V63a20,20 0 0 1 40,0v55z" fill="none" stroke="rgba(232,190,104,0.52)" stroke-width="1"/><circle cx="100" cy="62" r="4" fill="#f6d88e"/><line x1="100" y1="36" x2="100" y2="48" stroke="#e8be68" stroke-width="1.2"/><line x1="62" y1="122" x2="138" y2="122" stroke="#e8be68" stroke-width="1.4"/></svg>`
    },
    {
      id: 18, title: '烫金典藏 · 灵感永动机', tag: 'FOIL · NO.18', stamp: 'GOLD\nED.II', c1: '#132620', c2: '#07100d', glow: 'rgba(238,198,108,0.32)', rare: true,
      quote: '保持好奇，继续折腾。真正厉害的东西，永远诞生在下一次动手里。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><circle cx="100" cy="76" r="44" fill="none" stroke="rgba(234,194,106,0.55)" stroke-width="1.3"/><circle cx="100" cy="76" r="32" fill="none" stroke="rgba(234,194,106,0.35)" stroke-width="1" stroke-dasharray="2 3"/><polygon points="100,36 108,68 140,76 108,84 100,116 92,84 60,76 92,68" fill="rgba(234,194,106,0.18)" stroke="#f0ca74" stroke-width="1.4"/><circle cx="100" cy="76" r="6" fill="#f6d88e"/></svg>`
    },
    /* --- 风格 A：瑞士国际主义 / 包豪斯平面海报风 --- */
    {
      id: 19, title: '瑞士网格 · 0929', tag: 'SWISS · 19', stamp: 'GRID\nCH', c1: '#f4f0e6', c2: '#ebe5d8', glow: 'rgba(255,255,255,0.4)', light: true, style: 'swiss',
      quote: '克制的网格、准确的留白与一块克莱因红，秩序本身就是美感。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><rect x="0" y="0" width="200" height="190" fill="#f3efe4"/><circle cx="136" cy="64" r="44" fill="#d93829"/><rect x="18" y="34" width="66" height="16" fill="#181715"/><rect x="18" y="56" width="44" height="6" fill="#181715"/><line x1="0" y1="112" x2="200" y2="112" stroke="#181715" stroke-width="1.5"/><line x1="92" y1="0" x2="92" y2="112" stroke="#181715" stroke-width="1"/><text x="20" y="102" fill="#181715" font-size="30" font-family="Helvetica, Arial, sans-serif" font-weight="900" letter-spacing="-1">0929</text></svg>`
    },
    {
      id: 20, title: '包豪斯 · 代码几何', tag: 'BAUHAUS · 20', stamp: 'DE\n1919', c1: '#f2ece0', c2: '#e7dfd0', glow: 'rgba(255,255,255,0.35)', light: true, style: 'swiss',
      quote: '形式追随功能——无论是一栋建筑，还是一段干净利落的函数。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><rect x="0" y="0" width="200" height="190" fill="#f2ece0"/><polygon points="24,116 86,28 148,116" fill="#1e4d8c"/><circle cx="136" cy="54" r="24" fill="#e0a426"/><rect x="24" y="96" width="54" height="20" fill="#c9362b"/><line x1="16" y1="116" x2="184" y2="116" stroke="#181715" stroke-width="2.2"/><circle cx="86" cy="78" r="7" fill="#f2ece0"/></svg>`
    },
    /* --- 风格 B：浮世绘 / 昭和复古版画风 --- */
    {
      id: 21, title: '浮世绘 · 深夜代码浪', tag: 'UKIYO · 21', stamp: '版画\n浮世', c1: '#efe4cc', c2: '#e1d1b0', glow: 'rgba(255,244,218,0.45)', light: true, style: 'ukiyo',
      quote: '在信息的浪头里冲浪，顺手把惊涛骇浪刻成一幅安静的版画。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><circle cx="144" cy="54" r="22" fill="#c93c28"/><path d="M0,118 Q36,68 78,86 Q104,98 122,74 Q148,104 200,90 L200,190 L0,190 Z" fill="#1f4166"/><path d="M0,124 Q42,88 86,104 Q124,116 156,96 Q178,108 200,102 L200,190 L0,190 Z" fill="#2d5b88"/><path d="M22,94 Q46,74 74,86" fill="none" stroke="#f6eedc" stroke-width="2.5" stroke-linecap="round"/><path d="M108,86 Q124,72 142,88" fill="none" stroke="#f6eedc" stroke-width="2" stroke-linecap="round"/><rect x="20" y="34" width="16" height="22" rx="1" fill="#c93c28"/><text x="28" y="49" text-anchor="middle" fill="#f8f1e0" font-size="11" font-family="serif" font-weight="700">粤</text></svg>`
    },
    {
      id: 22, title: '昭和喫茶 · 落日电车', tag: 'SHOWA · 22', stamp: '昭和\n喫茶', c1: '#f0dfbe', c2: '#d9b584', glow: 'rgba(255,220,165,0.4)', light: true, style: 'ukiyo',
      quote: '黄昏的高架电车驶过窗口，像极了老动画里慢半拍的夏天。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><rect x="0" y="0" width="200" height="86" fill="#5e8c87"/><circle cx="100" cy="82" r="34" fill="#df6a3c"/><rect x="0" y="86" width="200" height="20" fill="#2a353b"/><g fill="#f6d68e"><rect x="16" y="90" width="18" height="9" rx="1"/><rect x="40" y="90" width="18" height="9" rx="1"/><rect x="64" y="90" width="18" height="9" rx="1"/><rect x="96" y="90" width="18" height="9" rx="1"/><rect x="120" y="90" width="18" height="9" rx="1"/><rect x="144" y="90" width="18" height="9" rx="1"/><rect x="168" y="90" width="18" height="9" rx="1"/></g><line x1="0" y1="108" x2="200" y2="108" stroke="#1e2428" stroke-width="3"/><line x1="0" y1="54" x2="200" y2="62" stroke="rgba(26,34,38,0.35)" stroke-width="0.9"/></svg>`
    },
    /* --- 风格 C：像素艺术 / 8-Bit 掌机游戏风 --- */
    {
      id: 23, title: '8-BIT · 掌机书房', tag: 'GAMEBOY · 23', stamp: 'LVL\n99', c1: '#9bbc0f', c2: '#8bac0f', glow: 'rgba(180,214,36,0.3)', light: true, style: 'pixel',
      quote: '如果把人生做成一台 8-Bit 掌机，这间书房就是我的存档点。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges"><rect x="24" y="34" width="152" height="82" fill="#8bac0f" stroke="#0f380f" stroke-width="4"/><rect x="44" y="54" width="44" height="32" fill="#306230"/><rect x="48" y="58" width="36" height="24" fill="#9bbc0f"/><rect x="52" y="64" width="14" height="4" fill="#0f380f"/><rect x="52" y="72" width="24" height="4" fill="#0f380f"/><rect x="36" y="90" width="128" height="8" fill="#0f380f"/><rect x="118" y="66" width="24" height="24" fill="#0f380f"/><rect x="118" y="60" width="6" height="6" fill="#0f380f"/><rect x="136" y="60" width="6" height="6" fill="#0f380f"/><rect x="122" y="72" width="4" height="4" fill="#9bbc0f"/><rect x="134" y="72" width="4" height="4" fill="#9bbc0f"/><rect x="142" y="78" width="10" height="4" fill="#0f380f"/></svg>`
    },
    {
      id: 24, title: '像素落日 · 80s 霓虹', tag: 'SYNTH · 24', stamp: '8-BIT\n1984', c1: '#23103a', c2: '#0f061d', glow: 'rgba(255,78,162,0.35)', style: 'pixel',
      quote: '落日被切成一条条霓虹像素，合成器响起，世界变成 60fps。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges"><rect x="70" y="32" width="60" height="10" fill="#ffd166"/><rect x="62" y="44" width="76" height="10" fill="#ff9f43"/><rect x="58" y="56" width="84" height="8" fill="#ff6b6b"/><rect x="62" y="68" width="76" height="7" fill="#ee5286"/><rect x="70" y="79" width="60" height="6" fill="#c4459c"/><polygon points="0,112 42,74 78,112 118,82 158,112 200,78 200,112" fill="#180a2b" stroke="#4cc9f0" stroke-width="2"/><g stroke="#f72585" stroke-width="1" opacity="0.65"><line x1="0" y1="114" x2="200" y2="114"/><line x1="0" y1="126" x2="200" y2="126"/><line x1="100" y1="112" x2="20" y2="190"/><line x1="100" y1="112" x2="180" y2="190"/></g></svg>`
    },
    /* --- 风格 D：实体纸品 / 登机牌 & 图书馆借书卡 --- */
    {
      id: 25, title: '书房登机牌 · CQ-0929', tag: 'BOARDING · 25', stamp: 'GATE\n03D', c1: '#f7f3ea', c2: '#ede6d8', glow: 'rgba(255,255,255,0.4)', light: true, style: 'ticket',
      quote: '登机口已开放，目的地：一间装满奇思妙想的 3D 立体书房。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><rect x="14" y="28" width="172" height="88" rx="6" fill="#fffdf7" stroke="rgba(26,58,108,0.28)" stroke-width="1.2"/><rect x="14" y="28" width="172" height="22" rx="6" fill="#1b437a"/><text x="24" y="42" fill="#fff8ec" font-size="8.5" font-family="monospace" letter-spacing="1.5">BOARDING PASS · CQ0929</text><text x="24" y="74" fill="#1b1815" font-size="18" font-family="monospace" font-weight="700">DGG</text><text x="86" y="72" fill="#b8621b" font-size="13" font-family="monospace">✈</text><text x="116" y="74" fill="#1b1815" font-size="18" font-family="monospace" font-weight="700">3D</text><line x1="24" y1="84" x2="176" y2="84" stroke="rgba(27,24,21,0.16)" stroke-dasharray="3 2"/><g fill="#1b1815"><rect x="24" y="91" width="3" height="16"/><rect x="30" y="91" width="1.5" height="16"/><rect x="34" y="91" width="4" height="16"/><rect x="41" y="91" width="2" height="16"/><rect x="46" y="91" width="3" height="16"/><rect x="52" y="91" width="1.5" height="16"/><rect x="57" y="91" width="4" height="16"/><rect x="64" y="91" width="2" height="16"/><rect x="69" y="91" width="3" height="16"/><rect x="75" y="91" width="1.5" height="16"/><rect x="80" y="91" width="3" height="16"/></g><text x="174" y="103" text-anchor="end" fill="#1b437a" font-size="8.5" font-family="monospace" font-weight="700">SEAT 01A</text></svg>`
    },
    {
      id: 26, title: '旧图书馆借书卡', tag: 'LIBRARY · 26', stamp: 'DUE\n2026', c1: '#f5ecd9', c2: '#e9dcc0', glow: 'rgba(255,250,235,0.4)', light: true, style: 'ticket',
      quote: '每一行读过的代码与翻皱的书页，都在这张借书卡上盖了红章。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><line x1="16" y1="42" x2="184" y2="42" stroke="#c84b31" stroke-width="1.4"/><line x1="16" y1="45" x2="184" y2="45" stroke="#c84b31" stroke-width="0.6"/><g stroke="rgba(56,102,148,0.28)" stroke-width="0.9"><line x1="16" y1="62" x2="184" y2="62"/><line x1="16" y1="78" x2="184" y2="78"/><line x1="16" y1="94" x2="184" y2="94"/><line x1="16" y1="110" x2="184" y2="110"/><line x1="78" y1="45" x2="78" y2="114"/></g><text x="22" y="57" fill="#463d34" font-size="7.5" font-family="monospace">2026.03.14</text><text x="86" y="57" fill="#463d34" font-size="7.5" font-family="monospace">CHENQIYUE</text><text x="22" y="73" fill="#463d34" font-size="7.5" font-family="monospace">2026.09.29</text><text x="86" y="73" fill="#463d34" font-size="7.5" font-family="monospace">VISITOR #340+</text><g transform="rotate(-11 132 88)"><rect x="96" y="74" width="76" height="24" rx="2" fill="none" stroke="#c43b2b" stroke-width="1.6" opacity="0.82"/><text x="134" y="89" text-anchor="middle" fill="#c43b2b" font-size="8.5" font-family="monospace" font-weight="700" opacity="0.85">CHECKED OUT</text></g></svg>`
    },
    /* --- 风格 E：赛博终端 / 故障艺术风 --- */
    {
      id: 27, title: '绿色终端 · ROOT', tag: 'TERM · 27', stamp: 'BASH\nTTY1', c1: '#0a1610', c2: '#040a07', glow: 'rgba(32,255,148,0.2)', style: 'cyber',
      quote: '$ whoami → 一个半夜还在跟终端对话的软件工程学生。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><rect x="20" y="34" width="160" height="82" rx="4" fill="rgba(0,255,136,0.05)" stroke="rgba(0,255,136,0.45)" stroke-width="1.2"/><line x1="20" y1="48" x2="180" y2="48" stroke="rgba(0,255,136,0.3)" stroke-width="1"/><circle cx="30" cy="41" r="2.2" fill="#00ff88"/><circle cx="38" cy="41" r="2.2" fill="rgba(0,255,136,0.45)"/><text x="28" y="64" fill="#00ff88" font-size="8.5" font-family="monospace">$ ssh study@23.02N</text><text x="28" y="78" fill="rgba(0,255,136,0.78)" font-size="8" font-family="monospace">&gt; lights: ON (warm)</text><text x="28" y="92" fill="rgba(0,255,136,0.78)" font-size="8" font-family="monospace">&gt; status: 0 errors</text><text x="28" y="106" fill="#00ff88" font-size="8.5" font-family="monospace">$ _</text><rect x="38" y="98" width="6" height="9" fill="#00ff88" opacity="0.85"/></svg>`
    },
    {
      id: 28, title: '霓虹脉冲 · 信号过载', tag: 'GLITCH · 28', stamp: 'SYNC\n240HZ', c1: '#12131f', c2: '#07070c', glow: 'rgba(0,240,255,0.22)', style: 'cyber',
      quote: '偶尔跳出常规轨道，在青色与洋红的错位里找一点新鲜感。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><text x="103" y="78" text-anchor="middle" fill="#ff2a85" font-size="30" font-family="monospace" font-weight="900" opacity="0.82">060929</text><text x="97" y="75" text-anchor="middle" fill="#00f0ff" font-size="30" font-family="monospace" font-weight="900" opacity="0.85">060929</text><text x="100" y="76" text-anchor="middle" fill="#ffffff" font-size="30" font-family="monospace" font-weight="900">060929</text><rect x="26" y="66" width="148" height="3" fill="#00f0ff" opacity="0.45"/><g fill="#00f0ff" opacity="0.72"><rect x="44" y="94" width="6" height="16"/><rect x="54" y="88" width="6" height="22"/><rect x="64" y="98" width="6" height="12"/><rect x="74" y="84" width="6" height="26"/><rect x="84" y="92" width="6" height="18"/><rect x="94" y="86" width="6" height="24" fill="#ff2a85"/><rect x="104" y="96" width="6" height="14" fill="#ff2a85"/><rect x="114" y="88" width="6" height="22" fill="#ff2a85"/><rect x="124" y="92" width="6" height="18"/><rect x="134" y="84" width="6" height="26"/><rect x="144" y="95" width="6" height="15"/></g></svg>`
    },
    /* --- 风格 F：水彩印象派晚霞 & 全息虹彩典藏 --- */
    {
      id: 29, title: '水彩黄昏 · 东莞晚霞', tag: 'WATERCOLOR · 29', stamp: 'DUSK\n18:45', c1: '#3d3054', c2: '#23182e', glow: 'rgba(255,168,142,0.45)', style: 'paint',
      quote: '下课回宿舍的路上抬头看了一眼天，粉橘和暮紫刚好晕成一幅水彩。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><defs><filter id="wc29"><feGaussianBlur stdDeviation="12"/></filter></defs><g filter="url(#wc29)"><circle cx="52" cy="56" r="52" fill="#ff9e80" opacity="0.82"/><circle cx="142" cy="48" r="56" fill="#c77dff" opacity="0.75"/><circle cx="104" cy="96" r="54" fill="#ff6f91" opacity="0.78"/><circle cx="38" cy="112" r="44" fill="#ffc75f" opacity="0.65"/><circle cx="164" cy="110" r="48" fill="#5e60ce" opacity="0.72"/></g><path d="M0,118 Q56,108 112,116 T200,112" fill="none" stroke="rgba(255,248,240,0.62)" stroke-width="1.2"/></svg>`
    },
    {
      id: 30, title: '全息典藏 · 虹彩书房', tag: 'HOLO · NO.30', stamp: 'PRISM\nSSR', c1: '#23203a', c2: '#111626', glow: 'rgba(180,224,255,0.38)', rare: true, holo: true,
      quote: '万花筒般折射出所有可能——恭喜你抽中全库最稀有的虹彩典藏版。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="hl30" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#a0e9ff"/><stop offset="35%" stop-color="#d8b4fe"/><stop offset="70%" stop-color="#fbcfe8"/><stop offset="100%" stop-color="#fde68a"/></linearGradient></defs><polygon points="100,26 154,78 100,130 46,78" fill="url(#hl30)" fill-opacity="0.22" stroke="url(#hl30)" stroke-width="1.8"/><polygon points="100,42 138,78 100,114 62,78" fill="none" stroke="url(#hl30)" stroke-width="1.2" opacity="0.85"/><line x1="100" y1="26" x2="100" y2="130" stroke="url(#hl30)" stroke-width="0.9" opacity="0.65"/><line x1="46" y1="78" x2="154" y2="78" stroke="url(#hl30)" stroke-width="0.9" opacity="0.65"/><circle cx="100" cy="78" r="7" fill="url(#hl30)"/></svg>`
    },
    /* --- 风格 G：中国传统水墨山水 / 宣纸朱印风 --- */
    {
      id: 31, title: '水墨远山 · 留白', tag: 'INK · 31', stamp: '水墨\n宣纸', c1: '#f5efe2', c2: '#e8dec9', glow: 'rgba(255,252,244,0.5)', light: true, style: 'ink',
      quote: '代码和国画一样，最难写好的往往不是浓墨重彩，而是恰到好处的留白。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><defs><filter id="ink31"><feGaussianBlur stdDeviation="2.5"/></filter></defs><path d="M0,108 Q38,56 76,84 Q118,44 162,78 Q184,64 200,74 L200,140 L0,140 Z" fill="rgba(48,54,58,0.22)" filter="url(#ink31)"/><path d="M0,118 Q52,72 104,96 Q146,66 200,98 L200,150 L0,150 Z" fill="rgba(28,32,35,0.48)"/><path d="M0,126 Q64,104 128,118 Q166,108 200,116 L200,160 L0,160 Z" fill="rgba(20,22,24,0.72)"/><circle cx="152" cy="40" r="11" fill="rgba(210,196,172,0.55)"/><rect x="22" y="34" width="14" height="24" rx="1" fill="#b83227"/><text x="29" y="45" text-anchor="middle" fill="#f7f1e3" font-size="8" font-family="serif">书</text><text x="29" y="54" text-anchor="middle" fill="#f7f1e3" font-size="8" font-family="serif">房</text></svg>`
    },
    {
      id: 32, title: '宣纸竹影 · 听风', tag: 'BAMBOO · 32', stamp: '清风\n竹影', c1: '#f4efe3', c2: '#e6decb', glow: 'rgba(255,252,244,0.5)', light: true, style: 'ink',
      quote: '窗外风吹过几竿清竹，桌面上的架构也跟着静了下来。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><g stroke="#2a302b" stroke-linecap="round"><line x1="68" y1="126" x2="78" y2="26" stroke-width="2.6" opacity="0.72"/><line x1="118" y1="126" x2="108" y2="34" stroke-width="1.8" opacity="0.42"/></g><g fill="#262d27" opacity="0.78"><path d="M76,54 Q98,42 114,48 Q94,58 76,54 Z"/><path d="M74,72 Q52,60 36,68 Q56,78 74,72 Z"/><path d="M78,42 Q94,26 108,28 Q94,42 78,42 Z"/><path d="M112,68 Q134,56 150,64 Q130,74 112,68 Z" opacity="0.5"/></g><circle cx="154" cy="42" r="8" fill="#b83227" opacity="0.88"/><text x="154" y="45" text-anchor="middle" fill="#f6efe0" font-size="8" font-family="serif">静</text></svg>`
    },
    /* --- 风格 H：彩绘玻璃 / 哥特玫瑰窗风 --- */
    {
      id: 33, title: '玫瑰花窗 · 光之教堂', tag: 'GLASS · 33', stamp: 'ROSE\nGLASS', c1: '#151926', c2: '#090b12', glow: 'rgba(240,180,90,0.28)', style: 'glass',
      quote: '把每一束光切成宝石的颜色，代码也可以像教堂花窗一样对称迷人。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><g stroke="#0b0c10" stroke-width="2.2"><circle cx="100" cy="76" r="46" fill="#1d3557"/><polygon points="100,30 116,60 146,76 116,92 100,122 84,92 54,76 84,60" fill="#e63946"/><polygon points="68,44 100,56 132,44 120,76 132,108 100,96 68,108 80,76" fill="#f4a261" opacity="0.9"/><circle cx="100" cy="76" r="18" fill="#2a9d8f"/><circle cx="100" cy="76" r="8" fill="#ffe599"/></g></svg>`
    },
    {
      id: 34, title: '几何彩玻 · 棱镜窗', tag: 'MOSAIC · 34', stamp: 'PRISM\nDECO', c1: '#1b1d24', c2: '#0e1015', glow: 'rgba(130,200,240,0.2)', style: 'glass',
      quote: '红黄蓝绿被黑铅框牢牢锁在画幅里，阳光一照就活了过来。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><g stroke="#111216" stroke-width="2.5"><polygon points="18,28 100,28 64,74 18,74" fill="#2b59c3"/><polygon points="100,28 182,28 182,74 136,74" fill="#d64045"/><polygon points="100,28 136,74 100,118 64,74" fill="#f4b942"/><polygon points="18,74 64,74 100,118 18,118" fill="#2a9d8f"/><polygon points="136,74 182,74 182,118 100,118" fill="#5e548e"/></g></svg>`
    },
    /* --- 风格 I：波普艺术 / 复古美漫网点风 --- */
    {
      id: 35, title: '波普漫画 · SHIP IT!', tag: 'POP · 35', stamp: 'POW!\nCOMIC', c1: '#ffdf2b', c2: '#f5be0b', glow: 'rgba(255,255,200,0.4)', light: true, style: 'pop',
      quote: '灵感炸裂的那一秒不要犹豫，先敲出来跑通再说——SHIP IT!',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><polygon points="100,18 116,46 150,30 136,62 174,66 142,88 164,116 126,108 112,132 94,106 60,124 72,92 32,84 64,66 44,36 82,48" fill="#ff3b5c" stroke="#141414" stroke-width="2.5" stroke-linejoin="round"/><polygon points="100,32 112,52 138,42 126,64 154,70 130,84 144,104 118,98 106,116 94,96 70,108 80,86 52,80 76,66 64,46 88,54" fill="#ffffff" stroke="#141414" stroke-width="2"/><text x="102" y="81" text-anchor="middle" fill="#141414" font-size="14" font-family="Impact, Arial Black, sans-serif" letter-spacing="1" transform="rotate(-7 102 78)">SHIP IT!</text></svg>`
    },
    {
      id: 36, title: '安迪波普 · 四色镜头', tag: 'WARHOL · 36', stamp: 'POP\n4-CLR', c1: '#ffe866', c2: '#ffd43b', glow: 'rgba(255,255,220,0.3)', light: true, style: 'pop',
      quote: '把同一台拍立得印成四种高饱和撞色，致敬工厂时代的波普精神。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><rect x="26" y="28" width="74" height="48" fill="#00d2ff" stroke="#141414" stroke-width="2"/><rect x="100" y="28" width="74" height="48" fill="#ff4d94" stroke="#141414" stroke-width="2"/><rect x="26" y="76" width="74" height="48" fill="#a8e61d" stroke="#141414" stroke-width="2"/><rect x="100" y="76" width="74" height="48" fill="#ff7b29" stroke="#141414" stroke-width="2"/><circle cx="63" cy="52" r="14" fill="#ff4d94" stroke="#141414" stroke-width="2"/><circle cx="137" cy="52" r="14" fill="#ffe866" stroke="#141414" stroke-width="2"/><circle cx="63" cy="100" r="14" fill="#141414" stroke="#ffffff" stroke-width="2"/><circle cx="137" cy="100" r="14" fill="#00d2ff" stroke="#141414" stroke-width="2"/></svg>`
    },
    /* --- 风格 J：等高线地形图 / 航海海图测绘风 --- */
    {
      id: 37, title: '等高线 · 灵感海拔', tag: 'TOPO · 37', stamp: '929M\nPEAK', c1: '#1e3226', c2: '#0f1b14', glow: 'rgba(154,212,168,0.2)', style: 'topo',
      quote: '每一条闭合的等高线，都是从山脚慢慢爬到 1.0 版本的脚印。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="rgba(232,226,200,0.45)" stroke-width="1.1"><path d="M18,96 C26,44 82,22 138,34 C182,44 190,94 156,118 C118,144 12,138 18,96 Z"/><path d="M36,92 C42,54 88,36 128,46 C164,54 168,90 142,108 C112,128 32,124 36,92 Z"/><path d="M56,88 C62,64 94,52 120,58 C144,64 146,86 128,98 C108,112 52,108 56,88 Z"/><path d="M78,82 C82,70 100,66 112,70 C122,74 122,84 114,90 C102,96 76,92 78,82 Z"/></g><polygon points="100,74 105,83 95,83" fill="#f3cf8a"/><text x="108" y="83" fill="#f3cf8a" font-size="8" font-family="monospace">929M</text></svg>`
    },
    {
      id: 38, title: '航海海图 · 经纬航线', tag: 'NAUTICAL · 38', stamp: 'N·E\nCHART', c1: '#efe4cf', c2: '#dfd0b4', glow: 'rgba(255,250,238,0.45)', light: true, style: 'ticket',
      quote: '顺着经纬线去探索未知的技术海域，罗盘永远指向好奇心。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><g stroke="rgba(34,64,92,0.2)" stroke-width="0.8"><line x1="100" y1="16" x2="100" y2="128"/><line x1="20" y1="74" x2="180" y2="74"/><line x1="42" y1="30" x2="158" y2="118"/><line x1="158" y1="30" x2="42" y2="118"/></g><circle cx="100" cy="74" r="34" fill="none" stroke="#22405c" stroke-width="1.2"/><polygon points="100,36 107,67 138,74 107,81 100,112 93,81 62,74 93,67" fill="rgba(34,64,92,0.18)" stroke="#22405c" stroke-width="1.2"/><path d="M24,106 Q72,88 118,54 T176,42" fill="none" stroke="#b83b27" stroke-width="1.5" stroke-dasharray="4 3"/><circle cx="176" cy="42" r="3" fill="#b83b27"/></svg>`
    },
    /* --- 风格 K：复古磁带 / 随身听标签风 --- */
    {
      id: 39, title: 'C-90 磁带 · SIDE A', tag: 'TAPE · 39', stamp: 'C-90\nSIDE A', c1: '#2b241f', c2: '#14110f', glow: 'rgba(244,148,68,0.28)', style: 'tape',
      quote: '把 2026 年的深夜歌单录进这盘 C-90，A 面写代码，B 面发呆。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><rect x="22" y="34" width="156" height="86" rx="8" fill="#1e1a17" stroke="rgba(255,240,218,0.5)" stroke-width="1.5"/><rect x="30" y="42" width="140" height="22" rx="2" fill="#f5ead6"/><rect x="30" y="56" width="140" height="4" fill="#e86a2c"/><rect x="30" y="60" width="140" height="4" fill="#2c7a7b"/><text x="38" y="53" fill="#1e1a17" font-size="8.5" font-family="monospace" font-weight="700">STUDY MIX · 90 MIN</text><rect x="52" y="72" width="96" height="26" rx="4" fill="#0d0b0a" stroke="rgba(255,240,218,0.35)" stroke-width="1"/><circle cx="74" cy="85" r="9" fill="none" stroke="#f5ead6" stroke-width="2" stroke-dasharray="4 2"/><circle cx="126" cy="85" r="9" fill="none" stroke="#f5ead6" stroke-width="2" stroke-dasharray="4 2"/><line x1="83" y1="85" x2="117" y2="85" stroke="#e86a2c" stroke-width="1.5"/></svg>`
    },
    {
      id: 40, title: '深夜电台 · VU 电平表', tag: 'FM · 40', stamp: '101.7\nMHZ', c1: '#1a1816', c2: '#0b0a09', glow: 'rgba(245,180,72,0.3)', style: 'tape',
      quote: '指针在 -3dB 附近轻轻摆动，这是书房夜晚最舒服的背景音量。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><rect x="26" y="38" width="148" height="74" rx="6" fill="#2b2216" stroke="#d8a24a" stroke-width="1.5"/><path d="M46,96 A58,58 0 0 1 154,96" fill="none" stroke="#f5d284" stroke-width="1.4"/><path d="M124,60 A58,58 0 0 1 154,96" fill="none" stroke="#e04f3e" stroke-width="3"/><line x1="100" y1="104" x2="128" y2="58" stroke="#ff5e4d" stroke-width="2" stroke-linecap="round"/><circle cx="100" cy="104" r="4" fill="#d8a24a"/><text x="100" y="88" text-anchor="middle" fill="#f5d284" font-size="11" font-family="monospace" font-weight="700">VU</text></svg>`
    },
    /* --- 风格 L：植物标本 / 博物学铜版画风 --- */
    {
      id: 41, title: '银杏标本 · 书签压花', tag: 'HERBARIUM · 41', stamp: 'NO.41\nFLORA', c1: '#f5efe1', c2: '#e9dec6', glow: 'rgba(255,250,238,0.5)', light: true, style: 'botanic',
      quote: '把一片秋天夹进算法书里，来年翻开时还留着淡淡的阳光味。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><path d="M100,116 Q100,92 100,82" fill="none" stroke="#7d6428" stroke-width="2"/><path d="M100,84 C72,78 52,58 64,42 C76,34 94,42 100,56 C106,42 124,34 136,42 C148,58 128,78 100,84 Z" fill="rgba(224,174,56,0.72)" stroke="#8a6820" stroke-width="1.2"/><line x1="100" y1="82" x2="82" y2="48" stroke="rgba(138,104,32,0.45)" stroke-width="0.9"/><line x1="100" y1="82" x2="118" y2="48" stroke="rgba(138,104,32,0.45)" stroke-width="0.9"/><rect x="78" y="92" width="44" height="11" fill="rgba(255,250,234,0.75)" stroke="rgba(120,100,70,0.28)" transform="rotate(-8 100 98)"/><text x="100" y="122" text-anchor="middle" fill="#6e5a3e" font-size="7.5" font-family="Georgia, serif" font-style="italic">Ginkgo biloba · Study Herbarium</text></svg>`
    },
    {
      id: 42, title: '蕨类图鉴 · 博物志', tag: 'FLORA · 42', stamp: 'PLATE\nXLII', c1: '#f2f0e6', c2: '#e2dfd0', glow: 'rgba(255,255,248,0.45)', light: true, style: 'botanic',
      quote: '自然界本身就是最优雅的分形递归算法，一片蕨叶里藏着整片森林。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><path d="M100,124 Q96,76 104,28" fill="none" stroke="#2d5a43" stroke-width="1.8"/><g fill="rgba(45,90,67,0.78)"><ellipse cx="86" cy="102" rx="16" ry="4.5" transform="rotate(-18 86 102)"/><ellipse cx="114" cy="100" rx="16" ry="4.5" transform="rotate(18 114 100)"/><ellipse cx="84" cy="84" rx="19" ry="4.5" transform="rotate(-16 84 84)"/><ellipse cx="116" cy="82" rx="19" ry="4.5" transform="rotate(16 116 82)"/><ellipse cx="86" cy="66" rx="16" ry="4" transform="rotate(-16 86 66)"/><ellipse cx="114" cy="64" rx="16" ry="4" transform="rotate(16 114 64)"/><ellipse cx="90" cy="49" rx="12" ry="3.5" transform="rotate(-16 90 49)"/><ellipse cx="112" cy="47" rx="12" ry="3.5" transform="rotate(16 112 47)"/><ellipse cx="102" cy="34" rx="7" ry="3"/></g></svg>`
    },
    /* --- 风格 M：1984 麦金塔 / 1-Bit 像素桌面风 --- */
    {
      id: 43, title: '1984 桌面 · HELLO', tag: 'MAC84 · 43', stamp: '1-BIT\n1984', c1: '#e4e4e4', c2: '#d2d2d2', glow: 'rgba(255,255,255,0.4)', light: true, style: 'mac84',
      quote: '只需要黑与白两个色值，就能造出一台让人爱不释手的个人电脑。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges"><rect x="26" y="32" width="148" height="86" fill="#ffffff" stroke="#111111" stroke-width="2"/><rect x="28" y="34" width="144" height="14" fill="#ffffff"/><line x1="28" y1="37" x2="172" y2="37" stroke="#111111" stroke-width="1"/><line x1="28" y1="41" x2="172" y2="41" stroke="#111111" stroke-width="1"/><line x1="28" y1="45" x2="172" y2="45" stroke="#111111" stroke-width="1"/><rect x="34" y="36" width="10" height="10" fill="#ffffff" stroke="#111111" stroke-width="1.5"/><rect x="66" y="35" width="68" height="12" fill="#ffffff"/><text x="100" y="44" text-anchor="middle" fill="#111111" font-size="8.5" font-family="monospace" font-weight="700">Study OS</text><line x1="26" y1="49" x2="174" y2="49" stroke="#111111" stroke-width="1.5"/><text x="100" y="78" text-anchor="middle" fill="#111111" font-size="11" font-family="monospace" font-weight="700">Hello, Visitor!</text><rect x="74" y="90" width="52" height="18" rx="3" fill="#ffffff" stroke="#111111" stroke-width="2"/><text x="100" y="102" text-anchor="middle" fill="#111111" font-size="8.5" font-family="monospace" font-weight="700">OK</text></svg>`
    },
    {
      id: 44, title: '软盘存档 · 1.44MB', tag: 'FLOPPY · 44', stamp: '3.5"\nDISK', c1: '#e6e8ec', c2: '#cfd4dc', glow: 'rgba(255,255,255,0.4)', light: true, style: 'mac84',
      quote: '以前 1.44MB 就能装下整个世界，如今我们依然怀念那种轻巧克制。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges"><polygon points="56,30 134,30 144,40 144,116 56,116" fill="#22262e" stroke="#111111" stroke-width="2"/><rect x="74" y="30" width="46" height="32" fill="#d8dde4" stroke="#111111" stroke-width="1.5"/><rect x="104" y="35" width="10" height="20" fill="#22262e"/><rect x="68" y="70" width="64" height="40" fill="#faf6ec" stroke="#111111" stroke-width="1.2"/><line x1="74" y1="84" x2="126" y2="84" stroke="#c84b31" stroke-width="1.5"/><line x1="74" y1="96" x2="126" y2="96" stroke="#999999" stroke-width="1"/><text x="100" y="81" text-anchor="middle" fill="#181818" font-size="7.5" font-family="monospace" font-weight="700">STUDY_2026</text></svg>`
    },
    /* --- 风格 N：装饰艺术 / 盖茨比黑金几何风 --- */
    {
      id: 45, title: '装饰艺术 · 黄金年代', tag: 'DECO · 45', stamp: '1920s\nDECO', c1: '#171412', c2: '#090807', glow: 'rgba(232,188,96,0.28)', style: 'deco',
      quote: '对称的几何金线与放射状日光，把黑夜雕琢出歌剧院般的仪式感。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><g stroke="#d9b15f" fill="none"><path d="M24,118 A76,76 0 0 1 176,118" stroke-width="1.4"/><path d="M44,118 A56,56 0 0 1 156,118" stroke-width="1.1"/><path d="M66,118 A34,34 0 0 1 134,118" stroke-width="1.1"/><line x1="100" y1="118" x2="100" y2="28" stroke-width="1.3"/><line x1="100" y1="118" x2="46" y2="44" stroke-width="1"/><line x1="100" y1="118" x2="154" y2="44" stroke-width="1"/><line x1="100" y1="118" x2="26" y2="78" stroke-width="1"/><line x1="100" y1="118" x2="174" y2="78" stroke-width="1"/><polygon points="100,48 112,72 100,96 88,72" fill="rgba(217,177,95,0.2)" stroke-width="1.3"/></g></svg>`
    },
    {
      id: 46, title: '爵士夜曲 · 1929 剧院', tag: 'JAZZ · 46', stamp: 'NOCT\n1929', c1: '#141c2c', c2: '#080c14', glow: 'rgba(226,184,104,0.25)', style: 'deco',
      quote: '深夜的萨克斯与低音贝斯响起，适合给一个老项目重写最优雅的接口。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><g stroke="#e0bc70" fill="none"><rect x="34" y="28" width="132" height="92" stroke-width="1"/><rect x="44" y="38" width="112" height="82" stroke-width="1.2"/><path d="M68,120 V68 A32,32 0 0 1 132,68 V120" stroke-width="1.6"/><path d="M112,56 A14,14 0 1 1 94,74 A10,10 0 1 0 112,56 Z" fill="#e0bc70" stroke="none"/><line x1="100" y1="38" x2="100" y2="48" stroke-width="1.2"/></g></svg>`
    },
    /* --- 风格 O：Risograph 双色孔版印刷 & 黑曜银箔终极典藏 --- */
    {
      id: 47, title: '孔版印刷 · RISO 双色', tag: 'RISO · 47', stamp: '2-INK\nRISO', c1: '#f6f1e6', c2: '#ece4d4', glow: 'rgba(255,250,242,0.45)', light: true, style: 'riso',
      quote: '荧光珊瑚红与钴蓝微微错位叠印，不完美的手工套色恰是最迷人的温度。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><circle cx="84" cy="72" r="36" fill="#ff5252" opacity="0.78" style="mix-blend-mode:multiply"/><circle cx="118" cy="78" r="36" fill="#1e56d9" opacity="0.78" style="mix-blend-mode:multiply"/><rect x="52" y="96" width="96" height="14" fill="#ffb703" opacity="0.72" style="mix-blend-mode:multiply"/><text x="100" y="106" text-anchor="middle" fill="#1e1b18" font-size="8" font-family="monospace" letter-spacing="2" font-weight="700">OVERPRINT · 047</text></svg>`
    },
    {
      id: 48, title: '黑曜银箔 · 书房秘钥', tag: 'SILVER · NO.48', stamp: 'AG999\nSSR', c1: '#181c22', c2: '#090b0e', glow: 'rgba(216,228,244,0.34)', rare: true, silver: true,
      quote: '液态冷银与黑曜石的交锋——送给把这间书房翻了个底朝天的极客访客。',
      art: `<svg xmlns="http://www.w3.org/2000/svg" class="pw-art" viewBox="0 0 200 190" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="ag48" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="45%" stop-color="#9aa5b4"/><stop offset="100%" stop-color="#eef2f7"/></linearGradient></defs><circle cx="100" cy="56" r="18" fill="none" stroke="url(#ag48)" stroke-width="2"/><circle cx="100" cy="56" r="8" fill="none" stroke="url(#ag48)" stroke-width="1.2"/><line x1="100" y1="74" x2="100" y2="122" stroke="url(#ag48)" stroke-width="2.2"/><line x1="100" y1="98" x2="116" y2="98" stroke="url(#ag48)" stroke-width="2"/><line x1="100" y1="110" x2="112" y2="110" stroke="url(#ag48)" stroke-width="2"/><circle cx="100" cy="76" r="46" fill="none" stroke="url(#ag48)" stroke-width="0.9" stroke-dasharray="3 4" opacity="0.65"/></svg>`
    }
  ];


  const POSTCARD_EN = {
    1: { title: 'Afternoon Window Beam', quote: 'A single door opens into a whole room. Step inside, and sunlight falls right across the oak floor.' },
    2: { title: '2:30 AM Desk Lamp', quote: 'Most half-decent ideas start at 2:30 AM with a sudden spark and a keyboard.' },
    3: { title: 'Curiosity-Powered Bulb', quote: 'When a wild idea strikes, my first question is never "is it useful?" — it is "can I build it?"' },
    4: { title: 'Book #42 on the Shelf', quote: 'Some projects solve problems; some create them. My job is mostly building them into reality.' },
    5: { title: 'Retro Signal 060929', quote: 'Always tinkering, occasionally shipping. Late-night ramblings and lessons learned all live on the blog.' },
    6: { title: 'Study Visitor Pass', quote: 'Thanks for pushing open the door to ChenQiyue’s study. This postcard is printed only for you, right now.' },
    7: { title: 'Rainy Window White Noise', quote: 'Soft rain in the headphones, green tests in the terminal — the quietest hour for writing code.' },
    8: { title: 'Pour-Over & Compile', quote: 'Just as the coffee blooms with aroma, the bottom-left status bar flips to 0 errors.' },
    9: { title: 'Blueprint · Architecture', quote: 'Every complex system begins as three crooked lines sketched on the back of a napkin.' },
    10: { title: 'Mechanical Keycaps · Night', quote: 'Every crisp tactile click is a countdown turning an image in my head into something real.' },
    11: { title: 'Vinyl Record · Study BGM', quote: 'Drop the needle on a slow-spinning record and let a 120 BPM groove underscore the room.' },
    12: { title: 'Paper Plane · Open Source', quote: 'Fold code into a paper plane and launch it onto GitHub — it might just land on a stranger’s desk.' },
    13: { title: 'Ancient Eaves · Blender', quote: 'Computing centuries-old timber brackets inch by inch in Python and Blender — heritage meets code.' },
    14: { title: 'Vision Bridge · Eyes for AI', quote: 'Giving text-only models a pair of eyes so they can read pixels and light in a single second.' },
    15: { title: '35MM Film · Warm Grain', quote: 'Some moments do not need razor-sharp focus — a touch of warm light leak and grain feels more alive.' },
    16: { title: 'Star Chart · 23.02°N', quote: 'Starting from one desk lamp in Dongguan, connecting every curious coordinate into my own star map.' },
    17: { title: 'Gold Foil · Door Unlocked', quote: 'The light inside is always left on for you. Push the door open — desk, frames, and code are all yours to browse.' },
    18: { title: 'Gold Foil · Perpetual Spark', quote: 'Stay curious and keep tinkering. The best things are always born in the very next build.' },
    19: { title: 'Swiss Grid · 0929', quote: 'Disciplined grids, deliberate whitespace, and a bold block of Klein red — order itself is beauty.' },
    20: { title: 'Bauhaus · Code Geometry', quote: 'Form follows function — whether in a landmark building or a clean, well-crafted function.' },
    21: { title: 'Ukiyo-e · Midnight Wave', quote: 'Surfing the crests of information and carving the storm into a quiet woodblock print.' },
    22: { title: 'Showa Cafe · Sunset Tram', quote: 'An elevated tram glides past at dusk, just like a unhurried summer frame from an old anime.' },
    23: { title: '8-BIT · Pocket Study', quote: 'If life were an 8-bit handheld console, this study would be my favorite save point.' },
    24: { title: 'Pixel Sunset · 80s Neon', quote: 'The setting sun slices into neon stripes, the synth kicks in, and the world runs at 60fps.' },
    25: { title: 'Boarding Pass · CQ-0929', quote: 'Gate is now open. Destination: a 3D interactive study packed with curious experiments.' },
    26: { title: 'Old Library Borrow Card', quote: 'Every line of code read and every dog-eared page leaves its red ink stamp on this card.' },
    27: { title: 'Green Terminal · ROOT', quote: '$ whoami -> A software engineering student still chatting with the terminal past midnight.' },
    28: { title: 'Neon Pulse · Signal Drift', quote: 'Step off the beaten track once in a while and find something fresh between cyan and magenta.' },
    29: { title: 'Watercolor Dusk · Dongguan', quote: 'Looked up walking back to the dorm — peach orange and twilight violet bled into a watercolor sky.' },
    30: { title: 'Holo SSR · Prism Study', quote: 'A kaleidoscope refracting every possibility — congrats on pulling the rarest holographic edition.' },
    31: { title: 'Ink Mountains · Negative Space', quote: 'Code is like ink-wash painting: the hardest part is never the bold stroke, but knowing what to leave blank.' },
    32: { title: 'Rice Paper · Bamboo Wind', quote: 'Evening wind brushes the bamboo outside, and the architecture on the desk settles into calm.' },
    33: { title: 'Rose Window · Chapel of Light', quote: 'Slicing each sunbeam into jewel tones — code can be just as symmetrical and luminous.' },
    34: { title: 'Stained Glass · Prism Pane', quote: 'Red, yellow, blue, and green framed in dark lead — the moment sunlight hits, the whole pane wakes up.' },
    35: { title: 'Pop Comic · SHIP IT!', quote: 'When lightning strikes, do not hesitate — build it, run it, and SHIP IT!' },
    36: { title: 'Pop Art · Quad Lens', quote: 'Printing the same Polaroid in four bold colorways — a nod to the electric spirit of Factory pop art.' },
    37: { title: 'Contour Map · Idea Altitude', quote: 'Every closed contour line marks the footsteps climbed from base camp up to version 1.0.' },
    38: { title: 'Nautical Chart · Course', quote: 'Sailing along latitude and longitude into uncharted tech waters, compass locked onto curiosity.' },
    39: { title: 'C-90 Cassette · SIDE A', quote: 'Recording 2026’s late-night playlist onto a C-90: Side A for shipping code, Side B for daydreaming.' },
    40: { title: 'Midnight Radio · VU Meter', quote: 'The needle sways gently around -3dB — the most comfortable soundtrack for a quiet night.' },
    41: { title: 'Ginkgo · Pressed Bookmark', quote: 'Press a golden autumn leaf inside an algorithms book; open it next year and it still smells like sun.' },
    42: { title: 'Fern Plate · Natural History', quote: 'Nature writes the most elegant fractal recursion — a single fern frond holds an entire forest.' },
    43: { title: '1984 Desktop · HELLO', quote: 'Just black and white — two pixel values were enough to build a personal computer people fell in love with.' },
    44: { title: 'Floppy Archive · 1.44MB', quote: 'Once upon a time, 1.44MB held a whole world. We still miss that lightweight restraint.' },
    45: { title: 'Art Deco · Golden Age', quote: 'Symmetrical gold geometry and sunburst lines turn the midnight study into an opera house.' },
    46: { title: 'Jazz Nocturne · 1929', quote: 'Late-night saxophone and upright bass — the perfect mood to refactor an old API until it sings.' },
    47: { title: 'Risograph · 2-Ink Print', quote: 'Fluorescent coral and cobalt blue slightly off-register — imperfect handmade overprint has the warmest soul.' },
    48: { title: 'Obsidian Silver · Master Key', quote: 'Liquid silver meets obsidian — reserved for the curious visitor who explored every corner of this study.' }
  };

  function isLangEn() {
    return document.documentElement.getAttribute('data-lang') === 'en';
  }
  function pcText(pc) {
    if (isLangEn() && POSTCARD_EN[pc.id]) return POSTCARD_EN[pc.id];
    return { title: pc.title, quote: pc.quote };
  }

  const PC_SEEN_KEY = 'study_postcards_seen_v2';

  function openPostcardAlbum() {
    let modal = document.getElementById('pc-album-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'pc-album-modal';
      modal.className = 'pc-album-backdrop';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.innerHTML = `<div class="pc-album-dialog"><div class="pc-album-head"><div class="pc-album-title"><h3 id="pc-alb-h"></h3><div class="pc-album-sub" id="pc-alb-sub"></div><div class="pc-album-bar"><i id="pc-alb-bar"></i></div></div><div class="pc-album-actions"><button type="button" class="pc-album-tab active" data-filter="all"></button><button type="button" class="pc-album-tab" data-filter="seen"></button><button type="button" class="pc-album-tab" data-filter="rare"></button><button type="button" class="pc-album-close" id="pc-alb-x" aria-label="Close">×</button></div></div><div class="pc-album-grid" id="pc-alb-grid"></div></div>`;
      document.body.appendChild(modal);
      modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('open'); });
      modal.querySelector('#pc-alb-x')?.addEventListener('click', () => modal.classList.remove('open'));
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal.classList.contains('open')) modal.classList.remove('open'); });
      modal.querySelectorAll('.pc-album-tab').forEach((btn) => {
        btn.addEventListener('click', () => {
          modal.querySelectorAll('.pc-album-tab').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          renderAlbumGrid(btn.dataset.filter || 'all');
        });
      });
    }

    function renderAlbumGrid(filter) {
      const en = isLangEn();
      const seen = getSeenPostcards();
      const pct = Math.round((seen.size / POSTCARD_POOL.length) * 100);
      modal.querySelector('#pc-alb-h').textContent = en ? 'Postcard Collector Album' : '书房明信片收集册';
      modal.querySelector('#pc-alb-sub').textContent = en
        ? `COLLECTED ${String(seen.size).padStart(2, '0')} / ${POSTCARD_POOL.length} (${pct}%) · 16 ART STYLES`
        : `已收集 ${String(seen.size).padStart(2, '0')} / ${POSTCARD_POOL.length} 款（${pct}%）· 16 大艺术风格`;
      modal.querySelector('#pc-alb-bar').style.width = pct + '%';
      const tabs = modal.querySelectorAll('.pc-album-tab');
      if (tabs[0]) tabs[0].textContent = en ? `All (${POSTCARD_POOL.length})` : `全部 (${POSTCARD_POOL.length})`;
      if (tabs[1]) tabs[1].textContent = en ? `Collected (${seen.size})` : `已收集 (${seen.size})`;
      if (tabs[2]) tabs[2].textContent = en ? 'Rare SSR (4)' : '稀有典藏 (4)';

      let list = POSTCARD_POOL;
      if (filter === 'seen') list = POSTCARD_POOL.filter((p) => seen.has(p.id));
      else if (filter === 'rare') list = POSTCARD_POOL.filter((p) => p.rare);

      const grid = modal.querySelector('#pc-alb-grid');
      if (!list.length) {
        grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:40px 16px;opacity:.65;font-size:13.5px;">${en ? 'No postcards collected yet — press the Polaroid shutter to pull your first one!' : '还没有收集到明信片，快去按下拍立得快门抽第一张吧！'}</div>`;
        return;
      }
      grid.innerHTML = list.map((pc) => {
        const unlocked = seen.has(pc.id);
        const txt = pcText(pc);
        const ed = `#${String(pc.id).padStart(2, '0')}`;
        const rareBadge = pc.rare ? `<span class="pc-album-badge">${pc.holo ? '★ HOLO' : (pc.silver ? '★ SILVER' : '★ GOLD')}</span>` : '';
        return `<div class="pc-album-item ${unlocked ? 'unlocked' : 'locked'}${pc.rare ? ' is-rare' : ''}" data-pc-id="${pc.id}">
          <div class="pc-album-art" style="--p-c1:${pc.c1};--p-c2:${pc.c2};">
            ${pc.art}
            ${rareBadge}
            ${unlocked ? '' : `<div class="pc-album-lock"><span>${ed}</span><span>${en ? 'LOCKED' : '未解锁'}</span></div>`}
          </div>
          <div class="pc-album-meta">
            <span class="pc-album-name" title="${unlocked ? txt.title : ''}">${unlocked ? txt.title : (en ? 'Unknown Edition' : '待抽取款式')}</span>
            <span class="pc-album-ed">${ed}</span>
          </div>
          ${unlocked ? `<button type="button" class="pc-album-dl" data-alb-dl="${pc.id}">${en ? 'Save HD PNG ↓' : '保存高清 PNG ↓'}</button>` : ''}
        </div>`;
      }).join('');

      grid.querySelectorAll('[data-alb-dl]').forEach((b) => {
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          const pc = POSTCARD_POOL.find((x) => x.id === Number(b.dataset.albDl));
          if (pc) downloadPostcardPNG(pc);
        });
      });
    }

    const activeTab = modal.querySelector('.pc-album-tab.active');
    renderAlbumGrid(activeTab ? activeTab.dataset.filter : 'all');
    requestAnimationFrame(() => modal.classList.add('open'));
  }

  function getSeenPostcards() {
    try {
      const arr = JSON.parse(localStorage.getItem(PC_SEEN_KEY) || '[]');
      return new Set(Array.isArray(arr) ? arr : []);
    } catch { return new Set(); }
  }
  function markSeenPostcard(id) {
    const s = getSeenPostcards();
    s.add(id);
    try { localStorage.setItem(PC_SEEN_KEY, JSON.stringify([...s])); } catch {}
    return s.size;
  }
  function shuffleArr(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  // 智能盲盒抽卡：每盒随机 6 张，优先抽未收集款式，并尽量混搭不同画风
  function drawRandomPack(excludeIds = []) {
    const seen = getSeenPostcards();
    const unseen = shuffleArr(POSTCARD_POOL.filter((p) => !seen.has(p.id)));
    const rest = shuffleArr(POSTCARD_POOL.filter((p) => seen.has(p.id) && !excludeIds.includes(p.id)));
    const fallback = shuffleArr(POSTCARD_POOL.filter((p) => excludeIds.includes(p.id)));
    const candidates = [...unseen, ...rest, ...fallback];
    const picked = [];
    const usedStyles = new Set();
    for (const c of candidates) {
      if (picked.length >= PACK_SIZE) break;
      const st = c.style || 'study';
      if (!usedStyles.has(st)) { picked.push(c); usedStyles.add(st); }
    }
    for (const c of candidates) {
      if (picked.length >= PACK_SIZE) break;
      if (!picked.includes(c)) picked.push(c);
    }
    return shuffleArr(picked);
  }

  function downloadPostcardPNG(pc) {
    const c = document.createElement('canvas');
    c.width = 1000; c.height = 1220;
    const ctx = c.getContext('2d');
    const isLight = !!pc.light;
    const isRare = !!pc.rare;

    // 拍立得相纸底（典藏款带温润香槟金纸面）
    const bgG = ctx.createLinearGradient(0, 0, 1000, 1220);
    if (isRare) { bgG.addColorStop(0, '#fcf5e3'); bgG.addColorStop(1, '#efe1be'); }
    else { bgG.addColorStop(0, '#fcf9f2'); bgG.addColorStop(1, '#f4ede0'); }
    ctx.fillStyle = bgG;
    ctx.fillRect(0, 0, 1000, 1220);

    // 相片画幅底色
    const px = 52, py = 52, pw = 896, ph = 870;
    const g = ctx.createLinearGradient(px, py, px + pw, py + ph);
    g.addColorStop(0, pc.c1); g.addColorStop(1, pc.c2);
    ctx.fillStyle = g;
    ctx.fillRect(px, py, pw, ph);

    const finalize = () => {
      // 内嵌画册细线框
      ctx.strokeStyle = isRare ? 'rgba(232,190,104,0.55)' : (isLight ? 'rgba(42,32,22,0.18)' : 'rgba(255,246,228,0.22)');
      ctx.lineWidth = isRare ? 3 : 2;
      ctx.strokeRect(px + 22, py + 22, pw - 44, ph - 44);

      // 底部微暗角/渐层保证文字清晰
      const scrim = ctx.createLinearGradient(px, py + ph * 0.58, px, py + ph);
      if (isLight) { scrim.addColorStop(0, 'rgba(242,231,212,0)'); scrim.addColorStop(1, 'rgba(242,231,212,0.88)'); }
      else { scrim.addColorStop(0, 'rgba(10,8,6,0)'); scrim.addColorStop(1, 'rgba(10,8,6,0.68)'); }
      ctx.fillStyle = scrim;
      ctx.fillRect(px, py + ph * 0.58, pw, ph * 0.42);

      // 顶部标签与日期
      ctx.fillStyle = isLight ? 'rgba(36,29,23,0.78)' : 'rgba(255,244,224,0.84)';
      ctx.font = '600 24px monospace';
      ctx.fillText(pc.tag, px + 44, py + 68);
      ctx.textAlign = 'right';
      ctx.fillText(`${PC_DATE} · ED.${String(pc.id).padStart(2, '0')}/${POSTCARD_POOL.length}`, px + pw - 44, py + 68);
      ctx.textAlign = 'left';

      const txt = pcText(pc);
      const en = isLangEn();
      // 画幅内大标题与寄语
      ctx.fillStyle = isLight ? '#241d17' : '#fff8ea';
      ctx.font = en ? '700 44px Georgia, serif' : '700 56px Georgia, serif';
      ctx.fillText(txt.title, px + 44, py + ph - 114);
      ctx.font = en ? '400 23px sans-serif' : '400 28px sans-serif';
      ctx.fillStyle = isLight ? 'rgba(36,29,23,0.84)' : 'rgba(255,244,224,0.88)';
      const lineCut = en ? 48 : 24;
      ctx.fillText(txt.quote.slice(0, lineCut), px + 44, py + ph - 62);
      if (txt.quote.length > lineCut) ctx.fillText(txt.quote.slice(lineCut, lineCut * 2), px + 44, py + ph - 26);

      // 底部拍立得白边手写签名 + 邮戳
      ctx.fillStyle = '#26201a';
      ctx.font = '700 36px Georgia, serif';
      ctx.fillText(en ? `ChenQiyue's Study · Visitor #${getVisitorNoGlobal()}` : `ChenQiyue 的书房 · 第 ${getVisitorNoGlobal()} 位访客`, 56, 1028);
      ctx.fillStyle = isRare ? '#9a6914' : '#8c4a27';
      ctx.font = '600 22px monospace';
      ctx.fillText(`${isRare ? '★ LIMITED GOLD FOIL · ' : ''}POSTMARK · DONGGUAN 23.02°N · chenqiyue.cn`, 56, 1084);
      ctx.fillStyle = 'rgba(38,32,26,0.45)';
      ctx.font = '500 18px monospace';
      ctx.fillText(`COLLECTOR ARCHIVE · ${PC_DATE} ${PC_TIME}`, 56, 1134);

      const a = document.createElement('a');
      a.download = `ChenQiyue-Study-Postcard-${String(pc.id).padStart(2, '0')}.png`;
      a.href = c.toDataURL('image/png');
      a.click();
      showToast(`已保存第 ${String(pc.id).padStart(2, '0')} 号高清纪念明信片`);
    };

    const svgImg = new Image();
    svgImg.onload = () => {
      try { ctx.drawImage(svgImg, px, py, pw, ph); } catch {}
      finalize();
    };
    svgImg.onerror = finalize;
    svgImg.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(pc.art);
  }

  function buildPostcardHTML(pc, withDevBadge) {
    const en = isLangEn();
    const txt = pcText(pc);
    const edStr = `ED.${String(pc.id).padStart(2, '0')}/${POSTCARD_POOL.length}`;
    const stampLines = (pc.stamp || 'STUDY\n2026').replace('\n', '<br>');
    const stCls = pc.style ? ` st-${pc.style}` : '';
    const rareLabel = en
      ? (pc.holo ? '★HOLO' : (pc.silver ? '★SILVER' : '★GOLD'))
      : (pc.holo ? '★全息' : (pc.silver ? '★银箔' : '★典藏'));
    const rareBack = pc.holo ? ' · ★ HOLO SSR' : (pc.silver ? ' · ★ SILVER SSR' : ' · ★ LIMITED');
    return `
      <div class="p-shot-inner">
        <div class="p-face p-front">
          <div class="p-img-win${pc.light ? ' is-light' : ''}${stCls}" style="--p-c1:${pc.c1};--p-c2:${pc.c2};--p-glow:${pc.glow || 'rgba(255,220,160,0.2)'};--dev:${withDevBadge ? 0 : 1}">
            ${pc.art}
            <div class="pw-frame" aria-hidden="true"></div>
            <div class="pw-top"><span>${pc.tag}</span><span>${PC_DATE}</span></div>
            <div class="pw-bot"><h4>${txt.title}</h4><div class="pw-desc">${txt.quote}</div></div>
            ${withDevBadge ? `<div class="p-dev-badge">${en ? 'Developing · Shake' : '显影中 · 晃动加速'}</div>` : ''}
          </div>
          <div class="p-chin">
            <div class="p-chin-l"><b>${txt.title}</b>${pc.rare ? `<span class="p-rare-tag">${rareLabel}</span>` : ''}</div>
            <button type="button" class="p-flip-btn" data-flip="1">${en ? '↻ Flip' : '↻ 翻面'}</button>
          </div>
        </div>
        <div class="p-face p-back">
          <div class="pc-top">
            <div class="pc-postmark">POSTCARD · DONGGUAN<br>${PC_DATE} ${PC_TIME}<br><span class="pc-edition">${edStr}${pc.rare ? rareBack : ''}</span></div>
            <div class="pc-stamp">${stampLines}</div>
          </div>
          <div class="pc-msg">${en ? `“${txt.quote}”` : `「${txt.quote}」`}</div>
          <div class="pc-meta">${en ? `TO: Visitor #${getVisitorNoGlobal()}<br>FROM: ChenQiyue's Study` : `TO: 第 ${getVisitorNoGlobal()} 位来访的朋友<br>FROM: ChenQiyue 的书房`}</div>
          <div class="pb-foot">
            <button type="button" class="p-save-btn" data-save="1">${en ? 'Save PNG ↓' : '保存 PNG ↓'}</button>
            <button type="button" class="p-flip-btn" data-flip="1">${en ? '↻ Front' : '↻ 正面'}</button>
          </div>
        </div>
      </div>
    `;
  }

  // 移动端/减弱动效兜底：与桌面端共享全部 18 款随机盲盒明信片 + 3D 翻面 + 高清 PNG 导出！
  if (REDUCED || TOUCH) {
    const pm = document.getElementById('polaroid-mount');
    if (pm) {
      let mPack = drawRandomPack([]);
      let mIdx = 0;
      pm.innerHTML = `<div class="polaroid-studio"><div class="polaroid-cam-col"><div class="polaroid-cam-box"><img src="assets/polaroid/p_22.webp" alt="复古拍立得相机"></div><div class="polaroid-controls"><button type="button" class="p-btn primary" id="m-shoot">随机拍一张明信片</button></div><div class="p-film-meta">PACK <b id="m-pack-cnt">00</b> / 0${PACK_SIZE} · <button type="button" class="p-album-trigger" id="m-album-btn">已收集 <b id="m-seen-cnt">${String(getSeenPostcards().size).padStart(2, '0')}</b> / ${POSTCARD_POOL.length} 款 ↗</button></div></div><div class="polaroid-desk" id="m-desk"><div class="polaroid-desk-empty"><span>每盒随机装入 ${PACK_SIZE} 张（共 ${POSTCARD_POOL.length} 款含烫金典藏）</span></div></div></div>`;
      const mDesk = pm.querySelector('#m-desk');
      const mBtn = pm.querySelector('#m-shoot');
      const mPackCnt = pm.querySelector('#m-pack-cnt');
      const mSeenCnt = pm.querySelector('#m-seen-cnt');
      pm.querySelector('#m-album-btn')?.addEventListener('click', openPostcardAlbum);
      mBtn?.addEventListener('click', () => {
        if (mIdx >= mPack.length) {
          mDesk.querySelectorAll('.p-shot').forEach((x) => x.remove());
          mDesk.classList.remove('has-shots');
          mPack = drawRandomPack(mPack.map((x) => x.id));
          mIdx = 0;
          if (mPackCnt) mPackCnt.textContent = '00';
          mBtn.textContent = '随机拍一张明信片';
          showToast(`已装入一盒全新随机相纸（共 ${POSTCARD_POOL.length} 款）`);
          return;
        }
        const pc = mPack[mIdx++];
        const seenTotal = markSeenPostcard(pc.id);
        if (mPackCnt) mPackCnt.textContent = String(mIdx).padStart(2, '0');
        if (mSeenCnt) mSeenCnt.textContent = String(seenTotal).padStart(2, '0');
        if (mIdx >= mPack.length) mBtn.textContent = '换一盒随机相纸';
        mDesk.classList.add('has-shots');
        SFX.shutterMotor(true);
        const c = document.createElement('div');
        c.className = 'p-shot' + (pc.rare ? ' is-rare' : '') + (pc.holo ? ' is-holo' : '') + (pc.silver ? ' is-silver' : '');
        c.innerHTML = buildPostcardHTML(pc, false);
        c.querySelectorAll('[data-flip]').forEach((fb) => fb.addEventListener('click', () => c.classList.toggle('flipped')));
        c.querySelector('[data-save]')?.addEventListener('click', () => downloadPostcardPNG(pc));
        mDesk.appendChild(c);
        if (pc.rare) showToast(`抽中稀有烫金典藏款：${pc.title}`);
      });
    }
  }

  /* -------------------- 14.6 项目案例抽屉（Case Study Drawer） -------------------- */
  const CASE_STUDIES = {
    '似你 · Sini': {
      why: '想把聊天的语气、记忆和声音留在端侧设备里，不依赖云端黑盒，也能还原熟悉人的说话节奏。',
      points: ['Flutter 跨端原生体验，聊天记录本地解析与人格风格建模', '端侧语音克隆管线，离线即可合成贴近本人的声线', '注重隐私与响应延迟，对话数据完全归用户本地掌控'],
      stack: ['Flutter', 'Dart', 'On-Device AI', 'Voice Cloning']
    },
    'vision-bridge': {
      why: '很多纯文本大模型逻辑极强却“看不见图”——与其换模型，不如给它们装一双随叫随到的眼睛。',
      points: ['监听剪贴板与快捷截图，一键交给视觉模型转译结构化文本', '无缝回传给 Codex / Claude / 终端 AI，零人工粘贴摩擦', '轻量 PowerShell 架构，开箱即用、低资源常驻'],
      stack: ['PowerShell', 'Vision LLM', 'Clipboard Automation']
    },
    'MagnetRush': {
      why: '不依赖任何游戏引擎，挑战用纯 HTML5 Canvas 做出带手感和爽感的高帧率动作小游戏。',
      points: ['纯 Canvas 60fps 粒子特效、磁力吸附物理与速度感镜头震动', '内置技能冷却系统、车库改装升级与实时语音助手播报', '零外部素材包，单页即开即玩'],
      stack: ['HTML5 Canvas', 'JavaScript', 'Web Audio', 'Game Loop']
    },
    '古建场景生成': {
      why: '尝试让 AI 直接驱动 Blender Python API，把中国传统古建筑的榫卯与对称美学实时程序化建出来。',
      points: ['覆盖北京天坛与佛山祖庙双场景，自动生成斗拱、琉璃瓦与基座', '内置昼夜光照切换与电影级巡游运镜脚本', '全流程代码驱动，可复现、可扩展更多古建地标'],
      stack: ['Python', 'Blender API', 'Cycles PBR', 'Procedural 3D']
    },
    'WinCleanPro': {
      why: '受够了臃肿带广告的商业清理软件，决定自己写一个干净透明、界面顺眼的 Windows 清理工具。',
      points: ['精准扫描系统缓存、临时文件与残留日志，安全可审计', '自绘清爽现代桌面界面，零后台常驻流氓进程', '一键扫描清理，轻量单脚本交付'],
      stack: ['PowerShell', 'Windows UI', 'System Utilities']
    },
    '这间书房': {
      why: '个人主页不该只是冷冰冰的简历模板——我想做一间真正可以推门走进去、随手翻物件的屋子。',
      points: ['2D 门厅融合 Lenis+GSAP 压叠转场、Blender 5.0 Cycles 光追拍立得与 3D 精装访客簿', '推门进入 Three.js 零素材纯代码 3D 书房，含 6 机位导演栏与昼夜体积光', '自带实时访客计数与便签墙 API，支持 GitHub Actions 自动同步作品'],
      stack: ['Three.js', 'Blender 5.0', 'GSAP + Lenis', 'Node.js'],
      liveAction: { label: '直接推门进去 →', run: () => document.getElementById('open-space')?.click() }
    },
    'personal-website': {
      why: '把「这间书房」的完整源码、宣传短片渲染管线与自动同步工具全部开源沉淀下来。',
      points: ['单文件核心架构 + 模块化 2D 动效与 Blender 光追资产', '包含 30s / 36s 代码生成宣传短片与 DSP 合成配乐源码', '内置 GitHub Actions 作品自动同步与每日站点健康脉搏'],
      stack: ['HTML/CSS/JS', 'WebGL', 'Playwright', 'GitHub Actions']
    },
    'retro-desktop-blog': {
      why: '把个人博客做成一台可以点开窗口、听磁带、翻目录的复古操作系统桌面。',
      points: ['基于 Hexo 从零手写复古桌面主题，多窗口交互与极简排版', '内置展示册自动同步脚本，星数与语言自动跟随 GitHub 更新', '记录 AI、工程折腾与凌晨随笔的长期归档'],
      stack: ['Hexo', 'JavaScript', 'CSS Retro OS', 'GitHub Actions'],
      liveUrl: { label: '打开博客 060929.xyz ↗', url: 'https://060929.xyz' }
    }
  };

  const caseBg = document.createElement('div');
  caseBg.id = 'case-backdrop';
  const caseDr = document.createElement('aside');
  caseDr.id = 'case-drawer';
  caseDr.setAttribute('aria-hidden', 'true');
  caseDr.innerHTML = `
    <div class="cd-top"><span id="cd-num">CASE STUDY · 01</span><button type="button" class="cd-close" id="cd-close" aria-label="关闭">×</button></div>
    <div class="cd-body" id="cd-body"></div>
    <div class="cd-foot" id="cd-foot"></div>
  `;
  document.body.append(caseBg, caseDr);

  function closeCaseDrawer() {
    caseBg.classList.remove('open');
    caseDr.classList.remove('open');
    caseDr.setAttribute('aria-hidden', 'true');
  }
  function openCaseDrawer(card) {
    const num = (card.querySelector('.num')?.textContent || '01').trim();
    const tag = (card.querySelector('.tag')?.textContent || 'Code').trim();
    const name = (card.querySelector('h3')?.textContent || '').trim();
    const desc = (card.querySelector('p')?.textContent || '').trim();
    const link = card.getAttribute('href') || 'https://github.com/qiyuechen0929';
    const info = CASE_STUDIES[name] || {
      why: '在日常折腾与开发中遇到的真实痛点，干脆动手写成一个顺手的开源工具。',
      points: [desc || '代码结构清晰、开箱即用，持续在 GitHub 迭代维护。', '由仓库自动同步脚本实时拉取自 GitHub 最新状态。'],
      stack: [tag, 'Open Source', 'GitHub']
    };
    const isEn = document.documentElement.getAttribute('data-lang') === 'en';
    caseDr.querySelector('#cd-num').textContent = `CASE STUDY · ${num}`;
    caseDr.querySelector('#cd-body').innerHTML = `
      <span class="cd-tag">${tag}</span>
      <h3 class="cd-title">${name}</h3>
      <p class="cd-lead">${desc}</p>
      <div class="cd-sec"><h4>${isEn ? 'MOTIVATION' : '为什么做它'}</h4><p>${info.why}</p></div>
      <div class="cd-sec"><h4>${isEn ? 'ENGINEERING HIGHLIGHTS' : '工程实现亮点'}</h4><ul class="cd-list">${info.points.map((x) => `<li>${x}</li>`).join('')}</ul></div>
      <div class="cd-sec"><h4>${isEn ? 'TECH STACK' : '技术关键词'}</h4><div class="cd-chips">${info.stack.map((x) => `<span class="cd-chip">${x}</span>`).join('')}</div></div>
    `;
    const foot = caseDr.querySelector('#cd-foot');
    foot.innerHTML = `<a class="cd-primary" href="${link}" target="_blank" rel="noopener">${isEn ? 'View on GitHub ↗' : '打开 GitHub 源码 ↗'}</a>`;
    if (info.liveAction) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'cd-secondary'; b.textContent = info.liveAction.label;
      b.addEventListener('click', () => { closeCaseDrawer(); info.liveAction.run(); });
      foot.appendChild(b);
    } else if (info.liveUrl) {
      const a = document.createElement('a');
      a.className = 'cd-secondary'; a.href = info.liveUrl.url; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = info.liveUrl.label;
      foot.appendChild(a);
    }
    caseBg.classList.add('open');
    caseDr.classList.add('open');
    caseDr.setAttribute('aria-hidden', 'false');
    SFX.paperSlap();
  }

  caseBg.addEventListener('click', closeCaseDrawer);
  caseDr.querySelector('#cd-close').addEventListener('click', closeCaseDrawer);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && caseDr.classList.contains('open')) closeCaseDrawer(); });

  // 拦截 #projCards 卡片点击，优先打开精致项目案例抽屉（按住 Ctrl/Cmd 仍可直接新标签开 GitHub）
  siteEl.addEventListener('click', (e) => {
    const card = e.target && e.target.closest && e.target.closest('#projCards .card');
    if (!card || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    openCaseDrawer(card);
  });

  /* -------------------- 14.7 顶栏克制 中 / EN 双语切换 -------------------- */
  (function initBilingual() {
    const btn = document.getElementById('st-lang');
    if (!btn) return;
    const BEIAN_ICON = '<img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAoCAYAAACWwljjAAAFQklEQVRYw+3Wa1BUdRjH8SOpMeg4WhZGpDIxiaaTeUFgWrxE4AVRQJGlRRAVIV1JkbgMgQLi5AVBQSVLSp0xlEAUKBEEFZCrCstll8UV2AV2YbmoGCrYv31+R95UL5pmmtamZ+bz6rz5nvOc/5zDcX9jGLs/iTxuyvIlWYkRFeTHA2HVRFtzfhthTG5KuH96/vUgNlC4mMgyw1NJit/aAXLKazYje9xtIMZ/OZz50gW+9hcNkvoLEemEPbnrSP47QYwxQ5Ifv54RqzcXwFFvSyjaOhfavN8F7Y5ZcC/HH9JOB4LNa9Zw5YA76OZV8vIGMdZtSp7cDrtOnOavYiQhTAiPwi1AMtIQaqyngsxpBtw2GAGDKfaQmpUAa6xc4Vfp4UtEdzAMycsT9JQ1Tyctl/2eEkuTlYysF/rCUNxMqDEzgTqzSXBnpgnIHCzgjvEEuD52DLBr3rA1MAaWmNtB582wdtIljZ9G9D+IPU6aTxIPBjHCcXvg3CEh9K2fDLWvjIH6D6fwTIyheuwEqLUyhzLOALq8pkN+bgRw3HY4FBsMzxojZxP9DequLjAlQwVrbpIjhyIY4UYGQ/buhdBqPxlk3Gion2IMDQIz3kJe/ZS34I7uHkmD7VSQVgYDNyIAwsNCgfXGXoOBPjP9DKrOCAogA2etGTmTHAMcFwFZye7wS5QlVHGjoEw4A2qPCUBZ6AzNcQ5Q/YYRdO+YB1U3dsDwypLio4FJ3ECryIzWz6Cm3NgTRHN8HiPF6eHAGSbAdh8feFZkB7krzaHE9h2o85sDsiAbkIsXQMN+e2CtGyF0kzdwXCgU5++D/ouLQFV4OEU/g2Q/iNuIPNaKkQflAWBqexxGjhLDVUcL6IwSQN3SGVChe6FJg9dckCx6D1QBliDZLIAxo7eA8eyv4KE0BJqTrHkZvnL9DJKn+Twmt0NsGGHZy2Dn3kQYfsQ53Hh4/r4RNGz8AIpdzKEuaAF0RC2E57MmQgE3ATjuM/CPiANW7AqSfQJQ5vk362eQKmd3JrmXsoSRocpNIMnbB9zbceDIWUPmuHFQNMkISqa9DpUvNK6YDpW2s8DfwBK48WFQnhMCgzUBoLy0BrRVe5P0NWjPLdKUsJiR1tR1wGp8IeZwMgx/SrgRvjxuAziNcwLvyathLOcJHLflhRDYGRYFrNET2rJ5yvPLoas0tOj/oL8UpC4JHyTSU+6MNCS4gvKoAB5WiKG+MAQSg0WwLXQ/ZJ3xhao0FxB5hYCbUwAEfhEF3Td8QP2dAOQnPwFlxgrolUVq9TPoaX+ZB2nLc2Gk6awj1MU78HZZwJMid2Byb550JQwVO0NfxlJgdz14vWKeRAiK6DlQF28PLZdcoLNcBIO92bb6GTQ8Q/13RURT6tlH2gvXMlITLYD6uI+gp2ozdF0VQXumM6ivCqGvahM8kPiDItkeGo8tB025GFQ3xFrSr06zI3/4yde7oN7m0sWk5eKWDqK5JWJQvAHac9ygq3Adr9gTNNc3QG85rzPfHe5/7wDtPwuhp/Zz6CjyhaZzwi6ivfetHdH/oP77+3PJQOsuRnqkQdCa4wWqyx6gyecpL64GTaEX7ycXUJz4GJp1B4O0X/Hg0Xp1tFV+8Ei1k6c5coHofxBrrzQinbKYo0SVJ+wn6iurGHlY5gY911aDJnMFaHXXiDp9GQyvtKfUA9QFTtBZ7gPdit0tpFd9OpwwFmlA9D/o9yNLDpxIKmI8PMnNSNtviCLVpYTITzrXEGWaq4qos0WgOPdpCenIF+eRrurjB4k0PXopYZG6gMg/D/gNBUxhAbSAmKMAAAAASUVORK5CYII=" alt="" width="15" height="17" style="vertical-align:-3px;margin-right:4px">';
    const EN_MAP = [
      ['#site-top .sb b', "ChenQiyue's Study"],
      ['#hero .eyebrow', '<i></i>Software Engineering Student · An Interactive Study You Can Walk Into', true],
      ['#hero h1', 'Put everything I love,<br>inside this room', true],
      ['#open-space', 'Enter the Study <svg viewBox="0 0 24 24"><path d="M5 12h13M12 5l7 7-7 7"/></svg>', true],
      ['#to-work', 'Explore Projects'],
      ['#reel .sec-head h2', 'One Door, One Living Room'],
      ['#about .sec-head h2', 'About the Host'],
      ['#work .sec-head h2', 'On the Desk'],
      ['#polaroid-sec .sec-head h2', 'Polaroid on the Desk'],
      ['#life .sec-head h2', 'On the Shelf'],
      ['#notes-sec .sec-head h2', 'Desk Guestbook'],
      ['#contact .sec-head h2', 'Knock on the Window'],
      ['#portal-cta h2', 'The Door Is Unlocked'],
      ['#portal-cta p', 'The lamp is already on — the computer, frames, and books are all yours to explore.'],
      ['#open-space-2', 'Step Inside <svg viewBox="0 0 24 24"><path d="M5 12h13M12 5l7 7-7 7"/></svg>', true],
      ['#thinking .sec-head h2', 'My Blog'],
      ['#thinking .tweet h3', 'Always Tinkering, Occasionally Shipping'],
      ['#thinking .tweet p', 'Engineering notes, late-night experiments, and occasional essays — all archived over on my retro desktop blog.'],
      ['#thinking .tw-go', 'Visit Blog →'],
      ['#cork-btn', 'Tear & Stick'],
      ['#gb-prev', '← Prev'],
      ['#gb-next', 'Next →'],
      ['#about .facts .fact:nth-child(1) k', 'NOW'],
      ['#about .facts .fact:nth-child(1) v', 'Software Engineering Student'],
      ['#about .facts .fact:nth-child(2) k', 'BASE'],
      ['#about .facts .fact:nth-child(2) v', 'Dongguan, China'],
      ['#about .facts .fact:nth-child(3) k', 'TINKERING'],
      ['#about .facts .fact:nth-child(3) v', 'AI · Agents · Open Source · Web · 3D'],
      ['#about .facts .fact:nth-child(4) k', 'MANTRA'],
      ['#about .facts .fact:nth-child(4) v', 'Tinker often, ship with care'],
      ['footer', '<span>Powered by Curiosity</span><span class="dot">·</span><span>© 2026 ChenQiyue</span><span class="dot">·</span><span>Handcrafted HTML / CSS / WebGL</span><span class="dot">·</span><a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:none;">粤ICP备2026208581号</a><span class="dot">·</span><a href="https://beian.mps.gov.cn/#/query/webSearch?code=44196702000246" rel="noreferrer" target="_blank" style="color:inherit;text-decoration:none;">' + BEIAN_ICON + '粤公网安备44196702000246号</a>', true]
    ];
    const ORIG = new Map();
    function applyLang(lang) {
      const isEn = lang === 'en';
      document.documentElement.setAttribute('data-lang', lang);
      try { localStorage.setItem('site_lang', lang); } catch {}
      btn.textContent = isEn ? '中' : 'EN';
      EN_MAP.forEach(([sel, enVal, isHtml]) => {
        const el = document.querySelector(sel);
        if (!el) return;
        if (!ORIG.has(sel)) ORIG.set(sel, isHtml ? el.innerHTML : el.textContent);
        if (isHtml) el.innerHTML = isEn ? enVal : ORIG.get(sel);
        else el.textContent = isEn ? enVal : ORIG.get(sel);
      });
      const shootBtn = document.getElementById('p-shoot-btn');
      const burstBtn = document.getElementById('p-burst-btn');
      if (shootBtn) shootBtn.textContent = isEn ? 'Shoot Random Postcard' : '随机拍一张明信片';
      if (burstBtn) burstBtn.textContent = isEn ? 'Burst Pack' : '全部连拍';
      const inkStage = document.querySelector('.ink-quote-text');
      if (inkStage) {
        if (!ORIG.has('ink')) ORIG.set('ink', inkStage.innerHTML);
        if (isEn) {
          inkStage.innerHTML = `<span class="ik lit">Some projects solve problems, some create them.</span><br><span class="ik em lit">I mostly just build them.</span>`;
        } else {
          inkStage.innerHTML = ORIG.get('ink');
          inkStage.querySelectorAll('.ik').forEach((c) => c.classList.add('lit'));
        }
      }
    }
    btn.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-lang') === 'en' ? 'zh' : 'en';
      applyLang(next);
      SFX.click();
      showToast(next === 'en' ? 'Switched to English' : '已切换回中文');
    });
    if (localStorage.getItem('site_lang') === 'en') applyLang('en');
  })();

  /* -------------------- 14.8 极简在线简历 / 一键导出 PDF -------------------- */
  const resBg = document.createElement('div');
  resBg.id = 'resume-backdrop';
  resBg.innerHTML = `
    <div id="resume-modal" role="dialog" aria-label="ChenQiyue 极简简历">
      <div class="rm-bar">
        <span>RESUME · PRINT-READY A4</span>
        <div class="rm-actions">
          <button type="button" class="rm-print-btn" id="rm-print">导出 PDF / 打印</button>
          <button type="button" class="cd-close" id="rm-close" aria-label="关闭">×</button>
        </div>
      </div>
      <div class="rm-sheet">
        <div class="rm-head">
          <div>
            <h2>陈启粤 · ChenQiyue</h2>
            <div class="rm-sub">软件工程本科在读 · AI 应用 / Web 交互 / 开源工具开发者</div>
          </div>
          <div class="rm-contact">
            chenqiyue.cn<br>
            github.com/qiyuechen0929<br>
            qiyuechen114@gmail.com · 广东东莞
          </div>
        </div>
        <div class="rm-sec">
          <h3>Profile · 个人简介</h3>
          <p>动手驱动型软件工程学生，专注 AI Agent、端侧多模态工具、交互式 Web/3D 体验与自动化工作流。习惯用极简可靠的工程方案把想法快速做成可交付产品，持续在 GitHub 维护 25+ 原创开源仓库。</p>
        </div>
        <div class="rm-sec">
          <h3>Selected Projects · 代表项目</h3>
          <div class="rm-grid">
            <div class="rm-proj"><b>似你 · Sini <span>Flutter · On-Device AI</span></b><p>端侧优先的 AI 数字人格聊天 App，支持本地聊天记录风格建模与离线语音克隆。</p></div>
            <div class="rm-proj"><b>ChenQiyue 的书房 <span>Three.js · Blender · GSAP</span></b><p>2D 压叠电影转场 + Blender 5.0 光追拍立得 + 零素材纯代码 3D 互动书房，含实时后端 API。</p></div>
            <div class="rm-proj"><b>vision-bridge <span>PowerShell · Vision LLM</span></b><p>为纯文本大模型装上「眼睛」：自动捕获剪贴板/截图并转译回传给终端 AI。</p></div>
            <div class="rm-proj"><b>复古桌面博客 <span>Hexo · Retro OS UI</span></b><p>从零手搓的复古操作系统桌面博客主题，配 GitHub Actions 展示册自动同步管线。</p></div>
          </div>
        </div>
        <div class="rm-sec">
          <h3>Skills · 技术栈</h3>
          <p>JavaScript / TypeScript / HTML5 / CSS3 / Three.js / GSAP / Node.js / Python / Flutter / Blender Python API / PowerShell / Linux / Nginx / GitHub Actions</p>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(resBg);
  function openResumeModal() { resBg.classList.add('open'); SFX.paperSlap(); }
  function closeResumeModal() { resBg.classList.remove('open'); }
  document.getElementById('is-resume')?.addEventListener('click', openResumeModal);
  resBg.querySelector('#rm-close')?.addEventListener('click', closeResumeModal);
  resBg.querySelector('#rm-print')?.addEventListener('click', () => window.print());
  resBg.addEventListener('click', (e) => { if (e.target === resBg) closeResumeModal(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && resBg.classList.contains('open')) closeResumeModal(); });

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

        // 6B) 第 4 幕：独立 Blender 5.0 Cycles 复古拍立得 × 18 款随机盲盒明信片（每盒随机 6 张 · 支持高清 PNG 导出）
        const polaroidMount = document.getElementById('polaroid-mount');
        if (polaroidMount && polaroidStage) {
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
                  <button type="button" class="p-btn primary" id="p-shoot-btn">随机拍一张明信片</button>
                  <button type="button" class="p-btn ghost" id="p-burst-btn">全部连拍</button>
                </div>
                <div class="p-film-meta">PACK <b id="p-film-cnt">00</b> / 0${PACK_SIZE} · <button type="button" class="p-album-trigger" id="p-album-btn">已收集 <b id="p-seen-cnt">${String(getSeenPostcards().size).padStart(2, '0')}</b> / ${POSTCARD_POOL.length} 款 ↗</button> · 晃动显影 · 翻面存 PNG</div>
              </div>
              <div class="polaroid-desk" id="polaroid-desk">
                <div class="polaroid-desk-empty">
                  <span>每盒随机混搭 ${PACK_SIZE} 张书房明信片（共 ${POSTCARD_POOL.length} 款 · 16 大艺术风格含烫金/全息/银箔典藏）</span>
                  <span>支持自由拖拽 · 晃动加速显影 · 翻面可下载高清纪念图</span>
                </div>
              </div>
            `;
            polaroidMount.appendChild(studio);

            const seqImg = studio.querySelector('#polaroid-seq-img');
            const flashEl = studio.querySelector('#polaroid-flash');
            const desk = studio.querySelector('#polaroid-desk');
            const cntEl = studio.querySelector('#p-film-cnt');
            const seenEl = studio.querySelector('#p-seen-cnt');
            studio.querySelector('#p-album-btn')?.addEventListener('click', openPostcardAlbum);
            const shootBtn = studio.querySelector('#p-shoot-btn');
            const burstBtn = studio.querySelector('#p-burst-btn');
            const hitBtn = studio.querySelector('#polaroid-shutter-hit');

            const FRAME_COUNT = 24;
            const frameSrcs = Array.from({ length: FRAME_COUNT }, (_, i) => `assets/polaroid/p_${String(i).padStart(2, '0')}.webp`);
            let preloadedFrames = false;
            const preloadPolaroidFrames = () => {
              if (preloadedFrames) return;
              preloadedFrames = true;
              frameSrcs.forEach((u) => { const im = new Image(); im.src = u; });
            };
            if ('IntersectionObserver' in window) {
              const pIo = new IntersectionObserver((es) => {
                if (es.some((e) => e.isIntersecting)) { preloadPolaroidFrames(); pIo.disconnect(); }
              }, { root: siteEl, rootMargin: '900px 0px' });
              pIo.observe(studio);
            } else {
              preloadPolaroidFrames();
            }

            let currentPack = drawRandomPack([]);
            let shotIdx = 0, topZ = 10;

            function ejectPhoto(pc, slotIdx) {
              desk.classList.add('has-shots');
              flashEl.classList.remove('pop'); void flashEl.offsetWidth; flashEl.classList.add('pop');
              SFX.shutterMotor(true);

              const seenTotal = markSeenPostcard(pc.id);
              if (seenEl) seenEl.textContent = String(seenTotal).padStart(2, '0');
              if (pc.rare) showToast(`抽中稀有烫金典藏款：${pc.title}`);

              const card = document.createElement('div');
              card.className = 'p-shot' + (pc.rare ? ' is-rare' : '') + (pc.holo ? ' is-holo' : '') + (pc.silver ? ' is-silver' : '');
              card.style.zIndex = String(++topZ);
              card.style.left = '-140px'; card.style.top = '175px';
              card.style.transform = 'scale(0.65) rotate(-14deg)';
              card.innerHTML = buildPostcardHTML(pc, true);
              desk.appendChild(card);

              const col = slotIdx % 3, row = Math.floor(slotIdx / 3);
              const deskW = Math.max(450, desk.clientWidth - 230);
              const targetX = Math.round((col / 2) * (deskW - 20) + 10 + (Math.random() - 0.5) * 22);
              const targetY = Math.round(14 + row * 234 + (Math.random() - 0.5) * 16);
              const rot = ((slotIdx % 2 === 0 ? -1 : 1) * (1.2 + Math.random() * 3.8)).toFixed(1);

              requestAnimationFrame(() => {
                card.style.left = Math.max(8, Math.min(deskW, targetX)) + 'px';
                card.style.top = Math.max(8, targetY) + 'px';
                card.style.transform = `scale(1) rotate(${rot}deg)`;
              });

              const winEl = card.querySelector('.p-img-win');
              let dev = 0, lastMx = 0, lastMy = 0;
              const devTimer = setInterval(() => {
                dev = Math.min(1, dev + 0.048);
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

              card.querySelectorAll('[data-flip]').forEach((fb) => {
                fb.addEventListener('click', (e) => {
                  e.stopPropagation();
                  card.classList.toggle('flipped');
                  card.style.zIndex = String(++topZ);
                  SFX.paperSlap();
                });
              });
              card.querySelector('[data-save]')?.addEventListener('click', (e) => {
                e.stopPropagation();
                downloadPostcardPNG(pc);
              });

              let dragging = false, sx = 0, sy = 0, sl = 0, st = 0;
              card.addEventListener('pointerdown', (e) => {
                if (e.target.closest('button, a')) return;
                dragging = true; card.style.zIndex = String(++topZ); card.classList.add('dragging');
                sx = e.clientX; sy = e.clientY; sl = parseFloat(card.style.left) || 0; st = parseFloat(card.style.top) || 0;
                card.setPointerCapture(e.pointerId);
              });
              card.addEventListener('pointermove', (e) => {
                if (!dragging) return;
                card.style.left = (sl + e.clientX - sx) + 'px';
                card.style.top = (st + e.clientY - sy) + 'px';
              });
              const endDrag = () => { if (!dragging) return; dragging = false; card.classList.remove('dragging'); };
              card.addEventListener('pointerup', endDrag); card.addEventListener('pointercancel', endDrag);
            }

            function reloadRandomPack() {
              desk.querySelectorAll('.p-shot').forEach((s) => s.remove());
              desk.classList.remove('has-shots');
              currentPack = drawRandomPack(currentPack.map((x) => x.id));
              shotIdx = 0;
              cntEl.textContent = '00';
              const isEn = document.documentElement.getAttribute('data-lang') === 'en';
              shootBtn.textContent = isEn ? 'Shoot Random Postcard' : '随机拍一张明信片';
              SFX.click();
              showToast(`已装入新一盒随机相纸（从 ${POSTCARD_POOL.length} 款中随机抽取 ${PACK_SIZE} 张）`);
            }

            function shootNext(isUserClick) {
              if (shotIdx < currentPack.length) {
                ejectPhoto(currentPack[shotIdx], shotIdx);
                shotIdx++;
                cntEl.textContent = String(shotIdx).padStart(2, '0');
                if (shotIdx >= currentPack.length) {
                  const isEn = document.documentElement.getAttribute('data-lang') === 'en';
                  shootBtn.textContent = isEn ? 'Reload Random Pack' : '换一盒随机相纸';
                }
              } else if (isUserClick) {
                reloadRandomPack();
              }
            }

            shootBtn.addEventListener('click', () => shootNext(true));
            hitBtn.addEventListener('click', () => shootNext(true));
            burstBtn.addEventListener('click', () => {
              if (shotIdx >= currentPack.length) reloadRandomPack();
              const iv = setInterval(() => { if (shotIdx >= currentPack.length) { clearInterval(iv); return; } shootNext(false); }, 260);
            });

            ST.create({
              trigger: '#polaroid-sec', scroller: '#site',
              start: 'top 80%', end: 'bottom bottom', scrub: true,
              onUpdate: (self) => {
                const fIdx = Math.min(FRAME_COUNT - 1, Math.floor(Math.min(1, self.progress * 2.2) * (FRAME_COUNT - 1)));
                if (seqImg.dataset.f !== String(fIdx)) { seqImg.dataset.f = String(fIdx); seqImg.src = frameSrcs[fIdx]; }
                const wantShots = Math.min(currentPack.length, Math.floor(Math.max(0, (self.progress - 0.14) / 0.78) * currentPack.length));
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

        // 8) 转场 5：真实 3D 精装访客手记簿封面随滚轮翻开 + 便签依次贴入
        const gbCover = document.getElementById('gb-cover');
        if (gbCover) {
          gsap.fromTo(gbCover,
            { rotateY: 0, opacity: 1 },
            {
              rotateY: -168, opacity: 0, ease: 'power2.inOut',
              scrollTrigger: { trigger: '#notes-sec', scroller: '#site', start: 'top 88%', end: 'top 26%', scrub: true }
            }
          );
        }
        const noteBoard = document.getElementById('cork-board');
        if (noteBoard) {
          setTimeout(() => {
            const notes = gsap.utils.toArray('#cork-board .sticky-note');
            if (!notes.length) return;
            gsap.fromTo(notes,
              { x: -46, y: -18, scale: 1.12, opacity: 0 },
              {
                x: 0, y: 0, scale: 1, opacity: 1, stagger: 0.08, ease: 'power2.out',
                scrollTrigger: { trigger: '#notes-sec', scroller: '#site', start: 'top 70%', end: 'top 18%', scrub: true }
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
