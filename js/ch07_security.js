/* ═══════════════════════════════════════════════════════════════
   Chapter 7 — 配对与安全
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const Q = window.BTQuest;
  const localize = Q.localize;
  const $ = Q.$, $$ = Q.$$;

  const STEPS = [
    { t: 'Pairing Request / Response', sub: localize("Exchange IO capabilities, authentication requirements and key sizes", "交换 IO 能力、认证需求、最大密钥长度"), tag: 'SMP' },
    { t: 'Key Generation', sub: localize("Legacy uses a temporary key. Secure Connections uses ECDH P-256.", "LE Legacy：TK 由 PIN 派生 · Secure Connections：ECDH P-256 密钥对"), tag: 'SMP' },
    { t: 'Authentication', sub: 'Just Works / Passkey / Numeric Comparison / OOB', tag: localize("MITM protection", "MITM 防护") },
    { t: 'Key Distribution', sub: localize("Manage keys for encryption (LTK), address resolution (IRK) and signing (CSRK)", "分发 LTK（加密密钥）、IRK（解析地址）、CSRK（签名）"), tag: 'SMP' },
    { t: 'Encryption Start', sub: localize("LL_ENC_REQ/RSP → AES-CCM link encryption", "LL_ENC_REQ/RSP → 链路进入 AES-CCM 加密"), tag: 'LL' },
    { t: localize("Bonding (optional)", "Bonding（可选）"), sub: localize("Store keys for encrypted reconnection", "把密钥存入 NV，下次重连直接加密"), tag: localize("Persistence", "持久化") }
  ];

  window.BTQuest.register({
    id: 'security',
    num: '07',
    nav: localize("Pairing & security", "配对与安全"),
    navEn: 'PAIRING · SECURITY',
    kicker: localize("CHAPTER 07 · Security", "CHAPTER 07 · 安全"),
    title: localize("What happens during pairing?", "握手背后的密码学"),
    titleEn: 'LE SECURE CONNECTIONS · AES-CCM',
    accent: '#b04a3f',
    accent2: '#a9761f',
    xp: 90,
    goal: localize("Follow six stages of pairing and compare a packet before and after encryption.", "走完 6 步配对流程，并亲眼看到加密前后的数据包差别。"),
    lead: localize("During pairing, two devices establish a <em>shared secret</em> and use  <em>AES-CCM</em>  to encrypt the link. LE Secure Connections introduced ECDH in Bluetooth 4.2 to protect against passive eavesdropping.", "配对不是“输个码”那么简单。两台设备要先互相证明身份、交换一个<em>只有它们知道</em>的密钥，再用 <em>AES-CCM</em> 把链路加密。蓝牙 4.2 起引入的 LE Secure Connections 用 ECDH 把这个过程从“可被窃听”变成了“可被信任”。"),
    content: () => `
      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">SPEC / 01</span>
          <div><div class="block-title">${localize("Pairing, bonding and encryption", "配对 vs 绑定 vs 加密")}</div>
          <div class="block-sub">${localize("Three related concepts", "三个常被混用的词")}</div></div>
        </div>
        <div class="block-body">
          <p><strong>${localize("Pairing", "配对（Pairing）")}</strong>${localize(" establishes keys. ", "是双方协商密钥的一次性过程。")}<strong>${localize("Bonding", "绑定（Bonding）")}</strong>${localize(" saves keys for later connections. ", "是把这次配对得到的密钥存下来，下次直接加密，不必再配。")}<strong>${localize("Encryption", "加密（Encryption）")}</strong>${localize(" uses key material from the LTK to protect link traffic with AES-CCM.", "是用 LTK 给链路加 AES-CCM。没有绑定的话，每次连接都要重新配对。")}</p>
        </div>
        <div class="mini-grid">
          <div class="mini-card"><div class="mini-k">LTK</div><div class="mini-v">Long Term Key</div><div class="mini-k" style="margin-top:6px">${localize("Link encryption", "链路加密用")}</div></div>
          <div class="mini-card"><div class="mini-k">IRK</div><div class="mini-v">Identity Resolving Key</div><div class="mini-k" style="margin-top:6px">${localize("Private address resolution", "解析随机地址")}</div></div>
          <div class="mini-card"><div class="mini-k">CSRK</div><div class="mini-v">Connection Signature Key</div><div class="mini-k" style="margin-top:6px">${localize("Data signing", "数据签名")}</div></div>
        </div>
        <div class="infobox"><b>${localize("Note", "注意")}</b> ${localize("· The LTK supports link encryption. The CSRK lets devices sign application data to detect changes.", "· LTK 用于链路层加密（AES-CCM），而 CSRK 用于应用层数据签名。前者防窃听，后者防篡改。")}</div>
      </div>

      <div class="block reveal">
        <div class="lab">
          <div class="lab-head"><span class="lab-tag">LAB 07</span><span class="lab-title">${localize("Step through Secure Connections", "配对流程 · 一步步走完 Secure Connections")}</span><span class="lab-hint">${localize("Select Next to advance", "点“下一步”推进")}</span></div>
          <div class="lab-body">
            <div class="sec-flow" id="sec-flow"></div>
            <div class="ctl-row">
              <button class="btn primary small" id="sec-next">${localize("Next →", "下一步 →")}</button>
              <button class="btn ghost small" id="sec-reset">${localize("Reset", "重置")}</button>
            </div>
            <div class="lab-note" id="sec-explain">
              <div class="ln-head"><span class="ln-dot"></span><span id="sec-exp-title">${localize("Ready to pair", "准备开始")}</span></div>
              <div class="ln-body" id="sec-exp-body">${localize("Select Next to explore the request, key generation, authentication, distribution and encryption stages.", "点击“下一步”，依次经历请求、密钥生成、认证、密钥分发和加密。")}</div>
            </div>
            <div class="packet-log" id="sec-log"></div>
          </div>
        </div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">CORE / 02</span>
          <div><div class="block-title">${localize("Four pairing methods", "四种认证方式，安全性天差地别")}</div>
          <div class="block-sub">${localize("Convenience and authentication", "Just Works 最方便，也最不安全")}</div></div>
        </div>
        <div class="pkt-table" style="display:table;width:100%">
          <table class="pkt-table">
            <tr><td>Just Works</td><td>${localize("Automatic pairing without input or output. No MITM protection.", "无输入输出，直接配对。**无 MITM 防护**，存在中间人风险。")}</td></tr>
            <tr><td>Passkey</td><td>${localize("One device displays a six-digit code that you enter on the other.", "一端显示 6 位码，另一端输入。有 MITM 防护。")}</td></tr>
            <tr><td>Numeric Comparison</td><td>${localize("Both devices display a number. Confirm only if the numbers match.", "双方显示同一 6 位码，用户确认相同。最适合双方都有屏幕。")}</td></tr>
            <tr><td>OOB</td><td>${localize("An external channel such as NFC provides pairing information. Security depends on that channel.", "通过 NFC 等带外信道交换，安全性取决于带外信道。")}</td></tr>
          </table>
        </div>
        <div class="warnbox"><b>${localize("In practice", "现实提醒")}</b> ${localize("· Earbuds often use Just Works for convenience. For sensitive data, prefer authenticated pairing when available.", "· 绝大多数真无线耳机、手环用的是 Just Works——方便，但理论上可被中间人攻击。涉及支付、医疗的设备应强制 Passkey / Numeric Comparison。")}</div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">CORE / 03</span>
          <div><div class="block-title">${localize("How AES-CCM protects a packet", "AES-CCM 如何保护一个数据包")}</div>
          <div class="block-sub">${localize("Confidentiality and integrity", "加密 + 完整性一次完成")}</div></div>
        </div>
        <div class="block-body">
          <p>${localize("Link encryption uses ", "链路加密使用")} <strong>AES-CCM</strong>${localize(". A key and nonce protect each payload and generate a four-byte message integrity check (MIC). The receiver verifies the MIC when decrypting.", "：对每个包，用密钥、包计数器 Nonce 和明文生成密文与 4 字节 MIC（消息完整性校验）。接收方用同样的 Nonce 解密并验证 MIC——任何篡改或重放都会失败。")}</p>
        </div>
        <div class="formula">Ciphertext, MIC = AES-CCM(K, Nonce, Plaintext)</div>
        <div class="calc"><b>${localize("What makes a nonce unique?", "Nonce 从哪来？")}</b> ${localize("· The nonce combines a counter, a direction bit and an initialization vector. Each new packet uses a fresh counter for its direction.", "· 由包计数器与方向位构成。计数器单调递增，所以旧包无法被重放——这也是为什么“重放攻击”在 BLE 链路上很难得手。")}</div>
      </div>

      <div class="block reveal">
        <div class="lab">
          <div class="lab-head"><span class="lab-tag" style="background:var(--rust)">LAB 07b</span><span class="lab-title">${localize("Compare packet views", "加密前后 · 同一个包换了一身衣服")}</span><span class="lab-hint">${localize("Toggle encryption or change a byte", "切换开关 / 改一个明文字节")}</span></div>
          <div class="lab-body">
            <div class="ctl-row">
              <span class="ctl-label">${localize("Link encryption", "链路加密")}</span>
              <div class="ctl-group" id="enc-toggle"><button data-on="0" class="on">${localize("Plaintext", "明文")}</button><button data-on="1">${localize("Encrypted", "加密")}</button></div>
              <span class="ctl-label" style="margin-left:auto">${localize("Nonce / packet counter", "Nonce / 包计数器")}</span>
              <span class="mono" id="enc-nonce" style="font-size:15px;color:var(--teal)">0x00000001</span>
            </div>
            <div class="enc-compare">
              <div class="enc-pane">
                <div class="enc-cap">${localize("Plaintext PDU · ATT Write (heart rate control point)", "明文 PDU · ATT Write（心率控制点）")}</div>
                <div class="ad-hex" id="enc-plain"></div>
              </div>
              <div class="enc-arrow">→</div>
              <div class="enc-pane">
                <div class="enc-cap">${localize("On the air", "空口上的样子")}</div>
                <div class="ad-hex" id="enc-wire"></div>
              </div>
            </div>
            <div class="field-row" style="margin-top:12px">
              <label>${localize("First byte", "明文首字节")}</label>
              <input type="range" id="enc-byte" min="0" max="255" value="1">
              <span class="mono" id="enc-byte-v" style="font-size:15px;color:var(--teal);min-width:44px">0x01</span>
            </div>
            <div class="lab-note">
              <div class="ln-head"><span class="ln-dot"></span><span id="enc-exp-title">${localize("Turn on encryption", "开启加密看差异")}</span></div>
              <div class="ln-body" id="enc-exp-body">${localize("Plaintext exposes the opcode and data. This simplified illustration replaces them with ciphertext and adds a four-byte ", "明文包里你能直接看出 ATT 操作码和值；加密后，同样的内容变成不可读的密文，并多出 4 字节")} <b>MIC</b>${localize(" for integrity. Change a byte to see how the example changes.", "（消息完整性校验）。注意：改动明文任何一个字节，密文几乎全变——这就是 AES 的雪崩效应。")}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="block reveal">
        <div class="lab">
          <div class="lab-head"><span class="lab-tag" style="background:var(--rust)">LAB 07c</span><span class="lab-title">${localize("Compare pairing methods", "中间人攻击模拟器 · 选一种配对方式")}</span><span class="lab-hint">${localize("Check MITM protection", "看攻击者能否得手")}</span></div>
          <div class="lab-body">
            <div class="mitm-roles">
              <div class="mitm-role" id="mr-phone"><span class="mr-ico">${localize("Phone", "手机")}</span><span class="mr-name">${localize("Initiator", "发起方")}</span></div>
              <div class="mitm-mid" id="mr-eve">
                <span class="mr-ico">?</span>
                <span class="mr-name">${localize("Intermediary", "攻击者")}</span>
                <span class="mr-state" id="eve-state">${localize("Idle", "待机")}</span>
              </div>
              <div class="mitm-role" id="mr-headset"><span class="mr-ico">${localize("Headset", "耳机")}</span><span class="mr-name">${localize("Responder", "被连接方")}</span></div>
            </div>

            <div class="mitm-choices" id="mitm-choices">
              <button class="mitm-choice" data-k="jw">Just Works</button>
              <button class="mitm-choice" data-k="passkey">Passkey</button>
              <button class="mitm-choice" data-k="numeric">Numeric Comparison</button>
              <button class="mitm-choice" data-k="oob">OOB</button>
            </div>

            <div class="mitm-screen" id="mitm-screen">
              <div class="ms-hint">${localize("Choose a pairing method", "选择一种配对方式，看会发生什么")}</div>
            </div>

            <div class="mitm-verdict" id="mitm-verdict"></div>
            <div class="mission-line" id="mitm-mission"></div>
          </div>
        </div>
      </div>

      <div class="block reveal">
        <div class="block-head">
          <span class="block-num">SPEC / 04</span>
          <div><div class="block-title">${localize("Privacy and rotating addresses", "隐私：随机地址与 IRK")}</div>
          <div class="block-sub">${localize("How devices limit tracking", "别让追踪者用 MAC 认出你")}</div></div>
        </div>
        <div class="block-body">
          <p>${localize("A permanent address can reveal a device over time. BLE supports a ", "固定 MAC 地址会被用来长期追踪。BLE 用")} <strong>${localize("resolvable private address (RPA)", "可解析私有地址（RPA）")}</strong>${localize(" that changes periodically. A trusted peer with the IRK can recognize it.", "：每隔一段时间换一个新地址，但它由 IRK 加密生成，只有持有 IRK 的绑定设备才能解析出“是你”。")}</p>
        </div>
        <div class="okbox"><b>${localize("In practice", "实战价值")}</b> ${localize("· A changing device address may indicate an RPA. Bonded peers can recognize the device across changes.", "· 如果你在抓包时发现同一个设备地址不断变化，多半是 RPA 在起作用。用 IRK 才能把它和真实设备对上号。")}</div>
      </div>
    `,
    quizzes: [
      {
        tag: localize("CHECKPOINT · Key roles", "CHECKPOINT · 密钥用途"),
        q: localize("Which key supports link encryption?", "链路层加密实际使用哪个密钥？"),
        opts: ['IRK', 'CSRK', 'LTK', 'TK'],
        answer: 2,
        explain: localize("The LTK supports AES-CCM encryption. The IRK resolves addresses and the CSRK signs data.", "LTK（Long Term Key）用于链路层 AES-CCM 加密；IRK 解析私有地址，CSRK 做数据签名。")
      },
      {
        tag: localize("CHECKPOINT · Authentication", "CHECKPOINT · 安全等级"),
        q: localize("Which pairing method provides <strong>no</strong>  protection against a man in the middle (MITM)?", "以下哪种配对方式<strong>没有</strong> MITM（中间人）防护？"),
        opts: ['Passkey', 'Numeric Comparison', 'Just Works', 'OOB'],
        answer: 2,
        explain: localize("Just Works does not authenticate the peer. The other methods can authenticate through user interaction or a trusted external channel.", "Just Works 无需用户交互，不提供 MITM 防护；其余三种都能通过用户参与或带外信道抵御中间人。")
      },
      {
        tag: 'CHECKPOINT · LE Secure Connections',
        q: localize("What does LE Secure Connections improve over legacy pairing?", "LE Secure Connections 相比 Legacy 配对的关键改进是？"),
        opts: [localize("Faster pairing", "更快"), localize("ECDH P-256 protects key agreement against passive eavesdropping", "基于 ECDH P-256，密钥不在空口明文派生"), localize("Longer device names", "支持更长的名称"), localize("No need for bonding", "不需要绑定")],
        answer: 1,
        explain: localize("Secure Connections uses ECDH to derive a shared secret that a passive observer cannot recover from public keys alone.", "Secure Connections 用 ECDH 交换公钥生成密钥，即使窃听也无法推出密钥，从而抵御被动窃听攻击。")
      }
    ],
    takeaway: [
      localize("Pairing establishes keys, bonding saves them and encryption protects traffic.", "配对协商密钥，绑定把密钥存下来，加密用 LTK 做 AES-CCM。"),
      localize("LTK supports encryption, IRK resolves addresses and CSRK signs data.", "LTK 加密链路，IRK 解析私有地址，CSRK 签名数据。"),
      localize("Just Works lacks MITM protection. Passkey Entry and Numeric Comparison support authentication.", "Just Works 无 MITM 防护；敏感设备应强制 Passkey 或 Numeric Comparison。"),
      localize("LE Secure Connections uses ECDH P-256 to resist passive eavesdropping.", "LE Secure Connections 用 ECDH P-256，让配对过程抗窃听。")
    ],
    nextHint: localize("Next, discover Classic Bluetooth and its approach to radio links.", "BLE 讲完了主干。下一章切换到经典蓝牙，看看另一套完全不同的玩法。"),
    mount: mountSecurity
  });

  function mountSecurity(root) {
    const flow = $('#sec-flow', root);
    const nextBtn = $('#sec-next', root);
    const resetBtn = $('#sec-reset', root);
    const expTitle = $('#sec-exp-title', root);
    const expBody = $('#sec-exp-body', root);
    const logEl = $('#sec-log', root);
    if (!flow) return;

    let step = -1;

    flow.innerHTML = STEPS.map((s, i) => `
      <div class="sec-step" data-i="${i}">
        <span class="ss-n">${i + 1}</span>
        <span class="ss-t">${s.t}<small>${s.sub}</small></span>
        <span class="ss-tag">${s.tag}</span>
      </div>`).join('');

    function render() {
      $$('.sec-step', flow).forEach((el, i) => {
        el.classList.toggle('done', i < step);
        el.classList.toggle('on', i === step);
      });

      if (step < 0) {
        expTitle.textContent = localize("Ready to pair", "准备开始");
        expBody.innerHTML = localize("Select Next to explore the request, key generation, authentication, distribution and encryption stages.", "点击“下一步”，依次经历请求、密钥生成、认证、密钥分发和加密。");
        return;
      }
      const s = STEPS[step];
      expTitle.textContent = `${localize("Question ", "第")} ${step + 1} ${localize(" steps · ", "步 ·")} ${s.t}`;
      expBody.innerHTML = DETAIL[step];
      Q.log(logEl, `$ ${s.t}`, step === STEPS.length - 1 ? 'ok' : 'info');
    }

    const DETAIL = [
      localize("The initiator sends  <code>Pairing Request</code> with its capabilities, authentication needs, key size and requested keys. The peer returns  <code>Pairing Response</code> so both sides can select a pairing method.", "发起方向对端发送 <code>Pairing Request</code>，声明自己的 IO 能力、是否需要 MITM 防护、期望的密钥长度与所需密钥类型（LTK/IRK/CSRK）。对端回 <code>Pairing Response</code>，双方据此选定认证方式。"),
      localize("<b>Legacy</b>  uses a temporary key and derives a short-term key. Legacy pairing offers weaker protection against passive eavesdropping.<b>Secure Connections</b>  uses ECDH P-256. Each peer computes the shared secret locally.", "<b>Legacy</b> 用 TK（临时密钥），由 PIN 或 Just Works（全 0）派生，再用加密握手推导 STK——问题在于密钥可从空口被动推导。<b>Secure Connections</b> 用 ECDH P-256 交换公钥，双方各自计算 DHKey，空口无法推出密钥，安全性质完全不同。"),
      localize("Capabilities determine the method. Two displays with confirmation can use Numeric Comparison. A display and keypad can use Passkey Entry. Just Works has no MITM protection.", "根据 IO 能力组合决定认证方式：双方都有屏幕 → Numeric Comparison；一端显示一端输入 → Passkey；都没有 → Just Works（无 MITM 防护）。"),
      localize("The peers establish keys for different purposes, including <code>LTK</code> (encryption), <code>IRK</code> (private addresses) and <code>CSRK</code> (signing). Key distribution uses an encrypted link.", "认证通过后，双方分发并确认密钥：<code>LTK</code>（加密）、<code>IRK</code>（解析私有地址）、<code>CSRK</code>（签名）。密钥通过加密的 SMP 信道传输。"),
      localize("The Link Layer exchanges  <code>LL_ENC_REQ</code> / <code>LL_ENC_RSP</code>  and  <code>LL_START_ENC_REQ/RSP</code> to set up encryption. Encrypted payloads include a four-byte MIC.", "链路层发出 <code>LL_ENC_REQ</code> / <code>LL_ENC_RSP</code> 与 <code>LL_START_ENC_REQ/RSP</code>，此后所有数据包都用 AES-CCM 加密，携带 4 字节 MIC。"),
      localize("Bonding stores keys and identity information so the next connection can start encryption without pairing again.", "如果开启了绑定，双方把 LTK、IRK、CSRK 连同地址信息写入非易失存储。下次连接直接发起加密，不再配对。")
    ];

    nextBtn.addEventListener('click', () => {
      if (step >= STEPS.length - 1) {
        Q.toast(localize("Pairing complete", "配对流程已完成"), { icon: '🔐' });
        return;
      }
      step++;
      Q.sfx.connect();
      render();
      if (step === STEPS.length - 1) {
        Q.unlockBadge('sec_ok');
        if (Q.complete('security')) Q.toast(localize("Lab complete · Pairing", "实验记录完成 · 安全握手"), { icon: '🔐' });
        nextBtn.textContent = localize("✓ Complete", "✓ 已完成");
      }
    });

    resetBtn.addEventListener('click', () => {
      step = -1;
      nextBtn.textContent = localize("Next →", "下一步 →");
      logEl.innerHTML = '';
      render();
      Q.sfx.click();
    });

    render();
    mountEncrypt(root);
    mountMitm(root);
  }

  /* ───────────── encryption before/after demo ───────────── */
  function mountEncrypt(root) {
    const toggles = $$('#enc-toggle button', root);
    const plainEl = $('#enc-plain', root);
    const wireEl = $('#enc-wire', root);
    const byteIn = $('#enc-byte', root);
    const byteV = $('#enc-byte-v', root);
    const nonceEl = $('#enc-nonce', root);
    const expTitle = $('#enc-exp-title', root);
    const expBody = $('#enc-exp-body', root);
    if (!toggles.length) return;

    let encrypted = false;
    let counter = 1;

    function hx(b) { return b.toString(16).toUpperCase().padStart(2, '0'); }

    // 简单可复现的伪 AES 输出（教学用，非真实加密）
    function fakeCipher(seed, len) {
      const out = [];
      let s = seed >>> 0;
      for (let i = 0; i < len; i++) {
        s = (s * 1664525 + 1013904223) >>> 0;
        out.push((s >>> 16) & 0xFF);
      }
      return out;
    }

    function render() {
      const first = +byteIn.value;
      byteV.textContent = '0x' + hx(first);
      const pdu = [0x52, 0x03, 0x00, first, 0x1E, 0x00, 0x00, 0x00]; // Write Req + handle + payload
      plainEl.innerHTML = pdu.map(b => `<span class="hb other">${hx(b)}</span>`).join('');

      if (encrypted) {
        const seed = 0x9E3779B9 ^ (counter * 2654435761) ^ (first << 8);
        const cipher = fakeCipher(seed, pdu.length);
        const mic = fakeCipher(seed ^ 0xABCDEF, 4);
        wireEl.innerHTML = cipher.map(b => `<span class="hb uuid">${hx(b)}</span>`).join(' ') +
          mic.map(b => `<span class="hb mfr">${hx(b)}</span>`).join(' ');
        nonceEl.textContent = '0x' + counter.toString(16).toUpperCase().padStart(8, '0');
        expTitle.textContent = localize("Encrypted · Ciphertext + MIC", "已加密 · 密文 + MIC");
        expBody.innerHTML = `${localize("Plaintext · ", "明文共")} ${pdu.length} ${localize(" bytes → ", "字节，加密后变成")} ${cipher.length} ${localize(" bytes of ciphertext. The last four bytes form the ", "字节密文，最后 4 字节")} <b>MIC</b>${localize(" (ochre), which verifies integrity. The receiver discards invalid packets.", "（赭色）用于校验完整性。任何一位被篡改，接收方验证 MIC 就会失败并丢包。")}`;
      } else {
        wireEl.innerHTML = pdu.map(b => `<span class="hb other">${hx(b)}</span>`).join('');
        nonceEl.textContent = '0x' + counter.toString(16).toUpperCase().padStart(8, '0');
        expTitle.textContent = localize("Plaintext · Readable", "明文 · 谁都能读");
        expBody.innerHTML = `${localize("The bytes on the air contain ATT data. ", "此时空口上的字节就是原始 ATT 数据：")}<code>52</code> ${localize(" is the Write Request, ", "是 Write Request，")}<code>03 00</code> ${localize(" identifies the handle and the value follows. Encryption protects sensitive fields.", "是 Handle，后面是值。抓包工具能直接读懂——这也是为什么敏感数据必须加密。")}`;
      }
      counter = (counter % 0xFFFF) + 1;
      if (Q.state.done._enc && encrypted) { /* noop */ }
    }

    toggles.forEach(b => b.addEventListener('click', () => {
      encrypted = b.dataset.on === '1';
      toggles.forEach(x => x.classList.toggle('on', x === b));
      Q.sfx.click();
      render();
      if (encrypted) {
        Q.state.done._enc = 1;
        Q.save();
      }
    }));
    byteIn.addEventListener('input', render);
    render();
  }

  /* ───────────── 中间人攻击模拟器 ───────────── */
  const MITM_DATA = {
    jw: {
      name: 'Just Works',
      screen: { left: localize("No prompt", "无提示"), mid: '——', right: localize("No prompt", "无提示") },
      eve: localize("Exposed", "得手"),
      level: 'bad',
      why: localize("Neither device has a display or keypad. The user cannot confirm the identity of the peer.", "双方都没有屏幕和键盘，只能直接配对。密钥协商没有经过任何用户确认，攻击者可以各接一头，转发全部数据。"),
      risk: localize("This method leaves the simulated connection vulnerable.", "可窃听全部流量，包括之后的语音与数据。")
    },
    passkey: {
      name: 'Passkey',
      screen: { left: localize("Six digits", "显示 6 位码"), mid: localize("Unavailable", "看不到"), right: localize("Enter code", "需手动输入") },
      eve: localize("Blocked", "失败"),
      level: 'ok',
      why: localize("The user must enter the displayed six-digit code on the other device. This authenticates the pairing in the example.", "一端显示 6 位数字，另一端必须手工输入。攻击者不知道这个码，造不出中间那条链路。"),
      risk: localize("Manual entry takes time.", "每次配对都要人工输入，体验成本高。")
    },
    numeric: {
      name: 'Numeric Comparison',
      screen: { left: localize("Shows 384721", "显示 384721"), mid: localize("Mismatch", "对不上"), right: localize("Shows 519204", "显示 519204") },
      eve: localize("Blocked", "失败"),
      level: 'ok',
      why: localize("Compare the two displays. Different numbers mean you should reject the pairing.", "两端显示同一组数字，用户确认「一致」才算通过。中间人两头各接一份，两端显示的码必然不同，一眼就能识破。"),
      risk: localize("Easy to use when both devices support confirmation.", "最推荐：安全性好，交互也自然。")
    },
    oob: {
      name: localize("Out of band", "OOB 带外信道"),
      screen: { left: localize("NFC tap", "NFC 触碰"), mid: localize("Protected", "无法介入"), right: localize("NFC tap", "NFC 触碰") },
      eve: localize("Blocked", "失败"),
      level: 'ok',
      why: localize("NFC provides an independent way to authenticate the devices in this example.", "密钥通过 NFC 这类带外信道交换，攻击者不在这个物理信道上，拿不到密钥。"),
      risk: localize("Requires suitable hardware and a trusted channel.", "安全性取决于带外信道本身，且需要硬件支持。")
    }
  };

  function mountMitm(root) {
    const choices = $$('.mitm-choice', root);
    const screen = $('#mitm-screen', root);
    const verdict = $('#mitm-verdict', root);
    const mission = $('#mitm-mission', root);
    const eveState = $('#eve-state', root);
    const eveBox = $('#mr-eve', root);
    if (!choices.length || !screen) return;
    const tried = {};

    function render(key) {
      const d = MITM_DATA[key];
      choices.forEach(b => b.classList.toggle('on', b.dataset.k === key));

      screen.innerHTML = `
        <div class="ms-step" style="animation-delay:0ms">
          <span class="ms-k">${localize("Initiator", "发起方看到")}</span><span class="ms-v">${d.screen.left}</span>
        </div>
        <div class="ms-step" style="animation-delay:90ms">
          <span class="ms-k">${localize("Intermediary", "攻击者看到")}</span><span class="ms-v ${d.level === 'ok' ? 'dim' : 'warn'}">${d.screen.mid}</span>
        </div>
        <div class="ms-step" style="animation-delay:180ms">
          <span class="ms-k">${localize("Responder", "被连接方看到")}</span><span class="ms-v">${d.screen.right}</span>
        </div>`;

      eveState.textContent = d.eve;
      eveBox.className = 'mitm-mid ' + d.level;

      verdict.className = 'mitm-verdict show ' + d.level;
      verdict.innerHTML = `
        <div class="mv-line"><span class="mv-k">${localize("Result", "结论")}</span>${d.level === 'bad' ? localize("Exposed in this example", "攻击成功 · 可窃听") : localize("Protected in this example", "攻击失败 · 配对可信")}</div>
        <div class="mv-why">${d.why}</div>
        <div class="mv-risk"><span class="mv-k2">${localize("Trade-off", "代价")}</span>${d.risk}</div>`;

      Q.sfx[d.level === 'bad' ? 'wrong' : 'correct']();
      tried[key] = true;
      const n = Object.keys(tried).length;
      mission.innerHTML = `${localize("Tried ", "已试")} <b>${n}</b> ${localize(" / 4 pairing methods", "/ 4 种配对方式")}`
        + (n >= 4 ? localize(" · ✓ Comparison complete", " · ✓ 现在能说清哪种防得住中间人") : '');
      if (n >= 4 && Q.complete('security')) Q.toast(localize("Lab complete · Pairing methods", "实验记录完成 · 配对方式对比"), { icon: '🔐' });
    }

    choices.forEach(b => b.addEventListener('click', () => render(b.dataset.k)));
    render('jw');
  }
})();
