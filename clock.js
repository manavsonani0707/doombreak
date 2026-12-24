import {STORAGE_KEY,todayKey} from './state.js';
export function duration(ms){
 const s=Math.floor(ms/1000),m=Math.floor(s/60),h=Math.floor(m/60);
 return h?h+'h '+m%60+'m':m?m+'m '+s%60+'s':s+'s';
}
const key=STORAGE_KEY+':visible';
let last=0,active=false,session=0,pending=0,day='',saved=0;
function flush(){
 if(!pending)return;
 try{
  const old=JSON.parse(localStorage.getItem(key));
  saved=(old?.day===day?Number(old.ms)||0:0)+pending;
  localStorage.setItem(key,JSON.stringify({day,ms:saved}));
  pending=0;
 }catch{}
}
function tick(){
 const now=performance.now(),today=todayKey();
 if(day!==today){
  flush();day=today;saved=pending=0;
  try{const old=JSON.parse(localStorage.getItem(key));if(old?.day===day)saved=Number(old.ms)||0}catch{}
 }
 const delta=now-last;
 if(active&&delta>=0&&delta<5000){session+=delta;pending+=delta}
 last=now;
 if(pending>=5000)flush();
 const stamp=duration(saved+pending);
 for(const el of document.querySelectorAll('[data-visible-time]'))if(el.textContent!==stamp)el.textContent=stamp;
}
export function visibleMs(){tick();return session}
export function startClock(){
 function switchClock(){
  tick();active=!document.hidden&&document.hasFocus();if(!active)flush();
 }
 switchClock();
 for(const event of ['blur','focus','pageshow'])window.addEventListener(event,switchClock);
 document.addEventListener('visibilitychange',switchClock);
 window.addEventListener('pagehide',()=>{tick();active=false;flush()});
 setInterval(tick,1000);
}
