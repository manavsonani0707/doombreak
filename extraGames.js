import {recordGameWin} from './state.js';
export function mountExtra(root,opts,kind){
 let round=0,first=true,done=false,timer; const target=5;
 function draw(){
 const a=2+Math.floor(Math.random()*8),b=2+Math.floor(Math.random()*8),c=2+Math.floor(Math.random()*5);
 const correct=kind==='sequence'?a+3*b:a*b+c;
 const question=kind==='sequence'?`${a}, ${a+b}, ${a+2*b}, ?`:`${a} × ${b} + ${c} = ?`;
 const choices=[correct,correct+1,correct+2,correct-1].sort(()=>Math.random()-.5);
 root.innerHTML=`<h2>${kind==='sequence'?'Sequence Trail':'Math Mosaic'}</h2><p>${kind==='sequence'?'Find the number pattern and choose what comes next.':'Work out the sum, then choose the answer.'} No timer.</p><p>${round+1} / ${target}</p><h2>${question}</h2><button type="button" class="pill-btn" id="extra-hint">Show hint</button><p class="feedback-note" id="extra-help" hidden>${kind==='sequence'?`Hint: Compare the gap between each number. The pattern adds ${b} each step.`:'Hint: Multiply the first two numbers, then add the last number.'}</p><div class="segmented">${choices.map(x=>`<button data-answer="${x}">${x}</button>`).join('')}</div><p role="status" aria-live="polite"></p>`;
 root.querySelector('#extra-hint').onclick=()=>{root.querySelector('#extra-help').hidden=false};
 root.querySelectorAll('[data-answer]').forEach(btn=>btn.onclick=()=>{if(done||!btn.isConnected)return;const status=root.querySelector('[role=status]');if(+btn.dataset.answer!==correct){first=false;status.textContent='Try again.';return}if(++round===target){done=true;recordGameWin({axis:kind==='sequence'?'pattern':'agility',solvedFirstTry:first,markBrainSpark:opts.markBrainSpark});root.innerHTML='<h2>Well done!</h2><button class="pill-btn" id="extra-again">Play again</button>';root.querySelector('#extra-again').onclick=()=>opts.onComplete?.();}else draw()});
 }draw();return ()=>{done=true;clearTimeout(timer)};
}
