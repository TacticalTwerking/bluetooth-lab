/* ═══════════════════════════════════════════════════════════════
   Chapter 6 — GATT / ATT
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const Q = window.BTQuest;
  const localize = Q.localize;
  const $ = Q.$, $$ = Q.$$;

  /* 模拟的 GATT 数据库（一台虚构的“心率 + 电池 + 设备信息”设备） */
  const DB = [
    {
      name: 'Generic Access', uuid: '0x1800', open: true, ch: [
        { name: 'Device Name', uuid: '0x2A00', props: ['r'], val: 'BT Lab Band', vlen: 11 },
        { name: 'Appearance', uuid: '0x2A01', props: ['r'], val: '0x0180 (Wrist-worn)', vlen: 2 }
      ]
    },
    {
      name: 'Generic Attribute', uuid: '0x1801', ch: [
        { name: 'Service Changed', uuid: '0x2A05', props: ['i'], val: '(indicate only)', vlen: 4 }
      ]
    },
    {
      name: 'Device Information', uuid: '0x180A', ch: [
        { name: 'Manufacturer Name', uuid: '0x2A29', props: ['r'], val: 'ACME Health', vlen: 11 },
        { name: 'Model Number', uuid: '0x2A24', props: ['r'], val: 'BTL-1', vlen: 5 },
        { name: 'Firmware Revision', uuid: '0x2A26', props: ['r'], val: '1.4.2', vlen: 5 }
      ]
    },
    {
      name: 'Battery Service', uuid: '0x180F', ch: [
        { name: 'Battery Level', uuid: '0x2A19', props: ['r', 'n'], val: '87%', vlen: 1, notify: true }
      ]
    },
    {
      name: 'Heart Rate', uuid: '0x180D', ch: [
        { name: 'Heart Rate Measurement', uuid: '0x2A37', props: ['n'], val: '72 bpm', vlen: 2, notify: true },
        { name: 'Body Sensor Location', uuid: '0x2A38', props: ['r'], val: 'Wrist (2)', vlen: 1 },
        { name: 'Heart Rate Control Point', uuid: '0x2A39', props: ['w'], val: '(write)', vlen: 1 }
      ]
    },
    {
      name: 'Custom Sensor', uuid: '0xA1B2C3D4-…', ch: [
        { name: 'Data Stream', uuid: '0xA1B2C3D5-…', props: ['r', 'w', 'n'], val: '0x01 0x1E', vlen: 2, notify: true }
      ]
    }
  ];

  const st = { mtu: 23, open: {}, logs: [] };

  window.BTQuest.register({
    id: 'gatt',
    num: '06',
    nav: 'GATT / ATT',
    navEn: 'GATT · ATTRIBUTE PROTOCOL',
    kicker: localize("CHAPTER 06 · Data model", "CHAPTER 06 · 数据模型"),
    title: localize("Inside the attribute database", "属性的数据库"),
    titleEn: 'GATT · THE ATTRIBUTE DATABASE',
    accent: '#1f7a8c',
    accent2: '#a9761f',
    xp: 90,
    goal: localize("Read and write a value, subscribe to notifications and raise the MTU.", "完成一次 Read、一次 Write、订阅一次 Notify，并把 MTU 拉高。"),
    lead: localize("A connected device exposes an  <em>attribute database</em>. Services group related capabilities. Characteristics hold values. GATT defines the structure and ATT defines the operations.<em>Read, Write, Notify</em> cover the basics.", "连上设备之后，你面对的是一张 <em>属性数据库</em>。每个 Service 是一组能力，每个 Characteristic 是一个可读写的值。GATT 定义这张表长什么样，ATT 定义你用哪些指令去操作它。<em>Read、Write、Notify</em>，就是全部。"),
    content: () => `
      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">SPEC / 01</span>
          <div><div class="block-title">Service → Characteristic → Descriptor</div>
          <div class="block-sub">${localize("Three levels of information", "三层结构，逐层容纳信息")}</div></div>
        </div>
        <div class="block-body">
          <p><strong>Service</strong> ${localize(" groups related features such as battery or heart rate data.", "是一组相关功能的集合（电池、心率）。")}<strong>Characteristic</strong> ${localize(" holds a typed value with ", "是其中一个有类型的值，带一组")} <em>${localize("properties", "属性（Properties）")}</em> ${localize(" that allow reads, writes, notifications or indications.", "告诉你能对它做什么：Read、Write、Notify、Indicate。")}<strong>Descriptor</strong> ${localize(" describes a characteristic. The Client Characteristic Configuration Descriptor (CCCD) controls notifications and indications.", "是描述该特征的元数据，最常用的是 CCCD（Client Characteristic Configuration Descriptor），它决定要不要开启 Notify。")}</p>
        </div>
        <div class="flow-line">
          <span class="flow-chip hot">Service 0x180D</span><span class="flow-arrow">›</span>
          <span class="flow-chip">Characteristic 0x2A37</span><span class="flow-arrow">›</span>
          <span class="flow-chip">Value</span><span class="flow-arrow">+</span>
          <span class="flow-chip">CCCD 0x2902</span><span class="flow-arrow">+</span>
          <span class="flow-chip">User Description 0x2901</span>
        </div>
        <div class="infobox"><b>Handle</b> ${localize("· Each attribute has a 16-bit ", "· 每个属性在数据库里都有一个 16 位")} <em>Handle</em>${localize(" that ATT uses to locate it. Service declarations, characteristic declarations and values each have a handle.", "，ATT 操作全靠它定位。Service 和 Characteristic 声明本身也是属性，所以你会看到 Service Declaration、Characteristic Declaration、Characteristic Value 依次占据连续的 Handle。")}</div>
      </div>

      <div class="block reveal">
        <div class="lab">
          <div class="lab-head"><span class="lab-tag">LAB 06</span><span class="lab-title">${localize("Explore the GATT database", "GATT 浏览器 · 读、写、订阅")}</span><span class="lab-hint">${localize("Expand a service and try its controls", "点服务展开；点按钮操作特征")}</span></div>
          <div class="lab-body">
            <div class="gatt-toolbar">
              <span class="gt-title">ATTRIBUTE DATABASE</span>
              <div class="mtu-wrap">MTU <input type="range" id="s-mtu" min="23" max="247" value="23" step="1"><span id="v-mtu">23 B</span></div>
            </div>
            <div class="gatt-pane" id="gatt-tree"></div>
            <div class="readout" id="gatt-readout"></div>
            <div class="mission-line" id="gatt-mission"></div>
            <div class="packet-log" id="gatt-log"></div>
            <div class="gatt-tl-wrap">
              <div class="gatt-tl-head">
                <span>${localize("Heart rate notifications · 0x2A37", "心跳通知流 · 0x2A37")}</span>
                <span style="display:flex;align-items:center;gap:10px">
                  <input type="range" id="gatt-tl-rate" min="200" max="1500" value="800" step="50" title="${localize("Notification interval", "通知间隔")}">
                  <button class="btn tiny ghost" id="gatt-tl-toggle">${localize("Subscribe", "订阅 Notify")}</button>
                </span>
              </div>
              <div class="gatt-timeline" id="gatt-timeline"></div>
            </div>
            <div class="gatt-dice">
              <div class="gd-head">
                <span class="gd-title">${localize("Decode a random value", "随机来一发 Byte")}</span>
                <span class="gd-sub">${localize("What do the raw bytes mean?", "每个特征值的原始字节长什么样")}</span>
              </div>
              <div class="gd-body" id="gd-body">
                <div class="gd-hint">${localize("Roll the dice to read a random characteristic.", "点“掷骰子”，从数据库里随机读一个特征值")}</div>
              </div>
              <button class="btn tiny ghost" id="gd-roll">${localize("🎲 Roll", "🎲 掷骰子")}</button>
            </div>
          </div>
        </div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">CORE / 02</span>
          <div><div class="block-title">${localize("Six common ATT operations", "ATT 操作：六条指令走天下")}</div>
          <div class="block-sub">Read / Write / Notify / Indicate / Discover / Error</div></div>
        </div>
        <div class="pkt-table" style="display:table;width:100%">
          <table class="pkt-table">
            <tr><td>Read</td><td>${localize("Read Request → Read Response, limited by MTU", "Read Request → Read Response，长度受 MTU 限制")}</td></tr>
            <tr><td>Write</td><td>${localize("Write Request expects a reply. Write Command skips the reply.", "Write Request（要回包）/ Write Command（不回包，更快）")}</td></tr>
            <tr><td>Notify</td><td>${localize("The server sends a value without ATT confirmation.", "Server 主动推送，**不需要** Client 确认")}</td></tr>
            <tr><td>Indicate</td><td>${localize("The client must confirm receipt, adding a round trip.", "Server 推送，但 **Client 必须确认**，更可靠也更慢")}</td></tr>
            <tr><td>Discover</td><td>${localize("Discover primary services and characteristics after connecting", "Discover All Primary Services / Characteristics，连上后第一件事")}</td></tr>
            <tr><td>Error</td><td>${localize("Error Response includes a code such as 0x06 (Request Not Supported).", "Error Response，带上错误码（如 0x06 = Request Not Supported）")}</td></tr>
          </table>
        </div>
        <div class="warnbox"><b>${localize("Notifications and polling", "Notify ≠ 轮询")}</b> ${localize("· For heart rate updates, write 0x0001 to the CCCD. The server then pushes new values. Repeated reads can waste energy.", "· 很多人以为读心率要不停 Read。正确做法是订阅 Notify：写 CCCD 为 0x0001，之后 Server 每次有新值就推给你。轮询是 BLE 最耗电的反模式之一。")}</div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">SPEC / 03</span>
          <div><div class="block-title">${localize("How much fits in one operation?", "MTU：每一次读写最多能搬多少")}</div>
          <div class="block-sub">${localize("Default ATT_MTU 23 · Maximum 517", "ATT_MTU 默认 23，BLE 5 最高 517")}</div></div>
        </div>
        <div class="block-body">
          <p>${localize("The default ATT MTU is ", "ATT 的默认 MTU 是")} <strong>${localize("23 bytes", "23 字节")}</strong>${localize(". A notification uses three bytes of overhead and leaves 20 for data. With ", "（其中 ATT 头占 3 字节，可用载荷 20 字节）。通过")} <code>ATT_EXCHANGE_MTU_REQ/RSP</code> ${localize(", peers can negotiate up to 517 bytes, subject to their capabilities.", "可以协商到最多 517 字节（实际受链路层 PDU 与 L2CAP 长度限制）。")}</p>
          <p style="margin-top:10px">${localize("A larger MTU reduces relative overhead but requires more memory.", "MTU 越大，单次读写搬运的有效数据越多、开销比例越低，但内存占用也更高。很多设备停在 23，白白浪费了吞吐。")}</p>
        </div>
        <div class="calc"><b>${localize("Drag the MTU slider", "拖一下上面的 MTU 滑块")}</b> ${localize("· Watch the notification payload limit. An MTU of 23 gives ", "· 看下方读到的载荷上限随之变化。23 B 的 MTU 意味着每次 Read 只有")} <b>20 B</b> ${localize(" of data. At 247 it reaches ", "有效载荷；247 B 时则有")} <b>244 B</b>${localize('.', '。')}</div>
        <div class="formula">${localize("Notification MTU = 3 header bytes + payload → 23 B leaves 20 B", "ATT_MTU = 3（ATT 头）+ 有效载荷  →  默认 23 B ⇒ 20 B")}</div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">CORE / 04</span>
          <div><div class="block-title">${localize("16-bit and 128-bit UUIDs", "UUID：16 位与 128 位")}</div>
          <div class="block-sub">${localize("Standard and custom services", "标准服务 vs 厂商自定义")}</div></div>
        </div>
        <div class="block-body">
          <p>${localize("Many standard services use ", "标准服务与特征是")} <strong>${localize("16-bit UUIDs", "16 位 UUID")}</strong>${localize(" assigned by the Bluetooth SIG, such as 0x180D for heart rate. Custom services use ", "（如心率 0x180D），它们都由蓝牙 SIG 分配。厂商自定义的则是")} <strong>${localize("128-bit UUIDs", "128 位 UUID")}</strong>${localize(" such as ", "，形如")} <code>xxxxxxxx-0000-1000-8000-00805F9B34FB</code> ${localize(" to identify them uniquely.", "派生形式，保证全球唯一。")}</p>
        </div>
        <div class="infobox"><b>${localize("Conversion", "换算技巧")}</b> ${localize("· Expand a 16-bit UUID using the Bluetooth base UUID, ", "· 任何 16 位 UUID 都能展开成 128 位：")}<code>0000XXXX-0000-1000-8000-00805F9B34FB</code>${localize(". For heart rate measurement (0x2A37) the full UUID is ", "。所以 0x2A37 的心率特征完整 UUID 是")} <code>00002A37-0000-1000-8000-00805F9B34FB</code>${localize('.', '。')}</div>
      </div>
    `,
    quizzes: [
      {
        tag: localize("CHECKPOINT · GATT structure", "CHECKPOINT · GATT 结构"),
        q: localize("What does the CCCD (0x2902) control?", "一个 Characteristic 的 CCCD（0x2902）是用来做什么的？"),
        opts: [localize("Device name storage", "存储设备名称"), localize("Notifications and indications", "决定是否开启 Notify / Indicate"), localize("Battery level", "表示电池电量"), localize("Service UUID storage", "存放服务 UUID")],
        answer: 1,
        explain: localize("Write 0x0001 for notifications or 0x0002 for indications to the client configuration descriptor.", "CCCD 是客户端配置描述符，写入 0x0001 开启 Notify、0x0002 开启 Indicate。")
      },
      {
        tag: localize("CHECKPOINT · ATT operations", "CHECKPOINT · ATT 操作"),
        q: localize("How do notifications and indications differ?", "Notify 与 Indicate 的核心区别是？"),
        opts: [
          localize("Notifications use 2M and indications use 1M", "Notify 用 2M PHY，Indicate 用 1M PHY"),
          localize("Indications require client confirmation. Notifications do not.", "Indicate 需要客户端确认，Notify 不需要"),
          localize("Notifications only read and indications only write", "Notify 只能读，Indicate 只能写"),
          localize("They are identical", "两者完全一样")
        ],
        answer: 1,
        explain: localize("Indications require an ATT confirmation from the client. This adds a round trip.", "Indicate 要求 Client 回 Confirmation，可靠性更高但更慢；Notify 不需要确认。")
      },
      {
        tag: 'CHECKPOINT · MTU',
        q: localize("With the default ATT MTU of 23, how many bytes of value fit in a notification?", "ATT 默认 MTU 为 23 字节时，一次 Read 的有效载荷最多多少？"),
        opts: [localize("23 bytes", "23 字节"), localize("20 bytes", "20 字节"), localize("16 bytes", "16 字节"), localize("244 bytes", "244 字节")],
        answer: 1,
        explain: localize("A notification uses three bytes for the opcode and handle, leaving 23 − 3 = 20 bytes.", "ATT 头占 3 字节，23 − 3 = 20 字节有效载荷。")
      }
    ],
    takeaway: [
      localize("GATT organizes services, characteristics and descriptors. Handles identify attributes.", "GATT = Service → Characteristic → Descriptor 的属性数据库，用 Handle 定位。"),
      localize("Properties determine which operations a characteristic supports.", "属性（Properties）决定能读、写、Notify 还是 Indicate。"),
      localize("Use the CCCD (0x2902) to subscribe to notifications.", "订阅数据用 CCCD（0x2902）开 Notify，别轮询。"),
      localize("ATT MTU starts at 23 bytes and can reach 517 bytes.", "ATT 默认 MTU 23 B（载荷 20 B），可协商到 517 B。")
    ],
    nextHint: localize("Next, explore how pairing and encryption protect the data.", "数据能读了。但它安全吗？下一章我们走一遍配对与加密。"),
    mount: mountGatt
  });

  /* ───────────── lab ───────────── */
  function mountGatt(root) {
    const tree = $('#gatt-tree', root);
    const readout = $('#gatt-readout', root);
    const mission = $('#gatt-mission', root);
    const sMtu = $('#s-mtu', root);
    const vMtu = $('#v-mtu', root);
    const logEl = $('#gatt-log', root);
    if (!tree) return;

    let readCount = 0, writeCount = 0, notifyOn = false;

    function log(msg, cls) {
      Q.log(logEl, msg, cls);
    }

    function payload() { return st.mtu - 3; }

    function renderTree() {
      tree.innerHTML = DB.map((svc, si) => {
        const open = st.open[si] !== false;
        return `<div class="svc-block ${open ? 'open' : ''}" data-si="${si}">
          <div class="svc-head">
            <span class="sh-arrow">▶</span>
            <span class="sh-name">${svc.name}</span>
            <span class="sh-uuid">${svc.uuid}</span>
          </div>
          <div class="svc-body">
            ${svc.ch.map((c, ci) => `
              <div class="ch-row" data-si="${si}" data-ci="${ci}">
                <div>
                  <div class="cr-name">${c.name} <span style="color:var(--dim)">${c.uuid}</span></div>
                  <div class="cr-meta">${c.props.map(p => `<span class="prop ${p}">${propName(p)}</span>`).join('')} vlen=${c.vlen} B</div>
                </div>
                <div class="cr-acts">
                  ${c.props.indexOf('r') !== -1 ? `<button class="btn tiny ghost" data-act="read" data-si="${si}" data-ci="${ci}">Read</button>` : ''}
                  ${c.props.indexOf('w') !== -1 ? `<button class="btn tiny ghost" data-act="write" data-si="${si}" data-ci="${ci}">Write</button>` : ''}
                  ${c.props.indexOf('n') !== -1 ? `<button class="btn tiny ghost" data-act="notify" data-si="${si}" data-ci="${ci}">Notify</button>` : ''}
                  ${c.props.indexOf('i') !== -1 ? `<button class="btn tiny ghost" data-act="indicate" data-si="${si}" data-ci="${ci}">Indicate</button>` : ''}
                </div>
                <div class="cr-val"></div>
              </div>`).join('')}
          </div>
        </div>`;
      }).join('');

      $$('.svc-head', tree).forEach(h => {
        h.addEventListener('click', () => {
          const block = h.parentElement;
          block.classList.toggle('open');
          st.open[+block.dataset.si] = block.classList.contains('open');
          Q.sfx.click();
        });
      });
      $$('[data-act]', tree).forEach(b => {
        b.addEventListener('click', e => {
          e.stopPropagation();
          const si = +b.dataset.si, ci = +b.dataset.ci, act = b.dataset.act;
          doAct(si, ci, act, b);
        });
      });
    }

    function propName(p) {
      return { r: 'READ', w: 'WRITE', n: 'NOTIFY', i: 'INDICATE' }[p] || p;
    }

    function doAct(si, ci, act, btn) {
      const c = DB[si].ch[ci];
      const row = btn.closest('.ch-row');
      const valEl = $('.cr-val', row);
      const mtu = st.mtu;
      const name = c.name;

      if (act === 'read') {
        const fits = c.vlen <= payload();
        const val = fits ? c.val : c.val.slice(0, payload()) + '…';
        valEl.textContent = `→ ${val}  (${Math.min(c.vlen, payload())}/${payload()} B)`;
        valEl.style.display = 'block';
        row.classList.add('read');
        log(`ATT Read Req → ${name} · ${fits ? 'OK' : 'TRUNCATED'} · ${payload()} ${localize("B available", "B 可用")}`, fits ? 'ok' : 'warn');
        Q.sfx.scan();
        readCount++;
      } else if (act === 'write') {
        const sample = '0x' + Array.from({ length: Math.min(c.vlen, payload()) }, (_, i) => (0x30 + i).toString(16).toUpperCase()).join(' ');
        valEl.textContent = `← Wrote ${sample}  (${Math.min(c.vlen, payload())} B)`;
        valEl.style.display = 'block';
        row.classList.add('read');
        log(`ATT Write Req → ${name} · ${Math.min(c.vlen, payload())} B (MTU ${mtu})`, 'info');
        Q.sfx.click();
        writeCount++;
      } else if (act === 'notify') {
        const on = !notifyOn;
        notifyOn = on;
        log(`Write CCCD(${name}) = ${on ? '0x0001 ON' : '0x0000 OFF'}`, on ? 'ok' : 'warn');
        valEl.textContent = `CCCD = ${on ? localize("0x0001 (Notify on)", "0x0001 (Notify 开启)") : localize("0x0000 (off)", "0x0000 (关闭)")}`;
        valEl.style.display = 'block';
        if (on) {
          Q.sfx.connect();
          log(`← Notification: ${name} = ${c.val}`, 'ok');
          valEl.textContent = `← Notify: ${c.val}`;
        }
        Q.unlockBadge('gatt_read');
      } else if (act === 'indicate') {
        log(`← Indication: ${name} ${localize("(confirmation required) → ATT Confirmation", "(需确认) → ATT Confirmation")}`, 'info');
        Q.sfx.scan();
        valEl.textContent = `${localize("← Indication confirmed", "← Indicate → 已确认")}`;
        valEl.style.display = 'block';
      }
      updateReadout();
    }

    function updateReadout() {
      const p = payload();
      readout.innerHTML = `
        <span class="chip">ATT MTU <b>${st.mtu} B</b></span>
        <span class="chip ${p >= 244 ? 'good' : p >= 100 ? 'warn' : ''}">${localize("Payload", "有效载荷")} <b>${p} B</b></span>
        <span class="chip">Read <b>${readCount}</b></span>
        <span class="chip">Write <b>${writeCount}</b></span>
        <span class="chip ${notifyOn ? 'good' : ''}">Notify <b>${notifyOn ? localize("Subscribed", "已订阅") : localize("Unsubscribed", "未订阅")}</b></span>`;

      if (st.mtu >= 247) {
        mission.innerHTML = localize("<span class=\"mission-ok\">✓ MTU at 247 · Packet pro</span>", "<span class=\"mission-ok\">✓ MTU 拉满 247 · 打包大师</span>");
      } else if (st.mtu < 100) {
        mission.innerHTML = localize("<span class=\"mission-todo\">The default MTU is 23 bytes. Try increasing it. Both devices must support the new value.</span>", "<span class=\"mission-todo\">默认 MTU 只有 23 B。试着把它拉高——真实设备需要双方都支持。</span>");
      } else {
        mission.innerHTML = `MTU ${st.mtu} ${localize("B · Each notification carries up to ", "B：每次读写可搬")} ${p} ${localize("B of data.", "B 有效数据。")}`;
      }

      if (st.mtu >= 247) Q.unlockBadge('mtu_full');
      if (readCount >= 2 && notifyOn) {
        if (Q.complete('gatt')) Q.toast(localize("Lab complete · GATT browser", "实验记录完成 · GATT 浏览器"), { icon: '🗂️' });
      }
    }

    sMtu.addEventListener('input', () => {
      st.mtu = +sMtu.value;
      vMtu.textContent = st.mtu + ' B';
      Q.sfx.tick();
      log(`ATT_EXCHANGE_MTU_REQ/RSP → ${st.mtu} ${localize("B (payload ", "B（有效载荷")} ${payload()} ${localize("B)", "B）")}`, 'info');
      updateReadout();
    });

    renderTree();
    updateReadout();
    log(localize("GATT database ready · 6 services", "GATT 数据库已挂载：6 个服务"), 'info');
    const disposeTimeline = mountTimeline(root);
    mountDice(root);
    return () => { if (disposeTimeline) disposeTimeline(); };
  }

  /* ───────────── 随机字节骰子 ───────────── */
  function mountDice(root) {
    const btn = $('#gd-roll', root);
    const body = $('#gd-body', root);
    if (!btn || !body) return null;
    let rolls = 0;

    const SAMPLE = [
      { name: 'Device Name 0x2A00', bytes: 'BT Lab Band', kind: 'utf8', tip: localize("String encoded as UTF-8", "字符串直接按 UTF-8 编码传输") },
      { name: 'Battery Level 0x2A19', bytes: '57', kind: 'u8', tip: localize("Unsigned byte · 0x57 = 87%", "1 字节无符号整数，0x57 = 87%") },
      { name: 'Heart Rate 0x2A37', bytes: '00 48', kind: 'hr', tip: localize("Byte 1 contains flags. Byte 2 is 0x48 = 72 bpm.", "第 1 字节是 flag，第 2 字节 0x48 = 72 bpm") },
      { name: 'Body Sensor Location 0x2A38', bytes: '02', kind: 'enum', tip: localize("Location · 0 other / 1 chest / 2 wrist / 3 finger", "枚举值：0 其他 / 1 胸 / 2 腕 / 3 指") },
      { name: 'Firmware Rev 0x2A26', bytes: '31 2E 34 2E 32', kind: 'ascii', tip: localize("ASCII version 1.4.2", "ASCII 字符串 \"1.4.2\"") },
      { name: 'Appearance 0x2A01', bytes: '80 01', kind: 'u16', tip: localize("16-bit little endian · 0x0180 = generic watch", "16 位小端：0x0180 = 腕戴手表") }
    ];

    function render() {
      const s = SAMPLE[Math.floor(Math.random() * SAMPLE.length)];
      const hexBytes = s.bytes.split(' ');
      const cells = hexBytes.map(b => {
        if (/^[0-9A-Fa-f]{2}$/.test(b)) return `<span class="gd-byte">${b}</span>`;
        // 字符串拆成字节
        return Array.from(b).map(c => `<span class="gd-byte">${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}</span>`).join('');
      }).join('');
      const ascii = s.kind === 'utf8' || s.kind === 'ascii'
        ? `<div class="gd-ascii">“${s.bytes}”</div>` : '';
      body.innerHTML = `
        <div class="gd-name">${s.name}</div>
        <div class="gd-bytes">${cells}</div>
        ${ascii}
        <div class="gd-tip">${s.tip}</div>`;
      rolls++;
      Q.sfx.tick();
      if (rolls >= 5 && Q.complete('gatt')) Q.toast(localize("Lab complete · Decoding bytes", "实验记录完成 · 字节解读"), { icon: '🎲' });
    }

    btn.addEventListener('click', render);
    return null;
  }

  /* ───────────── notification timeline ───────────── */
  function mountTimeline(root) {
    const host = $('#gatt-timeline', root);
    const toggle = $('#gatt-tl-toggle', root);
    const rateIn = $('#gatt-tl-rate', root);
    if (!host) return null;

    let running = false, timer = null, count = 0, hr = 72;

    function emit() {
      count++;
      hr = Q.clamp(hr + Math.round(Q.rand(-4, 4)), 48, 140);
      const rr = Math.round(Q.rand(700, 1100));
      const row = document.createElement('div');
      row.className = 'tl-row';
      row.innerHTML = `<span class="tl-t">+${(count * (1000 / (+rateIn.value))).toFixed(0)} ms</span>
        <span class="tl-val">${hr} bpm</span>
        <span class="tl-rr">RR ${rr} ms</span>`;
      host.appendChild(row);
      while (host.children.length > 14) host.removeChild(host.firstChild);
      host.scrollTop = host.scrollHeight;
    }

    function start() {
      running = true;
      toggle.textContent = localize("Unsubscribe", "取消订阅");
      toggle.classList.add('on');
      emit();
      timer = setInterval(emit, +rateIn.value);
    }
    function stop() {
      running = false;
      toggle.textContent = localize("Subscribe", "订阅 Notify");
      toggle.classList.remove('on');
      if (timer) { clearInterval(timer); timer = null; }
    }

    toggle.addEventListener('click', () => { running ? stop() : start(); Q.sfx.click(); });
    rateIn.addEventListener('input', () => { if (running) { clearInterval(timer); timer = setInterval(emit, +rateIn.value); } });
    return stop;
  }
})();
