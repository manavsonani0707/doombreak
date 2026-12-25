import {badge} from './badges.js';
import {localUser,account,SESSION,getState,subscribe,cleanSave,restoreSave,storageAvailable} from './state.js';
import {seasonName,seasonRank} from './journey.js';

// Set to the verified workers.dev origin after deployment. Do not accept URLs from players.
const CLOUD_ORIGIN='';
const service=location.hostname.endsWith('.workers.dev') || ['localhost','127.0.0.1'].includes(location.hostname)&&location.port==='8787'?location.origin:CLOUD_ORIGIN;
export const cloudReady=!!service;
const revKey=alias=>'doombreak-rev-'+alias;
const dirty=alias=>'doombreak-unsaved-'+alias;
const rev=alias=>Number(localStorage.getItem(revKey(alias))||0);
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const stamp=time=>time?new Date(time).toLocaleString():'No backup yet';
function download(name,content){
  const url=URL.createObjectURL(new Blob([content],{type:'application/octet-stream'}));
  const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
}
function reload(){
  try{sessionStorage.setItem('league-back','1')}catch{}
  location.reload();
}
async function api(action,data={},token=account()?.token){
  if(!service)throw Error('The online service has not been connected yet.');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),18000);
  try{
    const res=await fetch(service+'/api/'+action,{method:'POST',credentials:'omit',redirect:'error',signal:controller.signal,
      headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data)});
    const json=await res.json();
    if(!res.ok)throw Object.assign(Error(json.error||'Try again later.'),{status:res.status});
    return json;
  }catch(e){
    if(e.status)throw e;
    throw Error('Connection unavailable. Keep playing offline and try again later.');
  }finally{clearTimeout(timer)}
}
let timer,inFlight,issue='';
async function backup(){
  if(inFlight){await inFlight}
  const a=account();
  if(!a)return;
  const revision=rev(a.alias);
  inFlight=api('save',{revision,save:cleanSave(getState(),true)},a.token).then(r=>{
    if(account()?.token===a.token){
      localStorage.setItem(revKey(a.alias),String(r.revision));
      if(!timer)localStorage.removeItem(dirty(a.alias));
    }
    issue='';
    return r;
  }).catch(error=>{issue=error.message;throw error}).finally(()=>inFlight=null);
  return inFlight;
}
export function autoBackup(){
  if(!service||!account())return;
  const schedule=()=>{
    clearTimeout(timer);
    if(navigator.onLine)timer=setTimeout(()=>{timer=null;backup().catch(()=>{})},3000);
  };
  subscribe(()=>{try{localStorage.setItem(dirty(account().alias),'1')}catch{}schedule()});
  window.addEventListener('online',schedule);
  if(navigator.onLine&&localStorage.getItem(dirty(account().alias)))schedule();
}

export function onlinePanel(panel,openScores=false,backupOnly=false){
  let active=true,busy=false,roomTimer;
  const q=s=>panel.querySelector(s);
  const user=account();
  const on=(id,fn)=>{const b=q('#'+id);if(b)b.onclick=fn};
  function view(html){
    clearInterval(roomTimer);
    if(!active)return;
    panel.innerHTML='<section class="card db-online">'+html+'<p class="small" role="status" aria-live="polite"></p></section>';
    on('back',home);
  }
  const message=v=>{if(active){const field=q('[role=status]');field.dataset.connecting='no';field.textContent=v}};
  const back='<button class="link" id="back">Back to online</button>';
  async function run(fn){
    if(!active||busy)return;
    busy=true;message('Connecting…');
    const status=q('[role=status]');status.dataset.connecting='yes';
    try{await fn();if(status.isConnected&&status.dataset.connecting==='yes')message('')}
    catch(e){message(e.message)}
    finally{busy=false}
  }
  function localTools(){
    on('export',()=>download('DoomBreak-'+getState().daily.date+'.json',JSON.stringify(cleanSave(getState()))));
    on('import',()=>q('#file').click());
    if(q('#file'))q('#file').onchange=async e=>{
      const f=e.target.files?.[0];
      if(!f)return;
      try{
        if(f.size>500000)throw Error('Select a smaller save file.');
        const save=cleanSave(JSON.parse(await f.text()));
        if(active&&confirm('Replace this device’s current progress with level '+save.progression.cleared+'? Download your current backup first if needed.')){
          clearTimeout(timer);restoreSave(save);if(user)localStorage.setItem(dirty(user.alias),'1');reload();
        }
      }catch{message('Unable to restore. Choose a valid DoomBreak backup.')}
    };
    on('board',()=>run(board));
    on('register',()=>run(register));
    on('login',()=>run(login));
    on('logout',async()=>{
      if(!confirm('Return to guest mode? Keep your private player key so you can sign back in.'))return;
      clearTimeout(timer);
      localStorage.removeItem(SESSION);
      try{await api('logout',{},user.token)}catch{}
      reload();
    });
  }
  function home(){
    view(`<div class="db-split"><h1>Online league</h1>${service?'<button class="pill-btn" id="board">Top 100</button>':''}</div>
    ${!service?'<p>Online rooms and global rankings are unavailable until the server is connected. Create a challenge above to play by link.</p>':
      user?'<div class="db-split"><b>'+esc(user.alias)+'</b><button class="link" id="logout">Sign out</button></div><div id="info"></div>':
      '<p>Play with friends and recover your progress on another device. Create a player to copy your current progress into a separate account.</p>'}
    ${service?`<details ${user?'':'open'}><summary>${user?'Sign back in':'Player account'}</summary>
    <p class="small muted">Signed-in progress, daily completion dates and world scores sync to Cloudflare. Your custom habit text and chat stay on your device. Only your generated alias, level, online points and trophies appear on the leaderboard. Friends in your room can see your result.</p>
    ${!user?'<button class="pill-btn primary" id="register">Create player and back up</button>':''}
    <label>Private player key<input type="password" autocomplete="off" id="secret" placeholder="Paste your key" maxlength="60"></label><button class="pill-btn" id="login">Sign in and restore</button></details>`:''}`);
    if(backupOnly)view(`<h1>Backup and restore</h1>    <details class="local-save" open><summary>Device backup</summary>
      <p class="small">Your backup includes your habit history. Keep it private. It excludes account keys, online coins and rank.</p>
      <div class="play-tools"><button class="pill-btn" id="export">Download backup</button><button class="pill-btn" id="import">Restore file</button></div>
      <input hidden type="file" id="file" accept=".json,application/json"></details>
`);
    localTools();
    if(backupOnly)return;
    if(!service&&!localUser()){const button=document.createElement('button');button.className='pill-btn primary';button.textContent='Sign in on this device';button.onclick=()=>document.dispatchEvent(new Event('league-login'));if(localUser())q('.db-online p').prepend('Signed in on this device. ');q('.db-online p').after(button)}
    if(user&&service&&!openScores)run(dashboard);openScores=false;
  }
  async function register(){
    if(!storageAvailable())throw Error('Allow browser storage to create a player.');
    const data=await api('register');
    if(!active)return;
    view(`<h1>Keep this player key</h1><p>You are ${esc(data.alias)}. Anyone with this secret can open your account. You need it again after 30 days or if you clear browser data. We cannot recover a lost key.</p>
    <code class="player-key">${esc(data.secret)}</code>
    <button class="pill-btn" id="key">Download key</button>
    <button id="start" class="pill-btn primary">I’ve saved my key · Continue</button>`);
    on('key',()=>download('DoomBreak-'+data.alias+'-private.txt',data.alias+'\n'+data.secret));
    on('start',()=>run(async()=>{
      const save=cleanSave(getState(),true);
      const result=await api('save',{revision:0,save},data.token);
      if(active)activate(data,cleanSave(getState()),result.revision);
    }));
  }
  function activate(data,save,revision){
    clearTimeout(timer);
    restoreSave(save,data.alias);
    localStorage.setItem(revKey(data.alias),String(revision));
    localStorage.removeItem(dirty(data.alias));
    localStorage.setItem(SESSION,JSON.stringify({alias:data.alias,token:data.token}));
    reload();
  }
  async function login(){
    const secret=q('#secret').value.trim().toLowerCase();
    if(!secret)return message('Paste the key you saved when you joined.');
    const data=await api('login',{secret});
    const result=await api('load',{},data.token);
    if(!active)return;
    if(!result.save){
      if(!confirm('No cloud save yet. Start this player with your current progress?'))return;
      const r=await api('save',{revision:0,save:cleanSave(getState(),true)},data.token);
      if(active)activate(data,getState(),r.revision);
    }else if(confirm('Restore '+data.alias+' at level '+result.save.progression.cleared+'? This replaces any unsynced progress for this player on this device. Your separate guest save stays here.')){
      activate(data,result.save,result.revision);
    }
  }
  async function dashboard(){
    const info=q('#info');
    const data=await api('me');
    if(!active||!info.isConnected)return;
    const mismatch=rev(user.alias)!==data.revision;
    info.innerHTML=`<div class="league-line"><b>${badge(seasonRank(data.rp).name,35)} ${seasonRank(data.rp).name} · ${data.rp} RP</b><span>${data.cups} cups · ${data.balance} coins</span></div>
      <p class="small muted">Last cloud save · ${stamp(data.updated)}<br>${mismatch?'A newer save is available. Download a backup before restoring.':esc(issue)}</p>
      <div class="play-tools">${mismatch?'':'<button class="pill-btn" id="save">Back up now</button>'}
      <button class="pill-btn" id="restore">Restore cloud save</button></div>
      <p class="small muted">Back up a completed day for 25 online coins. These coins and online rank stay separate from offline Glow and rank.</p>
      ${data.history?.length?`<details><summary>Online season positions</summary>${data.history.map(r=>`<p>${esc(r.season)} · ${seasonName(r.season)} · #${Number(r.place)} · ${Number(r.points)} RP</p>`).join('')}</details>`:''}
      <h2>Play with friends</h2><p>Share a room code. Everyone answers the same seven questions before the deadline. Highest positive score wins a cup. Ties share the win.</p>
      <div class="play-tools"><select id="size" aria-label="Room size"><option value="2">2 players</option><option value="4">4 players</option></select>
      <select id="kind" aria-label="Match mode"><option value="normal">Normal</option><option value="ranked">Ranked</option></select><button class="pill-btn primary" id="create">Create room</button></div>
      <p class="small muted">Win 10 or 20 coins. Ranked wins also give 20 or 40 RP for two or four players respectively. Rooms close after 24 hours or when the season ends.</p>
      <label>Room code<input id="code" maxlength="12" placeholder="12 characters" autocomplete="off"></label>
      <button id="join" class="pill-btn">Join a room</button>
      ${data.rooms.length?'<h2>Recent rooms</h2>':''}
      ${data.rooms.map(r=>`<button class="bot-row db-split" data-code="${esc(r.code)}"><b>${esc(r.code)}</b><span>${esc(r.mode)} · ${r.score===null?'Play':'Results'}</span></button>`).join('')}`;
    on('save',()=>run(async()=>{clearTimeout(timer);timer=null;const r=await backup();await dashboard();message('Progress saved.'+(r.bonus?' +25 online coins!':''))}));
    on('restore',()=>run(async()=>{
      if(!confirm('Replace your current progress with the cloud save? Any unsynced changes will be lost.'))return;
      clearTimeout(timer);
      if(inFlight)await inFlight.catch(()=>{});
      const r=await api('load');if(active)activate(user,r.save,r.revision);
    }));
    on('create',()=>run(()=>openRoom('create',{capacity:+q('#size').value,mode:q('#kind').value})));
    on('join',()=>run(()=>openRoom('join',{code:q('#code').value.trim().toUpperCase()})));
    info.querySelectorAll('[data-code]').forEach(b=>b.onclick=()=>run(()=>openRoom('room',{code:b.dataset.code})));
  }
  async function board(){
    const data=await api('board');
    view(`${back}<h1>Top 100</h1><p>${esc(seasonName(data.season))} · Online ranked winners</p>
    ${data.results.length?data.results.map((p,i)=>`<div class="bot-row db-split"><div><b>${i+1}. ${esc(p.alias)}</b><br>Level ${p.level} · ${p.cups} cups</div><div>${badge(seasonRank(p.rp).name,30)} ${seasonRank(p.rp).name}<br>${p.rp} RP</div></div>`).join(''):'<p>Win a Ranked room to be the first on this board.</p>'}`);
  }
  async function openRoom(action,payload){
    const room=await api(action,payload);
    if(!active)return;
    const {code,questions,complete,members}=room;
    view(`${back}<div class="kicker">${esc(room.mode)} · ${room.capacity} players</div><h1>${esc(code)}</h1>
      <p>${complete?'Final results':'Share the code with friends. Finish by '+stamp(room.expires)+'.'}</p>
      ${members.map(m=>`<div class="db-split bot-row"><b>${esc(m.player)} ${m.player===user.alias?'(you)':''}</b><span>${complete?m.score+'/7 '+(m.winner?'★ Winner':''):m.done?'Finished':'Playing'}</span></div>`).join('')}
      ${room.submitted?'':`<button id="play" class="pill-btn primary">Answer seven questions</button>`}
      ${complete?'':'<button id="refresh" class="pill-btn">Refresh results</button>'}`);
    on('refresh',()=>run(()=>openRoom('room',{code})));
    const guesses=[];
    const left=()=>Math.max(0,Math.ceil((room.expires-Date.now())/1000));
    function tick(){
      const t=left();
      if(!t){view(back+'<p>Room closed.</p>');return}
      const text=[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(n=>String(n).padStart(2,'0')).join(':');
      if(q('time').textContent!==text)q('time').textContent=text;
    }
    function draw(){
      const card=questions[guesses.length];
      view(`<div class="kicker">${esc(code)} · ${guesses.length+1} / 7</div>
        Room closes in <time role="timer" translate="no"></time><p class="riddle">${esc(card.question)}</p>
        <div class="answers">${card.choices.map((v,i)=>`<button class="choice-btn" data-answer="${i}">${esc(v)}</button>`).join('')}</div>
        <details><summary>Show hint</summary>${esc(card.hint)}</details><button id="next" disabled class="pill-btn primary">${guesses.length===6?'Submit answers':'Next question'}</button>`);
      roomTimer=setInterval(tick,500);tick();if(!left())return;
      const buttons=panel.querySelectorAll('[data-answer]');
      let selected;
      buttons.forEach(b=>b.onclick=()=>{
        selected=+b.dataset.answer;
        buttons.forEach(x=>x.setAttribute('aria-pressed',x===b));
        q('#next').disabled=false;
      });
      on('next',()=>{
        if(selected===undefined||busy)return;
        if(guesses.length===6)run(()=>openRoom('submit',{code,guesses:[...guesses,selected]}));
        else {guesses.push(selected);draw()}
      });
    }
    on('play',draw);
  }
  const startBoard=openScores;home();
  if(startBoard&&service)run(board);
  return ()=>{active=false;clearInterval(roomTimer)};
}
