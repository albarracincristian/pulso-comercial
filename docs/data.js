// Datos generados desde cero. La semilla fija permite repetir la misma reunión.
export const cut = { year: 2026, month: 11, day: 18 };
export const months = 'Ene Feb Mar Abr May Jun Jul Ago Sep Oct Nov Dic'.split(' ');
export const daysIn = (year, month) => new Date(Date.UTC(year, month, 0)).getUTCDate();
export const exceptions = new Set(['2024-11-18', '2025-11-24', '2026-11-23']);

export function weight(year, month, day) {
  const date = new Date(Date.UTC(year, month - 1, day));
  if (exceptions.has(date.toISOString().slice(0, 10))) return 0;
  return [0, 1, 1, 1, 1, 1, 0.5][date.getUTCDay()];
}

export function workdays(year, month, end = daysIn(year, month)) {
  let total = 0;
  for (let d = 1; d <= end; d++) total += weight(year, month, d);
  return total;
}

function random(seed) {
  let state = seed;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const products = [
  ['Cervezas', 'Bruma', 0.42, 1860],
  ['Cervezas', 'Faro Sur', 0.24, 2430],
  ['Sin alcohol', 'Senda', 0.20, 1150],
  ['Aguas', 'Naciente', 0.14, 880]
];
const channels = ['Proximidad', 'Autoservicios', 'Gastronomía', 'Mayoristas'];
const reps = ['Ruta 01', 'Ruta 02', 'Ruta 03', 'Ruta 04', 'Ruta 05', 'Ruta 06'];
const season = [1.28, 1.17, 1, 0.88, 0.81, 0.76, 0.82, 0.92, 0.95, 1.05, 1.14, 1.45];

export function generate(seed = 73021) {
  const rand = random(seed);
  const rows = [];
  for (let year = 2024; year <= cut.year; year++) {
    for (let month = 1; month <= (year === cut.year ? cut.month : 12); month++) {
      const open = year === cut.year && month === cut.month;
      const limit = open ? cut.day : daysIn(year, month);
      const days = Array.from({ length: limit }, (_, i) => i + 1)
        .filter(day => weight(year, month, day) > 0);
      for (let client = 1; client <= 420; client++) {
        const c = [0, 0, 1, 0, 2, 0, 1, 3, 0, 2, 1][client % 11];
        const rep = reps[client % reps.length];
        const team = client % reps.length < 3 ? 'Norte' : 'Sur';
        // En el mes abierto cae la frecuencia de compra del canal de proximidad.
        const pressure = open && c === 0;
        if (rand() < (pressure ? 0.28 : 0.09)) continue;
        for (const [unit, brand, chance, price] of products) {
          for (let visit = 0; visit < (open ? 3 : 5); visit++) {
            if (rand() >= chance * (pressure ? 0.64 : 1)) continue;
            const day = days[Math.floor(rand() * days.length)];
            const units = Math.max(1, Math.round((12 + rand() * 46) * season[month - 1] *
              [1, 1.65, 0.86, 3.4][c] * weight(year, month, day)));
            const liters = units * (unit === 'Cervezas' ? 5 : 9);
            const amount = Math.round(liters * price * (1.19 ** (year - 2024)));
            const sale = { year, month, day, client, unit, brand, channel: channels[c],
              team, rep, liters, amount };
            rows.push(sale);
            if (rand() < 0.018) rows.push({ ...sale, liters: -liters, amount: -amount });
          }
        }
      }
    }
  }
  return rows;
}
