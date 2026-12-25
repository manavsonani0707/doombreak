import {honors} from './identity.js';
import {getState,getProgression,storageAvailable} from './state.js';
import {pref,interfaceLanguages} from './interface.js';
import {badge} from './badges.js';

export function setupProfile({navigate,show,settings}){
 const el=id=>document.getElementById(id),sheet=el('sheet');
 const go=(route,opts)=>{sheet.close();navigate(route,opts)};
 function display(title,html){
   show(title,html);
   sheet.classList.add('player-drawer');
   if(el('return-menu'))el('return-menu').onclick=menu;
 }
 const back='<button id="return-menu" class="link">Back to menu</button>';
 function summary(){
   const s=getState(),p=getProgression();
   return `<div class="player-summary">${s.rankMode==='ranked'?badge(p.rank.name,50):'<span aria-hidden="true">✦</span>'}<div><strong>Play without an account</strong><div>${s.rankMode==='ranked'?p.rank.name:'Normal'} · Level ${p.level}</div><small>${storageAvailable()?'Progress stays on this device.':'Progress lasts for this session only.'}</small></div></div>`;
 }
 function menu(){
   const items=[
    ['✦','My progress',info],
    ['★','Achievements',()=>display('Achievements',honors()+back)],
    ['☀','My day',plan],
    ['◇','Challenge a friend',()=>go('league',{view:'friend'})],
    ['✧','World shop',()=>go('league',{view:'shop'}),getProgression().coins+' Glow'],
    ['♜','Rank and season',()=>go('league',{view:'season'})],
    ['文','Language',()=>settings('Language'),interfaceLanguages[pref('lang','en')]],
    ['☼','Theme',()=>settings('Theme')],
    ['♫','Audio',()=>settings('Audio')],
    ['⚙','Display',()=>settings('Display')],
    ['↻','Updates',()=>settings('Updates')],
    ['↓','Backup and restore',()=>go('league',{view:'backup'})]
   ];
   display('Game menu',summary()+`<div class="player-rows">${items.map(([icon,label,fn,note],i)=>`<button data-entry="${i}" class="${label==='Achievements'?'medal-link':''}"><span aria-hidden="true" style="flex:0 0 22px">${icon}</span><span>${label}</span>${note?`<small>${note}</small>`:''}</button>`).join('')}</div>`);
   sheet.querySelectorAll('[data-entry]').forEach(b=>b.onclick=items[b.dataset.entry][2]);
 }
 function info(){
   const s=getState(),p=getProgression();
   display('My progress',summary()+`<div class="player-stats">${[[s.kindStreak,'Day streak'],[s.stats.gamesPlayed,'Puzzles solved'],[p.coins,'Glow'],[p.prisms,'Prisms'],[Object.keys(s.progression.cups).length,'Trophies']].map(([n,label])=>`<div><b>${n}</b>${label}</div>`).join('')}</div>
   <p>Download a backup before clearing your browser.</p><button class="pill-btn primary" id="my-save">Backup and restore</button> ${back}`);
   el('my-save').onclick=()=>go('league',{view:'backup'});
 }
 function plan(){
   const s=getState(),p=getProgression();
   const week=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()+i-6);const key=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');return `<div><small>${d.toLocaleDateString(pref('lang','en'),{weekday:'narrow'})}</small><b>${s.history[key]||0}</b></div>`});
   display('My day',`<div class="kicker">Last 7 days</div><div class="week-plan">${week.join('')}</div><p>${s.daily.scrollBreaker?s.daily.brainSpark?s.daily.microHabit?'Today complete · New targets at midnight':'Finish your habit and mark it done.':'Solve your daily puzzles.':'Start with a reset.'}</p>
    <div class="feedback-note">${p.ready?'Trial ready':p.level===500?'Journey complete':p.nextLevelXp+' XP to your next trial'}</div>
    <button class="pill-btn primary" id="go-today">Today</button> <button class="pill-btn" id="go-level">Levels</button> ${back}`);
   el('go-today').onclick=()=>go('today');el('go-level').onclick=()=>go('league',{view:'trial'});
 }
 el('profile').onclick=menu;
}
