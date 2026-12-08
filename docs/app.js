import { cut, generate, months } from './data.js';
import { breakdown, growth, history, period, planning, ratio, select, totals } from './metrics.js';
import { chart, fmt, money, pct } from './chart.js';

const rows = generate();
const $ = id => document.getElementById(id);
const labels = { unit: 'Unidad de negocio', brand: 'Marca', channel: 'Canal', team: 'Equipo' };
const state = { month: cut.month, view: 'summary', filters: {}, goal: null };
const titles = { summary: 'Desempeño comercial', history: 'Históricos de venta y cobertura', team: 'Objetivos por ruta' };
let csvRows = [];

function dropdown(key, label, options, selected) {
  return `<label>${label}<select name="${key}">${options.map(([v, name]) =>
    `<option value="${v}" ${v === selected ? 'selected' : ''}>${name}</option>`).join('')}</select></label>`;
}
function renderFilters() {
  const monthList = months.slice(0, cut.month).map((m, i) => [i + 1, m + ' 2026']).reverse();
  const controls = [dropdown('month', 'Período', monthList, state.month)];
  for (const [key, label] of Object.entries(labels)) {
    const pool = key === 'brand' ? select(rows, { unit: state.filters.unit }) : rows;
    const weights = new Map();
    for (const r of pool) if (r.year === cut.year) weights.set(r[key], (weights.get(r[key]) || 0) + r.liters);
    const options = [...weights].sort((a, b) => b[1] - a[1]).map(([v]) => [v, v]);
    controls.push(dropdown(key, label, [['', 'Todos'], ...options], state.filters[key]));
  }
  $('filters').innerHTML = controls.join('') + '<button type="reset">Restablecer</button>';
}
const signed = (n, format = pct) => Number.isFinite(n) ? (n > 0 ? '+' : '') + format(n) : '—';
const change = n => `<b class="${n > 0 ? 'pos' : n < 0 ? 'neg' : ''}">${signed(n)}</b>`;
const card = (label, value, note) => `<article><span>${label}</span><strong>${value}</strong><small>${note}</small></article>`;
function table(title, description, headers, body) {
  csvRows.push([title], headers, ...body.map(row => row.map(v => String(v).replace(/<[^>]*>/g, ''))), []);
  return `<section><h2>${title}</h2><p class="subtitle">${description}</p>
    <div class="scroll" tabindex="0" role="region" aria-label="${title}"><table aria-label="${title}">
    <thead><tr>${headers.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead>
    <tbody>${body.map(row => `<tr>${row.map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div></section>`;
}

function summary(data, p) {
  const { actual, prior, elapsed, full, day, end } = p;
  const channels = breakdown(data, state.month, 'channel');
  const open = day < end;
  const diff = key => change(growth(actual[key], prior[key])) + ' vs. año anterior';
  const cards = card('Volumen vendido', fmt(actual.hl, 1) + ' HL', diff('hl')) +
    card('Facturación', money(actual.amount), diff('amount')) +
    card('Clientes con compra', fmt(actual.ccc), diff('ccc')) +
    card(open ? 'Cierre proyectado' : 'Cierre real', fmt(p.forecast, 1) + ' HL',
      fmt(elapsed, 1) + ' de ' + fmt(full, 1) + ' jornadas');
  const mix = channels.map(r => {
    const share = ratio(r.hl, actual.hl);
    return `<div class="mixrow"><div class="between"><span>${r.name}</span><b>${pct(share)}</b></div>
      <div class="track"><div style="width:${(share || 0) * 100}%"></div></div></div>`;
  }).join('');
  const primary = [...channels].sort((a,b) => Math.abs(b.delta) - Math.abs(a.delta))[0];
  const insight = primary ? `<p class="insight"><b>${primary.name}</b> registra la mayor variación en volumen del conjunto seleccionado
    (${signed(primary.delta, n => fmt(n, 1))} HL). La diferencia total es de <b>${signed(actual.hl-prior.hl, n=>fmt(n,1))} HL</b> frente al mismo corte de 2025.</p>` : '';
  const detail = table('Resultado por canal', 'Acumulado al ' + day + ' de ' + months[state.month-1].toLowerCase() + ' · Facturación en millones de ARS',
    ['Canal','HL 2026','HL 2025','Var. interanual','Clientes','Facturación','Cierre HL'],
    channels.map(r => [r.name,fmt(r.hl,1),fmt(r.last,1),change(r.change),fmt(r.ccc),money(r.amount),fmt(r.forecast,1)]));
  return `<div class="cards">${cards}</div><div class="visuals">
    <section><div class="between"><h2>Volumen acumulado</h2><span class="tag">HL · Día del mes</span></div>
    <div class="legend"><i>Venta 2026</i><i>Venta 2025</i>${open ? '<i>Proyección</i>' : ''}</div>${chart(p, state.month)}</section>
    <section><h2>Mix por canal</h2><p class="subtitle">Participación en los HL seleccionados</p>${mix}</section>
    </div>${insight}${detail}
    <details><summary>Cómo leer el corte y la proyección</summary>
    <p>La línea gris muestra el mismo mes completo de 2025. Los porcentajes comparan hasta el mismo día en ambos años. Cada cliente cuenta una vez si su volumen neto es positivo.</p>
    <p>El cierre supone que se mantiene el ritmo por jornada comercial. Los sábados cuentan medio día. El calendario de ejemplo contempla descansos ficticios. Los importes son nominales.</p></details>`;
}

function historic(p) {
  const values = history(rows, state.filters, state.month);
  const base = state.filters.unit || 'todas las unidades';
  const end = p.day + ' de ' + months[state.month-1].toLowerCase();
  const opening = `<p class="insight"><b>Base de participación · ${base}</b>. El denominador conserva solo la unidad de negocio. Elegí una marca, un canal o un equipo para medir su participación.</p>`;
  const headers = ['Año', 'Mes al corte', 'Acum. YTD', 'Peso UM', 'Peso YTD', 'Var. YTD vs. AA'];
  function series(title, note, monthKey, ytdKey, shareKey, cumKey, digits) {
    return table(title, note, headers, values.map((r,i) =>
      [r.year,fmt(r[monthKey],digits),fmt(r[ytdKey],digits),pct(r[shareKey]),pct(r[cumKey]),
        i ? change(growth(r[ytdKey], values[i-1][ytdKey])) : '—']));
  }
  return opening + series('Volumen en HL', 'Mismo corte al ' + end + ' de cada año.', 'hl','ytd','weight','ytdWeight',1) +
    series('Clientes con compra', 'El acumulado suma clientes por mes. Un cliente activo en tres meses aporta tres al YTD.', 'ccc','visits','coverage','ytdCoverage',0) +
    '<details><summary>Qué significan UM, YTD y AA</summary><p>UM corresponde al mes seleccionado. YTD acumula desde enero hasta el corte. AA es el año anterior. Un guion indica que falta una base válida.</p></details>';
}

function team(data, p) {
  const goal = state.goal ?? Math.round(totals(p.previous).hl * 1.05);
  const plan = planning(data, state.month, goal);
  const gap = goal - p.forecast;
  return `<section><h2>Simulador de objetivos</h2>
    <p class="subtitle">La meta sugerida supera en 5 % el volumen del mismo mes completo de 2025. Podés modificarla para la selección actual.</p>
    <form class="actions" id="target"><label>Meta total en HL<input type="number" name="goal" required min="1" max="1000000" step="1" value="${goal}"></label>
    <button>Distribuir meta</button></form>
    <p>${p.day === p.end ? 'Cierre real' : 'Cierre proyectado'} de <b>${fmt(p.forecast,1)} HL</b> · ${gap>0?'Faltan':'Excedente de'} ${fmt(Math.abs(gap),1)} HL para la meta.</p></section>` +
    table('Distribución por ruta', 'Participación en los tres meses cerrados previos. El redondeo conserva el total asignado.',
      ['Ruta','Base de 3 meses (HL)','Meta HL','Real HL','Cierre HL','Cierre / meta'],
      plan.map(r=>[r.name,fmt(r.base,1),fmt(r.goal),fmt(r.hl,1),fmt(r.forecast,1),pct(ratio(r.forecast,r.goal))])) +
      `<p class="insight">Meta distribuida · <b>${plan.some(r=>r.goal!=null) ? fmt(plan.reduce((s,r)=>s+r.goal,0))+' HL' : 'Sin base histórica'}</b>. Los cambios duran hasta modificar los filtros o recargar la página.</p>`;
}

function render() {
  const { month, filters, view } = state;
  const data = select(rows, filters), p = period(data, month);
  $('heading').textContent = titles[view];
  for (const button of document.querySelectorAll('nav button')) button.setAttribute('aria-pressed', String(button.dataset.view === view));
  csvRows = [['Pulso Comercial',titles[view],'Datos sintéticos',p.day + '/' + month + '/2026'],
    ...Object.entries(labels).map(([key, label]) => [label, filters[key] || 'Todos']), []];
  $('report').innerHTML = view === 'summary' ? summary(data,p) : view === 'history' ? historic(p) : team(data,p);
}
$('filters').onchange = ({ target }) => {
  if (target.name === 'month') state.month = Number(target.value);
  else state.filters[target.name] = target.value;
  if (target.name === 'unit') {
    state.filters.brand = '';
    renderFilters();
    $('filters').elements.unit.focus();
  }
  state.goal = null;
  render();
};
$('filters').onreset = e => {
  e.preventDefault();
  Object.assign(state,{month:cut.month,filters:{},goal:null});
  renderFilters();
  render();
};
document.querySelector('nav').onclick = e => {
  if (!e.target.dataset.view) return;
  state.view = e.target.dataset.view;
  render();
};
$('report').onsubmit = e => {
  e.preventDefault();
  state.goal = Number(new FormData(e.target).get('goal'));
  render();
  $('target').elements.goal.focus();
};
$('export').onclick = () => {
  const csv = csvRows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'pulso-' + state.view + '-2026-' + state.month + '.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
};
renderFilters();
render();
