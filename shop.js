import {getState,prismPrices,prices,owned,purchase,setHero,scoreboard} from './state.js';
import {world} from './worlds.js';
import {SQUAD_HEROES,renderHeroSvg} from './mascot.js';
import {seasonRank} from './journey.js';
import {badge} from './badges.js';
import {cloudReady} from './online.js';
const coin='<span class="coin" aria-hidden="true">✦</span>';
export function shop(panel,navigate){
 const s=getState(),balance=s.progression.coins;
 panel.innerHTML=`<section class="card store"><div class="db-split"><h1>World shop</h1><strong>${coin} ${balance} Glow · ◈ ${s.progression.prisms} Prisms</strong></div>
 <p class="small muted">Win games and finish daily tasks to earn Glow. Unlock a companion and their world together. Your old world progress is saved.</p>
 <p class="small">Start with 100 Prisms. Earn 3 for all three daily leagues, 5 per boss and 8 at 5, 15, 30 and 50 ranked wins each season.</p><div class="shelves">${SQUAD_HEROES.map(({id,name})=>{
 const w=world({...s,heroId:id}),[sky,haze,far,mid,near]=w.colors;
 const active=s.heroId===id,paid=owned(id),cost=prices[id];
 return `<article class="bundle ${active?'chosen':''}" style="--zen:${sky};--dawn:${haze};--far:${far};--ridge:${mid};--floor:${near}">
 <div class="panorama">${renderHeroSvg(id,'happy',74)}</div>
 <strong translate="no">${name}</strong><small translate="no">${w.name}</small>
 <button class="pill-btn ${paid?'':'price'}" data-pack="${id}" ${active?'disabled':''}>${active?'Equipped':paid?'Equip':coin+' '+cost+' Glow'}</button>${paid?'':`<button class="pill-btn prism" data-pack="${id}" data-gem>◈ ${prismPrices[id]} Prisms</button>`}</article>`
 }).join('')}</div></section>`;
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
 const ranked=getState().rankMode==='ranked';
 const rows=scoreboard().sort((a,b)=>ranked?b.rp-a.rp||b.level-a.level:b.level-a.level||b.wins-a.wins);
 panel.innerHTML=`<section class="card"><div class="db-split"><h1>Scoreboard</h1><button class="pill-btn" id="global">Top 100 · Online</button></div>
 <p class="small muted">${ranked?'This device · Ranked points this season':'This device · Level and total wins'}</p>
 <div class="leaders">${rows.slice(0,100).map((r,i)=>`<div class="bot-row db-split ${r.current?'me':''}"><b>#${ranked?(r.rp?rows.findIndex(a=>a.rp===r.rp)+1:"—"):i+1} <span translate="no"></span> ${r.current?'· You':''}</b>
 <div>${ranked?badge(seasonRank(r.rp).name,30)+seasonRank(r.rp).name+' · '+r.rp+' RP':'Level '+r.level+' · '+r.wins+' wins'}</div></div>`).join('')}</div>
 ${rows.length<2?'<p>Make another device profile to compare scores here.</p>':''}
 <button class="link" id="player-link">Player menu</button>
 ${cloudReady?'':'<p class="small muted">Global scores are waiting for server setup.</p>'}</section>`;
 panel.querySelectorAll('.leaders b span').forEach((e,i)=>e.textContent=rows[i].name);
 panel.querySelector('#global').onclick=()=>draw(cloudReady?'global':'online');
 panel.querySelector('#player-link').onclick=()=>document.getElementById('profile').click();
}
