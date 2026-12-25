// The Worker imports these same question rules. Online answer keys stay in D1.
function rnd(n){return Math.floor(Math.random()*n)}
function shuffled(a,rand=rnd){
  const items=[...a];
  for(let k=items.length-1;k>0;k--){
    const j=rand(k+1);
    [items[j],items[k]]=[items[k],items[j]];
  }
  return items;
}
export function trial(level,skill=level-1,boost=0,rnd=n=>Math.floor(Math.random()*n),legacy=false){
  const difficulty=1+Math.floor(level/20)+boost;
  const a=2+rnd((legacy?4:9)+difficulty), b=2+rnd((legacy?5:11)+difficulty), c=1+rnd(difficulty+(legacy?2:6));
  const start=level+rnd(legacy?15:45);
  const times=2+rnd(2+Math.floor(difficulty/5));
  const arrows=['Up','Right','Down','Left'];
  const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const cards=[
    ['Trail',`${start}, ${start+a}, ${start+2*a+c}, ${start+3*a+3*c}, ?`,start+4*a+6*c,`The gap gets ${c} bigger at each step.`],
    ['Balance',`${a} × ? + ${c} = ${a*b+c}`,b,'Take away '+c+', then divide by '+a+'.'],
    ['Compass',`Face ${arrows[a%4]}. Turn right ${b} times, then left ${c} times. Where are you facing?`,arrows[(a+b-c+400)%4],'Each turn is a quarter turn. Four turns bring you back.',arrows],
    ['Calendar',`It’s ${days[b%7]}. What day is ${start} days from now?`,days[(b+start)%7],'Skip full weeks. Count '+start%7+' more days.',days],
    ['Steps',`${a}, ${a*times}, ${a*times*times}, ?`,a*times**3,'Multiply by the same number each time.'],
    ['Crossing',`${a} groups each have ${b+c} coins. Each group spends ${c}. How many coins are left in total?`,a*b,'Find what one group has left, then multiply.'],
    ['Orbit',`A loop repeats Sun, Rain, Wind, Snow. Sun is first. What is item ${start}?`,['Sun','Rain','Wind','Snow'][(start-1)%4],'Cross out groups of four. Position four is Snow.',['Sun','Rain','Wind','Snow']],
    ['Relay',`${a} + ${b} × ${times} − ${c} = ?`,a+b*times-c,'Do the multiplication first.'],
    ['River',`A boat moves ${b+c} km forward, then ${c} km back, ${times} times. How far from the start?`,times*b,'Work out the net distance for one trip.'],
    ['Echo',`${a}, ${b}, ${a+b}, ${a+2*b}, ${2*a+3*b}, ?`,3*a+5*b,'Add the last two numbers.'],
    ['Forge',`${a} boxes hold ${b} stones each. Add ${c} to every box. What is the new total?`,a*(b+c),'Each box now has '+(b+c)+' stones.'],
    ['Mirror',`Reverse the digits of ${100*(1+a%9)+10*(b%10)+1+c%9}.`,100*(1+c%9)+10*(b%10)+1+a%9,'Swap the first and last digits.']
  ];
  if(!legacy&&boost<6&&rnd(3)===0){
    const alt=[
     ['Staircase',`${a}, ${a+b}, ${a+2*b+c}, ${a+3*b+c}, ?`,a+4*b+2*c,'Alternate jumps of '+b+' and '+(b+c)+'.'],
     ['Exchange',`${b} packs contain ${a} stars each. You have ${c} extra. Trade those extras for ${2*c} stars. How many now?`,a*b+2*c,'Each trade adds one extra star.'],
     ['Tide',`${start} + ? ÷ ${a} = ${start+b}`,a*b,'Subtract the first number, then multiply.'],
     ['Square',`${a} × ${a} − ${b} + ${c} = ?`,a*a-b+c,'Multiply first.'],
     ['Relay',`${a} × (${b} + ${c}) − ${a*b} = ?`,a*c,'The first part contains the product you subtract.'],
     ['Gap',`${a*b+c} − ? × ${a} = ${c}`,b,'Find the difference, then divide.']
    ];
    cards[skill%cards.length]=alt[rnd(alt.length)];
  }
  if(boost>=6){
    const turns=times+2;
    const bonus=[
      ['Two bridges',`${a} rafts carry ${b} bags each. At each of ${turns} stops, every raft takes on ${c} more bags. How many bags arrive?`,a*(b+c*turns),'Work out the extra bags per raft first. Multiply the final load by the number of rafts.'],
      ['Hidden balance',`( ? + ${a} ) × ${times} − ${c} = ${(a+b)*times-c}`,b,'Undo in reverse order. Add, divide, then subtract.'],
      ['Leap days',`It’s ${days[a%7]}. After ${b} weeks and ${start} days you travel for another ${c} days. Which day is it?`,days[(a+start+c)%7],'Ignore whole weeks and count both groups of days.',days]
    ];
    cards[skill%cards.length]=bonus[boost===6?0:boost===8?1:2];
  }
  const [topic,question,right,hint,pool]=cards[skill%cards.length];
  const other=pool?pool.filter(x=>x!==right):[...new Set([1,-1,2,-2,a,-b,c,-c])].map(v=>right+v);
  const choices=shuffled([right,...shuffled(other,rnd).slice(0,3)],rnd);
  return {topic,question,choices,hint,answer:choices.indexOf(right)};
}

export function levelDeck(level) {
  const boss=level%5===0;
  if(!boss)return Array.from({length:3+Math.floor(level/100)},(_,i)=>trial(level,level-1+3*i));
  // Cover every earlier lesson family, replay the last four lessons, then add harder twists.
  const review=Array.from({length:Math.min(12,level+2)},(_,k)=>k);
  const recent=[level-5,level-4,level-3,level-2].map(k=>k%12);
  return [...new Set([...recent,...shuffled(review)])].map(k=>trial(level,k,3))
    .concat([trial(level,level+4,6),trial(level,level+6,8),trial(level,level+9,10)]);
}
