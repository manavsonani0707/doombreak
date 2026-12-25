import {fresh} from './variety.js';
import {friendlyDeck} from './duel.js';
import {getState,eventVictory,eventPay} from './state.js';

const entries=[
 ['legend','Legendary League','Beat the clock, then challenge a friend.','M5 6h38L35 24l8 18H5l8-18z M10 11l14 12 14-12 M11 39l13-11 13 11'],
 ['mirror','Mirror League','Read a pattern backwards across a mirror.','M24 4v40 M17 10 4 24l13 14z M31 10l13 14-13 14z'],
 ['bridge','Bridge League','Put the operations in the right order.','M3 17h42M6 10v30m36-30v30M6 35q18-32 36 0M3 41h42']
];
const name=id=>entries.find(v=>v[0]===id)[1];
function prize(id){return getState().daily.events?.[id]?'✓ Earned today':'+'+eventPay[id]+' Glow'}
export function eventsMenu(){
 return `<section class="festival"><div class="db-split"><h2>Daily leagues</h2><small>${Object.keys(eventPay).reduce((sum,id)=>sum+(getState().daily.events?.[id]?eventPay[id]:0),0)} / 25 Glow · 3 Prisms</small></div>
 <div class="event-grid">${entries.map(([id,label,desc,path])=>`<button data-event="${id}" class="event-tile ${id}"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg><strong>${label}</strong><span>${desc}</span><b>${prize(id)}</b></button>`).join('')}</div>
 <small class="muted">Each league pays once a day. Play Ranked games or bots to earn rank points.</small></section>`;
}
const limit=90000;
const time=ms=>(ms/1000).toFixed(2)+'s';
const pack=r=>r.score+'-'+r.ms;
export function readRace(hash){
 const m=/^#legend[12]-(\d{1,10})-(\d{13})-([0-5])-(\d{1,5})(?:-([0-5])-(\d{1,5}))?$/.exec(hash);
 if(!m||+m[1]>4294967295||+m[4]>limit||+m[6]>limit)return null;
 return {race:true,legacy:hash.startsWith('#legend1-'),seed:+m[1],expires:+m[2],first:{score:+m[3],ms:+m[4]},second:m[5]?{score:+m[5],ms:+m[6]}:null};
}
export function eventGame(panel,id,draw,ticket){
 const q=s=>panel.querySelector(s);
 let timer,dead=false,watch,until=0;
 function countdown(restart){
   clearInterval(watch);until=performance.now()+150000;
   watch=setInterval(()=>{
     const t=Math.ceil((until-performance.now())/1000);
     if(t<=0){clearInterval(watch);clearInterval(timer);restart();return}
     const badge=q('time');if(badge&&badge.textContent!==t+'s')badge.textContent=t+'s';
   },200);
 }
 const stop=()=>{clearInterval(timer);clearInterval(watch);dead=true};
 function page(body){
  panel.innerHTML=`<section class="card event-play contest ${id}"><div class="db-split"><strong>${name(id)}</strong><button class="link" id="event-exit">Back to League</button></div>${body}</section>`;
  q('#event-exit').onclick=()=>draw('league');
 }
 function begin(text,fn,extra=''){
  page(`<h1>${prize(id)}</h1><p>${text}</p>${extra}<button class="pill-btn primary" id="event-start">${ticket?'Accept challenge':'Start challenge'}</button>`);
  q('#event-start').onclick=fn;
 }
 function payout(){
  const n=eventVictory(id);
  return n?'+'+n+' Glow to claim · Trophy earned':'Today’s reward is already yours.';
 }
 function end(win,detail){
  clearInterval(watch);clearInterval(timer);
  page(`<h1>${win?'League cleared':'Try again'}</h1><p>${detail}</p><p>${win?payout():'No coins lost.'}</p><button class="pill-btn primary" id="event-again">Play again</button>`);
  q('#event-again').onclick=()=>draw(id);
 }
 function legendary(){
  const seed=ticket?.seed??crypto.getRandomValues(new Uint32Array(1))[0];
  const deck=friendlyDeck(seed,ticket?.legacy);
  function results(a,b,own){
   const expires=ticket?.expires??Date.now()+86400000;
   const result=b?a.score-b.score||(a.score===5?b.ms-a.ms:0):0;
   const title=!b?(a.score===5?'Target reached':'Run complete'):result>0?'Player 1 wins':result<0?'Player 2 wins':'Draw';
   const url=location.origin+location.pathname+(ticket?.legacy?'#legend1-':'#legend2-')+seed+'-'+expires+'-'+pack(a)+(b?'-'+pack(b):'');
   const stat=r=>r?r.score+'/5 · '+time(r.ms):'—';
   page(`<h1>${title}</h1><div class="duo"><b>Player 1<br>${stat(a)}</b><b>Player 2<br>${stat(b)}</b></div>
   <p>${own?(own.score===5?payout():'Reach five correct answers to earn Glow.'):'Shared result · No rewards from opening links.'}</p>
   ${own?`<p>${b?'Send your result back to Player 1.':'Send this link to a friend within 24 hours. Each gets 90 seconds.'}</p>
   <input readonly aria-label="Legendary link" id="race-url" value="${url}"><div class="play-tools"><button id="race-copy" class="pill-btn primary">Copy link</button>${navigator.share?'<button id="race-share" class="pill-btn">Share</button>':''}</div><small role="status"></small>`:''}
   <button class="link" id="new-race">New challenge</button>`);
   q('#new-race').onclick=()=>draw('legend');
   if(!own)return;
   const input=q('#race-url'),status=q('[role=status]');
   q('#race-copy').onclick=async()=>{
    try{await navigator.clipboard.writeText(url);status.textContent='Link copied'}
    catch{input.select();status.textContent='Copy the selected link.'}
   };
   if(q('#race-share'))q('#race-share').onclick=()=>navigator.share({title:'DoomBreak',text:b?'My Legendary League result':'Can you get five right in 90 seconds?',url}).catch(()=>{});
  }
  if(ticket?.second)return results(ticket.first,ticket.second,null);
  function expired(){
   page('<h2>Challenge expired</h2><p>Invitations last 24 hours.</p><button class="pill-btn primary" id="fresh">New challenge</button>');
   q('#fresh').onclick=()=>draw('legend');
  }
  if(ticket&&Date.now()>=ticket.expires)return expired();
  begin('Get 5 right in 7 questions within 90 seconds. Most correct wins. If you both reach five, the faster finish wins. The timer keeps running in the background.',()=>{
   if(ticket&&Date.now()>=ticket.expires)return expired();
   const start=performance.now(),wall=Date.now();
   const elapsed=()=>Math.max(performance.now()-start,Date.now()-wall);
   let index=0,score=0,finished=false;
   function finish(){
    if(finished||dead)return;
    finished=true;clearInterval(timer);
    const own={score,ms:Math.min(limit,Math.ceil(elapsed()))};
    results(ticket?ticket.first:own,ticket?own:null,own);
   }
   function tick(){
    if(finished||dead)return;
    const left=limit-elapsed();
    if(left<=0)return finish();
    const el=q('#seconds'),label=Math.ceil(left/1000)+'s';
    if(el.textContent!==label)el.textContent=label;
   }
   function render(){
    if(dead||finished)return;
    const card=deck[index];
    page(`<div class="db-split"><b>${index+1} / 7 · ${score} / 5 correct</b><strong id="seconds"></strong></div>
    <progress value="${score}" max="5"></progress><p class="riddle">${card.question}</p>
    <div class="answers">${card.choices.map((x,j)=>`<button class="choice-btn" data-race="${j}">${x}</button>`).join('')}</div>
    <details><summary>Show hint</summary>${card.hint}</details><p role="status"></p>`);
    tick();
    panel.querySelectorAll('[data-race]').forEach((btn,k)=>btn.onclick=()=>{
     if(finished||dead||btn.disabled)return;
     if(elapsed()>=limit)return finish();
     const right=k===card.answer;
     if(right)score++;
     index++;
     if(score===5||index===7)return finish();
     panel.querySelectorAll('[data-race]').forEach(b=>b.disabled=true);
     q('[role=status]').textContent=right?'Correct!':'Answer · '+card.choices[card.answer];
     setTimeout(render,500);
    });
   }
   timer=setInterval(tick,150);render();
  },`<p class="small muted">${ticket?'Player 1 · '+ticket.first.score+'/5 · '+time(ticket.first.ms)+' · Start by '+new Date(ticket.expires).toLocaleString():'Play first, then send a link. Your friend plays the same questions.'} Scores are unverified. Only your own play earns Glow.</p>`);
 }
 if(id==='legend')legendary();
 if(id==='mirror')begin('Remember the glowing squares. When they disappear, tap their reflections across the middle line, last one first. Clear three rounds.',()=>{
  let round=0,lives=3;
  function miss(){
    if(--lives<=0)return end(false,'Three attempts used. Start from the last light next time.');
    round=0;countdown(miss);pattern();q('#cue').textContent='Restarting at round 1. Watch the lights.';
  }
  countdown(miss);
  function pattern(){
   const sequence=fresh("mirror"+round,()=>{const sequence=[];
   while(sequence.length<round+2){const n=Math.floor(Math.random()*6);if(!sequence.includes(n))sequence.push(n)}
   return sequence},JSON.stringify,12);
   const reflected=sequence.map(n=>Math.floor(n/2)*4+3-n%2).reverse();
   page(`<time role="timer"></time><h2>Round ${round+1} / 3 · ${lives} lives</h2><p id="cue">Watch the left side</p><div class="reflection">${Array.from({length:12},(_,i)=>`<button aria-label="Row ${1+Math.floor(i/4)}, column ${1+i%4}" data-square="${i}" disabled></button>`).join('')}</div>
    <button class="link" disabled id="mirror-hint">Show hint</button>`);
   const cells=panel.querySelectorAll('[data-square]');
   let step=0,index=0;
   function flash(){
    cells.forEach(b=>b.classList.remove('flash'));
    if(step===sequence.length){
     clearInterval(timer);q('#cue').textContent='Tap the right side in reverse order.';
     cells.forEach((b,n)=>b.disabled=n%4<2);
     q('#mirror-hint').disabled=false;
     return;
    }
    const n=sequence[step++];cells[Math.floor(n/2)*4+n%2].classList.add('flash');
   }
   flash();timer=setInterval(flash,900);
   q('#mirror-hint').onclick=()=>q('#cue').textContent='Last flash first. Keep its row and mirror its distance from the centre.';
   cells.forEach((b,n)=>b.onclick=()=>{
    if(b.disabled)return;
    if(n!==reflected[index]||performance.now()>=until)return miss();
    b.disabled=true;b.textContent='✓';b.classList.add('lit');
    if(++index===sequence.length){if(++round===3)end(true,'Three patterns reflected.');else pattern()}
   });
  }
  pattern();
 });
 if(id==='bridge')begin('Start at the left number. Use each operation once to reach the target. Order matters. Solve three bridges in three attempts.',()=>{
  let left=3,stage=0;
  function miss(){
    if(--left<=0)return end(false,'Three attempts used. Think about the multiplication order.');
    stage=0;countdown(miss);puzzle();q('[role=status]').textContent='Back to bridge 1.';
  }
  countdown(miss);
  function puzzle(){
   const [start,add,sub]=fresh("bridge",()=>[2+Math.floor(Math.random()*23),2+Math.floor(Math.random()*12),1+Math.floor(Math.random()*8)]);
   const ops=[['+ '+add,x=>x+add],['× 2',x=>x*2],['− '+sub,x=>x-sub]];
   if(stage>0)ops.push(['× 3',x=>x*3]);
   if(stage===2)ops.push(['+ 5',x=>x+5]);
   const order=ops.map((_,i)=>i);
   for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
   const goal=order.reduce((n,i)=>ops[i][1](n),start);
   let n=start,used=[];
   function render(message=''){
    page(`<time role="timer"></time><h2>Bridge ${stage+1} / 3 · ${left} tries</h2>
    <div class="duo"><b>Now · ${n}</b><b>Target · ${goal}</b></div><p>${start} ${used.map(i=>' → '+ops[i][0]).join('')}</p>
    <div class="answers">${ops.map(([label],i)=>`<button class="choice-btn" data-op="${i}" ${used.includes(i)?'disabled':''}>${label}</button>`).join('')}</div>
    <button class="link" id="undo-op" ${used.length?'':'disabled'}>Undo</button> <button class="link" id="bridge-hint">Show hint</button><p role="status">${message}</p>`);
    q('#undo-op').onclick=()=>{used.pop();n=used.reduce((v,i)=>ops[i][1](v),start);render()};
    q('#bridge-hint').onclick=()=>{q('[role=status]').textContent='Multiplication scales all the numbers before it. Try working backwards from the target.'};
    panel.querySelectorAll('[data-op]').forEach((b,i)=>b.onclick=()=>{
     if(used.includes(i))return;
     n=ops[i][1](n);used.push(i);
     if(used.length<ops.length)return render();
     if(n!==goal||performance.now()>=until)return miss();
     if(++stage===3)return end(true,'All three bridges connected.');
     puzzle();
    });
   }
   render();
  }
  puzzle();
 });
 return stop;
}
