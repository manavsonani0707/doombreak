import {STORAGE_KEY,getState,getProgression,devicePlace} from './state.js';
import {seasonName,seasonRank} from './journey.js';
import {badge} from './badges.js';
const key=STORAGE_KEY+':portrait';
const cast=[
 ['Mochi','#ffc4dc','#fff4e7','<rect x="16" y="2" width="12" height="32" rx="6"/><rect x="36" y="2" width="12" height="32" rx="6"/>'],
 ['Bamboo','#6ddaca','#fff','<circle fill="#233340" cx="15" cy="20" r="10"/><circle fill="#233340" cx="49" cy="20" r="10"/>'],
 ['Roo','#ffd77e','#e8873e','<path d="M12 32 9 7 28 20H36L55 7 52 32"/>'],
 ['Lumi','#aea2ff','#98edff','<path d="M32 22V8" stroke="#fff" stroke-width="3"/><circle cx="32" cy="8" r="5" fill="#ffef83"/><rect x="5" y="29" width="54" height="15" rx="7"/>'],
 ['Sunny','#ffae7e','#ffe07b','<circle cx="32" cy="34" r="29" fill="#c35731"/>'],
 ['Drift','#86d2ff','#a197e5','<path d="M20 22Q-6 7 8 39L18 41M44 22Q70 7 56 39L46 41"/>']
];
function portrait(i){
 const [name,bg,fur,ears]=cast[i];
 return `<svg viewBox="0 0 64 64" role="img" aria-label="${name}"><rect width="64" height="64" fill="${bg}"/><g fill="${fur}">${ears}<rect x="10" y="17" width="44" height="38" rx="${i===3?11:18}"/></g>
 ${i===1?'<path d="M22 34h1m18 0h1" stroke="#233340" stroke-width="15" stroke-linecap="round"/>':i===3?'<rect x="14" y="24" width="36" height="24" rx="10" fill="#283750"/>':'<ellipse cx="32" cy="43" rx="12" ry="9" fill="#fff" opacity=".5"/>'}
 <g fill="${[1,3].includes(i)?'#fff':'#282133'}"><ellipse cx="23" cy="34" rx="2.5" ry="3.6"/><ellipse cx="41" cy="34" rx="2.5" ry="3.6"/></g>
 <path d="M28 41Q32 46 36 41" stroke="${i===3?'white':'#282133'}" stroke-width="2.3" stroke-linecap="round" fill="none"/>
 <path d="M16 41h3m26 0h3" stroke="#ff8291" stroke-width="3" stroke-linecap="round"/></svg>`
}
function read(){try{return localStorage.getItem(key)||'0'}catch{return '0'}}
function image(value){
 return /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(value)?`<img src="${value}" alt="Profile photo">`:portrait(/^[0-5]$/.test(value)?Number(value):0);
}
export function face(){return '<span class="pf-face">'+image(read())+'</span>'}
export function refreshFace(){
 const btn=document.getElementById('profile');
 btn.querySelector('svg')?.remove();btn.querySelector('.pf-face')?.remove();
 btn.insertAdjacentHTML('afterbegin',face());
}
export function editFace(display,back,menu){
 const original=read();
 let choice=original,version=0;
 display('Profile picture',`<div class="pf-edit"><div id="preview-face" class="pf-face">${image(original)}</div>
 <div class="pf-choices">${cast.map(([name],i)=>`<button data-face="${i}" aria-pressed="${original===String(i)}">${portrait(i)}<small translate="no">${name}</small></button>`).join('')}</div>
 <label class="pill-btn">Choose photo<input type="file" id="new-face" accept="image/png,image/jpeg,image/webp"></label>
 <p class="small muted">JPG, PNG or WebP up to 8 MB. Photos stay in this browser and are excluded from backups. Choose an avatar to replace a photo.</p>
 <p role="status" id="face-status"></p><button class="pill-btn primary" id="save-face">Save picture</button>${back}</div>`);
 const root=document.querySelector('.pf-edit'),q=id=>root.querySelector(id);
 const save=q('#save-face'),status=q('#face-status');
 function select(v){
  choice=v;save.disabled=false;status.textContent='';q('#preview-face').innerHTML=image(v);
  root.querySelectorAll('[data-face]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.face===v));
 }
 root.querySelectorAll('[data-face]').forEach(b=>b.onclick=()=>{version++;select(b.dataset.face)});
 q('#new-face').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  e.target.value='';const current=++version;save.disabled=true;
  let url;
  try{
   if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8388608)throw Error();
   const img=new Image();url=URL.createObjectURL(file);img.src=url;await img.decode();
   if(current!==version||!root.isConnected)return;
   const w=img.naturalWidth,h=img.naturalHeight,d=Math.min(w,h);
   if(!d||w*h>50000000)throw Error();
   const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
   const ctx=canvas.getContext('2d');ctx.fillStyle='#dceaf8';ctx.fillRect(0,0,192,192);
   ctx.drawImage(img,(w-d)/2,(h-d)/2,d,d,0,0,192,192);
   select(canvas.toDataURL('image/jpeg',.86));
  }catch{if(current===version){save.disabled=false;status.textContent='Try a smaller JPG, PNG or WebP photo.'}}
  finally{if(url)URL.revokeObjectURL(url)}
 };
 save.onclick=()=>{
  try{localStorage.setItem(key,choice)}catch{status.textContent='Storage full. Your old picture is unchanged.';return}
  refreshFace();menu();
 };
}
export function honors(){
 const s=getState(),p=getProgression(),days=Object.values(s.history).filter(n=>n===3).length;
 const list=[
 ['First light',s.stats.scrollCravingsBeat,1,'resets'],['Puzzle trail',s.stats.gamesPlayed,10,'puzzles solved'],
 ['Steady rhythm',s.best,7,'best streak'],['Full circle',days,30,'complete days'],
 ['Explorer',Object.keys(s.played||{}).length,25,'different games won'],['Rival runner',s.progression.botWins||0,5,'bot wins'],
 ['Guardian',p.level,5,'journey level'],['Collector',s.progression.owned.length,4,'worlds purchased'],
 ['Summit',p.level,500,'journey level'],['Constellation',Object.keys(s.progression.cups).length,10,'trophies']];
 const current=devicePlace(p.season.id,p.season.rankedPoints);
 const past=s.progression.past;
 return `<div class="honors"><div class="db-split"><b>Lifetime medals</b><strong>${list.filter(([,v,n])=>v>=n).length} / ${list.length}</strong></div>
 ${list.map(([name,v,n,unit],i)=>`<div class="medal ${v>=n?'earned':''}"><div aria-hidden="true">${'✦✧♨◉✈⚑♜❖▲★'[i]}</div><div><b>${name} ${v>=n?'✓':''}</b><small>${Math.min(n,v)} / ${n} ${unit}</small><progress max="${n}" value="${Math.min(n,v)}"></progress></div></div>`).join('')}
 <h3>Season history</h3><p class="small muted">Device positions use ranked points. Ties share a place. A dash means no recorded position.</p>
 ${[{id:p.season.id,place:current,points:p.season.rankedPoints,wins:p.season.rankedWins},...past].map(r=>`<div class="medal earned">${badge(seasonRank(r.points).name,40)}<div><b translate="no">${seasonName(r.id)}</b><small>${r.id} · ${seasonRank(r.points).name}</small><small>${r.place?'#'+Number(r.place):'—'} · ${Number(r.points)} RP · ${Number(r.wins)} wins</small></div></div>`).join('')}</div>`
}
