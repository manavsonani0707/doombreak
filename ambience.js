import {getState} from './state.js';
import {pref,save} from './interface.js';
const music=new Audio();
music.loop=true;
let track='',enabled=pref('music','0')==='1',volume=Number(pref('music-volume','20'));
music.volume=Math.max(0,Math.min(100,volume||0))/100;
export function soundtrack(){
 const {screen,league}=document.getElementById('app-main').dataset;
 const next=screen==='league'?(['legend','mirror','bridge','friend','battle'].includes(league)?'race':'arena'):({garden:'isle',gym:'focus'})[screen]||'haven';
 if(!enabled||document.hidden||!getState().soundEnabled){music.pause();return}
 if(next!==track){track=next;music.src=next+'.mp3'}
 if(music.paused)music.play().catch(()=>{});
}
export function audioOptions(){
 const toggle=document.getElementById('music-choice'),slider=document.getElementById('music-level');
 toggle.checked=enabled;slider.value=volume;
 toggle.onchange=()=>{enabled=toggle.checked;save('music',enabled?'1':'0');soundtrack()};
 slider.oninput=()=>{volume=Number(slider.value);save('music-volume',volume);music.volume=volume/100};
}
document.addEventListener('purchase-saved',()=>{if(getState().soundEnabled){const fx=new Audio('gem.mp3');fx.volume=.35;fx.play().catch(()=>{})}});
document.addEventListener('visibilitychange',soundtrack);
window.addEventListener('pagehide',()=>music.pause());
window.addEventListener('pageshow',soundtrack);
document.addEventListener('click',event=>{
 soundtrack();
 if(!getState().soundEnabled)return;
 const fx=event.target.closest('#profile')?'door':event.target.closest('[data-route=garden],[data-world]')?'leaf':null;
 if(fx){const sound=new Audio(fx+'.mp3');sound.volume=.35;sound.play().catch(()=>{})}
});

