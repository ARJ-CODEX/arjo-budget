
'use strict';
const $=(s,r)=>(r||document).querySelector(s);
const $$=(s,r)=>Array.from((r||document).querySelectorAll(s));
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
let toastTimer=null;
function toast(msg){let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.className='toast';t.setAttribute('role','status');document.body.appendChild(t);}t.textContent=msg;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.hidden=true;},3800);}
function confirmDialog(title,message,label){return new Promise(resolve=>{const back=document.createElement('div');back.className='modal-back';back.innerHTML='<div class="modal" role="dialog" aria-modal="true"><h3></h3><p></p><div class="row"><button class="btn btn-ghost" data-a="cancel">Cancel</button><button class="btn" data-a="ok"></button></div></div>';back.querySelector('h3').textContent=title;back.querySelector('p').textContent=message;back.querySelector('[data-a="ok"]').textContent=label||'Confirm';const done=v=>{back.remove();document.removeEventListener('keydown',onKey);resolve(v);};const onKey=e=>{if(e.key==='Escape')done(false);};document.addEventListener('keydown',onKey);back.addEventListener('click',e=>{if(e.target===back)done(false);const a=e.target.getAttribute&&e.target.getAttribute('data-a');if(a==='ok')done(true);if(a==='cancel')done(false);});document.body.appendChild(back);back.querySelector('[data-a="cancel"]').focus();});}
function promptDialog(title,label,initial){return new Promise(resolve=>{const back=document.createElement('div');back.className='modal-back';back.innerHTML='<div class="modal" role="dialog" aria-modal="true"><h3></h3><label><span></span><input></label><div class="row"><button class="btn btn-ghost" data-a="cancel">Cancel</button><button class="btn" data-a="ok">OK</button></div></div>';back.querySelector('h3').textContent=title;back.querySelector('label span').textContent=label;const input=back.querySelector('input');input.value=initial||'';const done=v=>{back.remove();document.removeEventListener('keydown',onKey);resolve(v);};const onKey=e=>{if(e.key==='Escape')done(null);if(e.key==='Enter')done(input.value);};document.addEventListener('keydown',onKey);back.addEventListener('click',e=>{if(e.target===back)done(null);const a=e.target.getAttribute&&e.target.getAttribute('data-a');if(a==='ok')done(input.value);if(a==='cancel')done(null);});document.body.appendChild(back);input.focus();input.select();});}
function showView(name){$$('.view').forEach(v=>v.classList.toggle('is-active',v.id==='view-'+name));$$('.nav-item').forEach(n=>n.classList.toggle('is-active',n.dataset.view===name));closeDrawer();}
function openDrawer(){$('#drawer').classList.add('is-open');$('#backdrop').hidden=false;$('#menuBtn').setAttribute('aria-expanded','true');}
function closeDrawer(){$('#drawer').classList.remove('is-open');$('#backdrop').hidden=true;$('#menuBtn').setAttribute('aria-expanded','false');}
document.addEventListener('DOMContentLoaded',()=>{
 $('#menuBtn').addEventListener('click',openDrawer);
 $('#drawerClose').addEventListener('click',closeDrawer);
 $('#backdrop').addEventListener('click',closeDrawer);
 $$('.nav-item').forEach(n=>n.addEventListener('click',()=>showView(n.dataset.view)));
 $$('.arj-links a').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();if(window.appApi)window.appApi.openExternal(a.href);}));
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDrawer();});
 if(typeof initApp==='function')initApp();
});
async function saveText(name,text){try{const r=await window.appApi.saveText({name,text});if(r&&r.ok)toast('Saved to '+r.path);else if(r&&!r.canceled)toast(r.error||'Save failed.');return r;}catch(err){toast('Save failed: '+err.message);return{ok:false,error:err.message};}}
async function copyText(text,label){try{const r=await window.appApi.copy(text);toast(r&&r.ok?(label||'Copied.'):((r&&r.error)||'Copy failed.'));}catch(err){toast('Copy failed: '+err.message);}}


const C=window.BudgetCore;const KEY='arjo-budget-v1';let data;let lastDeleted=null;let month=new Date().toISOString().slice(0,7);
function save(){try{localStorage.setItem(KEY,JSON.stringify(data));return true;}catch(_){toast('Could not autosave. Export JSON to keep your data.');return false;}}
function load(){let raw=null;try{raw=localStorage.getItem(KEY);if(raw){data=C.sanitize(JSON.parse(raw));return;}}catch(_){try{if(raw&&!localStorage.getItem(KEY+'-corrupt-backup'))localStorage.setItem(KEY+'-corrupt-backup',raw);}catch(__){}setTimeout(()=>toast('Saved data could not be read; a backup copy was kept and a fresh budget started.'),300);}data=C.defaultData();}
function render(){const s=C.summarize(data.txs,month);const cur=data.currency;
 $('#monthLabel').textContent=C.monthLabel(month);
 $('#statIncome').textContent=C.fmt(s.income,cur);$('#statSpend').textContent=C.fmt(s.spend,cur);
 const left=$('#statLeft');left.textContent=C.fmt(s.left,cur);left.className=s.left<0?'neg':'pos';
 $('#statRate').textContent=s.rate==null?'–':Math.round(s.rate*100)+'%';
 $('#currency').value=cur;
 const cats=Array.from(new Set(data.txs.map(t=>t.category))).sort();
 $('#catList').innerHTML=cats.map(c=>'<option value="'+esc(c)+'">').join('');
 const allRows=C.budgetStatus(s.byCat,data.budgets);const rows=allRows.slice(0,200);
 $('#budgetRows').innerHTML=(rows.length?rows.map(r=>'<div class="card"><div class="row"><strong class="grow">'+esc(r.category)+'</strong>'+
  '<span>'+C.fmt(r.spent,cur)+(r.limit?' of '+C.fmt(r.limit,cur):'')+'</span>'+
  (r.over?'<span class="badge err">over limit</span>':r.pct!=null?'<span class="badge okb">'+Math.round(r.pct*100)+'%</span>':'')+
  '<label>Limit<input data-budget="'+esc(r.category)+'" type="number" min="0" step="0.01" value="'+(r.limit?(r.limit/100):'')+'" placeholder="0"></label></div>'+
  (r.limit?'<div class="bar mt8"><div class="bar-fill" data-bar="'+esc(r.category)+'"></div></div>':'')+'</div>').join('')
  :'<p class="muted">No spending categories yet this month.</p>')+(allRows.length>rows.length?'<p class="muted">Showing first 200 of '+allRows.length+' categories.</p>':'');
 rows.forEach(r=>{if(!r.limit)return;const bar=document.querySelector('[data-bar="'+CSS.escape(r.category)+'"]');
  if(bar){bar.style.width=Math.min(100,r.pct*100)+'%';if(r.over)bar.style.background='#e5484d';}});
 $$('[data-budget]').forEach(inp=>inp.addEventListener('change',()=>{const cents=C.toCents(inp.value);
  if(!Number.isFinite(cents)||cents<0){toast('Limit must be 0 or more.');render();return;}
  if(cents===0)delete data.budgets[inp.dataset.budget];else data.budgets[inp.dataset.budget]=cents;save();render();}));
 const q=$('#search').value.trim().toLowerCase();
 const allList=data.txs.filter(t=>C.monthOf(t.date)===month&&(!q||(t.category+' '+t.note+' '+t.type).toLowerCase().includes(q)))
  .slice().sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:0);const list=allList.slice(0,500);
 $('#txList').innerHTML=(list.length?list.map(t=>'<div class="card"><div class="row"><span class="badge '+(t.type==='income'?'okb':'')+'">'+t.type+'</span>'+
  '<strong class="grow">'+esc(t.category)+(t.note?' — '+esc(t.note):'')+'</strong><span class="muted">'+esc(t.date)+'</span>'+
  '<b class="'+(t.type==='income'?'pos':'neg')+'">'+(t.type==='income'?'+':'−')+C.fmt(t.cents,cur)+'</b>'+
  '<button class="btn btn-ghost mini" data-del="'+esc(t.id)+'">Delete</button></div></div>').join('')
  :'<p class="muted">No transactions this month'+(q?' matching the search':'')+'.</p>')+(allList.length>list.length?'<p class="muted">Showing first 500 of '+allList.length+' transactions; search to narrow.</p>':'');
 $$('[data-del]').forEach(b=>b.addEventListener('click',async()=>{const t=data.txs.find(x=>x.id===b.dataset.del);if(!t)return;
  if(!await confirmDialog('Delete transaction','Delete '+t.category+' '+C.fmt(t.cents,data.currency)+' on '+t.date+'?','Delete'))return;
  const idx=data.txs.indexOf(t);data.txs=data.txs.filter(x=>x.id!==t.id);lastDeleted={item:t,index:idx};if(save())toast('Transaction deleted. Press Ctrl+Z to undo.');render();}));
 $('#status').textContent=s.count+' transaction'+(s.count===1?'':'s')+' this month';}
function initApp(){load();document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&lastDeleted&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){e.preventDefault();data.txs.splice(Math.min(lastDeleted.index,data.txs.length),0,lastDeleted.item);lastDeleted=null;if(save())toast('Delete undone.');render();}});$('#txDate').value=new Date().toISOString().slice(0,10);render();
 $('#prevMonth').addEventListener('click',()=>{month=C.shiftMonth(month,-1);render();});
 $('#nextMonth').addEventListener('click',()=>{month=C.shiftMonth(month,1);render();});
 $('#search').addEventListener('input',render);
 $('#currency').addEventListener('change',()=>{data.currency=$('#currency').value.trim().slice(0,8)||'$';save();render();});
 $('#addTx').addEventListener('click',()=>{const tx={type:$('#txType').value,date:$('#txDate').value,
   amount:$('#txAmount').value,category:$('#txCategory').value.trim(),note:$('#txNote').value.trim()};
  const errors=C.validateTx(tx);if(errors.length){toast(errors[0]);return;}
  if(data.txs.length>=20000){toast('Transaction limit reached (20,000). Export JSON first.');return;}
  data.txs.push({id:'tx'+Date.now().toString(36)+Math.random().toString(36).slice(2,7),type:tx.type,date:tx.date,
   cents:C.toCents(tx.amount),category:tx.category.slice(0,40),note:tx.note.slice(0,120)});
  month=C.monthOf(tx.date);$('#txAmount').value='';$('#txNote').value='';const ok=save();render();if(ok)toast('Transaction added.');});
 $('#exportCsv').addEventListener('click',()=>saveText('budget-'+month+'.csv',C.toCsv(data.txs,month)));
 $('#exportJson').addEventListener('click',()=>saveText('arjo-budget.json',JSON.stringify({app:'arjo-budget',version:1,data},null,2)));
 $('#importJson').addEventListener('click',async()=>{const r=await window.appApi.openText({filters:[{name:'JSON',extensions:['json']}]});
  if(!r.ok){if(!r.canceled)toast(r.error);return;}
  try{const parsed=JSON.parse(r.text);if(parsed&&parsed.app&&parsed.app!=='arjo-budget')throw new Error('That file belongs to a different app.');const rawCount=parsed&&parsed.data&&Array.isArray(parsed.data.txs)?parsed.data.txs.length:(parsed&&Array.isArray(parsed.txs)?parsed.txs.length:0);const next=C.sanitize(parsed.data||parsed);
   if(!await confirmDialog('Import budget','Replace current data with '+next.txs.length+' imported transactions?'+(rawCount>20000?' Only the first 20,000 of '+rawCount+' will be imported.':''),'Import'))return;
   data=next;lastDeleted=null;const ok=save();render();if(ok)toast('Budget imported.');}
  catch(err){toast('Import rejected: '+err.message+' Current data unchanged.');}});}
