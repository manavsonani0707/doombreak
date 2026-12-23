import { getState } from './state.js';

export const SQUAD_HEROES = [
  { id: 'neutral', name: 'Pip the Sprout', role: 'Quiet Garden' },
  { id: 'doom', name: 'Victor Doom-Break', role: 'Emerald Strategist' },
  { id: 'thor', name: 'OG Thunder Bro', role: 'Storm-Hammer Hero' },
  { id: 'cap', name: 'Nomad Shield', role: 'Focus Tactician' },
  { id: 'nori', name: 'Nori Prime', role: 'Cyber Sprout' }
];

const LINES={
 win:['Nice work. You solved it!', 'That’s one more win for your world.', 'You found the pattern!'],
 miss:['Take another look.', 'No rush. Try a different answer.'],
 intercept:['Choose what brought you here. Solve a puzzle, then pause for a moment.','Pick a trigger and try one game. Finish with a short break.']
};
export function pickLine(category) {
  const pool = LINES[category] || LINES.win;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function getTimePeriod() {
  const hr = new Date().getHours();
  if (hr < 12) return 'morning';
  if (hr < 18) return 'afternoon';
  return 'evening';
}

export function getActiveHero() {
  const id = getState().heroId || 'doom';
  return SQUAD_HEROES.find((h) => h.id === id) || SQUAD_HEROES[0];
}

export function renderHeroSvg(heroId = null, mood = 'happy', size = 60) {
  const id = heroId || getState().heroId || 'doom';

  if(id==='neutral')return `<svg width="${size}" height="${size}" viewBox="0 0 64 64"><path d="M32 56V33Q5 36 6 9Q34 8 32 33Q32 7 58 6Q60 34 32 33" fill="#65c895" stroke="#33866c" stroke-width="3"/><ellipse cx="32" cy="56" rx="20" ry="4" fill="#33866c" opacity=".3"/><rect x="14" y="30" width="36" height="26" rx="12" fill="#ffbd77"/><path d="M24 40v3m16-3v3m-12 3q4 5 8 0" stroke="#493124" stroke-width="2.6" stroke-linecap="round" fill="none"/></svg>`;
  if (id === 'thor') {
    const eyeGlow = mood === 'cheering' ? '#7DD3FC' : '#38BDF8';
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
        <!-- Winged OG Thunder Helm -->
        <path d="M12 22 L4 11 L17 16 Z" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M52 22 L60 11 L47 16 Z" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M16 26 C16 14 48 14 48 26 Z" fill="#CBD5E1" stroke="#64748B" stroke-width="2"/>
        <!-- Face -->
        <circle cx="32" cy="34" r="15" fill="#F6D5B8"/>
        <!-- Golden OG Beard -->
        <path d="M18 35 Q32 54 46 35 L43 45 Q32 55 21 45 Z" fill="#FBBF24" stroke="#D97706" stroke-width="1.5"/>
        <!-- Electric Eyes -->
        <circle cx="26" cy="31" r="2.8" fill="${eyeGlow}"/>
        <circle cx="38" cy="31" r="2.8" fill="${eyeGlow}"/>
        <!-- Lightning spark -->
        <path d="M50 38 L45 45 L49 45 L44 54 L53 43 L49 43 Z" fill="#38BDF8"/>
      </svg>
    `;
  }

  if (id === 'cap') {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
        <!-- Shield behind -->
        <circle cx="45" cy="43" r="13" fill="#EF4444" stroke="#E2E8F0" stroke-width="2"/>
        <circle cx="45" cy="43" r="8" fill="#1D4ED8" stroke="#E2E8F0" stroke-width="1.5"/>
        <polygon points="45,38 46.5,41.5 50,41.8 47.2,44 48.2,47.5 45,45.5 41.8,47.5 42.8,44 40,41.8 43.5,41.5" fill="#FFFFFF"/>
        <!-- Cowl -->
        <circle cx="30" cy="33" r="18" fill="#1E3A8A" stroke="#60A5FA" stroke-width="2"/>
        <path d="M20 35 Q30 48 40 35 L38 44 Q30 50 22 44 Z" fill="#F6D5B8"/>
        <!-- Crest A -->
        <path d="M27 23 L30 16 L33 23 M28 21 L32 21" stroke="#F8FAFC" stroke-width="2" stroke-linecap="round" fill="none"/>
        <!-- Eyes & smirk -->
        <circle cx="25" cy="31" r="2.4" fill="#F8FAFC"/>
        <circle cx="35" cy="31" r="2.4" fill="#F8FAFC"/>
        <path d="M26 40 Q30 44 35 39" fill="none" stroke="#1E293B" stroke-width="2.2" stroke-linecap="round"/>
      </svg>
    `;
  }

  if (id === 'nori') {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 13 C32 6, 42 4, 43 11 C40 14, 34 15, 32 13 Z" fill="#2EE59D"/>
        <path d="M32 16 L32 10" stroke="#5EF2B8" stroke-width="2.2" stroke-linecap="round"/>
        <ellipse cx="32" cy="36" rx="21" ry="19" fill="#132A24" stroke="#2EE59D" stroke-width="2.4"/>
        <rect x="19" y="26" width="26" height="9" rx="4.5" fill="#0B0E14" stroke="#38BDF8" stroke-width="1.6"/>
        <circle cx="26" cy="30.5" r="2.4" fill="#2EE59D"/>
        <circle cx="38" cy="30.5" r="2.4" fill="#2EE59D"/>
        <path d="M26 41 Q32 45 38 40" fill="none" stroke="#5EF2B8" stroke-width="2.4" stroke-linecap="round"/>
      </svg>
    `;
  }

  // Default: Victor Doom-Break (Emerald Hooded Strategist)
  const glow = mood === 'cheering' ? '#5EF2B8' : '#2EE59D';
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
      <!-- Emerald Doomsday Hood -->
      <path d="M12 48 C10 22, 18 10, 32 10 C46 10, 54 22, 52 48 Q32 56 12 48 Z" fill="#115E46" stroke="#2EE59D" stroke-width="2.2"/>
      <!-- Inner Shadow -->
      <ellipse cx="32" cy="34" rx="14" ry="16" fill="#090D12"/>
      <!-- Brushed Steel Mask -->
      <path d="M20 26 Q32 21 44 26 L42 42 Q32 49 22 42 Z" fill="#CBD5E1" stroke="#64748B" stroke-width="1.8"/>
      <line x1="32" y1="23" x2="32" y2="45" stroke="#94A3B8" stroke-width="1.2"/>
      <!-- Glowing Doom-Emerald Visor Eyes -->
      <path d="M23 31 L29 32 L24 34 Z" fill="${glow}"/>
      <path d="M41 31 L35 32 L40 34 Z" fill="${glow}"/>
      <!-- Mask Mouth Grate -->
      <line x1="27" y1="40" x2="37" y2="40" stroke="#475569" stroke-width="2" stroke-linecap="round"/>
      <!-- Cosmic Rune Spark -->
      <circle cx="50" cy="18" r="4" fill="#2EE59D" opacity="0.85"/>
    </svg>
  `;
}

export function renderNoriSvg(mood = 'happy', size = 56) {
  return renderHeroSvg(null, mood, size);
}
