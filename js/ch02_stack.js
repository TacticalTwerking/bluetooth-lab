/* ═══════════════════════════════════════════════════════════════
   Chapter 2 — 协议栈全景
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const Q = window.BTQuest;
  const localize = Q.localize;
  const $ = Q.$, $$ = Q.$$;

  const LAYERS = [
    { key: 'app',   name: 'App / Profile',    cn: localize("Application profiles", "应用 · 配置文件"), idx: 'A', cls: 'app',
      en: 'APPLICATION · PROFILES · GATT CLIENT/SERVER',
      what: localize("Profiles describe what devices such as heart monitors and keyboards exchange and in what order.", "用蓝牙“做事”的那一层：心率、耳机、键盘、串口。Profile 规定设备之间该交换什么数据、按什么顺序。"),
      do: [localize("Define data semantics (HRS, A2DP, HID, SPP)", "定义数据含义与用法（HRS、A2DP、HID、SPP）"), localize("Use OS APIs to connect, read, write and subscribe", "调用 OS 的蓝牙 API 发起连接、读写、订阅"), localize("Display a heart rate or play audio", "处理业务逻辑：显示心率、播放音频")],
      summary: localize("Rules for interpreting data", "GATT 之上的“业务约定”"),
      ex: localize("HRS specifies how a monitor reports heart rate in the Heart Rate Measurement characteristic.", "心率带把心率放进 Heart Rate Measurement 特征值——这就是 HRS Profile 规定的。") },
    { key: 'sm',    name: 'SMP',              cn: localize("Security Manager Protocol", "安全管理协议"), idx: 'B', cls: '',
      en: 'SECURITY MANAGER PROTOCOL',
      what: localize("Manages pairing and key distribution on a dedicated L2CAP channel.", "负责配对、密钥生成与分发。它跑在 L2CAP 的固定信道上，不占用 GATT。"),
      do: [localize("Pairing Request and Response", "配对流程（Pairing Request/Response）"), 'LE Secure Connections (P-256 ECDH)', localize("Manage LTK, IRK and CSRK for secure communication", "生成 LTK / IRK / CSRK，加密连接")],
      summary: localize("Fixed L2CAP CID 0x0006", "固定 L2CAP CID 0x0006"),
      ex: localize("SMP can trigger the pairing dialog when you first connect a BLE device.", "第一次连耳机时弹出的“配对请求”就来自 SMP。") },
    { key: 'att',   name: 'GATT / ATT',       cn: localize("Attribute Protocol", "属性协议"), idx: 'C', cls: '',
      en: 'GENERIC ATTRIBUTE PROFILE / ATTRIBUTE PROTOCOL',
      what: localize("GATT organizes services and characteristics. ATT defines operations such as reads, writes and notifications.", "GATT 是数据模型（Service / Characteristic），ATT 是操作它们的协议（Read / Write / Notify）。"),
      do: [localize("Discover services and characteristics", "发现服务与特征（Discover）"), localize("Read, write and subscribe to values", "读取 / 写入 / 订阅特征值"), localize("Identify attributes by handle", "用 Handle 定位每一个属性")],
      summary: localize("A database and its operations", "“数据库 + 一套读写指令”"),
      ex: localize("An app can use an ATT Read Request to fetch a readable characteristic.", "手机读一次心率就是发一个 ATT Read Request。") },
    { key: 'l2cap', name: 'L2CAP',            cn: localize("Logical Link Control and Adaptation", "逻辑链路控制与适配"), idx: 'D', cls: '',
      en: 'LOGICAL LINK CONTROL AND ADAPTATION PROTOCOL',
      what: localize("Routes packets by channel ID (CID) to protocols such as SMP and ATT.", "把链路层的小包组装成“信道”，按 CID（Channel ID）分发给 SMP、ATT 等上层协议。"),
      do: [localize("Multiplex channels by CID", "信道多路复用（CID）"), localize("Segment and reassemble data", "PDU 分段与重组（MTU）"), localize("Manage credit-based flow control", "维护流量与信用（LE Credit Based Flow Control）")],
      summary: localize("LE supports fixed and dynamic channels", "LE 用“固定信道 + 动态信道”"),
      ex: localize("ATT (0x0004) and SMP (0x0006) can share a physical link.", "ATT 走 CID 0x0004，SMP 走 0x0006，两者可复用同一条物理连接。") },
    { key: 'link',  name: 'Link Layer',       cn: localize("Link Layer", "链路层"), idx: 'E', cls: 'ctrl',
      en: 'LINK LAYER (LL)',
      what: localize("Schedules transmissions, picks channels and handles acknowledgments and encryption.", "真正管“什么时候发、发在哪个信道、怎么确认”的一层：广播、连接事件、跳频、加密。"),
      do: [localize("Advertise, scan and initiate", "广播 / 扫描 / 发起连接"), localize("Schedule events and hop channels", "连接事件调度与信道跳频"), localize("CRC, whitening and AES-CCM encryption", "CRC、白化、AES-CCM 链路加密"), localize("Update connection parameters and channel maps", "连接参数更新、信道图更新")],
      summary: localize("The timing engine of BLE", "BLE 的“心脏”在 Link Layer"),
      ex: localize("CONNECT_IND and ADV_IND are link-layer PDUs.", "CONNECT_IND、ADV_IND 都是 LL 层的 PDU。") },
    { key: 'phy',   name: 'Physical',         cn: localize("Physical layer", "物理层"), idx: 'F', cls: 'hci',
      en: 'PHYSICAL LAYER (PHY)',
      what: localize("Converts bits to 2.4 GHz radio signals. Sets modulation, channel spacing, power and sensitivity.", "把 0/1 变成 2.4 GHz 上的无线电波：GFSK 调制、40 个信道、发射功率与灵敏度。"),
      do: [localize("GFSK (1M, 2M and Coded)", "GFSK 调制（1M / 2M / Coded）"), localize("40 channels, 2 MHz apart", "40 信道，2 MHz 间隔"), localize("Power control and RF performance", "功率控制与射频指标")],
      summary: localize("From bits to radio waves", "天线下端那 2 Mbps"),
      ex: localize("LE 2M doubles the symbol rate, often at the cost of range.", "LE 2M PHY 把符号率翻倍，但距离变近。") },
    { key: 'hci',   name: 'HCI',              cn: localize("Host Controller Interface", "主机控制器接口"), idx: 'G', cls: 'hci',
      en: 'HOST CONTROLLER INTERFACE',
      what: localize("The interface between the host processor and Bluetooth controller.", "Host（应用处理器）与 Controller（蓝牙芯片）之间的“电话线”。它横跨所有层，不是协议栈里的普通一层。"),
      do: [localize("HCI commands, events and ACL data", "HCI Command / Event / ACL 数据"), localize("Common transports include UART, USB and SDIO", "常见传输：UART、USB、SDIO"), localize("Vendor-specific HCI commands", "厂商自定义命令（VS HCI）")],
      summary: localize("Boundary between host and controller", "分层的关键切分点"),
      ex: localize("Look for commands such as Reset (0x0C03) in HCI logs.", "抓 HCI 日志常见 0x0C03（Reset）这类命令。") }
  ];

  window.BTQuest.register({
    id: 'stack',
    num: '02',
    nav: localize("Protocol stack", "协议栈全景"),
    navEn: 'STACK · LAYERS',
    kicker: localize("CHAPTER 02 · Architecture", "CHAPTER 02 · 架构"),
    title: localize("From app to antenna", "拆开一台蓝牙"),
    titleEn: 'INSIDE THE STACK · HOST & CONTROLLER',
    accent: '#1f7a8c',
    accent2: '#55619b',
    xp: 70,
    goal: localize("Explore all seven blocks. Identify each role and what it looks like in a packet trace.", "逐个点开 7 层协议栈，能说出每一层“管什么、抓包里长什么样”。"),
    lead: localize("Bluetooth uses several protocols. Data moves from the app to the antenna through  <em>GATT/ATT → L2CAP → Link Layer → PHY</em>. The dashed line marks <em>HCI</em>, the boundary between host software and the Bluetooth controller.", "蓝牙不是一个“协议”，而是一摞协议。从你写的 App 到天线之间的无线电，数据要依次穿过 <em>GATT/ATT → L2CAP → Link Layer → PHY</em>。中间还有一条虚线——<em>HCI</em>——把“跑操作系统的 Host”和“一枚蓝牙芯片 Controller”分开。"),
    content: () => `
      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">MAP / 01</span>
          <div><div class="block-title">${localize("The stack at a glance", "一张图看懂分层")}</div>
          <div class="block-sub">${localize("The host requests operations. The controller handles radio timing.", "Host 负责“想做什么”，Controller 负责“怎么发出去”")}</div></div>
        </div>
        <div class="block-body">
          <p>${localize("BLE divides work between the ", "BLE 把职责切成两块：")}<strong>Host</strong>${localize(" (GAP, GATT, SM, ATT and L2CAP on your phone or computer) and the ", "（跑在你的手机/电脑/单片机主程序里，包含 GAP、GATT、SM、ATT、L2CAP）和")} <strong>Controller</strong>${localize(" (Link Layer and PHY on the Bluetooth chip). They communicate over ", "（蓝牙芯片，包含 Link Layer 与 PHY）。两者通过")} <strong>HCI</strong> ${localize(".", "通信。")}</p>
          <p style="margin-top:10px">${localize("Select a layer to see its responsibilities and an example from a trace.", "点击下面任意一层，右侧会显示它的职责、关键概念和在真实抓包里的样子。")}</p>
        </div>
        <div class="lab">
          <div class="lab-head"><span class="lab-tag">LAB 02</span><span class="lab-title">${localize("Explore the stack", "协议栈解剖台 · 点层级看职责")}</span><span class="lab-hint">${localize("HCI links host and controller", "HCI 横跨 Host 与 Controller")}</span></div>
          <div class="lab-body">
            <div class="stack-wrap">
              <div class="stack-col" id="stack-list"></div>
              <div class="stack-panel" id="stack-panel"></div>
            </div>
          </div>
        </div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">CORE / 02</span>
          <div><div class="block-title">${localize("Follow a heart rate reading", "一次“读心率”在栈里怎么走")}</div>
          <div class="block-sub">${localize("Each layer adds information", "自顶向下，逐层加封装")}</div></div>
        </div>
        <div class="block-body">
          <p>${localize("When an app requests a reading, data moves down one stack and up the other.", "假设手机 App 想读心率带的心率值。数据从应用一路向下、再向上：")}</p>
        </div>
        <div class="flow-line">
          <span class="flow-chip hot">App: read(heart_rate)</span><span class="flow-arrow">→</span>
          <span class="flow-chip">GATT: ATT Read Request</span><span class="flow-arrow">→</span>
          <span class="flow-chip">L2CAP: CID 0x0004</span><span class="flow-arrow">→</span>
          <span class="flow-chip">${localize("Link Layer · Data channel PDU", "Link Layer: 数据信道 PDU")}</span><span class="flow-arrow">→</span>
          <span class="flow-chip">PHY: GFSK @ 2.4 GHz</span>
        </div>
        <div class="block-body" style="margin-top:6px">
          <p>${localize("The receiver reverses the process. PHY recovers bits, LL checks the CRC, L2CAP routes by CID and ATT identifies the handle. The app interprets the bytes as 72 bpm.", "接收端逐层剥掉封装：PHY 解调出比特 → LL 校验 CRC 并交给 L2CAP → L2CAP 按 CID 交给 ATT → ATT 按 Handle 找到特征值 → GATT 把字节按 Profile 规则解释成“72 bpm”。")}</p>
        </div>
        <div class="calc"><b>${localize("Key idea", "关键直觉")}</b> ${localize("· LL handles channels and CRC, L2CAP handles CIDs and ATT handles attributes. Higher layers give the bytes meaning.", "· 每一层只关心自己的“信封”：LL 关心 CRC 与信道，L2CAP 关心 CID，ATT 关心 Handle。越靠上越“懂业务”，越靠下越“懂电波”。")}</div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">SPEC / 03</span>
          <div><div class="block-title">${localize("Where does GAP fit?", "GAP 为什么不在上面那张表里？")}</div>
          <div class="block-sub">${localize("Generic Access Profile", "Generic Access Profile：负责“可见与可连”")}</div></div>
        </div>
        <div class="block-body">
          <p><strong>GAP (Generic Access Profile)</strong>${localize(" defines ", "不是一条数据通道，而是一套")}<em>${localize("device behavior", "行为规范")}</em>${localize(", including advertising, discovery, connections, names and appearance. It works alongside GATT on the host.", "：设备何时广播、怎么被发现、如何连接、用什么名称与外观。它横跨广播与连接全过程，因此通常与 Host 的 GATT 并列出现在应用侧。")}</p>
          <p style="margin-top:10px">${localize("Remember the distinction. ", "记住一个对照：")}<strong>${localize("GAP handles discovery and connection. GATT describes the data you can access.", "GAP 管“找不找得到、连不连得上”，GATT 管“连上以后数据长什么样”。")}</strong></p>
        </div>
        <div class="two-col">
          <div class="infobox"><b>${localize("GAP roles", "GAP 角色")}</b> ${localize("· Broadcasters advertise, observers listen, peripherals accept connections and centrals initiate them. A device can have several roles.", "· Broadcaster（只发广播）/ Observer（只听广播）/ Peripheral（可被连接方）/ Central（发起连接方）。一个设备可以同时扮演多个角色。")}</div>
          <div class="infobox"><b>${localize("GATT roles", "GATT 角色")}</b> ${localize("· Servers hold data and clients access it. A peripheral often acts as the server, but either device can do so.", "· Server（持有数据，如心率带）/ Client（读写数据，如手机）。注意：Peripheral 通常是 GATT Server，但这不是强制的。")}</div>
        </div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">CORE / 04</span>
          <div><div class="block-title">${localize("How Classic Bluetooth differs", "为什么经典蓝牙没有这么多层")}</div>
          <div class="block-sub">${localize("Classic supports streams and voice", "Classic 的栈更像电话网络")}</div></div>
        </div>
        <div class="block-body">
          <p>${localize("Classic (BR/EDR) uses the ", "经典蓝牙（BR/EDR）的链路层叫")} <strong>Baseband</strong>${localize(" with LMP, L2CAP, RFCOMM, SDP and OBEX above it. Classic can use ", "，上面是 LMP（链路管理）、L2CAP、RFCOMM、SDP、OBEX 等。它没有 GATT/ATT，用")} <strong>RFCOMM</strong> ${localize(" for serial ports and ", "模拟串口、用")} <strong>SDP</strong> ${localize(" for service discovery. BLE aims to ", "描述服务。BLE 之所以另起炉灶，正是因为要")}<em>${localize("minimize radio wake time", "把每一层的唤醒时间压到最短")}</em>${localize('.', '。')}</p>
        </div>
        <div class="mini-grid">
          <div class="mini-card"><div class="mini-k">${localize("BLE data model", "BLE 数据模型")}</div><div class="mini-v">GATT / ATT</div><div class="mini-k" style="margin-top:6px">${localize("Attribute database", "基于属性数据库")}</div></div>
          <div class="mini-card"><div class="mini-k">${localize("Classic example", "Classic 数据模型")}</div><div class="mini-v">RFCOMM + SDP</div><div class="mini-k" style="margin-top:6px">${localize("Serial stream", "基于串口流")}</div></div>
          <div class="mini-card"><div class="mini-k">${localize("Shared layers", "共有底层")}</div><div class="mini-v">L2CAP</div><div class="mini-k" style="margin-top:6px">${localize("Both use ", "两者都用")}</div></div>
          <div class="mini-card"><div class="mini-k">${localize("Connection model", "连接模型")}</div><div class="mini-v">${localize("Event driven", "事件驱动")}</div><div class="mini-k" style="margin-top:6px">${localize("Wake for connection events", "只在连接事件醒来")}</div></div>
        </div>
      </div>

      <div class="block reveal">
        <div class="lab">
          <div class="lab-head"><span class="lab-tag">LAB 02b</span><span class="lab-title">${localize("Encapsulation", "封装套娃 · 一层层加上“信封”")}</span><span class="lab-hint">${localize("Add a layer to see the byte count change", "点“套一层”看字节怎么变大")}</span></div>
          <div class="lab-body">
            <div class="encaps" id="encaps-wrap"></div>
            <div class="ctl-row">
              <button class="btn primary small" id="encap-next">${localize("Add layer →", "套一层 →")}</button>
              <button class="btn ghost small" id="encap-reset">${localize("Reset", "重置")}</button>
              <span class="ctl-label" style="margin-left:auto">${localize("Total size", "当前总长")} <span class="mono" id="encap-total" style="color:var(--teal);font-size:15px">1 B</span></span>
            </div>
            <div class="lab-note">
              <div class="ln-head"><span class="ln-dot"></span><span id="encap-title">${localize("Start with one byte", "起点：1 字节业务数据")}</span></div>
              <div class="ln-body" id="encap-body">${localize("The app sends one byte. Each layer adds headers, lengths or integrity checks. Compare the final size with the original byte.", "应用只想发 1 个字节。每经过一层，协议就加上自己的“信封”（头部 / 长度 / 校验）。最后到空口上，这 1 字节会被放大成 40 多字节。")}</div>
            </div>
          </div>
        </div>
      </div>
    `,
    quizzes: [
      {
        tag: localize("CHECKPOINT · Responsibilities", "CHECKPOINT · 分层职责"),
        q: localize("What separates the host and controller?", "Host 与 Controller 的分界线是下面哪一项？"),
        opts: [localize("GATT and ATT", "GATT 与 ATT 之间"), 'HCI', localize("L2CAP and Link Layer", "L2CAP 与 Link Layer 之间"), localize("App and profile", "App 与 Profile 之间")],
        answer: 1,
        explain: localize("HCI separates the host (GAP, GATT, ATT, SM and L2CAP) from the controller (Link Layer and PHY).", "HCI（Host Controller Interface）就是 Host 与 Controller 之间的接口。Host 含 GAP/GATT/ATT/SM/L2CAP，Controller 含 Link Layer/PHY。")
      },
      {
        tag: localize("CHECKPOINT · Roles", "CHECKPOINT · 角色辨析"),
        q: localize("Which component defines how a device advertises and accepts connections?", "“设备何时广播、怎么被发现、能否被连接”属于哪一部分的职责？"),
        opts: ['GATT', 'SMP', 'GAP', 'L2CAP'],
        answer: 2,
        explain: localize("GAP defines discovery and connection behavior. GATT describes the data model.", "GAP (Generic Access Profile)规定发现与连接行为；GATT 只规定连接后的数据模型。")
      },
      {
        tag: localize("CHECKPOINT · Encapsulation", "CHECKPOINT · 封装顺序"),
        q: localize("Which layer receives an ATT Read Request first on its way down the stack?", "一个 ATT Read Request 往下走，经过的第一层是？"),
        opts: ['Link Layer', 'L2CAP', 'PHY', 'SMP'],
        answer: 1,
        explain: localize("ATT passes the request to L2CAP (CID 0x0004), then the Link Layer and PHY.", "ATT 的 PDU 首先交给 L2CAP 多路复用（CID 0x0004），再进 Link Layer，最后到 PHY。")
      }
    ],
    takeaway: [
      localize("The host and controller communicate via HCI.", "BLE 协议栈 = Host（GAP/GATT/ATT/SM/L2CAP）+ HCI + Controller（LL/PHY）。"),
      localize("HCI logs show the boundary between the host and chip.", "HCI 是芯片与主机的分界，也是抓日志最常用的观察点。"),
      localize("GAP handles discovery and connections. GATT defines data structures.", "GAP 管发现与连接，GATT 管连接后的数据结构。"),
      localize("For packet loss check LL, for incorrect data check ATT, and for discovery problems check GAP and advertising.", "每一层只管自己的“信封”，这是理解排障的第一步：丢包看 LL、数据错看 ATT、连不上看 GAP/广播。")
    ],
    nextHint: localize("Next, assemble a 31-byte advertising payload.", "看清骨架之后，下一章我们回到空口，亲手组装一个 31 字节的广播包。"),
    mount: mountStack
  });

  function mountStack(root) {
    const list = $('#stack-list', root);
    const panel = $('#stack-panel', root);
    if (!list || !panel) return;

    list.innerHTML = `<div class="stack-cap">${localize("HOST ↑ Software", "HOST ↑ 应用侧")}</div>` +
      LAYERS.slice(0, 4).map(L => layerBtn(L)).join('') +
      `<div class="stack-cap">${localize("CONTROLLER · Radio", "CONTROLLER · 芯片侧")}</div>` +
      LAYERS.slice(4, 6).map(layerBtn).join('') + layerBtn(LAYERS[6]);

    function layerBtn(L) {
      return `<button class="stack-layer ${L.cls}" data-k="${L.key}">
        <span class="sl-idx">${L.idx}</span>
        <span class="sl-name">${L.name}</span>
        <span class="sl-cn">${L.cn}</span>
      </button>`;
    }

    function show(key) {
      const L = LAYERS.find(l => l.key === key);
      $$('.stack-layer', list).forEach(b => b.classList.toggle('on', b.dataset.k === key));
      panel.innerHTML = `
        <h4>${L.name}</h4>
        <div class="sp-en">${L.en}</div>
        <div class="sp-row">${L.what}</div>
        <div class="sp-k">${localize("Responsibilities", "它做什么")}</div>
        <div class="sp-row">${L.do.map(x => '· ' + x).join('<br>')}</div>
        <div class="sp-k">${localize("Remember", "记住一句")}</div>
        <div class="sp-row"><b style="color:var(--teal)">${L.summary}</b> — ${L.ex}</div>`;
      Q.sfx.click();
    }

    $$('.stack-layer', list).forEach(b => b.addEventListener('click', () => show(b.dataset.k)));
    show('l2cap');
  }
})();
