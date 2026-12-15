/* ==========================================================================
   ChenQiyue 的书房 · 2D 丝滑转场与桌边互动系统
   · Lenis 惯性滚动 + GSAP ScrollTrigger（单时钟驱动，不卡顿）
   · 真实单摆物理黄铜拉绳 × View Transitions 圆形光波切昼夜
   · 暗夜鼠标台灯 / 丝绸书签进度轨 / 语境胶囊光标
   · 书架真抽书 + 批注 / 迷你桌面终端 / 软木板便签墙（直连 /api/notes）
   · Ctrl+K 指令面板 / 物理失重坍塌彩蛋 / 探索进度印章 / 活体标签页
   ========================================================================== */
(function initStudy2D() {
  const siteEl = document.getElementById('site');
  if (!siteEl) return;
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TOUCH = window.matchMedia('(hover: none)').matches || window.innerWidth <= 820;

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
    if (n === 5) {
      showToast('已解锁「书房常客」火漆印章 — 感谢你把屋子翻了个遍', '5 / 5');
    } else {
      showToast('发现桌边机关：' + label, n + ' / 5');
    }
  }

  /* -------------------- 1. 纯 Web Audio 合成微音效（零素材） -------------------- */
  const SFX = {
    on: localStorage.getItem('study_sfx') === '1',
    ctx: null,
    rainNode: null,
    rainOn: false,
    ensure() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    },
    click() {
      if (!this.on) return;
      const c = this.ensure(); if (!c) return;
      const t = c.currentTime;
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(1150, t);
      o.frequency.exponentialRampToValueAtTime(240, t + 0.045);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
      o.connect(g).connect(c.destination);
      o.start(t); o.stop(t + 0.06);
    },
    woodTap() {
      if (!this.on) return;
      const c = this.ensure(); if (!c) return;
      const t = c.currentTime;
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(420, t);
      o.frequency.exponentialRampToValueAtTime(160, t + 0.035);
      g.gain.setValueAtTime(0.06, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
      o.connect(g).connect(c.destination);
      o.start(t); o.stop(t + 0.045);
    },
    paperSlap() {
      if (!this.on) return;
      const c = this.ensure(); if (!c) return;
      const buf = c.createBuffer(1, c.sampleRate * 0.07, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.25));
      const src = c.createBufferSource(); src.buffer = buf;
      const flt = c.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = 1400;
      const g = c.createGain(); g.gain.value = 0.09;
      src.connect(flt).connect(g).connect(c.destination);
      src.start();
    },
    toggleRain() {
      const c = this.ensure(); if (!c) return false;
      if (this.rainOn && this.rainNode) {
        try { this.rainNode.stop(); } catch {}
        this.rainNode = null;
        this.rainOn = false;
        return false;
      }
      const len = c.sampleRate * 3;
      const buf = c.createBuffer(1, len, c.sampleRate);
      const ch = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        ch[i] = (b0 + b1 + b2 + w * 0.018) * 0.45;
      }
      const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
      const flt = c.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 950;
      const g = c.createGain(); g.gain.value = 0.09;
      src.connect(flt).connect(g).connect(c.destination);
      src.start();
      this.rainNode = src;
      this.rainOn = true;
      return true;
    }
  };

  /* -------------------- 2. 顶栏实时问候 + ⌘K 与 音效按钮 -------------------- */
  function updateTimeGreeting() {
    const sm = document.querySelector('#site-top .sb small');
    if (!sm) return;
    const now = new Date();
    const h = now.getHours();
    const hh = String(h).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    let line = '一间会呼吸的屋子';
    if (h >= 5 && h < 11) line = `${hh}:${mm} · 早安，窗台刚透进光`;
    else if (h >= 11 && h < 17) line = `${hh}:${mm} · 午后书桌，欢迎坐坐`;
    else if (h >= 17 && h < 21) line = `${hh}:${mm} · 傍晚，台灯刚亮起`;
    else line = `${hh}:${mm} · 深夜书房，为你留着灯`;
    sm.textContent = line;
  }
  updateTimeGreeting();
  setInterval(updateTimeGreeting, 30000);

  const siteTools = document.getElementById('site-tools');
  if (siteTools) {
    const cmdBtn = document.createElement('button');
    cmdBtn.className = 'tbtn glass';
    cmdBtn.id = 'st-cmd';
    cmdBtn.title = '快捷指令面板（Ctrl + K）';
    cmdBtn.innerHTML = '<span>⌘K</span>';
    cmdBtn.addEventListener('click', () => openCmdPalette());
    siteTools.insertBefore(cmdBtn, siteTools.firstChild);

    const sfxBtn = document.createElement('button');
    sfxBtn.className = 'tbtn glass' + (SFX.on ? ' on' : '');
    sfxBtn.id = 'st-sfx';
    sfxBtn.title = '桌边微音效（拉绳 / 翻书 / 便签）';
    sfxBtn.setAttribute('aria-label', '桌边微音效');
    sfxBtn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.8a9 9 0 0 1 0 12.4"/></svg>';
    sfxBtn.addEventListener('click', () => {
      SFX.on = !SFX.on;
      localStorage.setItem('study_sfx', SFX.on ? '1' : '0');
      sfxBtn.classList.toggle('on', SFX.on);
      if (SFX.on) SFX.click();
      showToast(SFX.on ? '桌边微音效已开启' : '桌边微音效已静音');
    });
    siteTools.insertBefore(sfxBtn, document.getElementById('st-theme'));
  }

  /* -------------------- 3. View Transitions 圆形光波切昼夜 -------------------- */
  function toggleThemeWithWave(originX, originY) {
    const themeBtn = document.getElementById('st-theme');
    if (!themeBtn) return;
    const x = typeof originX === 'number' ? originX : window.innerWidth - 110;
    const y = typeof originY === 'number' ? originY : 32;
    const maxR = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    if (!REDUCED && document.startViewTransition) {
      const vt = document.startViewTransition(() => {
        themeBtn.click();
      });
      vt.ready.then(() => {
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${maxR}px at ${x}px ${y}px)`] },
          { duration: 640, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
        );
      }).catch(() => {});
    } else {
      themeBtn.click();
    }
  }

  // 拦截原始 #st-theme 按钮点击，使其也走圆形光波（用标志位避免递归）
  let internalThemeClick = false;
  const rawThemeBtn = document.getElementById('st-theme');
  if (rawThemeBtn) {
    rawThemeBtn.addEventListener('click', (e) => {
      if (internalThemeClick) return;
      e.stopImmediatePropagation();
      const r = rawThemeBtn.getBoundingClientRect();
      internalThemeClick = true;
      toggleThemeWithWave(r.left + r.width / 2, r.top + r.height / 2);
      setTimeout(() => { internalThemeClick = false; }, 50);
    }, true);
  }

  /* -------------------- 4. 0.8s 开场灯泡点亮幕布 -------------------- */
  (function runPreloader() {
    if (REDUCED || sessionStorage.getItem('study_intro_seen') || location.search.includes('goto=')) return;
    sessionStorage.setItem('study_intro_seen', '1');
    const pre = document.createElement('div');
    pre.id = 'study-preloader';
    pre.innerHTML = '<div class="sp-core"><img class="sp-bulb" src="favicon-192.png?v=2" alt=""><span class="sp-cap">ChenQiyue · Study</span></div>';
    document.body.appendChild(pre);
    requestAnimationFrame(() => {
      setTimeout(() => pre.classList.add('lit'), 120);
      setTimeout(() => pre.classList.add('done'), 680);
      setTimeout(() => pre.remove(), 1580);
    });
  })();

  /* -------------------- 5. 右上角物理单摆黄铜拉绳 -------------------- */
  let cordPullCount = 0, cordLastPull = 0;
  (function initPullCord() {
    const wrap = document.createElement('div');
    wrap.id = 'pull-cord-wrap';
    wrap.innerHTML = '<canvas id="pull-cord" width="192" height="440"></canvas>';
    document.body.appendChild(wrap);

    const bubble = document.createElement('div');
    bubble.id = 'cord-bubble';
    document.body.appendChild(bubble);
    let bubbleTimer = null;
    function sayCord(msg) {
      bubble.textContent = msg;
      bubble.classList.add('on');
      clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(() => bubble.classList.remove('on'), 2600);
    }

    const cvs = wrap.querySelector('#pull-cord');
    const ctx = cvs.getContext('2d');
    const W = 96, H = 220;
    const anchor = { x: W / 2, y: 0 };
    const restLen = 104;
    const bob = { x: W / 2 + 12, y: restLen, vx: -1.8, vy: 0 }; // 初始轻轻摆动
    let dragging = false, armed = false;

    cvs.setAttribute('data-ctx', 'PULL ↓');

    function getLocal(e) {
      const r = cvs.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
    }

    cvs.addEventListener('pointerdown', (e) => {
      const p = getLocal(e);
      if (Math.hypot(p.x - bob.x, p.y - bob.y) > 34) return;
      dragging = true;
      armed = false;
      cvs.classList.add('grabbing');
      cvs.setPointerCapture(e.pointerId);
    });
    cvs.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const p = getLocal(e);
      bob.x = Math.max(14, Math.min(W - 14, p.x));
      bob.y = Math.max(46, Math.min(H - 22, p.y));
      bob.vx = 0; bob.vy = 0;
      const len = Math.hypot(bob.x - anchor.x, bob.y - anchor.y);
      if (len > restLen + 36) armed = true;
    });
    function release(e) {
      if (!dragging) return;
      dragging = false;
      cvs.classList.remove('grabbing');
      if (armed) {
        armed = false;
        SFX.click();
        const r = cvs.getBoundingClientRect();
        const wx = r.left + (bob.x / W) * r.width;
        const wy = r.top + (bob.y / H) * r.height;
        internalThemeClick = true;
        toggleThemeWithWave(wx, wy);
        setTimeout(() => { internalThemeClick = false; }, 60);
        unlock('cord', '物理黄铜拉绳');

        const now = Date.now();
        cordPullCount = (now - cordLastPull < 6000) ? cordPullCount + 1 : 1;
        cordLastPull = now;
        if (cordPullCount === 3) sayCord('手感还不错吧？');
        else if (cordPullCount >= 5) {
          cordPullCount = 0;
          sayCord('别拽啦，灯绳快被你拉断了！');
          setTimeout(() => triggerGravityCollapse(), 420);
        }
      }
      bob.vy -= 5.5;
    }
    cvs.addEventListener('pointerup', release);
    cvs.addEventListener('pointercancel', release);

    function draw() {
      if (!dragging) {
        const dx = bob.x - anchor.x;
        const dy = bob.y - anchor.y;
        const dist = Math.hypot(dx, dy) || 1;
        const stretch = dist - restLen;
        const k = 0.085;
        bob.vx += (-dx / dist) * stretch * k;
        bob.vy += (-dy / dist) * stretch * k + 0.58; // 重力
        bob.vx *= 0.93;
        bob.vy *= 0.90;
        bob.x += bob.vx;
        bob.y += bob.vy;
      }

      ctx.save();
      ctx.scale(2, 2);
      ctx.clearRect(0, 0, W, H);
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

      // 柔和的贝塞尔绳子
      const midX = (anchor.x + bob.x) / 2 + (bob.vx * 1.4);
      const midY = (anchor.y + bob.y) / 2 + (dragging ? 2 : 6);
      ctx.beginPath();
      ctx.moveTo(anchor.x, anchor.y);
      ctx.quadraticCurveTo(midX, midY, bob.x, bob.y - 10);
      ctx.strokeStyle = isDark ? 'rgba(226,184,120,0.72)' : 'rgba(92,70,46,0.58)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // 顶部固定黄铜铆钉
      ctx.beginPath();
      ctx.arc(anchor.x, 4, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? '#d9a45b' : '#8b6236';
      ctx.fill();

      // 黄铜坠子（拉过阈值微微泛暖光）
      const grd = ctx.createLinearGradient(bob.x - 7, bob.y - 11, bob.x + 7, bob.y + 11);
      if (armed) {
        grd.addColorStop(0, '#fff2cf');
        grd.addColorStop(1, '#d98a36');
      } else {
        grd.addColorStop(0, isDark ? '#f0c888' : '#c89352');
        grd.addColorStop(1, isDark ? '#9e6828' : '#7b5022');
      }
      ctx.beginPath();
      ctx.roundRect(bob.x - 6, bob.y - 11, 12, 20, 6);
      ctx.fillStyle = grd;
      ctx.fill();
      ctx.strokeStyle = isDark ? 'rgba(255,245,220,0.45)' : 'rgba(40,28,16,0.28)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // 底部小拉环
      ctx.beginPath();
      ctx.arc(bob.x, bob.y + 12, 4.2, 0, Math.PI * 2);
      ctx.strokeStyle = isDark ? '#e6ba74' : '#8c5d2c';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.restore();
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  })();

  /* -------------------- 6. 深夜暖黄台灯手电筒 + 语境胶囊光标 -------------------- */
  if (!TOUCH && !REDUCED) {
    const torch = document.createElement('div');
    torch.id = 'dark-torch';
    document.body.appendChild(torch);

    const cc = document.createElement('div');
    cc.id = 'ctx-cursor';
    cc.innerHTML = '<span class="cc-pill"></span>';
    document.body.appendChild(cc);
    const pill = cc.querySelector('.cc-pill');

    let mx = -100, my = -100, cx = -100, cy = -100;
    window.addEventListener('pointermove', (e) => {
      mx = e.clientX; my = e.clientY;
      torch.style.setProperty('--tx', mx + 'px');
      torch.style.setProperty('--ty', my + 'px');
      cc.classList.add('vis');

      const t = e.target && e.target.closest && e.target.closest('[data-ctx], #projCards .card, #doorway, #open-space, #open-space-2, #life .books .book');
      let label = '';
      if (t) {
        if (t.dataset && t.dataset.ctx) label = t.dataset.ctx;
        else if (t.matches('#projCards .card')) label = 'VIEW ↗';
        else if (t.matches('#doorway, #open-space, #open-space-2')) label = 'ENTER';
        else if (t.matches('#life .books .book')) label = '抽出一看';
      }
      if (label) {
        pill.textContent = label;
        cc.classList.add('labeled');
      } else {
        cc.classList.remove('labeled');
      }
    }, { passive: true });

    (function loopCursor() {
      cx += (mx - cx) * 0.22;
      cy += (my - cy) * 0.22;
      cc.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      requestAnimationFrame(loopCursor);
    })();
  }

  /* -------------------- 7. 丝绸书签进度轨 -------------------- */
  const ribbon = document.createElement('div');
  ribbon.id = 'silk-ribbon';
  ribbon.innerHTML = '<div class="sr-track"><div class="sr-fill"></div></div><div class="sr-meta">00 · 门厅</div>';
  document.body.appendChild(ribbon);
  const srFill = ribbon.querySelector('.sr-fill');
  const srMeta = ribbon.querySelector('.sr-meta');

  function updateRibbon() {
    const max = Math.max(1, siteEl.scrollHeight - siteEl.clientHeight);
    const pct = Math.min(100, Math.max(0, (siteEl.scrollTop / max) * 100));
    srFill.style.height = pct.toFixed(1) + '%';
    const secs = [...document.querySelectorAll('#site section[data-nav]')];
    let cur = '00 · 门厅';
    const mid = siteEl.scrollTop + siteEl.clientHeight * 0.36;
    secs.forEach((s, i) => {
      if (s.offsetTop <= mid) cur = String(i).padStart(2, '0') + ' · ' + s.getAttribute('data-nav');
    });
    srMeta.textContent = cur;
  }
  siteEl.addEventListener('scroll', updateRibbon, { passive: true });
  updateRibbon();

  /* -------------------- 8. 作品卡片 3D 聚光灯扫光（事件委托） -------------------- */
  if (!TOUCH && !REDUCED) {
    siteEl.addEventListener('pointermove', (e) => {
      const card = e.target && e.target.closest && e.target.closest('#projCards .card');
      if (!card) return;
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
      card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
      card.style.transform = `perspective(820px) rotateY(${((px - 0.5) * 7).toFixed(2)}deg) rotateX(${((0.5 - py) * 7).toFixed(2)}deg) translateY(-4px)`;
    });
    siteEl.addEventListener('pointerout', (e) => {
      const card = e.target && e.target.closest && e.target.closest('#projCards .card');
      if (card && !card.contains(e.relatedTarget)) card.style.transform = '';
    });
  }

  /* -------------------- 9. 书架真·抽书交互 + 批注抽屉 -------------------- */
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
      if (next && next.classList.contains('book-note')) {
        next.remove();
        bk.classList.remove('pulled');
        return;
      }
      document.querySelectorAll('#life .books .book-note').forEach((n) => n.remove());
      document.querySelectorAll('#life .books .book.pulled').forEach((b) => b.classList.remove('pulled'));
      bk.classList.add('pulled');
      const note = document.createElement('div');
      note.className = 'book-note';
      note.innerHTML = `${BOOK_NOTES[idx] || '屋子里的每一本书，都留着一点折角和批注。'}<small>书脊批注 · 再次点击收起</small>`;
      bk.after(note);
      SFX.paperSlap();
      unlock('book', '书架抽书批注');
    });
  });

  /* -------------------- 10. 书桌迷你交互终端（嵌入 #about .facts 下方） -------------------- */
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
      <div class="dc-bar"><b>DESK CONSOLE</b><span>点按钮或直接敲命令</span></div>
      <div class="dc-chips">
        <button type="button" class="dc-chip" data-cmd="fortune">抽今日签</button>
        <button type="button" class="dc-chip" data-cmd="coffee">手冲咖啡</button>
        <button type="button" class="dc-chip" data-cmd="rain">窗外微雨</button>
        <button type="button" class="dc-chip" data-cmd="gravity">书桌失重</button>
        <button type="button" class="dc-chip" data-cmd="whoami">whoami</button>
      </div>
      <div class="dc-out" id="dc-out"><div class="dc-line">书桌控制台就绪。输入 help 查看全部暗号。</div></div>
      <form class="dc-input-row" id="dc-form"><span>&gt;</span><input type="text" id="dc-in" placeholder="试试输入 fortune / rain / gravity / enter" autocomplete="off"></form>
    `;
    factsEl.appendChild(con);
    const out = con.querySelector('#dc-out');
    const inp = con.querySelector('#dc-in');

    function printLine(text, isCmd) {
      const d = document.createElement('div');
      d.className = 'dc-line' + (isCmd ? ' dc-cmd' : '');
      d.textContent = text;
      out.appendChild(d);
      out.scrollTop = out.scrollHeight;
    }

    function runConsole(raw) {
      const cmd = (raw || '').trim().toLowerCase();
      if (!cmd) return;
      printLine('> ' + cmd, true);
      if (cmd === 'help') {
        printLine('可用命令：whoami / fortune / coffee / rain / lights / gravity / enter / clear');
      } else if (cmd === 'whoami') {
        printLine('ChenQiyue · 软件工程学生 · 坐标东莞 · 喜欢折腾 AI / 开源 / Web / 3D。');
      } else if (cmd === 'fortune') {
        printLine(FORTUNES[Math.floor(Math.random() * FORTUNES.length)]);
        SFX.paperSlap();
        unlock('fortune', '书桌今日签筒');
      } else if (cmd === 'coffee') {
        printLine('    ( (\n     ) )\n  ........\n  |      |]\n  \\      /\n   `----`  一杯热手冲已端上桌。');
      } else if (cmd === 'rain') {
        const on = SFX.toggleRain();
        con.querySelector('[data-cmd="rain"]').classList.toggle('active', on);
        printLine(on ? '窗外开始下起细雨（纯 Web Audio 实时合成）。' : '雨停了，屋里恢复安静。');
      } else if (cmd === 'lights') {
        toggleThemeWithWave();
        printLine('已为你拨动书房灯光。');
      } else if (cmd === 'gravity') {
        printLine('警告：书桌重力场失效...');
        setTimeout(() => triggerGravityCollapse(), 240);
      } else if (cmd === 'enter') {
        printLine('正在推开书房门...');
        const btn = document.getElementById('open-space');
        if (btn) btn.click();
      } else if (cmd === 'clear') {
        out.innerHTML = '';
      } else {
        printLine(`未识别的暗号「${cmd}」，输入 help 看看能玩什么。`);
      }
    }

    con.querySelectorAll('.dc-chip').forEach((b) => b.addEventListener('click', () => runConsole(b.dataset.cmd)));
    con.querySelector('#dc-form').addEventListener('submit', (e) => {
      e.preventDefault();
      runConsole(inp.value);
      inp.value = '';
    });
  }

  /* -------------------- 11. 2D 软木板手写便签墙（直连 /api/notes） -------------------- */
  const contactSec = document.getElementById('contact');
  if (contactSec) {
    const noteSec = document.createElement('section');
    noteSec.className = 'sec';
    noteSec.id = 'notes-sec';
    noteSec.setAttribute('data-nav', '便签');
    noteSec.innerHTML = `
      <div class="sec-head rv in">
        <span class="idx">05</span><h2>桌角便签墙</h2><p>GUESTBOOK</p>
      </div>
      <div class="cork-grid">
        <form class="cork-composer" id="cork-form">
          <label for="cork-text">留一张便签（会同步出现在 3D 书房的书桌上）</label>
          <textarea id="cork-text" maxlength="160" placeholder="写点什么都行 —— 路过打招呼、吐槽、或者留一句你喜欢的句子..." required></textarea>
          <div style="margin-top:10px">
            <input type="text" id="cork-name" maxlength="24" placeholder="署名（选填，默认 路过的访客）">
          </div>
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
    // 重新编号后面的章节序号
    const cIdx = contactSec.querySelector('.sec-head .idx');
    if (cIdx) cIdx.textContent = '06';
    const bIdx = document.querySelector('#thinking .sec-head .idx');
    if (bIdx) bIdx.textContent = '07';

    let pickedTone = 'p-cream';
    const tones = ['p-cream', 'p-kraft', 'p-sage', 'p-rose'];
    noteSec.querySelectorAll('.paper-swatch').forEach((sw) => {
      sw.addEventListener('click', () => {
        noteSec.querySelectorAll('.paper-swatch').forEach((x) => x.classList.remove('on'));
        sw.classList.add('on');
        pickedTone = sw.dataset.tone;
      });
    });

    const board = noteSec.querySelector('#cork-board');
    function makeCard(item, idx, slap) {
      const div = document.createElement('div');
      const tone = item.tone || tones[idx % tones.length];
      const rot = (((idx * 37) % 7) - 3) * 0.75;
      const trot = (((idx * 19) % 5) - 2) * 1.4;
      div.className = `sticky-note ${tone}` + (slap ? ' slap' : '');
      div.style.setProperty('--rot', rot.toFixed(2) + 'deg');
      div.style.setProperty('--tape-rot', trot.toFixed(1) + 'deg');
      const p = document.createElement('p');
      p.textContent = item.text || '';
      const ft = document.createElement('div');
      ft.className = 'sn-foot';
      const who = document.createElement('span');
      who.textContent = item.author || item.name || '访客';
      const dt = document.createElement('span');
      const ts = item.ts || item.createdAt || item.time || '';
      dt.textContent = ts ? String(ts).slice(0, 10) : '刚刚';
      ft.append(who, dt);
      div.append(p, ft);
      return div;
    }

    async function loadNotes() {
      try {
        const res = await fetch('/api/notes?limit=9');
        if (!res.ok) throw new Error('status ' + res.status);
        const data = await res.json();
        const list = (data.notes || []).filter((n) => n && n.text && !/\uFFFD/.test(n.text));
        board.innerHTML = '';
        if (!list.length) {
          board.appendChild(makeCard({ text: '门没锁，欢迎留下第一张纸条。', author: 'ChenQiyue', ts: '2026' }, 0, false));
          return;
        }
        list.slice(0, 9).forEach((n, i) => board.appendChild(makeCard(n, i, false)));
      } catch {
        board.innerHTML = '';
        board.appendChild(makeCard({ text: '本地预览模式：上线后这里会实时同步书房便签墙。', author: 'ChenQiyue', ts: '2026' }, 0, false));
      }
    }
    loadNotes();

    const form = noteSec.querySelector('#cork-form');
    const txtEl = noteSec.querySelector('#cork-text');
    const nameEl = noteSec.querySelector('#cork-name');
    const btnEl = noteSec.querySelector('#cork-btn');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = txtEl.value.trim();
      const author = nameEl.value.trim() || '路过的访客';
      if (!text) return;
      btnEl.disabled = true;
      btnEl.textContent = '贴上去中...';
      try {
        await fetch('/api/notes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, author })
        });
      } catch {}
      board.prepend(makeCard({ text, author, tone: pickedTone, ts: '刚刚' }, Math.floor(Math.random() * 10), true));
      SFX.paperSlap();
      unlock('note', '软木板拍便签');
      txtEl.value = '';
      btnEl.disabled = false;
      btnEl.textContent = '拍到墙上';
    });
  }

  /* -------------------- 12. 物理重力坍塌彩蛋（可抓取抛扔 + 一键收拾） -------------------- */
  let gravityActive = false;
  let gravityItems = [];
  const restoreBtn = document.createElement('button');
  restoreBtn.id = 'gravity-restore';
  restoreBtn.textContent = '收拾书桌（恢复原样）';
  document.body.appendChild(restoreBtn);

  function restoreGravity() {
    if (!gravityActive) return;
    gravityActive = false;
    restoreBtn.classList.remove('on');
    gravityItems.forEach((it) => {
      it.el.style.transition = 'transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)';
      it.el.style.transform = '';
      it.el.style.position = '';
      it.el.style.zIndex = '';
      it.el.style.cursor = '';
      setTimeout(() => { it.el.style.transition = ''; }, 700);
    });
    gravityItems = [];
    showToast('书桌已收拾整齐');
  }
  restoreBtn.addEventListener('click', restoreGravity);

  function triggerGravityCollapse() {
    if (gravityActive) return;
    const targets = [...document.querySelectorAll('#projCards .card, #about .fact, #life .book, .sticky-note')]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.bottom > 0 && r.top < window.innerHeight + 120;
      });
    if (!targets.length) {
      showToast('滚到作品区或书架区再试试失重彩蛋');
      return;
    }
    gravityActive = true;
    restoreBtn.classList.add('on');
    unlock('gravity', '书桌失重坍塌');

    gravityItems = targets.map((el) => {
      const r = el.getBoundingClientRect();
      return {
        el,
        ox: r.left, oy: r.top, w: r.width, h: r.height,
        x: 0, y: 0,
        vx: (Math.random() - 0.5) * 9,
        vy: -Math.random() * 4,
        rot: 0, vrot: (Math.random() - 0.5) * 3.5,
        grab: false
      };
    });

    gravityItems.forEach((it) => {
      it.el.style.zIndex = '400';
      it.el.style.cursor = 'grab';
      it.el.onpointerdown = (e) => {
        if (!gravityActive) return;
        e.preventDefault();
        it.grab = true;
        it.lx = e.clientX; it.ly = e.clientY;
        const onMove = (ev) => {
          const dx = ev.clientX - it.lx, dy = ev.clientY - it.ly;
          it.x += dx; it.y += dy;
          it.vx = dx * 0.7; it.vy = dy * 0.7;
          it.lx = ev.clientX; it.ly = ev.clientY;
        };
        const onUp = () => {
          it.grab = false;
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      };
    });

    function step() {
      if (!gravityActive) return;
      const floorY = window.innerHeight - 16;
      for (const it of gravityItems) {
        if (!it.grab) {
          it.vy += 0.62;
          it.x += it.vx;
          it.y += it.vy;
          it.rot += it.vrot;
          const bottom = it.oy + it.y + it.h;
          if (bottom > floorY) {
            it.y = floorY - it.oy - it.h;
            it.vy *= -0.42;
            it.vx *= 0.84;
            it.vrot *= 0.78;
            if (Math.abs(it.vy) < 0.8) it.vy = 0;
          }
          const left = it.ox + it.x;
          if (left < 10) { it.x = 10 - it.ox; it.vx *= -0.5; }
          if (left + it.w > window.innerWidth - 10) { it.x = window.innerWidth - 10 - it.w - it.ox; it.vx *= -0.5; }
        }
        it.el.style.transform = `translate3d(${it.x.toFixed(1)}px, ${it.y.toFixed(1)}px, 0) rotate(${it.rot.toFixed(1)}deg)`;
      }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* -------------------- 13. Ctrl + K 极客指令面板 -------------------- */
  const backdrop = document.createElement('div');
  backdrop.id = 'cmd-backdrop';
  backdrop.innerHTML = `
    <div id="cmd-palette" role="dialog" aria-label="快捷指令">
      <div class="cmd-head">
        <input type="text" id="cmd-input" placeholder="输入命令或搜索板块（如：作品、书架、便签、失重、进书房）..." autocomplete="off">
        <kbd>ESC</kbd>
      </div>
      <div class="cmd-list" id="cmd-list"></div>
      <div class="cmd-foot"><span>↑↓ 选择 · Enter 执行</span><span>ChenQiyue Study Palette</span></div>
    </div>
  `;
  document.body.appendChild(backdrop);
  const cmdInput = backdrop.querySelector('#cmd-input');
  const cmdList = backdrop.querySelector('#cmd-list');
  let selIdx = 0;

  const COMMANDS = [
    { name: '推门进入 3D 书房', hint: 'enter', kw: '3d room enter 书房 推门', run: () => document.getElementById('open-space')?.click() },
    { name: '拉动灯绳（切换昼夜光波）', hint: 'lights', kw: 'theme dark light 灯 昼夜 主题', run: () => toggleThemeWithWave() },
    { name: '前往 · 桌子上的作品', hint: '#work', kw: 'projects work 作品 项目', run: () => scrollToSec('#work') },
    { name: '前往 · 架子上的书', hint: '#life', kw: 'books life 书架 阅读', run: () => scrollToSec('#life') },
    { name: '前往 · 桌角便签墙', hint: '#notes-sec', kw: 'notes guestbook 便签 留言', run: () => scrollToSec('#notes-sec') },
    { name: '摇一张今日书房签文', hint: 'fortune', kw: 'fortune 签文 运势', run: () => { scrollToSec('#about'); document.querySelector('[data-cmd="fortune"]')?.click(); } },
    { name: '开启 / 关闭窗外微雨白噪音', hint: 'rain', kw: 'rain music sound 雨声 白噪音', run: () => { const on = SFX.toggleRain(); showToast(on ? '窗外微雨已开启' : '窗外微雨已关闭'); } },
    { name: '彩蛋 · 书桌失重坍塌', hint: 'gravity', kw: 'gravity 失重 彩蛋 物理', run: () => triggerGravityCollapse() },
    { name: '打开复古桌面博客（060929.xyz）', hint: 'blog', kw: 'blog 博客 060929', run: () => window.open('https://060929.xyz', '_blank') }
  ];

  function scrollToSec(sel) {
    const el = document.querySelector(sel);
    if (!el) return;
    if (window.__lenis) window.__lenis.scrollTo(el, { duration: 1.1 });
    else el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderCmds(q) {
    const key = (q || '').trim().toLowerCase();
    const list = COMMANDS.filter((c) => !key || c.name.toLowerCase().includes(key) || c.kw.toLowerCase().includes(key));
    selIdx = 0;
    cmdList.innerHTML = '';
    list.forEach((c, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cmd-item' + (i === 0 ? ' sel' : '');
      b.innerHTML = `<span>${c.name}</span><small>${c.hint}</small>`;
      b.addEventListener('click', () => { closeCmdPalette(); c.run(); });
      cmdList.appendChild(b);
    });
    cmdList._items = list;
  }
  function openCmdPalette() {
    backdrop.classList.add('open');
    cmdInput.value = '';
    renderCmds('');
    setTimeout(() => cmdInput.focus(), 20);
  }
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
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      backdrop.classList.contains('open') ? closeCmdPalette() : openCmdPalette();
    } else if (e.key === 'Escape' && backdrop.classList.contains('open')) {
      closeCmdPalette();
    }
  });

  /* -------------------- 14. 拱门吸入光圈转场增强（不改 3D 逻辑） -------------------- */
  const archWarp = document.createElement('div');
  archWarp.id = 'arch-warp';
  document.body.appendChild(archWarp);
  ['#open-space', '#open-space-2', '#doorway'].forEach((sel) => {
    const el = document.querySelector(sel);
    if (!el) return;
    el.addEventListener('click', () => {
      if (REDUCED) return;
      const r = el.getBoundingClientRect();
      archWarp.style.setProperty('--ax', (r.left + r.width / 2) + 'px');
      archWarp.style.setProperty('--ay', (r.top + r.height / 2) + 'px');
      archWarp.classList.add('go');
      unlock('enter', '推门进入书房');
      setTimeout(() => archWarp.classList.remove('go'), 820);
    }, true);
  });

  /* -------------------- 15. 活体浏览器标签页彩蛋 -------------------- */
  const origTitle = document.title;
  document.addEventListener('visibilitychange', () => {
    document.title = document.hidden ? '书房的灯还亮着呢…' : origTitle;
  });

  /* -------------------- 16. Lenis + GSAP ScrollTrigger（Hiddify 同款单时钟） -------------------- */
  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }

  if (!REDUCED && !TOUCH) {
    Promise.all([
      loadScript('https://cdn.jsdelivr.net/npm/lenis@1.1.18/dist/lenis.min.js'),
      loadScript('https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js')
    ]).then(() => loadScript('https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js'))
      .then(() => {
        if (!window.Lenis || !window.gsap || !window.ScrollTrigger) return;
        const gsap = window.gsap;
        const ST = window.ScrollTrigger;
        gsap.registerPlugin(ST);

        const contentEl = siteEl.querySelector('main.wrap');
        const lenis = new window.Lenis({
          wrapper: siteEl,
          content: contentEl,
          lerp: 0.088,
          wheelMultiplier: 0.95,
          smoothWheel: true
        });
        window.__lenis = lenis;

        lenis.on('scroll', () => {
          ST.update();
          updateRibbon();
        });
        gsap.ticker.add((time) => {
          if (!document.body.classList.contains('mode-space')) lenis.raf(time * 1000);
        });
        gsap.ticker.lagSmoothing(0);

        // 章节标题细线与错峰滑出
        gsap.utils.toArray('#site .sec-head').forEach((hd) => {
          gsap.fromTo(hd,
            { y: 26, opacity: 0.01 },
            {
              y: 0, opacity: 1, duration: 0.72, ease: 'power3.out',
              scrollTrigger: { trigger: hd, scroller: '#site', start: 'top 86%', once: true }
            }
          );
        });

        // 作品卡片丝滑错峰视差浮起
        const cards = gsap.utils.toArray('#projCards .card');
        if (cards.length) {
          gsap.fromTo(cards,
            { y: 34, opacity: 0.01 },
            {
              y: 0, opacity: 1, duration: 0.65, stagger: 0.06, ease: 'power3.out',
              scrollTrigger: { trigger: '#projCards', scroller: '#site', start: 'top 84%', once: true }
            }
          );
        }

        // 门厅右侧拱门轻微滚动视差
        const dw = document.getElementById('doorway');
        if (dw) {
          gsap.to(dw, {
            y: -36,
            ease: 'none',
            scrollTrigger: { trigger: '#hero', scroller: '#site', start: 'top top', end: 'bottom top', scrub: true }
          });
        }
      }).catch(() => {
        // CDN 不可达时静默降级为原生平滑滚动，零报错
      });
  }
})();
