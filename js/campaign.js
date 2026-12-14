/* ═══════════════════════════════════════════════════════════════
   campaign.js — 战役总览：一台在进度中逐步成型的设备
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const Q = window.BTQuest;
  const localize = Q.localize;
  const $ = Q.$;

  /* 每一章点亮设备的一个部件：从天线到成品外壳 */
  const PARTS = [
    { ch: 'radio',    label: localize("RF antenna", "射频天线"),   hint: localize("Into the 2.4 GHz band", "2.4 GHz 的入口") },
    { ch: 'stack',    label: localize("Baseband chip", "基带芯片"),   hint: localize("The protocol stack", "协议栈的骨架") },
    { ch: 'adv',      label: localize("Advertising signal", "广播波形"),   hint: localize("A 31-byte introduction", "31 字节的自我介绍") },
    { ch: 'conn',     label: localize("Radio link", "连接链路"),   hint: localize("Scheduled wake-ups", "定时醒来的握手") },
    { ch: 'hopping',  label: localize("Hop sequence", "跳频轨迹"),   hint: localize("Avoid interference", "在干扰中换道") },
    { ch: 'gatt',     label: localize("Attribute table", "属性表"),     hint: 'Service / Characteristic' },
    { ch: 'security', label: localize("Encryption shield", "加密护盾"),   hint: localize("AES-CCM protection", "AES-CCM 的铠甲") },
    { ch: 'classic',  label: localize("Audio waveform", "音频波形"),   hint: localize("Classic time slots", "经典蓝牙的时隙") },
    { ch: 'profiles', label: localize("Nameplate", "产品铭牌"),   hint: localize("A2DP and HRS roles", "A2DP / HRS 的身份") },
    { ch: 'boss',     label: localize("Enclosure", "成品外壳"),   hint: localize("Solve all five cases", "通过全部排障") }
  ];

  function stars(chId) { return (Q.state.stars && Q.state.stars[chId]) || 0; }
  function totalStars() { return PARTS.reduce((n, p) => n + stars(p.ch), 0); }
  const MAX_STARS = PARTS.length * 3;

  function clearedCount() {
    return PARTS.filter(p => Q.state.done[p.ch]).length;
  }

  /* ───────────── 设备 SVG ───────────── */
  function deviceSVG() {
    const on = i => Q.state.done[PARTS[i].ch] ? ' on' : '';
    return `
    <svg class="dev-svg" viewBox="0 0 440 340" aria-hidden="true">
      <defs>
        <linearGradient id="devBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fffdf8"/><stop offset="1" stop-color="#efeade"/>
        </linearGradient>
        <linearGradient id="devChip" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#2b6c7c"/><stop offset="1" stop-color="#1f7a8c"/>
        </linearGradient>
      </defs>

      <!-- 0 天线 -->
      <g class="dev-part p-antenna${on(0)}">
        <path d="M84 96 V56 H150 V76" fill="none" stroke="#1f7a8c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="84" cy="100" r="3.5" fill="#1f7a8c"/>
      </g>

      <!-- 1 基带芯片 -->
      <g class="dev-part p-chip${on(1)}">
        <rect x="186" y="138" width="76" height="62" rx="7" fill="url(#devChip)"/>
        <g stroke="#bfe3e9" stroke-width="1.4" opacity=".85">
          <path d="M186 152h-10M186 168h-10M186 184h-10M262 152h10M262 168h10M262 184h10"/>
          <path d="M200 138v-9M222 138v-9M244 138v-9M200 200v9M222 200v9M244 200v9"/>
        </g>
        <text x="224" y="176" text-anchor="middle" font-size="11" fill="#dff2f5" font-family="Inter,PingFang SC,sans-serif" letter-spacing="1">BLE</text>
      </g>

      <!-- 2 广播波形 -->
      <g class="dev-part p-wave${on(2)}">
        <g fill="none" stroke="#a9761f" stroke-width="2.2" stroke-linecap="round">
          <path d="M96 60a56 56 0 0 1 0 78"/>
          <path d="M78 44a82 82 0 0 1 0 110" opacity=".6"/>
        </g>
      </g>

      <!-- 3 连接链路 -->
      <g class="dev-part p-link${on(3)}">
        <path d="M300 128 H372" stroke="#3c7a52" stroke-width="2.4" stroke-dasharray="5 6" stroke-linecap="round"/>
        <circle cx="372" cy="128" r="4.5" fill="#3c7a52"/>
        <text x="336" y="118" text-anchor="middle" font-size="11" fill="#3c7a52" font-family="Inter,PingFang SC,sans-serif">LINK</text>
      </g>

      <!-- 4 跳频轨迹 -->
      <g class="dev-part p-hop${on(4)}">
        <path d="M120 262 L154 244 L188 258 L222 236 L256 252 L290 232 L324 246"
              fill="none" stroke="#55619b" stroke-width="2.2" stroke-linejoin="round"/>
        <g fill="#55619b">
          <circle cx="120" cy="262" r="2.6"/><circle cx="154" cy="244" r="2.6"/>
          <circle cx="188" cy="258" r="2.6"/><circle cx="222" cy="236" r="2.6"/>
          <circle cx="256" cy="252" r="2.6"/><circle cx="290" cy="232" r="2.6"/>
          <circle cx="324" cy="246" r="2.6"/>
        </g>
      </g>

      <!-- 5 属性表 -->
      <g class="dev-part p-gatt${on(5)}">
        <g stroke="#8a6a9e" stroke-width="2" stroke-linecap="round">
          <path d="M320 168h54"/><path d="M320 182h40"/><path d="M320 196h54"/>
        </g>
      </g>

      <!-- 6 加密护盾 -->
      <g class="dev-part p-shield${on(6)}">
        <path d="M224 214 l30 12 v22 c0 18 -14 30 -30 36 c-16 -6 -30 -18 -30 -36 v-22 z"
              fill="rgba(176,74,63,.10)" stroke="#b04a3f" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M214 250 l8 8 l16 -16" fill="none" stroke="#b04a3f" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      </g>

      <!-- 7 音频波形 -->
      <g class="dev-part p-audio${on(7)}">
        <g stroke="#a9761f" stroke-width="2" stroke-linecap="round">
          <path d="M112 156v-8M124 156v-20M136 156v-12M148 156v-26M160 156v-10"/>
        </g>
      </g>

      <!-- 8 产品铭牌 -->
      <g class="dev-part p-brand${on(8)}">
        <rect x="150" y="286" width="140" height="26" rx="13" fill="rgba(31,122,140,.08)" stroke="#1f7a8c" stroke-width="1.4"/>
        <text x="220" y="303" text-anchor="middle" font-size="11.5" fill="#1f7a8c" font-family="Inter,PingFang SC,sans-serif" letter-spacing="2">BT-LAB 01</text>
      </g>

      <!-- 9 成品外壳 -->
      <g class="dev-part p-shell${on(9)}">
        <rect x="64" y="92" width="316" height="196" rx="26" fill="none" stroke="#1d2733" stroke-width="2.4" opacity=".5"/>
        <rect x="76" y="104" width="292" height="172" rx="19" fill="none" stroke="#1d2733" stroke-width="1" opacity=".22" stroke-dasharray="3 5"/>
      </g>
    </svg>`;
  }

  /* ───────────── 关卡轨道 ───────────── */
  function trackHTML() {
    return `<div class="mission-track">${PARTS.map((p, i) => {
      const ch = (Q.chapters || []).find(c => c.id === p.ch);
      if (!ch) return '';
      const done = !!Q.state.done[p.ch];
      const prevDone = i === 0 || !!Q.state.done[PARTS[i - 1].ch];
      const open = done || prevDone;
      const s = stars(p.ch);
      return `<button class="m-node ${done ? 'done' : ''} ${open ? '' : 'locked'} ${Q.state.done[p.ch] ? '' : (open ? 'next' : '')}"
        data-ch="${p.ch}" ${open ? '' : 'disabled'} title="${ch.nav}">
        <span class="mn-dot">${done ? '✓' : String(i + 1).padStart(2, '0')}</span>
        <span class="mn-label">${ch.nav}</span>
        <span class="mn-stars">${[1,2,3].map(k => `<i class="${k <= s ? 'on' : ''}">★</i>`).join('')}</span>
      </button>`;
    }).join('')}</div>`;
  }

  /* ───────────── 总览页 ───────────── */
  function renderCampaign() {
    const view = $('#chapter-view');
    if (!view) return;
    const done = clearedCount();
    const total = PARTS.length;
    const pct = Math.round(done / total * 100);
    const nextCh = PARTS.find(p => !Q.state.done[p.ch]);
    const next = nextCh && (Q.chapters || []).find(c => c.id === nextCh.ch);

    view.innerHTML = `
      <div class="ch-hero campaign-hero">
        <div class="ch-hero-top">
          <span class="ch-kicker">BUILD LOG</span>
          <span class="ch-xp">${localize("Parts installed", "组装进度")} ${done} / ${total}</span>
          <span class="ch-xp ch-star-total">★ ${totalStars()} / ${MAX_STARS}</span>
        </div>
        <h1 class="ch-title">${localize("Build a Bluetooth device", "把一台蓝牙设备，")}<br>${localize("one lab at a time", "从电波里造出来")}</h1>
        <div class="ch-title-en">FROM THE AIRWAVE TO A SHIPPED PRODUCT</div>
        <p class="ch-lead">${localize("Start with a bare board and ", "你不是在读一份手册，而是在")}<em>${localize("build a Bluetooth device", "组装一台设备")}</em>${localize(". Each lab adds a part. Fit the antenna, bring up the radio link and secure it. Finish all ten labs to ship your device.", "。每通过一个关卡，它就会多长出一个部件——天线、芯片、广播、连接、加密、外壳。全部点亮时，它才真正能出货。")}</p>
      </div>

      <div class="build-progress">
        <div class="bp-track"><div class="bp-fill" style="width:${pct}%"></div></div>
        <span class="bp-num">${pct}%</span>
      </div>

      <div class="device-stage">${deviceSVG()}<div class="ds-caption">${
        done === 0 ? localize("A bare board, waiting for power.", "一台还没上电的空板。") :
        done === total ? localize("All checks passed. Your device is ready to ship.", "全部通过 · 这台设备可以出货了。") :
        `${localize("Installed", "已装上")} <b>${PARTS.filter(p => Q.state.done[p.ch]).map(p => p.label).join(localize(', ', '、'))}</b>`
      }</div></div>

      <div class="part-ledger">${PARTS.map(p => {
        const got = !!Q.state.done[p.ch];
        return `<div class="pl-item ${got ? 'got' : ''}">
          <span class="pl-mark">${got ? '●' : '○'}</span>
          <span class="pl-name">${p.label}</span>
          <span class="pl-hint">${got ? p.hint : localize("Pending", "待组装")}</span>
        </div>`;
      }).join('')}</div>

      ${trackHTML()}

      ${next ? `<div class="next-mission">
        <div class="nm-kicker">${localize("Next lab", "下一个任务")}</div>
        <div class="nm-title">${next.num} · ${next.nav}</div>
        <div class="nm-sub">${next.title} — ${(next.lead || '').replace(/<[^>]+>/g, '').slice(0, 54)}…</div>
        <button class="btn primary" data-goto="${next.id}">${localize("Start lab →", "开始任务 →")}</button>
      </div>` : `<div class="next-mission all-done">
        <div class="nm-kicker">ALL CLEAR</div>
        <div class="nm-title">${localize("Device shipped", "设备已出货")}</div>
        <div class="nm-sub">${localize("Test your knowledge or try connecting to a real device.", "去知识考核验证你的掌握度，或用真机实验连接一件真实设备。")}</div>
      </div>`}
    `;
    Q.$$('.m-node', view).forEach(b => {
      if (!b.disabled) b.addEventListener('click', () => { Q.sfx.click(); Q.go(b.dataset.ch); });
    });
    if (Q.setupReveal) Q.setupReveal(view);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  window.BTQuest.goCampaign = renderCampaign;
})();
