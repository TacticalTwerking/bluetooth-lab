/* ═══════════════════════════════════════════════════════════════
   exam.js — 知识考核：随机抽题 / 计时 / 分段得分 / 错题回顾
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const Q = window.BTQuest;
  const localize = Q.localize;
  const $ = Q.$;

  const MODES = {
    quick:  { label: localize("Quick quiz", "快速测验"), n: 8,  secs: 8 * 45, desc: localize("8 random questions, 45 seconds each.", "从全部章节随机抽 8 题，每题 45 秒。") },
    full:   { label: localize("Full quiz", "全面考核"), n: 15, secs: 15 * 40, desc: localize("15 questions across all chapters, 40 seconds each.", "随机抽 15 题，覆盖全部章节，每题 40 秒。") },
    sprint: { label: localize("Time trial", "限时冲刺"), n: 10, secs: 90, desc: localize("Answer 10 questions in 90 seconds.", "10 题 90 秒，考验反应与直觉。") }
  };

  let cur = null;

  function pool() {
    const out = [];
    (Q.chapters || []).forEach(ch => {
      (ch.quizzes || (ch.quiz ? [ch.quiz] : [])).forEach(q => {
        out.push({
          ch: ch.nav,
          chId: ch.id,
          tag: q.tag,
          q: q.q,
          opts: q.opts,
          answer: q.answer,
          explain: q.explain
        });
      });
    });
    return out;
  }

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function openExam() {
    const modal = $('#exam-modal');
    const body = $('#exam-body');
    if (!modal || !body) return;
    stopTimer();
    body.innerHTML = introHTML();
    bindIntro(body);
    modal.hidden = false;
    Q.sfx.click();
  }

  function introHTML() {
    const total = pool().length;
    const best = Q.state.examBest || 0;
    return `<div class="exam-wrap">
      <div class="exam-intro">
        <h3>${localize("How well do you know Bluetooth?", "检验你的蓝牙直觉")}</h3>
        <p>${localize("Questions are drawn from a pool of ", "从当前")} ${total} ${localize(". Review missed questions after the quiz. Personal best · ", "道题库中随机抽题。答错不扣分，但会记录错题供你回顾。最佳成绩：")}<b>${best}%</b>${localize('.', '。')}</p>
      </div>
      <div class="exam-modes">
        ${Object.entries(MODES).map(([k, m]) => `
          <button class="exam-mode" data-mode="${k}">
            <b>${m.label}</b><span>${m.desc}</span>
          </button>`).join('')}
      </div>
      <p class="modal-sub" style="margin-bottom:0">${localize("Press 1–4 to select an answer.", "提示：键盘 1–4 可快速选择选项。")}</p>
    </div>`;
  }

  function bindIntro(body) {
    Q.$$('.exam-mode', body).forEach(b => {
      b.addEventListener('click', () => {
        Q.$$('.exam-mode', body).forEach(x => x.classList.toggle('on', x === b));
        startExam(b.dataset.mode);
      });
    });
  }

  function startExam(modeKey) {
    const mode = MODES[modeKey] || MODES.quick;
    const all = shuffle(pool());
    const n = Math.min(mode.n, all.length);
    const qs = all.slice(0, n).map(q => {
      // 打乱选项并记录新的正确答案索引
      const order = shuffle(q.opts.map((_, i) => i));
      return {
        ...q,
        opts: order.map(i => q.opts[i]),
        answer: order.indexOf(q.answer),
        picked: -1
      };
    });
    cur = { modeKey, mode, qs, i: 0, remaining: mode.secs, startedAt: Date.now(), timer: null };
    renderQuestion();
    startTimer();
  }

  function startTimer() {
    stopTimer();
    cur.timer = setInterval(() => {
      cur.remaining--;
      const tEl = $('#exam-timer');
      if (tEl) tEl.textContent = fmtTime(cur.remaining);
      if (cur.remaining <= 0) { stopTimer(); finishExam(); }
    }, 1000);
  }
  function stopTimer() { if (cur && cur.timer) { clearInterval(cur.timer); cur.timer = null; } }

  function fmtTime(s) { s = Math.max(s, 0); const m = Math.floor(s / 60), r = s % 60; return `${m}:${String(r).padStart(2, '0')}`; }

  function renderQuestion() {
    const body = $('#exam-body');
    if (!body || !cur) return;
    const q = cur.qs[cur.i];
    const total = cur.qs.length;
    body.innerHTML = `<div class="exam-wrap">
      <div class="exam-bar">
        <span class="exam-count">${localize("Question ", "第")} ${cur.i + 1} / ${total} ${localize("", "题")}</span>
        <div class="exam-progress"><i style="width:${(cur.i) / total * 100}%"></i></div>
        <span class="exam-timer" id="exam-timer">${fmtTime(cur.remaining)}</span>
      </div>
      <div class="exam-q"><span class="q-chap">${Q.esc(q.ch)} · ${Q.esc(q.tag || '')}</span>${q.q}</div>
      <div class="exam-opts">${q.opts.map((o, i) => `
        <button class="exam-opt" data-oi="${i}"><span class="opt-key">${'ABCD'[i]}</span><span>${o}</span></button>`).join('')}</div>
      <div class="exam-foot">
        <span class="exam-count" id="exam-hint">${localize("Instant feedback", "选择后立即判定")}</span>
        <button class="btn ghost small" id="exam-skip">${localize("Skip →", "跳过 →")}</button>
      </div>
    </div>`;

    Q.$$('.exam-opt', body).forEach(btn => {
      btn.addEventListener('click', () => answer(+btn.dataset.oi));
    });
    const skip = $('#exam-skip');
    if (skip) skip.addEventListener('click', () => { if (q.picked < 0) { q.picked = -2; next(); } });

    cur._keyHandler = e => {
      const k = e.key;
      if (['1', '2', '3', '4'].indexOf(k) !== -1) {
        const oi = +k - 1;
        const opt = Q.$$('.exam-opt', body)[oi];
        if (opt && !opt.disabled) opt.click();
      }
      if (k === 'Enter' || k === ' ') {
        const nx = $('#exam-next-btn');
        if (nx) nx.click();
      }
    };
    document.addEventListener('keydown', cur._keyHandler);
  }

  function answer(oi) {
    const q = cur.qs[cur.i];
    if (q.picked >= -1 && q.picked !== -1) return;
    q.picked = oi;
    const body = $('#exam-body');
    const opts = Q.$$('.exam-opt', body);
    opts.forEach((b, i) => {
      b.disabled = true;
      if (i === q.answer) b.classList.add('correct');
      else if (i === oi) b.classList.add('wrong');
      else b.classList.add('dim');
    });
    const ok = oi === q.answer;
    if (ok) Q.sfx.correct(); else Q.sfx.wrong();

    const feedback = document.createElement('div');
    feedback.className = 'exam-feedback ' + (ok ? 'ok' : 'no');
    feedback.innerHTML = `<b>${ok ? localize("✓ Correct. ", "✓ 正确。") : localize("× Correct answer ·  ", "× 正确答案是 ") + 'ABCD'[q.answer] + localize('.', '。')}</b> ${q.explain}`;
    Q.$$('.exam-opts', body)[0].after(feedback);

    const foot = $('.exam-foot', body);
    if (foot) {
      foot.innerHTML = `<span class="exam-count">${cur.i + 1 === cur.qs.length ? localize("Last question", "这是最后一题") : localize("Continue", "继续")}</span>
        <button class="btn primary small" id="exam-next-btn">${cur.i + 1 === cur.qs.length ? localize("See results →", "查看成绩 →") : localize("Next question →", "下一题 →")}</button>`;
      $('#exam-next-btn').addEventListener('click', next);
    }
  }

  function next() {
    if (cur._keyHandler) { document.removeEventListener('keydown', cur._keyHandler); cur._keyHandler = null; }
    if (cur.i >= cur.qs.length - 1) { finishExam(); return; }
    cur.i++;
    renderQuestion();
    Q.sfx.click();
  }

  function finishExam() {
    stopTimer();
    if (cur._keyHandler) { document.removeEventListener('keydown', cur._keyHandler); cur._keyHandler = null; }
    const body = $('#exam-body');
    if (!body) return;

    const qs = cur.qs;
    const answered = qs.filter(q => q.picked >= 0).length;
    const correct = qs.filter(q => q.picked === q.answer).length;
    const total = qs.length;
    const pct = Math.round(correct / total * 100);
    const timeUsed = Math.round((Date.now() - cur.startedAt) / 1000);

    // 分段统计
    const byCh = {};
    qs.forEach(q => {
      if (!byCh[q.ch]) byCh[q.ch] = { ok: 0, n: 0 };
      byCh[q.ch].n++;
      if (q.picked === q.answer) byCh[q.ch].ok++;
    });

    // 记录最佳
    if (!Q.state.examBest || pct > Q.state.examBest) Q.state.examBest = pct;
    Q.state.examRuns = (Q.state.examRuns || 0) + 1;
    Q.save();

    // 奖励经验
    const gained = correct * 10;
    if (gained > 0) Q.awardXP(gained, localize("Quiz reward", "考核得分奖励"));

    const grade = pct >= 90 ? localize("RF master", "射频宗师") : pct >= 75 ? localize("Link engineer", "连接工程师") : pct >= 60 ? localize("Listener", "广播侦听者") : pct >= 40 ? localize("Apprentice", "信号学徒") : localize("Keep practicing", "需要再练");
    const wrongs = qs.filter(q => q.picked !== q.answer);

    body.innerHTML = `<div class="exam-wrap">
      <div class="exam-result">
        <div class="exam-score">${pct}<small>%</small></div>
        <div class="exam-grade">${grade}</div>
        <p>${localize("Correct ", "答对")} ${correct} / ${total} ${localize("· Time ", "· 用时")} ${fmtTime(timeUsed)} ${localize("· Earned ", "· 获得")} ${gained} XP</p>
      </div>
      <div class="exam-breakdown">
        ${Object.entries(byCh).map(([name, s]) => {
          const p = Math.round(s.ok / s.n * 100);
          return `<div class="exam-bd-row ${p < 60 ? 'low' : ''}">
            <span class="bd-name">${Q.esc(name)}</span>
            <span class="bd-bar"><i style="width:${p}%"></i></span>
            <span class="bd-score">${s.ok}/${s.n}</span>
          </div>`;
        }).join('')}
      </div>
      ${wrongs.length ? `<div class="exam-review">
        ${wrongs.map(q => `<div class="exam-rv wrong">
          <div class="rv-q">${q.q}</div>
          <div class="rv-a">${localize("Your answer · ", "你选：")}<b>${q.picked >= 0 ? Q.esc(q.opts[q.picked]) : localize("Unanswered", "未作答")}</b></div>
          <div class="rv-a">${localize("Answer · ", "正确：")}<b>${Q.esc(q.opts[q.answer])}</b></div>
          <div class="rv-a" style="margin-top:3px">${q.explain}</div>
        </div>`).join('')}
      </div>` : `<div class="exam-feedback ok" style="text-align:center"><b>${localize("✓ Perfect score!", "✓ 全对！")}</b> ${localize("You know your way around Bluetooth.", "你的蓝牙直觉已经相当可靠。")}</div>`}
      <div class="modal-actions">
        <button class="btn ghost" id="exam-again">${localize("Try again", "再来一次")}</button>
        <button class="btn primary" data-close="exam-modal">${localize("Done", "完成")}</button>
      </div>
    </div>`;

    const again = $('#exam-again');
    if (again) again.addEventListener('click', () => {
      body.innerHTML = introHTML();
      bindIntro(body);
    });

    if (pct >= 90) Q.sfx.levelup(); else Q.sfx.correct();
  }

  Q.openExam = openExam;

  // 关闭时清理
  document.addEventListener('click', e => {
    const c = e.target.closest('[data-close="exam-modal"]');
    if (c) { stopTimer(); if (cur && cur._keyHandler) document.removeEventListener('keydown', cur._keyHandler); }
  });
})();
