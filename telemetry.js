const API='https://countapi.mileshilliard.com/api/v1';
const ROOT='doombreak_1500821379_7c2b41';
const KEYS={players:ROOT+'_browsers',plays:ROOT+'_game_starts',installs:ROOT+'_pwa_installs'};
async function request(action,key){const response=await fetch(API+'/'+action+'/'+encodeURIComponent(key),{mode:'cors',cache:'no-store'});if(response.status===404&&action==='get')return 0;if(!response.ok)throw new Error('Counter unavailable');const data=await response.json();const value=Number(data.value);if(!Number.isFinite(value)||value<0)throw new Error('Invalid counter response');return value}
function firstBrowser(){try{return localStorage.getItem('db11-counted-browser')==='1'}catch{return false}}
function markBrowser(){try{localStorage.setItem('db11-counted-browser','1')}catch{}}
export async function trackPlay(){const tasks=[request('hit',KEYS.plays)];if(!firstBrowser())tasks.push(request('hit',KEYS.players).then(markBrowser));await Promise.allSettled(tasks)}
export async function trackInstall(){try{if(localStorage.getItem('db11-counted-install')==='1')return;const count=await request('hit',KEYS.installs);localStorage.setItem('db11-counted-install','1');return count}catch{return null}}
export async function publicStats(){const pairs=await Promise.all(Object.entries(KEYS).map(async([name,key])=>[name,await request('get',key)]));return Object.fromEntries(pairs)}
