/* ═══════════════════════════════════════════════════════════════
   Chapter 4 — 连接建立（CONNECT_IND · 连接参数 · 连接事件）
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const Q = window.BTQuest;
  const localize = Q.localize;
  const $ = Q.$, $$ = Q.$$;
  const D = Q.D;

  window.BTQuest.register({
    id: 'conn',
    num: '04',
    nav: localize("Connections", "连接建立"),
    navEn: 'CONNECTION · PARAMETERS',
    kicker: localize("CHAPTER 04 · Connections", "CHAPTER 04 · 连接"),
    title: localize("From discovery to connection", "从广播到连接"),
    titleEn: 'CONNECT_IND · THE HANDSHAKE',
    accent: '#1f7a8c',
    accent2: '#3c7a52',
    xp: 80,
    goal: localize("Find settings that pass the timing check and read the connection event timeline.", "调出一组合法的连接参数（Timeout > (1+Latency)×Interval），并看懂连接事件时序。"),
    lead: localize("A scanner initiates a connection with a  <em>CONNECT_IND</em>  packet. It sets the channel map, timing and timeout. Both radios then wake on schedule to exchange data and save energy.", "扫描器听够了广播，决定连上去。它发出一个 <em>CONNECT_IND</em> 包，一次性把未来的“游戏规则”定下来：跳频表、连接事件时间、超时。连接一旦建立，双方就按这个节奏定时醒来交换数据——这就是 BLE 省电的核心机制。"),
    content: () => `
      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">SPEC / 01</span>
          <div><div class="block-title">${localize("Inside CONNECT_IND", "CONNECT_IND 里装了什么")}</div>
          <div class="block-sub">InitA · AdvA · LLData(WindowSize…ChM, Hop, SCA)</div></div>
        </div>
        <div class="block-body">
          <p>${localize("The initiator sends ", "发起方（Initiator / Central）发出")} <code>CONNECT_IND</code>${localize(" to tell the advertiser how and when to meet on a data channel.", "，它同时是一个“告诉对方从今往后怎么找我”的契约。接收方（Advertiser / Peripheral）收到后，连接立即成立。")}</p>
        </div>
        <div class="pkt-table" style="display:table;width:100%">
          <table class="pkt-table">
            <tr><td>AA</td><td>${localize("Access address", "接入地址")} <span class="val">0x8E89BED6</span>${localize(" (fixed for advertising)", "（广播信道固定）")}</td></tr>
            <tr><td>InitA</td><td>${localize("Initiator address (often random)", "发起方地址（通常是 Central 的随机地址）")}</td></tr>
            <tr><td>AdvA</td><td>${localize("Advertiser address (peripheral)", "广播方地址（Peripheral）")}</td></tr>
            <tr><td>LLData</td><td>AA + CRCInit + WinSize + WinOffset + Interval + Latency + Timeout + ChM + Hop + SCA</td></tr>
          </table>
        </div>
        <div class="calc"><b>${localize("Note", "注意")}</b> ${localize("· Advertising uses a fixed access address, ", "· 广播用的是固定的接入地址")} <code>0x8E89BED6</code>${localize(". A connection uses a new address so receivers can identify its packets.", "；一旦进入连接，双方会改用一组新的接入地址，防止别的设备误收。")}</div>
      </div>

      <div class="block reveal">
        <div class="lab">
          <div class="lab-head"><span class="lab-tag">LAB 04</span><span class="lab-title">${localize("Balance power and latency", "连接参数实验室 · 调三个数看功耗与延迟")}</span><span class="lab-hint">${localize("Drag the sliders", "拖动滑块，观察时序与功耗")}</span></div>
          <div class="lab-body">
            <div class="param-grid">
              <div class="param-card">
                <div class="pc-label"><span>Connection Interval</span><span class="pc-val" id="v-ci">30 ms</span></div>
                <input type="range" id="s-ci" min="6" max="400" value="30" step="1">
                <div class="pc-sub">${localize("7.5 ms to 4 s in 1.25 ms steps. Shorter intervals reduce delay and use more power.", "7.5 ms – 4 s，步进 1.25 ms。越短延迟越低越费电。")}</div>
              </div>
              <div class="param-card">
                <div class="pc-label"><span>Slave Latency</span><span class="pc-val" id="v-lat">0</span></div>
                <input type="range" id="s-lat" min="0" max="20" value="0" step="1">
                <div class="pc-sub">${localize("How many events the peripheral may skip. Skipping saves power and can delay replies.", "从设备可跳过的连接事件数。越大越省电，但回传变慢。")}</div>
              </div>
              <div class="param-card">
                <div class="pc-label"><span>Supervision Timeout</span><span class="pc-val" id="v-to">4 s</span></div>
                <input type="range" id="s-to" min="10" max="3200" value="400" step="10">
                <div class="pc-sub">${localize("How long the link tolerates silence. Compare it with the time between replies.", "超过这段时间收不到对方就断开。必须 > (1+Latency)×Interval。")}</div>
              </div>
            </div>
            <canvas id="cv-conn" class="lab-canvas" style="margin-top:16px"></canvas>
            <div class="readout" id="conn-readout"></div>
            <div class="lab-note">
              <div class="ln-head"><span class="ln-dot"></span><span>${localize("Vertical lines mark connection events", "读图：竖线是连接事件")}</span></div>
              <div class="ln-body">${localize("Teal dots show central transmissions, green dots show replies and gray dashes show skipped events. Red dashes mark the supervision timeout window.", "青色点为 Central 发送、绿色点为 Peripheral 回应；灰色虚线是 Peripheral 跳过的连接事件（Slave Latency）。红色虚线之间是监督超时窗口——超出它就断线。")}</div>
              <div class="ln-task" id="conn-mission"></div>
            </div>
          </div>
        </div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">CORE / 02</span>
          <div><div class="block-title">${localize("Scheduled connection events", "连接事件：每隔一段时间“约会一次”")}</div>
          <div class="block-sub">Connection Event · Anchor Point</div></div>
        </div>
        <div class="block-body">
          <p>${localize("At each interval the central transmits at the ", "连接后，Central 在每个连接间隔的")} <strong>${localize("anchor point", "锚点（Anchor Point）")}</strong> ${localize(". The peripheral replies and both sides may exchange more packets. Between events the radio can ", "先发一包，Peripheral 收到后回一包，双方可以继续来回，直到本次事件结束。事件结束到下一个间隔之间，射频")}<em>${localize("sleep", "完全休眠")}</em>${localize('.', '。')}</p>
          <p style="margin-top:10px">${localize("BLE saves power by ", "这就是 BLE 省电的根源：")}<strong>${localize("waking briefly at agreed times.", "不是一直开着，而是按约好的时间短暂醒来。")}</strong></p>
        </div>
        <div class="formula">${localize("An event lasts a few milliseconds. The radio can then ", "一次连接事件 ≈ 束~ 几毫秒，其余时间")} <b>Sleep</b>  ${localize("→ Duty cycle often &lt; 1%", "→  占空比常常 &lt; 1%")}</div>
        <div class="warnbox"><b>${localize("Latency trade-off", "Latency 的陷阱")}</b> ${localize("· With latency 4, the peripheral can skip four consecutive events. The link remains active, but the wait can be noticeable.", "· 若 Slave Latency = 4，Peripheral 可以连续跳过 4 个连接事件不回应。这不代表断线，但如果你期待它“立刻回数据”，就可能感觉延迟很大。")}</div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">CORE / 03</span>
          <div><div class="block-title">${localize("Connection roles", "连接的三种状态与角色")}</div>
          <div class="block-sub">${localize("A device can participate in multiple connections", "Central / Peripheral 可以同时扮演多个")}</div></div>
        </div>
        <div class="block-body">
          <p>${localize("The initiator becomes the ", "连接建立后，发 CONNECT_IND 的一方是")} <strong>Central</strong>${localize(" and the advertiser becomes the ", "（原 Master），另一方是")} <strong>Peripheral</strong>${localize(". Each connection has its own interval, latency and hop sequence.", "（原 Slave）。一个设备可以同时带多个连接（多主多从），每个连接有独立的 Interval、Latency、跳频表。")}</p>
        </div>
        <div class="mini-grid">
          <div class="mini-card"><div class="mini-k">${localize("Timing check", "关键公式")}</div><div class="mini-v">Timeout &gt; (1+Latency)×Interval</div><div class="mini-k" style="margin-top:6px">${localize("Required in this model", "否则规范不允许")}</div></div>
          <div class="mini-card"><div class="mini-k">${localize("Typical settings", "典型参数")}</div><div class="mini-v">30–50 ms</div><div class="mini-k" style="margin-top:6px">${localize("Wearables", "多数可穿戴")}</div></div>
          <div class="mini-card"><div class="mini-k">${localize("HID keyboard", "HID 键盘")}</div><div class="mini-v">7.5–15 ms</div><div class="mini-k" style="margin-top:6px">${localize("Low latency", "要低延迟")}</div></div>
          <div class="mini-card"><div class="mini-k">Beacon</div><div class="mini-v">${localize("No connection", "不连接")}</div><div class="mini-k" style="margin-top:6px">${localize("Advertising only", "只广播")}</div></div>
        </div>
      </div>
    `,
    quizzes: [
      {
        tag: localize("CHECKPOINT · Timing", "CHECKPOINT · 参数约束"),
        q: localize("Which relationship does this model check?", "连接参数必须满足的关系是？"),
        opts: [
          'Timeout < Interval',
          'Timeout > (1 + Slave Latency) × Interval',
          localize("Latency must be at most 4", "Latency 不能超过 4"),
          localize("Interval must equal 30 ms", "Interval 必须等于 30 ms")
        ],
        answer: 1,
        explain: localize("The timeout must leave enough time for a reply after skipped events. This lab illustrates a simplified lower bound.", "规范要求监督超时必须大于 (1+Latency)×Interval，否则从设备理论上还没到该回应的时刻就可能被判定超时。")
      },
      {
        tag: localize("CHECKPOINT · Connection setup", "CHECKPOINT · 连接建立"),
        q: localize("Which role does the sender of CONNECT_IND take?", "连接建立后，发起 CONNECT_IND 的设备角色是？"),
        opts: ['Peripheral', 'Observer', 'Central', 'Broadcaster'],
        answer: 2,
        explain: localize("The initiator becomes the central and the advertiser becomes the peripheral.", "发出 CONNECT_IND 的是 Initiator，连接成立后称为 Central；被连接方成为 Peripheral。")
      },
      {
        tag: localize("CHECKPOINT · Power", "CHECKPOINT · 省电机制"),
        q: localize("How does BLE save energy on a connection?", "BLE 省电的关键机制是？"),
        opts: [localize("Disable the radio permanently", "关闭无线电"), localize("Wake for scheduled events and sleep in between", "按连接间隔周期性醒来，其余时间休眠"), localize("Reduce transmit power", "降低发射功率"), localize("Use only one channel", "只用 1 条信道")],
        answer: 1,
        explain: localize("Radios sleep between events and wake briefly to exchange packets.", "连接事件之间射频休眠，设备大部分时间都在睡，只在约定的锚点短暂醒来收发。")
      }
    ],
    takeaway: [
      localize("CONNECT_IND sets the access address, channel map and timing.", "CONNECT_IND 一次性定下接入地址、跳频表、连接参数。"),
      localize("The interval spaces events so radios can sleep between them.", "连接事件按 Interval 周期发生，事件之间射频休眠，这是省电根本。"),
      localize("This model checks timeout > (1 + latency) × interval.", "Timeout 必须 > (1+Latency)×Interval。"),
      localize("The central initiates and the peripheral responds. Devices can have multiple links.", "Central 发起、Peripheral 响应；一个设备可同时有多个连接。")
    ],
    nextHint: localize("Next, see how the devices hop together and update their channel map.", "连接建立后，双方在数据信道上跳频传数据。下一章拆跳频与信道图更新。"),
    mount: mountConn
  });

  function mountConn(root) {
    const cv = $('#cv-conn', root);
    if (!cv) return;
    const sCi = $('#s-ci', root), sLat = $('#s-lat', root), sTo = $('#s-to', root);
    const vCi = $('#v-ci', root), vLat = $('#v-lat', root), vTo = $('#v-to', root);
    const readout = $('#conn-readout', root), mission = $('#conn-mission', root);

    const st = { ci: 30, lat: 0, to: 400 };

    const lab = Q.canvas(cv, { height: 260, draw });

    function pct(a, b) { return Q.clamp((a - b) / b, 0, 1); }

    function draw(ctx, w, h, t) {
      const padL = 46, padR = 18;
      const innerW = w - padL - padR;
      const lanes = [h * 0.36, h * 0.68];
      const timelineW = 1000; // ms 视图，滚动
      const scroll = (t / 30) % timelineW;
      const toX = ms => padL + ((ms - scroll) % timelineW + timelineW) % timelineW / timelineW * innerW;

      // lanes
      ctx.save();
      ctx.strokeStyle = 'rgba(38,49,61,.14)';
      for (const y of lanes) { ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke(); }
      ctx.restore();
      D.text(ctx, 'Central', 10, lanes[0] + 4, { size: 13, color: '#1f7a8c', weight: 700 });
      D.text(ctx, 'Peripheral', 10, lanes[1] + 4, { size: 13, color: '#3c7a52', weight: 700 });

      // connection events
      const interval = st.ci;
      const n = Math.ceil(timelineW / interval) + 2;
      for (let i = -1; i < n; i++) {
        const evtMs = i * interval;
        if (evtMs < 0) continue;
        const x = toX(evtMs);
        if (x < padL - 40 || x > w - padR + 20) continue;
        const isSkip = st.lat > 0 && (i % (st.lat + 1) !== 0);
        // anchor
        ctx.save();
        ctx.strokeStyle = isSkip ? 'rgba(160,160,160,.35)' : 'rgba(31,122,140,.5)';
        ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(x, lanes[0] - 18); ctx.lineTo(x, lanes[1] + 18); ctx.stroke();
        ctx.restore();
        if (!isSkip) {
          // central packet
          ctx.fillStyle = '#1f7a8c';
          D.rr(ctx, x - 1, lanes[0] - 5, 5, 10, 2); ctx.fill();
          // peripheral response
          ctx.fillStyle = '#3c7a52';
          D.rr(ctx, x + 4, lanes[1] - 5, 5, 10, 2); ctx.fill();
          // arrow between
          const g = ctx.createLinearGradient(x, lanes[0], x + 3, lanes[1]);
          g.addColorStop(0, 'rgba(31,122,140,.55)'); g.addColorStop(1, 'rgba(60,122,82,.55)');
          ctx.fillStyle = g; ctx.fillRect(x + 1, lanes[0] + 6, 3, lanes[1] - lanes[0] - 12);
        } else {
          ctx.strokeStyle = 'rgba(160,160,160,.4)';
          ctx.beginPath(); ctx.moveTo(x - 3, lanes[1]); ctx.lineTo(x + 3, lanes[1]); ctx.stroke();
        }
      }

      // timeout window
      const toMs = st.to;
      const x1 = toX(0), x2 = toX(toMs);
      ctx.save();
      ctx.strokeStyle = 'rgba(176,74,63,.4)';
      ctx.setLineDash([4, 4]); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x1, 12); ctx.lineTo(x1, h - 26); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x2, 12); ctx.lineTo(x2, h - 26); ctx.stroke();
      ctx.restore();
      D.text(ctx, 'Supervision Timeout = ' + (st.to / 1000).toFixed(1) + ' s', (x1 + x2) / 2, h - 14, { size: 13, color: '#b04a3f', align: 'center', weight: 600 });

      // duty cycle estimate
      const duty = 0.3 / Math.max(st.ci, 7.5) * 100; // event ~0.3ms
      D.text(ctx, '~ ' + duty.toFixed(2) + localize("% airtime", "% 空中时间"), w - padR, 12, { size: 13, color: '#a9761f', align: 'right', weight: 600 });
    }

    function update() {
      vCi.textContent = st.ci + ' ms';
      vLat.textContent = st.lat;
      vTo.textContent = (st.to / 1000).toFixed(1) + ' s';
      sCi.value = st.ci; sLat.value = st.lat; sTo.value = st.to;

      const minTo = (1 + st.lat) * st.ci;
      const valid = st.to > minTo;
      const duty = 0.3 / Math.max(st.ci, 7.5) * 100;
      const latencyMs = (st.lat + 1) * st.ci;

      readout.innerHTML = `
        <span class="chip">${localize("Per cycle", "每周期")} <b>${st.ci} ms</b></span>
        <span class="chip">${localize("Reply interval", "有效回传间隔")} <b>${latencyMs} ms</b></span>
        <span class="chip ${duty > 1 ? 'warn' : 'good'}">${localize("Duty cycle", "占空比")} <b>${duty.toFixed(2)}%</b></span>
        <span class="chip ${valid ? 'good' : 'bad'}">${localize("Timeout check", "Timeout 约束")} <b>${valid ? 'OK' : localize("Invalid", "违规")}</b></span>`;

      if (!valid) {
        mission.innerHTML = `<span class="mission-todo">${localize("× Timeout must exceed (1 + latency) × interval = ", "× Timeout 必须大于 (1+Latency)×Interval =")} ${minTo.toFixed(1)} ${localize(" ms. Increase the timeout or reduce the interval or latency.", "ms。真实设备会拒绝这组参数。")}</span>` + (Q.state.done._connPack ? '' : '');
      } else if (st.lat >= 4 && st.ci <= 50) {
        mission.innerHTML = localize("<span class=\"mission-ok\">✓ Low latency and low power · Common on fitness bands</span>", "<span class=\"mission-ok\">✓ 低延迟 + 高省电兼顾 · 常见于手环</span>");
      } else if (st.ci >= 100) {
        mission.innerHTML = `<span class="mission-todo">${localize("Power saving · A 112 ms cycle can suit infrequent sensor reports.", "偏“省电模式”：112 ms 周期很常见于不频繁上报的传感器。")}</span>`;
      } else {
        mission.innerHTML = localize("Try a short interval for low latency or a longer interval and higher latency to save power.", "拖动滑块尝试：低延迟（小 Interval）或高省电（大 Interval + 大 Latency）。");
      }

      if (st.to > minTo && st.ci <= 160 && st.lat >= 1) {
        if (!Q.state.done['conn_param']) {
          Q.state.done['conn_param'] = Date.now();
          Q.save();
        }
      }
      checkComplete(valid);
    }

    function checkComplete(valid) {
      if (valid && st.lat >= 2 && st.ci <= 80) {
        if (Q.complete('conn')) Q.toast(localize("Lab complete · Connection settings", "实验记录完成 · 连接参数"), { icon: '🔗' });
      }
    }

    sCi.addEventListener('input', () => { st.ci = +sCi.value; Q.sfx.tick(); update(); });
    sLat.addEventListener('input', () => { st.lat = +sLat.value; Q.sfx.tick(); update(); });
    sTo.addEventListener('input', () => { st.to = +sTo.value; Q.sfx.tick(); update(); });

    update();
    return () => lab.dispose();
  }
})();
