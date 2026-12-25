import {journeyCard} from './league.js';
import {GAMES} from './brainGym.js';
import {getActiveHero,renderHeroSvg,SQUAD_HEROES} from "./mascot.js";
import {getState,owned,setPreferences,HABIT_PRESETS,setCustomHabit,toggleMicroHabit,countTasks,storageAvailable} from './state.js';
import {playTap,playWin} from './sound.js';
import {openScrollBreaker} from './scrollBreaker.js';
import {wireWorld,reward} from './worlds.js';
function openHabitModal(onSaved) {
  const modalRoot = document.getElementById('modal-root');
  const current = getState().habit;
  modalRoot.classList.remove('hidden');

  modalRoot.innerHTML = `
    <div class="modal-card">
      <div class="section-header">
        <h2 class="section-title">Choose Today's Tiny Habit</h2>
        <button type="button" class="pill-btn" id="hm-close">Close</button>
      </div>
      <p class="small muted" style="margin-top:0;">Pick something so small you can do it even on a tired day.</p>

      <div class="choice-stack">
        ${HABIT_PRESETS.map(
          (h) => `
          <button type="button" class="choice-btn ${current.id === h.id ? 'correct' : ''}" data-preset="${h.id}">
            <div>${h.title}</div>
            <div class="small muted" style="font-weight:500; margin-top:2px;">${h.sub}</div>
          </button>
        `
        ).join('')}
      </div>

      <form id="hm-custom-form" style="margin-top:16px; display:flex; gap:8px; flex-wrap:wrap;">
        <input
          type="text"
          id="hm-custom-input"
          placeholder="Or write your own tiny habit..."
          maxlength="64"
          style="flex:1; min-width:150px;color:var(--ink); padding:11px 14px; border-radius:999px; border:1px solid var(--border); background:var(--bg); font-family:inherit; font-size:0.9rem;"
        />
        <button type="submit" class="pill-btn primary">Use Custom</button>
      </form>
    </div>
  `;

  function close() {
    modalRoot.classList.add('hidden');
    modalRoot.innerHTML = '';
  }

  modalRoot.querySelector('#hm-close').addEventListener('click', close);
  modalRoot.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playTap();
      const chosen = HABIT_PRESETS.find((h) => h.id === btn.dataset.preset);
      if (chosen) {
        setCustomHabit(chosen);
        close();
        if (onSaved) onSaved();
      }
    });
  });

  modalRoot.querySelector('#hm-custom-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = modalRoot.querySelector('#hm-custom-input').value.trim();
    if (!val) return;
    playTap();
    setCustomHabit({
      id: 'custom',
      title: val,
      sub: 'Your own daily habit'
    });
    close();
    if (onSaved) onSaved();
  });
}

export function renderToday(root,{navigate,guide}){
  function render(){
    const s=getState(), n=countTasks(s.daily);
    const pick=GAMES[(s.daily.pick+s.daily.solved)%GAMES.length];
    const rows=[
      ['scrollBreaker','Break a scroll urge','Finish a puzzle and a short pause','Start reset'],
      ['brainSpark',s.daily.goal===1?'Solve one puzzle':`Solve ${s.daily.goal} puzzles · ${s.daily.solved} done`,`Try ${pick.title}. Reset puzzles also count`,'Play'],
      ['microHabit','','Mark this after doing it away from the screen','Mark done']
    ];
    root.innerHTML=`
    ${s.tutorial?'<div class="welcome"><strong>New here?</strong> Try one puzzle, pause, then do a small habit. <button class="link" id="tour">Show me how</button><button id="skip">Skip</button></div>':''}
    <section class="world-card companion">
      <div class="buddy">
        <button class="portrait" id="listen" aria-label="Play companion sound">${renderHeroSvg(s.heroId,'happy',80)}</button>
        <div><div class="kicker">Today’s companion</div><h2>${getActiveHero().name}</h2>
        <span class="small muted">${['Pick a target to begin.','One down. Two to go.','One more for a streak day.','You did it! See your rewards in My world.'][s.history[s.daily.date]===3?3:n]}</span></div>
      </div>
      <div class="tabs" role="group" aria-label="Choose a companion">
        ${SQUAD_HEROES.filter(h=>owned(h.id)).map(h=>`<button data-world="${h.id}" aria-pressed="${h.id===getActiveHero().id}">${({neutral:'Pip',doom:'Doom',thor:'Thunder',cap:'Shield'})[h.id]||h.name.split(' ')[0]}</button>`).join('')}
      </div>
    <button class="link" data-shop>World shop</button>
    </section>
    ${s.history[s.daily.date]===3?`<div class="card day-clear" role="status"><div class="kicker">✓ Today complete · New targets at midnight</div><strong class="pay-hint">25 / 25 Glow</strong><h2>${s.kindStreak} Day streak</h2><div class="play-tools"><button class="pill-btn primary" data-go="friend">Challenge a friend</button><button class="pill-btn" data-go="scores">Scoreboard</button></div></div>`:`<section class="card tasks"><div class="section-header"><h1 class="section-title">Today’s targets</h1><b>${n} / 3</b></div>
    <p class="small muted">Earn 5 Glow per target and 10 extra for all three. Tap the gold coin above to claim.</p>
    <div class="pay-track"><strong>${Object.keys(s.daily.owners||{}).length*5} / 25 Glow</strong><progress max="25" value="${Object.keys(s.daily.owners||{}).length*5}"></progress></div>
    ${rows.map(([key,label,desc,action])=>`<div class="mission ${s.daily[key]?'done':''}">
      <span class="tick" aria-hidden="true">${s.daily[key]?'✓':''}</span><div><strong id="name-${key}">${label}</strong>
      <small class="pay-hint">${s.daily.owners?.[key]?"✓ 5 Glow":"+5 Glow"}</small><span class="small muted">${s.daily.owners?.[key]?'Earned: '+reward(s,key):desc+' · '+reward(s,key)}</span></div>
      <div class="row-actions">${s.daily[key] && key!=='microHabit'?'':`<button class="pill-btn ${key==='scrollBreaker'?'primary':''}" id="do-${key}">${s.daily[key]?'Undo':action}</button>`}
      ${key==='microHabit'&&!s.daily.microHabit?'<button class="link" id="swap">Swap</button>':''}</div></div>`).join('')}
    ${s.daily.scrollBreaker?'<button class="link" id="again">Take another reset</button>':''}</section>`}
    ${journeyCard()}
    <div class="numbers"><div><b>${s.kindStreak}</b><i class="flame" aria-hidden="true"></i> Day streak</div><div><b>${s.best}</b>Best streak</div><div><b data-visible-time aria-live="off">…</b>Time in app today</div></div>
    <small class="muted">${storageAvailable()?'Manage your save in Player menu · Backup and restore.':'Storage unavailable. Progress lasts for this session only.'}</small>`;
    const find=id=>root.querySelector('#'+id);
    const habitName=find('name-microHabit');if(habitName){if(s.habit.id==='custom')habitName.dataset.custom='';habitName.textContent=s.habit.title}
    if(s.tutorial){
      find('tour').onclick=guide;
      find('skip').onclick=()=>{setPreferences({tutorial:false});render()};
    }
    wireWorld(root,render);
    find('listen').onclick=()=>{if(getState().soundEnabled)playTap('hero',getActiveHero().id);else document.getElementById('sound-toggle').focus()};
    const resetButton=find('again')||find('do-scrollBreaker');if(resetButton)resetButton.onclick=()=>openScrollBreaker({onFinished:render});
    if(find('do-brainSpark')) find('do-brainSpark').onclick=()=>navigate('gym',{gameId:pick.id});
    root.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>navigate('league',{view:b.dataset.go}));
    const habitButton=find('do-microHabit');if(habitButton)habitButton.onclick=()=>{if(toggleMicroHabit())playWin(countTasks(getState().daily)===3?'complete':'habit');else playTap();render()};
    if(find('swap')) find('swap').onclick=()=>openHabitModal(render);
  }
  render();
}
