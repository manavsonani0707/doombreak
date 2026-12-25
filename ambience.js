import {getState} from './state.js';
import {pref,save} from './interface.js';
const tracks=new Map();
let active,fade,enabled=pref('music','1')==='1',volume=Number(pref('music-volume','16'));
volume=Math.max(0,Math.min(100,volume||0));
function silence(){
 clearInterval(fade);
 for(const audio of tracks.values()){audio.pause();audio.volume=0}
 active=null;
}
function blend(next){
 clearInterval(fade);
 const start=performance.now(),levels=[...tracks.values()].map(a=>[a,a.volume]);
 fade=setInterval(()=>{
   if(next.paused||next.readyState<2){if(performance.now()-start>3000)clearInterval(fade);return}
   const mix=Math.min(1,(performance.now()-start)/1100);
   for(const [a,v] of levels){
     a.volume=Math.min(1,v*(1-mix)+(a===next?volume*mix/100:0));
     if(mix===1&&a!==next)a.pause();
   }
   if(mix===1)clearInterval(fade);
 },40);
}
export function soundtrack(){
 const {screen,league}=document.getElementById('app-main').dataset;
 const name=screen==='league'?(['legend','mirror','bridge','friend','battle'].includes(league)?'race':'arena'):({garden:'isle',gym:'focus'})[screen]||'haven';
 if(!enabled||document.hidden||!getState().soundEnabled)return silence();
 if(!tracks.has(name)){
   const a=new Audio(name+'.mp3');a.volume=0;a.loop=true;tracks.set(name,a);
 }
 const next=tracks.get(name);
 if(next===active&&!next.paused)return;
 active=next;
 next.play().then(()=>{if(active===next)blend(next)}).catch(()=>{if(active===next)active=null});
}
export function audioOptions(){
 const toggle=document.getElementById('music-choice'),slider=document.getElementById('music-level');
 toggle.checked=enabled;slider.value=volume;
 toggle.onchange=()=>{enabled=toggle.checked;save('music',enabled?'1':'0');soundtrack()};
 slider.oninput=()=>{volume=Number(slider.value);save('music-volume',volume);if(active)active.volume=volume/100};
}
document.addEventListener('purchase-saved',()=>{if(getState().soundEnabled){const fx=new Audio('gem.mp3');fx.volume=.35;fx.play().catch(()=>{})}});
document.addEventListener('visibilitychange',soundtrack);
window.addEventListener('pagehide',silence);
window.addEventListener('pageshow',soundtrack);
document.addEventListener('click',event=>{
 soundtrack();
 if(!getState().soundEnabled)return;
 const fx=event.target.closest('#profile')?'door':event.target.closest('[data-route=garden],[data-world]')?'leaf':null;
 if(fx){const sound=new Audio(fx+'.mp3');sound.volume=.35;sound.play().catch(()=>{})}
});

