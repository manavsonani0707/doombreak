// Frosta uses on-device topic matching and learns which tips help.
export function tip(s){
 const trigger=Object.entries(s.stats.triggers).sort((a,b)=>b[1]-a[1])[0];
 if(!s.daily.brainSpark)return 'Start with Logic Flip in Games. Read once, then try the hint if you need it.';
 if(!s.daily.scrollBreaker)return 'You’ve solved a puzzle. Use Start reset on Today to practice pausing before opening a feed.';
 if(!s.daily.microHabit)return 'Take a screen break for your habit. '+s.habit.title+'. Then mark it done.';
 const tips={bored:'When you’re bored, keep a short book where you usually reach for your phone.',tired:'When tired, try putting your phone on charge away from your bed.',stressed:'When something feels overwhelming, write down just the first step.',autopilot:'Move the app you open automatically off your home screen.'};
 return 'All three done. '+(trigger?.[1]?tips[trigger[0]]:'Time to put your phone down.');
}
export const ideas=['Notice three sounds around you without looking at your screen.','Write down one thing you want to remember about today.','Put your phone face down and stretch your hands.','Name five objects that share a color.'];
export const jokes=['Why did the phone go to bed? It needed to recharge.','My screen-time report asked if we could spend some time apart.','What does a plant do on a day off? It leaves.','I gave my phone a break. It sent me a notification about it.'];

// A small local text classifier. Only fixed topic/tip vote counts are saved.
export const help = {
  pattern:['Pattern Pulse','pattern patterns missing shape color row column matrix',
   'Compare the first two rows. Look at just one feature at a time, such as shape or color.',
   'Try the Gentle Hint button. If the puzzle is still tricky, return to Games and choose Chill.'],
  echo:['Echo Grid','echo memory grid tile tiles repeat sequence remember reverse',
   'Watch the lit tiles first. When it’s your turn, tap them in that order unless the game asks for reverse.',
   'Tap Replay and follow the notes. Choose Chill in Games for a smaller grid.'],
  logic:['Logic Flip','riddle logic flip puzzle answer clue hint question',
   'Read the question first. Test each possible answer against every clue before choosing.',
   'Tap Gentle Hint to see a clue, or Change riddle to try a different question.'],
  number:['Number Flow','number numbers flow pairs sum math bubble addition greater equation',
   'For a target sum, subtract one bubble from the target and look for the remainder. For 12, a 5 needs a 7.',
   'For two expressions, work out each side separately. For pairs, start with the biggest number that fits.'],
  streak:['Streaks and progress','streak day progress lost save saved reset history calendar disappeared',
   'Complete all three Today targets before local midnight. Missing a full day resets the streak. Check My world for the calendar.',
   'Use the same browser or installed app each time. Progress is stored locally. Clearing site data removes it.'],
  install:['App installation','install installation phone iphone android app download shortcut screen',
   'Open the live DoomBreak site in Chrome or Safari. Tap Install app at the top. Downloaded files and already installed apps hide this button.',
   'On iPhone, use Safari’s Share menu and Add to Home Screen. On Android, check Chrome’s menu for Install.'],
  sound:['Sound','silent mute muted music audio hear volume sound sounds',
   'Check that Sound is on, then tap the character on Today to play a short sample.',
   'Raise media volume, check Bluetooth output and try tapping your character again.'],
  update:['Updates and offline play','update version offline internet connection refresh reload',
   'Reopen online. When an update is ready, finish your round and choose Update now. Later keeps this version.',
   'Let the game finish loading online once. If you chose Later, reopen the app to see the offer again.'],
  habit:['Daily tasks','daily task tasks water habits habit target targets swap break start scrolling',
   'Start reset includes a puzzle and a short pause. Finish both, then do your small habit away from the screen.',
   'Tap Swap beside an unfinished habit to change it. After doing the habit, choose Mark done.'],
  other:['Something else','bug crash broken freeze error stuck issue problem',
   'Choose a topic below for more specific help. You can also report a problem without sharing your chat.',
   'Finish any active round, then reopen DoomBreak. Avoid clearing site data because that removes progress.']
};
const memory='doombreak-frosta-v1';
let votes={};
try { votes=JSON.parse(localStorage.getItem(memory))||{}; } catch {}
// Beta(1,1) prior keeps one negative vote from permanently excluding a tip.
export function recommend(topic){
  function score(i){
    const [good,total]=votes[topic+i]||[0,0];
    return (good+1)/(total+2);
  }
  return score(1)>score(0)?1:0;
}
export function learn(topic,index,helpful){
  const key=topic+index;
  const [good,total]=votes[key]||[0,0];
  votes[key]=[good+Number(helpful),total+1];
  try {localStorage.setItem(memory,JSON.stringify(votes))}catch{}
}
export function forget(){
  votes={};
  try {localStorage.removeItem(memory)}catch{}
}
jokes.push(...`Why did the calendar panic? Its days were numbered.
I tried a five-minute nap. My pillow negotiated overtime.
Why did the computer wear glasses? It lost its contacts.
My Wi-Fi and I are taking a break. We lost the connection.
Why did the cookie go to the doctor? It felt crummy.
My alarm and I have a deal. It rings, I pretend to listen.
What did zero say to eight? Nice belt!
Why did the bicycle take a nap? It was two-tired.
I wrote a joke about a broken pencil. It was pointless.
Why was the maths book upset? Too many problems.
I asked my plants for advice. They said to branch out.
Why did the programmer quit gardening? Too many bugs.
My keyboard needs a holiday. It has two shifts and no breaks.
What is a cloud’s favourite outfit? Thunderwear.
My phone asked for space. I deleted three photos of my thumb.
Why did the tomato blush? It saw the salad dressing.
The moon opened a café. The food was great but there was no atmosphere.
What do you call a sleeping dinosaur? A dino-snore.
Why did the picture go to jail? It was framed.
My socks started a band. They only play solos after laundry day.
Why did the mushroom get invited? He was a fun guy.
My fridge light comes on just to see if I’ve changed my mind.
What did the ocean say to the beach? Nothing. It waved.
Why did the scarecrow win a medal? Outstanding in his field.
I joined a procrastination club. We’ll have our first meeting later.
Why did the robot cross the road? It was programmed by a chicken.
My suitcase is upset. I told it we weren’t going anywhere.
What do snowmen eat for breakfast? Frosted flakes.
I told a joke about construction. I’m still working on it.
Why did the music teacher need a ladder? To reach the high notes.
My desk is a museum of things I was about to do.
What do you call a tiny computer concert? A micro gig.`.split('\n'));
