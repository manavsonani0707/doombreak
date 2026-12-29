import {recordGameWin,getProgression,challengeLevel} from './state.js';
import {playGentleNudge} from './sound.js';

// Each mount has its own DOM and lifetime. A late animation cannot score a new board.
export function runGame(root,game,options={}){
 const level=options.level||challengeLevel(), solo=!game.id, id=game.id;
 const long=['pairs','order','light','maze','mirror','tower','slide','orchard','wire','echo','number'].includes(id);
 const grouped=['math','sequence','ink','word','signal','sail','odd','ruleRush'].includes(id);
 const stage=getProgression().level;
 const rounds=solo?1:id==='ruleRush'?Math.min(6,3+Math.floor(level/100)):long?1+Math.floor(level/4):6+Math.floor(level/2)+Math.floor(stage/100);
 const boards=grouped?1:rounds;
 const seconds=Math.ceil((long?100:26)*rounds*(1-Math.min(.25,(stage-1)/2000)));
 let left=3,index=0,dispose,deadline,timer,done=false,clean=true,token=0;
 root.innerHTML=`<div class="run-line"><b></b><span></span><time role="timer" translate="no"></time></div><progress max="${seconds}" value="${seconds}"></progress><div class="run-slot"></div>`;
 const [line,bar,slot]=root.children;
 const [label,lives,time]=line.children;
 function clear(){token++;clearInterval(timer);dispose?.();dispose=null}
 function fail(message='Incorrect answer'){
   if(done)return;
   clear();left--;clean=false;playGentleNudge();
   lives.textContent=left+' tries left';
   slot.innerHTML=`<section class="contest"><h2>${message}</h2><p>${left?'Start again from the first puzzle.':'All three attempts used. Start a fresh run when you’re ready.'}</p><button class="pill-btn primary">${left?'Retry from start':'New run'}</button></section>`;
   slot.querySelector('button').onclick=()=>{if(!left){left=3;clean=true}index=0;start()};
 }
 function tick(){
   const t=Math.max(0,Math.ceil((deadline-performance.now())/1000));
   bar.value=t;
   const value=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
   if(time.textContent!==value)time.textContent=value;
   time.classList.toggle('urgent',t<=10);
   if(!t)fail('Time’s up');
 }
 function start(){
   clear();deadline=performance.now()+seconds*1000;timer=setInterval(tick,200);tick();mount();
 }
 function mount(){
   const stamp=++token;
   label.textContent=grouped?rounds+' tasks':'Round '+(index+1)+' / '+boards;
   lives.textContent='Try '+(4-left)+' of 3';
   const frame=document.createElement('div');slot.replaceChildren(frame);
   let scored=false;
   const valid=()=>stamp===token&&!done&&!scored&&frame.isConnected;
   frame.addEventListener('click',e=>{
     if(!valid())return;
     if(performance.now()>=deadline){e.stopImmediatePropagation();fail('Time’s up');return}
     if(e.target.closest('[id*=hint],.lake-hint,[data-help],#eg-replay'))clean=false;
   },true);
   dispose=game.mount(frame,{...options,level,rounds,fail:()=>{if(valid())fail()},onComplete:()=>{if(done)options.onComplete?.();else if(valid())fail('Run stopped')},
     win:result=>{
       if(!valid())return;
       if(performance.now()>=deadline)return fail('Time’s up');
       scored=true;clean&&=result.solvedFirstTry!==false;
       if(++index<boards){
         queueMicrotask(()=>{if(stamp===token){dispose?.();mount()}});
         return;
       }
       done=true;clearInterval(timer);label.textContent='Complete';
       (options.win||recordGameWin)({...result,solvedFirstTry:clean});
     }});
 }
 start();return clear;
}
