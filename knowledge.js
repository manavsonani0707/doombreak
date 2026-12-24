import {world} from './worlds.js';
import {countTasks} from './state.js';
import {islands} from './islands.js';
import {seasonRank,seasonSchedule,journey} from './journey.js';
const entries=[
...islands.map(g=>[g.title.toLowerCase(),g.desc+' Use Show hint to see the next move.']),
['ranked|rank points|my rank|normal mode|division',s=>'Your local rank is '+seasonRank(s.progression.season.rankedPoints).name+'. Ranked wins add points. Normal keeps the same rank. The online board counts only Ranked rooms.'],
['season|season ends|season starts',()=>{const a=seasonSchedule();return a.name+' ends '+a.end+'. The next season starts '+a.nextStart+' at midnight India time. Only rank resets.'}],
['level|level up|boss|guardian|trial|xp',s=>'You are at level '+journey(s.progression).level+'. Earn up to 46 XP a day. Open League, then Levels for your trial. Every fifth level is a boss with one mistake allowed.'],
['league|trophy|trophies|bot match','In League, pick a bot. Answer seven questions and beat its score to earn a cup. For friends, open Online and use a room code once the server is connected.'],
['backup|save game|restore|sign in|login|player key','In League, open Online and download a device backup. For cloud play, keep your private player key safe. Never post it in a report.'],
['prism|prisms','You start with 100 Prisms. Win all three daily leagues for 3 more, clear a boss for 5 or reach 5, 15, 30 or 50 ranked wins for 8. Spend them in the World shop.'],
['coin|coins|glow','Daily targets pay 5 Glow each and 10 extra for all three. Ranked games pay 2 or 4. In League, win Legendary, Mirror or Bridge once per day for 12, 6 or 7 Glow. Online coins come from the server for backed-up days and wins in online rooms.'],
['tasks missing|tasks disappeared|new tasks','The three targets go away when you finish the day. New targets appear at your local midnight.'],

['match pairs|match pair|pocket pairs|match cards','Turn over two cards at a time. Remember where each symbol sits to find every pair. Tap Show hint to outline two matching cards.'],
['orbit order|tap numbers','Start at the number shown and follow the step size. Some rounds count backwards. A wrong tap leaves your progress intact.'],
['hidden twin|different symbol','Find one different symbol in each of five grids. Check the outlines and direction.'],
['lantern lake|light lanterns','Each tap flips the chosen light and its direct neighbours. Light every tile. Hint shows a useful next move.'],
['how many tasks|number of tasks|daily task count|three tasks','There are three daily activities: a reset, a brain puzzle and your small habit.'],
['change habit|custom habit|edit habit|different habit','Open Today and use the habit controls to choose or edit your small habit.'],
['best streak|longest streak|record streak|highest streak',s=>`Your best streak is ${s.best||0} days.`],
['current streak|my streak|streak length|streak count',s=>`Your current streak is ${s.kindStreak} days.`],
['undo task|unmark task|undo habit|uncheck habit','Once all three tasks earn a streak day, undoing a checkmark does not remove that earned day.'],
['miss a day|missed day|skip a day|streak reset','Missing a full day resets the current streak, but not your best streak.'],
['how many points|my points|point balance|total points',s=>`${world(s).label} has ${world(s).points} points in the active world.`],
['next reward|next unlock|next achievement|next upgrade',s=>{const w=world(s);return w.stage<w.levels.length?`Next reward: ${w.items[w.stage]}. You need ${Math.max(0,w.levels[w.stage]-w.points)} more points.`:'All upgrades unlocked!'}],
['switch character|change companion|choose hero|change character','Choose another companion on Today. Each companion has its own world and points.'],
['shared points|transfer points|combine points|same points','Companion points are separate. Switching companions does not transfer points.'],
['games played|total games|how many games played|game count',s=>`You have recorded ${s.stats.gamesPlayed} games played.`],
['total wins|my wins|win count|how many wins',s=>`You have ${s.stats.totalWins} recorded wins.`],
['tasks left|remaining tasks|tasks completed|daily progress',s=>`${countTasks(s.daily)} of 3 daily tasks completed; ${3-countTasks(s.daily)} remaining.`],
['sequence trail|missing number|number sequence|sequence game','Sequence Trail: look for a repeated operation or a changing gap, then choose the missing number. Complete five questions.'],
['math mosaic|multiplication game|arithmetic game|math puzzle','Math Mosaic: multiply first, then add. Choose the correct answer in five questions, with no timer.'],
['pattern pulse|shape matrix|spatial puzzle|pattern game','Pattern Pulse: compare shapes across rows and columns to identify the missing tile.'],
['echo grid|memory game|reverse sequence|memory tiles','Echo Grid: watch the highlighted tiles, then reproduce their order. Reverse the order when instructed.'],
['logic flip|riddle game|logic puzzle|deduction game','Logic Flip: read each clue carefully and choose the answer that satisfies the clues.'],
['number flow|pair sums|number bubbles|addition game','Number Flow: follow the displayed target and select matching numbers or the correct comparison.'],
['offline play|without internet|no internet|airplane mode','After the installed site has cached its files, core games and offline Frosta can work without internet. Updates need a connection.'],
['delete data|clear cache|clear storage|lose progress','Download a backup in League under Online before clearing browser data. Guest saves are stored on this device.'],
['change language|game language|language settings|interface language','Open Settings and choose Interface language. Frosta also has its own chat language selector.'],
['hide frosta|disable frosta|remove frosta|stop floating','Open Settings and turn off Show Frosta, or turn on reduced motion to keep her still.'],
['sound off|mute game|disable sound|turn off sound','Use Sound in Settings or the top bar to toggle game audio.'],
['dark mode|light mode|change theme|theme settings','Open Settings and choose a theme. System follows your device appearance.'],
['update app|new version|update notification|install update','Open DoomBreak online and choose Update now when the prompt appears. Finish your current round first.'],
['past activity|previous day|yesterday tasks|activity history','Open My world, find the streak calendar and select a date to inspect completed tasks.'],
['who made|who created|developer name|maso productions','DoomBreak was made by Manav Sonani under MASO Productions.'],
['free game|cost money|is it free|subscription fee','DoomBreak is free to play. Core games do not require an AI subscription.'],
['report bug|send feedback|contact developer|email developer','Use Write to Manav or report a Frosta answer. Review the message before sending it to masoproduction07@gmail.com.']
];
export const questionCount=entries.reduce((n,[q])=>n+q.split('|').length,0);
export function specificReply(input,s){const q=input.toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();if(!q||/[^\x00-\x7f]/.test(input)||/\b(mara|meri|mera|ketla|kitne|che|hai)\b/.test(q))return null;let best=null;for(const [aliases,answer] of entries)for(const alias of aliases.split('|'))if((' '+q+' ').includes(' '+alias+' ')&&(!best||alias.length>best[0].length))best=[alias,answer];return best?(typeof best[1]==='function'?best[1](s):best[1]):null;}
