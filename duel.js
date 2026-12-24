import {trial} from './trials.js';
// Only numbers go in the link. Friendly results are unverified and cannot issue rewards.
export function invite(){
 const m=/^#friendly[12]-(\d{1,10})-([0-7])(?:-([0-7]))?$/.exec(location.hash);
 return m?{legacy:location.hash.startsWith('#friendly1-'),seed:+m[1],first:+m[2],second:m[3]===undefined?null:+m[3]}:null;
}
export function friendlyDeck(seed,legacy=false){
 let state=seed>>>0;
 const rnd=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state*n/4294967296)};
 const start=rnd(12);
 return Array.from({length:7},(_,i)=>trial(5+i*5,start+i,0,rnd,legacy));
}
export function friend(panel,draw,ticket){
 const seed=ticket?.seed??crypto.getRandomValues(new Uint32Array(1))[0];
 const cards=friendlyDeck(seed,ticket?.legacy);
 const q=sel=>panel.querySelector(sel);
 let i=0,score=0;
 function view(content){
  panel.innerHTML=`<section class="card contest friendly"><div class="db-split"><div class="kicker">Friend challenge</div><button class="link" id="leave">Back to League</button></div>${content}</section>`;
  q('#leave').onclick=()=>draw('league');
 }
 function result(first,second){
  const hasBoth=second!=null,received=ticket?.second!=null;
  const url=location.origin+location.pathname+(ticket?.legacy?'#friendly1-':'#friendly2-')+seed+'-'+first+(hasBoth?'-'+second:'');
  view(`<h1>${hasBoth?(first===second?'Draw':first>second?'Player 1 wins':'Player 2 wins'):'Your score'}</h1>
  <div class="duo"><b>Player 1 · ${first}/7</b><b>Player 2 · ${second??'–'}/7</b></div>
  <p>${received?'Friendly scores are shared by players.':hasBoth?'Send the result back to your friend.':'Send this link so a friend can play the same questions.'}</p>
  ${received?'':`<input id="challenge-url" readonly aria-label="Challenge link" value="${url}"><button class="pill-btn primary" id="copy-duel">Copy link</button>`}
  <button class="pill-btn" id="new-duel">New challenge</button><p role="status"></p>`);
  if(!received)q('#copy-duel').onclick=async()=>{
    const field=q('#challenge-url'),status=q('[role=status]');
    field.select();
    try{await navigator.clipboard.writeText(url);status.textContent='Link copied'}catch{status.textContent='Copy the selected link.'}
  };
  q('#new-duel').onclick=()=>draw('friend');
 }
 function next(){
  const card=cards[i];
  view(`<h2>${i+1} / 7 · ${card.topic}</h2><p class="riddle">${card.question}</p>
  <div class="answers">${card.choices.map((v,j)=>`<button class="choice-btn" data-answer="${j}">${v}</button>`).join('')}</div>
  <details><summary>Show hint</summary>${card.hint}</details><p role="status"></p>
  <button id="next" hidden class="pill-btn primary">${i===6?'Show result':'Next'}</button>`);
  const choices=panel.querySelectorAll('[data-answer]');
  choices.forEach((btn,j)=>btn.onclick=()=>{
    if(btn.disabled)return;
    choices.forEach(b=>b.disabled=true);
    choices[card.answer].classList.add('correct');
    if(j===card.answer)score++;else btn.classList.add('gentle-wrong');
    q('[role=status]').textContent=(j===card.answer?'Correct! ':'Answer · '+card.choices[card.answer]+'. ')+card.hint;
    q('#next').hidden=false;
    q('#next').onclick=()=>++i<7?next():ticket?result(ticket.first,score):result(score,null);
  });
 }
 if(ticket?.second!=null)return result(ticket.first,ticket.second);
 view(`<h1>Challenge a friend</h1><p>Answer seven questions. Share the link and compare scores when your friend finishes.</p>
 <p class="small muted">No login needed. Friendly games give no coins or rank points.</p>
 <button class="pill-btn primary" id="begin-duel">${ticket?'Accept challenge':'Start challenge'}</button>`);
 q('#begin-duel').onclick=next;
}
