const test = require('node:test');
const assert = require('node:assert');
const { parseInput, POMO, startPomo, pausePomo, resetPomo, tick, remaining, clampMinutes, durations } = require('../src/core');

const at = (h, m = 0, d = 27) => new Date(2026, 10, d, h, m, 0, 0);

test('parseInput: rappel @15h plus tard dans la journée', () => {
  const r = parseInput('Appeler X @15h', at(10));
  assert.deepStrictEqual(r, { title: 'Appeler X', remindAt: at(15).getTime() });
});

test('parseInput: heure passée → lendemain', () => {
  const r = parseInput('Appeler X @15h', at(16));
  assert.strictEqual(r.remindAt, at(15, 0, 28).getTime());
});

test('parseInput: formats @9:05 et @14h30', () => {
  assert.strictEqual(parseInput('a @9:05', at(8)).remindAt, at(9, 5).getTime());
  assert.strictEqual(parseInput('b @14h30', at(8)).remindAt, at(14, 30).getTime());
});

test('parseInput: sans rappel, et heure invalide ignorée', () => {
  assert.deepStrictEqual(parseInput('  Juste une note  ', at(8)), { title: 'Juste une note', remindAt: null });
  assert.strictEqual(parseInput('x @27h', at(8)).remindAt, null);
});

test('pomodoro: démarrage, pause, reprise', () => {
  const t0 = at(10).getTime();
  let s = startPomo(resetPomo(), t0);
  assert.strictEqual(s.phase, 'work');
  assert.strictEqual(remaining(s, t0), POMO.work);
  s = pausePomo(s, t0 + 60e3);
  assert.strictEqual(remaining(s, t0 + 10 * 60e3), POMO.work - 60e3);
  s = startPomo(s, t0 + 10 * 60e3);
  assert.strictEqual(remaining(s, t0 + 10 * 60e3), POMO.work - 60e3);
});

test('pomodoro: fin du travail → pause, fin de pause → idle', () => {
  const t0 = at(10).getTime();
  let s = startPomo(resetPomo(), t0);
  let r = tick(s, t0 + POMO.work + 1);
  assert.strictEqual(r.finished, 'work');
  assert.strictEqual(r.state.phase, 'break');
  r = tick(r.state, t0 + POMO.work + POMO.break + 2);
  assert.strictEqual(r.finished, 'break');
  assert.strictEqual(r.state.phase, 'idle');
  assert.strictEqual(tick(r.state, t0 + 1e9).finished, null);
});

test('pomodoro: durées personnalisées', () => {
  const t0 = at(10).getTime();
  const d = durations({ work: 50, break: 10 });
  assert.deepStrictEqual(d, { work: 50 * 60e3, break: 10 * 60e3 });
  assert.strictEqual(remaining(resetPomo(), t0, d), d.work);
  let s = startPomo(resetPomo(), t0, d);
  assert.strictEqual(s.total, d.work);
  assert.strictEqual(tick(s, t0 + 25 * 60e3 + 1, d).finished, null);
  const r = tick(s, t0 + d.work, d);
  assert.strictEqual(r.finished, 'work');
  assert.strictEqual(r.state.endsAt, t0 + d.work + d.break);
  assert.strictEqual(r.state.total, d.break);
});

test('durations: valeurs invalides → valeurs par défaut', () => {
  assert.deepStrictEqual(durations(), { work: POMO.work, break: POMO.break });
  assert.deepStrictEqual(durations({ work: 0, break: 'x' }), { work: POMO.work, break: POMO.break });
  assert.strictEqual(clampMinutes(181, 25), 25);
  assert.strictEqual(clampMinutes('12.4', 25), 12);
});
