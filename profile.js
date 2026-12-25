import {face,editFace,refreshFace,honors} from './identity.js';
import {getState,getProgression,profiles,localUser,account,LOCAL_USER,LOCAL_LIST,restoreSave,storageAvailable} from './state.js';
import {cloudReady} from './online.js';
import {badge} from './badges.js';
import {pref,interfaceLanguages} from './interface.js';

const art={
 person:'M4 21v-2c0-6 16-6 16 0v2 M16 8a4 4 0 1 1-8 0a4 4 0 1 1 8 0',
 enter:'M12 3h8v18h-8 M3 12h12 M10 7l5 5-5 5',
 cloud:'M7 18a5 5 0 0 1 0-10A7 7 0 0 1 20 11a4 4 0 0 1-2 7Z',
 gear:'M3 6h8m5 0h5M3 18h5m5 0h8M16 6a2.5 2.5 0 1 0-5 0a2.5 2.5 0 1 0 5 0M13 18a2.5 2.5 0 1 0-5 0a2.5 2.5 0 1 0 5 0',
 globe:'M22 12a10 10 0 1 0-20 0a10 10 0 1 0 20 0M2 12h20M12 2q-9 10 0 20q9-10 0-20',
 plan:'M3 5h18v16H3z M7 3v4m10-4v4M3 10h18m-12 5 2 2 4-4',
 save:'M4 16v5h16v-5M12 3v13m-5-5 5 5 5-5',
 star:'M12 2l3 7 7 .5-5 5 1 7-6-3.5-6 3.5 1-7-5-5L9 9Z'
};
const icon=id=>`<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${art[id]}"/></svg>`;
async function pinCheck(pin,salt){
  const bytes=new TextEncoder();
  const key=await crypto.subtle.importKey('raw',bytes.encode(pin),'PBKDF2',false,['deriveBits']);
  const result=await crypto.subtle.deriveBits({name:'PBKDF2',salt:bytes.encode(salt),iterations:600000,hash:'SHA-256'},key,256);
  return Array.from(new Uint8Array(result),v=>v.toString(16).padStart(2,'0')).join('');
}
export function setupProfile({navigate,show,settings}){
 const el=id=>document.getElementById(id),sheet=el('sheet'),local=localUser(),online=account();
 refreshFace();
 const name=online?.alias||local?.name;
 el('profile').classList.toggle('connected',!!name);
 const go=(route,opts)=>{sheet.close();navigate(route,opts)};
 const onlinePage=()=>go('league',{view:'online'});
 function display(title,html){
   show(title,html);
   sheet.classList.add('player-drawer');
   if(el('profile-name')){el('profile-name').translate=!name;el('profile-name').textContent=name||'Guest';}
   if(el('return-menu'))el('return-menu').onclick=menu;
 }
 const back='<button id="return-menu" class="link">Back to menu</button>';
 function summary(){
   const p=getProgression();
   return `<div class="player-summary">${face()}${getState().rankMode==="ranked"?badge(p.rank.name,60):""}<div><strong id="profile-name" translate="no"></strong><div>${getState().rankMode==="ranked"?p.rank.name:"Normal"} · Level ${p.level}</div><small>${online?'Cloud account':local?'Device profile':'Guest progress'}</small></div></div>`;
 }
 function menu(){
   const items=[
    ['person','Account info',info],
    ...(!online?[['enter',local?'Switch player':'Sign in',()=>login(false)],['person','Create profile',()=>login(true)]]:[]),
    ['person','Profile picture',()=>editFace(display,back,menu)],
    ['star','Achievements',()=>display('Achievements',honors()+back)],
    ['plan','My day',plan],
    ['person','Challenge a friend',()=>go('league',{view:'friend'})],
    ['star','World shop',()=>go('league',{view:'shop'}),getProgression().coins+' Glow'],
    ['plan','Scoreboard',()=>go('league',{view:'scores'})],
    ['star','Rank and season',()=>go('league',{view:'season'})],
    ['globe','Language',()=>settings('Language'),interfaceLanguages[pref('lang','en')]],
    ['star','Theme',()=>settings('Theme')],
    ['gear','Audio',()=>settings('Audio')],
    ['gear','Display',()=>settings('Display')],
    ['cloud','Updates',()=>settings('Updates')],
    ['save','Backup and restore',()=>go('league',{view:'backup'})],
    ['cloud',online?'Online account': 'Cloud sign-in',onlinePage,cloudReady?'':'Pending'],
    ...(local&&!online?[['enter','Sign out',()=>{localStorage.removeItem(LOCAL_USER);location.reload()}]]:[])
   ];
   display('Player menu',summary()+`<div class="player-rows">${items.map(([id,label,fn,note],i)=>`<button data-entry="${i}" class="${label==='Achievements'?'medal-link':''}">${icon(id)}<span>${label}</span>${note?`<small>${note}</small>`:''}</button>`).join('')}</div>`);
   sheet.querySelectorAll('[data-entry]').forEach(b=>b.onclick=items[b.dataset.entry][2]);
 }
 function info(){
   const s=getState(),p=getProgression();
   display('Account info',summary()+`<div class="player-stats">${[[s.kindStreak,'Day streak'],[s.stats.gamesPlayed,'Puzzles solved'],[p.coins,'Glow'],[p.prisms,'Prisms'],[Object.keys(s.progression.cups).length,'Trophies']].map(([n,label])=>`<div><b>${n}</b>${label}</div>`).join('')}</div>
   <p>${online?'Manage your cloud save in Online.':'This progress is on this device. Download a backup before clearing your browser.'}</p>
   <button class="pill-btn" id="my-face">Profile picture</button> <button class="pill-btn primary" id="my-save">Backup and restore</button> ${back}`);
   el('my-face').onclick=()=>editFace(display,back,menu);el('my-save').onclick=()=>go('league',{view:'backup'});
 }
 function plan(){
   const s=getState(),p=getProgression();
   const week=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()+i-6);const key=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');return `<div><small>${d.toLocaleDateString(pref('lang','en'),{weekday:'narrow'})}</small><b>${s.history[key]||0}</b></div>`});
   display('My day',`<div class="kicker">Last 7 days</div><div class="week-plan">${week.join('')}</div>
    <p>${s.daily.scrollBreaker?s.daily.brainSpark?s.daily.microHabit?'Today complete · New targets at midnight':'Finish your habit and mark it done.':'Solve your daily puzzles.':'Start with a reset.'}</p>
    <div class="feedback-note">${p.ready?'Trial ready':p.level===500?'Journey complete':p.nextLevelXp+' XP to your next trial'}</div>
    <button class="pill-btn primary" id="go-today">Today</button> <button class="pill-btn" id="go-level">Levels</button> ${back}`);
   el('go-today').onclick=()=>go('today');el('go-level').onclick=()=>go('league',{view:'trial'});
 }
 document.addEventListener('league-login',()=>login(false,true));
 function login(create,fromLeague=false){
   const list=profiles();
   const adding=create||!list.length;
   display(create?'Create profile':'Sign in',`<form id="device-login">
     ${!create&&!list.length?'<p>No profiles here yet. Create one to sign in.</p>':''}
     <p>${adding?'Choose a name and a six-digit PIN for this device.':'Pick your profile and enter your six-digit PIN.'}</p>
     <label>Player name${adding?'<input id="nickname" required maxlength="24" autocomplete="off">':'<select translate="no" id="player-choice"></select>'}</label>
     <label>Device PIN<input id="pin" required type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="off"></label>
     ${adding&&!local?'<label class="copy-progress"><input type="checkbox" id="use-guest" checked> Copy my guest progress</label>':''}
     <p class="small muted">This PIN only controls profile switching on this device. It cannot recover a lost save. Keep a backup.</p>
     <p role="alert"></p>
     <button class="pill-btn primary">${adding?'Create profile':'Sign in'}</button></form>
     ${!create?'<button class="link" id="to-cloud">Cloud sign-in</button>':''} ${back}`);
   if(el('to-cloud'))el('to-cloud').onclick=onlinePage;
   if(!adding)for(const p of list)el('player-choice').add(new Option(p.name,p.id));
   const form=el('device-login');
   form.onsubmit=async e=>{
     e.preventDefault();const submit=form.querySelector('button'),status=form.querySelector('[role=alert]');
     if(submit.disabled)return;
     submit.disabled=true;
     try{
       if(!storageAvailable()||!crypto.subtle)throw Error();
       const pin=el('pin').value;
       let id=el('player-choice')?.value;
       if(adding){
         const nickname=el('nickname').value.trim();
         if(!nickname||profiles().some(p=>p.name.toLowerCase()===nickname.toLowerCase()))return status.textContent='Choose another name.';
         id='device-'+crypto.randomUUID().replaceAll('-','');
         const check=await pinCheck(pin,id);
         if(!sheet.open||!form.isConnected)return;
         if(el('use-guest')?.checked)restoreSave(getState(),id);
         localStorage.setItem(LOCAL_LIST,JSON.stringify([...profiles(),{name:nickname,id,check}]));
       }else if((await pinCheck(pin,id))!==list.find(p=>p.id===id)?.check){
         status.textContent='Incorrect PIN. Try again.';return;
       }
       if(!sheet.open||!form.isConnected)return;
       localStorage.setItem(LOCAL_USER,id);if(fromLeague)try{sessionStorage.setItem('db-league-return','1')}catch{}location.reload();
     }catch{status.textContent='Unable to save. Check browser storage.'}
     finally{submit.disabled=false}
   };
 }
 el('profile').onclick=menu;
}
