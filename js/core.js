/* ═══════════════════════════════════════════════════════════════
   BLUETOOTH LAB · core engine
   BTQuest: registry, routing, XP, badges, quiz, canvas helpers, sfx
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const BTQuest = {};
  window.BTQuest = BTQuest;
  const chinese = document.documentElement.lang === 'zh-CN';
  const localize = (en, zh) => chinese ? zh : en;
  BTQuest.localize = localize;

  // The two pages share saved progress and use identical chapter IDs.
  const languageLink = document.querySelector('.lang-switch');
  const languagePage = languageLink.getAttribute('href');
  function syncLanguageLink() {
    languageLink.href = languagePage + location.hash;
  }
  syncLanguageLink();

  /* ───────────── constants ───────────── */
  const STORE_KEY = 'btlab_v1';
  const LEVELS = [
    { xp: 0,    name: localize("Rookie", "蓝牙萌新"),   icon: '◇' },
    { xp: 90,   name: localize("Apprentice", "信号学徒"),   icon: '◈' },
    { xp: 230,  name: localize("Listener", "广播侦听者"), icon: '◉' },
    { xp: 420,  name: localize("Link engineer", "连接工程师"), icon: '⬡' },
    { xp: 650,  name: localize("GATT explorer", "GATT 探险家"), icon: '⬢' },
    { xp: 930,  name: localize("Cryptographer", "加密破译者"), icon: '✦' },
    { xp: 1260, name: localize("Classic expert", "经典协议师"), icon: '✧' },
    { xp: 1650, name: localize("RF expert", "射频大师"),   icon: '❖' },
    { xp: 2100, name: localize("Bluetooth master", "蓝牙宗师"),   icon: '✵' }
  ];

  const BADGES = {
    first_scan:  { em: '📡', title: localize("First scan", "初次扫描"),   desc: localize("Complete the advertising scan lab", "完成第一次广播扫描实验") },
    ch3_done:    { em: '📢', title: localize("Broadcaster", "广播员"),     desc: localize("Send a 31-byte advertising payload", "亲手发出 31 字节广播包") },
    combo5:      { em: '🔥', title: localize("Five in a row", "五连击"),     desc: localize("Answer five checkpoints correctly in a row", "连续答对 5 道检查点") },
    gatt_read:   { em: '🗂️', title: localize("GATT explorer", "GATT 探险家"), desc: localize("Read a characteristic value", "深入特征值并完成一次读取") },
    mtu_full:    { em: '📦', title: localize("Packet pro", "打包大师"),   desc: localize("Increase the MTU to its maximum", "把 MTU 撑到最大值") },
    sec_ok:      { em: '🔐', title: localize("Secure link", "加密大师"),   desc: localize("Complete LE Secure Connections pairing", "完成一次 LE Secure Connections 配对") },
    page_ok:     { em: '🕹️', title: localize("Paging expert", "寻呼专家"),   desc: localize("Page a Classic device and synchronize hopping", "成功寻呼并跳频锁定经典设备") },
    a2dp_ok:     { em: '🎧', title: localize("Audiophile", "耳机发烧友"), desc: localize("Stream audio over A2DP", "体验一次 A2DP 音频流传输") },
    all_done:    { em: '🏆', title: localize("Lab graduate", "通关大师"),   desc: localize("Complete all ten chapters", "完成全部 10 个章节") },
    max_level:   { em: '👑', title: localize("Bluetooth master", "蓝牙宗师"),   desc: localize("Reach the highest level", "达到最高等级") }
  };

  /* ───────────── state ───────────── */
  const defaultState = () => ({
    xp: 0, combo: 0, bestCombo: 0, sound: true,
    badges: {}, done: {}, quizzes: {},
    maxLevel: 0, level: 0
  });
  let state = defaultState();

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) state = Object.assign(defaultState(), JSON.parse(raw));
    } catch (e) { /* ignore */ }
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  }
  BTQuest.save = save;

  BTQuest.state = state;

  /* ───────────── utils ───────────── */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  BTQuest.$ = $; BTQuest.$$ = $$;
  BTQuest.clamp = clamp; BTQuest.lerp = lerp; BTQuest.rand = rand;
  BTQuest.esc = esc; BTQuest.sleep = sleep;

  function levelForXp(xp) {
    let idx = 0;
    for (let i = 0; i < LEVELS.length; i++) if (xp >= LEVELS[i].xp) idx = i;
    return idx;
  }

  /* ───────────── sfx ───────────── */
  const sfx = (() => {
    let ac = null;
    function ctx() {
      if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
      if (ac && ac.state === 'suspended') ac.resume();
      return ac;
    }
    function tone(freq, dur, type, gain, delay) {
      if (!state.sound) return;
      const a = ctx(); if (!a) return;
      const t0 = a.currentTime + (delay || 0);
      const o = a.createOscillator(), g = a.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(gain || 0.06, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(a.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    }
    return {
      click() { tone(880, 0.05, 'triangle', 0.03); },
      tick() { tone(1400, 0.03, 'square', 0.012); },
      correct() { tone(660, 0.12, 'sine', 0.06); tone(990, 0.18, 'sine', 0.06, 0.1); },
      wrong() { tone(220, 0.18, 'sawtooth', 0.05); tone(160, 0.22, 'sawtooth', 0.04, 0.12); },
      unlock() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.05, i * 0.09)); },
      levelup() { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.3, 'sine', 0.06, i * 0.1)); },
      scan() { tone(1200, 0.06, 'sine', 0.025); },
      connect() { tone(440, 0.1, 'triangle', 0.05); tone(880, 0.16, 'triangle', 0.05, 0.1); },
      boot() { tone(330, 0.4, 'sine', 0.03); tone(660, 0.6, 'sine', 0.025, 0.15); }
    };
  })();
  BTQuest.sfx = sfx;

  /* ───────────── toast ───────────── */
  function toast(msg, opts) {
    opts = opts || {};
    const layer = $('#toast-layer'); if (!layer) return;
    const t = document.createElement('div');
    t.className = 'toast' + (opts.badge ? ' badge' : '');
    t.innerHTML = `<span class="t-icon">${opts.icon || (opts.badge ? '🏅' : '✦')}</span>
      <span>${msg}</span>${opts.xp ? `<span class="t-xp">+${opts.xp} XP</span>` : ''}`;
    layer.appendChild(t);
    setTimeout(() => { t.classList.add('leave'); setTimeout(() => t.remove(), 320); }, opts.duration || 3000);
  }
  BTQuest.toast = toast;

  /* ───────────── XP / levels ───────────── */
  function awardXP(n, reason) {
    state.xp += n;
    save(); renderHUD();
    toast(reason || localize("XP earned", "获得经验"), { xp: n, icon: '⚡' });
    const newLevel = levelForXp(state.xp);
    if (newLevel > state.level) {
      state.level = newLevel;
      if (state.level > (state.maxLevel || 0)) state.maxLevel = state.level;
      save();
      showLevelUp(newLevel);
    }
    if (state.xp >= LEVELS[LEVELS.length - 1].xp) unlockBadge('max_level');
  }
  BTQuest.awardXP = awardXP;

  function showLevelUp(level) {
    const L = LEVELS[level];
    const el = $('#levelup');
    $('#levelup-level').textContent = 'Lv.' + (level + 1);
    $('#levelup-name').textContent = L.name;
    el.hidden = false;
    sfx.levelup();
    burst(window.innerWidth / 2, window.innerHeight / 2, 70, ['#a9761f', '#1f7a8c', '#b04a3f', '#3c7a52']);
  }

  /* ───────────── badges ───────────── */
  function unlockBadge(id) {
    if (!BADGES[id] || state.badges[id]) return false;
    state.badges[id] = Date.now();
    save();
    const b = BADGES[id];
    toast(`${localize("Badge unlocked ·", "成就解锁 ·")} <b>${b.title}</b>`, { badge: true, icon: b.em, duration: 3600 });
    sfx.unlock();
    burst(window.innerWidth - 160, 120, 30, ['#a9761f', '#d9b673', '#1f7a8c']);
    renderHUD();
    return true;
  }
  BTQuest.unlockBadge = unlockBadge;

  /* mark a chapter complete from inside a lab experiment */
  function complete(chId, silent) {
    const ch = chapters.find(c => c.id === chId);
    if (!ch || state.done[chId]) return false;
    state.done[chId] = Date.now();
    save();
    if (!silent) {
      awardXP(ch.xp || 60, localize("Chapter complete ·  ", "章节完成 · ") + ch.nav);
      const hero = $('.ch-hero'); if (hero && currentId === chId) hero.classList.add('done');
      if (ch.onComplete) { try { ch.onComplete(); } catch (e) {} }
      showClearReport(ch);
    }
    refreshNav();
    refreshObjectives();
    return true;
  }
  BTQuest.complete = complete;
  function refreshObjectives() {
    if (!currentId || currentId === 'campaign') return;
    const ch = chapters.find(c => c.id === currentId);
    if (ch) mountObjectives(ch);
  }
  BTQuest.refreshObjectives = refreshObjectives;

  /* ───────────── 过关战报 ───────────── */
  const PART_LABELS = {
    radio: localize("RF antenna", "射频天线"), stack: localize("Baseband chip", "基带芯片"), adv: localize("Advertising signal", "广播波形"), conn: localize("Radio link", "连接链路"),
    hopping: localize("Hop sequence", "跳频轨迹"), gatt: localize("Attribute table", "属性表"), security: localize("Encryption shield", "加密护盾"),
    classic: localize("Audio waveform", "音频波形"), profiles: localize("Nameplate", "产品铭牌"), boss: localize("Enclosure", "成品外壳")
  };

  function showClearReport(ch) {
    let el = $('#clear-report');
    if (!el) {
      el = document.createElement('div');
      el.id = 'clear-report';
      el.innerHTML = `<div class="cr-card">
        <div class="cr-stamp">MISSION CLEAR</div>
        <div class="cr-part" id="cr-part"></div>
        <div class="cr-title" id="cr-title"></div>
        <div class="cr-line"></div>
        <p class="cr-desc" id="cr-desc"></p>
        <div class="cr-actions">
          <button class="btn ghost" id="cr-back">${localize("Overview", "回总览")}</button>
          <button class="btn primary" id="cr-next">${localize("Next part →", "下一个部件 →")}</button>
        </div>
      </div>`;
      document.body.appendChild(el);
      el.addEventListener('click', e => { if (e.target === el) el.hidden = true; });
      $('#cr-back').addEventListener('click', () => { el.hidden = true; go('campaign'); });
      // 点按报本体（非按钮）也回到总览，强化“看设备变强”的反馈
      el.addEventListener('click', e => {
        if (e.target.closest('.cr-actions')) return;
        el.hidden = true; go('campaign');
      });
    }
    const part = PART_LABELS[ch.id] || localize("New part", "新部件");
    $('#cr-title').textContent = `${ch.num} · ${ch.nav}`;
    $('#cr-part').innerHTML = `<span class="cr-part-ico">✦</span> ${localize("Installed", "已装上")} <b>${part}</b>`;
    $('#cr-desc').textContent = ch.nextHint || localize("Move on to add another part to your device.", "继续下一关，让设备再长出一个部件。");
    const idx = chapters.findIndex(c => c.id === ch.id);
    const next = chapters[idx + 1];
    const nextBtn = $('#cr-next');
    nextBtn.textContent = next ? `${localize("Next · ", "下一关：")}${next.nav} →` : localize("View overview →", "查看总览 →");
    nextBtn.onclick = () => { el.hidden = true; next ? go(next.id) : go('campaign'); };
    el.hidden = false;
    sfx.unlock();
    burst(window.innerWidth / 2, window.innerHeight / 2, 60, ['#1f7a8c', '#a9761f', '#3c7a52']);
    save();
  }
  BTQuest.showClearReport = showClearReport;

  /* ───────────── fx (confetti) ───────────── */
  let fxParts = [], fxRunning = false;
  function fxCanvas() { return $('#fx-canvas'); }
  function burst(x, y, n, colors) {
    const c = fxCanvas(); if (!c) return;
    c.width = window.innerWidth; c.height = window.innerHeight;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = rand(2, 9);
      fxParts.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - rand(1, 4),
        life: 1, decay: rand(0.008, 0.02), size: rand(2, 5),
        color: colors[(Math.random() * colors.length) | 0], rot: rand(0, 6.3), vr: rand(-0.2, 0.2)
      });
    }
    if (!fxRunning) { fxRunning = true; requestAnimationFrame(fxTick); }
  }
  function fxTick() {
    const c = fxCanvas(); if (!c) { fxRunning = false; return; }
    if (c.width !== window.innerWidth) { c.width = window.innerWidth; c.height = window.innerHeight; }
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    fxParts = fxParts.filter(p => p.life > 0);
    fxParts.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.vy += 0.22; p.vx *= 0.99;
      p.life -= p.decay; p.rot += p.vr;
      ctx.save();
      ctx.globalAlpha = Math.max(p.life, 0);
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 1.6);
      ctx.restore();
    });
    if (fxParts.length) requestAnimationFrame(fxTick);
    else { fxRunning = false; ctx.clearRect(0, 0, c.width, c.height); }
  }
  window.addEventListener('resize', () => {
    const c = fxCanvas(); if (c) { c.width = window.innerWidth; c.height = window.innerHeight; }
  });

  /* ───────────── 阅读进度条 ───────────── */
  let readRaf = 0;
  function updateReadProgress() {
    readRaf = 0;
    const bar = document.querySelector('#read-progress i');
    if (!bar) return;
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const y = window.scrollY || doc.scrollTop || 0;
    const pct = max > 8 ? Math.min(1, Math.max(0, y / max)) : 0;
    bar.style.width = (pct * 100).toFixed(2) + '%';
    bar.style.opacity = y > 40 ? '1' : '0';
  }
  window.addEventListener('scroll', () => {
    if (!readRaf) readRaf = requestAnimationFrame(updateReadProgress);
  }, { passive: true });
  window.addEventListener('resize', updateReadProgress);

  /* ───────────── canvas animation helper ───────────── */
  /* BTQuest.canvas(canvasEl, { height, draw(ctx,w,h,t,dt) }) */
  function canvas(el, opts) {
    opts = opts || {};
    const ctx = el.getContext('2d');
    const H = opts.height || 320;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 300, h = H, raf = 0, visible = true, disposed = false;
    let lastT = performance.now();

    function resize() {
      const rect = el.getBoundingClientRect();
      w = Math.max(rect.width, 10);
      el.style.height = H + 'px';
      el.width = Math.round(w * dpr);
      el.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (opts.onResize) opts.onResize(w, H);
    }
    resize();

    let ro = null;
    if (window.ResizeObserver) {
      ro = new ResizeObserver(() => resize());
      ro.observe(el);
    }

    let io = null;
    if (window.IntersectionObserver) {
      io = new IntersectionObserver(entries => {
        entries.forEach(e => {
          visible = e.isIntersecting;
          // 重新可见时立刻补一帧，避免停在空白画布
          if (visible) { try { opts.draw(ctx, w, h, performance.now(), 16); } catch (err) {} }
        });
      }, { threshold: 0, rootMargin: '200px' });
      io.observe(el);
    }

    function frame(t) {
      if (disposed) return;
      const dt = Math.min(t - lastT, 60); lastT = t;
      if (visible) {
        ctx.clearRect(0, 0, w, h);
        try { opts.draw(ctx, w, h, t, dt); } catch (e) { /* guard */ }
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    // 首帧兜底：即使 IntersectionObserver 还没回调 / 文档被判定为隐藏，也至少画一次
    setTimeout(() => { if (!disposed) { try { ctx.clearRect(0, 0, w, h); opts.draw(ctx, w, h, performance.now(), 16); } catch (e) {} } }, 60);

    return {
      get w() { return w; }, get h() { return h; }, ctx,
      redraw() { resize(); },
      dispose() { disposed = true; cancelAnimationFrame(raf); if (ro) ro.disconnect(); if (io) io.disconnect(); }
    };
  }
  BTQuest.canvas = canvas;

  /* ───────────── small helpers for chapters ───────────── */
  function logLine(container, text, cls) {
    if (!container) return;
    const now = new Date();
    const ts = now.toTimeString().slice(0, 8);
    const line = document.createElement('div');
    line.className = 'log-line';
    line.innerHTML = `<span class="t">${ts}</span><span class="${cls || ''}">${text}</span>`;
    container.appendChild(line);
    container.scrollTop = container.scrollHeight;
    while (container.children.length > 60) container.removeChild(container.firstChild);
  }
  BTQuest.log = logLine;

  function bindGroup(groupEl, onPick) {
    $$('button', groupEl).forEach(b => {
      b.addEventListener('click', () => {
        $$('button', groupEl).forEach(x => x.classList.toggle('on', x === b));
        sfx.click();
        onPick(b);
      });
    });
  }
  BTQuest.bindGroup = bindGroup;

  /* ───────────── chapters registry ───────────── */
  const chapters = [];
  BTQuest.chapters = chapters;
  BTQuest.register = function (ch) { chapters.push(ch); };

  /* ───────────── nav & routing ───────────── */
  let currentId = null;
  let cleanupFn = null;

  function buildNav() {
    const nav = $('#chapter-nav'); if (!nav) return;
    const shortEn = ch => {
      const seg = (ch.navEn || '').split('·')[0].trim();
      const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!seg || norm(ch.nav).indexOf(norm(seg)) !== -1) return '';
      return seg;
    };
    nav.innerHTML = chapters.map((ch, i) => `
      <button class="nav-item" data-ch="${ch.id}">
        <span class="nav-num">${ch.num}</span>
        <span class="nav-text">
          <span class="nav-label">${esc(ch.nav)}</span>
          <span class="nav-en">${esc(shortEn(ch))}</span>
        </span>
        <span class="nav-dot"></span>
      </button>`).join('');
    $$('.nav-item', nav).forEach(btn => {
      btn.addEventListener('click', () => go(btn.dataset.ch));
    });
    refreshNav();
  }

  function refreshNav() {
    $$('.nav-item').forEach(btn => {
      const ch = chapters.find(c => c.id === btn.dataset.ch);
      if (!ch) return;
      btn.classList.toggle('active', ch.id === currentId);
      btn.classList.toggle('done', !!state.done[ch.id]);
    });
    const cb = $('#btn-campaign'); if (cb) cb.classList.toggle('on', currentId === 'campaign');
    const done = Object.keys(state.done).filter(k => chapters.some(c => c.id === k)).length;
    const pct = chapters.length ? Math.round(done / chapters.length * 100) : 0;
    $('#overall-pct').textContent = pct + '%';
    $('#overall-fill').style.width = pct + '%';
    if (done === chapters.length && chapters.length) unlockBadge('all_done');
  }

  function go(id, opts) {
    opts = opts || {};
    if (id === 'campaign') { goCampaign(opts); return; }
    const idx = chapters.findIndex(c => c.id === id);
    if (idx === -1) return;
    const ch = chapters[idx];
    if (cleanupFn) { try { cleanupFn(); } catch (e) {} cleanupFn = null; }
    currentId = id;
    $('#stage-footer').hidden = false;

    if (location.hash !== '#' + id && !opts.noHash) {
      history.replaceState(null, '', '#' + id);
    }

    syncLanguageLink();
    const accent = ch.accent || '#00e5ff';
    const accent2 = ch.accent2 || '#8b5cff';
    const view = $('#chapter-view');
    const isClassic = ch.id && ch.id.indexOf('classic') === 0;
    view.innerHTML = `
      <div class="ch-hero" style="--ch-accent:${accent};--ch-accent2:${accent2};--ch-glow:${hexA(accent, 0.07)}">
        <div class="ch-hero-top">
          <span class="ch-kicker ${isClassic ? 'classic' : ''}">${esc(ch.kicker || '')}</span>
          <span class="ch-xp">CHAPTER ${ch.num} / ${String(chapters.length).padStart(2, '0')}</span>
          <span class="ch-done-tag">${localize("✓ Complete", "✓ 已完成")}</span>
        </div>
        <h1 class="ch-title">${ch.title}</h1>
        <div class="ch-title-en">${esc(ch.titleEn || '')}</div>
        <p class="ch-lead">${ch.lead || ''}</p>
        ${ch.goal ? `<div class="ch-goal"><span class="cg-tag">${localize("Goal", "任务目标")}</span><span class="cg-text">${ch.goal}</span><span class="cg-stars">${localize("★ First try = 3 stars", "★ 全对不失误 = 3 星")}</span></div>` : ''}
      </div>
      <div class="ch-rule"></div>
      <div class="ch-body">
        <div class="ch-main">
          <div id="ch-content">${ch.content ? ch.content() : ''}</div>
          <div id="ch-quiz-zone"></div>
          <div class="ch-endnote">
            <div class="en-text">${localize("★ Finish the lab · ★★ Pass every checkpoint · ★★★ Get every answer right on your first try", "完成检查点后本关自动结算 · 打分规则：实验 ★ / 全对 ★★ / 全程无错 ★★★")}</div>
            <button class="btn ghost small" data-goto="campaign">${localize("Back to overview →", "回到战役总览 →")}</button>
          </div>
        </div>
        <aside class="ch-side">
          <div id="ch-objectives"></div>
          <div id="ch-takeaway">${ch.takeaway ? renderTakeaway(ch, idx) : ''}</div>
        </aside>
      </div>
    `;

    if (state.done[id]) view.querySelector('.ch-hero').classList.add('done');

    mountQuizzes(ch);

    // apply reveal
    setupReveal(view);

    if (ch.mount) {
      try { cleanupFn = ch.mount(view) || null; } catch (e) { console.error('mount error', ch.id, e); }
    }


    // footer
    $('#btn-prev').disabled = idx === 0;
    const nextBtn = $('#btn-next');
    if (idx === chapters.length - 1) {
      nextBtn.textContent = localize("🎉 All done", "🎉 全部通关");
      nextBtn.disabled = false;
    } else {
      const nx = chapters[idx + 1];
      nextBtn.textContent = (PART_LABELS[nx.id] ? `${localize("Next part · ", "下一个部件：")}${PART_LABELS[nx.id]} →` : localize("Next chapter →", "下一关 →"));
      nextBtn.disabled = false;
    }
    $('#footer-mid').textContent = `CHAPTER ${ch.num} · ${ch.navEn || ''}`;

    layoutColumns(view);
    mountObjectives(ch);
    requestAnimationFrame(updateReadProgress);
    refreshNav();
    buildToc(idx);
    window.scrollTo({ top: 0, behavior: opts.instant ? 'auto' : 'smooth' });
    if (!opts.instant) sfx.click();
  }
  BTQuest.go = go;

  /* ───────────── 宽屏双栏：文字在左，实验在右 ───────────── */
  function layoutColumns(view) {
    const content = view.querySelector('#ch-content');
    if (!content) return;
    if (content.dataset.laid === '2') return;
    const wide = window.matchMedia('(min-width: 1400px)').matches;

    // 抽出所有实验块（.lab 的父级 .block），保留它们在文中的位置做占位
    const blocks = Array.from(content.querySelectorAll(':scope > .block'));
    const labs = blocks.filter(b => b.querySelector('.lab'));
    if (!labs.length) return;

    if (!wide) {
      // 窄屏：确保回到单栏
      content.classList.remove('two-col');
      labs.forEach(b => { b.style.display = ''; });
      content.dataset.laid = '1';
      return;
    }

    content.classList.add('two-col');
    // 右栏顺序：实验 → 任务清单（main 里的 objectives 后面会插进来）
    const right = document.createElement('div');
    right.className = 'col-labs';
    right.id = 'col-labs';
    labs.forEach(b => {
      b.remove();
      right.appendChild(b);
    });
    content.appendChild(right);
    content.dataset.laid = '2';
  }
  BTQuest.layoutColumns = layoutColumns;

  // 窗口跨过 1400px 断点时重新分栏
  let colMq = null;
  function watchColumns() {
    if (!window.matchMedia) return;
    colMq = window.matchMedia('(min-width: 1400px)');
    const onChange = () => {
      const view = $('#chapter-view');
      const content = view && view.querySelector('#ch-content');
      if (!content) return;
      // 还原：把实验块放回内容里，再重新布局
      const right = content.querySelector('.col-labs');
      if (right) {
        Array.from(right.children).forEach(b => content.insertBefore(b, right));
        right.remove();
      }
      content.dataset.laid = '';
      content.classList.remove('two-col');
      layoutColumns(view);
    };
    if (colMq.addEventListener) colMq.addEventListener('change', onChange);
    else colMq.addListener(onChange);
  }
  BTQuest.watchColumns = watchColumns;

  /* ───────────── sidebar mini-TOC for current chapter ───────────── */
  let tocObserver = null;

  function buildToc(idx) {
    const nav = $('#chapter-nav'); if (!nav) return;
    // 清掉旧的目录
    Q_destroyToc();
    const activeBtn = nav.querySelector('.nav-item.active');
    if (!activeBtn) return;

    const view = $('#chapter-view');
    const blocks = $$('.block', view).filter(b => b.querySelector('.block-title'));
    if (!blocks.length) return;

    const toc = document.createElement('div');
    toc.className = 'side-toc';
    blocks.forEach((b, i) => {
      const titleEl = b.querySelector('.block-title');
      const numEl = b.querySelector('.block-num');
      const num = numEl ? numEl.textContent.split('/')[0].trim() : '';
      const isLab = num.indexOf('LAB') === 0;
      const label = titleEl.textContent.trim();
      b.id = 'sec-' + i;
      const a = document.createElement('button');
      a.className = 'toc-link' + (isLab ? ' toc-lab' : '');
      a.dataset.sec = 'sec-' + i;
      a.innerHTML = `${isLab ? '<span class="toc-dot"></span>' : ''}<span class="toc-t">${label}</span>`;
      a.title = label;
      a.addEventListener('click', () => {
        const hud = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--hud-h')) || 76;
        const top = b.getBoundingClientRect().top + window.scrollY - hud - 14;
        window.scrollTo({ top, behavior: 'smooth' });
      });
      toc.appendChild(a);
    });
    activeBtn.after(toc);

    // 滚动高亮
    tocObserver = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          $$('.toc-link', toc).forEach(a => a.classList.toggle('on', a.dataset.sec === e.target.id));
        }
      });
    }, { rootMargin: '-90px 0px -65% 0px', threshold: 0 });
    blocks.forEach(b => tocObserver.observe(b));
  }

  function Q_destroyToc() {
    if (tocObserver) { tocObserver.disconnect(); tocObserver = null; }
    const old = document.querySelector('.side-toc');
    if (old) old.remove();
  }

  function goCampaign(opts) {
    if (cleanupFn) { try { cleanupFn(); } catch (e) {} cleanupFn = null; }
    currentId = 'campaign';
    $('#stage-footer').hidden = true;
    Q_destroyToc();
    if (!opts || !opts.noHash) history.replaceState(null, '', '#campaign');
    const view = $('#chapter-view');
    view.innerHTML = '';
    syncLanguageLink();
    if (window.BTQuest.goCampaign) window.BTQuest.goCampaign();
    $('#btn-prev').disabled = true;
    $('#btn-next').disabled = true;
    $('#footer-mid').textContent = 'CAMPAIGN OVERVIEW';
    $$('.nav-item').forEach(b => b.classList.toggle('active', false));
    const cb = $('#btn-campaign'); if (cb) cb.classList.add('on');
  }
  BTQuest.goCampaignRoute = goCampaign;

  /* ───────────── 关卡任务清单 ───────────── */
  function mountObjectives(ch) {
    const zone = $('#ch-objectives'); if (!zone) return;
    // 宽屏时任务清单并入右侧实验栏顶部，紧随实验之后
    const rightCol = $('#col-labs');
    if (rightCol && window.matchMedia('(min-width: 1400px)').matches) {
      rightCol.appendChild(zone);
    }
    const list = ch.quizzes || (ch.quiz ? [ch.quiz] : []);
    const labDone = !!state.done[ch.id];
    const items = [{ label: ch.goalShort || localize("Finish this lab", "完成本章实验"), done: labDone, target: '.lab' }]
      .concat(list.map((q, i) => {
        const rec = state.quizzes[ch.id + ':' + i];
        return { label: localize("Checkpoint  ", "检查点 ") + (i + 1), done: !!(rec && rec.correct), target: '.quiz[data-qi="' + i + '"]' };
      }));
    const doneN = items.filter(i => i.done).length;
    zone.innerHTML = `<div class="obj-panel">
      <div class="obj-head">
        <span class="obj-title">${localize("Tasks", "任务清单")}</span>
        <span class="obj-count">${doneN} / ${items.length}</span>
        <div class="obj-prog"><i style="width:${doneN / items.length * 100}%"></i></div>
      </div>
      <div class="obj-list">${items.map(i => `
        <button class="obj-item ${i.done ? 'done' : ''}" data-target="${i.target}">
          <span class="obj-tick">${i.done ? '✓' : '○'}</span>
          <span>${i.label}</span>
          <span class="obj-go">↓</span>
        </button>`).join('')}
      </div>
      <div class="obj-note">${doneN === items.length
        ? localize("Complete · Part installed", "全部完成 · 这一关的设备部件已装好")
        : localize("Finish all tasks to install this part.", "全部完成后即可点亮左侧战报")}</div>
    </div>`;
    $$('.obj-item', zone).forEach(b => b.addEventListener('click', () => {
      const v = $('#chapter-view');
      const t = v && v.querySelector(b.dataset.target);
      if (!t) return;
      const hud = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--hud-h')) || 76;
      window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - hud - 14, behavior: 'smooth' });
      t.classList.add('pulse-once');
      setTimeout(() => t.classList.remove('pulse-once'), 1200);
    }));
  }

  /* ───────────── 星级 ───────────── */
  function computeStars(chId) {
    const ch = chapters.find(c => c.id === chId);
    if (!ch) return 0;
    const list = ch.quizzes || (ch.quiz ? [ch.quiz] : []);
    const labs = (ch.labs || 1);
    const qs = list.filter((_, i) => state.quizzes[chId + ':' + i] && state.quizzes[chId + ':' + i].correct).length;
    const labDone = !!state.done[chId];
    let s = 0;
    if (labDone || qs > 0) s = 1;
    if (labDone && list.length && qs === list.length) s = 2;
    if (labDone && list.length && qs === list.length && (state.perfect || {})[chId]) s = 3;
    state.stars = state.stars || {};
    if (s > (state.stars[chId] || 0)) state.stars[chId] = s;
    save();
    return state.stars[chId];
  }
  BTQuest.computeStars = computeStars;
  BTQuest.starsFor = id => (state.stars && state.stars[id]) || 0;

  function hexA(hex, a) {    const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!m) return 'rgba(0,229,255,' + a + ')';
    return `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${a})`;
  }
  BTQuest.hexA = hexA;

  function renderTakeaway(ch, idx) {
    const next = chapters[idx + 1];
    return `<div class="takeaway reveal">
      <h3>${localize("What you earned", "本关战利品")}</h3>
      <ul>${(ch.takeaway || []).map(t => `<li>${t}</li>`).join('')}</ul>
      <div class="cta">
        <span>${ch.nextHint || localize("Explore the next layer when you are ready.", "准备好后，继续深入协议栈。")}</span>
        ${next ? `<button class="btn primary small" data-goto="${next.id}">${localize("Next chapter →", "前往下一章 →")}</button>` : ''}
      </div>
    </div>`;
  }

  function setupReveal(root) {
    const els = $$('.reveal', root);
    if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0, rootMargin: '0px 0px -8% 0px' });
    els.forEach(e => io.observe(e));

    // 兜底：视口内的立刻显示；另外 1.2s 后仍未显示的（例如被移进右栏、位置计算异常）直接显示
    els.forEach(e => { if (e.getBoundingClientRect().top < window.innerHeight) e.classList.add('in'); });
    setTimeout(() => { els.forEach(e => e.classList.add('in')); }, 1200);
  }

  /* ───────────── quizzes ───────────── */
  function mountQuizzes(ch) {
    const zone = $('#ch-quiz-zone'); if (!zone) return;
    const list = ch.quizzes || (ch.quiz ? [ch.quiz] : []);
    if (!list.length) return;
    zone.innerHTML = list.map((q, i) => `
      <div class="quiz reveal" data-qi="${i}">
        <div class="quiz-head">
          <span class="quiz-badge">CHECKPOINT ${String(i + 1).padStart(2, '0')}</span>
          <span class="quiz-badge" style="color:var(--muted);border-color:var(--line)">${localize("+25 XP if correct", "答对 +25 XP")}</span>
        </div>
        <div class="quiz-q"><span class="q-tag">${esc(q.tag || localize("Check your understanding", "验证你的理解"))}</span>${q.q}</div>
        <div class="quiz-opts">
          ${q.opts.map((o, oi) => `<button class="quiz-opt" data-oi="${oi}"><span class="opt-key">${'ABCD'[oi]}</span><span>${o}</span></button>`).join('')}
        </div>
        <div class="quiz-explain"></div>
        <div class="quiz-foot"><span class="qf-status">${localize("Unanswered", "未作答")}</span><span>COMBO ×${state.combo}</span></div>
      </div>`).join('');

    $$('.quiz', zone).forEach(qEl => {
      const qi = +qEl.dataset.qi;
      const q = list[qi];
      const key = ch.id + ':' + qi;
      const already = state.quizzes[key];
      const opts = $$('.quiz-opt', qEl);
      const explain = $('.quiz-explain', qEl);
      const status = $('.qf-status', qEl);

      function reveal(correct, picked) {
        opts.forEach((b, i) => {
          b.disabled = true;
          if (i === q.answer) b.classList.add('correct');
          else if (i === picked) b.classList.add('wrong');
          else b.classList.add('dim');
        });
        explain.innerHTML = `<b>${correct ? localize("✓ Correct. ", "✓ 正确。") : localize("× Try again. ", "× 再想想。")}</b>${q.explain}`;
        explain.classList.add('show');
        status.textContent = correct ? localize("✓ Passed", "✓ 已通过") : localize("△ Answer shown", "△ 已揭示答案");
        status.style.color = correct ? 'var(--green)' : 'var(--gold)';
      }

      if (already) {
        reveal(already.correct, already.picked);
        return;
      }

      opts.forEach(btn => {
        btn.addEventListener('click', () => {
          const picked = +btn.dataset.oi;
          const correct = picked === q.answer;
          state.quizzes[key] = { correct, picked, at: Date.now() };
          if (correct) {
            state.combo++;
            state.bestCombo = Math.max(state.bestCombo, state.combo);
            sfx.correct();
            awardXP(25, localize("Checkpoint passed", "检查点通过"));
            if (state.combo >= 5) unlockBadge('combo5');
            const chAllDone = list.every((_, i) => state.quizzes[ch.id + ':' + i] && state.quizzes[ch.id + ':' + i].correct);
            if (chAllDone) { complete(ch.id); }
            // 完美：本章所有测验都一次答对（没有答错记录）
            state.perfect = state.perfect || {};
            const noMistake = list.every((_, i) => {
              const rec = state.quizzes[ch.id + ':' + i];
              return rec && rec.correct && !rec.wrongAt;
            });
            if (noMistake) state.perfect[ch.id] = true;
            computeStars(ch.id);
            if (ch.id === 'boss' && !state.done._bossBonus) {
              state.done._bossBonus = Date.now();
              awardXP(150, localize("Final challenge complete", "Boss 战胜利"));
            }
          } else {
            state.combo = 0;
            sfx.wrong();
            if (state.quizzes[key]) state.quizzes[key].wrongAt = Date.now();
            state.perfect = state.perfect || {};
            delete state.perfect[ch.id];
          }
          save();
          renderHUD();
          reveal(correct, picked);
          refreshNav();
          refreshObjectives();
        });
      });
    });
  }

  /* ───────────── HUD ───────────── */
  function renderHUD() {
    const lvl = levelForXp(state.xp);
    const L = LEVELS[lvl];
    const next = LEVELS[lvl + 1];
    $('#level-num').textContent = 'Lv.' + (lvl + 1);
    $('#level-name').textContent = L.name;
    $('#level-icon').textContent = L.icon;
    $('#xp-text').textContent = state.xp + ' XP';
    const base = L.xp;
    const span = next ? next.xp - base : 1;
    const pct = next ? clamp((state.xp - base) / span * 100, 0, 100) : 100;
    $('#xp-fill').style.width = pct + '%';

    $('#combo-num').textContent = 'x' + state.combo;
    $('#stat-combo').classList.toggle('hot', state.combo >= 3);

    const badgeCount = Object.keys(state.badges).length;
    $('#badge-count').textContent = badgeCount;

    const si = $('#sound-icon');
    if (si) {
      const btn = $('#btn-sound');
      si.innerHTML = state.sound
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h3.5L13 19V5L7.5 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h3.5L13 19V5L7.5 9H4z"/><path d="m17 9 5 6M22 9l-5 6"/></svg>';
      if (btn) btn.classList.toggle('muted', !state.sound);
    }
  }
  BTQuest.renderHUD = renderHUD;

  /* ───────────── badge modal ───────────── */
  function buildBadgeGrid() {
    const grid = $('#badge-grid');
    grid.innerHTML = Object.entries(BADGES).map(([id, b]) => {
      const got = !!state.badges[id];
      return `<div class="badge-card ${got ? 'unlocked' : 'locked'}">
        <span class="badge-em">${got ? b.em : '🔒'}</span>
        <div class="badge-title">${b.title}</div>
        <div class="badge-desc">${b.desc}</div>
      </div>`;
    }).join('');
  }

  /* ───────────── background particles ───────────── */
  function startBg() {
    const c = $('#bg-canvas'); if (!c) return;
    const ctx = c.getContext('2d');
    let w, h, dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let pts = [];
    function resize() {
      w = c.width = Math.round(innerWidth * dpr);
      h = c.height = Math.round(innerHeight * dpr);
      c.style.width = innerWidth + 'px'; c.style.height = innerHeight + 'px';
      const n = Math.min(70, Math.floor(innerWidth * innerHeight / 26000));
      pts = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: rand(-0.12, 0.12) * dpr, vy: rand(-0.08, 0.08) * dpr,
        r: rand(0.6, 1.8) * dpr, a: rand(0.08, 0.35)
      }));
    }
    resize(); addEventListener('resize', resize);
    const mouse = { x: -999, y: -999 };
    addEventListener('pointermove', e => { mouse.x = e.clientX * dpr; mouse.y = e.clientY * dpr; }, { passive: true });

    function frame() {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = w; if (p.x > w) p.x = 0;
        if (p.y < 0) p.y = h; if (p.y > h) p.y = 0;
        const dx = p.x - mouse.x, dy = p.y - mouse.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < 130 * dpr) { p.x += dx / d * 0.5; p.y += dy / d * 0.5; }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283);
        ctx.fillStyle = 'rgba(31,122,140,' + p.a + ')'; ctx.fill();
      }
      // links
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const a = pts[i], b = pts[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          const lim = (110 * dpr) * (110 * dpr);
          if (d2 < lim) {
            ctx.strokeStyle = 'rgba(31,122,140,' + (0.10 * (1 - d2 / lim)) + ')';
            ctx.lineWidth = 0.6 * dpr;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ───────────── boot ───────────── */
  BTQuest.boot = function () {
    load();
    state.level = levelForXp(state.xp);
    renderHUD();
    buildNav();
    watchColumns();

    const log = $('#boot-log');
    const sub = $('#boot-sub');
    const lines = [
      'initializing HCI transport ........ <b>OK</b>',
      'loading BLE 5.4 spec excerpt ...... <b>OK</b>',
      'calibrating 2.402–2.480 GHz radio .. <b>OK</b>',
      'mounting GATT attribute database ... <b>OK</b>',
      'arming classic baseband pager ...... <b>OK</b>',
      'scanning nearby devices ............'
    ];
    let i = 0;
    const bootEl = $('#boot');
    function finish() {
      if (bootEl.classList.contains('done')) return;
      bootEl.classList.add('done');
      startBg();
      const hash = (location.hash || '').replace('#', '');
      const startId = hash === 'campaign' ? 'campaign'
        : chapters.some(c => c.id === hash) ? hash
        : 'campaign';
      go(startId, { instant: true, noHash: true });
    }
    const iv = setInterval(() => {
      if (i < lines.length) {
        const d = document.createElement('div');
        d.innerHTML = '> ' + lines[i];
        log.appendChild(d);
        if (i === lines.length - 1) sub.textContent = localize("Scan complete · 10 chapters found", "扫描完成 · 发现 10 个章节信号");
        i++;
        sfx.tick();
      } else {
        clearInterval(iv);
        setTimeout(finish, 620);
      }
    }, 230);
    setTimeout(() => { clearInterval(iv); finish(); }, 4200);
    $('#boot-skip').addEventListener('click', () => { clearInterval(iv); finish(); });
    sfx.boot();

    // chrome events
    $('#btn-prev').addEventListener('click', () => {
      const idx = chapters.findIndex(c => c.id === currentId);
      if (idx > 0) go(chapters[idx - 1].id);
    });
    $('#btn-next').addEventListener('click', () => {
      const idx = chapters.findIndex(c => c.id === currentId);
      if (idx < chapters.length - 1) go(chapters[idx + 1].id);
      else {
        showEnding();
      }
    });
    $('#btn-sound').addEventListener('click', () => {
      state.sound = !state.sound; save(); renderHUD();
      if (state.sound) sfx.click();
      toast(state.sound ? localize("Sound on", "音效已开启") : localize("Sound off", "音效已静音"), { icon: state.sound ? '🔊' : '🔇', duration: 1800 });
    });
    $('#btn-badges').addEventListener('click', () => {
      buildBadgeGrid();
      $('#badge-modal').hidden = false;
      sfx.click();
    });
    const examBtn = $('#btn-exam');
    if (examBtn) examBtn.addEventListener('click', () => { if (BTQuest.openExam) BTQuest.openExam(); });
    const realBtn = $('#btn-real');
    if (realBtn) realBtn.addEventListener('click', () => { if (BTQuest.openReal) BTQuest.openReal(); });
    $('#btn-reset').addEventListener('click', () => { $('#reset-modal').hidden = false; });
    const cbtn = $('#btn-campaign');
    if (cbtn) cbtn.addEventListener('click', () => { sfx.click(); go('campaign'); });
    $('#confirm-reset').addEventListener('click', () => {
      localStorage.removeItem(STORE_KEY);
      location.reload();
    });
    $('#levelup-close').addEventListener('click', () => { $('#levelup').hidden = true; });
    document.addEventListener('click', e => {
      const close = e.target.closest('[data-close]');
      if (close) { $('#' + close.dataset.close).hidden = true; }
      const got = e.target.closest('[data-goto]');
      if (got) go(got.dataset.goto);
    });
    document.addEventListener('keydown', e => {
      if (e.target.matches('input,textarea,select')) return;
      const modalOpen = ['badge-modal', 'reset-modal', 'exam-modal', 'real-modal'].some(id => {
        const m = $('#' + id); return m && !m.hidden;
      }) || !$('#levelup').hidden;
      if (modalOpen) {
        if (e.key === 'Escape') {
          ['badge-modal', 'reset-modal', 'exam-modal', 'real-modal'].forEach(id => { $('#' + id).hidden = true; });
          $('#levelup').hidden = true;
        }
        return;
      }
      if (e.key === 'ArrowRight') $('#btn-next').click();
      if (e.key === 'ArrowLeft') $('#btn-prev').click();
      if (e.key === 'm' || e.key === 'M') $('#btn-sound').click();
      if (e.key === 'Escape') {
        ['badge-modal', 'reset-modal', 'exam-modal', 'real-modal'].forEach(id => { $('#' + id).hidden = true; });
        $('#levelup').hidden = true;
      }
    });
    window.addEventListener('hashchange', () => {
      const id = location.hash.replace('#', '');
      if (id === 'campaign' && currentId !== 'campaign') { go('campaign', { noHash: true }); return; }
      if (id && id !== currentId && chapters.some(c => c.id === id)) go(id, { noHash: true });
    });
  };

  function showEnding() {
    const view = $('#chapter-view');
    const html = `
      <div class="ch-hero done" style="--ch-glow:rgba(169,118,31,.07);text-align:center">
        <div class="ch-hero-top" style="justify-content:center"><span class="ch-kicker" style="color:var(--gold);border-color:rgba(255,201,77,.4);background:rgba(255,201,77,.06)">ALL CHAPTERS CLEARED</span></div>
        <h1 class="ch-title" style="margin:0 auto;max-width:800px">${localize("Stay curious", "信号永不熄灭")}</h1>
        <div class="ch-title-en">THE SIGNAL NEVER DIES</div>
        <p class="ch-lead" style="margin:18px auto 0;max-width:600px">${localize("You have explored the path from 2.4 GHz radio waves to Bluetooth audio. Try reading a GATT characteristic on your own device and see which values change.", "你已经走完了从 2.4 GHz 无线电到 LE Audio 的整张蓝牙地图。现在，把这份理解带回真实世界——去抓一次空口包，去读一次 GATT，去调一次 MTU。")}</p>
      </div>
      <div class="mini-grid reveal" style="margin-top:26px">
        <div class="mini-card"><div class="mini-k">TOTAL XP</div><div class="mini-v">${state.xp}<small>XP</small></div></div>
        <div class="mini-card"><div class="mini-k">BEST COMBO</div><div class="mini-v">x${state.bestCombo}</div></div>
        <div class="mini-card"><div class="mini-k">BADGES</div><div class="mini-v">${Object.keys(state.badges).length}/${Object.keys(BADGES).length}</div></div>
        <div class="mini-card"><div class="mini-k">RANK</div><div class="mini-v">${LEVELS[levelForXp(state.xp)].name}</div></div>
      </div>
      <div class="takeaway reveal" style="margin-top:24px">
        <h3>${localize("Takeaways", "最后的信号")}</h3>
        <ul>
          <li>${localize("BLE shares the crowded 2.4 GHz band by hopping across channels spaced 2 MHz apart.", "BLE 用 40 个信道、2 MHz 间距和跳频在拥挤的 2.4 GHz 里换生存空间。")}</li>
          <li>${localize("Advertising, connections, GATT and encryption all balance reliability, power use and security.", "从广播到连接、从 GATT 到加密，每一层都在解决「可靠、省电、安全」三件事。")}</li>
          <li>${localize("Dual-mode devices support both BLE and Classic voice and audio.", "经典蓝牙保留了面向连接的语音与音频生态，和 BLE 双模共存。")}</li>
          <li>${localize("Next time you turn on Bluetooth, picture the packets, state changes and timing behind the connection.", "下一次打开蓝牙，你会「看见」背后的报文、状态机和时序。")}</li>
        </ul>
      </div>`;
    view.innerHTML = html;
    setupReveal(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    burst(window.innerWidth / 2, window.innerHeight / 2.4, 120, ['#a9761f', '#1f7a8c', '#b04a3f', '#3c7a52', '#55619b']);
    sfx.levelup();
  }

  /* reset current chapter view on hash change is handled above */

})();
