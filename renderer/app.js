/* global Core */
(() => {
  const { parseInput, startPomo, pausePomo, resetPomo, remaining, tick, POMO } = Core;

  // Hors Electron (aperçu navigateur), on simule l'API avec localStorage.
  const memo = window.memo || {
    load: async () => { try { return JSON.parse(localStorage.getItem('memotop')) || {}; } catch { return {}; } },
    save: (d) => { try { localStorage.setItem('memotop', JSON.stringify(d)); } catch {} },
    notify: (t, b) => console.log('[notify]', t, b),
    hide: () => {},
    onShown: () => {},
  };

  const $ = (id) => document.getElementById(id);
  const els = {
    list: $('list'), doneList: $('doneList'), doneBox: $('doneBox'), doneLabel: $('doneLabel'),
    input: $('input'), form: $('form'), count: $('count'), empty: $('empty'),
    pomo: $('pomo'), time: $('pomoTime'), phase: $('pomoPhase'), focus: $('pomoFocus'),
    fill: $('pomoFill'), toggle: $('pomoToggle'), reset: $('pomoReset'),
  };

  let state = { tasks: [], focusId: null, pomo: resetPomo() };

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const persist = () => memo.save({ tasks: state.tasks, focusId: state.focusId, pomo: state.pomo });
  const fmtClock = (ts) => new Date(ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const fmtTimer = (ms) => {
    const s = Math.ceil(ms / 1000);
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };
  const isToday = (ts) => new Date(ts).toDateString() === new Date().toDateString();

  // ---------- Tâches ----------
  function addTask(text) {
    const { title, remindAt } = parseInput(text, new Date());
    if (!title) return;
    state.tasks.unshift({ id: uid(), title, done: false, remindAt, notified: false, pomos: 0, createdAt: Date.now() });
    persist(); render();
  }
  const find = (id) => state.tasks.find((t) => t.id === id);

  function toggleDone(id) {
    const t = find(id); if (!t) return;
    t.done = !t.done;
    if (t.done && state.focusId === id) state.focusId = null;
    persist(); render();
  }
  function remove(id) {
    state.tasks = state.tasks.filter((t) => t.id !== id);
    if (state.focusId === id) state.focusId = null;
    persist(); render();
  }
  function setFocus(id) {
    state.focusId = state.focusId === id ? null : id;
    persist(); render();
  }
  function rename(id, text) {
    const t = find(id); if (!t) return;
    const { title, remindAt } = parseInput(text, new Date());
    if (!title) return render();
    t.title = title;
    if (remindAt) { t.remindAt = remindAt; t.notified = false; }
    persist(); render();
  }

  function taskEl(t) {
    const li = document.createElement('li');
    li.className = 'task' + (t.id === state.focusId ? ' focus' : '');
    li.dataset.id = t.id;

    const check = document.createElement('button');
    check.className = 'check';
    check.textContent = t.done ? '◆' : '◇';
    check.title = t.done ? 'Rouvrir' : 'Accomplir';
    check.onclick = () => toggleDone(t.id);

    const title = document.createElement('span');
    title.className = 'title';
    title.textContent = t.title;
    title.title = t.done ? '' : 'Clic : mettre en focus · Double-clic : modifier';
    if (!t.done) {
      title.onclick = (e) => { if (title.isContentEditable) return; if (e.detail === 1) setTimeout(() => { if (!title.isContentEditable) setFocus(t.id); }, 220); };
      title.ondblclick = () => startEdit(title, t);
    }

    const badges = document.createElement('span');
    badges.className = 'badges';
    if (t.remindAt && !t.done) {
      const r = document.createElement('span');
      r.className = 'remind' + (t.remindAt <= Date.now() ? ' due' : '');
      r.textContent = (isToday(t.remindAt) ? '' : 'dem. ') + fmtClock(t.remindAt);
      r.title = 'Rappel le ' + new Date(t.remindAt).toLocaleString('fr-FR');
      badges.append(r);
    }
    if (t.pomos) {
      const p = document.createElement('span');
      p.className = 'pomos';
      p.textContent = '●'.repeat(Math.min(t.pomos, 8)) + (t.pomos > 8 ? '+' : '');
      p.title = `${t.pomos} pomodoro${t.pomos > 1 ? 's' : ''}`;
      badges.append(p);
    }

    const actions = document.createElement('span');
    actions.className = 'actions';
    if (!t.done) {
      const f = document.createElement('button');
      f.className = 'icon-btn'; f.textContent = '✦'; f.title = 'Focus pomodoro';
      f.onclick = () => setFocus(t.id);
      actions.append(f);
    }
    const del = document.createElement('button');
    del.className = 'icon-btn del'; del.textContent = '✕'; del.title = 'Supprimer';
    del.onclick = () => remove(t.id);
    actions.append(del);

    li.append(check, title, badges, actions);
    return li;
  }

  function startEdit(el, t) {
    el.contentEditable = 'true';
    el.focus();
    document.getSelection().selectAllChildren(el);
    const finish = (commit) => {
      el.contentEditable = 'false';
      el.onblur = el.onkeydown = null;
      commit ? rename(t.id, el.textContent) : render();
    };
    el.onkeydown = (e) => {
      if (e.key === 'Enter') { e.preventDefault(); finish(true); }
      if (e.key === 'Escape') { e.stopPropagation(); finish(false); }
    };
    el.onblur = () => finish(true);
  }

  function render() {
    const open = state.tasks.filter((t) => !t.done);
    const done = state.tasks.filter((t) => t.done);
    els.list.replaceChildren(...open.map(taskEl));
    els.doneList.replaceChildren(...done.map(taskEl));
    els.doneBox.hidden = done.length === 0;
    els.doneLabel.textContent = `Accomplies · ${done.length}`;
    els.count.textContent = open.length ? `· ${open.length}` : '';
    els.empty.hidden = state.tasks.length > 0;
    renderPomo();
  }

  // ---------- Pomodoro ----------
  const PHASE_LABEL = { idle: 'En veille', work: 'Concentration', break: 'Repos' };

  function renderPomo() {
    const p = state.pomo, now = Date.now();
    const left = remaining(p, now);
    const total = p.phase === 'break' ? POMO.break : POMO.work;
    const paused = p.pausedLeft != null;
    els.pomo.dataset.phase = p.phase;
    els.time.textContent = fmtTimer(left);
    els.phase.textContent = PHASE_LABEL[p.phase] + (paused ? ' · en pause' : '');
    els.fill.style.width = p.phase === 'idle' ? '0%' : `${((total - left) / total) * 100}%`;
    els.toggle.textContent = p.endsAt != null ? '❚❚' : '▶';
    const f = state.focusId && find(state.focusId);
    els.focus.textContent = f ? f.title : (p.phase === 'break' ? 'Respire, lève-toi.' : 'Choisis une tâche ✦');
    document.title = p.endsAt != null ? `${fmtTimer(left)} · Memotop` : 'Memotop';
  }

  function chime() {
    try {
      const ctx = new AudioContext();
      [[659.25, 0], [987.77, 0.18], [1318.5, 0.36]].forEach(([freq, delay]) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = freq;
        g.gain.setValueAtTime(0, ctx.currentTime + delay);
        g.gain.linearRampToValueAtTime(0.18, ctx.currentTime + delay + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + 1.6);
        o.connect(g).connect(ctx.destination);
        o.start(ctx.currentTime + delay); o.stop(ctx.currentTime + delay + 1.7);
      });
      setTimeout(() => ctx.close(), 2500);
    } catch {}
  }

  function onFinished(kind) {
    chime();
    els.pomo.classList.remove('finished'); void els.pomo.offsetWidth; els.pomo.classList.add('finished');
    if (kind === 'work') {
      const f = state.focusId && find(state.focusId);
      if (f) f.pomos = (f.pomos || 0) + 1;
      memo.notify('✦ Pomodoro accompli', f ? `« ${f.title} » — 5 min de repos.` : '5 minutes de repos.');
    } else {
      memo.notify('✦ Fin du repos', 'Prêt pour un nouveau pomodoro ?');
    }
    persist(); render();
  }

  els.toggle.onclick = () => {
    const now = Date.now();
    state.pomo = state.pomo.endsAt != null ? pausePomo(state.pomo, now) : startPomo(state.pomo, now);
    persist(); renderPomo();
  };
  els.reset.onclick = () => { state.pomo = resetPomo(); persist(); renderPomo(); };

  // ---------- Rappels ----------
  function checkReminders() {
    const now = Date.now();
    let changed = false;
    for (const t of state.tasks) {
      if (t.remindAt && !t.done && !t.notified && t.remindAt <= now) {
        t.notified = true; changed = true;
        memo.notify('⏰ Rappel', t.title);
        chime();
      }
    }
    if (changed) { persist(); render(); }
  }

  // ---------- Boucle & événements ----------
  setInterval(() => {
    const r = tick(state.pomo, Date.now());
    if (r.finished) { state.pomo = r.state; onFinished(r.finished); }
    else renderPomo();
  }, 1000);
  setInterval(checkReminders, 15000);

  els.form.onsubmit = (e) => { e.preventDefault(); addTask(els.input.value); els.input.value = ''; };
  $('hideBtn').onclick = () => memo.hide();
  $('clearDone').onclick = (e) => {
    e.preventDefault(); e.stopPropagation();
    state.tasks = state.tasks.filter((t) => !t.done); persist(); render();
  };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') memo.hide();
  });
  memo.onShown(() => { els.input.focus(); render(); });

  // ---------- Démarrage ----------
  memo.load().then((d) => {
    state = {
      tasks: Array.isArray(d.tasks) ? d.tasks : [],
      focusId: d.focusId || null,
      pomo: d.pomo && d.pomo.phase ? d.pomo : resetPomo(),
    };
    // Un pomodoro terminé pendant que l'app était fermée : on avance sans fêter.
    let r = tick(state.pomo, Date.now());
    while (r.finished) { state.pomo = r.state; r = tick(state.pomo, Date.now()); }
    render();
    checkReminders();
    els.input.focus();
  });
})();
