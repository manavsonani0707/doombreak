const STORAGE_KEY = 'mindsip_state_v1';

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

const LEAGUES=['Seed','Trail','Grove','Canopy','Skyroot'];
const ROMAN=['I','II','III','IV','V'];
export function rankForLevel(level){
  const safe=Math.max(1,Math.min(500,Math.floor(level)||1));
  const league=Math.min(4,Math.floor((safe-1)/100));
  const division=Math.min(4,Math.floor(((safe-1)%100)/20));
  return {name:`${LEAGUES[league]} ${ROMAN[division]}`,league:LEAGUES[league],division:ROMAN[division],boss:safe%5===0,level:safe};
}
function currentSeasonId(date=new Date()){
  const startMonth=Math.floor(date.getMonth()/2)*2;
  return `${date.getFullYear()}-${String(startMonth+1).padStart(2,'0')}`;
}
function freshSeason(date=new Date()){
  return {id:currentSeasonId(date),xp:0,coins:0,trophies:0};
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
if(state.progression.season.id!==currentSeasonId())state.progression.season=freshSeason();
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
function award(task){
  const id=state.heroId;
  state.points[id]=(state.points[id]||0)+1;
  const xp=task?12:2, coins=task?5:1;
  state.progression.xp=(state.progression.xp||0)+xp;
  state.progression.coins=(state.progression.coins||0)+coins;
  state.progression.season.xp+=xp;
  state.progression.season.coins+=coins;
  if(task){
    const owners=state.daily.owners || (state.daily.owners={});
    if(!owners[task])owners[task]=id;
  }
}
let sessionOnly=false;
const listeners = new Set();
function rollDayIfNeeded(current) {
  const today=todayKey();
  if(current.progression?.season?.id!==currentSeasonId())current.progression.season=freshSeason();
  if(current.daily.date!==today){
    sync(current);
    current.daily={date:today, scrollBreaker:false,brainSpark:false,microHabit:false,completionBonus:false};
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
    state.progression.xp+=10;state.progression.coins+=10;
    state.progression.season.xp+=10;state.progression.season.coins+=10;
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
  const s=getState(),xp=Math.max(0,Number(s.progression.xp)||0);
  const level=Math.min(500,Math.floor(xp/100)+1);
  const rank=rankForLevel(level);
  return {xp,coins:s.progression.coins||0,level,maxLevel:500,rank,nextLevelXp:level>=500?0:100-(xp%100),season:{...s.progression.season},...rank};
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
  state = { ...state, habit };
  emit();
}

export function toggleMicroHabit() {
  getState();
  const nowDone = !state.daily.microHabit;
  const first=nowDone && !state.daily.owners?.microHabit;
  if(first)award('microHabit');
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

export function recordGameWin({ axis, solvedFirstTry = true, markBrainSpark = true }) {
  recordAttempt();
  award(markBrainSpark ? "brainSpark" : null);
  const nextDaily = markBrainSpark ? { ...state.daily, brainSpark: true } : { ...state.daily };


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
  emit();
}

export function recordScrollBreakerWin({ trigger = 'autopilot', minutes = 15 }) {
  getState();
  award('scrollBreaker');
  const nextDaily = { ...state.daily, scrollBreaker: true };


  const prevTrigger = state.stats.triggers[trigger] || 0;

  state = {
    ...state,

    daily: nextDaily,
    stats: {
      ...state.stats,
      totalWins: state.stats.totalWins + 1,
      scrollCravingsBeat: state.stats.scrollCravingsBeat + 1,
      minutesReclaimed: state.stats.minutesReclaimed + minutes,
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

export function getEffectiveLevel() {
  if (state.difficulty === 'chill') return 1;
  if (state.difficulty === 'balanced') return 2;
  if (state.difficulty === 'stretch') return 3;
  return Math.round(state.flowLevel);
}

