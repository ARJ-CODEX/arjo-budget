'use strict';
(function(root){
function esc(s){return String(s==null?'':s).replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]));}
function toCents(v){const n=Number(v);if(!Number.isFinite(n))return NaN;return Math.round(n*100);}
function fmt(cents,currency){if(!Number.isFinite(Number(cents)))return '–';const sign=cents<0?'-':'';const a=Math.abs(Math.round(cents));return sign+(currency||'$')+Math.floor(a/100).toLocaleString('en-US')+'.'+String(a%100).padStart(2,'0');}
function isDate(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(String(s||'')))return false;const y=+s.slice(0,4);if(y<1970||y>9999)return false;const d=new Date(s+'T00:00:00Z');return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===s;}
function monthOf(date){return String(date||'').slice(0,7);}
function shiftMonth(month,delta){const m=/^(\d{4})-(\d{2})$/.exec(String(month||''));if(!m)return month;let total=(+m[1])*12+(+m[2]-1)+delta;total=Math.min(9999*12+11,Math.max(1970*12,total));return Math.floor(total/12)+'-'+String(total%12+1).padStart(2,'0');}
function monthLabel(month){const d=new Date(month+'-02T00:00:00Z');return Number.isNaN(d.getTime())?String(month):d.toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});}
function validateTx(tx){const errors=[];if(!tx||(tx.type!=='income'&&tx.type!=='expense'))errors.push('Type must be income or expense.');
 if(!isDate(tx&&tx.date))errors.push('Date must be a real calendar date.');
 const cents=toCents(tx&&tx.amount);if(!Number.isFinite(cents)||cents<=0||cents>1e12)errors.push('Amount must be more than 0 and at most 10,000,000,000.');
 if(!String((tx&&tx.category)||'').trim())errors.push('Category is required.');return errors;}
function summarize(txs,month){let income=0,spend=0,count=0;const byCat=Object.create(null);
 (txs||[]).forEach(tx=>{if(monthOf(tx.date)!==month)return;count++;const c=Math.abs(Math.round(tx.cents||0));
  if(tx.type==='income')income+=c;else{spend+=c;byCat[tx.category]=(byCat[tx.category]||0)+c;}});
 const left=income-spend;return{income,spend,left,count,byCat,rate:income>0?left/income:null};}
function budgetStatus(byCat,budgets){const cats=new Set([...Object.keys(byCat||{}),...Object.keys(budgets||{})]);
 return Array.from(cats).sort((a,b)=>a.localeCompare(b)).map(cat=>{const spent=(byCat||{})[cat]||0;const limit=Math.max(0,Math.round((budgets||{})[cat]||0));
  return{category:cat,spent,limit,pct:limit>0?spent/limit:null,over:limit>0&&spent>limit};});}
function csvCell(v){let s=String(v==null?'':v);if(/^\s*[=+\-@\t\r]/.test(s))s="'"+s;return /[\",\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}
function toCsv(txs,month){const rows=[['date','type','category','amount','note'].join(',')];
 (txs||[]).filter(tx=>monthOf(tx.date)===month).slice().sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0)
 .forEach(tx=>rows.push([tx.date,tx.type,csvCell(tx.category),((tx.type==='expense'?-1:1)*Math.abs(tx.cents)/100).toFixed(2),csvCell(tx.note)].join(',')));
 return rows.join('\n')+'\n';}
function sanitize(input){if(!input||typeof input!=='object'||Array.isArray(input)||!Array.isArray(input.txs))throw new Error('Invalid budget file.');
 const seen=new Set();
 const txs=input.txs.slice(0,20000).map((t,i)=>{let id=String((t&&t.id)||('tx'+i)).slice(0,40);if(seen.has(id))id=(id+'-'+i).slice(0,40);let n=0;while(seen.has(id))id=(id.slice(0,36)+'-'+(++n)).slice(0,40);seen.add(id);
  return{id,type:t&&t.type==='income'?'income':'expense',date:isDate(t&&t.date)?t.date:'1970-01-01',
  cents:Math.min(1e12,Math.abs(Math.round(Number(t&&t.cents)||0))),
  category:String((t&&t.category)||'Other').trim().slice(0,40)||'Other',note:String((t&&t.note)||'').slice(0,120)};})
  .filter(t=>t.cents>0);
 const budgets=Object.create(null);if(input.budgets!=null){if(typeof input.budgets!=='object'||Array.isArray(input.budgets))throw new Error('Invalid budget file.');
  Object.keys(input.budgets).slice(0,200).forEach(k=>{const key=String(k).trim().slice(0,40);if(!key||key in budgets)return;
  const v=Math.min(1e12,Math.max(0,Math.round(Number(input.budgets[k])||0)));if(v>0)budgets[key]=v;});}
 return{txs,budgets,currency:String(input.currency||'$').slice(0,8)||'$'};}
function defaultData(){return{txs:[],budgets:{},currency:'$'};}
const api={esc,toCents,fmt,isDate,monthOf,shiftMonth,monthLabel,validateTx,summarize,budgetStatus,toCsv,sanitize,defaultData};
if(typeof module!=='undefined'&&module.exports)module.exports=api;root.BudgetCore=api;
})(typeof window!=='undefined'?window:globalThis);
