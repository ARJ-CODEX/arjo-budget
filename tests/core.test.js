'use strict';const test=require('node:test');const assert=require('node:assert');const C=require('../src/core.js');
test('summarize exact cents, month isolation, rate',()=>{const s=C.summarize([
 {type:'income',date:'2026-01-05',cents:300000,category:'Salary'},
 {type:'expense',date:'2026-01-06',cents:12345,category:'Groceries'},
 {type:'expense',date:'2026-02-01',cents:999,category:'Groceries'}],'2026-01');
 assert.strictEqual(s.income,300000);assert.strictEqual(s.spend,12345);assert.strictEqual(s.left,287655);
 assert.strictEqual(s.byCat.Groceries,12345);assert.ok(Math.abs(s.rate-287655/300000)<1e-9);});
test('rate null without income; shiftMonth year bounds',()=>{assert.strictEqual(C.summarize([],'2026-01').rate,null);
 assert.strictEqual(C.shiftMonth('2026-01',-1),'2025-12');assert.strictEqual(C.shiftMonth('2026-12',1),'2027-01');
 assert.strictEqual(C.shiftMonth('2026-06',-7),'2025-11');});
test('validateTx rejects bad date/amount/category',()=>{assert.strictEqual(C.validateTx({type:'expense',date:'2026-13-40',amount:-1,category:''}).length,3);
 assert.deepStrictEqual(C.validateTx({type:'income',date:'2026-01-01',amount:'10.005',category:'Pay'}),[]);});
test('budgetStatus over-limit and no-limit',()=>{const r=C.budgetStatus({Food:15000,Fun:500},{Food:10000,Rent:90000});
 const food=r.find(x=>x.category==='Food');assert.strictEqual(food.over,true);assert.strictEqual(food.pct,1.5);
 assert.strictEqual(r.find(x=>x.category==='Fun').pct,null);assert.strictEqual(r.find(x=>x.category==='Rent').spent,0);});
test('csv escapes quotes/commas, signs expenses',()=>{const csv=C.toCsv([{type:'expense',date:'2026-01-02',cents:1050,category:'Food, out',note:'say "hi"'}],'2026-01');
 assert.ok(csv.indexOf('Food, out')>=0);assert.ok(csv.indexOf('-10.50')>=0);});
test('sanitize caps, drops zero, coerces',()=>{assert.throws(()=>C.sanitize(null));
 const s=C.sanitize({txs:[{type:'x',date:'bad',cents:-500,category:'A'},{cents:0}],budgets:{Food:'2000',Bad:-5},currency:'€€€€€€€€€'});
 assert.strictEqual(s.txs.length,1);assert.strictEqual(s.txs[0].type,'expense');assert.strictEqual(s.txs[0].cents,500);
 assert.strictEqual(s.budgets.Food,2000);assert.strictEqual(Object.keys(s.budgets).length,1);assert.strictEqual(s.currency.length,8);});
test('fmt',()=>{assert.strictEqual(C.fmt(123456,'$'),'$1,234.56');assert.strictEqual(C.fmt(-250,'€'),'-€2.50');});

test('regression: real dates, amount cap, proto category, csv formula, dup ids',()=>{
 assert.strictEqual(C.isDate('2026-02-30'),false);assert.strictEqual(C.isDate('2024-02-29'),true);
 assert.ok(C.validateTx({type:'income',date:'2026-01-01',amount:'1e20',category:'x'}).length>0);
 const s=C.summarize([{type:'expense',date:'2026-01-01',cents:500,category:'__proto__'}],'2026-01');
 assert.strictEqual(s.byCat['__proto__'],500);assert.strictEqual({}.polluted,undefined);
 const imp=C.sanitize({txs:[{id:'a',cents:1,date:'2026-01-01'},{id:'a',cents:2,date:'2026-01-01'}],budgets:JSON.parse('{"__proto__":500}')});
 assert.notStrictEqual(imp.txs[0].id,imp.txs[1].id);assert.strictEqual(imp.budgets['__proto__'],500);
 assert.ok(C.toCsv([{type:'expense',date:'2026-01-01',cents:100,category:'=cmd',note:'+2'}],'2026-01').includes("'=cmd"));
 assert.throws(()=>C.sanitize({}));assert.strictEqual(C.shiftMonth('9999-12',1),'9999-12');});
