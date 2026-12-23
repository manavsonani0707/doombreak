// Nori works locally. No credentials, requests or AI provider needed.
export function tip(s){
 const trigger=Object.entries(s.stats.triggers).sort((a,b)=>b[1]-a[1])[0];
 if(!s.daily.brainSpark)return 'Start with Logic Flip in Games. Read once, then try the hint if you need it.';
 if(!s.daily.scrollBreaker)return 'You’ve solved a puzzle. Use Start reset on Today to practice pausing before opening a feed.';
 if(!s.daily.microHabit)return 'Take a screen break for your habit: '+s.habit.title+'. Then mark it done.';
 const tips={bored:'When you’re bored, keep a short book where you usually reach for your phone.',tired:'When tired, try putting your phone on charge away from your bed.',stressed:'When something feels overwhelming, write down just the first step.',autopilot:'Move the app you open automatically off your home screen.'};
 return 'All three done. '+(trigger[1]?tips[trigger[0]]:'Time to put your phone down.');
}
export const ideas=['Notice three sounds around you without looking at your screen.','Write down one thing you want to remember about today.','Put your phone face down and stretch your hands.','Name five objects that share a color.'];
export const jokes=['Why did the phone go to bed? It needed to recharge.','My screen-time report asked if we could spend some time apart.','What does a plant do on a day off? It leaves.','I gave my phone a break. It sent me a notification about it.'];
