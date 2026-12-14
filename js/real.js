/* ═══════════════════════════════════════════════════════════════
   real.js — 真机实验入口（Web Bluetooth，独立于模拟关卡）
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const Q = window.BTQuest;
  const localize = Q.localize;
  const $ = Q.$;

  let device = null;

  function supported() { return !!(navigator.bluetooth && navigator.bluetooth.requestDevice); }

  function openReal() {
    const modal = $('#real-modal');
    const body = $('#real-body');
    if (!modal || !body) return;
    body.innerHTML = supported() ? mainHTML() : unsupportedHTML();
    if (supported()) bindMain(body);
    modal.hidden = false;
    Q.sfx.click();
  }

  function unsupportedHTML() {
    const secure = window.isSecureContext;
    return `<div class="real-lab">
      <div class="real-support no"><span class="rs-dot"></span>
        ${localize("Web Bluetooth is unavailable", "当前浏览器不支持 Web Bluetooth")}${secure ? '' : localize(". This page also needs HTTPS or localhost", "，且页面不在 https / localhost 下")}${localize('.', '。')}
      </div>
      <div class="modal-sub">${localize("Open this page in ", "请使用")} <b>Chrome / Edge</b> ${localize(" or another supported browser using ", "等 Chromium 内核浏览器，并在")} <b>https</b> ${localize(" or ", "或")} <b>localhost</b> ${localize(".", "下打开本页。（Firefox、Safari 目前默认不支持。）")}</div>
    </div>`;
  }

  function mainHTML() {
    return `<div class="real-lab">
      <div class="real-support ok"><span class="rs-dot"></span>${localize("Web Bluetooth available · Data stays on this device", "浏览器支持 Web Bluetooth · 数据只在本机处理")}</div>
      <div class="real-actions">
        <button class="btn primary small" id="rb-connect">${localize("Scan and connect", "扫描并连接设备")}</button>
        <button class="btn ghost small" id="rb-disconnect" disabled>${localize("Disconnect", "断开")}</button>
        <button class="btn ghost small" id="rb-discover" disabled>${localize("Discover services", "发现服务")}</button>
      </div>
      <div class="real-log" id="rb-log">${localize("// Disconnected. Choose Scan and connect to select a BLE device.", "// 尚未连接。点击“扫描并连接设备”选择一个 BLE 设备。")}</div>
      <div id="rb-services"></div>
      <div class="modal-sub" style="margin:4px 0 0;font-size:15px">
        ${localize("Your browser may ask you to pair with a device such as a heart monitor. Some services require permission.", "提示：连接后若设备需要配对（如心率带、手环），浏览器会弹出系统配对框。部分设备的服务需要授权后才能读取。")}
      </div>
    </div>`;
  }

  function log(msg, cls) {
    const el = $('#rb-log');
    if (!el) return;
    const d = document.createElement('div');
    d.innerHTML = cls ? `<span class="${cls}">${msg}</span>` : msg;
    el.appendChild(d);
    el.scrollTop = el.scrollHeight;
  }

  function bindMain(body) {
    const connectBtn = $('#rb-connect', body);
    const disconnectBtn = $('#rb-disconnect', body);
    const discoverBtn = $('#rb-discover', body);

    connectBtn.addEventListener('click', async () => {
      try {
        log(localize("// Opening device chooser…", "// 打开设备选择器…"), 'k');
        device = await navigator.bluetooth.requestDevice({
          acceptAllDevices: true,
          optionalServices: [
            'generic_access', 'generic_attribute', 'device_information',
            'battery_service', 'heart_rate', 'human_interface_device',
            'environmental_sensing', 'health_thermometer', 'cycling_speed_and_cadence',
            'fitness_machine', 'running_speed_and_cadence', 'user_data',
            'current_time', 'phone_alert_status', 'tx_power', 'link_loss'
          ]
        });
        log(`${localize("// Selected · ", "// 已选择：")}<b>${device.name || localize("(unnamed)", "(未命名)")}</b> · id=${device.id}`, 'k');
        if (device.gatt) {
          log(localize("// Connecting to GATT…", "// 连接 GATT…"), 'k');
          const server = await device.gatt.connect();
          log(`${localize("✓ GATT connected", "✓ GATT 已连接")}`, 'k');
          connectBtn.disabled = true;
          disconnectBtn.disabled = false;
          discoverBtn.disabled = false;
          device.addEventListener('gattserverdisconnected', () => {
            log(localize("× Device disconnected", "× 设备已断开"), 'k');
            connectBtn.disabled = false;
            disconnectBtn.disabled = true;
            discoverBtn.disabled = true;
          });
          Q.toast(localize("GATT connected ·  ", "GATT 已连接 · ") + (device.name || localize("Device", "设备")), { icon: '🔗' });
        } else {
          log(localize("× No GATT interface", "× 该对象没有 GATT 接口"), 'k');
        }
      } catch (e) {
        if (e && e.name === 'NotFoundError') log(localize("// Selection canceled", "// 已取消选择"), 'k');
        else log('× ' + (e && e.message ? e.message : e), 'k');
      }
    });

    disconnectBtn.addEventListener('click', () => {
      if (device && device.gatt && device.gatt.connected) {
        device.gatt.disconnect();
        log(localize("// Disconnected", "// 主动断开"), 'k');
      }
    });

    discoverBtn.addEventListener('click', async () => {
      if (!device || !device.gatt || !device.gatt.connected) return;
      const host = $('#rb-services');
      host.innerHTML = '';
      try {
        log(localize("// Discovering services…", "// 发现服务…"), 'k');
        const server = await device.gatt.getPrimaryServices();
        if (!server.length) { log(localize("// No accessible services. Check device permissions.", "// 未发现可访问服务（可能需要授权或设备无服务）"), 'k'); return; }
        for (const svc of server) {
          log(`→ Service ${svc.uuid}`, 'k');
          host.appendChild(serviceBlock(svc));
        }
      } catch (e) {
        log(localize("× Service discovery failed · ", "× 发现服务失败：") + (e && e.message ? e.message : e), 'k');
      }
    });
  }

  function serviceBlock(svc) {
    const wrap = document.createElement('div');
    wrap.className = 'real-svc';
    const head = document.createElement('div');
    head.className = 'real-svc-head';
    head.innerHTML = `<b>Service</b> ${svc.uuid}`;
    wrap.appendChild(head);

    const loading = document.createElement('div');
    loading.className = 'real-ch';
    loading.innerHTML = `<div class="rc-name" style="color:var(--dim)">${localize("Loading characteristics…", "加载特征…")}</div>`;
    wrap.appendChild(loading);

    svc.getCharacteristics().then(chars => {
      loading.remove();
      if (!chars.length) {
        const empty = document.createElement('div');
        empty.className = 'real-ch';
        empty.innerHTML = `<div class="rc-meta">${localize("(No accessible characteristics)", "（该服务没有可访问特征）")}</div>`;
        wrap.appendChild(empty);
        return;
      }
      chars.forEach(ch => wrap.appendChild(characteristicRow(ch)));
    }).catch(e => {
      loading.innerHTML = `<div class="rc-meta">${localize("× Unable to read characteristics · ", "× 无法读取特征：")}${e && e.message}</div>`;
    });
    return wrap;
  }

  function characteristicRow(ch) {
    const row = document.createElement('div');
    row.className = 'real-ch';
    const props = [];
    if (ch.properties.read) props.push('READ');
    if (ch.properties.write) props.push('WRITE');
    if (ch.properties.writeWithoutResponse) props.push('WRITE_NR');
    if (ch.properties.notify) props.push('NOTIFY');
    if (ch.properties.indicate) props.push('INDICATE');
    row.innerHTML = `<div class="rc-name">${ch.uuid}</div>
      <div class="rc-meta">${props.join(' · ') || '—'}</div>`;

    const val = document.createElement('div');
    val.className = 'rc-val';

    if (ch.properties.read) {
      const btn = document.createElement('button');
      btn.className = 'btn tiny ghost';
      btn.textContent = localize("Read", "读取");
      btn.style.marginTop = '6px';
      btn.addEventListener('click', async () => {
        try {
          const dv = await ch.readValue();
          val.textContent = formatValue(dv);
          if (!val.parentElement) row.appendChild(val);
          log(`← Read ${ch.uuid} = ${formatValue(dv)}`, 'k');
          Q.sfx.scan();
        } catch (e) { val.textContent = '× ' + (e && e.message ? e.message : e); if (!val.parentElement) row.appendChild(val); }
      });
      row.appendChild(btn);
    }

    if (ch.properties.notify) {
      const btn = document.createElement('button');
      btn.className = 'btn tiny ghost';
      btn.textContent = localize("Subscribe", "订阅 Notify");
      btn.style.marginTop = '6px';
      btn.style.marginLeft = '6px';
      let on = false;
      btn.addEventListener('click', async () => {
        try {
          on = !on;
          if (on) {
            await ch.startNotifications();
            ch.addEventListener('characteristicvaluechanged', ev => {
              const txt = formatValue(ev.target.value);
              val.textContent = '→ ' + txt;
              if (!val.parentElement) row.appendChild(val);
              log(`← Notify ${ch.uuid} = ${txt}`, 'k');
            });
            btn.textContent = localize("Unsubscribe", "取消订阅");
            btn.classList.add('on');
          } else {
            await ch.stopNotifications();
            btn.textContent = localize("Subscribe", "订阅 Notify");
            btn.classList.remove('on');
          }
        } catch (e) { val.textContent = '× ' + (e && e.message ? e.message : e); }
      });
      row.appendChild(btn);
    }

    return row;
  }

  function formatValue(dv) {
    if (!dv || !dv.buffer) return localize("(empty)", "(空)");
    const bytes = new Uint8Array(dv.buffer.slice(dv.byteOffset, dv.byteOffset + dv.byteLength));
    const hexStr = Array.from(bytes).map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
    let ascii = '';
    try {
      const s = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
      ascii = s.replace(/[^\x20-\x7E一-龥]/g, '.');
    } catch (e) { ascii = ''; }
    return `[${bytes.length} B] ${hexStr}${ascii && ascii.replace(/\./g, '') ? '  “' + ascii + '”' : ''}`;
  }

  Q.openReal = openReal;
})();
