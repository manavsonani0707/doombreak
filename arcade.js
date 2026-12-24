import {fresh} from './variety.js';
import {recordGameWin} from './state.js';
import {playTap,playWin} from './sound.js';
import {range,shuffle,int} from './extraGames.js';
const games=[
 ['pairs','Match Pairs','Memory','Turn over two cards. Matching pictures stay open.','memory'],
 ['order','Orbit Order','Focus','Find the numbers in order.','agility'],
 ['odd','Hidden Twin','Observation','Spot the odd symbol in five grids.','pattern'],
 ['light','Lantern Lake','Logic','Tap to switch the lights. Light the whole lake.','logic']
];
export const arcade=games.map(([id,title,chip,desc,axis],i)=>({id,title,chip,desc,chipClass:['chip-sky','chip-sage','chip-coral','chip-butter'][i],mount(root,opts){
  const d=opts.level||1, pairs=d>=8?10:d>=4?8:6;
  const side=i===3?(d>=7?5:4):i===2&&d>=5?5:4;
  const size=[pairs*2,d>=7?20:d>=3?16:12,side*side,side*side][i];
  const backwards=d>=3&&int(2), skip=d>=5?2+int(Math.ceil(d/3)):1;
  const start=int(5+d*2)+1;const order=range(size).map(k=>start+skip*k);
  if(backwards)order.reverse();
  const tips=[
    `Tap two cards. If they match, they stay open. If they flip back, remember their places. Find ${pairs} pairs.`,
    `Tap ${order.slice(0,3).join(', ')} and keep going. ${backwards?'Subtract':'Add'} ${skip} each time.`,
    'Tap the one shape that looks different. Find five in a row of grids.',
    'Tap a tile to flip it and its neighbours above, below, left and right. Make every tile a sun.'
  ];
  root.innerHTML=`<div class="section-header"><h2>${title}</h2><button class="pill-btn lake-hint">Show hint</button></div>
    <p>${tips[i]}</p><p class="nudge" role="status"></p><div class="lake-board" style="grid-template-columns:repeat(${side},1fr)"></div><button class="pill-btn lake-again">Restart</button>`;
  const board=root.querySelector('.lake-board'),status=root.querySelector('[role=status]'),again=root.querySelector('.lake-again'),hint=root.querySelector('.lake-hint');
  let timer,finished=false,busy=false,mistakes=0,step=0,first=-1,values,solution=[];
  again.onclick=()=>opts.onComplete();
  const say=msg=>status.textContent=msg;
  const clues=()=>cells.forEach(c=>c.classList.remove('clue'));
  function win(){
    if(finished)return;
    finished=true;cells.forEach(b=>b.disabled=true);hint.hidden=true;
    say('Solved! One world point earned.');again.textContent='Play again';playWin();
    (opts.win||recordGameWin)({axis,markBrainSpark:opts.markBrainSpark,solvedFirstTry:!mistakes});
  }
  const cells=range(size).map(n=>{
    const b=document.createElement('button');b.type='button';board.append(b);
    b.onclick=()=>{
      if(finished||busy||b.disabled||first===n)return;
      playTap();
      const guided=i===0&&first<0&&b.classList.contains('clue');
      if(!guided)clues();else b.classList.remove('clue');
      if(i===0){
        b.textContent=values[n];b.classList.add('face-up');
        b.setAttribute('aria-label',`Card ${n+1}, ${values[n]}`);
        if(first<0){first=n;say(guided?'Now tap the other outlined card.':'Find another '+values[n]+'. Tap a second card.');return}
        const f=first;first=-1;
        if(values[f]===values[n]){
          b.disabled=cells[f].disabled=true;say(`Good match! ${++step} of ${pairs} pairs found.`);
          if(step===pairs)win();
        }else{
          busy=true;mistakes++;say('Different pictures. Remember these two places.');
          timer=setTimeout(()=>{hide(f);hide(n);busy=false;say('Try two more cards. '+step+' of '+pairs+' found.')},1250);
        }
      }else if(i===1){
        if(values[n]!==order[step]){mistakes++;say('Look for '+order[step]);return}
        b.disabled=true;if(++step===size)win();else say('Next · '+order[step]);
      }else if(i===2){
        if(n!==values){mistakes++;say('Check the curves and small marks.');return}
        if(++step===5)win();else odd();
      }else{
        flip(n);paint();if(values.every(Boolean))win();
      }
    };return b
  });
  function hide(n){
    const b=cells[n];b.classList.remove('face-up');b.textContent='?';b.setAttribute('aria-label',`Card ${n+1}, hidden`);
  }
  const sets=i!==2?[]:fresh(id,()=>shuffle(['○◎','♧♤','✧✦','↖↗','◇◈','PQ','●◉','bd','✚✖','69','⊕⊗','☀☼','▼▽','↺↻','♀♂','○◌','▥▤','⊂⊃','┐┌','↘↙','≠≈','✩✪','Z2','MΝ','∧∨','◧◨']));
  function odd(){
    const [a,b]=Array.from(sets[step]);values=int(size);
    cells.forEach((el,n)=>el.textContent=n===values?b:a);say('Grid '+(step+1)+' / 5');
  }
  function flip(n){
    solution=solution.includes(n)?solution.filter(x=>x!==n):solution.concat(n);
    for(let j=0;j<size;j++)if(Math.abs(j%side-n%side)+Math.abs(Math.floor(j/side)-Math.floor(n/side))<=1)values[j]=!values[j];
  }
  function paint(){
    cells.forEach((b,n)=>{b.textContent=values[n]?'☀':'○';b.setAttribute('aria-pressed',values[n]);b.setAttribute('aria-label','Lantern '+(n+1))});
    say(values.filter(Boolean).length+' / '+size+' lit')
  }
  if(i===0){
    const deck=shuffle('☀★♣♫♥◆☂☁✿☕☎♞⚑☘☯☾').slice(0,pairs);
    values=fresh(id,()=>shuffle([...deck,...deck]));cells.forEach((_,n)=>hide(n));say('Tap any card to start.');
  }
  if(i===1){values=fresh(id,()=>shuffle(order));cells.forEach((b,n)=>b.textContent=values[n]);say('Find '+order[0]+' first.')}
  if(i===2)odd();
  if(i===3){
    values=range(size).map(()=>true);
    fresh(id,()=>{solution=[];values.fill(true);shuffle(range(size)).slice(0,4+int(3)+Math.min(d,6)).forEach(flip);return values.slice()});
    if(values.every(Boolean))flip(0);
    paint();
  }
  hint.onclick=()=>{
    if(finished||busy)return;
    clues();playTap('hint');mistakes++;
    if(i===0){
      const a=first<0?cells.findIndex(c=>!c.disabled):first;
      const b=values.findIndex((v,k)=>v===values[a]&&k!==a);
      if(first<0)cells[a].classList.add('clue');
      cells[b].classList.add('clue');
      say(first<0?'Tap the two outlined cards to see a match.':'Tap the outlined card. It matches '+values[a]+'.');
    }else{
      const k=i===1?values.indexOf(order[step]):i===2?values:solution[0];
      cells[k].classList.add('clue');
      say(i===1?'Next number is '+order[step]+'.':i===2?'Look at the outlined symbol.':'Switch the outlined lantern next.');
    }
  };
  return ()=>{finished=true;clearTimeout(timer)}
}}));
