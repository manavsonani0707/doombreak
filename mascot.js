import { getState } from './state.js';

export const SQUAD_HEROES = [
  { id: 'neutral', name: 'Pip the Sprout', role: 'Quiet Garden' },
  { id: 'doom', name: 'Victor Doom-Break', role: 'Emerald Strategist' },
  { id: 'thor', name: 'OG Thunder Bro', role: 'Storm-Hammer Hero' },
  { id: 'cap', name: 'Nomad Shield', role: 'Focus Tactician' },
  { id: 'kite', name: 'Kite Weaver', role: 'Companion' },
  { id: 'forge', name: 'Forge Unit', role: 'Companion' },
  { id: 'veil', name: 'Veil Wisp', role: 'Companion' },
  { id: 'dusk', name: 'Dusk Fox', role: 'Companion' },
  { id: 'crag', name: 'Crag Keeper', role: 'Companion' },
  { id: 'pixel', name: 'Pixel Mouse', role: 'Companion' },
  { id: 'rime', name: 'Rime Owl', role: 'Companion' },
  { id: 'nori', name: 'Nori Prime', role: 'Cyber Sprout' }
];

// Companion portraits are drawn on a 64-unit canvas.
const portraits = {
  kite: '<path fill="#eb607c" d="M31 38Q3 45 7 9Q29 14 31 38M33 38Q61 45 57 9Q35 14 33 38"/><path fill="#ffd3ac" d="M11 18L26 31L14 28M53 18L38 31L50 28"/><path fill="#bb3862" d="M31 36Q-4 36 14 55ZM33 36Q68 36 50 55Z"/><path d="M32 29Q18 8 27 6M32 29Q46 8 37 6" fill="none" stroke="#532c58" stroke-width="3"/>',
  forge: '<path fill="#dc7339" d="M7 48V23L22 13V6H42V13L57 23V48L45 57H19Z"/><path fill="#ffd976" d="M12 27L32 14L52 27ZM20 54H44V58H20Z"/><rect x="28" y="18" width="8" height="7" fill="white"/><path fill="#783f48" d="M3 28H10V46H3ZM54 28H61V46H54Z"/>',
  veil: '<path fill="#bc90ff" d="M5 24L18 21L12 8Q32 14 32 33Q32 14 52 8L46 21L59 24Q43 43 58 53Q38 62 32 53Q26 62 6 53Q21 43 5 24Z"/><path fill="#f9d7ff" d="M32 6L39 17L32 25L25 17Z"/>',
  dusk: '<path fill="#518bba" d="M8 35L3 9L22 18Q32 13 42 18L61 9L56 35L61 46L32 60L3 46Z"/><path fill="#acf0ec" d="M10 18L20 24L12 27ZM54 18L44 24L52 27ZM8 43L32 49L56 43L32 57Z"/>',
  crag: '<path fill="#77884c" d="M2 40L7 24L18 20L23 9L40 6L46 20L57 24L62 40L53 55L16 58Z"/><path fill="#ccdc79" d="M7 24L18 20L13 38ZM23 9L40 6L46 20L29 24ZM46 20L57 24L50 38Z"/><path fill="#465848" d="M14 48L26 55L17 57ZM48 47L54 51L42 55Z"/>',
  pixel: '<circle cx="15" cy="26" r="13" fill="#ffcd71"/><circle cx="49" cy="26" r="13" fill="#ffcd71"/><path fill="#ff8b94" d="M14 27Q32 10 50 27L54 45Q32 65 10 45Z"/><path d="M32 23V10" stroke="#8b4572" stroke-width="3"/><circle cx="32" cy="8" r="5" fill="#ffb655"/>',
  rime: '<path fill="#91dce6" d="M7 8L23 19Q32 16 41 19L57 8L54 31Q64 60 32 60Q0 60 10 31Z"/><path fill="#f7ffff" d="M5 5L32 23L59 5L51 30Q59 48 32 57Q5 48 13 30Z"/><path fill="#ffb844" d="M26 46H38L32 54Z"/>'
};
function companion(id,size){
 const face={
  kite:'<ellipse cx="32" cy="39" rx="12" ry="15" fill="#562245"/><path d="M23 37Q27 31 30 37M34 37Q38 31 41 37" fill="none" stroke="#fff5cf" stroke-width="2.5"/><path d="M28 42Q32 49 36 42Z" fill="#ffb067"/>',
  forge:'<path fill="#482634" d="M12 27H52L47 45H17Z"/><path stroke="#ffe68a" stroke-width="4" d="M18 34L29 37M46 34L35 37"/><path d="M23 51L26 45H38L41 51Z" fill="#412536"/><path stroke="#ff9852" d="M29 46V51M35 46V51"/>',
  veil:'<path d="M15 36Q32 10 49 36Q32 57 15 36" fill="#4c2678"/><circle cx="32" cy="35" r="9" fill="#ffd6ff"/><circle cx="32" cy="35" r="6" fill="#6e2b9e"/><path d="M35 22L36 29L43 31L36 32L35 38L33 32L28 31L33 29Z" fill="white"/>',
  dusk:'<path d="M8 30L32 42L56 30L45 45L32 54L19 45Z" fill="#e6ffef"/><path fill="#102c49" d="M14 26L29 33L24 36ZM50 26L35 33L40 36ZM26 41H38L32 47Z"/><path stroke="#93fff0" stroke-width="2" d="M8 36L16 38M56 36L48 38"/>',
  crag:'<path fill="#34452d" d="M13 30L29 34L25 40L16 38ZM51 30L35 34L39 40L48 38Z"/><path stroke="#ffdf76" stroke-width="3" d="M20 35H25M39 35H44"/><path d="M26 47H37L40 44" stroke="#354630" stroke-width="3" fill="none"/>',
  pixel:'<circle cx="14" cy="24" r="7" fill="#ef7d87"/><circle cx="50" cy="24" r="7" fill="#ef7d87"/><ellipse cx="32" cy="44" rx="12" ry="8" fill="#ffeed4"/><path fill="#452546" d="M20 30H26V37H20ZM38 30H44V37H38ZM28 40H36L32 45Z"/><path stroke="#733650" d="M17 41L5 37M47 41L59 37M17 44L5 46M47 44L59 46"/>',
  rime:'<path fill="#248f99" d="M8 25Q19 13 32 26Q45 13 56 25Q55 47 32 49Q9 47 8 25"/>'+[21,43].map(x=>`<circle cx="${x}" cy="33" r="9" fill="#ffe188"/><circle cx="${x}" cy="33" r="6" fill="#142c42"/><circle cx="${x-2}" cy="30" r="2" fill="white"/>`).join('')+'<path d="M27 42H37L32 49" fill="#ff9834"/>'
 };
 return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">${portraits[id]}${face[id]}</svg>`;
}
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

  if(Object.prototype.hasOwnProperty.call(portraits,id))return companion(id,size);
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
