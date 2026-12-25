import {soundtrack} from './ambience.js';
import {fresh} from './variety.js';
import {eventGame,eventsMenu} from './events.js';
import {friend} from './duel.js';
import {shop,scores} from './shop.js';
import {badge} from './badges.js';
import {localUser,account,getState,getProgression,setMode,totalGlow,botPay,botVictory,passLevel} from './state.js';
import {seasonRank,seasonSchedule,seasonName,tiers,threshold} from './journey.js';
import {trial,levelDeck} from './trials.js';
import {playTap,playWin,playGentleNudge} from './sound.js';
import {onlinePanel} from './online.js';

export const crest=`<svg class="crest" viewBox="0 0 120 120" aria-hidden="true">
 <path fill="#294574" d="M60 3 109 25 105 80 60 116 15 80 11 25Z"/>
 <path fill="#78e2bd" d="M60 9 103 29 99 77 60 109 21 77 17 29Z"/>
 <path fill="#126558" d="M60 17 95 34 92 73 60 100 28 73 25 34Z"/>
 <path fill="#19474c" d="M60 17 95 34 92 73 60 100Z"/>
 <path fill="#ffdb7c" d="m60 25 9 20 22 4-16 16 4 22-19-11-19 11 4-22-16-16 22-4Z"/>
 <path fill="#efa94d" d="M60 25v51l19 11-4-22 16-16-22-4Z"/>
 <path fill="#fff8cd" d="m60 39 5 12 12 2-9 9 2 12-10-6-11 6 3-12-9-9 12-2Z"/>
</svg>`;

export function journeyCard(){
  const p=getProgression();
  return `<section class="card db-journey">
    <div class="db-split"><div><div class="kicker">Your journey</div><h2>Level ${p.level} <small>/ 500</small></h2></div>
    <strong class="wallet">${p.xp} XP</strong></div>
    <progress value="${p.progress}" max="100" aria-label="Progress to the next trial"></progress>
    <div class="db-split"><span class="small muted">${p.level===500?'Journey complete':p.ready?(p.bossReady?'Boss ready':'Trial ready')+' · Level '+(p.level+1):p.nextLevelXp+' XP to your next trial · Boss at '+p.nextBoss}</span>
    <div class="play-tools">${p.ready?'<button class="pill-btn primary" data-go="trial">Play now</button>':''}
    ${p.level<500&&!p.bossReady?'<button class="pill-btn" data-go="boss">Practice boss '+p.nextBoss+'</button>':''}
    <button class="pill-btn badge-btn" data-go="season">${getState().rankMode==='ranked'?badge(p.rank.name,27)+p.rank.name+' · ':''}Season</button></div></div></section>`;
}
export function modePicker(){
  return `<div class="segmented" role="group" aria-label="Play mode">${['normal','ranked'].map(v=>`<button data-mode="${v}" aria-pressed="${v===getState().rankMode}" class="${v===getState().rankMode?'active':''}">${v==='normal'?'Normal':'Ranked'}</button>`).join('')}</div>`;
}
const bots=['Pip','Nova','Zenith'];
const cups=['Brook Cup','Ridge Cup','Summit Cup'];
export function renderLeague(root,{navigate,view='league',ticket}){
  let dispose,drawn;
  const q=selector=>root.querySelector(selector);
  function draw(page){
    root.dataset.league=page;soundtrack();
    dispose?.();dispose=null;
    const s=getState(), p=getProgression(), season=seasonSchedule(), rank=p.rank;drawn=season.id;
    const tabs=[['league','League'],['trial','Levels'],['season','Season'],['scores','Scoreboard'],['online','Online'],['shop','Shop']];
    root.innerHTML=`<nav class="league-tabs" aria-label="League menu">${tabs.map(([id,name])=>`<button data-section="${id}" aria-pressed="${id===page}">${name}</button>`).join('')}</nav><div id="league-content"></div>`;
    root.querySelectorAll('[data-section]').forEach(b=>b.onclick=()=>draw(b.dataset.section));
    const panel=q('#league-content');
    if(['legend','mirror','bridge'].includes(page)){
      dispose=eventGame(panel,page,draw,ticket);ticket=null;window.scrollTo(0,0);return
    }
    if(page==='friend'){dispose=friend(panel,draw,ticket);ticket=null;return}
    if(page==='backup'){dispose=onlinePanel(panel,false,true);return}
    if(page==='shop')return shop(panel,navigate);
    if(page==='scores'){dispose=scores(panel,draw);return}
    if(page==='online'||page==='global'){
      panel.innerHTML='<section class="card"><div class="kicker">Link league</div><h1>Play a friend</h1><p>Pick the difficulty, number of questions and clock. Play first, then send your challenge.</p><button class="pill-btn primary" id="invite">Create challenge</button></section><div id="network"></div>';

      q('#invite').onclick=()=>draw('friend');
      dispose=onlinePanel(q('#network'),page==='global');return
    }
    if(page==='season'){
      panel.innerHTML=`<section class="card season-view"><div class="kicker">Current season · India time</div>
      <h1 translate="no">${season.name}</h1><p>${season.start} – ${season.end}</p>
      <div class="feedback-note"><b>Next season</b><br>Starts ${season.nextStart} at midnight IST</div>
      <p>Every two months your competitive ranks start over at Seed 1. Your journey, trophies, coins and worlds stay with you.</p>
      <button class="pill-btn" id="all-medals">Achievements</button><h2>Rank achievements</h2>
      ${[[1,'First Spark'],[5,'Steady Mind'],[15,'Pattern Keeper'],[30,'Focus Vanguard'],[50,'Skyroot Champion']].map(([goal,title])=>`<div class="bot-row db-split"><strong>${p.season.rankedWins>=goal?'★':'☆'} ${title}</strong><small>${Math.min(p.season.rankedWins,goal)} / ${goal} ranked wins</small></div>`).join('')}
      <h2>Rank divisions</h2>
      ${tiers.map(([name,n])=>`<div class="rank-row">${badge(name+' '+(rank.name.startsWith(name+' ')?rank.name.split(' ')[1]:1),36)}<b>${name}</b>${Array.from({length:n},(_,k)=>`<span class="${rank.name===name+' '+(k+1)?'lit':''}">${k+1}</span>`).join('')}</div>`).join('')}
      <p class="small muted">40 ranked points per division. Your local rank is ${rank.name}.</p>
      ${s.progression.past.length?`<details><summary>Past local seasons</summary>${s.progression.past.map(it=>`<p>${badge(seasonRank(it.points).name,28)} ${seasonName(it.id)} · ${seasonRank(it.points).name} · ${it.wins} wins · ${it.place?"#"+Number(it.place):"—"}</p>`).join('')}</details>`:''}</section>`;
      q('#all-medals').onclick=()=>{document.getElementById('profile').click();document.querySelector('#sheet [data-entry].medal-link')?.click()};
      return;
    }
    if(page==='trial'||page==='boss'){
      const dest=p.level+1;
      const start=Math.floor((Math.min(499,p.level)-1)/5)*5+1;
      panel.innerHTML=`${journeyCard()}<section class="card">
      <div class="kicker">Chapter ${Math.ceil(start/5)} of 100</div><h1>${p.level===500?'All guardians defeated':dest%5===0?'Guardian of level '+dest:'Next stop · Level '+dest}</h1>
      <div class="level-rail">${Array.from({length:5},(_,k)=>`<div class="${start+k<=p.level?'lit':''}">${start+k===p.level?'You':start+k}${k===4?' ★':''}</div>`).join('')}</div>
      <p>${p.level===500?'All 500 levels complete.':dest%5===0?'Boss round! Review previous skills and solve three harder questions. Three attempts. A mistake restarts the trial.':'Clear the trial to level up. You have three attempts.'}</p>
      <p class="small muted">Each new daily target earns 12 XP. Finish all three for 10 more. At 46 XP a day, the path takes 1,095 full days. Extra XP waits for you if a trial takes longer.</p>
      <button class="pill-btn primary" id="start-trial">${p.ready?'Enter level '+dest:'Practice a trial'}</button>
      <article class="boss-banner">${crest}<div><div class="kicker">Guardian challenge · ${Math.floor(p.level/5)} / 100</div><h2>Boss level ${Math.min(500,p.nextBoss)}</h2><p>Review past skills, then face three harder puzzles. Win 50 Glow, 5 Prisms and a trophy on your first official clear.</p><button class="pill-btn primary" id="boss-start">${p.bossReady?'Fight boss':'Practice boss'}</button></div></article>
      <details><summary>All 100 boss levels</summary><div class="calendar-scroll">${Array.from({length:100},(_,k)=>{const n=(k+1)*5;return `<div>Guardian ${n} · ${n<=p.level?'Cleared':threshold(n)+' XP'}</div>`}).join('')}</div></details></section>`;
      const begin=()=>dispose=play(panel,{level:Math.min(500,dest),practice:!p.ready,back:()=>draw('trial')});
      q('#start-trial').onclick=begin;
      q('#boss-start').onclick=()=>dispose=play(panel,{level:Math.min(500,p.nextBoss),practice:!p.bossReady,back:()=>draw('trial')});
      if(page==='boss'){q('#boss-start').click();return}
      root.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>b.dataset.go==='trial'?begin():draw(b.dataset.go));
      return;
    }
    panel.innerHTML=`${s.rankMode==="ranked"?`<section class="card league-hero"><div>${badge(rank.name,94)}</div><div><div class="kicker">Offline league · <span translate="no">${season.name}</span></div>
      <h1>${rank.name}</h1><b>${p.season.rankedPoints} RP · ${p.season.rankedWins} ranked wins</b>
      <progress value="${rank.next?40-rank.left:40}" max="40" aria-label="Current division"></progress>
      <div class="small">${rank.next?rank.left+' RP to '+rank.next:'Highest division reached'}</div></div>
    </section>`:`<section class="card league-hero"><svg width="82" viewBox="0 0 90 80" aria-hidden="true"><path d="M20 20Q45 13 70 20Q84 24 86 58Q85 77 65 57L58 52H32L25 57Q5 77 4 58Q6 24 20 20" fill="var(--sage)"/><path d="M18 37H36M27 28V46" stroke="var(--on)" stroke-width="5" stroke-linecap="round"/><circle cx="59" cy="41" r="5" fill="var(--on)"/><circle cx="69" cy="31" r="5" fill="#ffd04c"/></svg><div><div class="kicker">Normal</div><h1>Practice arena</h1><p>Level ${p.level} · ${s.progression.botWins||0} bots beaten</p></div></section>`}
    <div class="play-tools"><button class="pill-btn primary" id="friends">Challenge a friend</button><button class="pill-btn" id="real">Online rooms</button></div>
    ${eventsMenu()}
    <section class="card"><div class="db-split"><h2>Play a bot</h2>${modePicker()}</div>
    <p class="small muted">Seven questions. One guess each. Outscore the bot to win its cup. ${s.rankMode==='ranked'?'Wins earn 10–20 local rank points (RP).':'Earn Glow and collect cups.'}</p>
    ${bots.map((name,i)=>`<div class="db-split bot-row"><div><b>${name} · ${['Easy','Tricky','Expert'][i]}</b><br><small>${cups[i]} · +${botPay(i,s.rankMode)} Glow ${s.progression.cups['bot'+i]?'✓':'+ 10 first win'}</small></div><button class="pill-btn" data-bot="${i}">Challenge</button></div>`).join('')}
    </section>
    <section class="card"><div class="db-split"><h2>Trophy shelf</h2><b>${Object.keys(s.progression.cups).length} won</b></div>
      <div class="cup-list"></div>
      <p class="small muted">Beat a bot, clear a boss or try all 25 games. Earn each cup once.</p>
      <p class="small">${Object.keys(s.played||{}).length} / 25 games won · ${s.progression.botWins||0} bots beaten · ${p.coins} Glow coins</p>
      <button class="pill-btn" id="arcade">Browse games</button>
    </section>`;
    for(const cup of Object.values(s.progression.cups).reverse()){
      const label=document.createElement('span');label.textContent='★ '+cup.title;label.title=cup.date;q('.cup-list').append(label)
    }
    root.querySelectorAll('[data-event]').forEach(b=>b.onclick=()=>draw(b.dataset.event));
    if(!localUser()&&!account()){
      panel.insertAdjacentHTML('afterbegin','<div class="db-split card guest-banner"><span>Playing as a guest</span><button class="pill-btn" id="league-login">Sign in on this device</button></div>');
      q('#league-login').onclick=()=>document.dispatchEvent(new Event('league-login'));
    }
    q('#arcade').onclick=()=>navigate('gym');
    q('#friends').onclick=()=>draw('friend');
    q('#real').onclick=()=>draw('online');
    root.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{setMode(b.dataset.mode);draw('league')});
    root.querySelectorAll('[data-bot]').forEach(b=>b.onclick=()=>dispose=play(panel,{bot:+b.dataset.bot,mode:s.rankMode,level:p.level,back:()=>draw('league')}));
  }
  draw(view);
  const refresh=()=>{if(root.querySelector('.season-view,.league-hero')&&getState().progression.season.id!==drawn)draw(root.querySelector('.season-view')?'season':'league')};
  const tick=setInterval(refresh,10000);
  document.addEventListener('visibilitychange',refresh);
  return ()=>{clearInterval(tick);document.removeEventListener('visibilitychange',refresh);dispose?.()};
}

function play(panel,{level,bot,mode,practice,back}){
  panel.parentElement.dataset.league='battle';soundtrack();
  const duel=bot!==undefined, boss=!duel&&level%5===0;
  const title=duel?bots[bot]+' · '+mode:(practice?'Practice · ':'')+(boss?'Guardian ':'Level ')+level;
  let deck=duel?Array.from({length:7},(_,i)=>fresh('bot',()=>trial(level+bot*20+(mode==='ranked'?40:0),i+Math.floor(Math.random()*12),bot),q=>q.question)):levelDeck(level);
  const seasonId=getProgression().season.id;
  let index=0,correct=0,opponent=0,tries=3,clock;
  function retry(msg){
    clearInterval(clock);tries--;
    panel.innerHTML=`<section class="card contest"><h2>${msg}</h2><p>${tries?'Restart from question 1 · '+tries+' attempts left':'All attempts used. Your level is safe.'}</p><button id="retry" class="pill-btn primary">${tries?'Try again':'Back to Levels'}</button></section>`;
    q('#retry').onclick=tries?()=>{index=correct=0;deck=levelDeck(level);draw()}:back;
  }
  const q=s=>panel.querySelector(s);
  function draw(){
    const card=deck[index];
    panel.innerHTML=`<section class="card contest">
      <div class="db-split"><span class="kicker">${title}</span><button class="link" id="leave">Leave</button></div>
      <div class="db-split"><strong>${index+1} / ${deck.length} · ${card.topic}</strong>${duel?'You '+correct+' · '+bots[bot]+' '+opponent:'Correct '+correct}</div>
      <div class="run-line">${boss?'<strong>Boss · '+(index<deck.length-3?'Review':'Final phase')+'</strong>':''}${duel?'':'Try '+(4-tries)+' / 3'}<time role="timer"></time></div>
      <p class="riddle">${card.question}</p>
      <div class="answers">${card.choices.map((x,k)=>`<button class="choice-btn" data-answer="${k}">${x}</button>`).join('')}</div>
      <button class="pill-btn" id="hint">Show hint</button><p role="status"></p>
      <button class="pill-btn primary" id="next" hidden>Next</button></section>`;
    q('#leave').onclick=back;
    q('#hint').onclick=()=>{q('[role=status]').textContent=card.hint;playTap('hint')};
    const answers=panel.querySelectorAll('[data-answer]');
    const deadline=performance.now()+1000*(duel?35:boss?40-Math.floor(level/30):50);
    function tick(){
      const left=Math.max(0,Math.ceil((deadline-performance.now())/1000));
      q('time').textContent=left+'s';
      if(!left)answer(null);
    }
    clock=setInterval(tick,250);tick();
    answers.forEach(b=>b.onclick=()=>answer(b));
    function answer(b){
      clearInterval(clock);
      if(performance.now()>=deadline)b=null;
      if(!duel&&(!b||+b.dataset.answer!==card.answer))return retry(b?'Incorrect answer':'Time’s up');
      if(b?.disabled)return;
      answers.forEach(a=>a.disabled=true);
      const right=b&&+b.dataset.answer===card.answer;
      answers[card.answer].classList.add('correct');
      if(right){correct++;playTap()}else{playGentleNudge();b?.classList.add('gentle-wrong')}
      const rival=duel&&Math.random()<[.35,.60,.83][bot];
      if(rival)opponent++;
      q('#hint').hidden=true;
      q('[role=status]').textContent=(right?'Correct! ':'Answer · '+card.choices[card.answer]+'. ')+card.hint+(duel?' '+bots[bot]+(rival?' scored.':' missed.'):'');
      index++;
      const end=index===deck.length||(!duel&&index-correct>(boss?1:0));
      const next=q('#next');next.hidden=false;next.textContent=end?'Show result':'Next';
      if(end){
        const won=duel?correct>opponent:correct===deck.length;
        let reward='';
        if(won){
          playWin();
          if(duel){
            const before=totalGlow();
            const base=botVictory(bot,mode,seasonId);
            const bonus=totalGlow()-before-base;
            reward=cups[bot]+' · +'+base+' Glow'+(bonus?' + '+bonus+' bonus':'')+(mode==='ranked'&&seasonId===getProgression().season.id?' · +'+(10+5*bot)+' RP':'');
          }
          else if(!practice&&passLevel(level))reward='Level '+level+' unlocked · +'+(boss?'50 Glow · +5 Prisms':'5 Glow')+' to claim';
          else reward='Practice complete';
        }
        next.onclick=()=>{
          panel.innerHTML=`<section class="card contest">${crest}<h1>${won?'Well played!':duel&&correct===opponent?'Draw':'Try again'}</h1>
            <p>${duel?'You '+correct+' · '+bots[bot]+' '+opponent:correct+' correct out of '+index} · ${title}</p>
            <p>${reward||'Your current progress is safe.'}</p><button class="pill-btn primary">${duel?'Back to League':'Back to Levels'}</button></section>`;
          q('button').onclick=back;
        }
      }else next.onclick=draw;
      next.focus({preventScroll:true});
    }
  }
  draw();return ()=>clearInterval(clock);
}
