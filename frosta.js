import {GAMES} from './brainGym.js';
import {tip,jokes,help} from './ai.js';
import {getState,setPreferences,getProgression} from './state.js';
const $=id=>document.getElementById(id);
const face=`<svg aria-hidden="true" viewBox="0 0 80 80"><defs><linearGradient id="iceGradient" x2="0" y2="1"><stop stop-color="white"/><stop offset=".6" stop-color="#c5fcff"/><stop offset="1" stop-color="#4bbcdf"/></linearGradient></defs>
<g stroke="#fff" stroke-width="2" stroke-linejoin="round"><path fill="url(#iceGradient)" d="M12 40C14 13 62 9 67 38Q72 45 78 37Q78 49 65 50Q55 62 70 66C54 79 25 69 15 52Q3 51 2 38Q8 45 12 40Z"/>
<path fill="#55d5ff" d="M24 22L17 9L33 16L40 2L47 16L61 9L55 22Q40 17 24 22Z"/><path fill="#ffdb54" d="M40 9L45 16L40 23L35 16Z"/></g>
<g fill="#12324a"><ellipse cx="26" cy="37" rx="3.6" ry="5"/><ellipse cx="53" cy="37" rx="3.6" ry="5"/><path d="M34 41Q40 50 46 41" fill="none" stroke="#12324a" stroke-width="3" stroke-linecap="round"/></g><g fill="#ff93a4"><ellipse cx="21" cy="45" rx="5" ry="3"/><ellipse cx="58" cy="45" rx="5" ry="3"/></g></svg>`;
export function setupFrosta({show,navigate,suggest}){
 const nav=document.body;
 nav.insertAdjacentHTML('beforeend',`<button type="button" id="frost" aria-label="Frosta help" aria-haspopup="dialog">${face}<span id="bubble">Psst… need a tiny hint?</span></button>`);
 let joke=0;
 function chat(){
  $('bubble').hidden=true;
  const p=getProgression(),s=getState();
  const topics=[
   ['Getting started',[
    ['What should I do next?',tip(s)],
    ['What is a reset?','Choose Start reset on Today. Solve a short puzzle and take the guided pause.'],
    ['Where did my targets go?','Once all three are done, your list returns at local midnight.'],
    ['How do I keep my streak?','Complete all three daily targets on consecutive days. Open My world to check past dates.'],
    ['Why did my game restart?','A wrong answer or running out of time costs one attempt. Each run has three. You can move pieces while planning a solution.'],
    ['How do hints work?','Tap Show hint for a strategy. Using a hint reduces the perfect-run bonus in Ranked.'],
    ['Can you tell me a joke?',jokes[joke++%jokes.length]]
   ]],
   ['Levels and rewards',[
    ['How do I reach the next level?',p.level===500?'You reached the level cap.':p.ready?'Visit League, then Levels to play your trial.':p.nextLevelXp+' XP to go. Each target gives 12 XP and all three give 10 extra.'],
    ['Where are the bosses?','Every fifth level up to 500 is a guardian. Practice from Games. Win the official trial in Levels to earn a trophy, 50 Glow and 5 Prisms.'],
    ['How do I collect Glow?','Tap the gold coin in the header. Find a completed task and tap Claim.'],
    ['How do I earn Prisms?','Tap the crystal to claim rewards for daily leagues, bosses and ranked milestones.'],
    ['How do I change my world?','Choose a companion on Today or equip one in World shop. Every companion keeps its own progress.'],
    ['Can I decorate my island?','Open World shop and scroll to Island decorations. Choose one to wear or remove.']
   ]],
   ['League and friends',[
    ['Normal or Ranked?','Normal is for practice. Ranked wins earn local rank points. Online room results have a separate ranking.'],
    ['How do I challenge a friend?','Choose Online, set the questions and clock, play and send the link. Ask for the result link back. A draw gives no trophy.'],
    ['When do seasons change?','Every two months at midnight India time. Open Season to check dates and previous results.'],
    ['Why am I missing from the scoreboard?','Only verified online ranked wins count. Device profiles, guest games and friend links are excluded.'],
    ['Can I play offline?','After the game files are saved, you can play puzzles and daily leagues offline. Shared rankings need a connected server.']
   ]],
   ['Settings and progress',[
    ['How can I save my progress?','Open your profile and choose Backup and restore. Download a backup before clearing your browser. Keep the file private.'],
    ['Where do I change languages?','Open your profile and choose Language. Some translations require a browser language pack.'],
    ['How do I turn down the music?','Open your profile, choose Audio and adjust Music volume. Sound off silences all audio.'],
    ['Can I reduce motion?','Open your profile and select Display to reduce motion or hide Frosta.'],
    ['How do I install or update?','Use Install or your browser’s Add to Home Screen option. Reopen online and accept the update when prompted.']
   ]],
   ['How to play · 25 games',GAMES.map(g=>['How do I play '+g.title+'?',g.desc,g.id])]
  ];
  show('Frosta',`<div class="f-intro">${face}<p>Pick a question. I’ll show you how.</p></div>
   <div class="faq">${topics.map(([name,rows],i)=>`<details ${!i?'open':''}><summary>${name}</summary>${rows.map(([q,a,id])=>`<details><summary>${q}</summary><p></p>${id?`<button class="pill-btn" data-open-game="${id}">Play now</button>`:''}</details>`).join('')}</details>`).join('')}</div>
   <div class="bot-row db-split"><span>Need more help?</span><a class="pill-btn primary" href="mailto:masoproduction07@gmail.com?subject=DoomBreak%20help">Ask Manav</a></div>`);
  const answers=topics.flatMap(t=>t[1]);
  document.querySelectorAll('.faq details p').forEach((el,i)=>el.textContent=answers[i][1]);
  document.querySelectorAll('[data-open-game]').forEach(el=>el.onclick=()=>{$('sheet').close();navigate('gym',{gameId:el.dataset.openGame})});
 }
 function guide(){
  $('guide').dataset.help='false';
  show('Game guide',`<p>Replace a few minutes of scrolling with a puzzle and a real break.</p>
   <ol class="steps"><li>Open <b>Today</b> and tap <b>Start reset</b>.</li><li>Solve a puzzle and finish the pause. Check your three targets.</li><li>Do your small habit away from the screen, then tap <b>Mark done</b>.</li></ol>
   <p><strong>Next for you</strong></p><p id="next-tip"></p>
   <div class="frosta-actions"><button id="try" class="pill-btn primary">Open Games</button><button class="pill-btn" id="to-chat">Frosta help</button></div>
   <details><summary>Companions and My world</summary>Pick a companion on Today. Each earns separate points and unlocks scenery in My world. Your streak belongs to you across all companions.</details>
   ${Object.entries(help).filter(([id])=>id!=='other').map(([id,[title,,a,b]])=>`<details ${id===suggest()?'open':''}><summary>${title}</summary>${a} ${b}</details>`).join('')}
   <details><summary>How Frosta works</summary>Tap the ice spirit for common questions and a link to email Manav.</details>`);
  $('next-tip').textContent=tip(getState());
  $('try').onclick=()=>{$('sheet').close();navigate('gym')};
  $('to-chat').onclick=chat;
  if(getState().tutorial){setPreferences({tutorial:false});document.querySelector('.welcome')?.remove()}
 }
 
 $('frost').onclick=chat;
 const words=['Psst… need a tiny hint?','I’m all ice and good advice.','One puzzle, then a stretch?','Feeling stuck? Ask me!'];
 $('bubble').textContent=words[Math.floor(Math.random()*words.length)];
 setTimeout(()=>$('bubble').hidden=true,matchMedia('(max-width:940px)').matches?3000:9000);
 return {guide,chat};
}
