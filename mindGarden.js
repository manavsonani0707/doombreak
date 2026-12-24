import {duration} from './clock.js';
import {getState,todayKey,relativeDay,countTasks} from './state.js';
import {worldPanel,wireWorld,world} from './worlds.js';
function renderRadarSvg(axes) {
  const keys = [
    { k: 'pattern', label: 'Pattern' },
    { k: 'memory', label: 'Memory' },
    { k: 'logic', label: 'Logic' },
    { k: 'agility', label: 'Agility' },
    { k: 'focus', label: 'Focus' }
  ];
  const cx = 130;
  const cy = 115;
  const maxR = 76;

  const pointAt = (idx, ratio) => {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / keys.length;
    return [cx + Math.cos(angle) * maxR * ratio, cy + Math.sin(angle) * maxR * ratio];
  };

  const rings = [0.33, 0.66, 1].map((r) => {
    const pts = keys.map((_, i) => pointAt(i, r).join(',')).join(' ');
    return `<polygon points="${pts}" fill="none" stroke="var(--border)" stroke-width="1.2"/>`;
  });

  const spokes = keys.map((_, i) => {
    const [x, y] = pointAt(i, 1);
    return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="var(--border)" stroke-width="1"/>`;
  });

  const dataPts = keys
    .map((item, i) => pointAt(i, Math.max(0.15, (axes[item.k] || 18) / 100)).join(','))
    .join(' ');

  const labels = keys.map((item, i) => {
    const [x, y] = pointAt(i, 1.24);
    return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" font-size="11" font-weight="700" fill="currentColor">${item.label}</text>`;
  });

  return `
    <svg viewBox="0 0 260 230" width="240" style="display:block; margin:0 auto;" aria-label="5-Axis Mind Balance">
      ${rings.join('')}
      ${spokes.join('')}
      <polygon points="${dataPts}" fill="rgba(46, 229, 157, 0.25)" stroke="var(--sage)" stroke-width="2.4"/>
      ${labels.join('')}
    </svg>
  `;
}

import {island} from './island3d.js';
export function renderMindGarden(root,{chat}){
 let month=new Date();
 month.setDate(1);
 let dispose;
 function render(){
  dispose?.();
  const s=getState(),w=world(s),stats=s.stats,today=todayKey();
  const week=Array.from({length:7},(_,i)=>s.history[relativeDay(today,-i)]||0);
  const last=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
  const badge=Object.values(s.history).filter(n=>n===3).length;
  const days=Array.from({length:last},(_,i)=>{
    const day=new Date(month.getFullYear(),month.getMonth(),i+1),key=todayKey(day),n=s.history[key]||0;
    const title=key>today?'Upcoming':key in s.history?n+' of 3 targets':'No record';
    return `<button type="button" data-day="${key}" ${key>today?"disabled":""} aria-label="${key}: ${title}" title="${title}" class="day level${n} ${key===today?'today':''}" ${i===0?'style="grid-column-start:'+(month.getDay()+1)+'"':''}>${i+1}</button>`;
  }).join('');
  root.innerHTML=`${worldPanel(s)}
   <section class="card">
    <h1 class="section-title">Your collection</h1>
    <p class="small muted">Every puzzle and reset earns a point for your selected companion. Your habit earns one point per day. Switch back anytime to continue. ${s.legacyOwner?'Earlier shared points went to '+world({...s,heroId:s.legacyOwner}).label+'.':''}</p>
    <div class="gallery">${w.items.map((item,i)=>`<div class="${i<w.stage?'earned':''}"><b>${i<w.stage?'✦ ':''}${item}</b><small>${i<w.stage?'Unlocked':w.levels[i]+' points'}</small></div>`).join('')}</div>
    <p class="small">Today · ${w.tasks.map((item,i)=>(w.charms[i]?'✓ ':'')+item).join(' / ')}</p>
    <div class="surprise">${s.history[today]===3?'Daily discovery: '+['Moonlit lily','Sunstone','Amber feather','Cloud pearl','Star orchid','Silver seed','Jade feather'][new Date().getDay()]:'Complete today’s three targets for a daily discovery.'}
    ${s.best>=7?' ✦ Rare badge: Seven sunsets':''}${badge>=30?' ✦ Secret badge: Timekeeper':''}</div>
   </section>
   <section class="card"><h2 class="section-title">Your streak</h2>
    <div class="numbers"><div><b>${s.kindStreak}</b><i class="flame" aria-hidden="true"></i> Streak</div><div><b>${s.best}</b>Best days</div><div><b>${badge}</b>Full days</div></div>
    <p class="small muted">Complete all three targets to earn one day. Miss a full day and the streak resets. Earned days stay marked even if you undo a habit. Older visits without verified completion are left blank.</p>
    <div class="section-header"><button class="pill-btn" id="prev">Previous</button><strong>${month.toLocaleString(document.documentElement.lang||'en',{month:'long',year:'numeric'})}</strong><button class="pill-btn" id="next" ${todayKey(month).slice(0,7)>=today.slice(0,7)?'disabled':''}>Next</button></div>
    <div class="calendar">${Array.from({length:7},(_,i)=>new Date(2026,0,4+i).toLocaleDateString(document.documentElement.lang||'en',{weekday:'narrow'})).map(x=>'<b>'+x+'</b>').join('')}${days}</div>
    <p class="small muted">Select a date to see your work on this device.</p><div class="card-soft" id="record" aria-live="polite"></div>
    <strong>Last 7 days</strong><p>${week.reduce((a,b)=>a+b,0)} of 21 targets · ${week.filter(n=>n===3).length} full days</p>
   </section>
   <section class="card"><h2 class="section-title">Practice stats</h2>
    <div class="numbers"><div><b>${stats.gamesPlayed}</b>Puzzles solved</div><div><b>${stats.scrollCravingsBeat}</b>Resets</div><div><b data-visible-time aria-live="off">…</b>Time in app today</div></div>
    <p class="small muted">Includes scrolling and idle time while this app is in focus. Other apps are never tracked.</p><p>Completed reset time · ${duration((stats.resetSeconds||0)*1000)}</p>
    ${renderRadarSvg(stats.axes)}
    <button class="pill-btn" id="tip">Get a tip from Frosta</button>
   </section>`;
   wireWorld(root,render);dispose=island(root.querySelector('.orbit'),w);
   const dates=Array.from(root.querySelectorAll('[data-day]:enabled'));
   function inspect(key){
    const row=s.journal?.[key],count=s.history[key];
    for(const b of dates)b.setAttribute('aria-pressed',String(b.dataset.day===key));
    const shown=row?[row.reset?'✓ Reset':'– Reset',row.puzzle?'✓ Puzzle':'– Puzzle',row.habit?'✓ '+row.habit:'– Habit'].join(' · '):'Individual tasks weren’t recorded on this date.';
    root.querySelector('#record').toggleAttribute('data-custom',!!row?.habit);
    root.querySelector('#record').textContent=key+' · '+(count==null?'No recorded activity':count+'/3 targets · '+shown);
   }
   for(const b of dates)b.onclick=()=>inspect(b.dataset.day);
   const keys=dates.map(b=>b.dataset.day);
   inspect(keys.includes(today)?today:keys.reverse().find(k=>s.history[k])||keys[0]);
   root.querySelector('#tip').onclick=chat;
   for(const [id,step] of [['prev',-1],['next',1]])root.querySelector('#'+id).onclick=()=>{month.setMonth(month.getMonth()+step);render()};
 }
 render();return ()=>dispose?.();
}
