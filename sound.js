import { getState, countTasks } from './state.js';

// Small instrument models. Each partial has its own pitch, weight and decay.
const voices = {
  wing:[[1,1,.86],[2,.22,.38],[3,.09,.32]],
  anvil:[[1,.63,1],[2.76,.45,.86],[4.07,.21,.43],[5.51,.16,.48]],
  ghost:[[1,.7,1],[1.012,.5,.8],[1.50,.28,.9]],
  water:[[1,1,.74],[2,.22,.37]],
  rock:[[1,1,.9],[1.43,.52,.49],[2.81,.34,.4]],
  arcade:[[1,.8,1],[3,.27,.89],[5,.16,.8],[7,.1,.6]],
  owl:[[1,.96,1],[2,.12,.74],[3,.04,.48]],
  wood: [[1,1,1],[2.73,.34,.52],[5.1,.12,.24]],
  string: [[1,1,1],[2.003,.4,.68],[3.01,.24,.4],[4.02,.1,.3]],
  bell: [[1,1,1],[2.01,.21,.75],[2.72,.23,.47],[4.08,.13,.27]],
  bronze: [[1,.85,1],[1.49,.45,.72],[2.37,.34,.67],[3.59,.18,.43],[5.18,.12,.3]],
  drum: [[1,1,1],[1.59,.45,.65],[2.14,.26,.3]],
  air: [[1,.9,1],[1.006,.35,.84],[2,.13,.59]]
};
// Instrument, root frequency and notes [semitones, onset, duration, strength].
const characters = {
  kite:['wing',415,[[0,0,.24],[7,.07,.19],[14,.18,.32,.7],[12,.29,.3,.6]]],
  forge:['anvil',220,[[12,0,.19],[7,.11,.26],[0,.26,.51]]],
  veil:['ghost',466,[[0,0,.51],[3,.11,.56],[10,.27,.53,.7]]],
  dusk:['water',330,[[7,0,.15],[3,.12,.22],[0,.23,.33]]],
  crag:['rock',110,[[0,0,.32],[7,.18,.23],[0,.31,.57]]],
  pixel:['arcade',587,[[0,0,.13],[12,.065,.12],[7,.133,.16],[16,.22,.22,.48]]],
  rime:['owl',355,[[0,0,.53],[3,.42,.31],[0,.62,.59]]],
  neutral:['wood',523,[[0,0,.21],[7,.103,.25,.8],[12,.24,.34,.6]]],
  doom:['bronze',147,[[0,0,.67],[7,.153,.53,.72]]],
  thor:['drum',131,[[0,0,.4],[0,.108,.26,.45],[12,.21,.45,.85]]],
  cap:['string',294,[[0,0,.25],[5,.132,.19,.78],[9,.21,.41]]],
  nori:['bell',659,[[7,0,.24,.72],[0,.085,.25,.67],[12,.205,.48,.6]]]
};
const accents = {
  tap:['wood',415,[[0,0,.074,.44]]],
  habit:['wood',440,[[0,0,.18],[12,.087,.3,.72]]],
  reset:['air',330,[[0,0,.78],[7,.135,.85,.65]]],
  breathe:['air',392,[[0,0,.96,.65],[-5,.28,1,.58]]],
  miss:['wood',349,[[0,0,.13,.54],[-4,.09,.18,.45]]],
  pattern:['wood',494,[[0,0,.17],[4,.09,.2]]],
  echo:['bell',523,[[0,0,.33,.65],[0,.125,.31,.3]]],
  logic:['string',392,[[0,0,.2],[7,.075,.24,.67]]],
  number:['wood',330,[[0,0,.14],[5,.065,.14],[9,.13,.18,.6]]],
  hint:['bell',784,[[0,0,.37,.53]]]
};

let ctx;
const buffers = new Map();
const playing = new Set();

function render([instrument,root,notes]) {
  const rate = 24000;
  const length = Math.ceil(rate*Math.max(...notes.map(([,start,d])=>start+d)));
  const buffer = ctx.createBuffer(1,length,rate);
  const samples = buffer.getChannelData(0);
  const soft = ['air','owl','ghost'].includes(instrument);
  const drum = instrument==='drum';
  let noise = 0;
  for (const [pitch,offset,duration,weight=1] of notes) {
    const hz = root * 2**(pitch/12);
    const attack = soft ? .09 : .0025;
    const start = Math.round(offset*rate);
    for(let i=0; i<duration*rate && start+i<length; i++){
      const t=i/rate;
      // A drum skin drops in pitch just after a strike.
      let clock=t;
      switch(instrument){
        case 'wing':clock+=.0009*Math.sin(96*t);break;
        case 'ghost':clock+=.19*t*t;break;
        case 'owl':clock+=.003*Math.sin(17*t);break;
        case 'water':clock+=.55*t*t/duration;break;
        case 'drum':clock+=.014*(1-Math.exp(-65*t));break;
        case 'rock':clock+=.045*(1-Math.exp(-28*t));break;
      }
      const phase=2*Math.PI*hz*clock;
      noise=.82*noise+.18*(Math.random()*2-1);
      let value=noise*(soft ? .24:drum ? .8:.36)*Math.exp(-t*(soft?4:drum?12:145));
      if(instrument==='rock')value+=noise*Math.exp(-9*t)*1.7;
      if(instrument==='anvil')value+=noise*Math.exp(-80*t)*1.9;
      for(const [ratio,level,decay] of voices[instrument]){
        value+=level*Math.sin(phase*ratio)*Math.exp(-5*t/(duration*decay));
      }
      const fade=Math.min(1,t/attack,Math.max(0,(duration-t)/.012));
      samples[start+i]+=value*fade*weight*(soft ? .24:drum ? .157:.115);
    }
  }
  return buffer;
}

function fadeOut(source) {
  const now=ctx.currentTime;
  source.volume.gain.setTargetAtTime(0,now,.006);
  source.stop(now+.035);
  playing.delete(source);
}

function play(key,score,group='effect') {
  if(!getState().soundEnabled || document.hidden || !score) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if(!Audio) return;
  try {
    if(!ctx)ctx=new Audio();
    if(ctx.state!=='running') ctx.resume().catch(()=>{});
    if(!buffers.has(key)) buffers.set(key,render(score));
    for(const old of playing) if(old.group===group) fadeOut(old);
    const source=ctx.createBufferSource();
    source.buffer=buffers.get(key);
    source.group=group;
    source.volume=ctx.createGain();
    source.connect(source.volume);
    source.volume.connect(ctx.destination);
    source.onended=()=>{
      playing.delete(source);
      source.disconnect();
      source.volume.disconnect();
    };
    playing.add(source);
    source.start();
  } catch { /* Audio restrictions should never block a round. */ }
}

export function playTap(action='tap',value) {
  if(!getState().soundEnabled) {
    for(const source of playing) fadeOut(source);
    return;
  }
  if(action==='hero') return play(value,characters[value]);
  if(action==='rating') return play('rating'+value,['bell',330*2**(value/8),[[0,0,.32,.68]]]);
  play(action,accents[action] || accents.tap);
}
export function playTile(index=0) {
  const step=index%16;
  play('tile'+step,['wood',196*2**([0,2,4,7,9,12,14,16,19,21,24,26,28,31,33,36][step]/12),[[0,0,.215,.79]]],'tile');
}
export function playWin(action='puzzle') {
  const s=getState();
  const [instrument,root]=characters[s.heroId] || characters.neutral;
  if(action==='complete'){
    play('complete'+s.heroId,[instrument,root,[[0,0,.34],[4,.115,.31,.8],[7,.24,.34,.86],[12,.42,.7,.85]]]);
  } else if(action!=='puzzle') playTap(action);
  else if(!s.daily.brainSpark && countTasks(s.daily)===2) playWin('complete');
  else play('win'+s.heroId,[instrument,root,[[0,0,.25],[7,.105,.31,.84],[9,.22,.39,.78]]]);
}
export function playGentleNudge(){playTap('miss')}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) for(const source of playing) fadeOut(source);
});
