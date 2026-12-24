import {recordGameWin} from './state.js';
import {playTap} from './sound.js';
const shuffle=a=>{for(let i=a.length-1;i;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const range=n=>Array.from({length:n},(_,i)=>i);
const games=[
 ['pairs','Match Pairs','Memory','Match two cards with the same symbol. Find all six pairs.','memory'],
 ['order','Orbit Order','Focus','Tap the numbers from 1 to 12 in order.','agility'],
 ['odd','Hidden Twin','Observation','Find the different symbol in five grids.','pattern'],
 ['light','Lantern Lake','Logic','Light all nine lanterns. Each tap flips a tile and its horizontal and vertical neighbours.','logic']
];
export const arcade=games.map(([id,title,chip,desc,axis],i)=>({id,title,chip,desc,chipClass:['chip-sky','chip-sage','chip-coral','chip-butter'][i],mount(root,opts){
 let timer,finished=false,busy=false,mistakes=0,step=0,first=-1,values,solution=[];
 const howto=i===0?'<div class="feedback-note"><strong>How to play:</strong> Tap any two cards. Matching symbols stay open. If they do not match, they turn back over—remember where each symbol was. Find all 6 pairs. There is no timer.</div>':i===1?'<div class="feedback-note"><strong>How to play:</strong> Tap the numbers from 1 to 12 in order, starting with 1. There is no timer.</div>':i===2?'<div class="feedback-note"><strong>How to play:</strong> Find the one symbol that looks different from the other 15. Tap it to move to the next grid.</div>':'<div class="feedback-note"><strong>How to play:</strong> Tap a lantern to switch it and the lanterns beside it. Light all 9 lanterns to finish.</div>';
 root.innerHTML=`<h2>${title}</h2><p>${desc}</p>${howto}<div class="lake-board"></div><p role="status" aria-live="polite"></p><button class="pill-btn lake-hint">Show hint</button> <button class="pill-btn lake-again">Restart</button>`;
 const board=root.querySelector('.lake-board'),status=root.querySelector('[role=status]'),again=root.querySelector('.lake-again'),hint=root.querySelector('.lake-hint');
 again.onclick=()=>opts.onComplete();
 hint.onclick=()=>{
  playTap('hint');
  if(i===0)status.textContent='Hint: Match one symbol at a time. If two cards differ, remember both places before they turn back over.';
  else if(i===1)status.textContent='Hint: Find 1 first. After each correct tap, look for the next number.';
  else if(i===2)status.textContent='Hint: Compare the shape inside each grid cell. One symbol is different.';
  else status.textContent='Hint: Tap a lantern that is off. It changes itself and its up, down, left, and right neighbours.';
 };
 status.textContent=i===0?'Tap any card to start. Find 6 matching pairs.':i===1?'Find 1 first.':i===2?'Look for the odd symbol.':'Light all 9 lanterns.';
 function win(){
  if(finished)return;
  finished=true;cells.forEach(b=>b.disabled=true);hint.hidden=true;
  status.textContent='Solved! One point earned.';again.textContent='Play again';
  recordGameWin({axis,markBrainSpark:opts.markBrainSpark,solvedFirstTry:!mistakes});
 }
 const cells=range(i===3?9:i===2?16:12).map(n=>{
  const b=document.createElement('button');b.type='button';board.append(b);
  b.onclick=()=>{
   if(finished||busy||b.disabled)return;
   playTap();
   if(i===0){
    if(n===first)return;
    b.textContent=values[n];
    b.setAttribute('aria-label',`Card ${n+1}: ${values[n]}`);
    if(first<0){first=n;status.textContent='Now tap a second card and look for the same symbol.';return}
    const f=first;first=-1;
    if(values[f]===values[n]){b.disabled=cells[f].disabled=true;b.setAttribute('aria-label',`Matched card ${n+1}`);cells[f].setAttribute('aria-label',`Matched card ${f+1}`);status.textContent=`Good match! ${++step} of 6 pairs found.`;if(step===6)win()}
    else{busy=true;mistakes++;status.textContent='Not a match. Remember both symbols; they will turn back over.';timer=setTimeout(()=>{cells[f].textContent=b.textContent='?';cells[f].setAttribute('aria-label',`Card ${f+1}, hidden`);b.setAttribute('aria-label',`Card ${n+1}, hidden`);busy=false;status.textContent='Try another two cards. Remember where you saw each symbol.'},1100)}
   }else if(i===1){
    if(values[n]!==step+1){mistakes++;status.textContent='Find '+(step+1);return}
    b.disabled=true;if(++step===12)win();else status.textContent='Next · '+(step+1);
   }else if(i===2){
    if(n!==values){mistakes++;status.textContent='Look at the small details.';return}
    if(++step===5)win();else odd();
   }else{
    flip(n);paint();if(values.every(Boolean))win();
   }
  };return b
 });
 function odd(){
  const [a,b]=[['○','◎'],['♧','♤'],['✧','✦'],['↖','↗'],['◇','◈']][step];
  values=Math.floor(Math.random()*16);
  cells.forEach((el,n)=>el.textContent=n===values?b:a);status.textContent='Grid '+(step+1)+' / 5';
 }
 function flip(n){
  solution=solution.includes(n)?solution.filter(x=>x!==n):solution.concat(n);
  for(let j=0;j<9;j++)if(Math.abs(j%3-n%3)+Math.abs(Math.floor(j/3)-Math.floor(n/3))<=1)values[j]=!values[j];
 }
 function paint(){cells.forEach((b,n)=>{b.textContent=values[n]?'☀':'○';b.setAttribute('aria-pressed',values[n]);b.setAttribute('aria-label','Lantern '+(n+1))});status.textContent=values.filter(Boolean).length+' / 9 lit'}
 if(i===0){values=shuffle(Array.from('☀★♣♫♥◆'.repeat(2)));cells.forEach((b,n)=>{b.textContent='?';b.setAttribute('aria-label',`Card ${n+1}, hidden`)})}
 if(i===1){values=shuffle(range(12).map(n=>n+1));cells.forEach((b,n)=>b.textContent=values[n])}
 if(i===2)odd();
 if(i===3){
  board.style.gridTemplateColumns='repeat(3,1fr)';values=range(9).map(()=>true);
  shuffle(range(9)).slice(0,4).forEach(flip);paint();
  hint.onclick=()=>{playTap('hint');status.textContent='Hint: Try lantern '+(solution[0]+1)+', counting from the top left across each row.'}
 }
 return ()=>{finished=true;clearTimeout(timer)}
}}));
