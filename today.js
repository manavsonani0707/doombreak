import {getActiveHero,renderHeroSvg,SQUAD_HEROES} from "./mascot.js";
import {getState,getProgression,setPreferences,HABIT_PRESETS,setCustomHabit,toggleMicroHabit,countTasks,storageAvailable} from './state.js';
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
    const s=getState(), n=countTasks(s.daily), progression=getProgression();
    const rows=[
      ['scrollBreaker','Break a scroll urge','Finish a puzzle and a short pause','Start reset'],
      ['brainSpark','Solve one puzzle','A reset puzzle counts too','Play'],
      ['microHabit','','Mark this after doing it away from the screen','Mark done']
    ];
    root.innerHTML=`
    ${s.tutorial?'<div class="welcome"><strong>New here?</strong> Try one puzzle, pause, then do a small habit. <button class="link" id="tour">Show me how</button><button id="skip">Skip</button></div>':''}
    <section class="world-card companion">
      <div class="buddy">
        <button class="portrait" id="listen" aria-label="Play companion sound">${renderHeroSvg(s.heroId,'happy',80)}</button>
        <div><div class="kicker">Today’s companion</div><h2>${getActiveHero().name}</h2>
        <span class="small muted">${['Pick a target to begin.','One down. Two to go.','One more for a streak day.','You did it! See your rewards in My world.'][n]}</span></div>
      </div>
      <div class="tabs" role="group" aria-label="Choose a companion">
        ${SQUAD_HEROES.map(h=>`<button data-world="${h.id}" aria-pressed="${h.id===getActiveHero().id}">${({neutral:'Pip',doom:'Doom',thor:'Thunder',cap:'Shield'})[h.id]||h.name.split(' ')[0]}</button>`).join('')}
      </div>
    </section>
    <section class="card tasks">
    ${s.history[s.daily.date]===3?`<div class="section-header"><h1 class="section-title">Today complete</h1><b>3 / 3 ✓</b></div><p class="small muted">You finished all three targets. Your streak day is saved, and a fresh set will appear tomorrow.</p><div class="feedback-note" role="status">Nice work. You can keep exploring games, or take a proper break.</div>`:`<div class="section-header"><h1 class="section-title">Today’s targets</h1><b>${n} / 3</b></div>
    <p class="small muted">Each target adds a charm to the scene. Complete all three for a streak day.</p>
    ${rows.map(([key,label,desc,action])=>`<div class="mission ${s.daily[key]?'done':''}">
      <span class="tick" aria-hidden="true">${s.daily[key]?'✓':''}</span><div><strong id="name-${key}">${label}</strong>
      <span class="small muted">${s.daily.owners?.[key]?'Earned: '+reward(s,key):desc+' · '+reward(s,key)}</span></div>
      <div class="row-actions">${s.daily[key] && key!=='microHabit'?'':`<button class="pill-btn ${key==='scrollBreaker'?'primary':''}" id="do-${key}">${s.daily[key]?'Undo':action}</button>`}
      ${key==='microHabit'&&!s.daily.microHabit?'<button class="link" id="swap">Swap</button>':''}</div></div>`).join('')}
    ${s.daily.scrollBreaker?'<button class="link" id="again">Take another reset</button>':''}`}
    </section>
    <section class="card-soft" aria-label="Player progress">
      <div class="section-header"><div><div class="kicker">Your journey</div><h2 class="section-title">Level ${progression.level} / ${progression.maxLevel}</h2></div><span class="game-chip chip-sage">${progression.name}</span></div>
      <p class="small muted">Earn points by completing targets and games. Each level takes 100 journey points. The five leagues each have five divisions.</p>
      <progress max="100" value="${progression.level===500?100:progression.xp%100}" aria-label="Progress to the next level"></progress>
      <div class="small muted">${progression.level===500?'Maximum level reached.':`${progression.nextLevelXp} points to level ${progression.level+1}.`} · ${progression.rank.boss?'Milestone level':''}</div>
      <div class="row-actions" style="margin-top:10px"><span class="pill-btn">${progression.coins} Glow coins</span><span class="pill-btn">${progression.season.xp} season points</span></div>
      <p class="small muted">Season points reset every two months. Your level and Glow coins stay in this browser.</p>
    </section>
    <div class="numbers"><div><b>${s.kindStreak}</b><i class="flame" aria-hidden="true"></i> Day streak</div><div><b>${s.best}</b>Best streak</div><div><b>${s.stats.minutesReclaimed}m</b>Est. time saved</div></div>
    <small class="muted">${storageAvailable()?'Progress stays in this browser.':'Storage unavailable. Progress lasts for this session only.'}</small>`;
    const find=id=>root.querySelector('#'+id);
    const habitName=find('name-microHabit');if(habitName)habitName.textContent=s.habit.title;
    if(s.tutorial){
      find('tour').onclick=guide;
      find('skip').onclick=()=>{setPreferences({tutorial:false});render()};
    }
    wireWorld(root,render);
    find('listen').onclick=()=>{if(getState().soundEnabled)playTap('hero',getActiveHero().id);else document.getElementById('sound-toggle').focus()};
    const resetButton=find('again')||find('do-scrollBreaker');if(resetButton)resetButton.onclick=()=>openScrollBreaker({onFinished:render});
    if(find('do-brainSpark')) find('do-brainSpark').onclick=()=>navigate('gym');
    const habitButton=find('do-microHabit');if(habitButton)habitButton.onclick=()=>{if(toggleMicroHabit())playWin(countTasks(getState().daily)===3?'complete':'habit');else playTap();render()};
    if(find('swap')) find('swap').onclick=()=>openHabitModal(render);
  }
  render();
}
