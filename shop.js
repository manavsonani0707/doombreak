import {getState,prismPrices,prices,owned,purchase,setHero,ornaments,decorate} from './state.js';
import {world} from './worlds.js';
import {SQUAD_HEROES,renderHeroSvg} from './mascot.js';
import {cloudReady,onlinePanel} from './online.js';
const coin='<span class="coin" aria-hidden="true">✦</span>';
export function shop(panel,navigate){
 const s=getState(),balance=s.progression.coins;
 panel.innerHTML=`<section class="card store"><div class="db-split"><h1>World shop</h1><strong>${coin} <span data-balance="coins">${balance}</span> Glow · ◈ <span data-balance="prisms">${s.progression.prisms}</span> Prisms</strong></div>
 <p class="small muted">Win games and finish daily tasks to earn Glow. Unlock a companion and their world together. Your old world progress is saved.</p>
 <p class="small">Start with 100 Prisms. Earn 3 for all three daily leagues, 5 per boss and 8 at 5, 15, 30 and 50 ranked wins each season.</p><div class="shelves">${SQUAD_HEROES.map(({id,name})=>{
 const w=world({...s,heroId:id}),[sky,haze,far,mid,near]=w.colors;
 const active=s.heroId===id,paid=owned(id),cost=prices[id];
 return `<article class="bundle ${active?'chosen':''}" style="--zen:${sky};--dawn:${haze};--far:${far};--ridge:${mid};--floor:${near}">
 <div class="panorama">${renderHeroSvg(id,'happy',74)}</div>
 <strong translate="no">${name}</strong><small translate="no">${w.name}</small>
 <button class="pill-btn ${paid?'':'price'}" data-pack="${id}" ${active?'disabled':''}>${active?'Equipped':paid?'Equip':coin+' '+cost+' Glow'}</button>${paid?'':`<button class="pill-btn prism" data-pack="${id}" data-gem>◈ ${prismPrices[id]} Prisms</button>`}</article>`
 }).join('')}</div></section>`;
 panel.insertAdjacentHTML('beforeend',`<section class="card"><h2>Island decorations</h2><p>Wear one decoration across all your islands.</p>${Object.entries(ornaments).map(([id,[title,key,cost,icon]])=>`<div class="db-split bot-row"><strong>${icon} ${title}</strong><button class="pill-btn" data-decor="${id}" ${!s.progression.decor.includes(id)&&s.progression[key]<cost?'disabled':''}>${s.progression.decor.includes(id)?s.progression.wear===id?'Remove':'Equip':cost+' '+(key==='coins'?'Glow':'Prisms')}</button></div>`).join('')}<p role="status"></p></section>`);
 panel.querySelectorAll('[data-decor]').forEach(b=>b.onclick=()=>{
  const id=b.dataset.decor;
  if(!s.progression.decor.includes(id)&&!confirm('Buy '+ornaments[id][0]+' for '+b.textContent+'?'))return;
  if(!decorate(id)){panel.querySelector('[role=status]').textContent='Reload to check your balance.';return}
  navigate('garden');
 });
 panel.querySelectorAll('[data-pack]').forEach(btn=>btn.onclick=()=>{
   const gems=btn.hasAttribute('data-gem'),key=gems?'prisms':'coins',balance=s.progression[key],currency=gems?'Prisms':'Glow';
   const id=btn.dataset.pack,cost=(gems?prismPrices:prices)[id],w=world({...s,heroId:id});
   if(owned(id)){setHero(id);navigate('garden');return}
   const dialog=document.createElement('dialog'),enough=balance>=cost;
   dialog.className='purchase';
   dialog.innerHTML=`<h2 translate="no">${SQUAD_HEROES.find(h=>h.id===id).name}</h2>
    <p translate="no">${w.name} · ${w.stage} / 9</p>
    <p>${enough?'Unlock both for '+cost+' '+currency+'?':'Earn '+(cost-balance)+' more '+currency}</p>
    <p class="small muted">${balance} ${currency} ${enough?' → '+(balance-cost)+' '+currency:''}</p>
    <div class="play-tools"><button class="pill-btn" id="cancel-buy">Cancel</button>
    <button class="pill-btn primary" id="confirm-buy">${enough?'Unlock and equip':'Browse games'}</button></div><p role="alert"></p>`;
   panel.append(dialog);dialog.onclose=()=>dialog.remove();
   dialog.querySelector('#cancel-buy').onclick=()=>dialog.close();
   dialog.querySelector('#confirm-buy').onclick=()=>{
    if(!enough){dialog.close();navigate('gym');return}
    if(!purchase(id,key)){dialog.querySelector('[role=alert]').textContent='Could not save. Reload and check your balance.';return}
    dialog.close();document.dispatchEvent(new Event('purchase-saved'));navigate('garden');
   };
   dialog.showModal();
 });
}
export function scores(panel,draw){
 if(cloudReady)return onlinePanel(panel,true);
 panel.innerHTML=`<section class="card"><div class="kicker">World scoreboard</div><h1>Top 100</h1><p>The ranking server isn’t connected yet. Only signed-in players who win online ranked matches will appear here.</p><p class="muted">Guest scores, device profiles and friendly matches stay off the board.</p><button class="pill-btn" id="custom-room">Challenge a friend</button></section>`;
 panel.querySelector('button').onclick=()=>draw('friend');
}
