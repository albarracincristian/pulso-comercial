import { workdays } from './data.js';

export const fmt = (n, digits = 0) => Number.isFinite(n)
  ? n.toLocaleString('es-AR', { minimumFractionDigits: digits, maximumFractionDigits: digits }) : '—';
export const pct = n => Number.isFinite(n) ? fmt(n * 100, 1) + ' %' : '—';
export const money = n => Number.isFinite(n) ? '$' + fmt(n / 1e6, 1) + ' M' : '—';

function running(rows, days) {
  const values = Array(days + 1).fill(0);
  for (const row of rows) values[row.day] += row.liters;
  let liters = 0;
  return values.map(v => (liters += v) / 100);
}

export function chart(period, month) {
  const { current, previous, day, end, elapsed, actual } = period;
  const now = running(current, day), last = running(previous, end);
  const projected = Array.from({ length: end - day + 1 }, (_, i) =>
    actual.hl * workdays(2026, month, day + i) / elapsed);
  const max = Math.max(...now, ...last, ...projected, 1);
  const step = 10 ** Math.floor(Math.log10(max / 4));
  const top = Math.ceil(max / 4 / step) * step * 4;
  const x = d => 57 + d * 591 / end, y = v => 206 - 184 * v / top;
  const path = (values, start = 0) => values.map((v, i) =>
    (i ? 'L' : 'M') + x(i + start).toFixed(1) + ',' + y(v).toFixed(1)).join(' ');
  const grid = [0, 1, 2, 3, 4].map(i => `<path d="M57 ${y(i*top/4)}h591" stroke="#e3e9ea"/>
    <text x="47" y="${y(i*top/4)+4}" text-anchor="end">${fmt(i*top/4, top < 4 ? 2 : 0)}</text>`).join('');
  const ticks = [1, 5, 10, 15, 20, 25, end].map(d =>
    `<text x="${x(d)}" y="229" text-anchor="middle">${d}</text>`).join('');
  return `<svg viewBox="0 0 670 244" role="img" aria-label="Volumen acumulado en HL por día. Al día ${day}, ${fmt(actual.hl,1)} HL. Cierre estimado de ${fmt(period.forecast,1)} HL." xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="#12b59c" stop-opacity=".22"/><stop offset="1" stop-color="#12b59c" stop-opacity=".015"/></linearGradient></defs>
    <g font-family="Arial,sans-serif" font-size="12" fill="#596e7d">${grid}${ticks}</g>
    <path d="${path(now)} L${x(day)},206 L57,206 Z" fill="url(#area)"/>
    <g stroke-linejoin="round" stroke-linecap="round" fill="none">
      <path d="${path(last)}" stroke="#94a4bd" stroke-width="2.4"/>
      <path d="${path(now)}" stroke="#007d70" stroke-width="3.3"/>
      <path d="${path(projected,day)}" stroke="#4261cc" stroke-width="2.7" stroke-dasharray="5 5"/>
      <path d="M${x(day)} ${y(actual.hl)}V206" stroke="#007d70" stroke-dasharray="3 5"/>
    </g>
    <circle cx="${x(day)}" cy="${y(actual.hl)}" r="5" fill="#007d70" stroke="white" stroke-width="2"/>
    ${now.slice(1).map((v,i)=>`<rect x="${x(i+.5)}" y="20" width="${591/end}" height="188" fill="transparent"><title>Día ${i+1} · ${fmt(v,1)} HL · Año anterior ${fmt(last[i+1],1)} HL</title></rect>`).join('')}
  </svg>`;
}
