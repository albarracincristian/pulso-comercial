import { cut, daysIn, workdays } from './data.js';

export const ratio = (value, base) =>
  Number.isFinite(value) && Number.isFinite(base) && base !== 0 ? value / base : null;
export function growth(value, base) {
  const share = ratio(value, base);
  return share === null ? null : share - 1;
}

export function totals(rows) {
  let liters = 0, amount = 0;
  const buyers = new Map();
  for (const row of rows) {
    liters += row.liters;
    amount += row.amount;
    buyers.set(row.client, (buyers.get(row.client) ?? 0) + row.liters);
  }
  return { hl: liters / 100, amount, ccc: [...buyers.values()].filter(v => v > 0).length };
}

export function select(rows, filters) {
  const active = Object.entries(filters).filter(([, value]) => value);
  return rows.filter(row => active.every(([key, value]) => row[key] === value));
}

export function project(value, elapsed, full) {
  return Number.isFinite(value) && elapsed > 0 && full >= elapsed ? value * full / elapsed : null;
}

export function period(rows, month) {
  const year = cut.year;
  const end = daysIn(year, month);
  const day = month === cut.month ? cut.day : end;
  const current = rows.filter(r => r.month === month && r.year === year && r.day <= day);
  const previous = rows.filter(r => r.month === month && r.year === year - 1);
  const last = previous.filter(r => r.day <= day);
  const elapsed = workdays(year, month, day), full = workdays(year, month);
  const actual = totals(current), prior = totals(last);
  return { current, previous, actual, prior, day, end, elapsed, full,
    forecast: project(actual.hl, elapsed, full),
    revenueForecast: project(actual.amount, elapsed, full) };
}

// La base conserva la unidad. Cada mes se netean devoluciones antes de contar clientes.
export function history(rows, filters, month) {
  const unitRows = select(rows, { unit: filters.unit });
  const subset = select(unitRows, filters);
  return [2024, 2025, 2026].map(year => {
    const sum = data => {
      const values = [];
      for (let m = 1; m <= month; m++) {
        const end = m === cut.month ? cut.day : daysIn(year, m);
        values.push(totals(data.filter(r => r.year === year && r.month === m && r.day <= end)));
      }
      const accumulated = key => values.reduce((n, value) => n + value[key], 0);
      return { ...values.at(-1), ytd: accumulated('hl'), visits: accumulated('ccc') };
    };
    const actual = sum(subset), base = sum(unitRows);
    return { year, ...actual, weight: ratio(actual.hl, base.hl), ytdWeight: ratio(actual.ytd, base.ytd),
      coverage: ratio(actual.ccc, base.ccc), ytdCoverage: ratio(actual.visits, base.visits) };
  });
}

export function breakdown(rows, month, key) {
  return [...new Set(rows.map(r => r[key]))].map(name => {
    const p = period(rows.filter(r => r[key] === name), month);
    return { name, ...p.actual, last: p.prior.hl, change: growth(p.actual.hl, p.prior.hl),
      delta: p.actual.hl - p.prior.hl, forecast: p.forecast };
  }).sort((a, b) => b.hl - a.hl);
}

// Método de restos mayores. El redondeo por ruta conserva la meta total entera.
export function allocate(goal, weights) {
  if (!Number.isSafeInteger(goal) || goal < 0 ||
    weights.some(w => !Number.isFinite(w) || w < 0)) throw new RangeError('Meta o pesos inválidos');
  const base = weights.reduce((a, b) => a + b, 0);
  if (!base) return null;
  const exact = weights.map(w => w * goal / base);
  const result = exact.map(Math.floor);
  const pending = goal - result.reduce((a, b) => a + b, 0);
  const order = exact.map((v, i) => ({ i, rest: v - result[i] }))
    .sort((a, b) => b.rest - a.rest || a.i - b.i);
  for (const { i } of order.slice(0, pending)) result[i]++;
  return result;
}

export function planning(rows, month, goal) {
  const index = cut.year * 12 + month;
  const reps = breakdown(rows, month, 'rep');
  const recent = rows.filter(r => {
    const age = index - (r.year * 12 + r.month);
    return age >= 1 && age <= 3;
  });
  const weights = reps.map(r => Math.max(0, totals(recent.filter(t => t.rep === r.name)).hl));
  const targets = allocate(goal, weights);
  return reps.map((r, i) => ({ ...r, base: weights[i], goal: targets?.[i] ?? null }));
}
