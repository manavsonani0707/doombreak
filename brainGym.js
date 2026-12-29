import {runGame} from './run.js';
import {newGames} from './five.js';
import {badge} from './badges.js';
import {islands} from './islands.js';
import {modePicker} from './league.js';
import {getProgression,challengeLevel,recordGameWin,setMode} from './state.js';
import {arcade} from './arcade.js';
import {mountExtra} from './extraGames.js';
import { getState, setDifficulty } from './state.js';
import { playTap } from './sound.js';
import { mountPatternPulse } from './patternPulse.js';
import { mountEchoGrid } from './echoGrid.js';
import { mountLogicFlip } from './logicFlip.js';
import { mountNumberFlow } from './numberFlow.js';
import { mountRuleRush } from './ruleRush.js';
import { trackPlay } from './telemetry.js';

export const GAMES = [...arcade,
 {id:'sequence',title:'Sequence Trail',chip:'Pattern recognition',chipClass:'chip-sage',desc:'Find the missing number in a series of sequences.',mount:(r,o)=>mountExtra(r,o,'sequence')},
 {id:'math',title:'Math Mosaic',chip:'Mental arithmetic',chipClass:'chip-sky',desc:'Solve short arithmetic puzzles against the clock.',mount:(r,o)=>mountExtra(r,o,'math')},
  {
    id: 'pattern',
    title: 'Pattern Pulse',
    chip: 'Fluid IQ • Spatial',
    chipClass: 'chip-sage',
    desc: 'Pick the shape that completes the grid.',
    mount: mountPatternPulse
  },
  {
    id: 'echo',
    title: 'Echo Grid',
    chip: 'Working Memory',
    chipClass: 'chip-sky',
    desc: 'Watch the lights and repeat their order.',
    mount: mountEchoGrid
  },
  {
    id: 'logic',
    title: 'Logic Flip',
    chip: 'Deductive Reasoning',
    chipClass: 'chip-butter',
    desc: 'Follow the clues to solve a riddle.',
    mount: mountLogicFlip
  },
  {
    id: 'number',
    title: 'Number Flow',
    chip: 'Mental Agility',
    chipClass: 'chip-coral',
    desc: 'Make pairs that add to a target, or pick the larger answer.',
    mount: mountNumberFlow
  }
,...islands,...newGames,
 {id:'ruleRush',title:'Rule Rush',chip:'Logic under pressure',chipClass:'chip-coral',glyph:'↻',desc:'A new rule follows every solved board. Find every tile that fits.',mount:mountRuleRush}
];

export function renderBrainGym(root,{navigate,gameId}={}) {
  let active=gameId,filter='All',dispose;
  const q=sel=>root.querySelector(sel);
  const groups={
    Memory:['blink','pairs','echo','sail','word'],
    Focus:['radar','order','odd','ink','maze'],
    Logic:['lock','light','logic','tower','orchard','ruleRush'],
    Patterns:['weave','pattern','sequence','wire','mirror'],
    Numbers:['orbit','math','number','signal','slide']
  };
  const symbols=['♥','12','◉','☀','⋯','×','◒','▤','?','±'];
  function draw(){
    dispose?.();dispose=null;
    const state=getState(),p=getProgression(),mode=state.rankMode;
    const level=challengeLevel(mode);
    if(active){
      const game=GAMES.find(g=>g.id===active);
      root.innerHTML=`<div class="db-split"><button class="pill-btn" id="gym-back">All games</button><span class="kicker">${mode} · Level ${p.level}</span></div>
      <div class="arena-box" id="gym-arena"></div><div class="feedback-note" hidden id="earn" role="status"></div>`;
      q('#gym-back').onclick=()=>{active=null;draw()};
      let won=false,helped=false;
      const arena=q('#gym-arena');
      arena.addEventListener('click',e=>{if(e.target.closest('[id*=hint],.lake-hint,[data-help]'))helped=true},true);
      const win=result=>{
        if(won||!arena.isConnected)return;
        won=true;
        const pay=recordGameWin({...result,solvedFirstTry:!helped&&result.solvedFirstTry!==false,mode,game:game.id,seasonId:p.season.id});
        const next=getProgression();
        const points=next.season.id===p.season.id?next.season.rankedPoints-p.season.rankedPoints:0;
        const el=q('#earn');el.hidden=false;
        el.textContent='+'+pay.base+' Glow'+(pay.bonus?' + '+pay.bonus+' bonus':'')+' · '+getState().daily.solved+'/'+getState().daily.goal+' daily puzzles · Tap Glow to claim'+(points?' · +'+points+' RP · '+next.rank.name:'');
        if(next.ready){
          const btn=document.createElement('button');btn.className='pill-btn';btn.textContent=next.bossReady?'Take on the boss':'Level trial';btn.onclick=()=>navigate('league',{view:'trial'});el.append(' ',btn);
        }
      };
      dispose=runGame(arena,game,{markBrainSpark:true,level,win,onComplete:draw});
      window.scrollTo(0,0);
      return;
    }
    root.innerHTML=`<section class="card game-home">
      <div class="db-split"><h1 class="section-title">Brain games</h1>${modePicker()}</div>
      <p class="small muted">${mode==='ranked'?badge(p.rank.name,25)+' '+p.rank.name+' · Win 2 Glow and 10 RP. A first try without hints earns 4 Glow and 20 RP. Daily rewards are extra.':'Earn 1 Glow per win plus daily rewards. Rank stays the same.'}</p>
      ${mode==='ranked'?'<button class="link" id="standings">Offline league</button>':`<div class="segmented" role="group" aria-label="Difficulty">${['auto','chill','balanced','stretch'].map(v=>`<button data-diff="${v}" class="${state.difficulty===v?'active':''}">${v[0].toUpperCase()+v.slice(1)}</button>`).join('')}</div>`}
      </section>
      <div class="boss-strip"><b>${Math.floor(p.level/5)} / 100 bosses cleared</b><button class="pill-btn" id="boss-shortcut">${p.bossReady?'Fight':'Practice'} boss · ${Math.min(500,p.nextBoss)}</button></div>
      <div class="filters" role="group" aria-label="Choose games">${['All','New',...Object.keys(groups)].map(key=>`<button data-filter="${key}" aria-pressed="${filter===key}">${key}</button>`).join('')}</div>
      <div class="gym-grid">${GAMES.map((g,i)=>{
        if(filter==='New'&&i<20 || groups[filter]&&!groups[filter].includes(g.id))return '';
        const topic=Object.keys(groups).find(t=>groups[t].includes(g.id));
        return `<button class="game-card" data-game="${g.id}"><div class="db-split"><span class="tile-mark ${g.chipClass}" aria-hidden="true">${g.glyph||symbols[i]}</span><span class="kicker">${i>=20?'New · ':''}${topic}</span></div>
          <h2 class="game-title">${g.title}</h2><span class="game-desc">${g.desc}</span></button>`
      }).join('')}</div>`;
    q('#boss-shortcut').onclick=()=>navigate('league',{view:'boss'});
    if(q('#standings'))q('#standings').onclick=()=>navigate('league');
    root.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{setMode(b.dataset.mode);draw()});
    root.querySelectorAll('[data-diff]').forEach(b=>b.onclick=()=>{setDifficulty(b.dataset.diff);draw()});
    root.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;draw()});
    root.querySelectorAll('[data-game]').forEach(b=>b.onclick=()=>{active=b.dataset.game;playTap(active);if(active)void trackPlay();draw()});
  }
  draw();
  return ()=>dispose?.();
}
