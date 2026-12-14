/* ═══════════════════════════════════════════════════════════════
   Chapter 10 — 综合 Boss · 排障情景关卡
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const Q = window.BTQuest;
  const localize = Q.localize;
  const $ = Q.$, $$ = Q.$$;

  const CASES = [
    {
      title: localize("Advertising but unreachable", "连不上 · 设备明明在广播"),
      brief: localize("A fitness band appears unnamed and times out when the phone tries to connect. A trace shows ADV_IND but no CONNECT_IND. A Wi-Fi router is nearby.", "用户反馈：手环在手机蓝牙列表里显示为“未知设备”，点了“连接”转圈后超时。抓包看到 ADV_IND 在发，但手机从未发出 CONNECT_IND。手机上还并存着 Wi-Fi 6 路由器。"),
      opts: [
        localize("Maximize phone transmit power", "把手机的发射功率调到最大"),
        localize("Check interference on channels 37–39 and scan settings, including active scanning for the name", "检查 37/38/39 广播信道是否被 Wi-Fi 干扰全部覆盖，并确认扫描用的是主动扫描"),
        localize("Change the GATT service UUID", "直接改 GATT 服务 UUID"),
        localize("Set the interval to 7.5 ms", "把连接间隔改成 7.5 ms")
      ],
      answer: 1,
      why: localize("Check reception, scan responses and initiator settings first. A missing name alone does not make a device unconnectable.", "连接发起依赖可靠的广播接收。若三条广播信道都被 Wi-Fi 干扰，或扫描/发起配置不当（如非主动扫描导致名称缺失、误判为不可连），就会“看得见却连不上”。先排查空口环境与广播信道，再谈参数。")
    },
    {
      title: localize("Connected but limited to 20 bytes", "连上了 · 数据却只到 20 字节"),
      brief: localize("An app needs to send 200 bytes of configuration. Each write accepts only 20 bytes, despite strong reception on the 2M PHY.", "应用层要传 200 字节的配置块，结果每次 Read/Write 都只成功 20 字节，开发者开始怀疑“蓝牙带宽就这么点”。链路 2M PHY，信号很好。"),
      opts: [
        localize("Reduce the interval from 30 ms to 7.5 ms", "把连接间隔从 30 ms 调到 7.5 ms"),
        localize("Enable LE Coded PHY", "启用 LE Coded PHY"),
        localize("Negotiate a larger ATT_MTU such as 247 with ATT_EXCHANGE_MTU_REQ/RSP", "用 ATT_EXCHANGE_MTU_REQ/RSP 协商更大的 ATT_MTU（如 247/517）"),
        localize("Replace the service UUID", "更换服务 UUID")
      ],
      answer: 2,
      why: localize("The default ATT MTU of 23 leaves 20 bytes after the write opcode and handle. Check MTU before changing event timing or PHY.", "默认 ATT_MTU 是 23 字节，扣除 3 字节 ATT 头只剩 20 字节。吞吐瓶颈在 MTU，不在间隔或 PHY。先协商 MTU，再考虑每连接事件包数与 PHY。")
    },
    {
      title: localize("Music plays but pause fails", "播放正常 · 按暂停键没反应"),
      brief: localize("Music plays normally, but the pause and volume buttons on the headset do nothing.", "蓝牙耳机放歌一切正常，但按下耳机上的“暂停”键没有反应，音量键也不灵。音频是通的。"),
      opts: [
        localize("The A2DP stream is down", "A2DP 链接断了"),
        localize("The AVRCP control channel is missing or incompatible", "AVRCP 控制通道未建立或版本不兼容"),
        localize("HFP is disconnected", "HFP 没有连接"),
        localize("Pairing needs to be repeated", "需要重新配对")
      ],
      answer: 1,
      why: localize("A2DP carries audio. AVRCP handles controls. Check the AVRCP connection and version negotiation.", "A2DP 只管音频流，遥控按键走 AVRCP。音频通、控制不通，典型是 AVRCP 未建立或版本协商不一致。")
    },
    {
      title: localize("Heart rate sometimes drops to zero", "心率数据不稳定 · 偶尔跳 0"),
      brief: localize("A BLE monitor sends notifications. The app occasionally shows zero until it reconnects. The trace shows timeouts near a microwave oven.", "BLE 心率带通过 Notify 上报，App 偶尔收到 0，重连后恢复。抓包显示连接偶发超时，环境里有微波炉。"),
      opts: [
        localize("Filter out zeros in the app", "在 App 里对 0 做滤波"),
        localize("Replace notifications with polling", "把 Notify 改成 Read 轮询"),
        localize("Exclude noisy channels and review connection timing to reduce timeouts", "优化信道图（剔除被干扰信道）+ 调整连接参数，降低丢包与超时"),
        localize("Raise the battery voltage", "提高心率带电池电压")
      ],
      answer: 2,
      why: localize("Investigate radio interference when timeouts coincide with dropouts. Check the channel map, interval and supervision timeout before changing app behavior.", "丢包/超时源于射频干扰。正确做法是利用链路层的信道图更新避开坏信道，并合理设置连接间隔与监督超时，而不是在应用层掩盖问题或改成高功耗轮询。")
    },
    {
      title: localize("A new device on every connection", "重连后变成“新设备”"),
      brief: localize("A phone repeatedly requests pairing with the same band. The device address changes on every connection.", "手环每次重连，手机都把它当作新设备重新配对，用户抱怨“怎么老是要配对”。抓包发现设备地址每次都在变。"),
      opts: [
        localize("The band uses an RPA but the bond or IRK is missing", "设备使用的是可解析私有地址（RPA），但双方没有绑定/保存 IRK"),
        localize("The firmware is broken", "设备固件坏了"),
        localize("The phone uses an old Bluetooth version", "手机蓝牙版本太旧"),
        localize("The advertising interval must be 20 ms", "需要把广播间隔改成 20 ms")
      ],
      answer: 0,
      why: localize("An RPA rotates for privacy. Without the saved IRK, the phone may fail to recognize the band. Check that bonding succeeds.", "设备用 RPA 保护隐私，若没有绑定并保存 IRK，手机无法把每次变化的地址解析回同一设备，就当成新设备反复配对。修复绑定流程即可。")
    }
  ];

  window.BTQuest.register({
    id: 'boss',
    num: '10',
    nav: localize("Final challenge", "综合 Boss"),
    navEn: 'BOSS · TROUBLESHOOTING',
    kicker: localize("CHAPTER 10 · Final challenge", "CHAPTER 10 · 终局"),
    title: localize("Troubleshoot a connection", "排障大师"),
    titleEn: 'THE TROUBLESHOOTING BOSS',
    accent: '#b04a3f',
    accent2: '#55619b',
    xp: 120,
    goal: localize("Solve five cases and read a packet trace line by line.", "解决全部 5 个故障现场，再逐行读懂一段真实抓包。"),
    lead: localize("Put your knowledge to work by <em>diagnosing a fault</em>. Each of these five cases gives you symptoms. Find the likely cause and decide what to check first.", "知识只有在你用它<em>修好一个坏掉的东西</em>时，才真正属于你。这一关不教新概念，只给故障现场：五个真实现象，逐个找到根因。全部答对，才算走完这张蓝牙地图。"),
    content: () => `
      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">CORE / 01</span>
          <div><div class="block-title">${localize("Start with the symptoms", "排障的第一原则")}</div>
          <div class="block-sub">${localize("Identify the layer first", "先分层，再定位")}</div></div>
        </div>
        <div class="block-body">
          <p>${localize("Sort problems by ", "蓝牙问题看起来千头万绪，但永远可以按")}<strong>${localize("protocol layer", "分层")}</strong>${localize(". For connection failures check discovery and radio conditions. For missing data check MTU and ATT. For wrong values check GATT and profiles. For security check pairing and bonding. For audio check A2DP, AVRCP and HFP.", "切开：连不上 → 看广播/寻呼与射频；连上没数据 → 看 MTU/ATT；数据有但不对 → 看 GATT/Profile；安全相关 → 看配对/绑定；音频相关 → 看 A2DP/AVRCP/HFP。")}</p>
        </div>
        <div class="infobox"><b>${localize("A useful order", "排障口诀")}</b> · “<em>${localize("Check the radio, then the link, then the app", "先看空口，再看链路，最后看应用")}</em>${localize(". Rule out interference and configuration issues early.", "”。80% 的“蓝牙坏了”其实在射频环境或参数配置，而不是协议栈写错。")}</div>
      </div>

      <div class="block reveal">
        <div class="lab">
          <div class="lab-head"><span class="lab-tag" style="background:var(--rust)">FINAL BOSS</span><span class="lab-title">${localize("Five troubleshooting cases", "故障现场 · 一关五案")}</span><span class="lab-hint">${localize("Choose the best explanation or action", "选最接近根因的处理")}</span></div>
          <div class="lab-body">
            <div class="diag-scenarios" id="boss-list"></div>
            <div class="diag-body" id="boss-body"></div>
            <div class="mission-line" id="boss-mission"></div>
          </div>
        </div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">CORE / 02</span>
          <div><div class="block-title">${localize("Five checks to remember", "把这五条记在心里")}</div>
          <div class="block-sub">${localize("Use the symptoms as a guide", "比任何工具都好用")}</div></div>
        </div>
        <div class="mistake">
          <div class="mistake-item"><b>${localize("Cannot connect", "连不上")}</b> ${localize("· Check radio conditions, advertising and initiator settings.", "· 先怀疑射频环境与广播信道，再看连接发起配置。")}</div>
          <div class="mistake-item"><b>${localize("Small transfers", "数据小")}</b> ${localize("· Check ATT MTU, then packets per event and PHY.", "· 先看 ATT_MTU，再看每事件包数与 PHY。")}</div>
          <div class="mistake-item"><b>${localize("No controls", "控制失灵")}</b> ${localize("· A2DP streams audio, AVRCP controls playback and HFP handles calls.", "· 音频走 A2DP，遥控走 AVRCP，打电话走 HFP，别混。")}</div>
          <div class="mistake-item"><b>${localize("Packet loss", "偶发丢包")}</b> ${localize("· Review channel maps and connection timing.", "· 信道图优化 + 合理连接参数，别在应用层硬压。")}</div>
          <div class="mistake-item"><b>${localize("Repeated pairing", "反复配对")}</b> ${localize("· Check the bond and saved IRK for address resolution.", "· 多半是绑定没做好、IRK 没存，导致 RPA 无法被解析。")}</div>
        </div>
      </div>

      <div class="block reveal">
        <div class="lab">
          <div class="lab-head"><span class="lab-tag">LAB 10b</span><span class="lab-title">${localize("Decode a packet trace", "读懂一段真实抓包 · 按层拆解")}</span><span class="lab-hint">${localize("Select a line to identify the layer", "点击每一行看它属于哪一层")}</span></div>
          <div class="lab-body">
            <div class="capture" id="capture-list"></div>
            <div class="lab-note">
              <div class="ln-head"><span class="ln-dot"></span><span id="cap-title">${localize("Select a log entry", "点击任意一行日志")}</span></div>
              <div class="ln-body" id="cap-body">${localize("Identify which part of the stack produced each line. Select an entry to see what it means.", "真实排障的第一步，就是认出每一行属于协议栈的哪一层。点一行，看它说明什么。")}</div>
              <div class="ln-task" id="cap-mission"></div>
            </div>
          </div>
        </div>
      </div>
    `,
    quizzes: [
      {
        tag: localize("CHECKPOINT · Diagnosis", "CHECKPOINT · 综合判断"),
        q: localize("A device is visible but times out. Wi-Fi overlaps all three advertising channels. What should you check first?", "“设备可见、连接超时、三条广播信道都在 Wi-Fi 覆盖内”，最优先检查的是？"),
        opts: [localize("GATT service UUID", "GATT 服务 UUID"), localize("Radio conditions and advertising channel availability", "空口环境与广播信道可用性"), localize("Battery level", "电池电量"), localize("Sound settings", "音效设置")],
        answer: 1,
        explain: localize("Connection setup depends on receiving advertisements. Start with radio conditions.", "连接发起依赖广播信道的可靠接收，射频环境应优先排查。")
      },
      {
        tag: localize("CHECKPOINT · Diagnosis", "CHECKPOINT · 综合判断"),
        q: localize("Audio works but all remote buttons fail. What is the likely cause?", "音频正常但耳机遥控键全部无效，最可能的原因是？"),
        opts: [localize("HFP disconnected", "HFP 未连接"), localize("AVRCP unavailable", "AVRCP 未建立"), localize("MTU too small", "MTU 太小"), localize("Pairing failed", "配对失败")],
        answer: 1,
        explain: localize("Remote controls depend on the AVRCP control channel.", "遥控走 AVRCP，与控制通道是否建立直接相关。")
      }
    ],
    takeaway: [
      localize("Check the radio, then the link, then the app.", "排障先分层：空口 → 链路 → 应用。"),
      localize("Check discovery for connection failures, MTU for short writes, AVRCP for buttons and the channel map for packet loss.", "连不上看广播/寻呼；数据小看 MTU；控制失灵看 AVRCP/HFP；丢包看信道图。"),
      localize("Repeated pairing often points to bonding or IRK issues.", "反复配对通常是绑定与 IRK 的问题。"),
      localize("Match symptoms to a layer to narrow the search.", "把每个现象对照到协议栈的一层，问题就少了一半。")
    ],
    nextHint: localize("All chapters complete. Take the quiz or connect to a real BLE device.", "全部章节已完成。去知识考核检验总掌握度，或打开真机实验，连接一件真实的设备。"),
    mount: mountBoss
  });

  function mountBoss(root) {
    const listEl = $('#boss-list', root);
    const bodyEl = $('#boss-body', root);
    const missionEl = $('#boss-mission', root);
    if (!listEl) return;

    const solved = {};
    let cur = 0;

    listEl.innerHTML = CASES.map((c, i) => `
      <button class="diag-btn" data-i="${i}">
        <div class="db-t">${i + 1}. ${c.title}</div>
        <div class="db-s">CASE ${String(i + 1).padStart(2, '0')}</div>
      </button>`).join('');

    function render() {
      $$('.diag-btn', listEl).forEach(b => {
        const i = +b.dataset.i;
        b.classList.toggle('on', i === cur);
        b.style.opacity = solved[i] ? '.6' : '1';
      });
      const c = CASES[cur];
      bodyEl.innerHTML = `
        <div class="diag-progress">CASE ${String(cur + 1).padStart(2, '0')} / ${String(CASES.length).padStart(2, '0')} · ${solved[cur] ? localize("Solved", "已解决") : localize("Open", "未解决")}</div>
        <div class="diag-q">${c.title}</div>
        <p style="font-size:15px;color:var(--ink2);line-height:1.9;margin-bottom:14px">${c.brief}</p>
        <div class="diag-opts">${c.opts.map((o, oi) => `
          <button class="diag-opt" data-oi="${oi}">${'ABCD'[oi]}. ${o}</button>`).join('')}</div>
        <div class="diag-fb" id="boss-fb"></div>`;

      $$('.diag-opt', bodyEl).forEach(b => {
        if (solved[cur]) { b.disabled = true; b.classList.add('dim'); }
        b.addEventListener('click', () => {
          const oi = +b.dataset.oi;
          const ok = oi === c.answer;
          $$('.diag-opt', bodyEl).forEach((x, i) => {
            x.disabled = true;
            if (i === c.answer) x.classList.add('correct');
            else if (i === oi) x.classList.add('wrong');
            else x.classList.add('dim');
          });
          const fb = $('#boss-fb');
          fb.className = 'diag-fb show ' + (ok ? 'ok' : 'no');
          fb.innerHTML = `<b>${ok ? localize("✓ You found the cause. ", "✓ 找对了根因。") : localize("× Look for the underlying cause. ", "× 这是表象，不是根因。")}</b> ${c.why}`;
          if (ok) {
            solved[cur] = true;
            Q.sfx.correct();
            Q.awardXP(20, localize("Diagnosis", "故障定位"));
          } else Q.sfx.wrong();
          updateMission();
        });
      });
      updateMission();
    }

    function updateMission() {
      const n = Object.keys(solved).length;
      missionEl.innerHTML = `${localize("Solved", "已解决")} <b>${n}</b> / ${CASES.length} ${localize(" cases", "个故障现场")}${n >= CASES.length ? localize(" · ✓ Troubleshooting complete", " · ✓ 排障大师") : ''}`;
      if (n >= CASES.length) {
        if (Q.complete('boss')) Q.toast(localize("Final challenge complete", "Boss 战胜利 · 排障大师"), { icon: '🏆' });
      }
    }

    $$('.diag-btn', listEl).forEach(b => b.addEventListener('click', () => {
      cur = +b.dataset.i;
      Q.sfx.click();
      render();
    }));

    render();
    mountCapture(root);
  }

  /* ───────────── capture reader ───────────── */
  const CAPTURE = [
    { layer: 'PHY', text: 'CH 37 · 2402 MHz · RSSI −58 dBm · GFSK 1M', note: localize("PHY · Advertising on channel 37 at −58 dBm. A less negative RSSI indicates a stronger signal.", "物理层：设备在广播信道 37 上发了一帧，信号强度不错（−58 dBm）。RSSI 越接近 0 越好。") },
    { layer: 'LL', text: 'ADV_IND · AdvA 5C:1A:8F:22:04:11 · AdvData 18B', note: localize("Link Layer · Connectable advertisement with 18 bytes of AD data.", "链路层广播包：可连接广播，携带 18 字节 AD 数据。") },
    { layer: 'GAP', text: 'AD Type 0x09 · Name = "BTL-1"', note: localize("GAP · AD type 0x09 gives the full local name shown in the scan list.", "GAP 层语义：设备名通过 AD Type 0x09 暴露出来，这就是你在扫描列表里看到的名字。") },
    { layer: 'LL', text: 'CONNECT_IND · InitA 7E:33:…:A2 · Interval 30 ms · Latency 0 · Timeout 4 s', note: localize("Link Layer · The initiator sets a 30 ms interval, zero latency and a 4 s timeout.", "链路层连接建立：发起方把 Interval 30 ms、Latency 0、Timeout 4 s 写进连接参数。") },
    { layer: 'LL', text: 'LL_CHANNEL_MAP_IND · ChM 0x1FFFFFFFFF · Instant 0x0124', note: localize("Link Layer · Both peers switch channel maps at event 0x0124.", "链路层换图：信道图更新，立即数 0x0124 指定生效事件，避免两端不同步。") },
    { layer: 'L2CAP', text: 'CID 0x0004 · ATT PDU (len 7)', note: localize("L2CAP · CID 0x0004 routes the payload to ATT.", "L2CAP 层：CID 0x0004 代表 ATT 信道，说明载荷已经分发给 ATT。") },
    { layer: 'ATT', text: 'ATT Read Request → Handle 0x0012 (0x2A37 Heart Rate Measurement)', note: localize("ATT · Handle 0x0012 identifies the attribute in this example.", "ATT 层：读取心跳测量特征值。Handle 0x0012 定位属性。") },
    { layer: 'ATT', text: 'ATT Read Response · 0x00 0x48 (72 bpm)', note: localize("ATT · The first byte holds flags. The next gives a heart rate of 72 bpm.", "ATT 层回包：首字节是 flags，后一字节是心率值——72 bpm。") },
    { layer: 'SMP', text: 'Pairing Request · IO Capability NoInputNoOutput · AuthReq No MITM', note: localize("Security · Just Works lacks MITM protection.", "安全层：Just Works 配对，无 MITM 防护。敏感设备不该这样。") },
    { layer: 'SMP', text: localize("LL_ENC_REQ / LL_ENC_RSP · AES-CCM enabled", "LL_ENC_REQ / LL_ENC_RSP · AES-CCM 已启用"), note: localize("Encrypted packets include a four-byte MIC. Payloads remain unreadable without the key material.", "加密已开启：之后每个包都带 4 字节 MIC，抓包工具若没有 LTK 就只能看到密文。") },
    { layer: 'GATT', text: 'CCCD(0x2A37) = 0x0001 → Notification enabled', note: localize("GATT · Writing the CCCD enables notifications so the device can send heart rate updates.", "GATT 层：写 CCCD 开启 Notify。此后设备主动推送心率，无需再 Read。") }
  ];

  function mountCapture(root) {
    const list = $('#capture-list', root);
    if (!list) return;
    const title = $('#cap-title', root);
    const body = $('#cap-body', root);
    const mission = $('#cap-mission', root);
    const seen = {};

    list.innerHTML = CAPTURE.map((c, i) => `
      <button class="cap-row" data-i="${i}">
        <span class="cap-layer l-${c.layer}">${c.layer}</span>
        <span class="cap-text">${c.text}</span>
      </button>`).join('');

    function show(i) {
      const c = CAPTURE[i];
      Q.$$('.cap-row', list).forEach(b => b.classList.toggle('on', +b.dataset.i === i));
      title.textContent = `${c.layer} ${localize("· Line ", "· 第")} ${i + 1} ${localize(" lines", "行")}`;
      body.innerHTML = c.note;
      seen[i] = true;
      Q.sfx.click();
      const n = Object.keys(seen).length;
      mission.innerHTML = `${localize("Read ", "已读")} ${n} / ${CAPTURE.length} ${localize(" lines", "行")}${n >= CAPTURE.length ? localize(" · ✓ Trace complete", " · ✓ 完整拆解一段会话") : ''}`;
      if (n >= CAPTURE.length) {
        if (Q.complete('boss')) Q.toast(localize("Lab complete · Packet trace", "实验记录完成 · 抓包拆解"), { icon: '🧭' });
      }
    }

    Q.$$('.cap-row', list).forEach(b => b.addEventListener('click', () => show(+b.dataset.i)));
  }
})();
