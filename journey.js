// Daily targets are the only source of journey XP. Extra games still grow worlds.
export const DAILY_XP = 46;
export const MAX_XP = 1095 * DAILY_XP;
export function threshold(level) {
  const fraction = (level - 1) / 499;
  return Math.round(MAX_XP * fraction * (0.72 + 0.28 * fraction));
}
export function journey(p) {
  const xp = Math.max(0, Math.min(MAX_XP, Math.floor(p.xp) || 0));
  const level=Math.min(500,Math.max(1,Math.trunc(p.cleared)||1));
  const nextBoss = (Math.floor(level/5)+1)*5;
  const start = threshold(level), end = level === 500 ? MAX_XP : threshold(level + 1);
  const ready=level<500&&xp>=end, bossReady=level+1===nextBoss&&ready;
  return {level, maxLevel:500, xp, nextLevelXp:Math.max(0,end-xp), nextBoss, ready,bossReady,
    progress:level===500?100:Math.max(0,Math.min(100,Math.floor(100*(xp-start)/(end-start))))};
}

// Use a common season boundary everywhere. Daily habits still follow the device.
const skies = ['First Light','Copper Sky','Quiet River','Silver Fern','Warm Horizon','Blue Comet','Wild Orchard','Velvet Moon','Amber Current','Cloud Atlas','Hidden Garden','Bright Harbour'];
const trails = ['Awakening','Drift','Bloom','Voyage','Echo','Tide','Lantern','Orbit','Rain','Ember','Solstice','Mirage'];
export function seasonName(id) {
  if(id>currentSeasonId())return '';
  const [year,month]=id.split('-').map(Number);
  const index=(year-2026)*6+Math.floor((month-1)/2);
  const cycle=Math.floor(index/(skies.length*trails.length));
  const n=index-cycle*skies.length*trails.length;
  return skies[n%skies.length]+' · '+trails[Math.floor(n/skies.length)] + (cycle?' '+(cycle+1):'');
}
export function currentSeasonId(date=new Date()) {
  const ist=new Date(+date+19800000);
  return ist.getUTCFullYear()+'-'+String(1+2*Math.floor(ist.getUTCMonth()/2)).padStart(2,'0');
}
export function seasonSchedule(date=new Date(),offset=0) {
  const [y,m]=currentSeasonId(date).split('-').map(Number);
  const start=Date.UTC(y,m-1+2*offset,1)-19800000;
  const next=Date.UTC(y,m+1+2*offset,1)-19800000;
  const id=currentSeasonId(start), nextId=currentSeasonId(next);
  const fmt=d=>new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric'}).format(d);
  return {id,name:seasonName(id),start:fmt(start),end:fmt(next-1),nextId,nextStart:fmt(next),next};
}
export const tiers=[['Seed',3],['Trail',4],['Grove',4],['Canopy',5],['Skyroot',5],['Sunweaver',5],['Starwarden',5]];
const divisions=tiers.flatMap(([name,count])=>Array.from({length:count},(_,i)=>name+' '+(i+1)));
export function seasonRank(points=0) {
  const i=Math.min(divisions.length-1,Math.floor(Math.max(0,points)/40));
  return {name:divisions[i],next:divisions[i+1],left:40-points%40,step:i};
}
export function freshSeason() {
  return {id:currentSeasonId(),xp:0,rankedPoints:0,rankedWins:0,trophies:[]};
}
export function dailyPlan(s) {
  const level=journey(s.progression).level;
  const days=Object.values(s.history).filter(n=>n===3).length;
  const index=Math.floor(Date.parse(s.daily.date+'T00:00:00Z')/86400000);
  const effort=Math.min(8,Math.floor(Math.sqrt(days/3))+Math.floor(level/100));
  const minutes=2+effort*2;
  const habits=[
    'Put your phone away for '+minutes+' minutes while you eat',
    'Read '+(1+effort)+(effort?' pages away':' page away')+' from your phone',
    'Spend '+minutes+' quiet minutes outdoors or by a window',
    'Write down '+(1+Math.floor(effort/3))+' things you want to finish today',
    'Leave your phone out of reach for '+minutes+' minutes before bed',
    'Spend '+minutes+' minutes on a hobby without notifications',
    'Give someone '+minutes+' minutes of your full attention'
  ];
  const goal=level<3 ? 1 : level<35 ? 2 : level<175 ? 3 : 4;
  return {level,goal,habit:{id:'daily',title:habits[index%habits.length],sub:'Today’s suggestion'},
    pick:(index+level)%25,effort};
}
