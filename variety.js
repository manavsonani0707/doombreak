// Scope repeat protection to a player on this browser. Store only puzzle fingerprints.
const memory=new Map();
function fingerprint(text){
 let h=123;
 for(const ch of text)h=(Math.imul(h,31)+ch.charCodeAt(0))>>>0;
 return h.toString(36);
}
export function fresh(id,make,identify=JSON.stringify,limit=128){
 let key='mix18:'+id;
 try{key+=':'+(JSON.parse(localStorage.getItem('doombreak-account-v1'))?.alias||localStorage.getItem('doombreak-active')||'guest')}catch{}
 if(!memory.has(key)){
  let seen;
  try{seen=JSON.parse(localStorage.getItem(key))}catch{}
  memory.set(key,Array.isArray(seen)?seen:[]);
 }
 const seen=memory.get(key);
 let value,code;
 for(let n=0;n<36;n++){
  value=make();code=fingerprint(String(identify(value)));
  if(!seen.includes(code))break;
 }
 seen.unshift(code);seen.length=Math.min(limit,seen.length);
 try{localStorage.setItem(key,JSON.stringify(seen))}catch{}
 return value;
}
const prefixes='RED:stop light|BLUE:clear sky|GOLD:precious yellow metal|GREEN:colour of grass|ICE:frozen water|SUN:star above us|RAIN:water from clouds|STAR:tiny light at night|MOON:Earth’s satellite|FIRE:flames|SEA:salty water|SNOW:frozen flakes|ROSE:flower with thorns|SAND:beach grains|WIND:moving air|SKY:above the clouds|OAK:tree with acorns|PINE:tree with needles|JADE:green gemstone|TEA:a brewed drink|OWL:night bird|CAT:pet that purrs|DOG:pet that barks|BEE:honey maker|FOX:animal with a bushy tail|ANT:tiny insect in a colony|MILK:white dairy drink|MINT:cool green herb|SALT:seasoning from the sea|PEAR:bell-shaped fruit|LEAF:part of a branch|KITE:toy flown on a string|SHIP:large boat|BOOK:bound pages|LAMP:light on a desk|BELL:it rings'.split('|');
const nouns='HILL:small mountain|LAKE:inland water|ROAD:cars travel here|TREE:trunk and branches|FROG:it croaks|BIRD:animal with feathers|NEST:home for eggs|FISH:animal with gills|WING:helps a bird fly|GATE:entrance in a fence|BEAR:large furry animal|WOLF:it howls|DEER:animal with antlers|BOAT:small watercraft|CAVE:room in a mountain|POND:small lake|BAY:water sheltered by land|ROCK:hard stone|CROW:black bird|DOVE:bird of peace|SEED:it sprouts|PATH:walking trail|RING:jewellery for a finger|BALL:round toy|COIN:metal money|HAT:worn on the head|SOCK:worn inside a shoe|CUP:small drinking vessel|FORK:utensil with prongs|KEY:opens a lock|CAKE:birthday dessert|DRUM:instrument you beat|HARP:triangular string instrument|FARM:place to grow crops|HOME:where you live|FLAG:cloth on a pole'.split('|');
export function wordDuo(single=false){
 const choose=a=>a[Math.floor(Math.random()*a.length)].split(':');
 const [a,x]=choose(prefixes),[b,y]=choose(nouns);
 if(single)return Math.random()<.5?[a,x]:[b,y];
 return [a+b,'Two words · '+x+' ('+a.length+') + '+y+' ('+b.length+')'];
}
