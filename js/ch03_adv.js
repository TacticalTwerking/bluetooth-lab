/* ═══════════════════════════════════════════════════════════════
   Chapter 3 — 广播与扫描
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const Q = window.BTQuest;
  const localize = Q.localize;
  const $ = Q.$, $$ = Q.$$;
  const D = Q.D;

  /* AD 字段定义：每项给出字节长度（不含自身的长度字节与类型字节 = 长度-1） */
  const AD_TYPES = {
    flags: { type: 0x01, label: 'Flags', cls: 'flags' },
    name:  { type: 0x09, label: 'Complete Local Name', cls: 'name' },
    uuid:  { type: 0x06, label: 'Incomplete 128-bit UUIDs', cls: 'uuid' },
    mfr:   { type: 0xFF, label: 'Manufacturer Specific', cls: 'mfr' }
  };

  const MAX = 31; // legacy 广播 payload 上限（不含头部）

  window.BTQuest.register({
    id: 'adv',
    num: '03',
    nav: localize("Advertising", "广播与扫描"),
    navEn: 'ADVERTISING · SCANNING',
    kicker: localize("CHAPTER 03 · Discovery", "CHAPTER 03 · 空口发现"),
    title: localize("A 31-byte introduction", "31 字节的自我介绍"),
    titleEn: 'THE 31-BYTE INTRODUCTION',
    accent: '#1f7a8c',
    accent2: '#a9761f',
    xp: 70,
    goal: localize("Fill a legacy advertisement to nearly 31 bytes and decode each length, type and value.", "亲手把广播包塞到接近 31 字节上限，并看懂 AD 结构的长度/类型/值。"),
    lead: localize("A BLE device introduces itself by sending a short message repeatedly on advertising channels. It has <em>up to 31 bytes</em> for its name, service UUIDs and manufacturer data in a legacy advertisement.", "一台 BLE 设备在你发现它之前，一直在广播信道上重复发送同一段极短的自我介绍——<em>最多 31 字节</em>。这里面塞着设备名称、服务 UUID、厂商数据。理解广播结构，就理解了“设备是怎么被看见的”。"),
    content: () => `
      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">SPEC / 01</span>
          <div><div class="block-title">${localize("A repeating message", "广播 = 反复喊同一句话")}</div>
          <div class="block-sub">${localize("ADV_IND · One event per advertising interval", "ADV_IND · 每个广播间隔播一次")}</div></div>
        </div>
        <div class="block-body">
          <p>${localize("A common connectable advertising PDU is ", "可连接设备的广播 PDU 通常是")} <code>ADV_IND</code>${localize(". Its fields include a ", "，结构是固定的")} <strong>${localize("2-byte header, 6-byte address, up to 31 bytes of data and a CRC", "2 字节头 + 6 字节广播地址 + 最多 31 字节的 AD 数据 + CRC")}</strong>${localize(". In the header, the four-bit ", "。Header 里的 4 位")} <code>PDU Type</code> ${localize(" identifies the advertising mode.", "区分它是可连接、可扫描还是仅广播。")}</p>
          <p style="margin-top:10px">${localize("Devices can advertise on ", "设备在")} <strong>37 / 38 / 39</strong> ${localize(" in sequence before waiting for the next event. Scanners cycle through the same channels.", "三条广播信道上轮流广播（每轮依次发三条，再等待广播间隔）。扫描器则在这三条信道上来回监听。")}</p>
        </div>
        <div class="pdu-bar">
          <div class="pb-pre" style="flex:2">Header · 2B</div>
          <div class="pb-addr" style="flex:6">AdvA · 6B</div>
          <div class="pb-data" style="flex:20">AdvData · 0–31B</div>
          <div class="pb-crc" style="flex:3">CRC · 3B</div>
        </div>
        <div class="calc"><b>${localize("Why 31 bytes?", "为什么是 31？")}</b> ${localize("· The legacy ADV_IND payload allows 37 bytes, including a 6-byte address. Bluetooth 5 added ", "· 广播 PDU 的总长度受链路层字段限制，扣掉头部、地址与 CRC 后，留给 AD 数据的恰好 31 字节。BLE 5 的")} <em>${localize("extended advertising", "扩展广播")}</em>${localize(" for larger payloads. Many devices still use the legacy format.", "把上限提到了 255 字节甚至更大，但传统 31 字节格式仍是绝大多数设备的默认。")}</div>
      </div>

      <div class="block reveal">
        <div class="lab">
          <div class="lab-head"><span class="lab-tag">LAB 03</span><span class="lab-title">${localize("Build a 31-byte payload", "广播包组装台 · 在 31 字节里塞东西")}</span><span class="lab-hint">${localize("Red means over budget", "超预算会变红")}</span></div>
          <div class="lab-body">
            <div class="field-stack">
              <div class="field-row"><label>${localize("Device name", "设备名称")}</label><input type="text" id="adv-name" maxlength="20" value="BT Lab Sensor"></div>
              <div class="field-row"><label>${localize("Manufacturer data", "厂商数据")}</label>
                <input type="text" id="adv-mfr" maxlength="10" value="ACME" style="max-width:180px">
                <label class="chk on" id="chk-flags"><input type="checkbox" checked>Flags</label>
                <label class="chk on" id="chk-uuid"><input type="checkbox" checked>128-bit UUID</label>
                <label class="chk on" id="chk-name"><input type="checkbox" checked>${localize("Name", "名称")}</label>
                <label class="chk on" id="chk-mfr"><input type="checkbox" checked>${localize("Manufacturer data", "厂商数据")}</label>
              </div>
            </div>
            <div class="budget-line">
              <span class="budget-num" id="adv-budget">0 / 31 B</span>
              <div class="budget-track"><div class="budget-fill" id="adv-fill" style="width:0%"></div></div>
            </div>
            <div class="ad-hex" id="adv-hex"></div>
            <div class="ad-parse" id="adv-parse"></div>
            <div class="lab-note">
              <div class="ln-head"><span class="ln-dot"></span><span>${localize("How to read the packet", "怎么看这个解析结果")}</span></div>
              <div class="ln-body">${localize("Each colored block is an AD structure. The dark teal bytes give the length and type, followed by the value. Exceed 31 bytes and a device may truncate or reject the data.", "每个彩色块是一段 AD 结构：深青色是长度、类型字节，后面是值。预算条超过 31 字节会变红——真实设备会截断或直接发不出去。")}</div>
              <div class="ln-task" id="adv-mission"></div>
            </div>
          </div>
        </div>
        <div class="block reveal">
          <div class="block-head" style="margin-top:22px">
            <span class="block-num">LAB / 01b</span>
            <div><div class="block-title">${localize("An advertisement on the air", "一帧广播在空口上怎么走")}</div>
            <div class="block-sub">${localize("31 of 47 bytes are available to you", "47 字节里，真正属于你的只有 31 字节")}</div></div>
          </div>
          <div class="lab">
            <div class="lab-head"><span class="lab-tag">LAB 03b</span><span class="lab-title">${localize("Explore the frame", "空口帧结构 · 点任意段看它是什么")}</span><span class="lab-hint">${localize("Blue marks your data", "蓝色段 = 你能填的内容")}</span></div>
            <div class="lab-body">
              <canvas id="cv-frame" class="lab-canvas"></canvas>
              <div class="lab-note">
                <div class="ln-head"><span class="ln-dot"></span><span id="fr-title">${localize("Full frame · 47 bytes", "整帧共 47 字节")}</span></div>
                <div class="ln-body" id="fr-body">${localize("The preamble and access address synchronize and identify the frame. The header gives the type and AdvA gives the sender address. Up to 31 bytes of data follow, then a 3-byte CRC detects errors.", "Preamble 与 Access Address 用来让接收机同步并确认“这是一帧 BLE 广播”；Header 说明帧类型；AdvA 是广播方地址；中间 31 字节是你要塞的 AD 数据；最后 3 字节 CRC 用于纠错。")}</div>
                <div class="ln-task" id="fr-task"></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">CORE / 02</span>
          <div><div class="block-title">${localize("AD structure · Length, type and value", "AD 结构：长度 + 类型 + 值")}</div>
          <div class="block-sub">Length · AD Type · AD Data</div></div>
        </div>
        <div class="block-body">
          <p>${localize("Each item is an ", "每一种信息都是一个")} <strong>AD Structure</strong>${localize(". The first byte gives the ", "：第一个字节是")} <code>${localize("length", "长度")}</code>${localize(", including the type but excluding the length byte. The second byte gives the ", "（包含类型字节，不含长度字节本身），第二个字节是")} <code>AD Type</code>${localize(", followed by the value. Structures sit end to end.", "，后面是值。多个结构首尾相接填满 31 字节。")}</p>
        </div>
        <div class="formula">[ Len:1 ][ Type:1 ][ Data:Len-1 ]  →  [ Len:1 ][ Type:1 ][ Data:Len-1 ] → …</div>
        <div class="infobox"><b>${localize("Common AD types", "常见 AD Type")}</b> · <code>0x01</code> ${localize("Flags (LE capabilities) ·", "Flags（LE 能力位）·")} <code>0x09</code> ${localize("Complete local name ·", "完整本地名称 ·")} <code>0x06</code> ${localize("Incomplete 128-bit UUID list ·", "不完整 128 位 UUID ·")} <code>0xFF</code> ${localize("Manufacturer data ·", "厂商自定义数据 ·")} <code>0x02/0x03</code> ${localize("16-bit UUID list.", "16 位 UUID 列表。")}</div>
        <p class="block-body" style="margin-top:10px">${localize("Flags often contain ", "Flags 通常固定为")} <code>0x06</code>${localize(" (LE General Discoverable and BR/EDR Not Supported). Other values include ", "（LE General Discoverable + BR/EDR Not Supported），但也可能是")} <code>0x1A</code> ${localize(", depending on capabilities and discovery mode.", "等，取决于设备是否支持经典蓝牙、是否可连接。")}</p>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">CORE / 03</span>
          <div><div class="block-title">${localize("Active and passive scanning", "扫描类型：主动 vs 被动")}</div>
          <div class="block-sub">${localize("How SCAN_REQ and SCAN_RSP work", "SCAN_REQ / SCAN_RSP 的意义")}</div></div>
        </div>
        <div class="block-body">
          <p><strong>${localize("Passive scanning", "被动扫描")}</strong>${localize(" listens without transmitting. It saves power but only receives the advertisement.", "只监听广播，不动。适合省电，但拿到的信息只有广播包里的 31 字节。")}</p>
          <p style="margin-top:10px"><strong>${localize("Active scanning", "主动扫描")}</strong>${localize(" sends a ", "收到可扫描广播后，会发一个")} <code>SCAN_REQ</code>${localize(" after a scannable advertisement. The device replies with a ", "，设备回一个")} <code>SCAN_RSP</code>${localize(" carrying up to 31 more bytes. The name often arrives here, which explains why a device can appear unnamed at first.", "。这多出来的一包又能携带最多 31 字节——设备名称往往藏在 SCAN_RSP 里，这就是为什么有时先看到的是“匿名设备”。")}</p>
        </div>
        <div class="mini-grid">
          <div class="mini-card"><div class="mini-k">${localize("Advertisement", "广播包")}</div><div class="mini-v">ADV_IND</div><div class="mini-k" style="margin-top:6px">${localize("Connectable and scannable", "可连接 + 可扫描")}</div></div>
          <div class="mini-card"><div class="mini-k">${localize("Scan response", "扫描响应")}</div><div class="mini-v">SCAN_RSP</div><div class="mini-k" style="margin-top:6px">${localize("31 extra bytes", "额外 31 字节")}</div></div>
          <div class="mini-card"><div class="mini-k">${localize("Broadcast only", "仅广播")}</div><div class="mini-v">ADV_NONCONN_IND</div><div class="mini-k" style="margin-top:6px">${localize("Common for beacons", "点名信标常这样发")}</div></div>
          <div class="mini-card"><div class="mini-k">${localize("Directed advertising", "定向广播")}</div><div class="mini-v">ADV_DIRECT_IND</div><div class="mini-k" style="margin-top:6px">${localize("Fast reconnection", "快速重连用")}</div></div>
        </div>
        <div class="warnbox"><b>${localize("Common pitfall", "常见坑")}</b> ${localize("· A missing name on Android may mean it is in the scan response. Passive scans or early cached results can miss it.", "· 有些 Android 扫描结果里看不到设备名，多半是因为它放在 SCAN_RSP 中，而组件没有采用主动扫描，或者 SCAN_RSP 还没到就返回了缓存。")}</div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">SPEC / 04</span>
          <div><div class="block-title">${localize("Discovery speed and battery life", "广播间隔与功耗的取舍")}</div>
          <div class="block-sub">${localize("Advertising interval · Time between ADV_IND events", "Advertising Interval · ADV_IND 的重复周期")}</div></div>
        </div>
        <div class="block-body">
          <p>${localize("The interval ranges from ", "广播间隔从")} <strong>${localize("20 ms to 10.24 s", "20 ms 到 10.24 s")}</strong>${localize(" in 0.625 ms steps. Short intervals speed up discovery and consume more power. Devices often start at 20–100 ms and later switch to about 1 s.", "，步进 0.625 ms。越短越容易被发现、连接越快，但越费电。厂商常用 20–100 ms 做“快速可发现”，之后切到 1 s 左右“慢速维持”。")}</p>
        </div>
        <div class="calc"><b>${localize("Example", "算一笔账")}</b> ${localize("· At 100 ms with three channels, expect roughly 30 transmissions per second. Advertising can account for much of the power use of a coin-cell device.", "· 以 100 ms 间隔在三条信道各发一次计算，每秒约 30 次广播。对纽扣电池设备来说，广播往往是整机功耗最大的来源之一，所以广播间隔是产品定义里的关键参数。")}</div>
      </div>
    `,
    quizzes: [
      {
        tag: localize("CHECKPOINT · Advertising", "CHECKPOINT · 广播结构"),
        q: localize("How many bytes of AdvData fit in a legacy ADV_IND packet?", "传统（legacy）BLE 广播 PDU 中，AD 数据（AdvData）的最大长度是多少字节？"),
        opts: [localize("29 bytes", "29 字节"), localize("31 bytes", "31 字节"), localize("37 bytes", "37 字节"), localize("255 bytes", "255 字节")],
        answer: 1,
        explain: localize("ADV_IND allows 31 bytes of advertising data. Extended advertising supports more.", "ADV_IND 的广播地址与头部、CRC 之外，留给 AdvData 的是 31 字节。BLE 5 扩展广播可超过 31。")
      },
      {
        tag: localize("CHECKPOINT · Scanning", "CHECKPOINT · 扫描行为"),
        q: localize("Why does active scanning retrieve more data?", "为什么主动扫描能拿到更多信息？"),
        opts: [localize("It encrypts advertisements", "它会加密广播包"), localize("It requests SCAN_RSP with SCAN_REQ for up to 31 more bytes", "它会发送 SCAN_REQ 获取 SCAN_RSP，多出最多 31 字节"), localize("It forces a higher transmit power", "它会强制设备提高功率"), localize("It switches to the 2M PHY", "它会切换 2M PHY")],
        answer: 1,
        explain: localize("A scannable device can reply to SCAN_REQ with SCAN_RSP. This often contains the device name.", "主动扫描在收到可扫描广播后发送 SCAN_REQ，设备回 SCAN_RSP，多出来的载荷常用来放设备名称等。")
      },
      {
        tag: 'CHECKPOINT · AD Type',
        q: localize("AD Type <code>0xFF</code>  stands for which field?", "AD Type <code>0xFF</code> 表示什么？"),
        opts: [localize("Complete local name", "完整本地名称"), localize("Manufacturer data", "厂商自定义数据"), localize("128-bit service UUID", "128 位服务 UUID"), localize("Transmit power", "发射功率")],
        answer: 1,
        explain: localize("0xFF identifies manufacturer data. The first two bytes give the company ID. The manufacturer defines the rest.", "0xFF 是 Manufacturer Specific Data，前 2 字节是公司标识（Company ID），后面由厂商自定义。")
      }
    ],
    takeaway: [
      localize("A legacy advertisement carries up to 31 bytes of AD structures for discovery.", "BLE 广播就是一个最多 31 字节的 AD 结构列表，设备靠它被“看见”。"),
      localize("Each AD structure contains a length byte, a type byte and a value.", "AD 结构 = 1 字节长度 + 1 字节类型 + 值；多个结构首尾相接。"),
      localize("Active scanning can retrieve 31 extra bytes, often including the name.", "主动扫描用 SCAN_REQ/SCAN_RSP 多拿一份 31 字节，名称常藏在扫描响应里。"),
      localize("Short intervals speed up discovery but use more energy.", "广播间隔在“被发现速度”和“功耗”之间取舍，是产品设计参数。")
    ],
    nextHint: localize("Next, watch the scanner request a connection.", "广播只负责“看见”。下一章，扫描器发出连接请求，链路被真正建立。"),
    mount: mountBuilder
  });

  /* ───────────── lab ───────────── */
  function mountBuilder(root) {
    const nameIn = $('#adv-name', root);
    const mfrIn = $('#adv-mfr', root);
    const hexEl = $('#adv-hex', root);
    const parseEl = $('#adv-parse', root);
    const budgetEl = $('#adv-budget', root);
    const fillEl = $('#adv-fill', root);
    const missionEl = $('#adv-mission', root);
    if (!nameIn || !hexEl) return;

    const flags = { flags: true, uuid: true, name: true, mfr: true };
    let interacted = false;

    function asciiBytes(s) { return Array.from(s).map(c => c.charCodeAt(0) & 0xFF); }
    function hex(b) { return b.toString(16).toUpperCase().padStart(2, '0'); }

    function build() {
      const fields = [];
      if (flags.flags) fields.push({ type: 0x01, data: [0x06], cls: 'flags', label: 'Flags' });
      if (flags.uuid) fields.push({ type: 0x06, data: [0x0F, 0x18, 0x0A, 0x18, 0x0D, 0x18, 0x01, 0x18, 0x02, 0x18, 0x03, 0x18, 0x04, 0x18, 0x05, 0x18], cls: 'uuid', label: '128-bit UUID' });
      if (flags.name) fields.push({ type: 0x09, data: asciiBytes(nameIn.value || ''), cls: 'name', label: 'Local Name' });
      if (flags.mfr) fields.push({ type: 0xFF, data: [0x1A, 0x00].concat(asciiBytes(mfrIn.value || '')), cls: 'mfr', label: 'Manufacturer' });

      let total = 0;
      fields.forEach(f => { f.len = f.data.length + 2; total += f.len; });
      return { fields, total };
    }

    function render() {
      const { fields, total } = build();
      const over = total > MAX;
      let all = [];
      parseEl.innerHTML = '';
      hexEl.innerHTML = '';

      fields.forEach(f => {
        all.push(f.len - 1);
        hexEl.innerHTML += `<span class="hb ${f.cls}">${hex(f.len - 1)} ${hex(f.type)} ${f.data.map(hex).join(' ')}</span>`;
        parseEl.innerHTML += `<div class="ad-item">
          <span class="ad-len">len ${f.len}</span>
          <span class="ad-type">0x${hex(f.type)}</span>
          <span class="ad-val">${f.label} · ${f.data.map(hex).join(' ')}</span>
        </div>`;
      });

      budgetEl.textContent = total + ' / ' + MAX + ' B';
      budgetEl.className = 'budget-num' + (over ? ' over' : '');
      fillEl.style.width = Math.min(total / MAX * 100, 100) + '%';
      fillEl.className = 'budget-fill' + (over ? ' over' : '');

      if (over) {
        missionEl.innerHTML = `<span class="mission-todo">${localize("× Over by ", "× 超预算")} ${total - MAX} ${localize(" bytes. Shorten the name or manufacturer data to avoid truncation or rejection.", "字节——真实设备会截断或干脆发不出去。缩短名称或厂商数据。")}</span>`;
      } else if (total >= 30) {
        missionEl.innerHTML = localize("<span class=\"mission-ok\">✓ All 31 bytes used · Packet pro</span>", "<span class=\"mission-ok\">✓ 正好塞满 31 字节 · 打包大师</span>");
        if (!Q.state.done._advPack) { Q.state.done._advPack = Date.now(); save(); Q.unlockBadge('ch3_done'); }
      } else {
        missionEl.innerHTML = `<span class="mission-todo">${localize("Space left · ", "还可塞")} ${MAX - total} ${localize(" bytes. Try making the name longer to fill the payload.", "字节。试试把名称加长到刚好 31 字节。")}</span>`;
      }

      if (interacted) markProgress(over, total);
    }

    function save() { try { localStorage.setItem('btlab_v1', JSON.stringify(Q.state)); } catch (e) {} }

    function markProgress(over, total) {
      if (over) return;
      if (total >= 24) {
        if (Q.complete('adv')) Q.toast(localize("Lab complete · Advertising", "实验记录完成 · 广播组装"), { icon: '📢' });
      }
    }

    function refresh() { render(); }

    nameIn.addEventListener('input', () => { interacted = true; refresh(); });
    mfrIn.addEventListener('input', () => { interacted = true; refresh(); });

    $$('.chk', root).forEach(chk => {
      const key = chk.id.replace('chk-', '');
      chk.addEventListener('click', () => {
        flags[key] = !flags[key];
        chk.classList.toggle('on', flags[key]);
        interacted = true;
        Q.sfx.click();
        refresh();
      });
    });

    refresh();
    const disposeFrame = mountFrame(root);
    return () => { if (disposeFrame) disposeFrame(); };
  }

  /* ───────────── 空口帧结构 ───────────── */
  const FRAME = [
    { key: 'pre',   label: 'Preamble', bytes: 1,  cls: '#8e8778', desc: localize("Preamble · One byte of alternating bits synchronizes the receiver.", "前导码：01010101 交替比特，让接收机把时钟对齐。1 个字节。") },
    { key: 'aa',    label: 'AccessAddr', bytes: 4, cls: '#6f8fa8', desc: localize("Access address · 0x8E89BED6 identifies advertising packets.", "接入地址：广播固定为 0x8E89BED6，接收机用它判断“这确实是一帧 BLE 广播”。") },
    { key: 'hdr',   label: 'Header',    bytes: 2, cls: '#1f7a8c', desc: localize("Header · Contains a four-bit PDU type, length and address type flags.", "头部：包含 4 位 PDU 类型（ADV_IND / SCAN_REQ …）、长度字段和地址类型位。") },
    { key: 'addr',  label: 'AdvA',      bytes: 6, cls: '#3f8f7a', desc: localize("AdvA · A 6-byte advertiser address. Private addresses can rotate to protect privacy.", "广播方地址：6 字节 MAC。若使用随机地址，会在每次重连前变化以保护隐私。") },
    { key: 'data',  label: 'AdvData',   bytes: 31, cls: '#a9761f', mine: true, desc: localize("AdvData · Up to 31 bytes of length, type and value structures.", "广播数据：唯一由你决定内容的 31 字节，里面是长度+类型+值的 AD 结构列表。") },
    { key: 'crc',   label: 'CRC',       bytes: 3, cls: '#b04a3f', desc: localize("CRC · The receiver discards frames that fail the 3-byte CRC check.", "校验码：3 字节 CRC24，收端验算失败就整帧丢弃。") }
  ];

  function mountFrame(root) {
    const cv = $('#cv-frame', root);
    if (!cv) return;
    const title = $('#fr-title', root);
    const body = $('#fr-body', root);
    const task = $('#fr-task', root);
    let hover = -1, seen = {};

    const lab = Q.canvas(cv, { height: 238, draw: (ctx,w,h,t)=>draw(ctx,w,h,t) });

    function segX(w) {
      const pad = 16;
      const total = 47;
      const x0 = pad, innerW = w - pad * 2;
      let acc = 0;
      return FRAME.map(f => {
        const seg = { ...f, x: x0 + acc / total * innerW, w: f.bytes / total * innerW };
        acc += f.bytes;
        return seg;
      });
    }

    function draw(ctx, w, h) {
      const segs = segX(w);
      const top = 56, bh = 56;

      D.text(ctx, localize("ADV_IND on air · 47 bytes", "空口上的一帧 ADV_IND · 47 字节"), 16, 26, { size: 14, color: '#77848f', weight: 600 });
      D.text(ctx, localize("47 B total · 31 B available ≈ 66%", "共 47 B · 你能填的 31 B ≈ 66%"), w - 16, 26, { size: 14, color: '#a9761f', align: 'right', weight: 600 });

      segs.forEach((s, i) => {
        const on = i === hover;
        ctx.save();
        D.rr(ctx, s.x + 1, top, s.w - 2, bh, 5);
        ctx.fillStyle = D.withAlpha(s.cls, on ? 0.95 : (s.mine ? 0.3 : 0.16));
        ctx.fill();
        ctx.strokeStyle = D.withAlpha(s.cls, on ? 1 : 0.45);
        ctx.lineWidth = on ? 2 : 1;
        ctx.stroke();
        ctx.restore();

        const cx = s.x + s.w / 2;
        const narrow = i >= 0 && i <= 3 && s.w < 74;
        if (!narrow) {
          D.text(ctx, s.label, cx, top + 22, { size: s.w < 78 ? 11.5 : 13, align: 'center', weight: 700, color: on ? '#fff' : s.cls });
          D.text(ctx, s.bytes + 'B', cx, top + 42, { size: 12, align: 'center', color: on ? '#fff' : '#3b4653' });
        } else {
          D.text(ctx, String(i + 1), cx, top + 20, { size: 13, align: 'center', weight: 700, color: on ? '#fff' : s.cls });
          D.text(ctx, s.bytes + 'B', cx, top + 38, { size: 11.5, align: 'center', color: on ? '#fff' : '#3b4653' });
        }
      });

      // 窄段：①②③ 图例统一排在条形下方一行，避免互相压字
      const legend = segs.map((s, i) => ({ s, i })).filter(o => o.i <= 3 && o.s.w < 74);
      if (legend.length) {
        const ly = top + bh + 24;
        ctx.save();
        ctx.strokeStyle = 'rgba(29,39,51,.14)';
        ctx.beginPath(); ctx.moveTo(16, ly - 13); ctx.lineTo(w - 16, ly - 13); ctx.stroke();
        ctx.restore();
        let cursor = 16;
        legend.forEach(({ s, i }) => {
          const on = i === hover;
          const txt = `${i + 1} ${s.label} · ${s.bytes}B`;
          ctx.save();
          ctx.font = `600 12.5px Inter, -apple-system, 'PingFang SC', sans-serif`;
          const tw = ctx.measureText(txt).width;
          ctx.restore();
          D.text(ctx, txt, cursor, ly, { size: 12.5, color: on ? '#fff' : s.cls, weight: 600, align: 'left' });
          cursor += tw + 20;
        });
      }

      // 你拥有区间标注
      const mine = segs[4];
      const yb = top + bh + 52;
      ctx.save();
      ctx.strokeStyle = D.withAlpha('#a9761f', .55);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(mine.x + 2, yb); ctx.lineTo(mine.x + mine.w - 2, yb); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(mine.x + 2, yb - 4); ctx.lineTo(mine.x + 2, yb + 4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(mine.x + mine.w - 2, yb - 4); ctx.lineTo(mine.x + mine.w - 2, yb + 4); ctx.stroke();
      ctx.restore();
      D.text(ctx, localize("← Your 31 bytes →", "← 你的 31 字节 →"), mine.x + mine.w / 2, yb + 18, { size: 13, align: 'center', color: '#a9761f', weight: 700 });

      D.text(ctx, localize("The other 16 bytes carry protocol overhead.", "其余 16 字节是协议开销，你改不了"), 16, h - 14, { size: 13, color: '#98a0a8' });
    }

    function pick(i) {
      hover = i;
      const s = FRAME[i];
      title.textContent = `${s.label} · ${s.bytes} ${localize(" bytes", "字节")}${s.mine ? localize(" (custom data)", "（唯一可自定义）") : ''}`;
      body.innerHTML = s.desc;
      seen[i] = true;
      Q.sfx.click();
      const n = Object.keys(seen).length;
      task.innerHTML = n >= FRAME.length
        ? localize("<span class=\"mission-ok\">✓ All six fields explored</span>", "<span class=\"mission-ok\">✓ 整帧 6 个字段都看过了</span>")
        : `${localize("Viewed ", "已看")} ${n} / ${FRAME.length} ${localize(" fields · Select a segment", "个字段 · 点画布上任意段")}`;
      if (n >= FRAME.length && Q.complete('adv')) Q.toast(localize("Lab complete · Frame layout", "实验记录完成 · 帧结构"), { icon: '📦' });
    }

    cv.addEventListener('pointermove', e => {
      const rect = cv.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const segs = segX(lab.w);
      const i = segs.findIndex(s => x >= s.x && x <= s.x + s.w);
      hover = i;
      cv.style.cursor = i >= 0 ? 'pointer' : 'default';
    });
    cv.addEventListener('pointerleave', () => { hover = -1; });
    cv.addEventListener('click', e => {
      const rect = cv.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const segs = segX(lab.w);
      const i = segs.findIndex(s => x >= s.x && x <= s.x + s.w);
      if (i >= 0) pick(i);
    });

    pick(4);
    return () => lab.dispose();
  }
})();
