import {fresh,wordDuo} from './variety.js';
import {range,shuffle,int,pick} from './extraGames.js';
import {playTap,playWin,playGentleNudge} from './sound.js';

const games=[
 ['maze','Firefly Trail','Guide the firefly to the star. Move one space at a time.','logic','✦'],
 ['mirror','Mirror Pond','Copy the picture as if it were reflected in a mirror.','pattern','◩'],
 ['tower','Pebble Towers','Match the target piles. Move one top stone at a time, smaller on larger.','logic','▰'],
 ['ink','Ink Drift','Choose the ink colour. Ignore what the word says.','focus','Aa'],
 ['sail','Compass Cove','Follow the arrows in your head and tap the landing spot.','memory','✥'],
 ['slide','Tile Ferry','Slide numbered tiles into order. Leave the gap last.','agility','▦'],
 ['word','Letter Bloom','Tap the letters in order to spell the clue.','memory','Ab'],
 ['signal','Signal Hills','Switch on numbers that add up to the target.','agility','∑'],
 ['orchard','Quiet Orchard','Plant one tree per row and column. Keep diagonals clear.','logic','♧'],
 ['wire','River Pipes','Turn the bends and straights to connect both banks.','pattern','⌁']
];

export const islands=games.map(([id,title,desc,axis,glyph],idx)=>({
  id,title,desc,axis,glyph,chip:'New · '+axis,chipClass:['chip-sage','chip-sky','chip-coral','chip-butter'][idx%4],
  mount(root,opts){

    let finished=false,clean=true,count=0;
    const d=opts.level, rounds=['ink','word','signal','sail'].includes(id)?3+Math.floor(d/4):1;
    root.innerHTML=`<div class="section-header"><h2>${title}</h2><b class="rounds"></b></div><p>${desc}</p>
     <div class="island-prompt"></div><div class="puzzle-stage"></div>
     <div class="play-tools"><button class="pill-btn" data-help>Show hint</button><button class="pill-btn" data-reset>Restart</button></div><p role="status"></p>`;
    const q=s=>root.querySelector(s), board=q('.puzzle-stage'), prompt=q('.island-prompt'), help=q('[data-help]'), reset=q('[data-reset]');
    const say=s=>q('[role=status]').textContent=s;
    const miss=s=>{clean=false;playGentleNudge();say(s)};
    const hint=fn=>help.onclick=()=>{clean=false;playTap('hint');fn()};
    function grid(n,items,click){
      board.className='puzzle-stage puzzle-grid';
      board.style.setProperty('--size',n);
      board.innerHTML=items.map(([text,cls='',label='',locked=false],i)=>`<button type="button" class="${cls}" aria-label="${label||text||('Square '+(i+1))}" ${locked?'disabled':''}>${text}</button>`).join('');
      [...board.children].forEach((btn,i)=>btn.onclick=()=>{
        if(finished||!btn.isConnected)return;
        say('');playTap();click(i);
      });
    }
    function mark(i){board.querySelectorAll('.clue').forEach(c=>c.classList.remove('clue'));board.children[i]?.classList.add('clue')}
    function win(){
      if(finished)return;
      if(++count<rounds){start();say('Correct. Here’s the next one.');return}
      finished=true;
      playWin();help.hidden=true;
      board.querySelectorAll('button').forEach(b=>b.disabled=true);
      say('Solved! You earned a world point.');
      reset.textContent='Play again';
      opts.win({axis,solvedFirstTry:clean});
    }
    reset.onclick=()=>opts.onComplete();
    function start(){
      say('');prompt.replaceChildren();
      q('.rounds').textContent=rounds>1?`${count+1} / ${rounds}`:'';
      const row=(i,n)=>Math.floor(i/n);
      const neighbours=(i,n)=>[i-n,i+n,...(i%n?[i-1]:[]),...(i%n<n-1?[i+1]:[])].filter(j=>j>=0&&j<n*n);
      if(id==='maze'){
        const n=d<6?7:9, last=n*n-1;
        let position=0;
        const land=new Set([0]);
        function carve(i){
          for(const j of shuffle(neighbours(i,n))){
            const k=j+j-i;
            if(neighbours(j,n).includes(k)&&!land.has(k)){land.add(j);land.add(k);carve(k)}
          }
        }
        fresh(id,()=>{land.clear();land.add(0);carve(0);return [...land].sort()});
        const next={};
        const queue=[last];next[last]=-1;
        for(const cell of queue)for(const j of neighbours(cell,n)){
          if(land.has(j)&&!(j in next)){next[j]=cell;queue.push(j)}
        }
        prompt.textContent='Tap a path square next to the glowing dot.';
        function paint(){
          grid(n,range(n*n).map(i=>i===position?['●','lit','Firefly']:i===last?['★','goal','Star']:land.has(i)?['','path']:['','wall','Wall',true]),j=>{
            if(!neighbours(position,n).includes(j))return miss('Move up, down, left or right one square.');
            position=j;paint();if(j===last)win();
          })
        }
        hint(()=>{mark(next[position]);say('Move to the outlined space.')});paint();
      }
      if(id==='mirror'){
        const n=d<7?4:5, vertical=d>4&&int(2);
        const targets=new Set(fresh(id,()=>shuffle(range(n*n)).slice(0,Math.ceil(n*n/2)).sort()));
        const reflect=i=>vertical?(n-1-row(i,n))*n+i%n:row(i,n)*n+n-1-i%n;
        const selected=new Set();
        prompt.innerHTML=`${vertical?'Swap top and bottom.':'Swap left and right.'} Tap the lower grid to colour or erase.<div class="mirror-source" style="--size:${n}">${range(n*n).map(i=>`<i class="${targets.has(reflect(i))?'lit':''}"></i>`).join('')}</div>`;
        function diff(){return range(n*n).find(i=>targets.has(i)!==selected.has(i))}
        function paint(){grid(n,range(n*n).map(i=>[selected.has(i)?'◆':'',selected.has(i)?'lit':'']),i=>{
          selected.has(i)?selected.delete(i):selected.add(i);paint();if(diff()===undefined)win()
        })}
        hint(()=>{mark(diff());say(selected.has(diff())?'Erase the outlined diamond.':'Add a diamond in the outlined space.')});paint();
      }
      if(id==='tower'){
        const n=4+Number(d>=6);
        function layout(){
          const stacks=[[],[],[]];
          for(let k=n;k;k--)stacks[int(3)].push(k);
          return stacks;
        }
        const [rods,goal]=fresh(id,()=>{const a=layout();let b=layout();while(JSON.stringify(a)===JSON.stringify(b))b=layout();return [a,b]});
        const target=goal.map((r,i)=>'ABC'[i]+' '+(r.join('·')||'–')).join(' / ');
        function nextMove(){
          for(let k=n;k>0;k--){
            const dest=goal.findIndex(r=>r.includes(k));
            if(!rods[dest].includes(k))return movePlan(k,dest);
          }
        }
        let from=null;
        function movePlan(k,to){
          if(!k)return;
          const src=rods.findIndex(r=>r.includes(k));
          if(src===to)return movePlan(k-1,to);
          return movePlan(k-1,3-src-to)||[src,to];
        }
        function paint(){
          prompt.textContent='Goal (bottom first) · '+target+' · '+(from===null?'Pick a pile.':'Choose a destination.');
          grid(3,rods.map((r,i)=>[r.map(w=>`<i style="width:${22+w*14}%">${w}</i>`).join('')+'<small>'+('ABC'[i])+'</small>','rod '+(from===i?'lit':''),'Pile '+('ABC'[i])+' '+(r.join(' ')||'empty')]),i=>{
            if(from===null){if(!rods[i].length)return say('Choose a pile with a stone.');from=i}
            else if(i===from)from=null;
            else if(rods[i].length&&rods[i].at(-1)<rods[from].at(-1))return miss('Only a smaller stone can sit on top.');
            else {rods[i].push(rods[from].pop());from=null}
            paint();if(!nextMove())win();
          });
        }
        hint(()=>{from=null;paint();const [a,b]=nextMove();mark(a);say('Move the top stone from '+('ABC'[a])+' to '+('ABC'[b])+'.')});paint();
      }
      if(id==='ink'){
        const palette=[['Red','#ff6e70'],['Blue','#62beff'],['Yellow','#ffdf57'],['Green','#5fee98'],['Purple','#c5a0ff'],['Orange','#ff9f4f']].slice(0,6);
        const [[ink,colour],[word]]=fresh(id,()=>shuffle(palette).slice(0,2),JSON.stringify,8);
        prompt.innerHTML=`<strong class="ink-sample" style="color:${colour}">${word}</strong>${d>=6?'Choose the ink of the large word.':'What colour is the writing?'}`;
        const answers=shuffle(palette);
        grid(2,answers.map(([n])=>[n,'spelled']),i=>answers[i][0]===ink?win():miss('Ignore the letters. Look at the colour.'));
        hint(()=>{say('The ink starts with '+ink[0]+'.');mark(answers.findIndex(([name])=>name===ink))});
      }
      if(id==='sail'){
        const n=d<5?4:5, origin=fresh(id,()=>int(n*n),String,8);let end=origin;
        const symbols={1:'→','-1':'←',[n]:'↓',[-n]:'↑'};
        const steps=range(3+d).map(()=>{const prev=end;end=pick(neighbours(end,n));return {move:symbols[end-prev],at:end}});
        prompt.innerHTML='Start at the boat. Each arrow moves one square.<div class="riddle">'+steps.map(t=>t.move).join(' ')+'</div>';
        grid(n,range(n*n).map(i=>i===origin?['⛵','lit','Boat']:['']),i=>i===end?win():miss('Try tracing each step from the boat.'));
        let h=0;hint(()=>{const t=steps[h];mark(t.at);say('Step '+(h+1)+' lands on square '+(t.at+1)+'. Count from the top left.');h=(h+1)%steps.length});
      }
      if(id==='slide'){
        const n=d<8?3:4,last=n*n-1, tiles=range(n*n);
        let gap=last;const path=[gap];
        function slide(i){
          tiles[gap]=tiles[i];tiles[i]=last;gap=i;
          if(path.at(-2)===i)path.pop();else path.push(i);
        }
        fresh(id,()=>{
          gap=last;path.splice(0,path.length,last);tiles.splice(0,tiles.length,...range(n*n));
          do {
          for(let k=0;k<14+2*d;k++)slide(pick(neighbours(gap,n).filter(i=>i!==path.at(-2))));
        }while(tiles.every((v,i)=>v===i));return tiles.slice()});
        prompt.textContent='Tap a neighbour of the gap. Count from the top left across each row.';
        function paint(){grid(n,tiles.map((v,i)=>i===gap?['','gap','Gap',true]:[v+1,i===v?'placed':'']),i=>{
          if(!neighbours(gap,n).includes(i))return say('Only tiles next to the gap can slide.');
          slide(i);paint();if(tiles.every((v,j)=>v===j))win()
        })}
        hint(()=>{const i=path.at(-2);mark(i);say('Slide '+(tiles[i]+1)+' to retrace a move toward the solution.')});paint();
      }
      if(id==='word'){
        board.setAttribute('translate','no');
        const [word,clue]=fresh(id,()=>wordDuo(d<3&&count===0),a=>a[0],64);
        const letters=shuffle(word),used=[];
        function paint(){
          prompt.innerHTML=clue+'<div class="riddle">'+word.slice(0,used.length)+'_'.repeat(word.length-used.length)+'</div>';
          grid(5,letters.map((l,i)=>[l,used.includes(i)?'lit':'',l,used.includes(i)]),i=>{
            if(letters[i]!==word[used.length])return miss('Try a different letter.');
            used.push(i);paint();if(used.length===word.length)win()
          })
        }
        hint(()=>{mark(letters.findIndex((l,i)=>l===word[used.length]&&!used.includes(i)));say('Next letter is '+word[used.length]+'.')});paint();
      }
      if(id==='signal'){
        const values=fresh(id,()=>shuffle(range(Math.min(12,7+d)).map(i=>2**i)));
        const goal=shuffle(values).slice(0,2+Math.floor(d/3)).reduce((a,b)=>a+b,0);
        let total=0;
        function paint(){
          prompt.innerHTML=`Tap a switch again to turn it off.<div class="riddle">${total} / ${goal}</div>`;
          grid(3,values.map(v=>[v,total&v?'lit':'']),i=>{total^=values[i];paint();if(total===goal)win()})
        }
        hint(()=>{const v=Math.max(...values.filter(v=>(total^goal)&v));mark(values.indexOf(v));say((total&v?'Turn off ':'Turn on ')+v+'.')});paint();
      }
      if(id==='orchard'){
        const n=Math.min(8,5+Math.floor(d/3));
        function place(path){
          const r=path.length;
          if(r===n)return path;
          for(const x of shuffle(range(n))){
            if(path.some((v,k)=>v===x||Math.abs(v-x)===r-k))continue;
            const found=place([...path,x]);if(found)return found;
          }
        }
        const solution=place([]).map((x,r)=>n*r+x);
        const stones=new Set(fresh(id,()=>shuffle(range(n*n).filter(v=>!solution.includes(v))).slice(0,n).sort()));
        const trees=new Set([solution[0]]);
        const clash=(a,b)=>a%n===b%n||row(a,n)===row(b,n)||Math.abs(row(a,n)-row(b,n))===Math.abs(a%n-b%n);
        function paint(){
          prompt.textContent=`${trees.size} of ${n} trees. Tap again to remove one. The first tree stays. Rocks block planting.`;
          grid(n,range(n*n).map(i=>stones.has(i)?['▰','wall','Rock',true]:trees.has(i)?['♣','lit','Tree',i===solution[0]]:['',[...trees].some(t=>clash(i,t))?'shaded':'']),i=>{
            if(trees.has(i))trees.delete(i);
            else if([...trees].some(t=>clash(i,t)))return miss('Another tree is in line with that space.');
            else trees.add(i);
            paint();if(trees.size===n)win();
          });
        }
        hint(()=>{const remove=[...trees].find(t=>!solution.includes(t));mark(remove??solution.find(t=>!trees.has(t)));say(remove===undefined?'Plant at the outline.':'Remove this tree to follow one possible solution.')});paint();
      }
      if(id==='wire'){
        const n=d<7?4:5;
        const route=range(n*n).map(i=>row(i,n)%2?n*row(i,n)+n-1-i%n:i);
        if(int(2))route.reverse();
        const heading=(a,b)=>({[-n]:0,1:1,[n]:2,'-1':3})[b-a];
        const icons=['└','┌','┐','┘','│','─'];
        const desired=[];
        route.forEach((i,k)=>{
          const a=k?heading(i,route[k-1]):(i%n===0?3:1);
          const b=k===route.length-1?(i%n===0?3:1):heading(i,route[k+1]);
          desired[i]=Math.abs(a-b)===2?4+a%2:((a+1)%4===b?a:b);
        });
        const turn=v=>v>=4?4+(v+1)%2:(v+1)%4;
        const tiles=fresh(id,()=>{const a=[...desired];
        for(const i of shuffle(range(a.length)).slice(0,Math.min(a.length-2,6+d))){a[i]=turn(a[i]);if(a[i]<4&&int(2))a[i]=turn(a[i])}return a});
        prompt.textContent='Make one winding river across every row. Start on the upper left. Turn down at each row end.';
        function paint(){grid(n,tiles.map((v,i)=>[icons[v],'pipe '+(v===desired[i]?'placed':''),'Pipe '+(i+1)+' '+icons[v]]),i=>{
          tiles[i]=turn(tiles[i]);paint();if(tiles.every((v,j)=>v===desired[j]))win();
        })}
        hint(()=>{const i=tiles.findIndex((v,j)=>v!==desired[j]);mark(i);say('Turn the highlighted pipe until it looks like '+icons[desired[i]]+'.')});paint();
      }
    }
    start();
    return ()=>{finished=true};
  }
}));
