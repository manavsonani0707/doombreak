import {recordGameWin} from './state.js';
import {playTap} from './sound.js';
const shuffle=a=>{for(let i=a.length-1;i;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const range=n=>Array.from({length:n},(_,i)=>i);
const games=[
 ['pairs','Pocket Pairs','Memory','Turn over two cards at a time. Find all six pairs.','memory'],
 ['order','Orbit Order','Focus','Tap the numbers from 1 to 12 in order.','agility'],
 ['odd','Hidden Twin','Observation','Find the different symbol in five grids.','pattern'],
 ['light','Lantern Lake','Logic','Light all nine lanterns. Each tap flips a tile and its horizontal and vertical neighbours.','logic']
];
export const arcade=games.map(([id,title,chip,desc,axis],i)=>({id,title,chip,desc,chipClass:['chip-sky','chip-sage','chip-coral','chip-butter'][i],mount(root,opts){
 let timer,finished=false,busy=false,mistakes=0,step=0,first=-1,values,solution=[];
 root.innerHTML=`<h2>${title}</h2><p>${desc}</p><div class="lake-board"></div><p role="status"></p><button class="pill-btn lake-hint" hidden>Hint</button> <button class="pill-btn lake-again">Restart</button>`;
 const board=root.querySelector('.lake-board'),status=root.querySelector('[role=status]'),again=root.querySelector('.lake-again'),hint=root.querySelector('.lake-hint');
 again.onclick=()=>opts.onComplete();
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
    if(first<0){first=n;return}
    const f=first;first=-1;
    if(values[f]===values[n]){b.disabled=cells[f].disabled=true;status.textContent=++step+' / 6 pairs';if(step===6)win()}
    else{busy=true;mistakes++;timer=setTimeout(()=>{cells[f].textContent=b.textContent='?';busy=false},850)}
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
 if(i===0){values=shuffle(Array.from('☀★♣♫♥◆'.repeat(2)));cells.forEach(b=>b.textContent='?')}
 if(i===1){values=shuffle(range(12).map(n=>n+1));cells.forEach((b,n)=>b.textContent=values[n])}
 if(i===2)odd();
 if(i===3){
  board.style.gridTemplateColumns='repeat(3,1fr)';values=range(9).map(()=>true);
  shuffle(range(9)).slice(0,4).forEach(flip);paint();
  hint.hidden=false;hint.onclick=()=>{mistakes++;status.textContent='Try lantern '+(solution[0]+1)+', counting from the top left across each row.'}
 }
 return ()=>{finished=true;clearTimeout(timer)}
}}));
