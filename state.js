import {threshold, currentSeasonId, freshSeason, journey, seasonRank, dailyPlan, MAX_XP} from './journey.js';
export const SESSION='doombreak-account-v1';
export function account() {
  try {
    const entry=JSON.parse(localStorage.getItem(SESSION));
    if(/^Pine-[a-f0-9]{10}$/.test(entry?.alias)&&/^[a-f0-9]{64}$/.test(entry.token))return entry;
  }catch{}
  return null;
}
const storageKey=alias=>'mindsip_state_v1'+(alias?':'+alias:'');
export const LOCAL_USER='doombreak-active';
export const LOCAL_LIST='doombreak-players';
export function profiles(){
  try{return JSON.parse(localStorage.getItem(LOCAL_LIST)||'[]').filter(p=>/^device-[a-f0-9]{32}$/.test(p.id)&&typeof p.name==='string')}catch{return []}
}
export function localUser(){
  try{return profiles().find(p=>p.id===localStorage.getItem(LOCAL_USER))}catch{return null}
}
export const STORAGE_KEY=storageKey(account()?.alias||localUser()?.id);

export const HABIT_PRESETS = [
  { id: 'water', title: 'Drink 1 glass of water before scrolling', sub: '20 seconds — hydrates your brain first' },
  { id: 'morning', title: 'Phone-free first 15 minutes after waking', sub: 'Start with your own thoughts, not a feed' },
  { id: 'walk', title: '10-minute walk without headphones', sub: 'Let your mind wander naturally' },
  { id: 'read', title: 'Read 2 pages of any real book', sub: 'Tiny sips build deep focus' },
  { id: 'night', title: 'Park phone away 20 min before sleep', sub: 'Give your eyes and brain quiet closure' }
];

// Per-world targets. Keep the starting plot unlocked for new players.
export function targets(id){
  const difficulty=['neutral','pixel','kite','rime','dusk','nori','cap','veil','forge','thor','crag','doom'].indexOf(id);
  return [0,1,3,6,10,15,22,30,40].map((base,i)=>base+Math.round(i*Math.max(0,difficulty)/8));
}

export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function relativeDay(key, offset) {
  const date = new Date(key+'T12:00:00');
  date.setDate(date.getDate()+offset);
  return todayKey(date);
}

export function countTasks(day) {
  return [day.scrollBreaker,day.brainSpark,day.microHabit].filter(Boolean).length;
}

// Only verified three-target dates count. Older activeDays tracked visits.
export function streaks(history, today) {
  let best=0, run=0, last=null;
  for(const key of Object.keys(history).sort()){
    if (key>today || history[key]!==3) continue;
    run=last && relativeDay(last,1)===key ? run+1 : 1;
    best=Math.max(best,run);
    last=key;
  }
  return {kindStreak:last===today || last===relativeDay(today,-1) ? run : 0, best};
}

function createInitialState() {
  const today = todayKey();
  return {
    heroId: 'neutral',
    soundEnabled: true,
    difficulty: 'auto', // 'auto' | 'chill' | 'balanced' | 'stretch'
    flowLevel: 1, // 1..3 adaptive skill gauge
    lastActiveDate: today,
    history: {}, theme: 'auto', rating: {}, tutorial: true, newPlayer:true,
    kindStreak: 0,

    habit: HABIT_PRESETS[0],
    daily: {
      date: today,
      scrollBreaker: false,
      brainSpark: false,
      microHabit: false
    },
    stats: {
      totalWins: 0,
      scrollCravingsBeat: 0,
      minutesReclaimed: 0,
      gamesPlayed: 0,
      triggers: {
        bored: 0,
        tired: 0,
        stressed: 0,
        autopilot: 0
      },
      axes: {
        pattern: 18,
        memory: 18,
        logic: 18,
        agility: 18,
        focus: 18
      }
    },
    progression:{xp:0,coins:0,season:freshSeason()},
    rankMode:'normal',
    seenLogicIds: []
  };
}

function loadRawState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    const base = createInitialState();
    return {
      ...base,
      ...parsed,
      tutorial:parsed.tutorial??false,
      newPlayer:parsed.newPlayer??!(parsed.stats?.totalWins || parsed.stats?.gamesPlayed),
      history:{...(parsed.history||{})},
      habit: { ...base.habit, ...(parsed.habit || {}) },
      daily: { ...base.daily, ...(parsed.daily || {}) },
      stats: {
        ...base.stats,
        ...(parsed.stats || {}),
        triggers: { ...base.stats.triggers, ...((parsed.stats && parsed.stats.triggers) || {}) },
        axes: { ...base.stats.axes, ...((parsed.stats && parsed.stats.axes) || {}) }
      }
    };
  } catch {
    return createInitialState();
  }
}

let state = loadRawState();
let hadStoredProgression=false;
try{hadStoredProgression=!!JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}').progression}catch{}
state.progression={xp:0,coins:0,season:freshSeason(),...(state.progression||{})};
state.progression.season={...freshSeason(),...(state.progression.season||{})};
// Give existing local saves a one-time progression based on their recorded work.
if(!hadStoredProgression){
  const recordedTasks=Object.values(state.history||{}).reduce((sum,n)=>sum+(Number(n)||0),0);
  const completedDays=Object.values(state.history||{}).filter(n=>Number(n)===3).length;
  state.progression.xp=recordedTasks*12+completedDays*10+(state.stats.gamesPlayed||0)*2;
  state.progression.coins=recordedTasks*5+(state.stats.gamesPlayed||0);
}
const path=state.progression;
// Keep earned levels from v13, which had no boss gates.
if (!Number.isInteger(path.cleared)) {
  const oldLevel=Math.min(500,1+Math.floor(path.xp/100));
  path.cleared=oldLevel;
  path.xp=Math.min(MAX_XP,Math.max(path.xp,threshold(oldLevel)));
}
path.cups ||= {};
path.past ||= [];
if(!Array.isArray(path.season.trophies))path.season.trophies=[];
function planDay(s) {
  const plan=dailyPlan(s);
  const d=s.daily;
  d.goal??=d.brainSpark?1:plan.goal;
  d.solved??=d.brainSpark?d.goal:0;
  d.pick??=plan.pick;
  if(!d.microHabit&&!d.chosen && (!s.habit.id||s.habit.id==='daily'||(s.habit.id==='water'&&!s.stats.totalWins)))s.habit=plan.habit;
}
planDay(state);
if(state.history[state.daily.date]===3)state.daily.completionBonus=true;
// Old saves only recorded a shared total. Assign it once, without copying it.
if(!state.points){
  state.points={[state.heroId]:state.stats.totalWins};
  if(state.stats.totalWins>0)state.legacyOwner=state.heroId;
}
state.daily.owners = state.daily.owners || {};
for(const task of ['scrollBreaker','brainSpark','microHabit']){
  if(state.daily[task] && !state.daily.owners[task])state.daily.owners[task]=state.heroId;
}
export const prices=Object.freeze({neutral:0,doom:0,thor:0,cap:0,kite:110,forge:175,veil:250,dusk:340,crag:460,pixel:590,rime:740,nori:950});
export const prismPrices=Object.freeze({kite:55,forge:80,veil:110,dusk:145,crag:180,pixel:220,rime:265,nori:310});
function purchases(list){
  return Object.keys(prices).filter(id=>prices[id]>0&&Array.isArray(list)&&list.includes(id));
}
path.prisms=Number.isSafeInteger(path.prisms)&&path.prisms>=0?path.prisms:100;
path.owned=purchases(path.owned);
path.coins=Number.isSafeInteger(path.coins)&&path.coins>=0?path.coins:0;
export function owned(id){return prices[id]===0||path.owned.includes(id)}
if(!owned(state.heroId))state.heroId='neutral';
export function purchase(id,key='coins'){
  const cost=key==='coins'?prices[id]:key==='prisms'?prismPrices[id]:null;
  if(!Number.isInteger(cost)||owned(id)||path[key]<cost||sessionOnly)return false;
  const updated={...state,heroId:id,progression:{...path,[key]:path[key]-cost,owned:[...path.owned,id]}};
  try{
    const stored=JSON.parse(localStorage.getItem(STORAGE_KEY));
    if((stored?.progression?.prisms??100)!==path.prisms||(stored?.progression?.coins??0)!==path.coins||stored?.progression?.owned?.includes(id))return false;
    localStorage.setItem(STORAGE_KEY,JSON.stringify(updated));
  }catch{return false}
  Object.assign(path,updated.progression);
  setHero(id);
  return true;
}
export const rewardRows={
 coins:{scrollBreaker:'Finish a reset · 5',brainSpark:'Meet your puzzle goal · 5',microHabit:'Finish your habit · 5',day:'All three daily targets · 10',games:'Win a game · 1–4',bot:'Beat a bot · 2–8',legend:'Legendary League · 12',mirror:'Mirror League · 6',bridge:'Bridge League · 7',trial:'Clear a level trial · 5',boss:'Defeat a boss · 50',cup:'Earn a milestone trophy · 10–25'},
 prisms:{trio:'Clear all three daily leagues · 3',boss:'Defeat a boss · 5',cup:'Reach 5, 15, 30 or 50 ranked wins · 8'}
};
export const ornaments={bloom:['Daisy chain','coins',45,'✿'],moons:['Moon lanterns','prisms',18,'☾'],hearts:['Heart balloons','coins',85,'♥']};
function extras(p){
 const pending={};
 for(const [key,rows] of Object.entries(rewardRows))for(const id of Object.keys(rows)){
   const tag=key+'-'+id,v=p.pending?.[tag];
   if(Number.isSafeInteger(v)&&v>0)pending[tag]=v;
 }
 const decor=Object.keys(ornaments).filter(id=>Array.isArray(p.decor)&&p.decor.includes(id));
 return {pending,decor,wear:decor.includes(p.wear)?p.wear:''};
}
Object.assign(path,extras(path));
function queue(id,n,key='coins'){id=key+'-'+id;if(n>0)path.pending[id]=(path.pending[id]||0)+n}
export function waiting(key){
 return Object.keys(rewardRows[key]).reduce((sum,id)=>sum+(path.pending[key+'-'+id]||0),0);
}
export function totalGlow(){return path.coins+waiting('coins')}
function transact(changes){
 if(sessionOnly)return false;
 try{
  const old=JSON.parse(localStorage.getItem(STORAGE_KEY))?.progression;
  if(old&&((old.prisms??100)!==path.prisms||old.coins!==path.coins||JSON.stringify(extras(old))!==JSON.stringify(extras(path))))return false;
  localStorage.setItem(STORAGE_KEY,JSON.stringify({...state,progression:{...path,...changes}}));
 }catch{return false}
 Object.assign(path,changes);emit();return true;
}
export function claim(key,id){
 if(!Object.hasOwn(rewardRows,key)||!Object.hasOwn(rewardRows[key],id))return false;
 const tag=key+'-'+id,amount=path.pending[tag];
 if(!amount)return false;
 const pending={...path.pending};delete pending[tag];
 return transact({pending,[key]:path[key]+amount});
}
export function decorate(id){
 if(!Object.hasOwn(ornaments,id))return false;
 if(path.decor.includes(id))return transact({wear:path.wear===id?'':id});
 const [,key,cost]=ornaments[id];
 return path[key]>=cost&&transact({[key]:path[key]-cost,decor:[...path.decor,id],wear:id});
}
export function friendlyCup(){
 if(!path.cups.friendly){cup('friendly','Link League Champion',0);emit()}
}

function award(task,base=1){
  const id=state.heroId;
  state.points[id]=(state.points[id]||0)+1;
  const fresh=task && !state.daily.owners?.[task];
  const xp=fresh?12:0;
  state.progression.xp=Math.min(MAX_XP,state.progression.xp+xp);
  if(fresh)queue(task,5);queue('games',base);
  state.progression.season.xp+=xp;

  if(task){
    const owners=state.daily.owners || (state.daily.owners={});
    if(!owners[task])owners[task]=id;
  }
}
let sessionOnly=false;
const listeners = new Set();
// Resolve positions against both current and rolled-over profiles, independent of login order.
export function devicePlace(season,points){
 if(!points||account()||!localUser())return null;
 let place=1;
 for(const id of profiles().map(p=>p.id)){
  const key=storageKey(id);
  if(key===STORAGE_KEY)continue;
  try{
   const p=JSON.parse(localStorage.getItem(key))?.progression;
   const rp=p?.season?.id===season?p.season.rankedPoints:p?.past?.find(item=>item.id===season)?.points;
   if(rp>points)place++;
  }catch{}
 }
 return place;
}
function rollDayIfNeeded(current) {
  const today=todayKey();
  const p=current.progression;
  if(p.season.id!==currentSeasonId()){
    p.past=[{id:p.season.id,place:devicePlace(p.season.id,p.season.rankedPoints),points:p.season.rankedPoints,wins:p.season.rankedWins},...p.past].slice(0,120);
    p.season=freshSeason();
    saveState(current);
  }
  if(current.daily.date!==today){
    sync(current);
    current.daily={date:today, scrollBreaker:false,brainSpark:false,microHabit:false,completionBonus:false};
    if(current.habit.id!=='custom')current.habit={id:'daily'};
    planDay(current);
    current.lastActiveDate=today;
    current.rating.pending=false;
    sync(current);
    saveState(current);
  }
  return current;
}
function sync(s){
  s.journal=s.journal||{};
  const d=s.daily;
  if(!s.journal[d.date]||s.history[d.date]!==3)
    s.journal[d.date]={reset:!!d.scrollBreaker,puzzle:!!d.brainSpark,habit:d.microHabit?s.habit.title:'',date:d.date};
  if(s.history[s.daily.date]!==3)s.history[s.daily.date]=countTasks(s.daily);
  Object.assign(s,streaks(s.history,s.daily.date));
}
sync(state);
rollDayIfNeeded(state);
saveState(state);
export function storageAvailable(){return !sessionOnly}
export function setPreferences(options){
  getState();
  Object.assign(state,options);
  emit();
}
export function rate(options){
  setPreferences({rating:{...state.rating,...options}});
}
export function recordAttempt(){
  getState();
  if(state.newPlayer){
    state.newPlayer=false;
    state.rating.pending=true;
    saveState(state);
  }
}

function saveState(next) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    sessionOnly=true;
  }
}

function emit() {
  rollDayIfNeeded(state);
  const wasDone=state.history[state.daily.date]===3;
  sync(state);
  if(countTasks(state.daily)===3&&!state.daily.completionBonus){
    state.daily.completionBonus=true;
    state.progression.xp=Math.min(MAX_XP,state.progression.xp+10);queue('day',10);
    state.progression.season.xp+=10;
  }
  if(!wasDone && state.kindStreak && countTasks(state.daily)===3 && !state.newPlayer && !state.rating.value && !state.rating.dismissed && state.rating.last!==state.daily.date) state.rating.pending=true;
  saveState(state);
  listeners.forEach((fn) => fn(state));
}

export function getState() {
  state = rollDayIfNeeded(state);
  return state;
}

export function getProgression(){
  const p=getState().progression;
  return {...journey(p),coins:p.coins,prisms:p.prisms,rank:seasonRank(p.season.rankedPoints),season:{...p.season}};
}

function cup(key,title,coins,prisms=0){
  const p=state.progression;
  if(p.cups[key])return;
  p.cups[key]={title,date:todayKey()};
  const group=key.startsWith('boss')?'boss':'cup';
  queue(group,coins);queue(group,prisms,'prisms');
}
function ranked(points){
  const season=state.progression.season;
  season.rankedWins++;
  season.rankedPoints+=points;
  for(const [n,title] of [[1,'First Spark'],[5,'Steady Mind'],[15,'Pattern Keeper'],[30,'Focus Vanguard'],[50,'Skyroot Champion']]){
    if(season.rankedWins===n){
      season.trophies.push(title);
      cup(season.id+'-'+n,title,10,n>=5?8:0);
    }
  }
}
export function passLevel(level) {
  const p=getProgression();
  if(!p.ready||level!==p.level+1)return false;
  state.progression.cleared=level;
  if(p.bossReady)cup('boss'+level,'Guardian '+level,50,5);
  else queue('trial',5);
  emit();
  return true;
}
export const eventPay={legend:12,mirror:6,bridge:7};
export function eventVictory(id){
  const s=getState();
  if(!Object.hasOwn(eventPay,id)||s.daily.events?.[id])return 0;
  s.daily.events={...s.daily.events,[id]:true};
  queue(id,eventPay[id]);
  if(Object.keys(eventPay).every(k=>s.daily.events[k]))queue('trio',3,'prisms');
  cup('event-'+id,{legend:'Legendary Hourglass',mirror:'Mirror Medal',bridge:'Bridge Builder'}[id],0);
  emit();
  return eventPay[id];
}
export function botPay(difficulty,mode){
  return (mode==='ranked'?4:2)+difficulty*(mode==='ranked'?2:1);
}
export function botVictory(difficulty,mode,seasonId){
  const p=getState().progression;
  p.botWins=(p.botWins||0)+1;
  cup('bot'+difficulty,['Brook Cup','Ridge Cup','Summit Cup'][difficulty],10);
  const rated=mode==='ranked'&&p.season.id===seasonId;
  const base=botPay(difficulty,rated?'ranked':'normal');
  queue('bot',base);
  if(rated)ranked(10+difficulty*5);
  emit();
  return base;
}
export function setMode(mode){
  setPreferences({rankMode:mode==='ranked'?'ranked':'normal'});
}
export function challengeLevel(mode='normal'){
  const s=getState();
  const floor=1+Math.floor((journey(s.progression).level-1)/50);
  if(mode==='ranked')return Math.min(12,Math.max(4,floor+2)+Math.floor(s.progression.season.rankedWins/10));
  if(s.difficulty==='chill')return 1;
  if(s.difficulty==='stretch')return Math.max(3,floor+2);
  if(s.difficulty==='balanced')return Math.max(2,floor);
  return Math.max(floor,Math.round(s.flowLevel));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function toggleSound() {
  state = { ...state, soundEnabled: !state.soundEnabled };
  emit();
  return state.soundEnabled;
}

export function setHero(heroId) {
  if(!owned(heroId))return;
  state = { ...state, heroId };
  emit();
}

export function setDifficulty(mode) {
  state = { ...state, difficulty: mode };
  emit();
}

export function setCustomHabit(habit) {
  getState();
  if(state.daily.microHabit) return;
  state = { ...state, habit, daily:{...state.daily,chosen:true} };
  emit();
}

export function toggleMicroHabit() {
  getState();
  const nowDone = !state.daily.microHabit;
  const first=nowDone && !state.daily.owners?.microHabit;
  if(first)award('microHabit',0);
  const nextDaily = { ...state.daily, microHabit: nowDone };


  const deltaWins = first ? 1 : 0;
  const nextWins = Math.max(0, state.stats.totalWins + deltaWins);
  const nextFocus = Math.min(100, Math.max(10, state.stats.axes.focus + (first ? 3 : 0)));

  state = {
    ...state,

    daily: nextDaily,
    stats: {
      ...state.stats,
      totalWins: nextWins,
      axes: {
        ...state.stats.axes,
        focus: nextFocus
      }
    }
  };
  emit();
  return nowDone;
}

export function recordGameWin({ axis, solvedFirstTry = true, markBrainSpark = true, mode='normal', seasonId, game }) {
  recordAttempt();
  const day=state.daily;
  const solved=markBrainSpark ? Math.min(day.goal,day.solved+1) : day.solved;
  const cleared=solved>=day.goal;
  const rated=mode==='ranked'&&seasonId===state.progression.season.id;
  const base=rated?(solvedFirstTry?4:2):1;
  const before=totalGlow();
  award(markBrainSpark && cleared ? 'brainSpark' : null,base);
  const nextDaily={...day,solved,brainSpark:cleared};
  if(game){
    state.played ||= {};
    state.played[game]=(state.played[game]||0)+1;
    if(Object.keys(state.played).length>=20)cup('explorer','Arcade Explorer',25);
    if(Object.keys(state.played).length>=25)cup('all25','Island Pathfinder',25);
  }


  const gain = solvedFirstTry ? 4 : 2;
  const prevAxis = state.stats.axes[axis] ?? 18;
  const nextAxes = {
    ...state.stats.axes,
    [axis]: Math.min(100, prevAxis + gain),
    focus: Math.min(100, state.stats.axes.focus + 1)
  };

  let nextFlow = state.flowLevel;
  if (solvedFirstTry && state.flowLevel < 3) {
    nextFlow = Math.min(3, +(state.flowLevel + 0.35).toFixed(2));
  } else if (!solvedFirstTry && state.flowLevel > 1) {
    nextFlow = Math.max(1, +(state.flowLevel - 0.2).toFixed(2));
  }

  state = {
    ...state,

    flowLevel: nextFlow,
    daily: nextDaily,
    stats: {
      ...state.stats,
      totalWins: state.stats.totalWins + 1,
      gamesPlayed: state.stats.gamesPlayed + 1,
      axes: nextAxes
    }
  };
  if(rated)ranked(solvedFirstTry?20:10);
  emit();
  return {base,bonus:totalGlow()-before-base};
}

export function recordScrollBreakerWin({ trigger = 'autopilot', seconds = 0 }) {
  getState();
  award('scrollBreaker',state.daily.owners?.scrollBreaker?1:0);
  const nextDaily = { ...state.daily, scrollBreaker: true };


  const prevTrigger = state.stats.triggers[trigger] || 0;

  state = {
    ...state,

    daily: nextDaily,
    stats: {
      ...state.stats,
      totalWins: state.stats.totalWins + 1,
      scrollCravingsBeat: state.stats.scrollCravingsBeat + 1,
      resetSeconds:(state.stats.resetSeconds||0)+Math.max(0,Math.floor(seconds)),
      triggers: {
        ...state.stats.triggers,
        [trigger]: prevTrigger + 1
      },
      axes: {
        ...state.stats.axes,
        focus: Math.min(100, state.stats.axes.focus + 4)
      }
    }
  };
  emit();
}

export function markLogicSeen(id) {
  if (state.seenLogicIds.includes(id)) return;
  const trimmed = [...state.seenLogicIds, id].slice(-18);
  state = { ...state, seenLogicIds: trimmed };
  emit();
}

export function getEffectiveLevel(){return challengeLevel()}

// Restore only fields the game uses. Never load executable markup, account keys or session flags.
export function cleanSave(s,cloud=false) {
  const base=createInitialState();
  const n=(v,max=1e9,min=0)=>Math.max(min,Math.min(max,Math.trunc(Number(v)||0)));
  const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d));
  const str=(v,max=100)=>typeof v==='string'?v.replace(/[<>"&\u0000-\u001f]/g,'').slice(0,max):'';
  const ids=['neutral','pixel','kite','rime','dusk','nori','cap','veil','forge','thor','crag','doom'];
  const map=(o,valid,fn,limit=6000)=>Object.fromEntries(Object.entries(o||{}).filter(([k,v])=>valid(k)&&v!=null).slice(-limit).map(([k,v])=>[k,fn(v,k)]));
  function numbers(template,source){
    return Object.fromEntries(Object.entries(template).map(([k,v])=>[k,n(source?.[k]??v)]));
  }
  const p=s?.progression,d=s?.daily;
  if(!p||!validDate(d?.date)||!s.stats||!s.history||!Number.isInteger(p.cleared)||p.cleared<1||p.cleared>500||!Number.isInteger(p.xp)||p.xp<threshold(p.cleared)||p.xp>MAX_XP)throw Error('Choose a DoomBreak backup from release 14 or later.');
  const season=id=>typeof id==='string'&&/^\d{4}-(01|03|05|07|09|11)$/.test(id);
  const safeId=k=>/^[a-zA-Z0-9-]{1,45}$/.test(k)&&!(k in Object.prototype);
  const current=season(p.season?.id)?p.season:freshSeason();
  base.progression={...extras(p),owned:purchases(p.owned),xp:p.xp,cleared:p.cleared,coins:n(p.coins),prisms:p.prisms==null?100:n(p.prisms),botWins:n(p.botWins),
    season:{id:current.id,xp:n(current.xp),rankedPoints:n(current.rankedPoints),rankedWins:n(current.rankedWins),trophies:Array.isArray(current.trophies)?current.trophies.slice(0,10).map(v=>str(v)):[]},
    cups:map(p.cups,safeId,v=>({date:validDate(v.date)?v.date:'',title:str(v.title)}),1000),
    past:Array.isArray(p.past)?p.past.filter(v=>season(v?.id)).slice(0,120).map(v=>({id:v.id,place:n(v.place)||null,points:n(v.points),wins:n(v.wins)})):[]};
  base.heroId=ids.includes(s.heroId)?s.heroId:'neutral';
  base.points=map(s.points,k=>ids.includes(k),v=>n(v));
  base.played=map(s.played,safeId,v=>n(v),25);
  base.history=map(s.history,validDate,v=>n(v,3));
  base.journal=map(s.journal,validDate,(v,date)=>({date,reset:!!v.reset,puzzle:!!v.puzzle,habit:cloud?(v.habit?'Habit completed':''):str(v.habit)}));
  base.daily={events:map(d.events,k=>Object.hasOwn(eventPay,k),v=>v===true),date:d.date,scrollBreaker:!!d.scrollBreaker,brainSpark:!!d.brainSpark,microHabit:!!d.microHabit,goal:n(d.goal,4,1),solved:n(d.solved,4),pick:n(d.pick,24),chosen:!!d.chosen,completionBonus:!!d.completionBonus,
    owners:map(d.owners,k=>['scrollBreaker','brainSpark','microHabit'].includes(k),v=>ids.includes(v)?v:base.heroId)};
  base.habit=cloud&&s.habit?.id==='custom'?{id:'daily',title:'Choose a personal habit using Swap',sub:'Your custom habit stays on your device'}:
    {id:str(s.habit?.id,20),title:str(s.habit?.title),sub:str(s.habit?.sub)};
  base.stats={...numbers({gamesPlayed:0,totalWins:0,minutesReclaimed:0,resetSeconds:0,scrollCravingsBeat:0},s.stats),
    axes:numbers(base.stats.axes,s.stats.axes),triggers:numbers(base.stats.triggers,cloud?{}:s.stats.triggers)};
  if(['auto','chill','balanced','stretch'].includes(s.difficulty))base.difficulty=s.difficulty;
  if(['auto','light','dark','ocean','cosmic','nature','world'].includes(s.theme))base.theme=s.theme;
  base.soundEnabled=!!s.soundEnabled;
  base.rankMode=s.rankMode==='ranked'?'ranked':'normal';
  base.flowLevel=Math.max(1,Math.min(3,Number(s.flowLevel)||1));
  base.newPlayer=false;
  base.tutorial=false;
  return base;
}

export function restoreSave(save,alias=account()?.alias||localUser()?.id){
  localStorage.setItem(storageKey(alias),JSON.stringify(cleanSave(save)));
}
