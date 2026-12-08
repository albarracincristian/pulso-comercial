import test from 'node:test';
import assert from 'node:assert/strict';
import { generate, workdays, weight, cut } from '../docs/data.js';
import { totals, select, period, history, project, ratio, growth, planning, allocate, breakdown } from '../docs/metrics.js';
import { chart } from '../docs/chart.js';

const rows = generate();
const p = period(rows, 11);

test('La población es reproducible y respeta el corte de venta', () => {
  assert.equal(rows.length, 67272);
  assert.deepEqual(generate().slice(-10), rows.slice(-10));
  assert.ok(rows.every(r => r.year < cut.year || r.month < 11 || (r.month === 11 && r.day <= 18)));
});

test('CCC netea las devoluciones y deduplica por cliente', () => {
  const data = [[1,20],[1,80],[2,50],[2,-50],[3,-10]].map(([client,liters])=>({client,liters,amount:liters*5}));
  assert.deepEqual(totals(data), {hl:0.9, amount:450, ccc:1});
});

test('La variación sin base se mantiene indefinida', () => {
  assert.equal(ratio(3,0),null);
  assert.equal(growth(34,null),null);
  assert.equal(growth(0,7),-1);
});

test('El comparativo usa el mismo corte y excluye ventas posteriores', () => {
  assert.equal(p.prior.hl,3670.49);
  assert.ok(totals(p.previous).hl > p.prior.hl);
  const future = { ...p.current[0], day:19, liters:100000 };
  assert.deepEqual(period([...rows,future],11).actual,p.actual);
});

test('Calendario, media jornada, descanso y cierre mensual', () => {
  assert.equal(weight(2026,11,7),0.5);
  assert.equal(weight(2026,11,8),0);
  assert.equal(weight(2026,11,23),0);
  assert.equal(workdays(2026,11,18),14);
  assert.equal(workdays(2026,11),22);
  assert.equal(project(100,0,22),null);
  assert.equal(project(100,22,22),100);
  assert.equal(project(100,23,22),null);
  assert.equal(Math.round(p.forecast),5146);
});

test('Las cifras destacadas en el caso surgen del generador', () => {
  assert.deepEqual(p.actual,{hl:3274.73,amount:722950118,ccc:325});
  assert.equal(p.prior.ccc,375);
  assert.equal((growth(p.actual.amount,p.prior.amount)*100).toFixed(1),'6.9');
  assert.equal((growth(p.actual.hl,p.prior.hl)*100).toFixed(1),'-10.8');
  assert.equal((growth(p.actual.ccc,p.prior.ccc)*100).toFixed(1),'-13.3');
});

test('Los canales reconcilian el volumen y aíslan la caída', () => {
  const channels = breakdown(rows,11,'channel');
  assert.equal(channels.reduce((n,r)=>n+r.hl,0).toFixed(2),p.actual.hl.toFixed(2));
  assert.equal(channels.find(r=>r.name==='Proximidad').delta.toFixed(2),'-432.31');
});

test('Peso UM y Peso YTD conservan solo la unidad en la base', () => {
  const base = history(rows,{unit:'Cervezas'},11).at(-1);
  const item = history(rows,{unit:'Cervezas',brand:'Bruma'},11).at(-1);
  assert.equal(base.weight,1);
  assert.equal(item.weight,item.hl/base.hl);
  assert.equal(item.ytdWeight,item.ytd/base.ytd);
  assert.equal(item.ytdCoverage,item.visits/base.visits);
  assert.notEqual(item.weight,item.ytdWeight);
});

test('El cliente repetido suma una vez por mes en el acumulado', () => {
  const demo = [1,1,2].map(month=>({year:2026,month,day:1,client:1,liters:100,amount:1}));
  const result = history(demo,{},2).at(-1);
  assert.equal(result.visits,2);
  assert.equal(result.ccc,1);
  assert.equal(result.ytd,3);
});

test('El reparto conserva la meta, resuelve empates y rechaza pesos inválidos', () => {
  assert.deepEqual(allocate(5,[1,1,1]),[2,2,1]);
  assert.equal(allocate(5,[0,0]),null);
  assert.throws(()=>allocate(5,[1,-1]),RangeError);
  for (let goal=1;goal<=300;goal++) {
    assert.equal(allocate(goal,[3,17,23,7,13]).reduce((a,b)=>a+b,0),goal);
  }
});

test('Enero usa los tres meses previos del año anterior, sin incluir enero', () => {
  const plan = planning(rows,1,6000);
  const q4 = totals(rows.filter(r=>r.year===2025 && r.month>=10));
  assert.equal(plan.reduce((n,r)=>n+r.base,0).toFixed(2),q4.hl.toFixed(2));
  assert.equal(plan.reduce((n,r)=>n+r.goal,0),6000);
});

test('Todas las opciones de mes, marca y equipo generan series válidas', () => {
  for (const brand of new Set(rows.map(r=>r.brand))) for(const team of ['Norte','Sur']) {
    const data=select(rows,{brand,team});
    for(let month=1;month<=11;month++) {
      const view=period(data,month);
      assert.doesNotMatch(chart(view,month),/NaN|Infinity|undefined/);
      if(month<11)assert.ok(Math.abs(view.forecast-view.actual.hl)<1e-9);
    }
  }
});
