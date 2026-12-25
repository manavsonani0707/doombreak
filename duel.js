import {trial} from './trials.js';
import {friendlyCup,STORAGE_KEY} from './state.js';
// Link games are recreational. Never use their outcomes for currency or ranking.
export function invite(){
 const f=/^#friendly3-(\d{1,10})-(7|10|15)-([012])-(90|180|300)-(\d{1,2})(?:-(\d{1,2}))?$/.exec(location.hash);
 if(f&&+f[1]<=4294967295&&+f[5]<=+f[2]&&(!f[6]||+f[6]<=+f[2]))return {custom:true,seed:+f[1],size:+f[2],tier:+f[3],seconds:+f[4],first:+f[5],second:f[6]==null?null:+f[6]};
 const m=/^#friendly[12]-(\d{1,10})-([0-7])(?:-([0-7]))?$/.exec(location.hash);
 return m?{legacy:location.hash.startsWith('#friendly1-'),seed:+m[1],first:+m[2],second:m[3]===undefined?null:+m[3]}:null;
}
export function friendlyDeck(seed,legacy=false,size=7,tier=0){
 let state=seed>>>0;
 const rnd=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state*n/4294967296)};
 const start=rnd(12);
 return Array.from({length:size},(_,i)=>trial(5+i*5+90*tier,start+i,tier,rnd,legacy));
}
export function friend(panel,draw,ticket){
 const seed=ticket?.seed??crypto.getRandomValues(new Uint32Array(1))[0];
 let size=ticket?.size||7,tier=ticket?.tier||0,seconds=ticket?.seconds||180,clock,deadline,cards;
 const custom=!ticket||ticket.custom;
 const levels=['Easy','Tricky','Expert'];
 const key='duel19:'+STORAGE_KEY;
 const tag=()=>[seed,size,tier,seconds].join('-');
 const stop=()=>clearInterval(clock);
 const q=sel=>panel.querySelector(sel);
 let i=0,score=0;
 function view(content){
  panel.innerHTML=`<section class="card contest friendly"><div class="db-split"><div class="kicker">Friend challenge</div><button class="link" id="leave">Back to Online</button></div>${content}</section>`;
  q('#leave').onclick=()=>draw('online');
 }
 function result(first,second){
  const hasBoth=second!=null,received=ticket?.second!=null;
  stop();
  let champion=false;
  if(custom){
   try{
    const sent=JSON.parse(localStorage.getItem(key)||'[]');
    const id=tag()+'-'+first;
    if(!hasBoth)localStorage.setItem(key,JSON.stringify([...sent.slice(-39),id]));
    else if(received&&sent.includes(id)){
     champion=first>second;
     localStorage.setItem(key,JSON.stringify(sent.filter(x=>x!==id)));
    }else if(!received&&!sent.includes(id))champion=second>first;
   }catch{}
   if(champion)friendlyCup();
  }
  const url=location.origin+location.pathname+(custom?'#friendly3-'+tag():(ticket?.legacy?'#friendly1-' :'#friendly2-')+seed)+'-'+first+(hasBoth?'-'+second:'');
  view(`<h1>${hasBoth?(first===second?'Draw':first>second?'Player 1 wins':'Player 2 wins'):'Your score'}</h1>
  <div class="duo"><b>Player 1 · ${first}/${size}</b><b>Player 2 · ${second??'–'}/${size}</b></div>
  ${champion?'<p>★ Link League Champion · See your trophy shelf.</p>':''}
  <p>${received?'Friendly scores are shared by players.':hasBoth?'Send the result back to your friend.':'Send this link so a friend can play the same questions.'}</p>
  ${received?'':`<input id="challenge-url" readonly aria-label="Challenge link" value="${url}"><button class="pill-btn primary" id="copy-duel">Copy link</button>${navigator.share?'<button id="share" class="pill-btn">Share</button>':''}`}
  <button class="pill-btn" id="new-duel">New challenge</button><p role="status"></p>`);
  if(!received)q('#copy-duel').onclick=async()=>{
    const field=q('#challenge-url'),status=q('[role=status]');
    field.select();
    try{await navigator.clipboard.writeText(url);status.textContent='Link copied'}catch{status.textContent='Copy the selected link.'}
  };
  if(q('#share'))q('#share').onclick=()=>navigator.share({title:'DoomBreak',url}).catch(()=>{});
  q('#new-duel').onclick=()=>draw('friend');
 }
 function finish(){ticket?result(ticket.first,score):result(score,null)}
 function tick(){
   const t=Math.max(0,Math.ceil((deadline-performance.now())/1000));
   if(!t)return finish();
   q('time').textContent=t+'s';
 }
 function next(){
  const card=cards[i];
  view(`<time role="timer"></time><h2>${i+1} / ${size} · ${card.topic}</h2><p class="riddle">${card.question}</p>
  <div class="answers">${card.choices.map((v,j)=>`<button class="choice-btn" data-answer="${j}">${v}</button>`).join('')}</div>
  <details><summary>Show hint</summary>${card.hint}</details><p role="status"></p>
  <button id="next" hidden class="pill-btn primary">${i===size-1?'Show result':'Next'}</button>`);
  tick();
  const choices=panel.querySelectorAll('[data-answer]');
  choices.forEach((btn,j)=>btn.onclick=()=>{
    if(btn.disabled)return;
    if(performance.now()>=deadline)return finish();
    choices.forEach(b=>b.disabled=true);
    choices[card.answer].classList.add('correct');
    if(j===card.answer)score++;else btn.classList.add('gentle-wrong');
    q('[role=status]').textContent=(j===card.answer?'Correct! ':'Answer · '+card.choices[card.answer]+'. ')+card.hint;
    q('#next').hidden=false;
    q('#next').onclick=()=>++i<size?next():finish();
  });
 }
 if(ticket?.second!=null)return result(ticket.first,ticket.second);
 view(`<h1>${ticket?'Your invitation':'Custom league'}</h1>
 ${ticket?`<p>${size} questions · ${levels[tier]} · ${seconds} seconds</p>`:`<div class="customize">
 <label>Questions<select id="size"><option>7</option><option>10</option><option>15</option></select></label>
 <label>Difficulty<select id="tier">${levels.map((name,i)=>`<option value="${i}">${name}</option>`).join('')}</select></label>
 <label>Clock<select id="seconds">${[90,180,300].map(n=>`<option value="${n}" ${n===180?'selected':''}>${n} seconds</option>`).join('')}</select></label></div>`}
 <p>One answer per question. Highest score wins. Send the result link back so the host can collect a winning trophy on the original device.</p>
 <p class="small muted">Friendly scores are unverified. Draws earn no cup. No coins or rank points.</p>
 <button class="pill-btn primary" id="begin-duel">${ticket?'Accept challenge':'Start challenge'}</button>`);
 q('#begin-duel').onclick=()=>{
  if(!ticket){size=+q('#size').value;tier=+q('#tier').value;seconds=+q('#seconds').value}
  cards=friendlyDeck(seed,ticket?.legacy,size,tier);
  deadline=performance.now()+seconds*1000;
  clock=setInterval(tick,250);next();
 };
 return stop;
}
