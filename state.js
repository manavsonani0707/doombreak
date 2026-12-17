const STORAGE_KEY = 'mindsip_state_v1';

export const HABIT_PRESETS = [
  { id: 'water', title: 'Drink 1 glass of water before scrolling', sub: '20 seconds — hydrates your brain first' },
  { id: 'morning', title: 'Phone-free first 15 minutes after waking', sub: 'Start with your own thoughts, not a feed' },
  { id: 'walk', title: '10-minute walk without headphones', sub: 'Let your mind wander naturally' },
  { id: 'read', title: 'Read 2 pages of any real book', sub: 'Tiny sips build deep focus' },
  { id: 'night', title: 'Park phone away 20 min before sleep', sub: 'Give your eyes and brain quiet closure' }
];

export const GARDEN_ITEMS = [
  { id: 'stones', name: 'Obsidian Base', unlocksAt: 0, note: 'Headquarters online—your anti-doomscroll timeline begins.' },
  { id: 'sprout', name: 'Storm Spark', unlocksAt: 1, note: 'Unlocked on your first tiny win! Lightning focus activated.' },
  { id: 'moss', name: 'Emerald Shield', unlocksAt: 3, note: '3 wins — blocks mindless 5-hour feed traps.' },
  { id: 'tea', name: 'Energy Core', unlocksAt: 6, note: '6 wins — pure focus fuel without social media brainrot.' },
  { id: 'bamboo', name: 'Thunder Hammer', unlocksAt: 10, note: '10 wins — OG Thunder approved mental sharpness.' },
  { id: 'lotus', name: 'Cosmic Portal', unlocksAt: 15, note: '15 wins — stepping out of the algorithm matrix.' },
  { id: 'lantern', name: 'Doomsday Beacon', unlocksAt: 22, note: '22 wins — guards your late-night sleep schedule.' },
  { id: 'bonsai', name: 'Star-Shield Crest', unlocksAt: 30, note: '30 wins — unbreakable real-world habit streak.' },
  { id: 'sunbeam', name: 'Multiverse Crown', unlocksAt: 40, note: '40 wins — total main-character control of your attention.' }
];

export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function dayDiff(prevKey, currKey) {
  if (!prevKey) return 0;
  const a = new Date(`${prevKey}T00:00:00`);
  const b = new Date(`${currKey}T00:00:00`);
  return Math.round((b - a) / 86400000);
}

function createInitialState() {
  const today = todayKey();
  return {
    heroId: 'doom',
    soundEnabled: true,
    difficulty: 'auto', // 'auto' | 'chill' | 'balanced' | 'stretch'
    flowLevel: 1, // 1..3 adaptive skill gauge
    lastActiveDate: today,
    activeDays: [today],
    kindStreak: 0,
    restPasses: 1,
    streakNotice: '',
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

let state = rollDayIfNeeded(loadRawState());
const listeners = new Set();

function rollDayIfNeeded(current) {
  const today = todayKey();
  if (current.daily.date === today) {
    return current;
  }

  const diff = dayDiff(current.daily.date, today);
  const hadAnyYesterday =
    current.daily.scrollBreaker || current.daily.brainSpark || current.daily.microHabit;

  let kindStreak = current.kindStreak || 0;
  let restPasses = current.restPasses ?? 1;
  let streakNotice = '';

  if (diff === 1) {
    if (!hadAnyYesterday) {
      if (kindStreak > 0 && restPasses > 0) {
        restPasses -= 1;
        streakNotice = 'Nori used a Rest Day Pass to keep your rhythm safe. Zero guilt!';
      } else {
        kindStreak = 0;
      }
    }
  } else if (diff === 2 && kindStreak > 0 && restPasses > 0 && hadAnyYesterday) {
    restPasses -= 1;
    streakNotice = 'Nori protected your streak with a Rest Day Pass while you were away.';
  } else if (diff > 1) {
    if (kindStreak > 0) {
      streakNotice = 'Welcome back from the wild internet! Your Mind Garden kept every single leaf.';
    }
    kindStreak = 0;
  }

  const next = {
    ...current,
    lastActiveDate: today,
    kindStreak,
    restPasses,
    streakNotice,
    daily: {
      date: today,
      scrollBreaker: false,
      brainSpark: false,
      microHabit: false
    }
  };
  saveState(next);
  return next;
}

function saveState(next) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

function emit() {
  saveState(state);
  listeners.forEach((fn) => fn(state));
}

export function getState() {
  state = rollDayIfNeeded(state);
  return state;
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

export function clearStreakNotice() {
  if (!state.streakNotice) return;
  state = { ...state, streakNotice: '' };
  emit();
}

export function setCustomHabit(habit) {
  state = { ...state, habit };
  emit();
}

function registerDailyCompletion(nextDaily) {
  const today = todayKey();
  const prevAny = state.daily.scrollBreaker || state.daily.brainSpark || state.daily.microHabit;
  const nowAny = nextDaily.scrollBreaker || nextDaily.brainSpark || nextDaily.microHabit;

  const activeDays = state.activeDays.includes(today)
    ? state.activeDays
    : [...state.activeDays, today];

  let kindStreak = state.kindStreak;
  let restPasses = state.restPasses;

  if (!prevAny && nowAny) {
    kindStreak += 1;
    if (kindStreak % 7 === 0 && restPasses < 2) {
      restPasses += 1;
    }
  }

  return { activeDays, kindStreak, restPasses };
}

export function toggleMicroHabit() {
  const nowDone = !state.daily.microHabit;
  const nextDaily = { ...state.daily, microHabit: nowDone };
  const streakUpdates = registerDailyCompletion(nextDaily);

  const deltaWins = nowDone ? 1 : -1;
  const nextWins = Math.max(0, state.stats.totalWins + deltaWins);
  const nextFocus = Math.min(100, Math.max(10, state.stats.axes.focus + (nowDone ? 3 : -2)));

  state = {
    ...state,
    ...streakUpdates,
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
  const nextDaily = markBrainSpark ? { ...state.daily, brainSpark: true } : { ...state.daily };
  const streakUpdates = registerDailyCompletion(nextDaily);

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
    ...streakUpdates,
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
  const nextDaily = { ...state.daily, scrollBreaker: true, brainSpark: true };
  const streakUpdates = registerDailyCompletion(nextDaily);

  const prevTrigger = state.stats.triggers[trigger] || 0;

  state = {
    ...state,
    ...streakUpdates,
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

export function getUnlockedGardenItems() {
  return GARDEN_ITEMS.filter((item) => state.stats.totalWins >= item.unlocksAt);
}
