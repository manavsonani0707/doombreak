import {int,range} from './extraGames.js';
import {playTap,playWin} from './sound.js';
const shapes=['●','▲','■','◆'];
const palettes=[['Mint','#54e0bd'],['Sky','#75bfff'],['Sun','#ffd36e'],['Rose','#ff829d'],['Lilac','#c3a4ff'],['Ice','#82e5ef']];
const rules=[
 {name:'Same shape, different colour',match:(a,s)=>a.shape===s.shape&&a.color!==s.color,tip:'Keep the sample shape. Choose a different colour.'},
 {name:'Same colour, different shape',match:(a,s)=>a.color===s.color&&a.shape!==s.shape,tip:'Keep the sample colour. Choose a different shape.'},
 {name:'Exactly one match',match:(a,s)=>(a.shape===s.shape)!==(a.color===s.color),tip:'Match the shape or colour, but never both.'},
 {name:'Match neither',match:(a,s)=>a.shape!==s.shape&&a.color!==s.color,tip:'Choose a different shape and a different colour.'}
];
function makePuzzle(size,level,previous){const palette=palettes.slice(0,Math.min(palettes.length,3+Math.floor(level/12))),unlocked=Math.min(rules.length,2+Math.floor(level/15));let sample,rule,ruleIndex,tiles,targets;for(let attempt=0;attempt<80;attempt++){sample={shape:shapes[int(shapes.length)],color:palette[int(palette.length)]};ruleIndex=int(unlocked);if(unlocked>1&&ruleIndex===previous)ruleIndex=(ruleIndex+1)%unlocked;rule=rules[ruleIndex];tiles=range(size*size).map(()=>({shape:shapes[int(shapes.length)],color:palette[int(palette.length)]}));targets=tiles.map((tile,index)=>rule.match(tile,sample)?index:-1).filter(index=>index>=0);if(targets.length>=3&&targets.length<=size*size-3)break}return{sample,rule,ruleIndex,tiles,targets:new Set(targets)}}
export function mountRuleRush(root,opts={}){
 const level=opts.level||1,size=level<8?4:level<30?5:6,phases=Math.max(1,opts.rounds||3);let phase=0,previous=-1,done=false;
 function draw(){if(done)return;const data=makePuzzle(size,level,previous),selected=new Set();previous=data.ruleIndex;
  root.innerHTML='<section class="rule-rush"><div class="db-split"><h2>Rule Rush</h2><span class="kicker">Shift '+(phase+1)+' / '+phases+'</span></div><p>Study the sample, then tap <strong>every tile</strong> that follows the rule.</p><div class="rule-rush-sample"><span class="rule-glyph" style="color:'+data.sample.color[1]+'">'+data.sample.shape+'</span><span><small>RULE '+(phase+1)+'</small><br><b>'+data.rule.name+'</b></span></div><div class="rule-rush-grid" style="--rule-size:'+size+'" role="group" aria-label="Puzzle tiles">'+data.tiles.map((tile,index)=>'<button type="button" class="rule-rush-tile" data-tile="'+index+'" aria-pressed="false" aria-label="Tile '+(index+1)+'" style="--tile-ink:'+tile.color[1]+'">'+tile.shape+'</button>').join('')+'</div><div class="db-split"><button class="pill-btn" data-help>Show hint</button><span class="small muted" id="rule-progress">0 / '+data.targets.size+' correct tiles</span></div><p class="small muted" role="status">Every solved shift changes the rule. One wrong tile restarts the run.</p></section>';
  const buttons=root.querySelectorAll('[data-tile]'),progress=root.querySelector('#rule-progress');
  buttons.forEach((button,index)=>button.onclick=()=>{if(done||selected.has(index))return;playTap();if(!data.targets.has(index)){opts.fail?.();return}selected.add(index);button.disabled=true;button.setAttribute('aria-pressed','true');progress.textContent=selected.size+' / '+data.targets.size+' correct tiles';if(selected.size===data.targets.size){if(++phase<phases){draw();return}done=true;playWin();root.querySelectorAll('button').forEach(item=>item.disabled=true);root.querySelector('[role=status]').textContent='All rules solved. Clean run!';opts.win?.({axis:'logic',solvedFirstTry:true})}});
  root.querySelector('[data-help]').onclick=()=>{playTap('hint');root.querySelector('[role=status]').textContent=data.rule.tip+' The sample is '+data.sample.color[0]+' '+data.sample.shape+'.'};
 }
 draw();return()=>{done=true};
}