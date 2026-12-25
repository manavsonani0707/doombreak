import {getState,setHero,targets,owned} from './state.js';
import {playTap} from './sound.js';

// Palettes: zenith, horizon, ridge, forest, foreground, water, highlight.
const worlds={
 kite:['Kite','Ribbon Canyon','f27989 ffd1a3 c45d72 89345e 492048 f69786 fff4ba','Silk bridge|Rose sparks|East lookout|Wind flag|Quartz bank|West lookout|Night ribbons|Silk halo|Canyon star','Silk spool|Ribbon|Pinwheel'],
 forge:['Forge','Copper Works','5e3548 ff914f a64830 713333 371e31 e87542 ffdb75','Kiln|Embers|East chimney|Furnace|Copper ore|West chimney|Sparks|Brass wheel|Flame crest','Rivet|Gear|Ingot'],
 veil:['Veil','Amethyst Moon','251331 c984dd 804494 462656 251735 995abf f4c2ff','Moon shrine|Dew drops|First planet|Moon lamp|Geodes|Second planet|Meteor rain|Lunar halo|Twin suns','Glimmer|Mirror|Moon dust'],
 dusk:['Dusk','Tidal Watch','1d4978 70c2d2 417ca8 234472 13253f 318eb5 99ffe0','Seawall|Pier lights|East lighthouse|Tide flag|Sea glass|West lighthouse|Sky lanterns|Wave ring|Mariner star','Shell|Sail|Tide stone'],
 crag:['Crag','Moss Highlands','547461 ecd68e 90a75c 51683d 273d35 97bc72 e6ff99','Stone arch|Saplings|Hill oak|Spring|Wildflowers|Old oak|Fireflies|Rock pavilion|Mountain moth','Pebble|Fern|Jade flower'],
 pixel:['Pixel','Pocket Cosmos','762958 ffa7b3 d66b85 883b65 451d4d ff8596 ffea88','Orbital pod|Tiny sparks|Rose planet|Core|Star shards|Peach planet|Micro meteors|Orbit path|Double star','Bit|Byte|Micro sun'],
 rime:['Rime','Frostlight Peaks','294075 c2edff 80a9da 47659d 20375a 61b4df fff3be','Ice shelf|Snowflakes|East peak|Storm light|Ice crystals|West peak|Polar stars|Glacier ring|Sky flash','Snow crystal|Feather|Sun flare'],

 neutral:['Garden','Quiet Garden','83c7d1 ffe6ad 88b6a1 518f7b 215d50 74c8bd ffe48b','Wild meadow|Daisies|Pear tree|Stone fountain|Pink lilies|Orchard|Fireflies|Garden pavilion|Golden butterfly','Kingfisher|Sunbeam|Fresh blooms'],
 doom:['Doom','Emerald Citadel','101c38 44ab98 296578 163a52 0c2338 218c83 64ffd0','Obsidian gate|Signal lights|East tower|Power core|Crystal bank|West tower|Green aurora|Portal ring|Crown spire','Portal key|Energy shard|Emerald crest'],
 thor:['Thunder','Storm Kingdom','313475 e8bcfd 7579b8 454887 202b54 6e85ca ffe47e','Sky island|Storm sparks|Cloud peak|Lightning rod|Sky crystals|Twin summit|Star shower|Thunder halo|Golden bolt','Thundercloud|Storm charge|Sun flash'],
 cap:['Shield','Guardian Harbor','526fab ffc18f 988da0 40597a 1c3351 4b92ab ffce6a','Coastal fort|Path lights|Watchtower|Signal flag|Harbor lights|West lookout|Guiding stars|Shield beacon|North star','Harbor flag|Compass|Gold medal'],
 nori:['Nori','Starlight Sanctuary','201e58 bb84cf 6654a1 3e386e 211d48 7559ad 9af6ff','Moon station|Star buds|Satellite|Orbit lamp|Moon flowers|Ringed planet|Meteor trail|Cosmic gateway|Binary star','Comet|Nova|Tiny moon']
};

export function world(s=getState()){
 const id=Object.prototype.hasOwnProperty.call(worlds,s.heroId)?s.heroId:'neutral';
 const [label,name,p,n,t]=worlds[id];
 const items=n.split('|'), tasks=t.split('|');
 const levels=targets(id),points=s.points[id]||0;
 const stage=levels.filter(x=>x<=points).length;
 const charms=['scrollBreaker','brainSpark','microHabit'].map(key=>s.daily.owners?.[key]===id);
 return {id,label,name,wear:s.progression?.wear,colors:p.split(' ').map(x=>'#'+x),items,tasks,stage,levels,points,charms};
}
export function reward(s,key){
 return world({...s,heroId:s.daily.owners?.[key]||s.heroId}).tasks[['scrollBreaker','brainSpark','microHabit'].indexOf(key)];
}
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
function landscape(s,w){
 const {id,stage,name,colors:[sky,haze,far,mid,near,lake,light]}=w;
 const type=({kite:'cap',forge:'doom',veil:'nori',dusk:'cap',crag:'neutral',pixel:'nori',rime:'thor'})[id]||id;
 const garden=type==='neutral',space=type==='nori',storm=type==='thor',port=type==='cap';
 const circle=(x,y,r,c,op=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${op}"/>`;
 const path=(d,c)=>`<path d="${d}" fill="${c}"/>`;
 const at=(x,y,inner,scale=1)=>`<g transform="translate(${x} ${y}) scale(${scale})">${inner}</g>`;
 const star=(x,y,r)=>at(x,y,path('M0-10Q1-1 9 0Q1 1 0 10Q-1 1-9 0Q-1-1 0-10',light),r);
 const tree=(x,y,size)=>at(x,y,path('M-4 0L-2-55H3L6 0',near)+circle(0,-60,29,mid)+circle(16,-52,21,mid)+circle(-20,-54,22,mid)+circle(-11,-72,21,'#bed87d')+repeat(7,i=>circle(i*19%49-25,-43-i*13%36,3,'#ffbd74')),size);
 const tower=(x,y,size)=>at(x,y,path('M-20 0L-15-77H15L20 0Z',near)+path('M-21-75L0-112 21-75Z',port?'#e38168':mid)+path('M-6-67H6V-48H-6Z',light)+path('M-18-42H18V-38H-18Z',mid),size);
 const planet=(x,y,r)=>at(x,y,circle(0,0,27,'#ef9ac3')+circle(-6,-5,21,'#ffbfba')+'<ellipse rx="44" ry="8" transform="rotate(-25)" fill="none" stroke="#ffe4bd" stroke-width="3"/>',r);
 const bolt=path('M0-30L-19 3H-4L-10 28 18-7H3L12-30Z',light);
 const petals=(x,y,r)=>at(x,y,repeat(5,i=>circle(Math.sin(i*1.257)*4,Math.cos(i*1.257)*4,3.5,i%2?'#fff2e1':'#ffd1c2'))+circle(0,0,3,'#fcb944'),r);
 const arch=path('M-72 0V-22H-51V-58H-40V-45H-27V-75H-18V-65H18V-75H27V-45H40V-58H51V-22H72V0Z',near)+path('M-14 0V-26A14 14 0 0 1 14-26V0Z',lake);
 const peak=path('M-82 0L-27-65L-17-56L4-108L32-48L45-60L83 0Z',mid)+path('M-17-56L4-108L23-68L6-81L-3-68L-8-76Z','#e4eaff');
 const island=path('M-84 0Q0-20 84 0L49 17L32 15L17 43L4 37L-9 62L-27 23L-43 26Z',near)+path('M-85 0Q0-24 85 0Q0 13-85 0',mid);
 const pavilion=path('M-32 0V-51H-26V0H26V-51H32V0Z',near)+path('M-51-49Q-20-54 0-78Q20-54 51-49Z','#c16547')+path('M-44-48H44V-43H-44Z',near);
 const fountain=path('M-25 0H25L14-8L5-11V-28Q26-32 26-43H-26Q-26-32-5-28V-11L-14-8Z','#e2c9a5')+'<path d="M0-43Q-18-84-27-52M0-43Q18-84 27-52M0-45V-78" stroke="#ebffff" stroke-width="3" fill="none"/>';
 const flag=path('M-2 0V-51H2V0Z',near)+path('M2-51L35-41L2-31Z','#ff7868');
 const butterfly=path('M0 0Q-27-32-25-10Q-24 1-10 0Q-22 16-7 13L0 1L7 13Q22 16 10 0Q24 1 25-10Q27-32 0 0','#fcaa36')+circle(0,0,3,near);
 const orb=(x,y)=>circle(x,y,22,light,.16)+circle(x,y,11,light)+circle(x-3,y-3,5,'white');

 const landmarks={
   kite:'<path d="M-115-54Q0 42 115-54M-115-74Q0 22 115-74M-84-51V-30M-48-34V-14M0-26V-6M48-34V-14M84-51V-30" fill="none" stroke="'+near+'" stroke-width="5"/>'+path('M-115 4V-90H-104V4ZM104 4V-90H115V4',near),
   forge:path('M-58 0L-39-60L-13-65L-10-89H10L13-65L39-60L58 0',near)+path('M-23 0Q0-78 23 0',light)+repeat(7,i=>circle(i*19%36-18,-96-i*6,3,light)),
   veil:circle(0,-76,48,light)+circle(16,-88,41,mid)+at(0,0,pavilion,.8),
   dusk:at(0,0,arch)+at(-84,-7,tower,.65)+at(84,-7,tower,.65),
   crag:path('M-85 0L-68-77L-37-95H37L68-77L85 0H44Q0-143-44 0Z',near)+path('M-68-77L-37-95H37L68-77L34-69L-23-74Z',light),
   pixel:planet(0,-53,1.6)+star(-65,-83,1.4)+star(58,-24,.9),
   rime:at(0,0,peak,1.65)+at(-71,0,peak,.85)+at(78,0,peak,.7)
 };
 const base=landmarks[id]?at(400,190,landmarks[id]):garden?tree(352,189,.92):space?at(400,195,island)+at(400,186,circle(0,0,36,mid)+circle(-6,-9,20,lake)):storm?at(400,153,island)+at(398,145,peak,.9):at(400,194,arch);
 const side=(x,k)=>garden?tree(x,202,k):space?planet(x,87,k):storm?at(x,160,island,k*.68)+at(x,155,peak,k*.65):tower(x,195,k);
 const pieces=[base,
 repeat(9,i=>garden?petals(75+i*14,248+(i*17%26),.9):star(68+i*17,234+i*17%31,.5+i%3*.2)),
 side(526,.92),
 garden?at(419,197,fountain,.78):port?at(400,123,flag):storm?at(400,69,bolt,.9):orb(400,space?150:106),
 repeat(6,i=>garden?petals(590+i*25,245+i*7%24,1.2):at(604+i*24,254+i*7%18,path('M0 0L-8-16L0-37L8-16Z',light),.55+i%3*.24)),
 side(255,1.12),
 repeat(18,i=>star(67+i*73%670,18+i*37%95,.35+i%3*.15)),
 garden?at(207,205,pavilion,1.1):`<circle cx="400" cy="137" r="89" fill="none" stroke="${light}" stroke-width="3" stroke-dasharray="4 7"/>`,
 at(400,35,garden?butterfly:storm?bolt:space?star(-12,0,2)+star(13,6,1):port?star(0,0,2.4):path('M-20 6L-26-15L-9-4 0-24 9-4 26-15 20 6Z',light))
 ];
 // The three daily charms are ordered reset, puzzle, habit.
 const charms={
  neutral:[path('M-14-5L-3-2L5-10L12-8L7-5Q3 8-3 4L-11 10L-6 1Z','#7fe8ff'),star(0,0,1.5),petals(0,0,1.5)],
  doom:[circle(-5,-4,6,light)+circle(-5,-4,3,near)+path('M-4 0L0-3L12 8L9 11L6 8L4 10L1 7L3 5Z',light),path('M0-13L9-1L0 13L-9-1Z',light),path('M-10-9H10Q11 6 0 12Q-11 6-10-9',light)],
  thor:[circle(0,-3,7,'white')+circle(-7,1,5,'white')+circle(7,1,5,'white'),at(0,0,bolt,.44),circle(0,0,9,light)],
  cap:[at(-5,11,flag,.42),path('M-9 10L-4-4L9-10L4 4Z',light),path('M-9-12H9L0 3Z','#fc8878')+circle(0,5,7,light)],
  nori:[path('M-9 0L11-12L0 8Z',light)+circle(-6,5,6,'white'),star(-5,1,1)+star(7,-3,.65),circle(0,0,11,light)+circle(5,-4,9,near)]
 }[type];
 const today=w.charms;
 return `<svg viewBox="0 0 800 290" class="scene" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${name}, ${stage} of 9 milestones, ${today.filter(Boolean).length} of 3 daily charms">
 <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${haze}"/></linearGradient><linearGradient id="pool" x2="0" y2="1"><stop stop-color="${haze}"/><stop offset="1" stop-color="${lake}"/></linearGradient></defs>
 <rect width="800" height="200" fill="url(#sky)"/>
 ${circle(618,74,66,light,.12)+circle(618,74,49,light,.19)+circle(618,74,35,light)}
 ${space?planet(120,81,.75):''}
 ${repeat(34,i=>circle(16+i*47%770,9+i*17%120,i%3*.6+.6,'white',.7))}
 <g class="drift" opacity=".56">${repeat(4,i=>at(98+i*185,49+(i%3)*26,path('M-70 0Q-42-8-34-8Q-8-41 15-12Q33-14 40-6L79 0Z','#fff'),.55+i%2*.48))}</g>
 ${path('M0 91L92 148L198 77L303 159L370 105L482 154L570 113L624 142L738 80L800 137V209H0Z',far)}
 ${path('M0 137Q110 108 205 159T405 175Q546 134 623 164L800 102V224H0Z',mid)}
 <rect y="188" width="800" height="102" fill="url(#pool)"/>
 ${repeat(26,i=>at(116+i*83%530,192+i*19%88,'<rect width="36" height="2" rx="1" fill="white" opacity=".42"/>'))}
 ${path('M0 201Q160 180 265 192Q399 168 513 188L800 178V203Q521 192 432 205Q366 208 282 201Z',mid)}
 ${pieces.slice(0,stage).filter((_,i)=>i!==1&&i!==4).join('')}
 ${path('M0 181Q72 225 136 226Q302 235 358 290H0ZM800 167Q764 216 640 222Q573 222 488 290H800Z',near)}
 ${repeat(18,i=>at(i%2?800-i*11:i*12,203+i*4,path('M-17 0L-7-21H-14L0-58L14-21H7L17 0Z',near),1.7-i*.068))}
 ${stage>=2?pieces[1]:''}${stage>=5?pieces[4]:''}
 <g class="float">${today.map((on,i)=>on?at(346+i*54,239,circle(0,0,20,near)+circle(0,0,17,light,.24)+charms[i]):'').join('')}</g>
 <g class="twinkle">${repeat(14,i=>circle(46+i*109%718,162+i*29%116,1+i%3,light,.85))}</g></svg>`;
}
export function worldPanel(s){
 const w=world(s),levels=w.levels;
 return `<section class="world-card"><div class="world-title"><div><div class="kicker">Your world · ${w.points} ${w.points===1?'point':'points'}</div><h2>${w.name}</h2></div><strong>${w.stage} / 9</strong></div>
 <div class="orbit"><canvas tabindex="0" aria-label="Rotate island with the left and right arrow keys"></canvas><div><button aria-label="Rotate left">↶</button><button aria-label="Rotate right">↷</button></div></div>
 <details><summary>Classic view</summary>${landscape(s,w)}</details>
 <div class="tabs" role="group" aria-label="Choose your world">${Object.entries(worlds).filter(([key])=>owned(key)).map(([key,[label]])=>`<button data-world="${key}" aria-pressed="${w.id===key}">${label}<small>${s.points[key]||0} pts</small></button>`).join('')}</div>
 <button class="link" data-shop>World shop</button>
 <div class="unlockline"><span>${w.stage===9?'All landmarks unlocked':`Next: ${w.items[w.stage]} · ${levels[w.stage]-w.points} ${levels[w.stage]-w.points===1?'point':'points'} left`}</span><progress max="${levels[w.stage]||levels[8]}" value="${Math.min(w.points,levels[8])}"></progress></div></section>`;
}
export function wireWorld(root,refresh){
 root.querySelectorAll('[data-shop]').forEach(b=>b.onclick=()=>document.dispatchEvent(new Event('open-shop')));
 root.querySelectorAll('[data-world]').forEach(btn=>btn.onclick=()=>{
   playTap('hero',btn.dataset.world);setHero(btn.dataset.world);refresh();root.querySelector('[aria-pressed=true][data-world]')?.focus({preventScroll:true});
 });
}
