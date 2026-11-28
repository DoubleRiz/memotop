// Logique pure, partagée entre les tests (Node) et l'interface (navigateur).
(function (root) {
  const POMO = { work: 25 * 60e3, break: 5 * 60e3 };

  // Reconnaît un rappel en fin de texte : @15h, @15h30, @15:30, @9:05
  const REMIND_RE = /\s*@(\d{1,2})(?:[h:](\d{2})?)\s*$/i;

  function parseInput(text, now = new Date()) {
    const raw = String(text).trim();
    const m = raw.match(REMIND_RE);
    if (!m) return { title: raw, remindAt: null };
    const h = Number(m[1]);
    const min = m[2] ? Number(m[2]) : 0;
    const title = raw.slice(0, m.index).trim();
    if (h > 23 || min > 59) return { title, remindAt: null };
    const d = new Date(now);
    d.setHours(h, min, 0, 0);
    if (d.getTime() <= now.getTime()) d.setDate(d.getDate() + 1);
    return { title, remindAt: d.getTime() };
  }

  // Durées en millisecondes ; `d` est optionnel partout et vaut POMO par défaut.
  const resetPomo = () => ({ phase: 'idle', endsAt: null, pausedLeft: null });

  function startPomo(s, now, d = POMO) {
    if (s.pausedLeft != null) return { ...s, endsAt: now + s.pausedLeft, pausedLeft: null };
    if (s.phase === 'idle') return { phase: 'work', endsAt: now + d.work, pausedLeft: null, total: d.work };
    return s;
  }

  function pausePomo(s, now) {
    if (s.endsAt == null) return s;
    return { ...s, endsAt: null, pausedLeft: Math.max(0, s.endsAt - now) };
  }

  function remaining(s, now, d = POMO) {
    if (s.pausedLeft != null) return s.pausedLeft;
    if (s.endsAt != null) return Math.max(0, s.endsAt - now);
    return d.work;
  }

  function tick(s, now, d = POMO) {
    if (s.endsAt == null || now < s.endsAt) return { state: s, finished: null };
    if (s.phase === 'work') {
      return { state: { phase: 'break', endsAt: s.endsAt + d.break, pausedLeft: null, total: d.break }, finished: 'work' };
    }
    return { state: resetPomo(), finished: 'break' };
  }

  // Durées réglées par l'utilisateur, en minutes entières de 1 à 180.
  function clampMinutes(v, fallback) {
    const n = Math.round(Number(v));
    return n >= 1 && n <= 180 ? n : fallback;
  }
  function durations(min) {
    const work = clampMinutes(min && min.work, POMO.work / 60e3);
    const brk = clampMinutes(min && min.break, POMO.break / 60e3);
    return { work: work * 60e3, break: brk * 60e3 };
  }

  const api = { POMO, parseInput, resetPomo, startPomo, pausePomo, remaining, tick, clampMinutes, durations };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Core = api;
})(typeof window !== 'undefined' ? window : globalThis);
