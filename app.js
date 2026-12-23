import {getState,toggleSound,setPreferences,subscribe,todayKey,recordAttempt,rate,countTasks,storageAvailable} from './state.js';
import {playTap} from './sound.js';
import {tip,jokes,ideas,help,classify,recommend,learn,forget} from './ai.js';

import {renderToday} from './today.js';
import {renderBrainGym} from './brainGym.js';
import {renderMindGarden} from './mindGarden.js';
import {world,reward} from './worlds.js';

const $=id=>document.getElementById(id);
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
 $('sound-toggle').textContent=s.soundEnabled?'Sound on':'Sound off';
 $('sound-toggle').setAttribute('aria-pressed',s.soundEnabled);
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',appearance);
function show(title,html){
 sheet.innerHTML=`<div class="section-header"><h2 class="section-title" id="dialog-title">${title}</h2><button id="dismiss" class="pill-btn">Close</button></div>${html}`;
 sheet.setAttribute('aria-labelledby','dialog-title');
 $('dismiss').onclick=()=>sheet.close();
 sheet.showModal();
}
function setupAlerts(){
 const toggle=$('alerts'), status=$('alert-status'), test=$('test-alert');
 if(!('Notification' in window) || !('serviceWorker' in navigator) ||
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
$('looks').onclick=()=>{
 show('Choose a theme',`<div class="looks">${Object.entries(themes).map(([id,label])=>`<button class="choice-btn" data-look="${id}"><i></i>${label}</button>`).join('')}</div><p class="small muted">System follows your device. Match world changes the colors when you switch worlds.</p>
 <h3>Update alerts</h3><p id="alert-status" aria-live="polite" class="small"></p>
 <button id="alerts" class="pill-btn primary">Enable alerts</button>
 <button id="test-alert" class="pill-btn" hidden>Test alert</button>`);
 setupAlerts();
 const update=()=>sheet.querySelectorAll('[data-look]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.look===getState().theme));
 update();
 sheet.querySelectorAll('[data-look]').forEach(b=>b.onclick=()=>{setPreferences({theme:b.dataset.look});update()});
};
let difficulty='', misses=0;
document.addEventListener('frosta-miss',e=>{
  if(!Object.hasOwn(help,e.detail))return;
  if(difficulty!==e.detail) misses=0;
  difficulty=e.detail;
  if(++misses===2){
    $('guide').dataset.help='true';
    if(modal.classList.contains('hidden'))toast('Stuck? Meet Frosta has a tip for '+help[difficulty][0]+'.');
  }
});
function guide(){
 const suggested=misses>=2?difficulty:'';
 $('guide').dataset.help='false';
 show('Meet Frosta',`<div class="nori"><span class="frost-icon" aria-hidden="true">❄</span>
 <p>I can help with puzzles, streaks and the app. Your questions stay on this device. I learn from your votes.</p></div>
 <form id="ask-frosta"><label for="question">What’s giving you trouble?</label>
 <input id="question" type="text" autocomplete="off" maxlength="180" placeholder="Why did my streak reset?" required>
 <div class="frosta-actions"><button class="pill-btn primary">Ask Frosta</button>
 <button type="button" class="pill-btn" id="advice">My next step</button></div></form>
 <label class="small" for="topic">Or choose a topic</label>
 <select id="topic">${Object.entries(help).map(([k,[name]])=>`<option value="${k}">${name}</option>`).join('')}</select>
 <p class="feedback-note" id="answer" role="status"></p>
 <div id="vote" hidden>Did that help?<div class="frosta-actions"><button class="pill-btn" id="yes">Yes</button><button class="pill-btn" id="no">Try another tip</button></div></div>
 <details id="report"><summary>Report a problem</summary>
 <p class="small">Only the selected topic goes into the draft. GitHub requires an account. If you submit, your username and report will be public. Leave out names, contact details and personal information.</p>
 <a id="draft" target="_blank" rel="noopener noreferrer">Review public GitHub draft</a></details>
 <details><summary>How to play and privacy</summary><p>Start a reset, solve the puzzle and finish the pause. Then do your habit and mark it done.</p>
 <p>Frosta matches English keywords and ranks tips by your votes. Repeated mistakes suggest a topic during this session. No chat history is saved. Only tip vote counts are stored for learning.</p>
 <button class="link" id="forget">Forget tip votes</button></details>
 <div class="frosta-actions"><button class="pill-btn" id="idea">Challenge</button><button class="pill-btn" id="joke">Joke</button><button class="pill-btn primary" id="try">Try a puzzle</button></div>`);
 let j=0,k=0,index=0;
 const topic=$('topic');
 function draft(){
   const name=help[topic.value][0];
   $('draft').textContent='Review public GitHub draft · '+name;
   $('draft').href='https://github.com/manavsonani0707/doombreak/issues/new?'+new URLSearchParams({
     title:'[Frosta] '+name,
     body:'Topic: '+name+'\n\nWhat happened?\n\nWhat did you expect?\n\nSteps to reproduce (no personal information):\n'
   });
 }
 function message(text){$('vote').hidden=true;$('answer').textContent=text}
 function advise(key,i=recommend(key)){
   topic.value=key;index=i;draft();
   message(help[key][2+i]);$('vote').hidden=false;
 }
 topic.onchange=()=>advise(topic.value);
 $('ask-frosta').onsubmit=e=>{e.preventDefault();advise(classify($('question').value));$('question').value=''};
 $('yes').onclick=()=>{learn(topic.value,index,true);$('vote').hidden=true};
 $('no').onclick=()=>{learn(topic.value,index,false);advise(topic.value,1-index)};
 $('forget').onclick=()=>{forget();$('forget').textContent='Tip votes cleared'};
 $('advice').onclick=()=>message(tip(getState()));
 $('joke').onclick=()=>message(jokes[j++%jokes.length]);
 $('idea').onclick=()=>message(ideas[k++%ideas.length]);
 $('try').onclick=()=>{sheet.close();navigate('gym')};
 topic.value='other';draft();
 if(suggested)advise(suggested);else message(tip(getState()));
 if(getState().tutorial){setPreferences({tutorial:false});main.querySelector('.welcome')?.remove()}
}
$('guide').onclick=guide;
$('sound-toggle').onclick=()=>{toggleSound();playTap('hero',getState().heroId)};
function navigate(next){
 cleanup?.();
 route=next;
 document.querySelectorAll('[data-route]').forEach(b=>{
   const active=b.dataset.route===route;
   b.classList.toggle('active',active);
   if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
 });
 cleanup=({today:renderToday,gym:renderBrainGym,garden:renderMindGarden})[route](main,{navigate,guide});
 window.scrollTo(0,0);
}
document.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>{playTap();navigate(b.dataset.route)});
$('brand-home').onclick=()=>navigate('today');
$('brand-home').onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();navigate('today')}};
function toast(message){
 const el=document.createElement('div');
 el.className='toast';el.textContent=message;$('toast-root').replaceChildren(el);
 setTimeout(()=>el.remove(),3200);
}
const labels=['Frustrating','Disappointing','Needs work','Could be better','Okay','Good','Enjoyable','Great','Almost perfect','Loved it'];
function ask(){
 const r=getState().rating;
 if(!r.pending||r.dismissed||r.value||!review.hidden||sheet.open||!modal.classList.contains('hidden'))return;
 review.hidden=false;
 review.classList.add('invite');
 review.innerHTML='<button id="rate-now">☆ Rate your break</button><button aria-label="Remind me later" id="later">Later</button>';
 $('later').onclick=()=>{rate({last:todayKey(),pending:false});review.hidden=true;review.replaceChildren()};
 $('rate-now').onclick=openRating;
}
function openRating(){
 review.classList.remove('invite');
 review.innerHTML=`<div class="section-header"><strong>How was your break?</strong><button id="later">Later</button></div>
 <div class="stars" role="radiogroup" aria-label="Rate from half a star to five">${Array.from({length:10},(_,i)=>`<label><input type="radio" name="score" value="${(i+1)/2}" aria-label="${(i+1)/2} out of 5"><svg aria-hidden="true" viewBox="${i%2*24} 0 24 48"><path d="M24 3 31 16 46 19 35 30 38 45 24 38 10 45 13 30 2 19 17 16Z"/></svg></label>`).join('')}</div>
 <div id="reaction" role="status">Left half for ½, right half for a full star.</div>
 <div id="opinion" hidden><textarea aria-label="Optional feedback" maxlength="400" placeholder="Optional feedback"></textarea><p class="small muted">Only sent if you choose email and send the draft.</p><a id="send">Email feedback</a></div>
 <div class="section-header"><button id="never">Don’t ask again</button><button id="finish" hidden class="pill-btn primary">Done</button></div>`;
 $('later').focus({preventScroll:true});
 const end=options=>{rate({...options,last:todayKey(),pending:false});review.hidden=true;review.replaceChildren()};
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
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
     for(let i=0;i<n+3;i++){
       const spark=document.createElement('span');
       spark.className='spark';spark.textContent='·○◇+✧✦❋✴♥★'[n-1];spark.setAttribute('aria-hidden','true');
       review.append(spark);
       const a=i*2*Math.PI/(n+3);
       spark.animate([{transform:'scale(.3)'},{transform:'translate('+Math.cos(a)*(45+n*6)+'px,'+Math.sin(a)*60+'px) rotate('+n*22+'deg)',opacity:0}],{duration:420+n*45}).onfinish=()=>spark.remove();
     }
   }
   const update=()=>$('send').href='mailto:manavsonani0707@gmail.com?subject='+encodeURIComponent('DoomBreak · '+v+'/5')+'&body='+encodeURIComponent(review.querySelector('textarea').value);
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
let prior=structuredClone(getState());
subscribe(s=>{
 appearance();
 const before=world(prior),after=world(s);
 const earned=['scrollBreaker','brainSpark','microHabit'].filter(k=>s.daily[k]&&!prior.daily[k]).map(k=>reward(s,k));
 if(after.stage>before.stage)earned.push(after.items[after.stage-1]);
 if(s.stats.gamesPlayed>prior.stats.gamesPlayed){difficulty='';misses=0;$('guide').dataset.help='false'}
 if(earned.length)toast('Unlocked · '+earned.join(' + ')+(countTasks(s.daily)===3?' · Day complete!':''));
 prior=structuredClone(s);
 schedule();
});
function rollover(){
 const s=getState();
 if(prior.daily.date===s.daily.date)return;
 prior=structuredClone(s);
 if(route!=='gym'&&modal.classList.contains('hidden'))navigate(route);
}
setInterval(rollover,15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)rollover()});
window.addEventListener('storage',e=>{if(e.key==='mindsip_state_v1' && e.newValue && document.hidden) location.reload()});
appearance();navigate(route);schedule();

const install = $('install');
let invitation;
install.hidden = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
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
if ('serviceWorker' in navigator) {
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
