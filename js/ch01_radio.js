/* ═══════════════════════════════════════════════════════════════
   Chapter 1 — 2.4 GHz 无线电与信道地图
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const Q = window.BTQuest;
  const localize = Q.localize;
  const $ = Q.$, $$ = Q.$$;
  const D = Q.D;

  const CH0 = 2402, STEP = 2, CH_COUNT = 40;
  const ADV = { 37: 2402, 38: 2426, 39: 2480 };
  const WIFI = {
    w1: { label: 'Wi-Fi 1', center: 2412, width: 22 },
    w6: { label: 'Wi-Fi 6', center: 2437, width: 22 },
    w11: { label: 'Wi-Fi 11', center: 2462, width: 22 },
    mw: { label: localize("Microwave", "微波炉"), center: 2450, width: 40 }
  };

  const state = {
    wifi1: true, wifi6: true, wifi11: true, mw: false,
    hover: -1, picked: -1, sweep: 0, zoom: -1
  };

  function chFreq(k) { return CH0 + k * STEP; }

  function isAdv(k) { return k === 37 || k === 38 || k === 39; }

  function isJammed(k, st) {
    const f = chFreq(k);
    const bands = [];
    if (st.wifi1) bands.push(WIFI.w1);
    if (st.wifi6) bands.push(WIFI.w6);
    if (st.wifi11) bands.push(WIFI.w11);
    if (st.mw) bands.push(WIFI.mw);
    return bands.some(b => Math.abs(f - b.center) < b.width / 2 + 1);
  }

  window.BTQuest.register({
    id: 'radio',
    num: '01',
    nav: localize("Radio channels", "无线电与信道"),
    navEn: 'RADIO · CHANNELS',
    kicker: localize("CHAPTER 01 · Physical layer", "CHAPTER 01 · 物理层"),
    title: localize("Sharing the airwaves", "看不见的战场"),
    titleEn: 'THE INVISIBLE BATTLEFIELD · 2.4 GHz ISM',
    accent: '#1f7a8c',
    accent2: '#b06a2c',
    xp: 60,
    goal: localize("Enable interference and inspect three channels. Why does BLE advertise at 2402, 2426 and 2480 MHz?", "打开干扰源，点选 3 条信道，理解广播信道为什么偏偏放在 2402 / 2426 / 2480 MHz。"),
    lead: localize("Bluetooth shares a busy stretch of spectrum, the <em>2.400–2.4835 GHz ISM band</em>. Wi-Fi, microwaves, wireless mice and baby monitors all compete for space here.", "蓝牙不在“空气”里通信，而是在一条拥挤到离谱的公共高速公路上——<em>2.400 ~ 2.4835 GHz 的 ISM 频段</em>。Wi-Fi、微波炉、无线鼠标、婴儿监视器全在这里抢道。理解蓝牙，先要看见这张频谱地图。"),
    content: () => `
      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">SPEC / 01</span>
          <div><div class="block-title">${localize("The shared ISM band", "ISM 频段：全世界免费开放的高速公路")}</div>
          <div class="block-sub">Industrial · Scientific · Medical Band</div></div>
        </div>
        <div class="block-body">
          <p>${localize("Anyone can use this band under local radio rules. That means ", "2.4 GHz ISM 频段不需要牌照，任何厂商都能用。代价是")}<strong>${localize("everyone shares it", "所有人共享同一条路")}</strong>${localize(". Your headphones must cope with nearby routers and even microwave ovens.", "：你的耳机、邻居的 Wi-Fi、楼下的微波炉，都在向空气里发射电磁波。蓝牙必须在这样的噪声环境里保持可靠连接。")}</p>
          <p style="margin-top:10px">${localize("BLE uses ", "蓝牙的应对方式是：")}<strong>${localize("40 channels spaced 2 MHz apart", "把 83.5 MHz 的带宽切成 40 条 2 MHz 宽的小车道")}</strong>${localize(" and hops between channels to limit the impact of interference.", "，然后不停地在车道之间跳来跳去（跳频）。单条车道被干扰，换一条就行。")}</p>
        </div>
        <div class="calc">
          <b>${localize("Frequency formula", "信道公式")}</b> ${localize("· Number the 40 positions by frequency. For position ", "· BLE 共 40 个信道，第")} <span class="mono">k</span> ${localize(" the center frequency is", "个信道中心频率为：")}
          <div class="formula" style="margin:10px 0 8px">f(k) = 2402 + <b>2 × k</b> &nbsp;MHz &nbsp;&nbsp;(k = 0 … 39)</div>
          <div style="margin-top:6px;font-size:15px;color:var(--muted)">${localize("Examples in frequency order include 0 at 2402 MHz, 19 at 2440 MHz and 39 at 2480 MHz.", "例如信道 0 = 2404 MHz，信道 19 = 2440 MHz，信道 39 = 2480 MHz。")}</div>
          <div style="margin-top:10px;padding-top:10px;border-top:1px dashed rgba(31,122,140,.25)">
            <b>${localize("Channel IDs", "两套编号")}</b> ${localize("· Frequency order differs from logical channel numbers. ", "· 信道索引 0–39 与广播信道 37/38/39 是同一套编号；")}<strong>${localize("Channels 37, 38 and 39 carry primary advertising", "37、38、39 是三条特殊广播信道")}</strong>${localize(" at three widely separated frequencies.", "，被刻意放在频段两端和正中间。")}
          </div>
        </div>
      </div>

      <div class="block reveal">
        <div class="lab" id="lab-spectrum">
          <div class="lab-head">
            <span class="lab-tag">LAB 01</span>
            <span class="lab-title">${localize("Explore interference", "频谱战争 · 打开干扰源，看蓝牙怎么活下来")}</span>
            <span class="lab-hint">${localize("Select a channel", "点击任意信道查看详情")}</span>
          </div>
          <div class="lab-body">
            <canvas id="cv-spectrum" class="lab-canvas"></canvas>
            <div class="ctl-row">
              <span class="ctl-label">${localize("Interference", "干扰源")}</span>
              <div class="ctl-group" id="grp-jam">
                <button data-j="wifi1" class="on">Wi-Fi 1</button>
                <button data-j="wifi6" class="on">Wi-Fi 6</button>
                <button data-j="wifi11" class="on">Wi-Fi 11</button>
                <button data-j="mw">${localize("Microwave", "微波炉")}</button>
              </div>
            </div>
            <div class="readout" id="spec-readout"></div>
            <div class="lab-note" id="spec-note">
              <div class="ln-head"><span class="ln-dot"></span><span id="spec-exp-title">${localize("Find the three advertising channels", "三条广播信道的位置")}</span></div>
              <div class="ln-body" id="spec-exp-body">${localize("The tall teal bars mark channels 37, 38 and 39. Turn on Wi-Fi and compare their positions.", "青色高柱是广播信道 37 / 38 / 39。打开 Wi-Fi 干扰后注意它们的位置——这正是蓝牙设计的巧思。")}</div>
              <div class="ln-task" id="mission-status"></div>
            </div>
          </div>
        </div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">CORE / 02</span>
          <div><div class="block-title">${localize("Why 37, 38 and 39?", "为什么偏偏是 37 / 38 / 39？")}</div>
          <div class="block-sub">${localize("Three chances for discovery", "三个广播信道的生存策略")}</div></div>
        </div>
        <div class="block-body">
          <p>${localize("A discoverable BLE device sends packets on ", "BLE 设备要能被发现，必须在")}<strong>${localize("fixed primary advertising channels", "固定的广播信道")}</strong>${localize(". Scanners listen on these channels. If all three are busy, discovery can fail.", "上喊话。扫描设备也只监听这三条。如果三条全被 Wi-Fi 占据，设备就“隐身”了。所以蓝牙标准把广播信道放在：")}</p>
        </div>
        <div class="mini-grid">
          <div class="mini-card"><div class="mini-k">CH 37</div><div class="mini-v">2402 MHz<small>${localize("Lower edge", "频段下沿")}</small></div><div class="bar"><i style="width:12%"></i></div></div>
          <div class="mini-card"><div class="mini-k">CH 38</div><div class="mini-v">2426 MHz<small>${localize("Between Wi-Fi bands", "频段中部")}</small></div><div class="bar"><i style="width:50%"></i></div></div>
          <div class="mini-card"><div class="mini-k">CH 39</div><div class="mini-v">2480 MHz<small>${localize("Upper edge", "频段上沿")}</small></div><div class="bar"><i style="width:88%"></i></div></div>
        </div>
        <div class="block-body" style="margin-top:14px">
          <p style="margin-top:12px">${localize("These frequencies sit near the ", "三个位置对应 Wi-Fi 最常用的")} <strong>${localize("gaps and edges of Wi-Fi channels 1, 6 and 11", "1、6、11 信道之间的空隙")}</strong>${localize(". At 2402 MHz we are below the center of Wi-Fi 1. At 2426 MHz we are between 1 and 6. At 2480 MHz we are above 11. Often at least one channel is clear.", "：2402 在 Wi-Fi 1（2412）左侧，2480 在 Wi-Fi 11（2462）右侧，2426 则卡在 Wi-Fi 1 和 6 中间。即使两条 Wi-Fi 同时工作，通常也总有一条广播信道可用。")}</p>
        </div>
        <div class="infobox"><b>${localize("Design choice", "设计要点")}</b> ${localize("· Spacing out advertisements improves discovery. The other 37 channels support frequency hopping during a connection.", "· 广播信道不是随机的。选边站、选空隙，是蓝牙在公共频段生存的第一步。剩下的 37 条数据信道用于连接后的跳频，避开被占用的频段。")}</div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">CORE / 03</span>
          <div><div class="block-title">${localize("How hopping limits interference", "跳频：把干扰摊薄到 1/40")}</div>
          <div class="block-sub">Frequency Hopping Spread Spectrum</div></div>
        </div>
        <div class="block-body">
          <p>${localize("Once connected, both devices follow the same sequence across 37 data channels. Each connection event uses one channel. When a few are busy, ", "连接建立后，双方按照同一个伪随机序列在 37 条数据信道上跳。每一跳只停留一个连接事件（通常几毫秒），然后换道。这样即使某几条信道被 Wi-Fi 持续占用，")}<strong>${localize("other events can still succeed", "整体丢包率也只受轻微影响")}</strong>${localize(" on clearer frequencies.", "——因为大部分时间都不在坏信道上。")}</p>
          <p style="margin-top:10px">${localize("BLE also supports ", "BLE 还会做")}<strong>${localize("channel map updates", "信道图更新（Channel Map Update）")}</strong>${localize(". The link layer can exclude channels that repeatedly fail.", "：链路层持续统计各信道质量，把连续失败的信道从跳频图里剔除，只保留健康信道。")}</p>
        </div>
        <div class="calc"><b>${localize("Example", "算一笔账")}</b> ${localize("· If Wi-Fi blocks 20 of 37 data channels, about 46% remain usable. Hopping and retransmissions can keep the connection alive.", "· 假设 20 条数据信道被 Wi-Fi 严重干扰，占 37 条数据信道的 54%。如果没有跳频，链路会一直失败；有跳频时，每秒仍有约 46% 的时间在干净信道上传输，重传机制足以维持连接。")}</div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">SPEC / 04</span>
          <div><div class="block-title">${localize("Key radio parameters", "空中接口的关键数字")}</div>
          <div class="block-sub">${localize("Numbers worth remembering", "记住这几个数，面试和调试都用得上")}</div></div>
        </div>
        <div class="mini-grid">
          <div class="mini-card"><div class="mini-k">SYMBOL RATE</div><div class="mini-v">1 Msym/s</div><div class="mini-k" style="margin-top:6px">${localize("GFSK modulation", "GFSK 调制")}</div></div>
          <div class="mini-card"><div class="mini-k">LE 1M PHY</div><div class="mini-v">1 Mbps</div><div class="mini-k" style="margin-top:6px">${localize("Base rate", "基础速率")}</div></div>
          <div class="mini-card"><div class="mini-k">LE 2M PHY</div><div class="mini-v">2 Mbps</div><div class="mini-k" style="margin-top:6px">${localize("High speed", "BLE 5 高速")}</div></div>
          <div class="mini-card"><div class="mini-k">LE Coded</div><div class="mini-v">125 / 500 kbps</div><div class="mini-k" style="margin-top:6px">${localize("Long range", "长距离编码")}</div></div>
        </div>
        <div class="block-body" style="margin-top:14px"><p>${localize("BLE uses ", "调制方式是")} <strong>${localize("Gaussian frequency shift keying (GFSK)", "GFSK（高斯频移键控）")}</strong>${localize(". Frequency shifts encode bits. A Gaussian filter smooths transitions to reduce interference on adjacent channels.", "：用频率的偏移表示 0 和 1。频率偏移经过高斯滤波整形，让频谱更集中、邻道干扰更小。这是 BLE 省电且抗干扰的基础。")}</p></div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">LAB / 05</span>
          <div><div class="block-title">${localize("Try GFSK", "亲手调一次 GFSK")}</div>
          <div class="block-sub">${localize("Flip a bit and watch the carrier frequency shift.", "点比特翻转 0/1，看载波频率怎么被“推”上去")}</div></div>
        </div>
        <div class="lab">
          <div class="lab-head"><span class="lab-tag">LAB 01b</span><span class="lab-title">${localize("Gaussian pulse shaping", "调制波形台 · 高斯整形让跳变圆润")}</span><span class="lab-hint">${localize("Click a bit below", "点击下方比特格翻转")}</span></div>
          <div class="lab-body">
            <canvas id="cv-gfsk" class="lab-canvas"></canvas>
            <div class="ctl-row">
              <button class="btn ghost small" id="gfsk-rand">${localize("Random bits", "随机比特")}</button>
              <button class="btn ghost small" id="gfsk-alt">${localize("Alternate 0101", "交替 0101")}</button>
              <span class="ctl-label" style="margin-left:auto">Δf = ±185 kHz</span>
            </div>
            <div class="lab-note">
              <div class="ln-head"><span class="ln-dot"></span><span>${localize("Reading the plot", "读图顺序")}</span></div>
              <div class="ln-body">
                ${localize("The top row shows the bits. The carrier in the middle uses a higher frequency for ", "上面是理想比特（方波），中间是实际发射的 GFSK 载波——频率高一点表示")} <b>1</b>${localize(" and a lower one for ", "，低一点表示")} <b>0</b>.
                ${localize("The red trace shows instantaneous frequency. Gaussian filtering rounds the transitions.", "下面的红线是“平滑后”的瞬时频率：因为高斯滤波，它不会瞬间跳变，而是在边界处圆滑过渡。")}
                ${localize("This limits interference on nearby channels.", "这正是蓝牙频谱干净、邻道干扰小的原因。")}
              </div>
            </div>
          </div>
        </div>
      </div>
    `,
    quizzes: [
      {
        tag: localize("CHECKPOINT · Spectrum", "CHECKPOINT · 频谱直觉"),
        q: localize("Why are BLE advertising channels 37, 38 and 39 at 2402, 2426 and 2480 MHz? What is the <strong>main benefit</strong>?", "BLE 广播信道 37 / 38 / 39 分别位于 2402、2426、2480 MHz。这样设计的<strong>主要目的</strong>是什么？"),
        opts: [
          localize("Longer range", "让广播信号覆盖更远的距离"),
          localize("Avoid common Wi-Fi channel centers to improve discovery", "避开 Wi-Fi 最常用的 1 / 6 / 11 信道中心，保证至少一条广播信道可用"),
          localize("Equal spacing between all three channels", "让三个信道之间的间隔正好相等"),
          localize("Match the Classic 79-channel hop sequence", "配合经典蓝牙的 79 信道跳频表")
        ],
        answer: 1,
        explain: localize("These frequencies avoid the centers of Wi-Fi channels 1, 6 and 11. That increases the chance of hearing an advertisement.", "三个广播信道被放在频段两端和中部空隙，刻意错开 Wi-Fi 1/6/11 的中心频率。这样在常见 Wi-Fi 环境下，广播仍然有机会被听到。")
      },
      {
        tag: localize("CHECKPOINT · Frequency order", "CHECKPOINT · 信道编号"),
        q: localize("What is the center frequency at position 20 in frequency order, starting at 0?", "BLE 信道 20 的中心频率是多少？"),
        opts: ['2420 MHz', '2442 MHz', '2440 MHz', '2444 MHz'],
        answer: 1,
        explain: localize("f(k) = 2402 + 2k. For k = 20, 2402 + 40 =  <b>2442 MHz</b>. Multiply by 2 before adding.", "f(k) = 2402 + 2k。代入 k = 20：2 × 20 = 40，2402 + 40 = <b>2442 MHz</b>。易错点在于先算乘法再算加法，别把 2k 直接当成 20。")
      }
    ],
    takeaway: [
      localize("BLE shares the 2.4 GHz band using 40 channels and frequency hopping.", "2.4 GHz ISM 是免费公共频段，蓝牙靠 40 条 2 MHz 信道和跳频来生存。"),
      localize("Primary advertising uses 2402, 2426 and 2480 MHz to reduce overlap with common Wi-Fi channels.", "广播信道 37/38/39 位于 2402/2426/2480 MHz，刻意避开 Wi-Fi 1/6/11。"),
      localize("The LE 1M PHY uses GFSK at 1 Msym/s.", "GFSK 调制 + 1 Msym/s 符号率，是 BLE 1M PHY 的物理基础。"),
      localize("Hopping distributes interference across connection events.", "跳频把干扰摊薄到全部数据信道上，而不是死磕一条信道。")
    ],
    nextHint: localize("Next, follow data through the protocol stack from app to antenna.", "物理层只是开始。下一章我们把蓝牙拆成一摞协议栈，看看数据从应用到天线要经过多少层。"),
    mount: mountSpectrum
  });

  /* ───────────── lab mount ───────────── */
  function mountSpectrum(root) {
    const cv = $('#cv-spectrum', root);
    if (!cv) return;
    const readout = $('#spec-readout', root);
    const expTitle = $('#spec-exp-title', root);
    const expBody = $('#spec-exp-body', root);

    const lab = Q.canvas(cv, { height: 400, draw: drawSpectrum });
    const touched = { jam: false, chan: 0 };

    const grp = $('#grp-jam', root);
    grp.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      const key = b.dataset.j;
      state[key] = !state[key];
      b.classList.toggle('on', state[key]);
      Q.sfx.click();
      touched.jam = true;
      checkMission();
      renderReadout();
      describePick();
    });

    cv.addEventListener('pointermove', e => {
      const rect = cv.getBoundingClientRect();
      state.hover = hitChannel(e.clientX - rect.left, lab.w);
      cv.style.cursor = state.hover >= 0 ? 'pointer' : 'default';
    });
    cv.addEventListener('pointerleave', () => { state.hover = -1; });
    cv.addEventListener('click', e => {
      const rect = cv.getBoundingClientRect();
      const k = hitChannel(e.clientX - rect.left, lab.w);
      if (k >= 0) {
        state.picked = k;
        Q.sfx.scan();
        touched.chan++;
        checkMission();
        describePick();
      }
    });

    // 小彩蛋：双击信道 → 在频谱上“变焦”看见它
    cv.addEventListener('dblclick', e => {
      const rect = cv.getBoundingClientRect();
      const k = hitChannel(e.clientX - rect.left, lab.w);
      if (k < 0) return;
      state.zoom = state.zoom === k ? -1 : k;
      Q.sfx.connect();
      describePick();
      if (k === 37 || k === 38 || k === 39) {
        Q.toast(localize("An advertising channel near a Wi-Fi band edge", "这是广播信道——它被放在 Wi-Fi 的缝隙里"), { icon: '🎯', duration: 2600 });
      }
    });

    function checkMission() {
      if (touched.jam && touched.chan >= 3) {
        if (Q.complete('radio')) {
          Q.toast(localize("Lab complete · Spectrum", "实验记录完成 · 频谱侦察"), { icon: '📡' });
        }
      }
    }

    function describePick() {
      const k = state.picked >= 0 ? state.picked : (state.hover >= 0 ? state.hover : -1);
      if (k < 0) {
        expTitle.textContent = localize("Find the three advertising channels", "先观察：三条广播信道的位置");
        expBody.innerHTML = localize("The tall teal bars mark advertising channels  <b>37 / 38 / 39</b>. Toggle Wi-Fi and select a channel to see what happens.", "青色高柱是广播信道 <b>37 / 38 / 39</b>。打开 Wi-Fi 干扰后注意它们的位置——这正是蓝牙设计的巧思。点任意信道，右侧会解释它此刻的处境。");
        return;
      }
      const jam = isJammed(k, state);
      const adv = isAdv(k);
      const f = chFreq(k);
      expTitle.textContent = `${localize("Channel ", "信道")} ${k} · ${f} MHz · ${adv ? localize("Advertising channel", "广播信道") : localize("Data channel", "数据信道")}`;

      if (adv) {
        const flank = k === 37 ? localize("Lower edge (2402 MHz)", "频段下沿（2402 MHz）") : k === 39 ? localize("Upper edge (2480 MHz)", "频段上沿（2480 MHz）") : localize("Between bands (2426 MHz)", "频段中部（2426 MHz）");
        expBody.innerHTML =
          `<b>${localize("Position", "位置")}</b> · ${flank}${localize(". These frequencies avoid common Wi-Fi centers.", "。3 条广播信道嵌进了 Wi-Fi 1/6/11 的缝隙里。")}<br>` +
          `<b>${localize("Role", "作用")}</b>${localize(" · Scanners listen here to discover devices.", "：扫描器只监听这三条，设备靠它们被“看见”。")}<br>` +
          `<b>${localize("Now", "此刻")}</b> · ${jam ? localize("<span class=\"bad\">Wi-Fi overlap</span>. Other channels may still carry the advertisement.", "<span class=\"bad\">处于 Wi-Fi 干扰区</span>，这个信道上的广播可能被淹没——但另外两条还能兜底。") : localize("<span class=\"good\">Clear</span>. Scanners can hear advertisements.", "<span class=\"good\">干净可用</span>，广播能被正常收到。")}`;
      } else {
        expBody.innerHTML =
          `<b>${localize("ID", "编号")}</b>${localize(" · One of 37 data channels (0–36) used for hopping after connection.", "：它是 37 条数据信道之一（0–36），只在连接建立后参与跳频。")}<br>` +
          `<b>${localize("Frequency", "频率")}</b> · f = 2402 + 2×${k} = ${f} MHz.<br>` +
          `<b>${localize("Now", "此刻")}</b> · ${jam ? localize("<span class=\"bad\">Interference</span>. The link layer can exclude this channel.", "<span class=\"bad\">被干扰覆盖</span>——链路层会把它从信道图剔除，避开不用。") : localize("<span class=\"good\">Available for hopping</span>. The sequence can select it.", "<span class=\"good\">可用于跳频</span>，会在跳频序列里被选中。")}`;
      }
    }

    function renderReadout() {
      let jammed = 0, advJammed = 0, dataTotal = 0, dataOk = 0;
      for (let k = 0; k < CH_COUNT; k++) {
        const j = isJammed(k, state);
        if (j) jammed++;
        if (isAdv(k)) { if (j) advJammed++; }
        else { dataTotal++; if (!j) dataOk++; }
      }
      const pct = Math.round(jammed / CH_COUNT * 100);
      readout.innerHTML = `
        <span class="chip bad">${localize("Overlap", "干扰覆盖")} <b>${pct}%</b></span>
        <span class="chip ${advJammed >= 3 ? 'bad' : advJammed > 0 ? 'warn' : 'good'}">${localize("Clear ADV channels", "广播信道可用")} <b>${3 - advJammed} / 3</b></span>
        <span class="chip ${dataOk < 20 ? 'bad' : dataOk < 30 ? 'warn' : 'good'}">${localize("Clear data channels", "干净数据信道")} <b>${dataOk} / ${dataTotal}</b></span>
        <span class="chip gold">${localize("Hopping possible", "跳频仍可工作")} <b>${dataOk >= 6 ? 'YES' : localize("Limited", "勉强")}</b></span>`;
      if (advJammed >= 3) {
        if (Q.unlockBadge) Q.unlockBadge('first_scan');
      }
      const mission = $('#mission-status', root);
      if (mission) {
        if (Q.state.done['radio']) mission.innerHTML = localize("<span class=\"mission-ok\">✓ Lab complete</span>", "<span class=\"mission-ok\">✓ 实验记录已归档</span>");
        else if (advJammed >= 3) mission.innerHTML = localize("<span class=\"mission-todo\">Select three channels to finish</span>", "<span class=\"mission-todo\">还差一步：点选任意 3 个信道查看详情</span>");
        else mission.innerHTML = localize("<span class=\"mission-todo\">Enable interference and select three channels</span>", "<span class=\"mission-todo\">任务：打开任意一个干扰源，再点选 3 个信道</span>");
      }
    }

    renderReadout();
    describePick();
    const disposeGfsk = mountGfsk(root);
    return () => { lab.dispose(); if (disposeGfsk) disposeGfsk(); };
  }

  /* ───────────── GFSK lab ───────────── */
  function mountGfsk(root) {
    const cv = $('#cv-gfsk', root);
    if (!cv) return null;
    let bits = [1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 0];

    function draw(ctx, w, h) {
      const pad = 30;
      const n = bits.length;
      const colW = (w - pad * 2) / n;
      const yBit = 40, yWave = h * 0.52, yFreq = h - 34;

      D.text(ctx, localize("Bit sequence", "比特序列"), pad, 18, { size: 13, color: '#77848f', weight: 600 });
      D.text(ctx, localize("GFSK carrier (high = 1, low = 0)", "GFSK 载波（频率高=1 / 低=0）"), pad, yWave - 58, { size: 13, color: '#77848f', weight: 600 });
      D.text(ctx, localize("Filtered frequency", "瞬时频率（高斯整形后）"), pad, yFreq - 40, { size: 13, color: '#77848f', weight: 600 });

      // bits + baseline
      for (let i = 0; i < n; i++) {
        const x0 = pad + i * colW;
        const hi = bits[i] === 1;
        const y = hi ? yBit - 18 : yBit + 18;
        if (hi) {
          ctx.strokeStyle = '#1f7a8c'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(x0 + 3, y); ctx.lineTo(x0 + colW - 3, y); ctx.stroke();
        } else {
          ctx.strokeStyle = '#1f7a8c'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(x0 + 3, y); ctx.lineTo(x0 + colW - 3, y); ctx.stroke();
        }
        D.text(ctx, String(bits[i]), x0 + colW / 2, hi ? y - 13 : y + 13, { size: 14.0, weight: 700, color: '#1f7a8c', align: 'center' });
        // separator
        ctx.strokeStyle = 'rgba(38,49,61,.08)';
        ctx.beginPath(); ctx.moveTo(x0, yBit - 26); ctx.lineTo(x0, yBit + 26); ctx.stroke();
      }

      // waveform: 1 => higher freq cycles, 0 => lower
      const amp = 22;
      const cyc1 = 5, cyc0 = 2.5;
      ctx.strokeStyle = 'rgba(31,122,140,.55)'; ctx.lineWidth = 1.4;
      ctx.beginPath();
      let prevMid = yWave + (bits[0] === 1 ? -10 : 10);
      // 平滑频率序列（高斯近似：指数滑动平均）
      const freq = [];
      let sm = bits[0] === 1 ? 1 : 0;
      for (let i = 0; i < n; i++) {
        sm += ((bits[i] === 1 ? 1 : 0) - sm) * 0.55;
        freq.push(sm);
      }
      let px = null, phase = 0;
      for (let x = 0; x <= w - pad * 2; x += 1.5) {
        const tt = x / (w - pad * 2) * n; // 0..n
        const idx = Math.floor(tt);
        const f = freq[Math.min(idx, n - 1)];
        const mid = (yWave - 12) + (1 - f) * 24;
        phase += (0.14 + f * 0.24);
        const yy = mid + Math.sin(phase * Math.PI * 2) * amp * (0.7 + 0.3 * f);
        const X = pad + x;
        if (px === null) ctx.moveTo(X, yy); else ctx.lineTo(X, yy);
        px = X;
      }
      ctx.stroke();

      // instantaneous frequency red line
      ctx.strokeStyle = '#b04a3f'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x0 = pad + i * colW, x1 = x0 + colW;
        const y0 = yFreq - freq[i] * 20, y1 = yFreq - freq[i] * 20;
        if (i === 0) ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        if (i < n - 1) {
          const yNext = yFreq - freq[i + 1] * 20;
          ctx.quadraticCurveTo(x1, (y0 + yNext) / 2, x1, yNext);
        }
      }
      ctx.stroke();

      // freq axis labels
      D.text(ctx, localize("High", "高"), pad - 16, yFreq - 20, { size: 13, color: '#b04a3f', align: 'center' });
      D.text(ctx, localize("Low", "低"), pad - 16, yFreq, { size: 13, color: '#b04a3f', align: 'center' });
    }

    const lab = Q.canvas(cv, { height: 300, draw });

    cv.addEventListener('click', e => {
      const rect = cv.getBoundingClientRect();
      const pad = 30, n = bits.length, colW = (lab.w - pad * 2) / n;
      const i = Math.floor((e.clientX - rect.left - pad) / colW);
      if (i >= 0 && i < n) {
        bits[i] = bits[i] ? 0 : 1;
        Q.sfx.tick();
        if (!Q.state.done._gfsk) Q.state.done._gfsk = 1;
      }
    });

    const rand = $('#gfsk-rand', root);
    if (rand) rand.addEventListener('click', () => {
      bits = Array.from({ length: n }, () => Math.random() < 0.5 ? 1 : 0);
      Q.sfx.click();
    });
    const alt = $('#gfsk-alt', root);
    if (alt) alt.addEventListener('click', () => {
      bits = Array.from({ length: n }, (_, i) => i % 2);
      Q.sfx.click();
    });

    return () => lab.dispose();
  }

  function hitChannel(px, w) {
    const pad = 34;
    const innerW = w - pad * 2;
    const barW = Math.max(innerW / 40 - 2.5, 2.4);
    for (let k = 0; k < CH_COUNT; k++) {
      const cx = xOf(chFreq(k), w, pad);
      if (Math.abs(px - cx) < Math.max(barW / 2 + 2, 5)) return k;
    }
    return -1;
  }

  function xOf(f, w, pad) {
    pad = pad == null ? 34 : pad;
    return pad + (f - 2400) / (2500 - 2400) * (w - pad * 2);
  }

  function drawSpectrum(ctx, w, h, t) {
    const pad = 34;
    const baseY = h - 46;
    const topY = 50;
    const fullH = baseY - topY;

    const bands = [];
    if (state.wifi1) bands.push(WIFI.w1);
    if (state.wifi6) bands.push(WIFI.w6);
    if (state.wifi11) bands.push(WIFI.w11);
    if (state.mw) bands.push(WIFI.mw);

    // jam regions
    bands.forEach(b => {
      const x1 = xOf(b.center - b.width / 2, w, pad);
      const x2 = xOf(b.center + b.width / 2, w, pad);
      const isMw = b === WIFI.mw;
      const col = isMw ? '#c07a1f' : '#c2453f';
      const g = ctx.createLinearGradient(0, topY, 0, baseY);
      g.addColorStop(0, D.withAlpha(col, 0.015));
      g.addColorStop(1, D.withAlpha(col, isMw ? 0.085 : 0.07));
      ctx.save();
      ctx.fillStyle = g;
      ctx.fillRect(x1, topY, x2 - x1, baseY - topY);
      ctx.strokeStyle = D.withAlpha(col, 0.28);
      ctx.setLineDash([3, 5]);
      ctx.strokeRect(x1, topY, x2 - x1, baseY - topY);
      ctx.setLineDash([]);
      D.text(ctx, b.label, (x1 + x2) / 2, topY + 13, { size: 13, color: col, align: 'center', weight: 600 });
      // bursts animation
      for (let i = 0; i < 4; i++) {
        const ph = (t / 900 + i * 0.27) % 1;
        const yy = baseY - ph * (baseY - topY - 20);
        ctx.globalAlpha = (1 - ph) * 0.18;
        ctx.fillStyle = col;
        ctx.fillRect(x1 + 4, yy, x2 - x1 - 8, 1.5);
      }
      ctx.restore();
    });

    // axis
    ctx.save();
    ctx.strokeStyle = 'rgba(38,49,61,.22)';
    ctx.beginPath(); ctx.moveTo(pad, baseY); ctx.lineTo(w - pad, baseY); ctx.stroke();
    ctx.restore();
    for (let f = 2400; f <= 2500; f += 10) {
      const x = xOf(f, w, pad);
      ctx.strokeStyle = 'rgba(38,49,61,.18)';
      ctx.beginPath(); ctx.moveTo(x, baseY); ctx.lineTo(x, baseY + 4); ctx.stroke();
      D.text(ctx, String(f), x, baseY + 14, { size: 13, color: '#77848f', align: 'center' });
    }
    D.text(ctx, 'MHz', w - pad, baseY + 26, { size: 13, color: '#77848f', align: 'right' });

    // BLE channels
    for (let k = 0; k < CH_COUNT; k++) {
      const f = chFreq(k);
      const x = xOf(f, w, pad);
      const adv = isAdv(k);
      const jam = isJammed(k, state);
      const active = state.picked === k || state.hover === k;
      const barW = Math.max((w - pad * 2) / 40 - 2.5, 2.4);
      // 广播信道顶满；数据信道按被干扰与否给出更高的“占用柱”而非小方块
      const hgt = adv ? fullH - 8 : Math.round(fullH * (jam ? 0.34 : 0.22) + ((k * 37) % 10));

      const col = adv ? '#1f7a8c' : (jam ? '#b08a96' : '#7c88b8');
      ctx.save();
      if (active) {
        ctx.shadowColor = adv ? 'rgba(31,122,140,.6)' : 'rgba(124,136,184,.5)';
        ctx.shadowBlur = 12;
      }
      const grad = ctx.createLinearGradient(0, baseY - fullH, 0, baseY);
      grad.addColorStop(0, D.withAlpha(col, active ? 1 : adv ? 0.95 : (jam ? 0.5 : 0.68)));
      grad.addColorStop(1, D.withAlpha(col, 0.16));
      ctx.fillStyle = grad;
      D.rr(ctx, x - barW / 2, baseY - hgt, barW, hgt, 2);
      ctx.fill();
      if (adv) {
        ctx.strokeStyle = D.withAlpha('#1f7a8c', active ? 1 : 0.65);
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();

      if (jam) {
        // 斜纹覆盖：直观表示“被干扰打上标记”，但不压暗柱身颜色
        ctx.save();
        D.rr(ctx, x - barW / 2, baseY - hgt, barW, hgt, 2);
        ctx.clip();
        ctx.strokeStyle = 'rgba(194,69,63,.5)';
        ctx.lineWidth = 1;
        for (let yy = baseY - hgt - barW; yy < baseY; yy += 5) {
          ctx.beginPath(); ctx.moveTo(x - barW / 2, yy); ctx.lineTo(x + barW / 2, yy + barW); ctx.stroke();
        }
        ctx.restore();
      }

      if (adv) {
        D.text(ctx, String(k), x, baseY - hgt - 14, { size: 13, weight: 700, color: '#1f7a8c', align: 'center' });
      } else if (k % 5 === 0) {
        D.text(ctx, String(k), x, baseY + 28, { size: 13, color: '#9aa5ad', align: 'center' });
      }
    }

    // sweep line
    const sweepX = xOf(2402 + ((t / 26) % 78), w, pad);
    ctx.save();
    const g = ctx.createLinearGradient(sweepX - 40, 0, sweepX, 0);
    g.addColorStop(0, 'rgba(31,122,140,0)');
    g.addColorStop(1, 'rgba(31,122,140,.10)');
    ctx.fillStyle = g;
    ctx.fillRect(sweepX - 40, topY, 40, baseY - topY);
    ctx.strokeStyle = 'rgba(31,122,140,.35)';
    ctx.beginPath(); ctx.moveTo(sweepX, topY); ctx.lineTo(sweepX, baseY); ctx.stroke();
    ctx.restore();

    // legend
    D.text(ctx, localize("● ADV", "● 广播信道 ADV"), pad, 18, { size: 13, color: '#1f7a8c', weight: 600 });
    D.text(ctx, localize("● Data", "● 数据信道 DATA"), pad + 150, 18, { size: 13, color: '#7c88b8', weight: 600 });
    D.text(ctx, localize("▨ Interference", "▨ 干扰覆盖"), w - pad, 18, { size: 13, color: '#c2453f', align: 'right', weight: 600 });

    // hover tooltip
    const show = state.picked >= 0 ? state.picked : state.hover;
    if (show >= 0) {
      const x = xOf(chFreq(show), w, pad);
      const label = `CH ${show} · ${chFreq(show)} MHz · ${isAdv(show) ? localize("ADV", "广播") : localize("Data", "数据")}`;
      ctx.save();
      ctx.font = '600 13px Inter, -apple-system, \'PingFang SC\', sans-serif';
      const tw = ctx.measureText(label).width + 20;
      let tx = x - tw / 2;
      tx = Math.max(pad, Math.min(w - pad - tw, tx));
      D.panel(ctx, tx, h - 30, tw, 24, { r: 6, fill: '#ffffff', stroke: 'rgba(31,122,140,.45)' });
      D.text(ctx, label, tx + tw / 2, h - 17.5, { size: 13, color: '#1f7a8c', align: 'center', weight: 600 });
      ctx.restore();
    }

    // 双击变焦：放大镜对准该信道，显示它 ±8 MHz 的邻域
    if (state.zoom >= 0) {
      const zx = xOf(chFreq(state.zoom), w, pad);
      const rx = 92, cy = 126;
      const cx = Math.max(pad + rx + 4, Math.min(w - pad - rx - 4, zx));
      ctx.save();
      // 玻璃
      ctx.beginPath();
      ctx.arc(cx, cy, rx, 0, 6.2832);
      ctx.fillStyle = 'rgba(253,251,246,.97)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(31,122,140,.75)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // 内部：该信道 ±8 的邻域
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, rx - 2, 0, 6.2832);
      ctx.clip();
      const base = cy + rx * 0.55;
      for (let m = -8; m <= 8; m++) {
        const kk = state.zoom + m;
        if (kk < 0 || kk >= 40) continue;
        const pos = cx + (m / 8.6) * rx;
        const hh = isAdv(kk) ? 86 : (isJammed(kk, state) ? 34 : 54);
        ctx.fillStyle = isAdv(kk) ? '#1f7a8c' : (isJammed(kk, state) ? '#b08a96' : '#7c88b8');
        ctx.globalAlpha = kk === state.zoom ? 1 : .4;
        ctx.fillRect(pos - 3.5, base - hh, 7, hh);
      }
      ctx.globalAlpha = 1;
      // 基线与刻度
      ctx.strokeStyle = 'rgba(29,39,51,.18)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx - rx + 6, base); ctx.lineTo(cx + rx - 6, base); ctx.stroke();
      ctx.restore();
      // 中心十字
      ctx.strokeStyle = 'rgba(169,118,31,.55)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(cx, cy - rx + 6); ctx.lineTo(cx, base); ctx.stroke();
      ctx.restore();
      D.text(ctx, `CH ${state.zoom} · ${chFreq(state.zoom)} MHz`, cx, cy + rx + 14, { size: 12.5, color: '#1f7a8c', align: 'center', weight: 700 });
      D.text(ctx, localize("Double-click to reset", "双击取消"), cx, cy + rx + 30, { size: 11.5, color: '#98a0a8', align: 'center' });
      // 指向原柱的虚线
      ctx.save();
      ctx.strokeStyle = 'rgba(31,122,140,.25)';
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(zx, topY + 6);
      ctx.lineTo(cx, cy + rx);
      ctx.stroke();
      ctx.restore();
    }
  }

  function isJam(k) { return isJammed(k, state); }
})();
