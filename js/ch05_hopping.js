/* ═══════════════════════════════════════════════════════════════
   Chapter 5 — 数据信道与跳频
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const Q = window.BTQuest;
  const localize = Q.localize;
  const $ = Q.$, $$ = Q.$$;
  const D = Q.D;

  const DATA_CH = 37; // 索引 0..36

  /* ── CSA#2 核心（按规范步骤实现，用于教学演示） ── */
  function permute(x) {
    x = x & 0xFFFF;
    x = ((x & 0xAAAA) >> 1) | ((x & 0x5555) << 1);
    x = ((x & 0xCCCC) >> 2) | ((x & 0x3333) << 2);
    x = ((x & 0xF0F0) >> 4) | ((x & 0x0F0F) << 4);
    x = ((x & 0xFF00) >> 8) | ((x & 0x00FF) << 8);
    return x & 0xFFFF;
  }
  function prnE(chId, counter) {
    return permute(permute(chId ^ (counter & 0xFFFF)));
  }
  function csa2(chId, counter, used) {
    const N = used.length;
    if (!N) return -1;
    const prn = prnE(chId, counter);
    const unmapped = prn % N;
    if (used.indexOf(unmapped) !== -1) return unmapped;
    let remap = Math.floor(prn * N / 65536);
    for (let i = 0; i < N; i++) {
      const ch = used[(remap + i) % N];
      if (ch !== undefined) return ch;
    }
    return used[0];
  }
  function csa1(hop, counter, used) {
    const N = used.length;
    if (!N) return -1;
    let unmapped = (counter * hop) % 37;
    let idx = used.indexOf(unmapped);
    if (idx !== -1) return unmapped;
    let remap = Math.floor(unmapped * N / 37);
    for (let i = 0; i < N; i++) {
      const ch = used[(remap + i) % N];
      if (ch !== undefined) return ch;
    }
    return used[0];
  }

  const st = {
    used: Array.from({ length: DATA_CH }, (_, i) => i), // 全部在用
    pick: -1,
    counter: 0,
    algo: 'csa2',
    hop: 5,
    chId: 0x8E89,
    trail: []
  };

  window.BTQuest.register({
    id: 'hopping',
    num: '05',
    nav: localize("Channel hopping", "数据信道与跳频"),
    navEn: 'DATA CHANNELS · HOPPING',
    kicker: localize("CHAPTER 05 · Link Layer", "CHAPTER 05 · 链路层"),
    title: localize("Follow the hops", "跳出一张活地图"),
    titleEn: 'CHANNEL MAP & FREQUENCY HOPPING',
    accent: '#1f7a8c',
    accent2: '#55619b',
    xp: 80,
    goal: localize("Disable most channels and see how the hop sequence changes.", "把信道图删到只剩少量可用信道，观察跳频序列如何只在剩下的信道里发生。"),
    lead: localize("Once connected, both radios follow the same sequence across  <em>37 data channels</em>. The link layer evaluates their quality and removes poor channels from the <em>channel map</em>. This is adaptive frequency hopping.", "连接建立后，广播信道就不用了。双方只在 <em>37 条数据信道</em>上按同一个伪随机序列跳。链路层会持续评估每条信道的质量，把坏的从<em>信道图</em>里剔除——这就是 BLE 的自适应跳频。"),
    content: () => `
      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">SPEC / 01</span>
          <div><div class="block-title">${localize("37 data channels numbered 0–36", "37 条数据信道，来自 0–36 号索引")}</div>
          <div class="block-sub">${localize("Primary advertising channels 37–39 stay out of the hop sequence", "37 / 38 / 39 是广播专用，不参与连接跳频")}</div></div>
        </div>
        <div class="block-body">
          <p>${localize("Of the 40 BLE channels, ", "BLE 的 40 个信道里，索引")} <strong>0–36</strong> ${localize(" carry data and ", "是数据信道，")}<strong>37–39</strong> ${localize(" carry primary advertisements. The frequency plot here uses a simplified grid of ", "是广播信道。连接后只使用数据信道，且频率映射依旧是")} <code>f = 2402 + 2k</code> MHz${localize('.', '。')}</p>
        </div>
        <div class="fact-strip">
          <div><div class="fact-k">${localize("Data channel", "数据信道")}</div><div class="fact-v">37 <small>${localize(" channels", "条")}</small></div></div>
          <div><div class="fact-k">${localize("channel map", "信道图")}</div><div class="fact-v">5 <small>${localize(" bytes", "字节")}</small></div></div>
          <div><div class="fact-k">${localize("Channel map bits", "位图有效位")}</div><div class="fact-v">37 <small>${localize(" bits", "位")}</small></div></div>
          <div><div class="fact-k">${localize("Advertising channel", "广播信道")}</div><div class="fact-v">3 <small>${localize(" channels", "条")}</small></div></div>
        </div>
        <div class="calc"><b>${localize("Channel map (ChM)", "信道图（ChM）")}</b> ${localize("· The map has 5 bytes. Bits 0–36 mark usable channels with a 1. Bits 37–39 stay at 0. Keep at least two data channels enabled.", "· 5 字节 = 40 位，其中 bit 0–36 对应数据信道 0–36，置 1 表示“可用”。37/38/39 对应的位必须为 0。规范要求至少有 2 条信道在用（实际建议更多）。")}</div>
      </div>

      <div class="block reveal">
        <div class="lab">
          <div class="lab-head"><span class="lab-tag">LAB 05</span><span class="lab-title">${localize("Edit the channel map", "跳频沙盘 · 点击信道开关，看跳频序列怎么变")}</span><span class="lab-hint">${localize("Gray means excluded", "灰色 = 已从信道图剔除")}</span></div>
          <div class="lab-body">
            <canvas id="cv-hop" class="lab-canvas"></canvas>
            <div class="ctl-row">
              <span class="ctl-label">${localize("Algorithm", "算法")}</span>
              <div class="ctl-group" id="grp-algo"><button data-a="csa2" class="on">CSA#2 (BLE 5)</button><button data-a="csa1">${localize("CSA #1 (legacy)", "CSA#1（旧）")}</button></div>
              <span class="ctl-label">Hop</span>
              <div class="ctl-group" id="grp-hop"><button data-h="5" class="on">5</button><button data-h="9">9</button><button data-h="13">13</button></div>
            </div>
            <div class="readout" id="hop-readout"></div>
            <div class="lab-note" id="hop-explain">
              <div class="ln-head"><span class="ln-dot"></span><span id="hop-exp-title">${localize("Select channels to exclude them", "先点几条信道把它们“赶出”信道图")}</span></div>
              <div class="ln-body" id="hop-exp-body">${localize("Excluded channels cannot be selected. Disable half of them and see how often the rest appear.", "被剔除的信道永远不会被选中——这就是跳频如何避开 Wi-Fi 干扰的核心机制。试试点掉一半信道，看剩下的信道如何被更频繁地访问。")}</div>
              <div class="ln-task" id="hop-mission"></div>
            </div>
          </div>
        </div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">CORE / 02</span>
          <div><div class="block-title">${localize("Comparing CSA #1 and CSA #2", "CSA#1 与 CSA#2：跳频算法换代")}</div>
          <div class="block-sub">Channel Selection Algorithm</div></div>
        </div>
        <div class="block-body">
          <p><strong>CSA#1</strong> ${localize(" uses a hop increment modulo 37 and remaps unavailable channels. Early BLE devices used this simple sequence.", "用“事件计数 × hopIncrement 取模 37”得到候选信道，再用信道图重映射。它简单，但抗干扰和均匀性一般，BLE 4.0/4.1 时代为主。")}</p>
          <p style="margin-top:10px"><strong>CSA#2</strong> ${localize(", introduced in Bluetooth 5, mixes a 16-bit ", "从 BLE 5.0 起成为默认：先把 16 位")}<em>${localize("channel identifier", "信道标识")}</em>${localize(" with the event counter using XOR and permutations. The resulting number determines the candidate and remapping.", "与事件计数异或，再经过置换函数混淆，得到伪随机数，然后取模、重映射。它对窄带干扰的规避更好，也更难被预测。")}</p>
        </div>
        <div class="formula">CSA#2: prn = permute(permute(chId ⊕ eventCounter))</div>
        <div class="infobox"><b>${localize("Where does chId come from?", "chId 从哪来？")}</b> ${localize("· Both devices XOR the upper and lower halves of the access address. They can then calculate identical sequences independently.", "· 它是连接建立时确定的“信道标识”，由接入地址的高低 16 位异或得到，双方都知道。因此两端无需通信就能算出完全相同的跳频序列。")}</div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">CORE / 03</span>
          <div><div class="block-title">${localize("Switching maps together", "信道图更新：一次“密约”的换图")}</div>
          <div class="block-sub">LL_CHANNEL_MAP_IND + Instant</div></div>
        </div>
        <div class="block-body">
          <p>${localize("When channels fail repeatedly, the link layer can send ", "当链路层发现某些信道持续失败，它会发起")} <code>LL_CHANNEL_MAP_IND</code>${localize(" with a new 5-byte map and an ", "，携带新的 5 字节图和")} <strong>Instant</strong>${localize(" (the event number at which both sides switch).", "（生效的连接事件编号）。双方在同一个 Instant 切换新图，保证不丢包。")}</p>
          <p style="margin-top:10px">${localize("Both devices must agree on the ", "这就是为什么“换图”必须用")} <em>${localize("instant", "立即数")}</em> ${localize(". Otherwise they could tune to different frequencies and miss each other.", "对齐——如果两端各换各的，就会出现一段谁也收不到谁的黑洞。")}</p>
        </div>
        <div class="warnbox"><b>${localize("Troubleshooting", "排障提示")}</b> ${localize("· Frequent retransmissions and map updates can indicate congestion. Try moving nearby Wi-Fi traffic to 5 GHz.", "· 如果你抓到大量“重传 + 信道图更新”，通常说明 2.4 GHz 环境很糟（Wi-Fi 满载、微波炉）。这时可以考虑：调整 Wi-Fi 信道、开启 5 GHz、或让 BLE 用 Coded PHY 拉距离。")}</div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">SPEC / 04</span>
          <div><div class="block-title">${localize("How much fits in an event?", "跳频不是万能：吞吐也看“事件里能装多少”")}</div>
          <div class="block-sub">${localize("Packet count affects throughput", "每个连接事件的包数决定实际吞吐")}</div></div>
        </div>
        <div class="block-body">
          <p>${localize("Hopping helps with interference. ", "跳频解决“抗干扰”，但")}<strong>${localize("Throughput", "吞吐")}</strong>${localize(" depends on packet size and the number of packets per event. Four packets every 30 ms use only a fraction of the raw 2M rate.", "取决于每个连接事件里能连续交换多少个包（受 MTU、每包往返、事件长度限制）。一个 30 ms 间隔、每事件 4 包的连接，理论吞吐远低于持续满速的 2M PHY。")}</p>
        </div>
        <div class="calc"><b>${localize("Estimating airtime", "直觉换算")}</b> ${localize("· At 1M, each byte takes about 8 µs plus fixed packet overhead. Larger MTUs and more packets per event can improve throughput.", "· 每个空包往返约 2×(1M PHY 下 1 字节 ≈ 8 µs 加上固定开销)。所以提升吞吐往往要先提升 MTU 与每事件包数，而不是只提高间隔频率。")}</div>
      </div>

      <div class="block reveal">
        <div class="lab">
          <div class="lab-head"><span class="lab-tag">LAB 05b</span><span class="lab-title">${localize("Throughput calculator", "吞吐计算器 · 三个旋钮决定你有多快")}</span><span class="lab-hint">${localize("Adjust settings for a live estimate", "拖动滑块看实时估算")}</span></div>
          <div class="lab-body">
            <div class="param-grid">
              <div class="param-card">
                <div class="pc-label"><span>ATT_MTU</span><span class="pc-val" id="tp-mtu-v">23 B</span></div>
                <input type="range" id="tp-mtu" min="23" max="247" value="23" step="1">
                <div class="pc-sub">${localize("Payload per packet = MTU − 3", "单包有效载荷 = MTU − 3")}</div>
              </div>
              <div class="param-card">
                <div class="pc-label"><span>${localize("Packets per event", "每事件包数")}</span><span class="pc-val" id="tp-ppv-v">4</span></div>
                <input type="range" id="tp-ppv" min="1" max="20" value="4" step="1">
                <div class="pc-sub">${localize("Limited by event length and PHY", "受连接事件长度与 PHY 限制")}</div>
              </div>
              <div class="param-card">
                <div class="pc-label"><span>${localize("Connection interval", "连接间隔")}</span><span class="pc-val" id="tp-ci-v">30 ms</span></div>
                <input type="range" id="tp-ci" min="6" max="200" value="30" step="1">
                <div class="pc-sub">${localize("Time between wake-ups", "每次醒来之间隔多久")}</div>
              </div>
              <div class="param-card">
                <div class="pc-label"><span>PHY</span><span class="pc-val" id="tp-phy-v">1M</span></div>
                <input type="range" id="tp-phy" min="1" max="2" value="1" step="1">
                <div class="pc-sub">${localize("2M doubles the raw rate", "1M / 2M，速率翻倍")}</div>
              </div>
            </div>
            <div class="readout" id="tp-readout"></div>
            <div class="formula" id="tp-formula" style="margin-top:14px"></div>
            <div class="mission-line" id="tp-mission"></div>
          </div>
        </div>
      </div>
    `,
    quizzes: [
      {
        tag: localize("CHECKPOINT · Frequency order", "CHECKPOINT · 信道编号"),
        q: localize("Which channels carry connection events?", "连接建立后，双方跳频时使用的是哪些信道？"),
        opts: [localize("All 40 channels", "全部 40 个信道"), localize("Advertising channels 37–39", "37–39 三条广播信道"), localize("37 data channels numbered 0–36", "0–36 共 37 条数据信道"), localize("Only two primary channels", "只有 2 条主信道")],
        answer: 2,
        explain: localize("A connection hops among enabled data channels numbered 0–36.", "广播信道只在发现阶段使用；连接后使用 0–36 这 37 条数据信道。")
      },
      {
        tag: localize("CHECKPOINT · Channel map", "CHECKPOINT · 信道图"),
        q: localize("How should bits 37, 38 and 39 be set?", "信道图（Channel Map）中，37 / 38 / 39 对应的位应该是什么？"),
        opts: [localize("All 1", "必须为 1"), localize("All 0", "必须为 0"), localize("Either value", "随意"), localize("They show transmit power", "表示发射功率")],
        answer: 1,
        explain: localize("Primary advertising channels are excluded. At least two data channels must remain enabled.", "广播信道不参与连接跳频，其信道图中的对应位必须为 0。规范还要求至少 2 条数据信道在用。")
      },
      {
        tag: localize("CHECKPOINT · Map updates", "CHECKPOINT · 换图时机"),
        q: localize("Why does a map update need an instant?", "信道图更新为什么需要 Instant？"),
        opts: [localize("To encrypt the map", "为了加密"), localize("To switch both devices at the same event and prevent packet loss", "为了保证双方在同一连接事件切换新图，避免丢包"), localize("To hop faster", "为了加快跳频"), localize("To save power", "为了省电")],
        answer: 1,
        explain: localize("The instant is the event number when both devices switch maps. This keeps their channel choices aligned.", "Instant 指定生效的连接事件编号，双方在同一事件切换，避免两端使用不同信道图造成黑洞。")
      }
    ],
    takeaway: [
      localize("A 5-byte map tracks availability for channels 0–36.", "连接后只使用 0–36 共 37 条数据信道；信道图 5 字节位图描述可用性。"),
      localize("CSA #2 combines chId and event count so both radios select the same channel.", "CSA#2 用 chId 与事件计数生成伪随机序列，两端无需通信即可同步。"),
      localize("LL_CHANNEL_MAP_IND specifies the instant for a synchronized change.", "信道图更新用 LL_CHANNEL_MAP_IND + Instant，对齐切换避免丢包。"),
      localize("Hopping helps with interference. Throughput also depends on MTU and packets per event.", "跳频解决抗干扰，吞吐还取决于 MTU 与每事件包数。")
    ],
    nextHint: localize("Next, explore the attributes a device exposes after connection.", "链路已经可靠。接下来，看看连上之后那些“属性”到底长什么样。"),
    mount: mountHop
  });

  /* ───────────── lab ───────────── */
  function mountHop(root) {
    const cv = $('#cv-hop', root);
    if (!cv) return;
    const readout = $('#hop-readout', root);
    const mission = $('#hop-mission', root);
    const expTitle = $('#hop-exp-title', root);
    const expBody = $('#hop-exp-body', root);

    const lab = Q.canvas(cv, { height: 240, draw });

    function usedList() { return st.used.slice().sort((a, b) => a - b); }

    function updateReadout() {
      const used = usedList();
      const hop = st.algo === 'csa2'
        ? csa2(st.chId, st.counter, used)
        : csa1(st.hop, st.counter, used);
      readout.innerHTML = `
        <span class="chip">${localize("Enabled", "在用信道")} <b>${used.length} / 37</b></span>
        <span class="chip">${localize("Algorithm", "算法")} <b>${st.algo.toUpperCase()}</b></span>
        <span class="chip">${localize("Event count", "事件计数")} <b id="hop-ctr">${st.counter}</b></span>
        <span class="chip gold">${localize("Current channel", "当前信道")} <b>${hop >= 0 ? hop : '—'}</b></span>`;

      if (used.length < 2) {
        mission.innerHTML = localize("<span class=\"mission-todo\">× Keep at least two channels enabled.</span>", "<span class=\"mission-todo\">× 规范要求至少 2 条信道在用。再点掉一条就“非法”了。</span>");
      } else if (used.length <= 10) {
        mission.innerHTML = localize("<span class=\"mission-ok\">✓ With few channels left, interference is harder to avoid.</span>", "<span class=\"mission-ok\">✓ 极端场景：只剩少量信道，跳频空间很小，抗干扰下降</span>");
      } else {
        mission.innerHTML = `${localize("Enabled · ", "还剩")} ${used.length} ${localize(" channels. Remove some and watch the remaining sequence.", "条在用。点掉几条，观察跳频如何只在剩下的信道里发生。")}`;
      }

      if (used.length <= 12 && used.length >= 2 && st.pick >= 0) {
        if (Q.complete('hopping')) Q.toast(localize("Lab complete · Channel map", "实验记录完成 · 信道图"), { icon: '🗺️' });
      }
    }

    function draw(ctx, w, h, t) {
      const pad = 26;
      const cols = 19, rows = 2;
      const cellW = (w - pad * 2) / cols;
      const cellH = 46;
      const gap = 6;
      const top = 40;

      const used = usedList();
      const N = used.length;
      // 计算最近 12 次跳频
      const seq = [];
      for (let i = 0; i < 12; i++) {
        const c = N ? (st.algo === 'csa2' ? csa2(st.chId, st.counter - i, used) : csa1(st.hop, st.counter - i, used)) : -1;
        seq.push(c);
      }
      const cur = seq[0];

      // header
      D.text(ctx, localize("Data channels 0–36", "数据信道 0–36"), pad, 18, { size: 13, color: '#77848f', weight: 600 });
      D.text(ctx, localize("Gray = excluded", "灰 = 已从信道图剔除"), w - pad, 18, { size: 13, color: '#98a0a8', align: 'right' });

      for (let k = 0; k < 37; k++) {
        const r = Math.floor(k / cols), c = k % cols;
        const x = pad + c * cellW;
        const y = top + r * (cellH + gap);
        const on = st.used.indexOf(k) !== -1;
        const isCur = k === cur;
        const isPick = k === st.pick;
        const pulse = isCur ? 0.5 + 0.5 * Math.sin(t / 160) : 0;

        ctx.save();
        D.rr(ctx, x + 1, y, cellW - 2, cellH, 5);
        if (!on) {
          ctx.fillStyle = 'rgba(120,120,120,.10)';
        } else if (isCur) {
          ctx.fillStyle = D.withAlpha('#1f7a8c', 0.18 + pulse * 0.18);
        } else {
          ctx.fillStyle = '#fffdf8';
        }
        ctx.fill();
        ctx.strokeStyle = isCur ? '#1f7a8c' : (isPick ? '#3c7a52' : 'rgba(29,39,51,.12)');
        ctx.lineWidth = isCur ? 2 : 1;
        if (!on) ctx.setLineDash([3, 3]);
        ctx.stroke();
        ctx.restore();

        D.text(ctx, String(k), x + cellW / 2 - 7, y + cellH / 2, { size: 13, weight: isCur ? 700 : 500, color: on ? (isCur ? '#1f7a8c' : '#3b4653') : '#b3b0a8', align: 'center' });
        // sequence badge
        const idxInSeq = seq.indexOf(k);
        if (idxInSeq >= 0 && on) {
          D.text(ctx, String(idxInSeq), x + cellW / 2 + 8, y + 10, { size: 13, color: idxInSeq === 0 ? '#1f7a8c' : '#a9761f', weight: 700, align: 'center' });
        }
      }

      // legend / counters
      const by = top + rows * (cellH + gap) + 10;
      D.text(ctx, localize("● Current hop", "● 当前跳频点"), pad, by, { size: 13, color: '#1f7a8c', weight: 600 });
      D.text(ctx, localize("Numbers show the last 12 hops", "数字 = 最近 12 次的跳频顺序"), pad + 110, by, { size: 13, color: '#a9761f', weight: 600 });
      // hop history ribbon
      const rx = pad, ry = by + 14, rw = w - pad * 2;
      const bw = Math.min(28, rw / 12 - 3);
      for (let i = 0; i < 12; i++) {
        const x = rx + i * (bw + 3);
        const c = seq[i];
        const ok = c >= 0 && st.used.indexOf(c) !== -1;
        ctx.save();
        D.rr(ctx, x, ry, bw, 22, 4);
        ctx.fillStyle = i === 0 ? D.withAlpha('#1f7a8c', .22) : (ok ? 'rgba(31,122,140,.08)' : 'rgba(176,74,63,.10)');
        ctx.fill();
        if (i === 0) { ctx.strokeStyle = '#1f7a8c'; ctx.lineWidth = 1.4; ctx.stroke(); }
        ctx.restore();
        D.text(ctx, c >= 0 ? String(c) : '—', x + bw / 2, ry + 11, { size: 13, color: i === 0 ? '#1f7a8c' : '#68727d', align: 'center', weight: i === 0 ? 700 : 500 });
      }
    }

    function hitCell(px, py, w) {
      const pad = 26, cols = 19, cellW = (w - pad * 2) / cols, cellH = 46, gap = 6, top = 40;
      const c = Math.floor((px - pad) / cellW);
      const r = Math.floor((py - top) / (cellH + gap));
      if (c < 0 || c >= cols || r < 0 || r >= 2) return -1;
      const k = r * cols + c;
      return k < 37 ? k : -1;
    }

    cv.addEventListener('pointermove', e => {
      const rect = cv.getBoundingClientRect();
      const k = hitCell(e.clientX - rect.left, e.clientY - rect.top, lab.w);
      cv.style.cursor = k >= 0 ? 'pointer' : 'default';
    });

    cv.addEventListener('click', e => {
      const rect = cv.getBoundingClientRect();
      const k = hitCell(e.clientX - rect.left, e.clientY - rect.top, lab.w);
      if (k < 0) return;
      const idx = st.used.indexOf(k);
      if (idx !== -1) {
        if (st.used.length <= 2) return; // 至少留 2
        st.used.splice(idx, 1);
        Q.sfx.wrong();
      } else {
        st.used.push(k);
        st.used.sort((a, b) => a - b);
        Q.sfx.click();
      }
      st.pick = k;
      updateReadout();
      describe(k);
    });

    function describe(k) {
      const on = st.used.indexOf(k) !== -1;
      const used = usedList();
      const seq = [];
      for (let i = 0; i < 12; i++) seq.push(st.algo === 'csa2' ? csa2(st.chId, st.counter - i, used) : csa1(st.hop, st.counter - i, used));
      const freq = 2402 + 2 * k;
      expTitle.textContent = `${localize("Channel ", "信道")} ${k} · ${freq} MHz · ${on ? localize("Enabled", "在用") : localize("Excluded", "已剔除")}`;
      expBody.innerHTML = on
        ? `${localize("Eligible for selection. Recent hops · ", "它可能被选中。最近的跳频序列：")}${seq.slice(0, 8).map(c => c).join(' → ')}${localize(". Both devices can reproduce this sequence.", "。注意序列看起来随机，但两端完全可复现。")}`
        : `${localize("Excluded. Hopping uses only the remaining ", "它永远不会被选中。跳频只在剩下的")} <b>${used.length}</b> ${localize(" channels to avoid interference.", "条信道里发生——被 Wi-Fi 干扰的信道就这样被“绕开”。")}`;
    }

    $$('#grp-algo button', root).forEach(b => {
      b.addEventListener('click', () => {
        st.algo = b.dataset.a;
        $$('#grp-algo button', root).forEach(x => x.classList.toggle('on', x === b));
        Q.sfx.click();
        updateReadout();
      });
    });
    $$('#grp-hop button', root).forEach(b => {
      b.addEventListener('click', () => {
        st.hop = +b.dataset.h;
        $$('#grp-hop button', root).forEach(x => x.classList.toggle('on', x === b));
        Q.sfx.click();
        updateReadout();
      });
    });

    // advance event counter
    let last = 0;
    const intro = setInterval(() => {
      st.counter++;
    }, 900);

    updateReadout();
    describe(0);
    const disposeTp = mountThroughput(root);
    return () => { lab.dispose(); clearInterval(intro); if (disposeTp) disposeTp(); };
  }

  /* ───────────── throughput estimator ───────────── */
  function mountThroughput(root) {
    const sMtu = $('#tp-mtu', root), sPpv = $('#tp-ppv', root), sCi = $('#tp-ci', root), sPhy = $('#tp-phy', root);
    if (!sMtu) return null;
    const vMtu = $('#tp-mtu-v', root), vPpv = $('#tp-ppv-v', root), vCi = $('#tp-ci-v', root), vPhy = $('#tp-phy-v', root);
    const readout = $('#tp-readout', root), formula = $('#tp-formula', root), mission = $('#tp-mission', root);

    // 每包往返耗时（含 IFS 与两端的包开销），1M PHY 下约：80µs 固定 + 载荷/8 µs per byte；2M 大致减半空闲部分
    function pktTime(payload, phy) {
      const rate = phy === 2 ? 2e6 : 1e6; // bit/s
      const bytesBothDir = 4 + 2 + 4 + 3 + 1 + payload; // AA+Hdr(粗略)+MIC/CRC 估算
      const airtime = bytesBothDir * 8 / rate;          // 秒
      return airtime + 150e-6;                          // IFS/事件开销
    }

    function update() {
      const mtu = +sMtu.value, ppv = +sPpv.value, ci = +sCi.value / 1000, phy = +sPhy.value;
      const payload = mtu - 3;
      const tPkt = pktTime(payload, phy);
      const maxPkts = Math.floor(ci * 0.75 / tPkt); // 每个事件最多塞的包数（受 75% 事件窗口约束）
      const effPkts = Math.min(ppv, Math.max(maxPkts, 1));
      const bytesPerEvent = effPkts * payload;
      const tput = bytesPerEvent / ci; // B/s
      const kbps = tput * 8 / 1000;

      vMtu.textContent = mtu + ' B'; vPpv.textContent = ppv; vCi.textContent = (ci * 1000) + ' ms'; vPhy.textContent = phy + 'M';

      readout.innerHTML = `
        <span class="chip">${localize("Payload", "单包载荷")} <b>${payload} B</b></span>
        <span class="chip">${localize("Actual per event", "每事件实际")} <b>${effPkts} ${localize(" packets", "包")}${effPkts < ppv ? localize(" (limited)", "（受限）") : ''}</b></span>
        <span class="chip">${localize("Bytes per event", "每事件字节")} <b>${bytesPerEvent} B</b></span>
        <span class="chip ${kbps > 50 ? 'good' : kbps > 10 ? 'warn' : ''}">${localize("Throughput", "吞吐")} <b>${kbps.toFixed(1)} kbps</b></span>`;

      formula.innerHTML = `${localize("Throughput ≈ packets per event × (MTU − 3) × 8 / interval = (", "吞吐 ≈ (每事件包数 × (MTU−3) × 8) / 间隔 = (")}${effPkts} × ${payload} × 8) / ${(ci * 1000).toFixed(0)} ms = <b>${kbps.toFixed(1)} kbps</b>`;

      if (effPkts < ppv) {
        mission.innerHTML = `<span class="mission-todo">${localize("This interval is too short for ", "注意：连接间隔太短，一个事件里塞不下")} ${ppv} ${localize(" packets. The limit is ", "个包，实际被限制为")} ${effPkts} ${localize(". Larger packets also take longer to send.", "个。增大 MTU 后每包更慢，也会进一步压低包数。")}</span>`;
      } else if (mtu <= 23) {
        mission.innerHTML = localize("The default MTU of 23 leaves 20 bytes per packet. Increase it to raise throughput.", "默认 MTU 23 → 每包只有 20 B。拉高 MTU，吞吐立刻上一个大台阶。");
      } else {
        mission.innerHTML = `<span class="mission-ok">${localize("Estimate · ", "当前组合约")} ${kbps.toFixed(1)} ${localize(" kbps. Try the 2M PHY and an MTU of 247.", "kbps。试试把 PHY 切到 2M、MTU 拉到 247。")}</span>`;
      }

      if (mtu >= 200 && ppv >= 4 && phy === 2) {
        if (Q.complete('hopping')) Q.toast(localize("Lab complete · Throughput", "实验记录完成 · 吞吐估算"), { icon: '⚡' });
      }
    }

    [sMtu, sPpv, sCi, sPhy].forEach(s => s.addEventListener('input', () => { Q.sfx.tick(); update(); }));
    update();
    return null;
  }
})();
