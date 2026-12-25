import {range,int,pick,shuffle} from './extraGames.js';
import {fresh} from './variety.js';
import {playTap,playWin} from './sound.js';
const catalog=[
 ['blink','Star Atlas','Remember the stars. Tap every place where one was shining.','memory','✧','Count by row. Remember the shape the stars make together.'],
 ['radar','Beacon Hunt','Find the beacon with the matching shape and number.','agility','⌖','Look for the shape first. Then check just those numbers.'],
 ['lock','Vault Code','Move each dial up or down. Match every neighbour sum, then check the code.','logic','⚿','Add the first and last clues, then subtract the middle one. That gives twice the first digit.'],
 ['weave','Ribbon Loom','Three threads cross. Follow the named thread to its exit.','pattern','≋','At a crossing, follow the diagonal all the way through.'],
 ['orbit','Moon Clock','Move the clock forward or back by the minutes shown. Choose the new time.','agility','◷','Move whole hours first. If you cross 60 minutes, carry one hour.']
];
export const newGames=catalog.map(([id,title,desc,axis,glyph,tip],k)=>({id,title,desc,axis,glyph,chipClass:['chip-sky','chip-coral','chip-butter','chip-sage','chip-sky'][k],
 mount(root,opts){
  const d=opts.level, n=d<4?4:d<9?5:6;
  root.innerHTML=`<h2>${title}</h2><p>${desc}</p><div class="puzzle-stage"></div><div class="play-tools"><button class="pill-btn" data-help>Show hint</button></div><p role="status"></p>`;
  const box=root.querySelector('.puzzle-stage'),say=s=>root.querySelector('[role=status]').textContent=s;
  root.querySelector('[data-help]').onclick=()=>say(tip);
  let timeout,finished=false;
  function check(ok){
   if(finished)return;
   if(!ok)return opts.fail();
   finished=true;playWin();opts.win({axis,markBrainSpark:true});
   box.innerHTML='<h3>Set complete!</h3><button class="pill-btn primary">Play again</button>';
   box.querySelector('button').onclick=()=>opts.onComplete();say('');root.querySelector('[data-help]').hidden=true;
  }
  function grid(items,cols,fn){
   const grid=document.createElement('div');grid.className='puzzle-grid five-grid';grid.style.setProperty('--size',cols);
   items.forEach((item,i)=>{const b=document.createElement('button');b.textContent=item;b.setAttribute('aria-label',item||'Space '+(i+1));b.onclick=()=>fn(i,b);grid.append(b)});
   box.append(grid);return [...grid.children];
  }
  if(id==='blink'){
   const stars=new Set(fresh(id,()=>shuffle(range(n*n)).slice(0,3+Math.floor(d/2)).sort()));
   const tiles=grid(range(n*n).map(i=>stars.has(i)?'★':''),n,(i,b)=>{
     if(!stars.delete(i))return check(false);
     b.disabled=true;b.textContent='★';b.classList.add('lit');playTap();
     if(!stars.size)check(true)
   });
   tiles.forEach(b=>b.disabled=true);say('Look closely…');
   timeout=setTimeout(()=>{tiles.forEach((b,i)=>{b.disabled=false;b.textContent='';b.setAttribute('aria-label','Space '+(i+1))});say('Tap the '+stars.size+' hidden stars.')},2400-65*d);
  }
  if(id==='radar'){
   const symbols=['▲','◆','●','■','✚','✦'];
   const items=fresh(id,()=>shuffle(range(54).map(i=>symbols[i%6]+(1+Math.floor(i/6)))).slice(0,n*n));
   const goal=int(items.length);box.innerHTML='<p class="riddle">Find '+items[goal]+'</p>';
   grid(items,n,i=>check(i===goal));
  }
  if(id==='lock'){
   const code=fresh(id,()=>range(3).map(()=>int(Math.min(10,5+d))));
   const digits=[0,0,0];
   box.innerHTML=`<p class="riddle">A + B = ${code[0]+code[1]}<br>B + C = ${code[1]+code[2]}<br>C + A = ${code[2]+code[0]}</p><div class="dials">${digits.map((x,i)=>`<div><button aria-label="Raise ${'ABC'[i]}">+</button><b>${'ABC'[i]} · 0</b><button aria-label="Lower ${'ABC'[i]}">−</button></div>`).join('')}</div><button class="pill-btn primary">Check code</button>`;
   box.querySelectorAll('.dials button').forEach((b,i)=>b.onclick=()=>{const j=i>>1;digits[j]=(digits[j]+(i%2?9:1))%10;b.parentElement.querySelector('b').textContent='ABC'[j]+' · '+digits[j];playTap()});
   box.lastElementChild.onclick=()=>check(code.every((v,i)=>digits[i]===v));
  }
  if(id==='weave'){
   const [start,...swaps]=fresh(id,()=>[int(3),...range(4+d).map(()=>int(2))]);
   const paths=['','',''],x=i=>40+80*i;
   for(let i=0;i<3;i++){
    let col=i;paths[i]='M'+x(i)+' 8';
    swaps.forEach((a,r)=>{if(col===a||col===a+1)col=2*a+1-col;paths[i]+=' L'+x(col)+' '+(8+(r+1)*24)});
   }
   let goal=start;for(const a of swaps)if(goal===a||goal===a+1)goal=2*a+1-goal;
   box.innerHTML=`<b>Follow thread ${'ABC'[start]}</b><div class="thread-label"> <span>A</span><span>B</span><span>C</span></div><svg width="100%" viewBox="0 0 240 ${16+24*swaps.length}" fill="none" stroke-linecap="round" stroke-linejoin="round">${paths.map(p=>`<path d="${p}" stroke="var(--surface)" stroke-width="12"/><path d="${p}" stroke="var(--sage)" stroke-width="6"/>`).join('')}</svg>`;
   grid(['1','2','3'],3,i=>check(goal===i));
  }
  if(id==='orbit'){
   const [t,m]=fresh(id,()=>[int(720),pick([1,-1])*(10+int(40+25*d))]);
   const fmt=v=>{v=(v+1440)%720;return (Math.floor(v/60)||12)+':'+String(v%60).padStart(2,'0')};
   const target=fmt(t+m);
   box.innerHTML=`<div class="riddle">${fmt(t)} ${m<0?'−':'+'} ${Math.abs(m)} min</div>`;
   const times=shuffle([target,...shuffle([-60,60,-5,5,-10,10]).slice(0,3).map(x=>fmt(t+m+x))]);
   grid(times,2,i=>check(times[i]===target));
  }
  return ()=>clearTimeout(timeout);
 }
}));
