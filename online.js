import {getState,cleanSave,restoreSave,storageAvailable} from './state.js';

export function backupPanel(panel){
 let active=true;
 panel.innerHTML=`<section class="card db-backup"><h1>Backup and restore</h1>
 <p>Your game saves on this device when browser storage is available. A backup is a private file you can keep or restore on another device.</p>
 <div class="play-tools"><button class="pill-btn primary" id="export">Download backup</button><button class="pill-btn" id="import" ${storageAvailable()?'':'disabled'}>Restore file</button></div>
 <input hidden type="file" id="file" accept=".json,application/json"><p class="small" role="status" aria-live="polite"></p></section>`;
 const q=s=>panel.querySelector(s);
 const message=v=>{if(active&&q('[role=status]'))q('[role=status]').textContent=v};
 q('#export').onclick=()=>{
   try{
     const data=JSON.stringify(cleanSave(getState()));
     const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));
     const a=document.createElement('a');a.href=url;a.download='DoomBreak-'+getState().daily.date+'.json';document.body.appendChild(a);a.click();a.remove();
     setTimeout(()=>URL.revokeObjectURL(url),10000);message('Backup downloaded. Keep it private.');
   }catch{message('Could not download backup. Try another browser.')}
 };
 q('#import').onclick=()=>q('#file').click();
 q('#file').onchange=async e=>{
   const file=e.target.files?.[0];if(!file)return;
   try{
     if(file.size>500000)throw Error();
     const data=cleanSave(JSON.parse(await file.text()));
     if(!active)return;
     if(confirm('Replace this device’s current progress with this backup? Download your current backup first if needed.')){
       restoreSave(data);
       try{sessionStorage.setItem('league-back','1')}catch{}
       location.reload();
     }
   }catch{message('Unable to restore. Choose a valid DoomBreak backup.')}
   finally{if(active&&q('#file'))q('#file').value=''}
 };
 return ()=>{active=false};
}
