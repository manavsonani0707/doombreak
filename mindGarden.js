import {getState,todayKey,relativeDay,countTasks} from './state.js';
import {worldPanel,wireWorld,world,levels} from './worlds.js';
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

export function renderMindGarden(root,{guide}){
 let month=new Date();
 month.setDate(1);
 function render(){
  const s=getState(),w=world(s),stats=s.stats,today=todayKey();
  const week=Array.from({length:7},(_,i)=>s.history[relativeDay(today,-i)]||0);
  const last=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
  const badge=Object.values(s.history).filter(n=>n===3).length;
  const days=Array.from({length:last},(_,i)=>{
    const day=new Date(month.getFullYear(),month.getMonth(),i+1),key=todayKey(day),n=s.history[key]||0;
    const title=key>today?'Upcoming':key in s.history?n+' of 3 targets':'No record';
    return `<span aria-label="${key}: ${title}" title="${title}" class="day level${n} ${key===today?'today':''}" ${i===0?'style="grid-column-start:'+(month.getDay()+1)+'"':''}>${i+1}</span>`;
  }).join('');
  root.innerHTML=`${worldPanel(s)}
   <section class="card">
    <h1 class="section-title">Your collection</h1>
    <p class="small muted">Wins carry across all twelve worlds. Each has its own landmarks. Daily charms refresh at midnight.</p>
    <div class="gallery">${w.items.map((item,i)=>`<div class="${i<w.stage?'earned':''}"><b>${i<w.stage?'✦ ':''}${item}</b><small>${i<w.stage?'Unlocked':levels[i]+' wins'}</small></div>`).join('')}</div>
    <p class="small">Today · ${w.tasks.map((item,i)=>([s.daily.scrollBreaker,s.daily.brainSpark,s.daily.microHabit][i]?'✓ ':'')+item).join(' / ')}</p>
    <div class="surprise">${countTasks(s.daily)===3?'Daily discovery: '+['Moonlit lily','Sunstone','Amber feather','Cloud pearl','Star orchid','Silver seed','Jade feather'][new Date().getDay()]:'Complete today’s three targets for a daily discovery.'}
    ${s.best>=7?' ✦ Rare badge: Seven sunsets':''}${badge>=30?' ✦ Secret badge: Timekeeper':''}</div>
   </section>
   <section class="card"><h2 class="section-title">Your streak</h2>
    <div class="numbers"><div><b>${s.kindStreak}</b>Current days</div><div><b>${s.best}</b>Best days</div><div><b>${badge}</b>Full days</div></div>
    <p class="small muted">Complete all three targets to earn one day. Miss a full day and the streak resets. Previous wins stay. Older visits without verified completion are left blank.</p>
    <div class="section-header"><button class="pill-btn" id="prev">Previous</button><strong>${month.toLocaleString('en',{month:'long',year:'numeric'})}</strong><button class="pill-btn" id="next" ${todayKey(month).slice(0,7)>=today.slice(0,7)?'disabled':''}>Next</button></div>
    <div class="calendar">${'SMTWTFS'.split('').map(x=>'<b>'+x+'</b>').join('')}${days}</div>
    <p class="small muted">Darker fill means more targets. Outlined date is today.</p>
    <strong>Last 7 days</strong><p>${week.reduce((a,b)=>a+b,0)} of 21 targets · ${week.filter(n=>n===3).length} full days</p>
   </section>
   <section class="card"><h2 class="section-title">Practice stats</h2>
    <div class="numbers"><div><b>${stats.gamesPlayed}</b>Puzzles solved</div><div><b>${stats.scrollCravingsBeat}</b>Resets</div><div><b>${stats.minutesReclaimed}m</b>Est. time saved</div></div>
    <p class="small muted">Each completed reset counts as an estimated 15 minutes away from the feed. These scores reflect game practice, not an IQ assessment.</p>
    ${renderRadarSvg(stats.axes)}
    <button class="pill-btn" id="tip">Get a tip from Frosta</button>
   </section>`;
   wireWorld(root,render);
   root.querySelector('#tip').onclick=guide;
   for(const [id,step] of [['prev',-1],['next',1]])root.querySelector('#'+id).onclick=()=>{month.setMonth(month.getMonth()+step);render()};
 }
 render();
}
