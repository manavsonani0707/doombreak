import {getState,getProgression} from './state.js';
import {seasonName,seasonRank} from './journey.js';
import {badge} from './badges.js';
export function honors(){
 const s=getState(),p=getProgression(),days=Object.values(s.history).filter(n=>n===3).length;
 const list=[
 ['First light',s.stats.scrollCravingsBeat,1,'resets'],['Puzzle trail',s.stats.gamesPlayed,10,'puzzles solved'],
 ['Steady rhythm',s.best,7,'best streak'],['Full circle',days,30,'complete days'],
 ['Explorer',Object.keys(s.played||{}).length,25,'different games won'],['Rival runner',s.progression.botWins||0,5,'bot wins'],
 ['Guardian',p.level,5,'journey level'],['Collector',s.progression.owned.length,4,'worlds purchased'],
 ['Summit',p.level,500,'journey level'],['Constellation',Object.keys(s.progression.cups).length,10,'trophies']];
 const past=s.progression.past;
 return `<div class="honors"><div class="db-split"><b>Lifetime medals</b><strong>${list.filter(([,v,n])=>v>=n).length} / ${list.length}</strong></div>
 ${list.map(([name,v,n,unit],i)=>`<div class="medal ${v>=n?'earned':''}"><div aria-hidden="true">${'✦✧♨◉✈⚑♜❖▲★'[i]}</div><div><b>${name} ${v>=n?'✓':''}</b><small>${Math.min(n,v)} / ${n} ${unit}</small><progress max="${n}" value="${Math.min(n,v)}"></progress></div></div>`).join('')}
 <h3>Season history</h3><p class="small muted">Your personal season ranks and wins.</p>
 ${[{id:p.season.id,points:p.season.rankedPoints,wins:p.season.rankedWins},...past].map(r=>`<div class="medal earned">${badge(seasonRank(r.points).name,40)}<div><b translate="no">${seasonName(r.id)}</b><small>${r.id} · ${seasonRank(r.points).name}</small><small>${Number(r.points)} RP · ${Number(r.wins)} wins</small></div></div>`).join('')}</div>`
}
