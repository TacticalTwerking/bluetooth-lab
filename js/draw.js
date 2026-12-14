/* ═══════════════════════════════════════════════════════════════
   BTQuest.D — tiny canvas drawing kit shared by all labs
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const Q = window.BTQuest;

  function withAlpha(hex, a) {
    const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!m) return hex;
    return `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${a})`;
  }

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function grid(ctx, w, h, step, color) {
    ctx.save();
    ctx.strokeStyle = color || 'rgba(29,39,51,.06)';
    ctx.lineWidth = 1;
    for (let x = 0.5; x < w; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0.5; y < h; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    ctx.restore();
  }

  function glow(ctx, x, y, r, color, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, withAlpha(color, alpha == null ? 0.55 : alpha));
    g.addColorStop(1, withAlpha(color, 0));
    ctx.save();
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
    ctx.restore();
  }

  function dot(ctx, x, y, r, color, halo) {
    if (halo) glow(ctx, x, y, r * 4.5, color, 0.28);
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
    ctx.restore();
  }

  function text(ctx, t, x, y, o) {
    o = o || {};
    ctx.save();
    ctx.font = `${o.weight || 500} ${o.size || 13}px Inter, 'SF Pro Text', -apple-system, 'PingFang SC', 'Noto Sans SC', sans-serif`;
    ctx.fillStyle = o.color || '#3b4653';
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.baseline || 'middle';
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    ctx.fillText(t, x, y);
    ctx.restore();
  }

  function arrow(ctx, x1, y1, x2, y2, color, width, head) {
    head = head || 6;
    const a = Math.atan2(y2 - y1, x2 - x1);
    ctx.save();
    ctx.strokeStyle = color || '#1f7a8c';
    ctx.lineWidth = width || 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.fillStyle = color || '#1f7a8c';
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(a - 0.4), y2 - head * Math.sin(a - 0.4));
    ctx.lineTo(x2 - head * Math.cos(a + 0.4), y2 - head * Math.sin(a + 0.4));
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function panel(ctx, x, y, w, h, o) {
    o = o || {};
    ctx.save();
    rr(ctx, x, y, w, h, o.r || 10);
    ctx.fillStyle = o.fill || '#fffdf8';
    ctx.fill();
    if (o.stroke !== false) {
      ctx.strokeStyle = o.stroke || 'rgba(29,39,51,.14)';
      ctx.lineWidth = o.lw || 1;
      ctx.stroke();
    }
    if (o.glow) {
      ctx.shadowColor = o.glow; ctx.shadowBlur = 18;
      ctx.strokeStyle = withAlpha(o.glow, 0.55);
      ctx.stroke();
    }
    ctx.restore();
  }

  function wave(ctx, x, y, w, h, t, color, amp, freq) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = 1.4; ctx.beginPath();
    for (let i = 0; i <= w; i += 2) {
      const yy = y + Math.sin((i / w) * Math.PI * (freq || 6) + t) * (amp || h * 0.28);
      i === 0 ? ctx.moveTo(x + i, yy) : ctx.lineTo(x + i, yy);
    }
    ctx.stroke(); ctx.restore();
  }

  function hexPath(ctx, cx, cy, r) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 3 * i - Math.PI / 6;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath();
  }

  function wrapText(ctx, txt, x, y, maxW, lineH, o) {
    o = o || {};
    ctx.save();
    ctx.font = `${o.weight || 400} ${o.size || 11}px Inter, 'SF Pro Text', -apple-system, 'PingFang SC', sans-serif`;
    ctx.fillStyle = o.color || '#3b4653';
    ctx.textAlign = o.align || 'left';
    const words = String(txt).split(' ');
    let line = '', yy = y;
    words.forEach(word => {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, yy); line = word; yy += lineH;
      } else line = test;
    });
    if (line) ctx.fillText(line, x, yy);
    ctx.restore();
    return yy;
  }

  Q.D = { withAlpha, rr, grid, glow, dot, text, arrow, panel, wave, hexPath, wrapText };
})();
