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

  // 移动端/减弱动效兜底：与桌面端共享全部 6 款精致明信片 + 3D 翻面 + 一键保存 PNG！
  if (REDUCED || TOUCH) {
    const pm = document.getElementById('polaroid-mount');
    if (pm) {
      const nowD = new Date();
      const dStr = `${nowD.getFullYear()}.${String(nowD.getMonth() + 1).padStart(2, '0')}.${String(nowD.getDate()).padStart(2, '0')}`;
      const mCards = [
        { idx: 1, title: '午后窗台光束', tag: 'STUDY · NO.01', c1: '#c68344', c2: '#5c3419', quote: '一扇门，开成一间屋子。推门进来，光正好落在橡木地板上。' },
        { idx: 2, title: '深夜留灯书桌', tag: 'MIDNIGHT · NO.02', c1: '#2a221c', c2: '#120e0b', quote: '大部分看起来还不错的点子，都是凌晨两点半一拍脑袋开始敲的。' },
        { idx: 3, title: '好奇心供电灯泡', tag: 'SPARK · NO.03', c1: '#3b2b1d', c2: '#19120c', quote: '看到新鲜想法，第一反应不是有没有用，而是这玩意儿能不能做出来。' },
        { idx: 4, title: '架子上的第 42 本书', tag: 'SHELF · NO.04', c1: '#233830', c2: '#111c18', quote: '有些项目解决问题，有些项目制造问题。我主要负责把它们做出来。' },
        { idx: 5, title: '复古信号站 060929', tag: 'SIGNAL · NO.05', c1: '#2d3142', c2: '#151822', quote: '一直在折腾，偶尔有结果。踩过的坑和凌晨胡言乱语，都留在博客里。' },
        { idx: 6, title: '书房到访纪念凭证', tag: 'PASS · NO.06', c1: '#8c3c22', c2: '#3d190d', quote: '感谢你推门走进 ChenQiyue 的书房。这张明信片只印给此刻的你。' }
      ];
      pm.innerHTML = '<div class="polaroid-studio"><div class="polaroid-cam-col"><div class="polaroid-cam-box"><img src="assets/polaroid/p_22.webp" alt="复古拍立得相机"></div><div class="polaroid-controls"><button type="button" class="p-btn primary" id="m-shoot">拍一张纪念明信片</button></div></div><div class="polaroid-desk" id="m-desk"><div class="polaroid-desk-empty"><span>点击上方按钮印出你的书房明信片（支持翻面保存 PNG）</span></div></div></div>';
      const mDesk = pm.querySelector('#m-desk');
      let mIdx = 0;
      pm.querySelector('#m-shoot')?.addEventListener('click', () => {
        if (mIdx >= mCards.length) { mDesk.querySelectorAll('.p-shot').forEach((x) => x.remove()); mIdx = 0; }
        const pc = mCards[mIdx++];
        mDesk.classList.add('has-shots');
        SFX.shutterMotor(true);
        const c = document.createElement('div');
        c.className = 'p-shot';
        c.innerHTML = `<div class="p-shot-inner"><div class="p-face p-front"><div class="p-img-win" style="--p-c1:${pc.c1};--p-c2:${pc.c2};--dev:1"><div class="pw-top"><span>${pc.tag}</span><span>${dStr}</span></div><div class="pw-bot"><h4>${pc.title}</h4><div class="pw-desc">${pc.quote}</div></div></div><div class="p-chin"><b>${pc.title}</b><button type="button" class="p-flip-btn" data-flip="1">↻ 翻面</button></div></div><div class="p-face p-back"><div class="pc-top"><div class="pc-postmark">POSTCARD · DONGGUAN<br>${dStr}</div><div class="pc-stamp">STUDY<br>2026</div></div><div class="pc-msg">「${pc.quote}」</div><div class="pc-meta">FROM: ChenQiyue 的书房</div><div class="pb-foot"><button type="button" class="p-save-btn" data-msave="1">保存 PNG ↓</button><button type="button" class="p-flip-btn" data-flip="1">↻ 正面</button></div></div></div>`;
        c.querySelectorAll('[data-flip]').forEach((fb) => fb.addEventListener('click', () => c.classList.toggle('flipped')));
        c.querySelector('[data-msave]')?.addEventListener('click', () => {
          const cv = document.createElement('canvas'); cv.width = 800; cv.height = 960;
          const x = cv.getContext('2d'); x.fillStyle = '#faf6ee'; x.fillRect(0, 0, 800, 960);
          const g = x.createLinearGradient(44, 44, 756, 740); g.addColorStop(0, pc.c1); g.addColorStop(1, pc.c2);
          x.fillStyle = g; x.fillRect(44, 44, 712, 680);
          x.fillStyle = '#fff8ea'; x.font = '700 46px Georgia, serif'; x.fillText(pc.title, 72, 600);
          x.font = '400 24px sans-serif'; x.fillText(pc.quote.slice(0, 22), 72, 650);
          x.fillStyle = '#26201a'; x.font = '700 30px Georgia, serif'; x.fillText(`ChenQiyue 的书房 · ${dStr}`, 48, 820);
          const a = document.createElement('a'); a.download = `ChenQiyue-Postcard-0${pc.idx}.png`; a.href = cv.toDataURL('image/png'); a.click();
          showToast('纪念明信片已保存');
        });
        mDesk.appendChild(c);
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
      ['footer', '<span>Powered by Curiosity</span><span class="dot">·</span><span>© 2026 ChenQiyue</span><span class="dot">·</span><span>Handcrafted HTML / CSS / WebGL</span>', true]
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
      if (shootBtn) shootBtn.textContent = isEn ? 'Shoot a Postcard' : '拍一张纪念明信片';
      if (burstBtn) burstBtn.textContent = isEn ? 'Burst All' : '全部连拍';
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
            chenqiyue.ccwu.cc<br>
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

        // 6B) 第 4 幕：独立 Blender 5.0 Cycles 复古拍立得 × 6 款书房纪念明信片（支持一键保存 PNG！）
        const polaroidMount = document.getElementById('polaroid-mount');
        if (polaroidMount && polaroidStage) {
          const nowD = new Date();
          const dateStr = `${nowD.getFullYear()}.${String(nowD.getMonth() + 1).padStart(2, '0')}.${String(nowD.getDate()).padStart(2, '0')}`;
          const timeStr = `${String(nowD.getHours()).padStart(2, '0')}:${String(nowD.getMinutes()).padStart(2, '0')}`;
          const getVisitorNo = () => (document.querySelector('#vc b, #vc strong')?.textContent || '').trim() || '340+';

          const POSTCARDS = [
            {
              idx: 1, title: '午后窗台光束', tag: 'STUDY · NO.01', c1: '#c68344', c2: '#5c3419',
              quote: '一扇门，开成一间屋子。推门进来，光正好落在橡木地板上。',
              art: `<svg class="pw-art" viewBox="0 0 200 180" preserveAspectRatio="xMidYMid slice"><polygon points="62,18 138,18 188,180 12,180" fill="rgba(255,238,195,0.22)"/><path d="M68,125V58a32,32 0 0 1 64,0v67z" fill="none" stroke="rgba(255,244,215,0.65)" stroke-width="2"/><line x1="100" y1="26" x2="100" y2="125" stroke="rgba(255,244,215,0.35)" stroke-width="1.2"/><line x1="68" y1="78" x2="132" y2="78" stroke="rgba(255,244,215,0.35)" stroke-width="1.2"/></svg>`
            },
            {
              idx: 2, title: '深夜留灯书桌', tag: 'MIDNIGHT · NO.02', c1: '#2a221c', c2: '#120e0b',
              quote: '大部分看起来还不错的点子，都是凌晨两点半一拍脑袋开始敲的。',
              art: `<svg class="pw-art" viewBox="0 0 200 180" preserveAspectRatio="xMidYMid slice"><polygon points="96,42 152,180 42,180" fill="rgba(240,182,92,0.18)"/><path d="M76,46 Q98,28 122,46 Z" fill="#e2a254"/><line x1="56" y1="128" x2="146" y2="128" stroke="rgba(242,220,180,0.4)" stroke-width="1.5"/><circle cx="152" cy="36" r="1.6" fill="#f7e2b5"/><circle cx="42" cy="52" r="1.2" fill="#f7e2b5" opacity="0.6"/></svg>`
            },
            {
              idx: 3, title: '好奇心供电灯泡', tag: 'SPARK · NO.03', c1: '#3b2b1d', c2: '#19120c',
              quote: '看到新鲜想法，第一反应不是有没有用，而是这玩意儿能不能做出来。',
              art: `<svg class="pw-art" viewBox="0 0 200 180" preserveAspectRatio="xMidYMid slice"><circle cx="100" cy="72" r="46" fill="rgba(245,192,98,0.16)"/><circle cx="100" cy="72" r="28" fill="none" stroke="rgba(255,235,188,0.72)" stroke-width="1.8"/><rect x="88" y="102" width="24" height="14" rx="3" fill="rgba(226,162,84,0.65)"/><path d="M90,74 L97,62 L103,76 L110,64" fill="none" stroke="#fff3cf" stroke-width="1.6"/></svg>`
            },
            {
              idx: 4, title: '架子上的第 42 本书', tag: 'SHELF · NO.04', c1: '#233830', c2: '#111c18',
              quote: '有些项目解决问题，有些项目制造问题。我主要负责把它们做出来。',
              art: `<svg class="pw-art" viewBox="0 0 200 180" preserveAspectRatio="xMidYMid slice"><rect x="42" y="48" width="22" height="82" rx="3" fill="rgba(200,90,58,0.75)"/><rect x="68" y="38" width="24" height="92" rx="3" fill="rgba(59,138,120,0.75)"/><g transform="rotate(11 112 126)"><rect x="98" y="44" width="24" height="86" rx="3" fill="rgba(242,186,88,0.9)"/></g><line x1="28" y1="132" x2="172" y2="132" stroke="rgba(242,226,196,0.5)" stroke-width="2.5"/></svg>`
            },
            {
              idx: 5, title: '复古信号站 060929', tag: 'SIGNAL · NO.05', c1: '#2d3142', c2: '#151822',
              quote: '一直在折腾，偶尔有结果。踩过的坑和凌晨胡言乱语，都留在博客里。',
              art: `<svg class="pw-art" viewBox="0 0 200 180" preserveAspectRatio="xMidYMid slice"><rect x="52" y="36" width="96" height="74" rx="10" fill="none" stroke="rgba(235,226,208,0.65)" stroke-width="2"/><rect x="64" y="48" width="72" height="46" rx="4" fill="rgba(240,186,102,0.16)" stroke="rgba(240,186,102,0.5)" stroke-width="1.2"/><path d="M74,71 Q86,58 98,71 T126,71" fill="none" stroke="#f5cc8c" stroke-width="1.8"/></svg>`
            },
            {
              idx: 6, title: '书房到访纪念凭证', tag: 'PASS · NO.06', c1: '#8c3c22', c2: '#3d190d',
              quote: '感谢你推门走进 ChenQiyue 的书房。这张明信片只印给此刻的你。',
              art: `<svg class="pw-art" viewBox="0 0 200 180" preserveAspectRatio="xMidYMid slice"><circle cx="100" cy="78" r="42" fill="none" stroke="rgba(255,235,198,0.55)" stroke-width="1.4" stroke-dasharray="4 3"/><circle cx="100" cy="78" r="30" fill="none" stroke="rgba(255,235,198,0.8)" stroke-width="1.6"/><text x="100" y="82" text-anchor="middle" fill="#fff2d6" font-size="11" font-family="monospace" letter-spacing="2">DONGGUAN</text></svg>`
            }
          ];

          function downloadPostcardPNG(pc) {
            const c = document.createElement('canvas');
            c.width = 800; c.height = 960;
            const ctx = c.getContext('2d');
            // 暖白拍立得相纸底
            ctx.fillStyle = '#faf6ee';
            ctx.fillRect(0, 0, 800, 960);
            // 相片画幅
            const g = ctx.createLinearGradient(44, 44, 756, 740);
            g.addColorStop(0, pc.c1); g.addColorStop(1, pc.c2);
            ctx.fillStyle = g;
            ctx.fillRect(44, 44, 712, 680);
            // 极简拱门建筑线框装饰
            ctx.strokeStyle = 'rgba(255, 240, 210, 0.42)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(400, 320, 130, Math.PI, 0);
            ctx.lineTo(530, 560); ctx.lineTo(270, 560); ctx.closePath();
            ctx.stroke();
            // 顶部编号与时间
            ctx.fillStyle = 'rgba(255, 244, 224, 0.85)';
            ctx.font = '600 22px monospace';
            ctx.fillText(pc.tag, 76, 98);
            ctx.textAlign = 'right';
            ctx.fillText(`${dateStr} ${timeStr}`, 724, 98);
            ctx.textAlign = 'left';
            // 画幅内大标题与寄语
            ctx.fillStyle = '#fff8ea';
            ctx.font = '700 48px Georgia, serif';
            ctx.fillText(pc.title, 76, 610);
            ctx.font = '400 24px sans-serif';
            ctx.fillStyle = 'rgba(255, 244, 224, 0.88)';
            ctx.fillText(pc.quote.slice(0, 22), 76, 658);
            if (pc.quote.length > 22) ctx.fillText(pc.quote.slice(22), 76, 692);
            // 底部拍立得白边手写签名 + 邮戳
            ctx.fillStyle = '#26201a';
            ctx.font = '700 32px Georgia, serif';
            ctx.fillText(`ChenQiyue 的书房 · 第 ${getVisitorNo()} 位访客`, 48, 816);
            ctx.fillStyle = '#8c4a27';
            ctx.font = '600 20px monospace';
            ctx.fillText(`POSTMARK · DONGGUAN 23.02°N · chenqiyue.ccwu.cc`, 48, 864);
            const a = document.createElement('a');
            a.download = `ChenQiyue-Study-Postcard-0${pc.idx}.png`;
            a.href = c.toDataURL('image/png');
            a.click();
            showToast('纪念明信片已保存为高清 PNG');
          }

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
                  <button type="button" class="p-btn primary" id="p-shoot-btn">拍一张纪念明信片</button>
                  <button type="button" class="p-btn ghost" id="p-burst-btn">全部连拍</button>
                </div>
                <div class="p-film-meta">POSTCARD <b id="p-film-cnt">00</b> / 0${POSTCARDS.length} · 晃动加速显影 · 翻面可保存 PNG</div>
              </div>
              <div class="polaroid-desk" id="polaroid-desk">
                <div class="polaroid-desk-empty">
                  <span>按下左侧红色快门，印出你的专属书房明信片</span>
                  <span>支持自由拖拽 · 晃动加速显影 · 翻面可下载高清纪念图</span>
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

            const FRAME_COUNT = 24;
            const frameSrcs = Array.from({ length: FRAME_COUNT }, (_, i) => `assets/polaroid/p_${String(i).padStart(2, '0')}.webp`);
            // 懒预加载：滚动靠近拍立得板块前再批量预取 24 帧 WebP，不占首屏带宽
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

            let shotIdx = 0, topZ = 10;

            function ejectPhoto(pc) {
              desk.classList.add('has-shots');
              flashEl.classList.remove('pop'); void flashEl.offsetWidth; flashEl.classList.add('pop');
              SFX.shutterMotor(true);

              const card = document.createElement('div');
              card.className = 'p-shot';
              card.style.zIndex = String(++topZ);
              card.style.left = '-140px'; card.style.top = '175px';
              card.style.transform = 'scale(0.65) rotate(-14deg)';
              card.innerHTML = `
                <div class="p-shot-inner">
                  <div class="p-face p-front">
                    <div class="p-img-win" style="--p-c1:${pc.c1};--p-c2:${pc.c2};--dev:0">
                      ${pc.art}
                      <div class="pw-top"><span>${pc.tag}</span><span>${dateStr}</span></div>
                      <div class="pw-bot"><h4>${pc.title}</h4><div class="pw-desc">${pc.quote}</div></div>
                      <div class="p-dev-badge">显影中 · 晃动加速</div>
                    </div>
                    <div class="p-chin">
                      <b>${pc.title}</b>
                      <button type="button" class="p-flip-btn" data-flip="1">↻ 翻面</button>
                    </div>
                  </div>
                  <div class="p-face p-back">
                    <div class="pc-top">
                      <div class="pc-postmark">POSTCARD · DONGGUAN<br>${dateStr} ${timeStr}</div>
                      <div class="pc-stamp">STUDY<br>2026</div>
                    </div>
                    <div class="pc-msg">「${pc.quote}」</div>
                    <div class="pc-meta">TO: 第 ${getVisitorNo()} 位来访的朋友<br>FROM: ChenQiyue 的书房</div>
                    <div class="pb-foot">
                      <button type="button" class="p-save-btn" data-save="1">保存 PNG ↓</button>
                      <button type="button" class="p-flip-btn" data-flip="1">↻ 正面</button>
                    </div>
                  </div>
                </div>
              `;
              desk.appendChild(card);

              const idx = pc.idx - 1;
              const col = idx % 3, row = Math.floor(idx / 3);
              const deskW = Math.max(440, desk.clientWidth - 224);
              const targetX = Math.round((col / 2) * (deskW - 20) + 10 + (Math.random() - 0.5) * 24);
              const targetY = Math.round(18 + row * 224 + (Math.random() - 0.5) * 18);
              const rot = ((idx % 2 === 0 ? -1 : 1) * (1.5 + Math.random() * 4.2)).toFixed(1);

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

            function shootNext(isUserClick) {
              if (shotIdx < POSTCARDS.length) {
                ejectPhoto(POSTCARDS[shotIdx]);
                shotIdx++;
                cntEl.textContent = String(shotIdx).padStart(2, '0');
                if (shotIdx >= POSTCARDS.length) shootBtn.textContent = '装一盒新明信片';
              } else if (isUserClick) {
                desk.querySelectorAll('.p-shot').forEach((s) => s.remove());
                desk.classList.remove('has-shots');
                shotIdx = 0; cntEl.textContent = '00';
                shootBtn.textContent = '拍一张纪念明信片';
                SFX.click();
              }
            }

            shootBtn.addEventListener('click', () => shootNext(true));
            hitBtn.addEventListener('click', () => shootNext(true));
            burstBtn.addEventListener('click', () => {
              const iv = setInterval(() => { if (shotIdx >= POSTCARDS.length) { clearInterval(iv); return; } shootNext(false); }, 280);
            });

            ST.create({
              trigger: '#polaroid-sec', scroller: '#site',
              start: 'top 80%', end: 'bottom bottom', scrub: true,
              onUpdate: (self) => {
                const fIdx = Math.min(FRAME_COUNT - 1, Math.floor(Math.min(1, self.progress * 2.2) * (FRAME_COUNT - 1)));
                if (seqImg.dataset.f !== String(fIdx)) { seqImg.dataset.f = String(fIdx); seqImg.src = frameSrcs[fIdx]; }
                const wantShots = Math.min(POSTCARDS.length, Math.floor(Math.max(0, (self.progress - 0.14) / 0.78) * POSTCARDS.length));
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
