import {fresh} from './variety.js';
import {challengeLevel, recordGameWin} from './state.js';
import {playTap,playWin,playGentleNudge} from './sound.js';

export const range=n=>Array.from({length:n},(_,i)=>i);
export const int=n=>Math.floor(Math.random()*n);
export const pick=a=>a[int(a.length)];
export function shuffle(items) {
  const a=[...items];
  for(let i=a.length-1;i>0;i--){
    const j=int(i+1);
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
export function numeric(question,answer,hint,spread=1) {
  const offsets=shuffle([-3,-2,-1,1,2,3,spread+3]);
  return {question,answer,hint,choices:shuffle([answer,...offsets.slice(0,3).map(x=>answer+x)])};
}
export function puzzle(kind,d,round){
  const a=2+int(25+3*d), b=2+int(10+d), c=2+int(9+d);
  const v=(round+int(6))%6;
  if(kind==='sequence'){
    const [fn,tip]=[
      [n=>a+n*b,`Add ${b} each time.`],
      [n=>a+5*b-n*b,`Subtract ${b} each time.`],
      [n=>a+n*(n+1)/2, 'The jumps grow by 1 each time.'],
      [n=>a*2**n,'Double the previous number.'],
      [n=>a+Math.ceil(n/2)*b+Math.floor(n/2)*(c+1),`Alternate +${b} and +${c+1}.`],
      [n=>a+n*b+n*n,'Compare the gaps. Each jump is 2 bigger.']
    ][v];
    return numeric(range(5).map(fn).join(' · ')+' · ?',fn(5),tip,b);
  }
  return [
    ()=>numeric(`${a} × ${b} + ${c}`,a*b+c,'Multiply first. Then add '+c+'.'),
    ()=>numeric(`${a+b} + ? = ${a+b+c}`,c,'Subtract '+(a+b)+' from '+(a+b+c)+'.'),
    ()=>numeric(`(${a} + ${b}) × ${c}`,(a+b)*c,'Add inside the brackets before multiplying.'),
    ()=>numeric(`${a*b} ÷ ${a} + ${c}`,b+c,'Divide first. Then add '+c+'.'),
    ()=>numeric(`${a+c} × ${b} − ${c}`,(a+c)*b-c,'Multiply first. Take away '+c+'.'),
    ()=>numeric(`${a} × ? − ${c} = ${a*b-c}`,b,'Undo the subtraction first, then divide by '+a+'.')
  ][v]();
}

export function mountExtra(root,opts,kind){
  let round=0,clean=true,done=false;
  const d=opts.level||challengeLevel(), target=5, seq=kind==='sequence';
  function draw(){
    const q=fresh(kind,()=>puzzle(kind,d,round),p=>p.question);
    root.innerHTML=`<div class="section-header"><h2>${seq?'Sequence Trail':'Math Mosaic'}</h2><b>${round+1} / ${target}</b></div>
      <p>${seq?'Find the pattern. Tap the next number.':'Find the missing number or work out the answer.'}</p>
      <div class="riddle">${q.question}</div>
      <div class="answers">${q.choices.map(x=>`<button class="choice-btn" data-answer="${x}">${x}</button>`).join('')}</div>
      <button type="button" class="pill-btn" id="extra-hint">Show hint</button><p role="status"></p>`;
    const say=text=>root.querySelector('[role=status]').textContent=text;
    root.querySelector('#extra-hint').onclick=()=>{clean=false;playTap('hint');say(q.hint)};
    root.querySelectorAll('[data-answer]').forEach(btn=>btn.onclick=()=>{
      if(done||!btn.isConnected)return;
      if(+btn.dataset.answer!==q.answer){clean=false;btn.disabled=true;playGentleNudge();say('Try another number. '+q.hint);return}
      if(++round<target){playTap();draw();return}
      done=true;
      playWin();
      (opts.win||recordGameWin)({axis:seq?'pattern':'agility',solvedFirstTry:clean,markBrainSpark:opts.markBrainSpark});
      root.innerHTML='<h2>Five solved!</h2><button class="pill-btn" id="extra-again">Play again</button>';
      root.querySelector('#extra-again').onclick=()=>opts.onComplete?.();
    });
  }
  draw();
  return ()=>{done=true};
}
