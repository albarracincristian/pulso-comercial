import { writeFileSync } from 'node:fs';
import { generate } from '../docs/data.js';
import { period, breakdown, growth } from '../docs/metrics.js';
import { fmt, money, pct, chart } from '../docs/chart.js';

const data = generate(), p = period(data,11);
const channels = breakdown(data,11,'channel');
const colors = ['#087e75','#4663bb','#cf782c','#6a8498'];
const cards = [['Volumen vendido',fmt(p.actual.hl,1)+' HL','hl'],['Facturación',money(p.actual.amount),'amount'],
  ['Clientes con compra',fmt(p.actual.ccc),'ccc'],['Cierre proyectado',fmt(p.forecast,1)+' HL',null]];
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1160" height="550" viewBox="0 0 1160 550">
  <rect width="1160" height="550" fill="#f3f6f7" rx="18"/>
  <g font-family="Arial,sans-serif" fill="#142e3b">
    <path d="M0 18Q0 0 18 0H1142Q1160 0 1160 18V78H0Z" fill="#102f3e"/>
    <path d="M29 51L43 31 55 41 69 23" stroke="#5de1bc" stroke-width="6" fill="none" stroke-linecap="round"/>
    <text x="88" y="49" font-size="29" font-weight="bold" fill="white">Pulso <tspan fill="#98dace">Comercial</tspan></text>
    <text x="1130" y="46" font-size="17" text-anchor="end" fill="#d3e7e9">18 NOV 2026   ·   DATOS SINTÉTICOS</text>
    ${cards.map(([name,value,key],i)=>{
      const diff=key ? growth(p.actual[key],p.prior[key]) : null;
      return `<g transform="translate(${24+282*i},98)">
      <rect width="266" height="123" rx="12" fill="${key?'white':'#113d46'}"/>
      <text x="20" y="31" font-size="17" fill="${key?'#536677':'#c4e9e4'}">${name}</text>
      <text x="20" y="72" font-size="33" font-weight="bold" fill="${key?'#142e3b':'white'}">${value}</text>
      <text x="20" y="101" font-size="15" fill="${!key?'#c4e9e4':diff>0?'#007565':'#b5383d'}">${key?(diff>0?'+':'')+pct(diff)+' vs. año anterior':p.elapsed+' de '+p.full+' jornadas'}</text></g>`;
    }).join('')}
    <rect x="24" y="240" width="703" height="289" rx="12" fill="white"/>
    <text x="46" y="274" font-size="20" font-weight="bold">Volumen acumulado en HL</text>
    <text x="398" y="274" font-size="15" fill="#007565">● 2026</text><text x="498" y="274" font-size="15" fill="#65758c">● 2025</text><text x="590" y="274" font-size="15" fill="#425ccc">┄ Proyección</text>
    ${chart(p,11).replace('<svg ', '<svg x="39" y="285" width="670" height="240" ')}
    <rect x="742" y="240" width="394" height="289" rx="12" fill="white"/>
    <text x="766" y="274" font-size="20" font-weight="bold">Mix por canal</text>
    ${channels.map((r,i)=>`<g transform="translate(766,${316+55*i})" font-size="16">
      <text>${r.name}</text><text x="344" text-anchor="end" font-weight="bold">${pct(r.hl/p.actual.hl)}</text>
      <rect y="10" width="344" height="10" rx="5" fill="#eaf0f2"/>
      <rect y="10" width="${344*r.hl/p.actual.hl}" height="10" rx="5" fill="${colors[i]}"/></g>`).join('')}
  </g>
</svg>`;
writeFileSync(new URL('../assets/resumen.svg',import.meta.url), svg + '\n');
