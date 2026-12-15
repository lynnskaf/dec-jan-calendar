{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
const MONTHS=[[2026,11],[2027,0]];
const START='2026-12-01',END='2027-01-31';
const CATS=[
  {id:'personal',n:'Personal',c:'#b48cff'},
  {id:'social',n:'Social',c:'#ff8ccf'},
  {id:'work',n:'Work / school',c:'#8ca8ff'},
  {id:'travel',n:'Travel',c:'#7fe0cf'},
  {id:'important',n:'Important',c:'#e9eaf0'}];
const catOf=id=>CATS.find(c=>c.id===id)||CATS[0];
const HOL={};
const LS='decjan-plans-v1';

let ev=[];
try{ev=JSON.parse(localStorage.getItem(LS)||'[]')}catch(e){}
const saveLocal=()=>{try{localStorage.setItem(LS,JSON.stringify(ev))}catch(e){}};

let today=key(new Date());
const inRange=k=>k>=START&&k<=END;
let sel=inRange(today)?today:START;
let mi=sel.startsWith('2027')?1:0;
let view='month',filt=new Set(),editing=null,newCat='personal',dayScrolled=null;
const HH=56;

const cloudSet=()=>{},cloudDel=()=>{};

const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
function upsert(e){const i=ev.findIndex(x=>x.id===e.id);i<0?ev.push(e):ev[i]=e;saveLocal();cloudSet(e);render()}
function remove(id){const e=ev.find(x=>x.id===id);ev=ev.filter(x=>x.id!==id);saveLocal();cloudDel(id);render();
  toast('Plan deleted',()=>upsert(e))}

const sortEv=(a,b)=>(a.date+(a.time||'99')).localeCompare(b.date+(b.time||'99'));
const fmtTime=t=>{if(!t)return'All day';let[h,m]=t.split(':').map(Number);const ap=h>=12?'pm':'am';h=h%12||12;return h+(m?':'+pad(m):'')+ap};
const fmtDay=k=>parse(k).toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});
const fmtShort=k=>parse(k).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
const daysBetween=(a,b)=>Math.round((parse(b)-parse(a))/864e5);

/* ---------- render ---------- */
function render(){
  today=key(new Date());
  renderNext();
  $('vMonth').setAttribute('aria-pressed',view==='month');
  $('vAgenda').setAttribute('aria-pressed',view==='agenda');
  $('vDay').setAttribute('aria-pressed',view==='day');
  $('monthView').hidden=view!=='month';
  $('dayView').hidden=view!=='day';
  $('agendaView').hidden=view!=='agenda';
  view==='month'?renderMonth():view==='day'?renderDay():renderAgenda();
}

function renderNext(){
  const now=new Date(),nowT=pad(now.getHours())+':'+pad(now.getMinutes());
  const up=ev.filter(e=>!e.done&&(e.date>today||(e.date===today&&(!e.time||e.time>=nowT)))).sort(sortEv)[0];
  const hol=Object.keys(HOL).find(k=>k>=today);
  let h='';
  if(up){const n=daysBetween(today,up.date);
    h=`<div><span class="sub" style="margin:0">Next up</span><b>${esc(up.title)}</b><span class="sub" style="margin:0">${fmtShort(up.date)} · ${fmtTime(up.time)}</span></div><span class="cd">${n===0?'Today':n===1?'Tomorrow':'in '+n+' days'}</span>`;}
  else h=`<div><span class="sub" style="margin:0">Nothing planned yet</span><b>Tap a day or use quick add below</b></div>`;
  if(hol&&(!up||hol<=up.date)&&!up){const n=daysBetween(today,hol);h=`<div><span class="sub" style="margin:0">Coming up</span><b>${HOL[hol]}</b><span class="sub" style="margin:0">Tap a day to plan it</span></div><span class="cd">${n===0?'Today':'in '+n+' days'}</span>`}
  $('next').innerHTML=h;
  const total=ev.filter(e=>!e.done).length;
  $('sub').textContent=total?total+' open plan'+(total>1?'s':'')+' · '+ev.filter(e=>e.done).length+' done':'Your plans, two months at a time';
}

function renderMonth(){
  $('m0').setAttribute('aria-pressed',mi===0);$('m1').setAttribute('aria-pressed',mi===1);
  const[y,m]=MONTHS[mi];
  const first=new Date(y,m,1).getDay(),n=new Date(y,m+1,0).getDate();
  const by={};ev.forEach(e=>(by[e.date]=by[e.date]||[]).push(e));
  let h='';
  for(let i=0;i<first;i++)h+='<div class="day out"></div>';
  for(let d=1;d<=n;d++){
    const k=y+'-'+pad(m+1)+'-'+pad(d),list=(by[k]||[]).sort(sortEv);
    const cls=['day',k<today?'past':'',k===today?'today':'',k===sel?'sel':'',HOL[k]?'hol':''].join(' ');
    const dots=list.slice(0,3).map(e=>`<i style="background:${catOf(e.cat).c};opacity:${e.done?.35:1}"></i>`).join('')+(list.length>3?'<em>+</em>':'');
    const lbl=fmtDay(k)+(list.length?', '+list.length+' plan'+(list.length>1?'s':''):'')+(HOL[k]?', '+HOL[k]:'');
    h+=`<button class="${cls}" data-k="${k}" aria-label="${esc(lbl)}"${k===today?' aria-current="date"':''}>${d}<span class="dots">${dots}</span></button>`;
  }
  $('grid').innerHTML=h;
  $('dTitle').textContent=sel===today?'Today':fmtDay(sel);
  const rel=daysBetween(today,sel);
  $('dSub').textContent=sel===today?fmtDay(sel):rel===1?'Tomorrow':rel>0?'In '+rel+' days':rel===-1?'Yesterday':-rel+' days ago';
  $('dHol').textContent=HOL[sel]?'★ '+HOL[sel]:'';
  const list=(by[sel]||[]).sort(sortEv);
  $('dList').innerHTML=list.length?list.map(itemHTML).join(''):`<li class="empty">No plans yet. Tap “+ Add plan”.</li>`;
}

function renderDay(){
  const rel=daysBetween(today,sel);
  $('dvTitle').textContent=fmtDay(sel);
  $('dvSub').textContent=(sel===today?'Today':rel===1?'Tomorrow':rel===-1?'Yesterday':rel>0?'In '+rel+' days':-rel+' days ago')+(HOL[sel]?' · ★ '+HOL[sel]:'');
  $('dPrev').disabled=sel<=START;$('dNext').disabled=sel>=END;
  const list=ev.filter(e=>e.date===sel).sort(sortEv);
  $('allday').innerHTML=list.filter(e=>!e.time).map(e=>`<button class="ad${e.done?' done':''}" data-edit="${esc(e.id)}" data-drag="${esc(e.id)}" style="border-color:${catOf(e.cat).c}">${esc(e.title)} <span style="color:var(--mute);font-weight:400">· All day</span></button>`).join('');
  if(!$('hours').childElementCount)$('hours').innerHTML=Array.from({length:24},(_,h)=>`<button class="hr" data-h="${h}" aria-label="Add a plan at ${fmtTime(pad(h)+':00')}"><span>${fmtTime(pad(h)+':00')}</span></button>`).join('');
  const mins=t=>{const[h,m]=t.split(':').map(Number);return h*60+m};
  const items=list.filter(e=>e.time).map(e=>{const s=mins(e.time);let en=e.end?mins(e.end):s+60;if(en<=s)en=s+60;en=Math.min(Math.max(en,s+30),1440);return{e,s,en}});
  const cols=[],out=[];let group=[],gEnd=-1;
  const flush=()=>{const n=Math.max(...group.map(x=>x.c))+1;group.forEach(x=>x.n=n);group=[];cols.length=0};
  items.forEach(it=>{if(group.length&&it.s>=gEnd)flush();let c=cols.findIndex(end=>end<=it.s);if(c<0){c=cols.length;cols.push(0)}cols[c]=it.en;it.c=c;group.push(it);gEnd=Math.max(gEnd,it.en);out.push(it)});
  if(group.length)flush();
  $('evs').innerHTML=out.map(({e,s,en,c,n})=>`<button class="ev${e.done?' done':''}" data-edit="${esc(e.id)}" data-drag="${esc(e.id)}" style="top:${s/60*HH+1}px;height:${(en-s)/60*HH-2}px;left:calc(${c/n*100}% + 2px);width:calc(${100/n}% - 4px);border-color:${catOf(e.cat).c}"><b>${esc(e.title)}</b>${fmtTime(e.time)}${e.end?'–'+fmtTime(e.end):''}</button>`).join('');
  const old=$('tl').querySelector('.now');if(old)old.remove();
  if(sel===today){const n=new Date(),d=document.createElement('div');d.className='now';d.style.top=(n.getHours()*60+n.getMinutes())/60*HH+'px';$('tl').appendChild(d)}
  if(dayScrolled!==sel){dayScrolled=sel;const t=sel===today?new Date().getHours()-1:out.length?Math.floor(out[0].s/60)-1:7;$('tl').scrollTop=Math.max(0,t)*HH}
}

function itemHTML(e,showDate){
  const c=catOf(e.cat);
  return `<li class="item${e.done?' done':''}" data-drag="${esc(e.id)}"><span class="bar" style="background:${c.c}"></span>
  <button class="main" data-edit="${esc(e.id)}"><span class="t">${esc(e.title)}</span><span class="m">${showDate?fmtShort(e.date)+' · ':''}${fmtTime(e.time)}${e.end?'–'+fmtTime(e.end):''} · ${c.n}${e.notes?' · '+esc(e.notes.slice(0,60))+(e.notes.length>60?'…':''):''}</span></button>
  <button class="chk" data-done="${esc(e.id)}" aria-label="${e.done?'Mark not done':'Mark done'}" aria-pressed="${!!e.done}">${e.done?'✓':''}</button></li>`;
}

function renderAgenda(){
  $('filters').innerHTML=CATS.map(c=>`<button class="chip" data-f="${c.id}" aria-pressed="${filt.has(c.id)}"><i style="background:${c.c}"></i>${c.n}</button>`).join('');
  const q=$('q').value.trim().toLowerCase(),past=$('showPast').checked;
  let list=ev.filter(e=>(past||(!e.done&&e.date>=today))&&(!filt.size||filt.has(e.cat))&&(!q||(e.title+' '+(e.notes||'')).toLowerCase().includes(q))).sort(sortEv);
  if(!list.length){$('aList').innerHTML=`<div class="empty" style="margin-top:12px">${ev.length?'No plans match.':'No plans yet — add one below.'}</div>`;return}
  const groups={};list.forEach(e=>(groups[e.date]=groups[e.date]||[]).push(e));
  $('aList').innerHTML=Object.keys(groups).map(k=>`<h3>${k===today?'Today · ':''}${fmtDay(k)}${HOL[k]?' · ★ '+HOL[k]:''}</h3><ul>${groups[k].map(e=>itemHTML(e)).join('')}</ul>`).join('');
}

/* ---------- editor sheet ---------- */
function openSheet(e,t){
  editing=e||null;
  $('sTitle').textContent=e?'Edit plan':'New plan';
  $('fT').value=e?e.title:'';$('fD').value=e?e.date:sel;$('fH').value=e?e.time||'':(t||'');$('fE').value=e?e.end||'':'';$('fN').value=e?e.notes||'':'';
  newCat=e?e.cat:'personal';drawCats();
  $('fDel').hidden=!e;
  $('sheet').classList.add('on');
  setTimeout(()=>$('fT').focus(),50);
}
const closeSheet=()=>{$('sheet').classList.remove('on');editing=null};
function drawCats(){$('fC').innerHTML=CATS.map(c=>`<button type="button" class="chip" data-c="${c.id}" aria-pressed="${newCat===c.id}"><i style="background:${c.c}"></i>${c.n}</button>`).join('')}

/* ---------- quick add parser ---------- */
const MN={dec:[2026,11],december:[2026,11],jan:[2027,0],january:[2027,0]};
const WD=['sun','mon','tue','wed','thu','fri','sat'];
function quick(s){
  let t=' '+s+' ',date=null,time='';
  const tm=t.match(/\s(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i)||t.match(/\s(?:at\s+)?([01]?\d|2[0-3]):(\d{2})\b/);
  if(tm){let h=+tm[1],m=+(tm[2]||0);const ap=(tm[3]||'').toLowerCase();if(ap==='pm'&&h<12)h+=12;if(ap==='am'&&h===12)h=0;if(h<24&&m<60){time=pad(h)+':'+pad(m);t=t.replace(tm[0],' ')}}
  let md=t.match(/\s(?:on\s+)?(dec(?:ember)?|jan(?:uary)?)\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b/i)||t.match(/\s(?:on\s+)?(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?(dec(?:ember)?|jan(?:uary)?)\b/i);
  if(md){const mn=isNaN(md[1])?md[1]:md[2],dn=isNaN(md[1])?md[2]:md[1];const[y,m]=MN[mn.toLowerCase()];const d=new Date(y,m,+dn);if(d.getMonth()===m){date=key(d);t=t.replace(md[0],' ')}}
  if(!date){const r=t.match(/\s(today|tonight|tomorrow|tmrw)\b/i);if(r){const d=new Date();if(/tom|tmrw/i.test(r[1]))d.setDate(d.getDate()+1);date=key(d);t=t.replace(r[0],' ')}}
  if(!date){const r=t.match(/\s(?:on\s+|this\s+|next\s+)?(sun|mon|tue|wed|thu|fri|sat)[a-z]*\b/i);if(r){const d=new Date(),w=WD.indexOf(r[1].toLowerCase().slice(0,3));let add=(w-d.getDay()+7)%7||7;if(/next/i.test(r[0])&&add<7)add+=7;d.setDate(d.getDate()+add);date=key(d);t=t.replace(r[0],' ')}}
  if(!date){const r=t.match(/\s(?:on\s+)?(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)\b/i);if(r){const[y,m]=MONTHS[mi];const d=new Date(y,m,+r[1]);if(d.getMonth()===m){date=key(d);t=t.replace(r[0],' ')}}}
  let cat='personal';const low=s.toLowerCase();
  if(/flight|fly|trip|train|airport|hotel|travel|drive to/.test(low))cat='travel';
  else if(/work|meeting|shift|class|exam|deadline|interview|school|study/.test(low))cat='work';
  else if(/party|dinner|lunch|brunch|drinks|coffee|date|friends|birthday|movie|concert/.test(low))cat='social';
  else if(/!|doctor|dentist|appointment|pay|bill|important/.test(low))cat='important';
  const title=t.replace(/\s+/g,' ').replace(/^\s*(on|at)\s+|\s+(on|at)\s*$/gi,'').trim();
  return{title:title?title[0].toUpperCase()+title.slice(1):'',date:date||sel,time,cat,explicit:!!date};
}

/* ---------- toast ---------- */
let tTimer,tUndo=null;
function toast(msg,undo){$('tMsg').textContent=msg;tUndo=undo||null;$('tUndo').hidden=!undo;$('toast').classList.add('on');clearTimeout(tTimer);tTimer=setTimeout(()=>$('toast').classList.remove('on'),5000)}
$('tUndo').onclick=()=>{if(tUndo)tUndo();tUndo=null;$('toast').classList.remove('on')};

/* ---------- events ---------- */
$('vMonth').onclick=()=>{view='month';render()};
$('vAgenda').onclick=()=>{view='agenda';render()};
$('vDay').onclick=()=>{view='day';dayScrolled=null;render()};
$('hoursBtn').onclick=()=>$('vDay').click();
const shift=n=>{const d=parse(sel);d.setDate(d.getDate()+n);const k=key(d);if(inRange(k)){sel=k;mi=k.startsWith('2027')?1:0;render()}};
$('dPrev').onclick=()=>shift(-1);$('dNext').onclick=()=>shift(1);
$('dToday').onclick=()=>{if(inRange(today)){sel=today;mi=today.startsWith('2027')?1:0;dayScrolled=null;render()}};
$('dAdd').onclick=()=>openSheet();
$('hours').onclick=e=>{const b=e.target.closest('[data-h]');if(b)openSheet(null,pad(+b.dataset.h)+':00')};
let dx0=null,dy0=0;
$('dayView').addEventListener('touchstart',e=>{dx0=e.touches[0].clientX;dy0=e.touches[0].clientY},{passive:true});
$('dayView').addEventListener('touchend',e=>{if(dx0===null)return;const dx=e.changedTouches[0].clientX-dx0,dy=e.changedTouches[0].clientY-dy0;dx0=null;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)shift(dx<0?1:-1)},{passive:true});
$('m0').onclick=()=>{mi=0;if(!sel.startsWith('2026'))sel=inRange(today)&&today.startsWith('2026')?today:'2026-12-01';render()};
$('m1').onclick=()=>{mi=1;if(!sel.startsWith('2027'))sel=today.startsWith('2027')?today:'2027-01-01';render()};
$('grid').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;if(sel===b.dataset.k){view='day';dayScrolled=null;render();return}sel=b.dataset.k;render()};
$('addBtn').onclick=()=>openSheet();
document.addEventListener('click',e=>{
  const ed=e.target.closest('[data-edit]');if(ed){openSheet(ev.find(x=>x.id===ed.dataset.edit));return}
  const dn=e.target.closest('[data-done]');if(dn){const x=ev.find(v=>v.id===dn.dataset.done);if(x){upsert({...x,done:!x.done});if(!x.done)toast('Nice — marked done',()=>upsert({...x,done:false}))}return}
  const f=e.target.closest('[data-f]');if(f){filt.has(f.dataset.f)?filt.delete(f.dataset.f):filt.add(f.dataset.f);renderAgenda();return}
  const c=e.target.closest('[data-c]');if(c){newCat=c.dataset.c;drawCats()}
});
$('q').oninput=renderAgenda;$('showPast').onchange=renderAgenda;
$('fX').onclick=closeSheet;
$('sheet').onclick=e=>{if(e.target===$('sheet'))closeSheet()};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&$('sheet').classList.contains('on'))closeSheet();
  if(view==='month'&&!$('sheet').classList.contains('on')&&document.activeElement.tagName!=='INPUT'){
    if(e.key==='ArrowRight'&&mi===0)$('m1').click();
    if(e.key==='ArrowLeft'&&mi===1)$('m0').click();
  }
  if(view==='day'&&!$('sheet').classList.contains('on')&&document.activeElement.tagName!=='INPUT'){
    if(e.key==='ArrowRight')shift(1);
    if(e.key==='ArrowLeft')shift(-1);
  }
});
$('fDel').onclick=()=>{if(editing){const id=editing.id;closeSheet();remove(id)}};
$('ef').onsubmit=e=>{
  e.preventDefault();
  const d=$('fD').value;if(!inRange(d)){$('fD').focus();return}
  const x={id:editing?editing.id:uid(),title:$('fT').value.trim(),date:d,time:$('fH').value||'',end:$('fH').value&&$('fE').value>$('fH').value?$('fE').value:'',cat:newCat,notes:$('fN').value.trim(),done:editing?!!editing.done:false,created:editing?editing.created||Date.now():Date.now()};
  if(!x.title){$('fT').focus();return}
  const was=!!editing;sel=d;mi=d.startsWith('2027')?1:0;closeSheet();upsert(x);toast(was?'Saved':'Plan added');
};
$('qi').oninput=()=>{const v=$('qi').value.trim();if(!v){$('qh').textContent='Try “gym tomorrow 6am”, “flight jan 3 9:30am”, “party dec 31”.';return}
  const p=quick(v);$('qh').textContent=inRange(p.date)?`→ ${p.title||'…'} · ${fmtShort(p.date)} · ${fmtTime(p.time)} · ${catOf(p.cat).n}`:'That day is outside December–January';};
$('qf').onsubmit=e=>{
  e.preventDefault();const v=$('qi').value.trim();if(!v)return;
  const p=quick(v);if(!p.title||!inRange(p.date)){toast(p.title?'Pick a day in December or January':'Type what the plan is');return}
  sel=p.date;mi=p.date.startsWith('2027')?1:0;
  upsert({id:uid(),title:p.title,date:p.date,time:p.time,cat:p.cat,notes:'',done:false,created:Date.now()});
  $('qi').value='';$('qi').oninput();toast('Added to '+fmtShort(p.date));
};
/* swipe between months */
let sx=null,sy=0;
$('cal').addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
$('cal').addEventListener('touchend',e=>{if(sx===null)return;const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;sx=null;
  if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5){if(dx<0&&mi===0)$('m1').click();if(dx>0&&mi===1)$('m0').click()}},{passive:true});

/* ---------- drag to move ---------- */
let drag=null,justDragged=false;
const snap=m=>Math.round(m/15)*15;
const toMin=t=>{const[h,m]=t.split(':').map(Number);return h*60+m};
const toT=m=>pad(Math.floor(m/60))+':'+pad(m%60);
document.addEventListener('pointerdown',e=>{
  const src=e.target.closest('[data-drag]');if(!src||e.button>0||$('sheet').classList.contains('on'))return;
  drag={id:src.dataset.drag,src,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,mouse:e.pointerType==='mouse',active:false};
  if(!drag.mouse)drag.timer=setTimeout(startDrag,350);
});
function startDrag(){
  if(!drag)return;const e=ev.find(x=>x.id===drag.id);if(!e){drag=null;return}
  drag.active=true;drag.e=e;
  drag.dur=e.time&&e.end?toMin(e.end)-toMin(e.time):60;if(drag.dur<=0)drag.dur=60;
  drag.grab=0;
  if(drag.src.classList.contains('ev')){const r=drag.src.getBoundingClientRect();drag.grab=Math.max(0,Math.min(drag.y-r.top,r.height))/HH*60}
  drag.src.classList.add('dragging');document.body.classList.add('is-drag');
  const g=document.createElement('div');g.className='dghost';g.innerHTML='<b></b><span></span>';g.querySelector('b').textContent=e.title;document.body.appendChild(g);drag.g=g;
  try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}
  moveDrag();requestAnimationFrame(tick);
}
function tick(){
  if(!drag||!drag.active)return;
  if(view==='day'){const t=$('tl'),r=t.getBoundingClientRect();if(drag.y<r.top+40&&drag.y>r.top-80)t.scrollTop-=10;else if(drag.y>r.bottom-40&&drag.y<r.bottom+80)t.scrollTop+=10;if(drag.overTl)moveDrag()}
  requestAnimationFrame(tick);
}
const hidePh=()=>{const p=$('tl').querySelector('.ph');if(p)p.remove()};
function showPh(m){let p=$('tl').querySelector('.ph');if(!p){p=document.createElement('div');p.className='ph';$('tl').appendChild(p)}p.style.top=m/60*HH+'px';p.style.height=Math.max(28,Math.min(drag.dur,1440-m)/60*HH)+'px'}
function moveDrag(){
  const d=drag;d.g.style.transform=`translate(${Math.max(4,d.x-d.g.offsetWidth/2)}px,${d.y-70}px)`;
  document.querySelectorAll('.drop').forEach(x=>x.classList.remove('drop'));
  const el=document.elementFromPoint(d.x,d.y);
  const cell=el&&el.closest('#grid [data-k]'),mon=el&&el.closest('#m0,#m1'),arrow=el&&el.closest('#dPrev,#dNext'),tl=el&&el.closest('#tl');
  d.target=null;d.overTl=false;let label='';
  if(cell){cell.classList.add('drop');d.target={date:cell.dataset.k};label=fmtShort(cell.dataset.k)}
  else if(mon){const m=mon.id==='m1'?1:0;label=m?'January':'December';if(m!==mi&&!d.monT)d.monT=setTimeout(()=>{d.monT=null;if(drag&&drag.active){mi=m;renderMonth()}},450)}
  else if(arrow&&!arrow.disabled){arrow.classList.add('drop');const dd=parse(sel);dd.setDate(dd.getDate()+(arrow.id==='dNext'?1:-1));const k=key(dd);if(inRange(k)){d.target={date:k};label=fmtShort(k)}}
  else if(tl&&view==='day'){
    d.overTl=true;const r=tl.getBoundingClientRect();
    let m=snap((d.y-r.top+tl.scrollTop)/HH*60-d.grab);m=Math.max(0,Math.min(1425,m));
    const end=d.e.end?toT(Math.min(m+d.dur,1439)):'';
    d.target={date:sel,time:toT(m),end};showPh(m);
    label=fmtTime(toT(m))+(end?'–'+fmtTime(end):'');
  }
  if(!mon&&d.monT){clearTimeout(d.monT);d.monT=null}
  if(!d.overTl)hidePh();
  d.g.querySelector('span').textContent=label?'→ '+label:'';
}
function endDrag(drop){
  if(!drag)return;const d=drag;drag=null;clearTimeout(d.timer);clearTimeout(d.monT);
  if(!d.active)return;
  justDragged=true;setTimeout(()=>{justDragged=false},400);
  d.g.remove();hidePh();document.body.classList.remove('is-drag');
  document.querySelectorAll('.drop,.dragging').forEach(x=>x.classList.remove('drop','dragging'));
  if(drop&&d.target){
    const old={...d.e},nx={...d.e,...d.target};
    if(nx.date!==old.date||nx.time!==old.time||(nx.end||'')!==(old.end||'')){upsert(nx);toast('Moved to '+fmtShort(nx.date)+(nx.time?' · '+fmtTime(nx.time):''),()=>upsert(old));return}
  }
  render();
}
document.addEventListener('pointermove',e=>{
  if(!drag)return;drag.x=e.clientX;drag.y=e.clientY;
  if(!drag.active){const dist=Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0);if(drag.mouse){if(dist>6)startDrag()}else if(dist>10){clearTimeout(drag.timer);drag=null}return}
  e.preventDefault();moveDrag();
});
document.addEventListener('touchmove',e=>{if(drag&&drag.active)e.preventDefault()},{passive:false});
document.addEventListener('contextmenu',e=>{if(drag||e.target.closest('[data-drag]'))e.preventDefault()});
document.addEventListener('pointerup',()=>endDrag(true));
document.addEventListener('pointercancel',()=>endDrag(false));
document.addEventListener('click',e=>{if(justDragged){e.preventDefault();e.stopPropagation();justDragged=false}},true);

render();
setInterval(()=>{if(key(new Date())!==today)render()},60000);
if('serviceWorker' in navigator&&location.protocol.startsWith('http')){const had=!!navigator.serviceWorker.controller;let done=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!done){done=true;location.reload()}});navigator.serviceWorker.register('sw.js').then(r=>r.update()).catch(()=>{})}
}
