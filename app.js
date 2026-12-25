import {readRace} from './events.js';
import {startClock} from './clock.js';
import {invite} from './duel.js';
import {setupProfile} from './profile.js';
import {startLanguages,changeLanguage} from './locale.js';
import {LOCAL_USER,rewardRows,waiting,claim} from './state.js';
import {autoBackup} from './online.js';
import {STORAGE_KEY,SESSION} from './state.js';
import {renderLeague} from './league.js';
import {interfaceLanguages,pref,save,tr,applyInterface} from './interface.js';
import {getState,toggleSound,setPreferences,subscribe,todayKey,recordAttempt,rate,countTasks,storageAvailable} from './state.js';
import {playTap} from './sound.js';
import {setupFrosta} from './frosta.js';
import {help} from './ai.js';

import {renderToday} from './today.js';
import {renderBrainGym} from './brainGym.js';
import {renderMindGarden} from './mindGarden.js';
import {world,reward} from './worlds.js';

const $=id=>document.getElementById(id);
import {audioOptions,soundtrack} from './ambience.js';
const main=$('app-main'),sheet=$('sheet'),modal=$('modal-root'),review=$('review');
let route='today',cleanup,askTimer;
const themes={auto:'System',light:'Light',dark:'Dark',ocean:'Ocean',cosmic:'Cosmic',nature:'Nature',world:'Match world'};
function appearance(){
 const s=getState();
 let mode=s.theme;
 if(mode==='world')mode={neutral:'nature',thor:'cosmic',doom:'dark',nori:'cosmic',cap:'ocean'}[world(s).id] || world(s).id;
 if(mode==='auto')mode=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
 document.documentElement.dataset.mode=mode;
 document.querySelector('meta[name=theme-color]').content=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
 $('saved-score').textContent=s.rating.value?s.rating.value+' / 5 · '+(storageAvailable()?'Saved on this device':'This session only'):'Choose a score from ½ to 5 stars.';
 $('sound-toggle').textContent=s.soundEnabled?'Sound on':'Sound off';
 $('sound-toggle').setAttribute('aria-pressed',s.soundEnabled);
 applyInterface(s.soundEnabled);
}
const scheme=matchMedia('(prefers-color-scheme: dark)');
if(scheme.addEventListener)scheme.addEventListener('change',appearance);
else scheme.addListener?.(appearance);
const snapshot=value=>JSON.parse(JSON.stringify(value));
if(!sheet.showModal){
 sheet.showModal=()=>{sheet.setAttribute('open','');sheet.open=true;$('dismiss').focus()};
 sheet.close=()=>{sheet.removeAttribute('open');sheet.open=false;schedule()};
 sheet.addEventListener('keydown',e=>{if(e.key==='Escape')sheet.close()});
}
function show(title,html){
 sheet.classList.remove('player-drawer');
 sheet.innerHTML=`<div class="section-header"><h2 class="section-title" id="dialog-title">${title}</h2><button id="dismiss" class="pill-btn">Close</button></div>${html}`;
 sheet.setAttribute('aria-labelledby','dialog-title');
 $('dismiss').textContent=tr(10);$('dismiss').onclick=()=>sheet.close();
 if(!sheet.open)sheet.showModal();
 sheet.scrollTop=0;
}
function setupAlerts(){
 const toggle=$('alerts'), status=$('alert-status'), test=$('test-alert');
 if(location.protocol==='file:' || !('Notification' in window) || !('serviceWorker' in navigator) ||
    !('showNotification' in ServiceWorkerRegistration.prototype)){
   toggle.hidden=test.hidden=true;
   status.textContent='Device alerts aren’t available here. You’ll still see updates in the app.';
   return;
 }
 function draw(){
   const on=Notification.permission==='granted' && !!getState().updateAlerts;
   toggle.textContent=on?'Turn alerts off':'Enable alerts';
   toggle.setAttribute('aria-pressed',on);
   test.hidden=!on;
   status.textContent=Notification.permission==='denied'?'Allow notifications in your device or browser settings to use alerts.':
     'When DoomBreak checks online, get one alert per new version. Tap it to review the update.';
 }
 draw();
 toggle.onclick=async()=>{
   try {
     const enable=toggle.getAttribute('aria-pressed')!=='true';
     if(enable && Notification.permission!=='granted' && await Notification.requestPermission()!=='granted'){draw();return}
     setPreferences({updateAlerts:enable});
     draw();
   }catch{status.textContent='Could not change alerts. Check browser permissions.'}
 };
 test.onclick=async()=>{
   try{
     const reg=await navigator.serviceWorker.getRegistration();
     await notify(reg,true);
     status.textContent='Test requested. Check your notification centre and device settings.';
   }catch{status.textContent='Test failed. Reopen online and check notification permissions.'}
 };
}
async function notify(reg,test=false){
 if(!reg?.active || !getState().updateAlerts || Notification.permission!=='granted')throw Error('Unavailable');
 await reg.showNotification(test?'DoomBreak · Test alert':'DoomBreak update ready',{
   body:test?'Update alerts are on. No installation needed.':'Open DoomBreak to choose Update now or Later.',
   icon:new URL('icon-192.png',location.href).href, tag:test?'doombreak-test':'doombreak-update'
 });
}
function settings(section='Display'){
 const contents={
 Language:`<label>${tr(13)} <select id="ui-language" translate="no">${Object.entries(interfaceLanguages).map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}</select></label><p class="small muted">Choose your language. Your browser can download an extra language pack for longer text.</p><small>Some text may stay in English without a language pack.</small>`,
 Display:`<p><label><input type="checkbox" id="show-frosta"> ${tr(14)}</label></p><p><label><input type="checkbox" id="calm-motion"> ${tr(15)}</label></p>`,
 Audio:`<button class="pill-btn" id="settings-sound">${tr(getState().soundEnabled?5:6)}</button><p><label><input type="checkbox" id="music-choice"> Background music</label></p><label>Music volume <input id="music-level" type="range" min="0" max="100"></label>`,
 Theme:`<div class="looks">${Object.entries(themes).map(([id,label])=>`<button class="choice-btn" data-look="${id}"><i></i>${label}</button>`).join('')}</div><p class="small muted">System follows your device. Match world changes the colors when you switch worlds.</p>
 `,
 Updates:`<p>DoomBreak · Release 19</p><p id="alert-status" aria-live="polite" class="small"></p>
 <button id="alerts" class="pill-btn primary">Enable alerts</button>
 <button id="test-alert" class="pill-btn" hidden>Test alert</button>`
 };
 show(section,contents[section]+'<p><button class="link" id="back-profile">Back to menu</button></p>');
 $('back-profile').onclick=()=>$('profile').click();
 if(section==='Updates')setupAlerts();
 if(section==='Language'){
  $('ui-language').value=pref('lang','en');
  $('ui-language').onchange=e=>{save('lang',e.target.value);changeLanguage(e.target.value);appearance();settings(section)};
 }
 if(section==='Display'){
 $('show-frosta').checked=pref('frosta','1')==='1';$('show-frosta').onchange=e=>{save('frosta',e.target.checked?'1':'0');appearance()};
 $('calm-motion').checked=pref('motion','0')==='1';$('calm-motion').onchange=e=>{save('motion',e.target.checked?'1':'0');appearance()};
 
 }
 if(section==='Audio'){
  audioOptions();
  $('settings-sound').onclick=()=>{toggleSound();soundtrack();$('settings-sound').textContent=tr(getState().soundEnabled?5:6)};
 }
 const update=()=>sheet.querySelectorAll('[data-look]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.look===getState().theme));
 update();
 sheet.querySelectorAll('[data-look]').forEach(b=>b.onclick=()=>{setPreferences({theme:b.dataset.look});update()});
};

$('looks').onclick=()=>settings();
let difficulty='', misses=0;
document.addEventListener('frosta-miss',e=>{
  if(!Object.prototype.hasOwnProperty.call(help,e.detail))return;
  if(difficulty!==e.detail) misses=0;
  difficulty=e.detail;
  if(++misses===2){
    $('guide').dataset.help='true';
    if(modal.classList.contains('hidden'))toast('Stuck? Game guide has a tip for '+help[difficulty][0]+'.');
  }
});
const {guide,chat}=setupFrosta({show,navigate,suggest:()=>misses>=2?difficulty:''});
$('guide').onclick=guide;
$('sound-toggle').onclick=()=>{toggleSound();playTap('hero',getState().heroId)};
function navigate(next,opts={}){
 if($('bubble')&&(next!=='today'||cleanup))$('bubble').hidden=true;
 cleanup?.();
 route=next;main.dataset.screen=next;delete main.dataset.league;if(route!=='league')soundtrack();
 document.querySelectorAll('[data-route]').forEach(b=>{
   const active=b.dataset.route===route;
   b.classList.toggle('active',active);
   if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
 });
 cleanup=({today:renderToday,gym:renderBrainGym,garden:renderMindGarden,league:renderLeague})[route](main,{navigate,guide,chat,...opts});
 window.scrollTo(0,0);
}
document.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>{playTap();navigate(b.dataset.route)});
$('brand-home').onclick=()=>navigate('today');
$('brand-home').onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();navigate('today')}};
function toast(message){
 const el=document.createElement('div');
 el.className='toast';el.textContent=message;$('toast-root').innerHTML='';$('toast-root').appendChild(el);
 setTimeout(()=>el.remove(),3200);
}
const labels=['Frustrating','Disappointing','Needs work','Could be better','Okay','Good','Enjoyable','Great','Almost perfect','Loved it'];
function ask(){
 const r=getState().rating;
 if(document.querySelector('.run-slot,.contest')||!r.pending||r.dismissed||r.value||!review.hidden||sheet.open||!modal.classList.contains('hidden'))return;
 review.hidden=false;
 review.classList.add('invite');
 review.innerHTML='<button id="rate-now">☆ Rate your break</button><button aria-label="Remind me later" id="later">Later</button>';
 $('later').onclick=()=>{rate({last:todayKey(),pending:false});review.hidden=true;review.innerHTML=''};
 $('rate-now').onclick=openRating;
}
$('rate-project').onclick=()=>openRating();
$('feedback').onclick=()=>feedback();
function feedback(topic=''){
 show('Feedback for Manav',`<form id="feedback-form">
 <label for="category">What would you like to share?</label>
 <select id="category"><option>Suggestion</option><option>Bug report</option><option>What I liked</option><option>Other</option></select>
 <label for="comment">Message</label>
 <textarea id="comment" rows="5" maxlength="600" required placeholder="What happened? If something broke, which browser did you use?"></textarea>
 <label id="include-label"><input type="checkbox" id="include"> Include my rating</label>
 <p class="small muted">Review and send the draft in your email app. If it doesn’t open, copy your message to masoproduction07@gmail.com.</p>
 <button class="pill-btn primary">Open email draft</button> <button type="button" class="pill-btn" id="copy-message">Copy</button><p role="status" id="copied"></p></form>`);
 const score=getState().rating.value;
 $('include-label').hidden=!score;
 if(topic){$('category').value='Bug report';$('comment').value=topic+' — '}
 function draft(){
   return $('comment').value.trim()+($('include').checked?'\nRating: '+score+'/5':'');
 }
 $('feedback-form').onsubmit=e=>{
   e.preventDefault();
   if(!$('comment').value.trim())return $('comment').focus();
   location.href='mailto:masoproduction07@gmail.com?subject='+encodeURIComponent('DoomBreak · '+$('category').value)+'&body='+encodeURIComponent(draft());
 };
 $('copy-message').onclick=async()=>{
   if(!$('comment').value.trim())return $('comment').focus();
   try{await navigator.clipboard.writeText(draft());$('copied').textContent='Copied. Paste it into your email.'}
   catch{$('comment').focus();$('comment').select();$('copied').textContent='Select Copy to copy your message.'}
 };
}
function openRating(){
 review.hidden=false;
 review.classList.remove('invite');
 review.innerHTML=`<div class="section-header"><strong>Rate DoomBreak</strong><button id="later">Later</button></div>
 <div class="stars" role="radiogroup" aria-label="Rate from half a star to five">${Array.from({length:10},(_,i)=>`<label><input type="radio" name="score" value="${(i+1)/2}" aria-label="${(i+1)/2} out of 5"><svg aria-hidden="true" viewBox="${i%2*24} 0 24 48"><path d="M24 3 31 16 46 19 35 30 38 45 24 38 10 45 13 30 2 19 17 16Z"/></svg></label>`).join('')}</div>
 <div id="reaction" role="status">Left half for ½, right half for a full star.</div>
 <div id="opinion" hidden><textarea aria-label="Optional feedback" maxlength="400" placeholder="Optional feedback"></textarea><p class="small muted">Only sent if you choose email and send the draft.</p><a id="send">Email feedback</a></div>
 <div class="section-header"><button id="never">Don’t ask again</button><button id="finish" hidden class="pill-btn primary">Save rating</button></div>`;
 $('later').focus({preventScroll:true});
 const end=options=>{rate({...options,last:todayKey(),pending:false});review.hidden=true;review.innerHTML=''};
 $('later').onclick=()=>end({});
 $('never').onclick=()=>end({dismissed:true});
 review.onchange=e=>{
   if(e.target.name!=='score')return;
   const v=Number(e.target.value),n=v*2;
   playTap('rating',n);
   const color=['#e06a72','#e87554','#e68f38','#daa53d','#d99932','#62ad66','#259993','#569de1','#ab82ed','#efa727'][n-1];
   review.style.setProperty('--tone',color);
   review.querySelectorAll('label').forEach((l,i)=>l.classList.toggle('lit',i<n));
   $('reaction').textContent=v+' / 5 · '+labels[n-1];
   $('opinion').hidden=$('finish').hidden=false;
   if(review.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches){
     for(let i=0;i<n+3;i++){
       const spark=document.createElement('span');
       spark.className='spark';spark.textContent='·○◇+✧✦❋✴♥★'[n-1];spark.setAttribute('aria-hidden','true');
       review.append(spark);
       const a=i*2*Math.PI/(n+3);
       spark.animate([{transform:'scale(.3)'},{transform:'translate('+Math.cos(a)*(45+n*6)+'px,'+Math.sin(a)*60+'px) rotate('+n*22+'deg)',opacity:0}],{duration:420+n*45}).onfinish=()=>spark.remove();
     }
   }
   const update=()=>$('send').href='mailto:masoproduction07@gmail.com?subject='+encodeURIComponent('DoomBreak · '+v+'/5')+'&body='+encodeURIComponent(review.querySelector('textarea').value);
   update();review.querySelector('textarea').oninput=update;
   $('finish').onclick=()=>end({value:v});
   $('send').onclick=()=>setTimeout(()=>end({value:v}),0);
 };
}
function schedule(){
 clearTimeout(askTimer);
 if(getState().rating.pending)askTimer=setTimeout(ask,900);
}
sheet.onclose=schedule;
new MutationObserver(()=>{
 const active=!modal.classList.contains('hidden');
 document.querySelector('.app-shell').inert=active;
 review.inert=active;
 if(active)modal.querySelector('button')?.focus({preventScroll:true});
 else schedule();
}).observe(modal,{attributes:true,attributeFilter:['class'],childList:true});
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return;
 if(!modal.classList.contains('hidden'))modal.querySelector('#hm-close,#sb-close,#sb-done')?.click();
 else if(!sheet.open&&!review.hidden)$('later').click();
});
document.addEventListener('click',e=>{
 if(e.target.closest('.choice-btn[data-idx],.choice-btn[data-side],.option-tile,.num-bubble,.echo-tile')){
  recordAttempt();schedule();
 }
},true);
let prior=snapshot(getState());
function indicate(){
 for(const [id,key] of [['wallet','coins'],['gems','prisms']]){
  $(id).classList.toggle('ready-pay',waiting(key)>0);
  $(id).title=waiting(key)+' to claim';
 }
}
function rewards(key,msg=''){
 const p=getState().progression,name=key==='coins'?'Glow':'Prisms';
 const top=sheet.scrollTop;
 show(name+' rewards',`<div class="db-split"><h3>${p[key]} ${name}</h3><b>${waiting(key)} to claim</b></div>
 <p role="status">${msg||'Rewards build up until you claim them.'}</p>
 ${Object.entries(rewardRows[key]).map(([id,label])=>{
 const amount=p.pending[key+'-'+id]||0;
 return `<div class="bot-row db-split"><span>${label}</span><button class="pill-btn ${amount?'primary':''}" data-claim="${id}" ${amount?'':'disabled'}>${amount?'Claim '+amount:'Locked'}</button></div>`
 }).join('')}`);
 if(msg)sheet.scrollTop=top;
 sheet.querySelectorAll('[data-claim]').forEach(b=>b.onclick=()=>{
  const val=p.pending[key+'-'+b.dataset.claim];
  rewards(key,claim(key,b.dataset.claim)?val+' '+name+' added.':'Could not save. Reload to check your balance.');
 });
}
document.addEventListener('open-shop',()=>navigate('league',{view:'shop'}));
$('wallet').onclick=()=>rewards('coins');
$('gems').onclick=()=>rewards('prisms');
indicate();
$('crystals').textContent=getState().progression.prisms;
$('balance').textContent=getState().progression.coins;
subscribe(s=>{
 indicate();
 for(const el of document.querySelectorAll('[data-balance]'))el.textContent=s.progression[el.dataset.balance];
 $('crystals').textContent=s.progression.prisms;
 $('balance').textContent=s.progression.coins;
 appearance();
 const before=world(prior),after=world(s);
 const earned=['scrollBreaker','brainSpark','microHabit'].filter(k=>s.daily[k]&&!prior.daily[k]&&!prior.daily.owners?.[k]).map(k=>reward(s,k));
 if(after.id===before.id && after.stage>before.stage)earned.push(after.items[after.stage-1]);
 if(s.stats.gamesPlayed>prior.stats.gamesPlayed){difficulty='';misses=0;$('guide').dataset.help='false'}
 const gain=s.progression.coins-prior.progression.coins;
 if(gain>0||earned.length)toast([gain>0?'+'+gain+' Glow':'',...earned,countTasks(s.daily)===3&&countTasks(prior.daily)<3?'Day complete!':''].filter(Boolean).join(' · '));
 prior=snapshot(s);
 schedule();
});
function rollover(){
 const s=getState();
 if(prior.daily.date===s.daily.date&&prior.progression.season.id===s.progression.season.id)return;
 prior=snapshot(s);
 if(route!=='gym'&&modal.classList.contains('hidden')&&!document.querySelector('.contest,.db-online'))navigate(route);
}
setInterval(rollover,15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)rollover()});
window.addEventListener('storage',e=>{if(e.key===LOCAL_USER||e.key===SESSION||e.key===STORAGE_KEY && e.newValue && document.hidden) location.reload()});
setupProfile({navigate,show,settings});startClock();
startLanguages();
appearance();let returnLeague=false;try{returnLeague=!!sessionStorage.getItem('db-league-return');sessionStorage.removeItem('db-league-return')}catch{}const initial=sessionStorageSafeRoute();function startLink(){
 const ticket=readRace(location.hash)||invite();
 if(!ticket)return false;
 history.replaceState(null,'',location.pathname+location.search);
 navigate('league',{view:ticket.race?'legend':'friend',ticket});
 return true;
}
if(!startLink())returnLeague?navigate('league',{view:'online'}):navigate(initial,initial==='league'?{view:'online'}:{});
window.addEventListener('hashchange',startLink);schedule();autoBackup();
function sessionStorageSafeRoute(){try{const back=sessionStorage.getItem('league-back');sessionStorage.removeItem('league-back');if(back)return 'league'}catch{}return 'today'}

const install = $('install');
let invitation;
install.hidden = location.protocol==='file:' || navigator.standalone || matchMedia('(display-mode: standalone)').matches;
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  invitation = event;
});
window.addEventListener('appinstalled', () => { install.hidden = true; });
install.onclick = async () => {
  if (invitation) {
    const request = invitation;
    invitation = null;
    try {
      await request.prompt();
      if ((await request.userChoice).outcome === 'accepted') install.hidden = true;
      return;
    } catch { /* Show the browser instructions below. */ }
  }
  show('Install DoomBreak', `<p><b>Android</b> · Open Chrome’s menu and choose Install and create shortcut or Add to Home screen. Tap Install.</p>
    <p><b>iPhone or iPad</b> · In Safari, tap Share, then Add to Home Screen. Turn on Open as Web App if shown and tap Add.</p>
    <p><b>Computer</b> · Look for the install icon in the address bar in Chrome or Edge.</p>
    <p class="small muted">Open the app once online before playing offline. Progress stays in this browser or app and may be separate on another device.</p>`);
};
function registerOffline() {
  if(location.protocol==='file:'||!navigator.serviceWorker)return;
  const sw = navigator.serviceWorker;
  const prompt = $('upgrade');
  let registration, deferred=false;
  function query(worker, action) {
    return new Promise(resolve=>{
      const channel=new MessageChannel();
      const timeout=setTimeout(()=>{channel.port1.close();resolve('failed')},6000);
      channel.port1.onmessage=e=>{
        clearTimeout(timeout);
        channel.port1.close();
        resolve(e.data);
      };
      worker.postMessage(action,[channel.port2]);
    });
  }
  async function check(){
    const worker=registration?.waiting || sw.controller;
    if (!worker || deferred) return;
    const result=await query(worker,'check');
    if(!deferred && result==='available'){
      prompt.hidden=false;
      if(getState().updateAlerts && 'Notification' in window && Notification.permission==='granted'){
        const version=await query(worker,'version');
        if(/^doombreak-shell-\d+$/.test(version) && getState().alertedVersion!==version){
          setPreferences({alertedVersion:version});
          try {await notify(registration)}catch{setPreferences({alertedVersion:null})}
        }
      }
    }
    if(result==='current')prompt.hidden=true;
  }
  $('postpone').onclick=()=>{deferred=true;prompt.hidden=true};
  $('apply').onclick=async()=>{
    const worker=registration?.waiting || sw.controller;
    if(!worker)return;
    $('apply').disabled=$('postpone').disabled=true;
    const result=await query(worker,'apply');
    if(result==='applied'){
      location.reload();
    }else{
      $('upgrade-text').textContent='Update unavailable. Reopen online to try again.';
      $('apply').disabled=$('postpone').disabled=false;
    }
  };
  sw.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
    registration=reg;
    const watch=()=>reg.installing?.addEventListener('statechange',check);
    reg.addEventListener('updatefound',watch);
    watch();
    sw.addEventListener('controllerchange',check);
    sw.addEventListener('message',e=>{
      if(e.data==='review-update'){
        deferred=false;
        check().then(()=>prompt.scrollIntoView({block:'center'}));
      }
    });
    setInterval(()=>{if(!document.hidden && navigator.onLine)reg.update().catch(()=>{})},30*60*1000);
    check();
    window.addEventListener('online',()=>reg.update().catch(()=>{}));
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden){check();reg.update().catch(()=>{})}
    });
  }).catch(error=>console.warn('Offline play unavailable',error));
}

try {registerOffline()} catch { /* Embedded browsers may deny storage. */ }

let introEnd;
function skipIntro(){
  clearTimeout(introEnd);
  $('studio').hidden=true;
}
function intro(){
  $('studio').hidden=false;
  introEnd=setTimeout(skipIntro,2150);
}
$('studio').onclick=skipIntro;
$('intro-replay').onclick=intro;
document.addEventListener('keydown',skipIntro);
try{
 if(!sessionStorage.getItem('maso-5') && !matchMedia('(prefers-reduced-motion: reduce)').matches){
   sessionStorage.setItem('maso-5','seen');
   intro();
 }
}catch{ /* With storage blocked, offer the replay button only. */ }
