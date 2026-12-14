/* ═══════════════════════════════════════════════════════════════
   ear-lab.js — 耳机连接诊断台（第 8 章）
   8 个真实故障：现象 → 排查线索 → 根因 → 处理
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const Q = window.BTQuest;
  const localize = Q.localize;
  const $ = Q.$, $$ = Q.$$;

  const EAR_CASES = [
    {
      short: localize("Pairing failed", "配对失败"),
      symptom: localize("The phone has paired with these earbuds before, but the last three attempts failed.", "耳机放进耳朵后手机弹「无法与设备配对」，试了三次都失败。这台耳机以前在这部手机上用过。"),
      checks: [
        [localize("Are the earbuds connected to another device?", "耳机是否还连着另一台设备？"), localize("Yes, my computer", "是，还连着我的电脑")],
        [localize("Does the phone have an old pairing record?", "手机列表里是否已有这台耳机的旧记录？"), localize("Yes, paired but disconnected", "有，显示「已配对但未连接」")],
        [localize("Is the pairing indicator flashing rapidly?", "耳机指示灯是快闪（配对模式）吗？"), localize("No, the light is steady", "不是，灯常亮")]
      ],
      root: localize("The earbuds are still connected elsewhere and have not entered pairing mode.", "耳机被另一台设备占着，又停留在旧的连接状态里，进不了可被发现、可配对的状态。"),
      fix: localize("Disconnect them from the computer. Follow the headset instructions to enter pairing mode, then pair again.", "先在电脑上断开这副耳机，再长按耳机的多功能键 5–10 秒进入配对模式（灯快闪），然后重新配对。"),
      layer: localize("GAP · Discovery", "GAP · 可发现性")
    },
    {
      short: localize("Connected but silent", "连上却无声"),
      symptom: localize("The phone shows a connection and media volume is high. Music is silent, but calls work.", "手机显示耳机已连接，媒体音量也拉满了，但播放音乐完全没有声音。打电话却是正常的。"),
      checks: [
        [localize("Do HFP calls work?", "通话（HFP）是否正常？"), localize("Yes, calls work", "正常，能打通")],
        [localize("Are the earbuds selected as the audio output?", "手机音频输出是否选中了这副耳机？"), localize("Yes", "是")],
        [localize("Is the A2DP channel active?", "A2DP 媒体通道是否建立？"), localize("No AVDTP media stream appears", "抓包看不到 AVDTP 媒体流")]
      ],
      root: localize("HFP calls work, but the A2DP media channel failed to start. Check media negotiation.", "HFP 语音链路是通的，但 A2DP 媒体通道没建起来——问题出在媒体通道协商，不是耳机坏了。"),
      fix: localize("Toggle media audio in Bluetooth settings to restart the stream. If needed, pair again.", "在蓝牙设置里取消勾选「媒体音频」再勾回来，强制重建 AVDTP；不行就删掉设备重新配对。"),
      layer: 'A2DP · AVDTP'
    },
    {
      short: localize("Buttons fail", "按键失灵"),
      symptom: localize("Audio sounds fine, but play, pause and track buttons do nothing.", "音质很好、播放正常，但耳机上的播放/暂停、上一首、下一首全都没反应。"),
      checks: [
        [localize("Is A2DP streaming normally?", "A2DP 音频流正常吗？"), localize("Yes, working", "正常")],
        [localize("Is the AVRCP channel active?", "AVRCP 控制通道是否建立？"), localize("No AVRCP traffic", "抓包里没有 AVRCP 交互")],
        [localize("Was the firmware updated recently?", "耳机固件最近升级过吗？"), localize("Yes, yesterday", "是，昨天刚升级")]
      ],
      root: localize("AVRCP did not connect. A2DP audio can continue independently of the remote control channel.", "AVRCP 控制通道没建立。音频（A2DP）和遥控（AVRCP）是两条独立通道，断一条不影响另一条。"),
      fix: localize("Pair again to reconnect AVRCP. If this began after an update, check for AVRCP compatibility changes.", "重新配对来重建 AVRCP。若是固件升级后才出现，查一下厂商是不是改了 AVRCP 版本（1.4 → 1.6）导致兼容问题。"),
      layer: localize("AVRCP · Controls", "AVRCP · 控制通道")
    },
    {
      short: localize("Walking dropouts", "走动就断"),
      symptom: localize("Audio breaks up when the phone goes into a pocket and usually drops beyond three meters.", "手机放桌上没事，一走动、放进口袋就开始卡顿断续，离开手机超过 3 米几乎必断。"),
      checks: [
        [localize("Is a router or microwave nearby?", "断连时旁边有 Wi-Fi 6 路由器或微波炉吗？"), localize("Yes, right next to me", "就在旁边")],
        [localize("Is your body blocking the signal?", "是否隔着身体（手机在口袋）？"), localize("Yes", "是")],
        [localize("Does reception improve in open space?", "换到空旷处是否明显改善？"), localize("Yes, noticeably", "明显改善")]
      ],
      root: localize("Interference and body obstruction reduce signal strength and leave fewer clear frequencies for AFH.", "2.4 GHz 干扰叠加人体遮挡。经典蓝牙的 79 条信道被 Wi-Fi 挤掉一部分，AFH 可用信道变少，链路余量就不够了。"),
      fix: localize("Keep both devices on the same side of your body. Move away from the router or try 5 GHz Wi-Fi.", "让手机和耳机在身体同一侧、远离路由器；把 Wi-Fi 切到 5 GHz 腾出 2.4 GHz；确认没开省电模式（会降蓝牙发射功率）。"),
      layer: localize("PHY · Radio conditions", "PHY · 射频环境")
    },
    {
      short: localize("Video lag", "视频延迟"),
      symptom: localize("Music sounds fine but the audio lags behind the video.", "听歌没问题，但看视频时声音比画面慢半拍，很出戏。"),
      checks: [
        [localize("Is this a game or video?", "是游戏/视频这类实时场景吗？"), localize("Yes", "是")],
        [localize("Is high-quality audio enabled?", "耳机是否开在「高音质优先」编码？"), localize("Yes, LDAC", "是，LDAC")],
        [localize("Does SBC or AAC improve the timing?", "切成 SBC / AAC 后有改善吗？"), localize("Yes, noticeably", "明显改善")]
      ],
      root: localize("High bit rates and buffering can increase audio delay.", "高码率编码（LDAC / aptX HD）需要更大的缓冲，编码延迟也更高，牺牲掉的是实时性。"),
      fix: localize("Try low-latency mode or a different codec. Check the video app for sync compensation.", "在耳机 App 里切「低延迟 / 游戏模式」，或者直接改用 AAC；部分视频 App 自带音频延迟补偿也要打开。"),
      layer: localize("A2DP · Codec", "A2DP · 编码档位")
    },
    {
      short: localize("Multipoint conflict", "多点抢通道"),
      symptom: localize("Phone music stops when a computer connects. It does not resume automatically.", "耳机支持双设备，但电脑一连上，手机的音乐就停了；电脑断开后手机也不会自动恢复。"),
      checks: [
        [localize("Is multipoint enabled?", "耳机开了多点连接吗？"), localize("Yes, two devices", "是，已配两部设备")],
        [localize("Is the computer using A2DP?", "电脑是否在占用 A2DP？"), localize("Yes, in the background", "是，后台还在播")],
        [localize("Does the phone still show a connection?", "手机端还显示连接吗？"), localize("Connected without media audio", "显示连接，但没有媒体音频")]
      ],
      root: localize("These headphones play one source at a time. The computer took the media channel.", "多点模式下，A2DP 同一时刻只能服务一个音频源，电脑抢先占住了媒体通道。"),
      fix: localize("Pause the computer or give the phone priority in the headset app.", "暂停电脑端播放，手机就能夺回 A2DP；或在耳机 App 里把手机设为主设备（优先级更高）。"),
      layer: localize("Multipoint · Priority", "多点 · 通道仲裁")
    },
    {
      short: localize("Muffled microphone", "通话对方听不清"),
      symptom: localize("I hear calls clearly, but my voice sounds quiet and noisy to the other person.", "听对方很清楚，但对方说我声音很小、有杂音，像隔着东西在说话。"),
      checks: [
        [localize("Is incoming audio clear?", "下行（听筒）正常吗？"), localize("Yes, working", "正常")],
        [localize("Does the microphone use SCO?", "上行是否走 SCO？"), localize("Yes, narrowband at 8 kHz", "是，采样率被降到 8 kHz 窄带")],
        [localize("Is the environment noisy?", "是否在嘈杂环境？"), localize("Yes, on the subway", "是，地铁里")]
      ],
      root: localize("This call uses narrowband audio. Background noise reaches the microphone and the SCO link has no retries.", "HFP 默认用窄带语音（8 kHz），SCO 链路又不重传，环境噪声直接进麦克风，没有降噪余量。"),
      fix: localize("Enable call noise reduction if available. Check both devices for mSBC wideband voice support and move the microphone closer.", "在耳机 App 里打开「通话降噪 / 波束成形」；确认两端都支持宽带语音（mSBC，16 kHz）；嘈杂处贴近嘴部。"),
      layer: localize("HFP · SCO voice", "HFP · SCO 语音")
    },
    {
      short: localize("Missing features", "新耳机功能缺失"),
      symptom: localize("An older phone plays music on new LE Audio earbuds, but some audio modes are missing.", "新买的 LE Audio 耳机配老手机，能听歌，但空间音频、低延迟模式全用不了。"),
      checks: [
        [localize("Does the phone support LE Audio?", "手机支持 LE Audio（蓝牙 5.2+）吗？"), localize("No, Bluetooth 5.1", "不支持，是 5.1")],
        [localize("Did the earbuds fall back to Classic?", "耳机是否回落到了经典蓝牙？"), localize("Yes, A2DP", "是，走 A2DP")],
        [localize("Is the LE Audio switch disabled?", "App 里的 LE Audio 开关是灰的吗？"), localize("Yes, unavailable", "是，点不动")]
      ],
      root: localize("LE Audio uses isochronous channels and LC3. This phone lacks support and falls back to A2DP.", "LE Audio 依赖 BLE 的 Isochronous Channels（ISO）和 LC3 编解码，老手机协议栈没有这些能力，只能回落 A2DP。"),
      fix: localize("Check both devices for LE Audio support. This phone lacks the necessary features.", "这是硬件能力缺失，改设置解决不了；换支持 LE Audio 的手机，或在 App 里关掉相关功能提示。"),
      layer: localize("LE Audio · Capabilities", "LE Audio · 能力协商")
    }
  ];

  function mountEarLab(root) {
    const grid = $('#ear-cases', root);
    if (!grid) return null;
    const symptomEl = $('#ear-symptom', root);
    const stepsEl = $('#ear-steps', root);
    const verdictEl = $('#ear-verdict', root);
    const metaEl = $('#ear-meta', root);
    const missionEl = $('#ear-mission', root);
    const linkEl = $('#lk-1', root);
    if (!symptomEl || !stepsEl) return null;

    let cur = 0;
    const solved = {};

    grid.innerHTML = EAR_CASES.map((c, i) => `
      <button class="ear-case" data-i="${i}">
        <span class="ec-idx">${String(i + 1).padStart(2, '0')}</span>
        <span class="ec-text">${c.short}</span>
      </button>`).join('');

    function paintCases() {
      $$('.ear-case', grid).forEach(b => {
        const i = +b.dataset.i;
        b.classList.toggle('on', i === cur);
        b.classList.toggle('solved', !!solved[i]);
      });
    }

    function render() {
      const c = EAR_CASES[cur];
      paintCases();

      symptomEl.innerHTML = `<span class="es-tag">${localize("Symptoms", "现象")}</span><span class="es-text">${c.symptom}</span>`;

      stepsEl.innerHTML = `<div class="es-title">${localize("Investigation", "逐层排查")}</div>` + c.checks.map((ck, i) => `
        <div class="ear-check" style="animation-delay:${i * 70}ms">
          <span class="ecq">${ck[0]}</span>
          <span class="eca">${ck[1]}</span>
        </div>`).join('');

      if (solved[cur]) {
        showRoot(c, false);
      } else {
        verdictEl.className = 'ear-verdict';
        verdictEl.innerHTML = `<span class="ev-hint">${localize("Review the clues, then reveal the cause.", "看完线索后，点按钮公布根因")}</span>
          <button class="btn tiny" id="ear-reveal">${localize("Reveal cause →", "显示根因 →")}</button>`;
        const btn = $('#ear-reveal', root);
        if (btn) btn.addEventListener('click', () => showRoot(c, true));
        setLink(false);
      }

      metaEl.textContent = `${localize("Layer · ", "所属层次：")}${c.layer}`;
      updateMission();
    }

    function setLink(ok) {
      if (!linkEl) return;
      linkEl.className = 'eard-link ' + (ok ? 'fixed' : 'bad');
      const b = linkEl.querySelector('b');
      const i = linkEl.querySelector('i');
      if (b) b.textContent = ok ? 'RESOLVED' : 'BLOCKED';
      if (i) i.style.width = ok ? '100%' : '18%';
    }

    function showRoot(c, award) {
      verdictEl.className = 'ear-verdict show';
      verdictEl.innerHTML = `
        <div class="ev-root"><span class="ev-k">${localize("Cause", "根因")}</span>${c.root}</div>
        <div class="ev-fix"><span class="ev-k">${localize("Fix", "处理")}</span>${c.fix}</div>
        <div class="ev-layer">${localize("Layer · ", "所属层次 ·")} ${c.layer}</div>`;
      setLink(true);
      if (award && !solved[cur]) {
        solved[cur] = true;
        Q.sfx.correct();
        Q.awardXP(12, localize("Diagnosis", "故障定位"));
        paintCases();
        updateMission();
      }
    }

    function updateMission() {
      const n = Object.keys(solved).length;
      missionEl.innerHTML = `${localize("Diagnosed ", "已定位")} <b>${n}</b> / ${EAR_CASES.length} ${localize(" headset issues", "个耳机故障")}`
        + (n >= EAR_CASES.length ? localize(" · ✓ All cases complete", " · ✓ 全部排查完毕") : '');
      if (n >= EAR_CASES.length) {
        if (Q.complete('classic')) Q.toast(localize("Lab complete · Headset diagnosis", "实验记录完成 · 耳机诊断台"), { icon: '🎧' });
      }
    }

    $$('.ear-case', grid).forEach(b => {
      b.addEventListener('click', () => {
        cur = +b.dataset.i;
        Q.sfx.click();
        render();
      });
    });

    render();
    return null;
  }

  window.BTQuest.mountEarLab = mountEarLab;
})();
