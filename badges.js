import {tiers} from './journey.js';
const metals=['#59dda3','#70cff7','#9fd969','#40d5d7','#b6a0ff','#ffcb62','#ff8eab'];
const signs=[
 '<path d="M26 66Q14 32 68 24Q74 76 26 66ZM20 76L54 40" />',
 '<path d="M13 68L41 20L54 42L64 32L84 68H13ZM26 46L40 51L48 39L55 44" />',
 '<path d="M49 17L26 44H35L17 64H79L60 44H70ZM48 66V76"/>',
 '<path d="M49 74V44M47 55L30 40M49 55L65 37M47 62C0 67 9 27 30 29C36 5 67 12 68 29C94 29 90 69 47 62Z"/>',
 '<path d="M48 17L31 51L48 42L65 51ZM48 45V75M48 62L20 52L10 33L32 40M48 62L76 52L86 33L64 40"/>',
 '<circle cx="48" cy="46" r="16"/><path d="M48 11V22M48 70V81M13 46H24M72 46H83M22 20L31 29M65 63L74 72M22 72L31 63M65 29L74 20"/>',
 '<path d="M48 10L57 34L84 35L63 51L70 78L48 62L26 78L33 51L12 35L39 34ZM48 24V54" />'
];
export function badge(name,side=48){
 const [tier,number]=name.split(' ');
 const k=Math.max(0,tiers.findIndex(([t])=>t===tier)),metal=metals[k];
 const bars=Array.from({length:+number||1},(_,i)=>`<path transform="translate(${48+(i-(number-1)/2)*11} 86)" fill="${metal}" d="M0 -5L4 0L0 5L-4 0Z"/>`).join('');
 return `<svg width="${side}" height="${side}" viewBox="0 0 96 100" class="insignia" aria-hidden="true">
 <path fill="${metal}" d="M48 1L94 17L87 70L48 99L9 70L2 17Z"/>
 <path fill="#132941" d="M48 7L88 21L82 66L48 93L14 66L8 21Z"/>
 <path fill="${metal}" opacity=".15" d="M48 7L88 21L82 66L48 93Z"/>
 <g transform="translate(9 6) scale(.81)" stroke="${metal}" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="6">${signs[k]}</g>
 <rect x="17" y="79" width="62" height="14" rx="6" fill="#142b43"/>${bars}</svg>`
}
