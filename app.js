import {getState,toggleSound,setPreferences,subscribe,todayKey,recordAttempt,rate,countTasks,storageAvailable} from './state.js';
import {playTap} from './sound.js';
import {tip,jokes,ideas} from './ai.js';
import {renderHeroSvg} from './mascot.js';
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
 if(mode==='world')mode={neutral:'nature',thor:'cosmic',doom:'dark',nori:'cosmic',cap:'ocean'}[world(s).id];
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
$('looks').onclick=()=>{
 show('Choose a theme',`<div class="looks">${Object.entries(themes).map(([id,label])=>`<button class="choice-btn" data-look="${id}"><i></i>${label}</button>`).join('')}</div><p class="small muted">System follows your device. Match world changes the colors when you switch worlds.</p>`);
 const update=()=>sheet.querySelectorAll('[data-look]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.look===getState().theme));
 update();
 sheet.querySelectorAll('[data-look]').forEach(b=>b.onclick=()=>{setPreferences({theme:b.dataset.look});update()});
};
function guide(){
 show('Meet Nori',`<div class="nori">${renderHeroSvg('nori','happy',70)}<p>I’m your built-in guide. I use your progress on this device to suggest a next step. No login, API key or live AI needed.</p></div>
 <ol class="steps"><li>Choose <b>Start reset</b> when you feel like scrolling.</li><li>Pick a trigger and solve one puzzle. Finish the short pause to earn two targets in one reset.</li><li>Do your small habit, then choose <b>Mark done</b>. All three targets count as one streak day.</li></ol>
 <div class="tabs"><button id="advice">My next step</button><button id="idea">Challenge</button><button id="joke">Joke</button></div>
 <p class="feedback-note" id="answer" role="status"></p><button class="pill-btn primary" id="try">Try a puzzle</button>`);
 let j=0,k=0;
 $('answer').textContent=tip(getState());
 $('advice').onclick=()=>$('answer').textContent=tip(getState());
 $('joke').onclick=()=>$('answer').textContent=jokes[j++%jokes.length];
 $('idea').onclick=()=>$('answer').textContent=ideas[k++%ideas.length];
 $('try').onclick=()=>{sheet.close();navigate('gym')};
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
  navigator.serviceWorker.register('./sw.js').catch(error => console.warn('Offline play unavailable', error));
}
