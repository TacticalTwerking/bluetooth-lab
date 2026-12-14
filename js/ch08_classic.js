/* ═══════════════════════════════════════════════════════════════
   Chapter 8 — 经典蓝牙 (Classic / BR-EDR)
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const Q = window.BTQuest;
  const localize = Q.localize;
  const $ = Q.$, $$ = Q.$$;
  const D = Q.D;

  const CH = 79; // 经典蓝牙 1 MHz 信道 0..78

  window.BTQuest.register({
    id: 'classic',
    num: '08',
    nav: localize("Classic Bluetooth", "经典蓝牙"),
    navEn: 'CLASSIC · BR/EDR',
    kicker: localize("CHAPTER 08 · BR/EDR", "CHAPTER 08 · 另一套体系"),
    title: localize("Voice and data on Classic", "经典蓝牙的江湖"),
    titleEn: 'BR/EDR · PAGING & AFH',
    accent: '#b04a3f',
    accent2: '#a9761f',
    xp: 90,
    goal: localize("Enable AFH with at least 20 usable channels. Compare voice and data slots.", "开启 AFH 保住 20 条以上可用信道，再对比语音时隙与纯数据时隙。"),
    lead: localize("Many headsets, speakers, keyboards and car kits rely on <em>Classic Bluetooth (BR/EDR)</em>. It uses  <em>79 channels spaced 1 MHz apart</em>, a paging procedure and synchronous voice links (SCO/eSCO).", "BLE 不是蓝牙的全部。你每天用的耳机通话、音箱、键盘、车载免提，很多跑在<em>经典蓝牙（BR/EDR）</em>上。它有 <em>79 条 1 MHz 信道</em>、更复杂的寻呼建立流程、以及为语音而生的同步信道（SCO/eSCO）。"),
    content: () => `
      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">SPEC / 01</span>
          <div><div class="block-title">${localize("Classic and BLE serve different needs", "经典蓝牙 vs BLE：不是新旧，是分工")}</div>
          <div class="block-sub">${localize("Dual-mode chips support both", "两者可以共存于同一颗双模芯片")}</div></div>
        </div>
        <div class="block-body">
          <p>${localize("Classic and BLE are ", "很多人以为 BLE 是“新版经典蓝牙”，其实两者是")}<strong>${localize("parallel protocols", "并行的两套协议")}</strong>${localize(". Phones and laptops can run both. Classic supports ", "。双模芯片（手机、笔记本、耳机）同时支持二者。经典蓝牙强调")}<em>${localize("sustained streams and voice", "持续吞吐与语音")}</em>${localize(" while BLE emphasizes ", "，BLE 强调")}<em>${localize("low power and short exchanges", "低功耗与短包")}</em>${localize('.', '。')}</p>
        </div>
        <div class="pkt-table" style="display:table;width:100%">
          <table class="pkt-table">
            <tr><td>${localize("Channels", "信道数")}</td><td>${localize("Classic ", "经典")} <span class="val">79</span> ${localize(" (1 MHz spacing) · BLE ", "条（1 MHz 间隔）· BLE")} <span class="val">40</span> ${localize(" (2 MHz spacing)", "条（2 MHz 间隔）")}</td></tr>
            <tr><td>${localize("Modulation", "调制")}</td><td>${localize("Classic GFSK, π/4-DQPSK and 8DPSK (EDR) · BLE GFSK", "经典 GFSK + π/4-DQPSK + 8DPSK（EDR）· BLE GFSK")}</td></tr>
            <tr><td>${localize("Connection", "建立")}</td><td>${localize("Classic inquiry and paging · BLE advertising and initiation", "经典 寻呼(Paging) + 查询(Inquiry) · BLE 广播 + 发起")}</td></tr>
            <tr><td>${localize("Data model", "数据模型")}</td><td>${localize("Classic RFCOMM/SDP/OBEX · BLE GATT/ATT", "经典 RFCOMM/SDP/OBEX · BLE GATT/ATT")}</td></tr>
            <tr><td>${localize("Common uses", "典型用途")}</td><td>${localize("Classic A2DP/HFP/HID/SPP · BLE sensors, beacons and wearables", "经典 A2DP/HFP/HID/SPP · BLE 传感器/信标/穿戴")}</td></tr>
          </table>
        </div>
        <div class="infobox"><b>${localize("A note on names", "名字的变迁")}</b> ${localize("· Bluetooth 4.0 introduced BLE. Classic means Basic Rate / Enhanced Data Rate. Both continue to evolve. LE Audio and Classic A2DP coexist.", "· “蓝牙 4.0”引入 BLE；“经典蓝牙”指 BR/EDR（Basic Rate / Enhanced Data Rate）。蓝牙 5 及以后两项都继续演进，例如 LE Audio 与 Classic A2DP 并存。")}</div>
      </div>

      <div class="block reveal">
        <div class="lab">
          <div class="lab-head"><span class="lab-tag" style="background:var(--rust)">LAB 08</span><span class="lab-title">${localize("Paging and adaptive hopping", "寻呼与 AFH · 79 条信道里找到你")}</span><span class="lab-hint">${localize("Select channels to add interference", "点击信道模拟干扰；观察寻呼目标")}</span></div>
          <div class="lab-body">
            <canvas id="cv-classic" class="lab-canvas"></canvas>
            <div class="ctl-row">
              <span class="ctl-label">${localize("AFH available", "AFH 可用")}</span>
              <div class="ctl-group" id="grp-cls"><button data-c="jam" class="on">${localize("Simulate Wi-Fi", "模拟 Wi-Fi 干扰")}</button><button data-c="afh">${localize("Enable AFH", "启用 AFH")}</button></div>
              <span class="ctl-label">${localize("Page target 36", "寻呼目标 36")}</span>
            </div>
            <div class="readout" id="cls-readout"></div>
            <div class="lab-note" id="cls-explain">
              <div class="ln-head"><span class="ln-dot"></span><span id="cls-exp-title">${localize("79 channels spaced 1 MHz apart", "79 条 1 MHz 信道")}</span></div>
              <div class="ln-body" id="cls-exp-body">${localize("Classic can hop 1,600 times per second across 79 channels. Paging repeats ID packets until the target responds.", "经典蓝牙的跳频比 BLE 更密（79 条），连接后每秒跳 1600 次。寻呼（Paging）会在跳频序列中反复发送 ID 包，直到目标回应。")}</div>
              <div class="ln-task" id="cls-mission"></div>
            </div>
          </div>
        </div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">CORE / 02</span>
          <div><div class="block-title">${localize("How paging works", "寻呼（Paging）：敲门敲到你开")}</div>
          <div class="block-sub">${localize("Inquiry → Paging → Connection", "Inquiry → Paging → 连接")}</div></div>
        </div>
        <div class="block-body">
          <p>${localize("Classic uses ", "经典蓝牙不是“广播等连接”，而是")}<strong>${localize("address-based paging", "主动按地址去找")}</strong>${localize(". The initiator calculates a sequence from the target address and sends ID packets. When the target listens on a matching frequency, it responds and the devices synchronize.", "：连接方根据目标的蓝牙地址计算出一串跳频序列，在一条条信道上发送带目标地址的 ID 包（A 段寻呼列车）。目标在“寻呼扫描”窗口里恰好跳到那条信道，就会回一个 FHS 包，连接随即建立。")}</p>
        </div>
        <div class="flow-line">
          <span class="flow-chip">${localize("Inquiry (discover)", "Inquiry（发现附近设备）")}</span><span class="flow-arrow">→</span>
          <span class="flow-chip hot">${localize("Paging (by address)", "Paging（按地址呼）")}</span><span class="flow-arrow">→</span>
          <span class="flow-chip">${localize("FHS exchange", "FHS 回包")}</span><span class="flow-arrow">→</span>
          <span class="flow-chip">${localize("Connections", "连接建立")}</span>
        </div>
        <div class="warnbox"><b>${localize("Why can a connection take time?", "为什么经典蓝牙连得慢？")}</b> ${localize("· A page must coincide with a scan window on the right frequency. This can explain the delay before audio starts.", "· 寻呼要在跳频序列上反复敲，且两端扫描窗口必须对齐。这就解释了“耳机放进耳朵要等一两秒才响”的体感。")}</div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">CORE / 03</span>
          <div><div class="block-title">${localize("How AFH avoids interference", "AFH：自适应跳频，把坏信道拉黑")}</div>
          <div class="block-sub">Adaptive Frequency Hopping</div></div>
        </div>
        <div class="block-body">
          <p>${localize("Classic evaluates channel quality and excludes noisy frequencies using ", "经典蓝牙同样会评估信道质量，把被 Wi-Fi 或微波炉占用的信道从跳频表里剔除——这叫")} <strong>AFH</strong>${localize(". Like the BLE channel map, it helps avoid interference. With ", "。与 BLE 的信道图更新思路一致，只是经典蓝牙的")} <em>${localize("79 channels", "79 条信道")}</em>${localize(", Classic has many alternatives.", "给了它更大的腾挪空间。")}</p>
          <p style="margin-top:10px">${localize("Classic AFH needs at least 20 usable channels.", "AFH 的最小可用信道数要求是 20 条（覆盖至少 20 MHz），所以理论上它永远有活路。")}</p>
        </div>
        <div class="calc"><b>${localize("Compare with BLE", "与 BLE 对照")}</b> ${localize("· Classic has 79 channels and a nominal 1,600 hops per second. BLE spaces 40 channels by 2 MHz and hops according to event timing.", "· 经典蓝牙：79 × 1 MHz，跳频速率约 1600 跳/秒。BLE：40 × 2 MHz，跳频速率由连接间隔决定，通常远慢于经典。")}</div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">SPEC / 04</span>
          <div><div class="block-title">${localize("SCO and eSCO for voice", "SCO 与 eSCO：为语音留的专用车道")}</div>
          <div class="block-sub">${localize("Synchronous links and reserved slots", "同步连接，固定时隙")}</div></div>
        </div>
        <div class="block-body">
          <p>${localize("Voice requires ", "语音对")}<strong>${localize("low latency", "实时性")}</strong>${localize(". Classic uses ", "要求极高，不能容忍重传。经典蓝牙用")} <strong>SCO / eSCO</strong> ${localize(" to reserve bandwidth at regular intervals. SCO prioritizes timing over retries for calls such as HFP.", "建一条同步链路，在固定的时隙里预留带宽，丢掉一个包就直接用舒适噪声补上——这正是 HFP 免提通话的底层。")}</p>
        </div>
        <div class="okbox"><b>${localize("LE Audio", "LE Audio 的野心")}</b> ${localize("· LE Audio combines LC3 with isochronous channels to support low-power voice, music and broadcast audio.", "· 蓝牙 5.2 的 LE Audio（LC3 编解码 + Isochronous Channels）试图用 BLE 那套低功耗机制做到同样甚至更好的语音体验，同时支持“一对多”广播音频。")}</div>
      </div>

      <div class="block reveal">
        <div class="lab">
          <div class="lab-head"><span class="lab-tag" style="background:var(--rust)">LAB 08b</span><span class="lab-title">${localize("Voice and data slots", "SCO 时隙图 · 语音为什么不会“堵车”")}</span><span class="lab-hint">${localize("Switch between SCO and ACL", "点击切换 SCO / 数据时隙")}</span></div>
          <div class="lab-body">
            <canvas id="cv-slots" class="lab-canvas"></canvas>
            <div class="ctl-row">
              <span class="ctl-label">${localize("Link", "链路")}</span>
              <div class="ctl-group" id="slot-mode"><button data-m="acl" class="on">${localize("ACL data only", "仅 ACL 数据")}</button><button data-m="sco">SCO + ACL</button></div>
            </div>
            <div class="readout" id="slot-readout"></div>
            <div class="lab-note">
              <div class="ln-head"><span class="ln-dot"></span><span>${localize("Reading the plot", "读图顺序")}</span></div>
              <div class="ln-body" id="slot-exp">${localize("Classic uses 625 µs slots. ACL data can use free slots. A synchronous link reserves recurring slots for voice, leaving less bandwidth for data.", "经典蓝牙把时间切成 625 µs 的时隙。纯数据时 ACL 包可以占满时隙；一旦建立 SCO 语音链路，每隔固定时隙就会“预留”一格给语音，数据只能绕开——这就是语音优先、不重传、用丢包换实时的代价。")}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="block reveal">
        <div class="lab">
          <div class="lab-head"><span class="lab-tag" style="background:var(--rust)">LAB 08c</span><span class="lab-title">${localize("Diagnose eight headset problems", "耳机连接诊断台 · 排查 8 种失败与异常")}</span><span class="lab-hint">${localize("Start with the symptoms", "先看现象，逐层排查")}</span></div>
          <div class="lab-body">
            <div class="ear-case-grid" id="ear-cases"></div>
            <div class="ear-body">
              <div class="ear-symptom" id="ear-symptom"></div>
              <div class="ear-steps" id="ear-steps"></div>
              <div class="ear-verdict" id="ear-verdict"></div>
              <div class="ear-diagram">
                <div class="eard-title">${localize("Link state", "链路状态")}</div>
                <div class="eard-row">
                  <span class="eard-node" id="nd-phone">${localize("Phone", "手机")}</span>
                  <span class="eard-link" id="lk-1"><i></i><b>PAGING</b></span>
                  <span class="eard-node" id="nd-head">${localize("Headset", "耳机")}</span>
                </div>
                <div class="eard-meta" id="ear-meta"></div>
              </div>
            </div>
            <div class="mission-line" id="ear-mission"></div>
          </div>
        </div>
      </div>
    `,
    quizzes: [
      {
        tag: localize("CHECKPOINT · Dual mode", "CHECKPOINT · 双模共存"),
        q: localize("Which statement about Classic and BLE is true?", "关于经典蓝牙与 BLE，下列说法正确的是？"),
        opts: [
          localize("BLE replaced Classic in all new devices", "BLE 是经典蓝牙的升级版，新设备只用 BLE"),
          localize("A dual-mode chip can run both protocols", "两者是并行协议，可共存于同一颗双模芯片"),
          localize("Classic cannot use L2CAP", "经典蓝牙不能用 L2CAP"),
          localize("BLE devices are always dual-mode", "BLE 一定是双模")
        ],
        answer: 1,
        explain: localize("Dual-mode chips support BR/EDR and BLE. Many devices only support BLE.", "BR/EDR 与 BLE 是并行的两套协议，双模芯片同时支持；很多设备只是单模 BLE。")
      },
      {
        tag: localize("CHECKPOINT · Channel count", "CHECKPOINT · 信道数量"),
        q: localize("How many 1 MHz channels does Classic Bluetooth use?", "经典蓝牙使用多少条 1 MHz 信道？"),
        opts: ['40', '79', '37', '124'],
        answer: 1,
        explain: localize("Classic has 79 channels spaced 1 MHz apart. BLE has 40 channels spaced 2 MHz apart.", "经典蓝牙有 79 条 1 MHz 信道，比 BLE 的 40 条 2 MHz 信道更密。")
      },
      {
        tag: 'CHECKPOINT · AFH',
        q: localize("What does AFH do?", "AFH 的作用是？"),
        opts: [localize("Encrypt voice", "加密语音"), localize("Exclude poor channels from the hop sequence", "把质量差的信道从跳频表中剔除"), localize("Increase transmit power", "提升发射功率"), localize("Make BLE compatible with Classic", "让 BLE 兼容经典蓝牙")],
        answer: 1,
        explain: localize("AFH uses channel quality to avoid interference.", "AFH（自适应跳频）根据信道质量剔除坏信道，减少干扰影响。")
      }
    ],
    takeaway: [
      localize("Classic and BLE can coexist on a dual-mode chip.", "经典蓝牙（BR/EDR）与 BLE 是并行两套体系，双模芯片同时支持。"),
      localize("Classic uses 79 channels, nominally 1,600 hops per second and paging for connection setup.", "经典蓝牙 79 条 1 MHz 信道、跳频约 1600 跳/秒，用寻呼建立连接。"),
      localize("AFH excludes poor channels. SCO and eSCO reserve voice slots.", "AFH 剔除坏信道；SCO/eSCO 为语音保留同步时隙。"),
      localize("Classic supports A2DP and HFP. LE Audio uses BLE.", "A2DP/HFP 等音频协议建立在经典蓝牙之上，LE Audio 正在挑战它。")
    ],
    nextHint: localize("Next, explore profiles including A2DP, HFP, HID and SPP.", "经典蓝牙之上跑着一整套 Profile：A2DP、HFP、HID、SPP……下一章逐个过一遍。"),
    mount: mountClassic
  });

  function mountClassic(root) {
    const cv = $('#cv-classic', root);
    if (!cv) return;
    const readout = $('#cls-readout', root);
    const mission = $('#cls-mission', root);
    const expTitle = $('#cls-exp-title', root);
    const expBody = $('#cls-exp-body', root);

    const st = { jam: true, afh: true, hover: -1, pageIdx: 0 };
    const lab = Q.canvas(cv, { height: 250, draw });

    function jammed(k) {
      if (!st.jam) return false;
      // 模拟 Wi-Fi：Wi-Fi 1/6/11 大约覆盖若干 1 MHz 信道
      const centers = [2412, 2437, 2462];
      for (const c of centers) {
        if (Math.abs((2402 + k) - c) <= 11) return true;
      }
      return false;
    }

    function active(k) {
      if (!jammed(k)) return true;
      return !st.afh; // AFH 开启时剔除坏信道；关闭时全部使用
    }

    function draw(ctx, w, h, t) {
      const pad = 22;
      const cols = 26, rows = 3;
      const cellW = (w - pad * 2) / cols;
      const cellH = 30;
      const gap = 5;
      const top = 40;

      // pulse target
      const target = 36;
      const pulse = 0.5 + 0.5 * Math.sin(t / 180);

      for (let k = 0; k < CH; k++) {
        const r = Math.floor(k / cols), c = k % cols;
        const x = pad + c * cellW;
        const y = top + r * (cellH + gap);
        const j = jammed(k);
        const a = active(k);
        const isT = k === target;
        const isH = k === st.hover;

        ctx.save();
        D.rr(ctx, x + 1, y, cellW - 2, cellH, 4);
        if (!a) ctx.fillStyle = 'rgba(120,120,120,.10)';
        else if (isT) ctx.fillStyle = D.withAlpha('#b04a3f', 0.18 + pulse * 0.18);
        else if (j) ctx.fillStyle = D.withAlpha('#c07a1f', 0.10);
        else ctx.fillStyle = '#fffdf8';
        ctx.fill();
        ctx.strokeStyle = isT ? '#b04a3f' : isH ? '#1f7a8c' : 'rgba(29,39,51,.12)';
        ctx.lineWidth = isT ? 2 : 1;
        if (!a) ctx.setLineDash([3, 3]);
        ctx.stroke();
        ctx.restore();

        D.text(ctx, String(k), x + cellW / 2, y + cellH / 2, {
          size: 13, align: 'center',
          color: a ? (isT ? '#b04a3f' : '#3b4653') : '#b3b0a8',
          weight: isT ? 700 : 500
        });
      }

      // header
      D.text(ctx, localize("79 channels · 2402–2480 MHz", "79 条 1 MHz 信道 · 2402–2480 MHz"), pad, 18, { size: 13, color: '#77848f', weight: 600 });
      D.text(ctx, localize("Red = page target", "红框 = 寻呼目标"), w - pad, 18, { size: 13, color: '#b04a3f', align: 'right', weight: 600 });

      // AFH 可用计数条
      let usable = 0;
      for (let k = 0; k < CH; k++) if (active(k)) usable++;
      const by = top + rows * (cellH + gap) + 14;
      D.text(ctx, `${localize("AFH available · ", "AFH 可用：")}${usable} / 79`, pad, by, { size: 13, color: '#a9761f', weight: 600 });
      const bwx = w - pad * 2;
      D.panel(ctx, pad, by + 8, bwx, 8, { r: 4, fill: 'rgba(239,234,222,.8)', stroke: 'rgba(29,39,51,.10)' });
      ctx.save();
      D.rr(ctx, pad, by + 8, bwx * usable / CH, 8, 4);
      ctx.fillStyle = usable >= 20 ? '#3c7a52' : '#b04a3f';
      ctx.fill();
      ctx.restore();
      // 20 信道门槛
      const minX = pad + bwx * 20 / CH;
      ctx.save();
      ctx.strokeStyle = 'rgba(176,74,63,.6)'; ctx.setLineDash([2, 3]);
      ctx.beginPath(); ctx.moveTo(minX, by + 4); ctx.lineTo(minX, by + 20); ctx.stroke();
      ctx.restore();
      D.text(ctx, '20', minX, by + 32, { size: 13, color: '#b04a3f', align: 'center' });
    }

    function hit(px, py, w) {
      const pad = 22, cols = 26, cellW = (w - pad * 2) / cols, cellH = 30, gap = 5, top = 40;
      const c = Math.floor((px - pad) / cellW), r = Math.floor((py - top) / (cellH + gap));
      if (c < 0 || c >= cols || r < 0 || r >= 3) return -1;
      const k = r * cols + c;
      return k < CH ? k : -1;
    }

    cv.addEventListener('pointermove', e => {
      const rect = cv.getBoundingClientRect();
      st.hover = hit(e.clientX - rect.left, e.clientY - rect.top, lab.w);
      cv.style.cursor = st.hover >= 0 ? 'pointer' : 'default';
    });
    cv.addEventListener('pointerleave', () => { st.hover = -1; });

    function describe(k) {
      if (k < 0) {
        expTitle.textContent = localize("79 channels spaced 1 MHz apart", "79 条 1 MHz 信道");
        expBody.innerHTML = localize("Paging sends ID packets at successive frequencies until the target responds.", "经典蓝牙的跳频比 BLE 更密（79 条），寻呼会在跳频序列中反复发送 ID 包，直到目标回应。");
        return;
      }
      const j = jammed(k), a = active(k);
      expTitle.textContent = `${localize("Channel ", "信道")} ${k} · ${2402 + k} MHz`;
      expBody.innerHTML = !a
        ? localize("AFH has excluded this channel from data hopping.", "已被 AFH 从跳频表剔除，不会再被用来寻呼或传数据。")
        : j
          ? localize("Wi-Fi overlaps this channel. With no AFH exclusion, packet loss is more likely.", "处于 Wi-Fi 干扰区，但 AFH 还没把它移除（或 AFH 已关闭）——这里正是丢包高发区。")
          : localize("Clear channel. AFH keeps channels like this one in the sequence.", "干净可用。经典蓝牙每秒约 1600 次跳频，其中大部分都会落在这样的好信道上。");
    }

    cv.addEventListener('click', e => {
      const rect = cv.getBoundingClientRect();
      const k = hit(e.clientX - rect.left, e.clientY - rect.top, lab.w);
      if (k < 0) return;
      st.pageIdx++;
      Q.sfx.tick();
      describe(k);
      update();
    });

    $$('#grp-cls button', root).forEach(b => {
      b.addEventListener('click', () => {
        if (b.dataset.c === 'jam') { st.jam = !st.jam; b.classList.toggle('on', st.jam); }
        else { st.afh = !st.afh; b.classList.toggle('on', st.afh); }
        Q.sfx.click();
        update();
      });
    });

    function update() {
      let usable = 0, jamCount = 0;
      for (let k = 0; k < CH; k++) { if (jammed(k)) jamCount++; if (active(k)) usable++; }
      readout.innerHTML = `
        <span class="chip ${jamCount > 0 ? 'warn' : ''}">${localize("Interference", "干扰覆盖")} <b>${Math.round(jamCount / CH * 100)}%</b></span>
        <span class="chip ${usable >= 20 ? 'good' : 'bad'}">${localize("AFH available", "AFH 可用")} <b>${usable} / 79</b></span>
        <span class="chip">${localize("Page target", "寻呼目标")} <b>CH 36</b></span>
        <span class="chip ${st.afh ? 'good' : 'bad'}">AFH <b>${st.afh ? localize("On", "开启") : localize("Off", "关闭")}</b></span>`;

      if (usable < 20) {
        mission.innerHTML = localize("<span class=\"mission-todo\">× Fewer than 20 channels available. The map falls below the AFH minimum.</span>", "<span class=\"mission-todo\">× 可用信道少于 20 条，AFH 无法满足规范要求，链路会很不稳定。</span>");
      } else if (st.afh && jamCount > 20) {
        mission.innerHTML = `<span class="mission-ok">${localize("✓ AFH excluded ", "✓ AFH 已剔除")} ${jamCount} ${localize(" noisy channels, leaving ", "条被干扰信道，保住")} ${usable} ${localize(" usable", "条活路")}</span>`;
      } else {
        mission.innerHTML = localize("Turn off AFH and compare the available channels.", "试试关闭 AFH，对比“可用信道”的变化——这就是自适应跳频的价值。");
      }

      if (st.pageIdx >= 3 && st.afh && usable >= 20) {
        if (Q.complete('classic')) Q.toast(localize("Lab complete · AFH", "实验记录完成 · AFH 侦察"), { icon: '🕹️' });
        Q.unlockBadge('page_ok');
      }
    }

    describe(-1);
    update();
    const disposeSlots = mountSlots(root);
    if (window.BTQuest.mountEarLab) window.BTQuest.mountEarLab(root);
    return () => { lab.dispose(); if (disposeSlots) disposeSlots(); };
  }

  /* ───────────── SCO time-slot diagram ───────────── */
  function mountSlots(root) {
    const cv = $('#cv-slots', root);
    if (!cv) return null;
    const readout = $('#slot-readout', root);
    const exp = $('#slot-exp', root);
    let mode = 'acl';

    const SLOT_MS = 0.625; // 625 µs
    const SLOTS = 16;

    function draw(ctx, w, h) {
      const pad = 24;
      const top = 46;
      const rowH = 64;
      const sw = (w - pad * 2) / SLOTS;

      D.text(ctx, localize("625 µs slots · Alternating directions", "一个时隙 = 625 µs · 主从交替（TDD）"), pad, 20, { size: 13, color: '#77848f', weight: 600 });
      D.text(ctx, mode === 'sco' ? localize("Reserved SCO voice slots", "SCO 语音：每 2 个时隙预留 1 格") : localize("Timeline", "时间线"), w - pad, 20, { size: 13, color: '#a9761f', align: 'right', weight: 600 });

      // draw two tracks: airtime
      for (let i = 0; i < SLOTS; i++) {
        const x = pad + i * sw;
        const isMaster = i % 2 === 0; // 中央/Master 时隙
        let kind = 'idle';
        if (mode === 'sco' && i < SLOTS - 2 && i % 3 === 1) kind = 'sco';
        else if (mode === 'acl' || (i % 3 !== 1)) kind = 'acl';

        const color = kind === 'sco' ? '#b04a3f' : kind === 'acl' ? (isMaster ? '#1f7a8c' : '#3c7a52') : 'rgba(160,160,160,.25)';
        ctx.save();
        D.rr(ctx, x + 1, top, sw - 3, rowH, 4);
        ctx.fillStyle = kind === 'idle' ? 'rgba(160,160,160,.12)' : D.withAlpha(color, 0.16);
        ctx.fill();
        ctx.strokeStyle = kind === 'idle' ? 'rgba(160,160,160,.3)' : D.withAlpha(color, .5);
        ctx.lineWidth = 1; ctx.stroke();
        ctx.restore();

        D.text(ctx, kind === 'sco' ? 'SCO' : kind === 'acl' ? (isMaster ? 'M' : 'S') : '—',
          x + sw / 2, top + rowH / 2 - 4, { size: 13, align: 'center', weight: 700, color: kind === 'idle' ? '#b3b0a8' : color });
        D.text(ctx, String(i), x + sw / 2, top + rowH - 12, { size: 13, align: 'center', color: '#98a0a8' });

        // arrow between slots
        if (i < SLOTS - 1) {
          D.arrow(ctx, x + sw - 3, top + rowH + 6, x + sw + 1, top + rowH + 6, 'rgba(29,39,51,.2)', 1, 3);
        }
      }

      // annotation
      let y = top + rowH + 26;
      if (mode === 'sco') {
        D.text(ctx, localize("● Red slots reserve voice bandwidth without retries", "● SCO 时隙（红）预留固定带宽，语音不重传，丢了用舒适噪声补"), pad, y, { size: 13, color: '#b04a3f', weight: 600 });
        D.text(ctx, localize("● ACL uses the remaining slots", "● ACL 数据只能在剩下的时隙里挤"), pad, y + 18, { size: 13, color: '#1f7a8c', weight: 600 });
      } else {
        D.text(ctx, localize("● ACL alone offers more bandwidth with variable delay", "● ACL 数据包可以连续占用时隙，吞吐更高但延迟不保证"), pad, y, { size: 13, color: '#1f7a8c', weight: 600 });
      }
    }

    const lab = Q.canvas(cv, { height: 220, draw });

    function update() {
      const total = SLOTS * SLOT_MS;
      const scoSlots = mode === 'sco' ? Math.floor((SLOTS - 2) / 3) : 0;
      const aclSlots = SLOTS - scoSlots;
      readout.innerHTML = `
        <span class="chip">${localize("Slot", "时隙")} <b>625 µs</b></span>
        <span class="chip">${localize("Window", "视窗")} <b>${total.toFixed(2)} ms</b></span>
        <span class="chip ${mode === 'sco' ? 'warn' : ''}">${localize("Reserved SCO", "SCO 预留")} <b>${scoSlots} ${localize(" slots", "格")}</b></span>
        <span class="chip">${localize("ACL available", "ACL 可用")} <b>${aclSlots} ${localize(" slots", "格")}</b></span>`;
      exp.innerHTML = mode === 'sco'
        ? localize("SCO regularly reserves slots for voice. Less data bandwidth remains during a call.", "语音链路每 3 个时隙预留 1 格给 SCO。这保证了准点到达，但也蚕食了数据吞吐——所以“边听歌边打电话”时音质会下降。")
        : localize("Without SCO all slots are available to ACL. This increases throughput but leaves no reserved voice time.", "没有 SCO 时，所有时隙都能给 ACL 数据用，吞吐更高，但语音需要靠重传来保实时，反而更脆弱。");
    }

    $$('#slot-mode button', root).forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.m;
      $$('#slot-mode button', root).forEach(x => x.classList.toggle('on', x === b));
      Q.sfx.click();
      update();
      if (mode === 'sco' && Q.complete('classic')) Q.toast(localize("Lab complete · Voice slots", "实验记录完成 · 语音时隙"), { icon: '🎙️' });
    }));

    update();
    return () => lab.dispose();
  }
})();
