/* ═══════════════════════════════════════════════════════════════
   Chapter 9 — Profile 生态
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const Q = window.BTQuest;
  const localize = Q.localize;
  const $ = Q.$, $$ = Q.$$;

  const PROFILES = [
    { abbr: 'A2DP', name: localize("Advanced Audio Distribution", "高级音频分发"), transport: 'Classic', role: 'Source / Sink',
      desc: localize("Stereo flows from a source such as a phone to a sink such as a headset. Transport uses  <code>AVDTP</code>  with codecs such as SBC, AAC, aptX and LDAC.", "把立体声音频从一台设备“推”到另一台。手机是 Source，耳机/音箱是 Sink。底层用 <code>AVDTP</code> 传输，编解码常见 SBC、AAC、aptX、LDAC。"),
      key: localize("One-way audio with high bandwidth and variable delay", "音频单向流，高带宽，不保证低延迟") },
    { abbr: 'HFP', name: localize("Hands-Free Profile", "免提协议"), transport: 'Classic', role: 'AG / HF',
      desc: localize("For calls the phone acts as the  <code>AG</code> (Audio Gateway) and the headset or car kit as the  <code>HF</code> (Hands-Free unit). HFP handles answering, dialing and voice links.", "电话免提。手机是 <code>AG</code>（Audio Gateway），耳机/车机是 <code>HF</code>（Hands-Free）。负责接听、挂断、拨号、SCO 语音链路。"),
      key: localize("Two-way voice and AT commands", "双向语音 + AT 命令控制") },
    { abbr: 'AVRCP', name: localize("Audio/Video Remote Control", "音视频遥控"), transport: 'Classic', role: 'CT / TG',
      desc: localize("Playback, volume and track metadata use a  <code>CT</code> to operate a  <code>TG</code>. Often paired with A2DP.", "控制播放：播放/暂停/下一首/音量、查询当前曲目元数据。遥控端是 <code>CT</code>，被控端是 <code>TG</code>。常与 A2DP 搭配出现。"),
      key: localize("Playback controls and metadata", "控制通道，管“操作”不管“声音”") },
    { abbr: 'HID', name: localize("Human Interface Device", "人机接口设备"), transport: 'Classic / BLE', role: 'Host / Device',
      desc: localize("Keyboards, mice and controllers use HID over L2CAP on Classic. BLE uses  <code>HOGP</code> (HID over GATT) for similar reports.", "键盘、鼠标、手柄。经典蓝牙用 HID over L2CAP；BLE 用 <code>HOGP</code>（HID over GATT）。两者语义相同，传输不同。"),
      key: localize("Small, low-latency reports", "低延迟、小包、双向") },
    { abbr: 'SPP', name: localize("Serial Port Profile", "串口协议"), transport: 'Classic', role: '—',
      desc: localize("Uses  <code>RFCOMM</code>  to emulate a serial port on microcontrollers, industrial devices and hobby modules.", "用 <code>RFCOMM</code> 模拟一条串口，让老设备和单片机像串口一样通信。很多 DIY 模块、工业设备还在用。"),
      key: localize("Serial byte stream", "透传，简单粗暴") },
    { abbr: 'ANCS', name: localize("Apple Notification Center", "苹果通知中心"), transport: 'BLE', role: 'Client / Server',
      desc: localize("A custom GATT service lets watches and bands receive notifications, calls and messages from iOS.", "iOS 专属（也见于部分设备）：让手表/手环获取手机的通知、来电、短信。基于 GATT 自定义服务。"),
      key: localize("iOS notifications", "Apple 生态的“通知桥”") },
    { abbr: 'HRS', name: localize("Heart Rate Service", "心率服务"), transport: 'BLE', role: 'Sensor / Collector',
      desc: localize("Standard GATT service  <code>0x180D</code> with characteristic  <code>0x2A37</code>. Monitors report heart rate and RR intervals here.", "标准 GATT 服务 <code>0x180D</code>，核心特征 <code>0x2A37</code>。心率带、手表用它上报心率与 RR 间期。"),
      key: localize("A standard GATT example", "GATT 标准的经典样板") },
    { abbr: 'BMS', name: localize("Battery Service", "电池服务"), transport: 'BLE', role: 'Server / Client',
      desc: localize("Service  <code>0x180F</code> and characteristic  <code>0x2A19</code>  report battery percentage on many BLE devices.", "服务 <code>0x180F</code>，特征 <code>0x2A19</code> 上报电量百分比。几乎所有 BLE 设备都会带一个。"),
      key: localize("A simple GATT service", "最简单的 GATT 服务之一") }
  ];

  window.BTQuest.register({
    id: 'profiles',
    num: '09',
    nav: localize("Profiles", "Profile 生态"),
    navEn: 'PROFILE ECOSYSTEM',
    kicker: localize("CHAPTER 09 · Application layer", "CHAPTER 09 · 应用层"),
    title: localize("What a profile defines", "Profile 是一份契约"),
    titleEn: 'PROFILES · A CONTRACT BETWEEN DEVICES',
    accent: '#55619b',
    accent2: '#a9761f',
    xp: 80,
    goal: localize("Explore eight profiles and services. Identify which use Classic and which use BLE.", "看完 8 个 Profile，并能分清哪个走 Classic、哪个走 BLE。"),
    lead: localize("A profile specifies <em>what to exchange, in what order and in which format</em>. A phone and headset can stream music because both implement A2DP.", "Profile 规定两台设备之间<em>该交换什么、按什么顺序、用什么格式</em>。没有 Profile，两台蓝牙设备只会说“协议”，却不知道彼此在说什么。耳机之所以能放歌，是因为两边都遵守了 A2DP 这份契约。"),
    content: () => `
      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">MAP / 01</span>
          <div><div class="block-title">${localize("Protocols and profiles", "协议 vs Profile")}</div>
          <div class="block-sub">${localize("Transport rules and use cases", "协议是“怎么传”，Profile 是“传什么”")}</div></div>
        </div>
        <div class="block-body">
          <p><strong>${localize("Protocols", "协议（Protocol）")}</strong>${localize(" define how data travels through layers such as ATT, L2CAP and AVDTP.", "规定数据如何搬运：GATT、ATT、L2CAP、AVDTP。")}<strong>Profile</strong> ${localize(" defines a ", "则在这些协议之上规定")}<em>${localize("specific use case", "特定用例")}</em>${localize(", including services, characteristics, message order and responses.", "的完整行为：用哪个服务、哪个特征、谁先发、如何响应。它是一份“使用说明书”。")}</p>
        </div>
        <div class="infobox"><b>${localize("Example", "一句话区分")}</b> ${localize("· GATT defines the attribute table. HRS specifies how to decode heart rate measurement (0x2A37).", "· GATT 告诉你“有这么一张属性表”；HRS 告诉你“心率表的第 0x2A37 号特征就是心率，怎么解析它”。")}</div>
      </div>

      <div class="block reveal">
        <div class="lab">
          <div class="lab-head"><span class="lab-tag">LAB 09</span><span class="lab-title">${localize("Explore profiles and services", "Profile 图鉴 · 点开看它怎么工作")}</span><span class="lab-hint">${localize("Eight examples", "8 个常见 Profile")}</span></div>
          <div class="lab-body">
            <div class="profile-grid" id="pf-grid"></div>
            <div class="profile-detail" id="pf-detail"></div>
            <div class="mission-line" id="pf-mission"></div>
          </div>
        </div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">CORE / 02</span>
          <div><div class="block-title">${localize("Inside an A2DP stream", "拆一个真实的 A2DP 链路")}</div>
          <div class="block-sub">${localize("From phone to headphones", "从手机到耳机，声音走了哪些层")}</div></div>
        </div>
        <div class="block-body">
          <p>${localize("A phone decodes music to PCM, encodes it with SBC or AAC and sends AVDTP packets through L2CAP and the radio. The headset unpacks, decodes and plays them. Faults along this path can cause gaps or silence.", "手机播放音乐 → 解码器准备 PCM → SBC/AAC 编码 → AVDTP 打媒体包 → L2CAP 复用 → 经典蓝牙 Baseband → 无线电 → 耳机解包 → 解码 → 播放。这一条链路上任何一层出问题，都表现为“卡顿/断连/无声”。")}</p>
        </div>
        <div class="flow-line">
          <span class="flow-chip hot">PCM</span><span class="flow-arrow">→</span>
          <span class="flow-chip">${localize("SBC/AAC encoding", "SBC/AAC 编码")}</span><span class="flow-arrow">→</span>
          <span class="flow-chip">AVDTP</span><span class="flow-arrow">→</span>
          <span class="flow-chip">L2CAP</span><span class="flow-arrow">→</span>
          <span class="flow-chip">Baseband</span><span class="flow-arrow">→</span>
          <span class="flow-chip">Radio</span>
        </div>
        <div class="warnbox"><b>${localize("Troubleshooting", "排障直觉")}</b> ${localize("· For dropouts, check range and interference, then codecs and buffers. For unresponsive buttons, start with AVRCP.", "· 声音断续先看射频环境（Wi-Fi 干扰、距离），再看编解码与缓冲；控制失灵（按了没反应）则先怀疑 AVRCP，而不是 A2DP。")}</div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">CORE / 03</span>
          <div><div class="block-title">${localize("Bluetooth audio across transports", "BLE 与经典蓝牙在音频上的交汇")}</div>
          <div class="block-sub">${localize("How LE Audio works", "LE Audio 正在重写规则")}</div></div>
        </div>
        <div class="block-body">
          <p>${localize("Classic carries audio using A2DP and HFP. Bluetooth 5.2 added features for ", "传统上音频走经典蓝牙（A2DP/HFP），传感器走 BLE。蓝牙 5.2 的")} <strong>LE Audio</strong> ${localize(", which uses the ", "用 BLE 承载音频：")}<code>LC3</code> ${localize(" codec, ", "编解码、")}<code>Isochronous Channels</code>${localize(" (BAP/CAP) and Auracast broadcast audio. This enables synchronized receivers and one-to-many audio.", "（BAP/CAP）、以及“广播音频”（Auracast）。它支持多设备同步、更低功耗，并允许一个音源同时推给多个耳机。")}</p>
        </div>
        <div class="mini-grid">
          <div class="mini-card"><div class="mini-k">${localize("Codec", "编解码")}</div><div class="mini-v">LC3</div><div class="mini-k" style="margin-top:6px">${localize("Quality at low bit rates", "低码率高质量")}</div></div>
          <div class="mini-card"><div class="mini-k">${localize("Transport", "传输")}</div><div class="mini-v">ISO Channels</div><div class="mini-k" style="margin-top:6px">${localize("LE isochronous channels", "BLE 同步信道")}</div></div>
          <div class="mini-card"><div class="mini-k">${localize("Broadcast audio", "广播音频")}</div><div class="mini-v">Auracast</div><div class="mini-k" style="margin-top:6px">${localize("One to many", "一对多")}</div></div>
          <div class="mini-card"><div class="mini-k">${localize("Alongside A2DP", "与 A2DP")}</div><div class="mini-v">${localize("Coexistence", "并存")}</div><div class="mini-k" style="margin-top:6px">${localize("Dual-mode devices", "双模过渡期")}</div></div>
        </div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">MAP / 04</span>
          <div><div class="block-title">${localize("Find each profile in the stack", "一张图：Profile 挂在协议栈的哪一层")}</div>
          <div class="block-sub">${localize("Classic and BLE", "左：经典蓝牙 · 右：BLE")}</div></div>
        </div>
        <div class="two-col">
          <div>
            <div class="stack-col" style="margin-bottom:0">
              <div class="stack-cap">${localize("CLASSIC · Application", "CLASSIC · 应用层")}</div>
              <div class="pf-layer" style="background:var(--rust-soft);border-left-color:var(--rust)">A2DP / AVRCP</div>
              <div class="pf-layer" style="background:var(--rust-soft);border-left-color:var(--rust)">HFP</div>
              <div class="pf-layer" style="background:var(--ochre-soft);border-left-color:var(--ochre)">HID · SPP · OBEX</div>
              <div class="pf-layer">RFCOMM · SDP · AVDTP</div>
              <div class="stack-cap" style="border-top:1px solid var(--rule)">L2CAP</div>
              <div class="pf-layer" style="background:var(--paper2)">Baseband · AFH · SCO</div>
            </div>
          </div>
          <div>
            <div class="stack-col" style="margin-bottom:0">
              <div class="stack-cap">${localize("BLE · Application", "BLE · 应用层")}</div>
              <div class="pf-layer" style="background:var(--teal-soft);border-left-color:var(--teal)">HRS · BMS · ANCS</div>
              <div class="pf-layer" style="background:var(--teal-soft);border-left-color:var(--teal)">HOGP (HID over GATT)</div>
              <div class="pf-layer" style="background:var(--indigo-soft);border-left-color:var(--indigo)">GATT / ATT</div>
              <div class="pf-layer">SMP · L2CAP</div>
              <div class="stack-cap" style="border-top:1px solid var(--rule)">Link Layer</div>
              <div class="pf-layer" style="background:var(--paper2)">${localize("PHY · 40 channels · Hopping", "PHY · 40 信道 · 跳频")}</div>
            </div>
          </div>
        </div>
        <div class="infobox" style="margin-top:16px"><b>${localize("Example", "读法")}</b> ${localize("· Classic HID uses ", "· 同样叫 HID，经典蓝牙走")} <code>L2CAP → HID</code>${localize(" while BLE uses ", "，BLE 走")} <code>GATT → HOGP</code>${localize(". Identify the transport before troubleshooting.", "。Profile 名字一样，落地的传输路径完全不同——这正是排障时最容易踩的坑。")}</div>
      </div>

      <div class="block reveal">
        <div class="lab">
          <div class="lab-head"><span class="lab-tag">LAB 09b</span><span class="lab-title">${localize("Match each profile to its role", "协议配对 · 哪个 Profile 归哪条路")}</span><span class="lab-hint">${localize("Pick a profile, then a function", "先选左侧 Profile，再点右侧能力")}</span></div>
          <div class="lab-body">
            <div class="pair-game">
              <div class="pg-col">
                <div class="pg-cap">Profile</div>
                <div class="pg-list" id="pg-left"></div>
              </div>
              <div class="pg-mid">
                <div class="pg-arrow">→</div>
                <div class="pg-tip" id="pg-tip">${localize("Choose a profile", "选一个 Profile")}</div>
              </div>
              <div class="pg-col">
                <div class="pg-cap">${localize("What does it do?", "它负责什么")}</div>
                <div class="pg-list" id="pg-right"></div>
              </div>
            </div>
            <div class="readout" id="pg-readout"></div>
            <div class="lab-note">
              <div class="ln-head"><span class="ln-dot"></span><span id="pg-note-title">${localize("How to play", "玩法")}</span></div>
              <div class="ln-body" id="pg-note-body">${localize("Select a profile on the left and its role on the right. Correct pairs lock in place. A wrong choice gives you a hint.", "左边是 Profile，右边是它的职责。先把左边的点亮，再从右边找出匹配项。选错会给提示，选对了会固定住。")}</div>
            </div>
          </div>
        </div>
      </div>
    `,
    quizzes: [
      {
        tag: localize("CHECKPOINT · Profiles", "CHECKPOINT · Profile 概念"),
        q: localize("How does a profile differ from a protocol?", "Profile 与协议的核心区别是？"),
        opts: [
          localize("Profiles run at the PHY layer", "Profile 跑在 PHY 层"),
          localize("Protocols define transport. Profiles specify data for a use case.", "协议规定如何传输，Profile 规定特定用例交换什么数据"),
          localize("Profiles only work with BLE", "Profile 只用于 BLE"),
          localize("Protocols always sit above profiles", "协议比 Profile 更高层")
        ],
        answer: 1,
        explain: localize("Profiles use underlying protocols to specify services, characteristics and how devices interact.", "协议是传输机制（GATT、L2CAP 等），Profile 是建立在其上的用例契约，规定服务、特征与交互顺序。")
      },
      {
        tag: localize("CHECKPOINT · Audio", "CHECKPOINT · 音频链路"),
        q: localize("Which profile typically handles play, pause and skip?", "控制“播放/暂停/下一首”通常依赖哪个 Profile？"),
        opts: ['A2DP', 'HFP', 'AVRCP', 'SPP'],
        answer: 2,
        explain: localize("A2DP streams audio. AVRCP carries remote control commands and metadata.", "A2DP 负责音频流本身，AVRCP 负责遥控操作与元数据。")
      },
      {
        tag: localize("CHECKPOINT · Transport", "CHECKPOINT · 传输选择"),
        q: localize("Which transport carries the standard Heart Rate Service in this lab?", "标准心率服务（HRS）建立在哪种传输之上？"),
        opts: [localize("Classic A2DP", "经典蓝牙 A2DP"), 'BLE GATT', 'RFCOMM', 'SCO'],
        answer: 1,
        explain: localize("HRS is a GATT service (0x180D) that reports measurements through a characteristic.", "HRS 是 BLE 的 GATT 标准服务（0x180D），通过 GATT 特征上报心率。")
      }
    ],
    takeaway: [
      localize("Protocols define transport and profiles describe how devices use it.", "协议管“怎么传”，Profile 管“传什么、按什么顺序”，是设备间的契约。"),
      localize("A2DP streams music, AVRCP controls playback and HFP handles calls.", "A2DP 传音频、AVRCP 管遥控、HFP 管电话，三者常常同时在耳机上工作。"),
      localize("Classic HID and BLE HOGP deliver similar input reports over different transports.", "HID 在经典蓝牙与 BLE（HOGP）上各有一套实现，语义相同。"),
      localize("LE Audio brings LC3, isochronous channels and Auracast to BLE.", "LE Audio（LC3 + ISO Channels + Auracast）正在把音频搬到 BLE 上。")
    ],
    nextHint: localize("Put it all together by diagnosing five faults in the final lab.", "所有零件都认识了。最后一关，我们用真实故障情景把它们串起来。"),
    mount: mountProfiles
  });

  function mountProfiles(root) {
    const grid = $('#pf-grid', root);
    const detail = $('#pf-detail', root);
    const mission = $('#pf-mission', root);
    if (!grid) return;

    let seen = {};

    grid.innerHTML = PROFILES.map((p, i) => `
      <button class="profile-card" data-i="${i}">
        <div class="pf-abbr">${p.abbr}</div>
        <div class="pf-name">${p.name}</div>
        <div class="pf-transport">${p.transport} · ${p.role}</div>
      </button>`).join('');

    function show(i) {
      const p = PROFILES[i];
      $$('.profile-card', grid).forEach(c => c.classList.toggle('on', +c.dataset.i === i));
      detail.innerHTML = `<h4>${p.abbr} · ${p.name}</h4>
        <p style="margin-bottom:8px">${p.desc}</p>
        <div style="font-family:var(--mono);font-size:15px;color:var(--teal)">${localize("Transport · ", "传输：")}${p.transport} ${localize("· Roles · ", "· 角色：")}${p.role}</div>
        <div style="margin-top:8px;font-size:15px;color:var(--muted)"><b style="color:var(--ink2)">${localize("Remember · ", "记住一句：")}</b>${p.key}</div>`;
      seen[i] = true;
      Q.sfx.click();

      const n = Object.keys(seen).length;
      mission.innerHTML = `${localize("Viewed ", "已查看")} ${n} / ${PROFILES.length} ${localize(" profiles", "个 Profile")}${n >= PROFILES.length ? localize(" · ✓ All viewed", " · ✓ 全部浏览") : ''}`;
      if (n >= PROFILES.length) {
        if (Q.complete('profiles')) Q.toast(localize("Lab complete · Profiles", "实验记录完成 · Profile 图鉴"), { icon: '🎧' });
        Q.unlockBadge('a2dp_ok');
      }
    }

    $$('.profile-card', grid).forEach(c => c.addEventListener('click', () => show(+c.dataset.i)));
    show(0);
    mountPairGame(root);
  }

  /* ───────────── 协议配对游戏 ───────────── */
  const PAIRS = [
    { k: 'a2dp', name: 'A2DP', duty: localize("Stream stereo music from phone to headset", "把立体声音频从手机推到耳机"), hint: localize("High-bandwidth, one-way audio", "音频流，单向，高带宽") },
    { k: 'avrcp', name: 'AVRCP', duty: localize("Play, pause, skip and get track details", "遥控播放/暂停/上下曲，查询曲目信息"), hint: localize("Playback controls", "控制通道，管操作不管声音") },
    { k: 'hfp', name: 'HFP', duty: localize("Handle calls with two-way voice and AT commands", "接打电话，双向语音 + AT 命令"), hint: localize("Hands-free calling", "免提通话那套") },
    { k: 'hid', name: 'HID', duty: localize("Send keyboard, mouse and gamepad reports", "键盘、鼠标、手柄的输入上报"), hint: localize("L2CAP on Classic and GATT on BLE", "经典走 L2CAP，BLE 走 GATT") },
    { k: 'spp', name: 'SPP', duty: localize("Emulate a serial port with RFCOMM", "用 RFCOMM 模拟串口做透传"), hint: localize("Serial data transfer", "常用来传输串口数据，你也许用过") },
    { k: 'hrs', name: 'HRS', duty: localize("Report heart rate and RR intervals over GATT", "以 GATT 服务上报心率与 RR 间期"), hint: localize("Standard GATT service 0x180D", "0x180D，标准 GATT 服务") }
  ];

  function mountPairGame(root) {
    const left = $('#pg-left', root);
    const right = $('#pg-right', root);
    const tip = $('#pg-tip', root);
    const readout = $('#pg-readout', root);
    const noteTitle = $('#pg-note-title', root);
    const noteBody = $('#pg-note-body', root);
    if (!left || !right) return;

    const duties = PAIRS.slice().sort(() => Math.random() - 0.5);
    let picked = null;
    const matched = {};

    function paint() {
      left.innerHTML = PAIRS.map(p => `
        <button class="pg-item ${matched[p.k] ? 'done' : ''} ${picked === p.k ? 'on' : ''}"
          data-side="l" data-k="${p.k}" ${matched[p.k] ? 'disabled' : ''}>
          <span class="pg-name">${p.name}</span>
          ${matched[p.k] ? '<span class="pg-ok">✓</span>' : ''}
        </button>`).join('');

      right.innerHTML = duties.map(p => `
        <button class="pg-item duty ${matched[p.k] ? 'done' : ''}"
          data-side="r" data-k="${p.k}" ${matched[p.k] ? 'disabled' : ''}>
          <span class="pg-duty">${p.duty}</span>
        </button>`).join('');

      Q.$$('.pg-item', left).forEach(b => b.addEventListener('click', () => {
        picked = b.dataset.k;
        const p = PAIRS.find(x => x.k === picked);
        tip.innerHTML = `${localize("Selected ", "已选")} <b>${p.name}</b> ${localize("· Choose its function", "· 到右边找它负责的事")}`;
        Q.sfx.click();
        paint();
      }));

      Q.$$('.pg-item.duty', right).forEach(b => b.addEventListener('click', () => {
        if (!picked) { tip.textContent = localize("Choose a profile first", "先在左边选一个 Profile"); Q.sfx.wrong(); return; }
        const k = b.dataset.k;
        if (k === picked) {
          matched[k] = true;
          const p = PAIRS.find(x => x.k === k);
          tip.innerHTML = `<b>${p.name}</b> ${localize("Correct · ", "配对正确 ·")} ${p.hint}`;
          Q.sfx.correct();
          picked = null;
          paint();
          update();
        } else {
          const p = PAIRS.find(x => x.k === picked);
          tip.innerHTML = `${localize("Try again · ", "不对 ·")} <b>${p.name}</b> ${localize(" has a different role (", "不负责这件事（")}${p.hint})`;
          Q.sfx.wrong();
          b.classList.add('shake');
          setTimeout(() => b.classList.remove('shake'), 400);
        }
      }));

      update();
    }

    function update() {
      const n = Object.keys(matched).length;
      readout.innerHTML = `
        <span class="chip">${localize("Matched ", "已配对")} <b>${n} / ${PAIRS.length}</b></span>
        <span class="chip ${n >= PAIRS.length ? 'good' : ''}">${n >= PAIRS.length ? localize("All correct", "全部正确") : localize("Continue", "继续")}</span>`;
      if (n >= PAIRS.length) {
        noteTitle.textContent = localize("All pairs matched", "全部配对完成");
        noteBody.innerHTML = localize("A2DP streams audio, AVRCP controls playback, HFP handles calls, HID carries input, SPP transports serial data and HRS is a BLE service.", "记住这个划分方式：A2DP 管音频、AVRCP 管遥控、HFP 管通话、HID 管输入、SPP 管透传，HRS 是 BLE 的 GATT 服务。");
        if (Q.complete('profiles')) Q.toast(localize("Lab complete · Profile matching", "实验记录完成 · 协议配对"), { icon: '🧩' });
      }
    }

    paint();
  }
})();
