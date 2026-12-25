import {currentSeasonId,threshold,MAX_XP} from '../journey.js';
import {trial} from '../trials.js';

const DAY = 86400000;
const pages = 'https://manavsonani0707.github.io';
const hex = bytes => Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');
const random = size => hex(crypto.getRandomValues(new Uint8Array(size)));
const digest = async text => hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))));
class Problem extends Error {
  constructor(message,status=400){super(message);this.status=status}
}
function check(ok,message,status){ if(!ok)throw new Problem(message,status) }

export default {
  async fetch(request,env,ctx){
    const url=new URL(request.url);
    const origin=request.headers.get('origin');
    if(origin && origin!==pages && origin!==url.origin)return new Response('Forbidden',{status:403});
    const headers={
      'Access-Control-Allow-Origin':origin||url.origin,'Vary':'Origin',
      'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'authorization, content-type',
      'Access-Control-Max-Age':'3600','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'
    };
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
    try {
      check(request.method==='POST' && request.headers.get('content-type')?.startsWith('application/json'),'Use JSON POST.',405);
      const size=Number(request.headers.get('content-length'));
      check(size>0 && size<=450000,'Save is too large or missing.',413);
      const body=await request.json().catch(()=>null);
      check(body && typeof body==='object' && !Array.isArray(body),'Invalid request.');
      const data=await handle(request,url.pathname.slice(5),body,env.DB,ctx);
      return Response.json(data,{headers});
    }catch(error){
      const known=error instanceof Problem;
      return Response.json({error:known?error.message:'Online play is unavailable. Try again later.'},{status:known?error.status:503,headers});
    }
  }
};

async function handle(req,action,input,db,ctx) {
  const now=Date.now(), season=currentSeasonId(now);
  const sql=(statement,...values)=>values.length?db.prepare(statement).bind(...values):db.prepare(statement);
  const date=new Date(now+19800000).toISOString().slice(0,10);
  async function limit(id,ceiling,period=3600000){
    const window=Math.floor(now/period);
    const result=await sql(`INSERT INTO counters(bucket,total,expires) VALUES(?,1,?)
      ON CONFLICT(bucket) DO UPDATE SET total=total+1 WHERE total<? RETURNING total`,
      id+':'+window,(window+1)*period,ceiling).first();
    check(result,'Limit reached. Please try later.',429);
  }
  function tidy(){
    ctx.waitUntil(db.batch(['counters','sessions','rooms'].map(table=>
      sql('DELETE FROM '+table+' WHERE rowid IN (SELECT rowid FROM '+table+' WHERE expires<=? LIMIT 50)',now)
    )));
  }
  if(action==='board'){
    const {results}=await sql(`SELECT p.alias,p.level,SUM(a.rp) AS rp,SUM(a.cup) AS cups
      FROM awards a JOIN players p ON a.player=p.alias WHERE a.season=?
      GROUP BY p.alias HAVING SUM(a.rp)>0 ORDER BY rp DESC,cups DESC,p.alias LIMIT 100`,season).all();
    return {season,results};
  }
  if(action==='register'||action==='login'){
    const ip=await digest((req.headers.get('CF-Connecting-IP')||'local')+'|'+date);
    await limit(action+':'+ip,action==='register'?10:50);
    const secret=action==='register'?random(24):input.secret;
    check(typeof secret==='string' && /^[0-9a-f]{48}$/.test(secret),'Check the 48 characters in your player key.');
    const rescue=await digest(secret);
    const alias=action==='register'?'Pine-'+random(5):(await sql('SELECT alias FROM players WHERE rescue=?',rescue).first())?.alias;
    check(alias,'That key did not match a player.',401);
    const token=random(32);
    const writes=[];
    if(action==='register')writes.push(sql('INSERT INTO players(alias,rescue) VALUES(?,?)',alias,rescue));
    writes.push(sql('INSERT INTO sessions(digest,player,expires) VALUES(?,?,?)',await digest(token),alias,now+30*DAY));
    await db.batch(writes);
    tidy();
    return {alias,token,secret:action==='register'?secret:undefined};
  }
  const bearer=req.headers.get('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/);
  check(bearer,'Sign in with your player key.',401);
  const sid=await digest(bearer[1]);
  const alias=(await sql('SELECT player FROM sessions WHERE digest=? AND expires>?',sid,now).first())?.player;
  check(alias,'Session expired. Sign in with your player key.',401);
  if(action==='logout'){
    await sql('DELETE FROM sessions WHERE digest=?',sid).run();
    return {ok:true};
  }
  if(action==='me'){
    const [player,wallet,rooms,history]=await db.batch([
      sql('SELECT revision,updated FROM players WHERE alias=?',alias),
      sql(`SELECT COALESCE(SUM(coins),0) AS balance, COALESCE(SUM(CASE WHEN season=? THEN rp ELSE 0 END),0) AS rp,
        COALESCE(SUM(cup),0) AS cups FROM awards WHERE player=?`,season,alias),
      sql(`SELECT code,mode,capacity,score,expires FROM entries JOIN rooms ON room=code
        WHERE player=? AND expires>? AND season=? ORDER BY expires DESC,rooms.rowid DESC LIMIT 20`,alias,now,season),
      sql(`WITH season_scores AS (
        SELECT player,season,SUM(rp) points,SUM(cup) cups FROM awards
        GROUP BY season,player HAVING SUM(rp)>0
      ), standings AS (
        SELECT *,ROW_NUMBER() OVER(PARTITION BY season ORDER BY points DESC,cups DESC,player) place
        FROM season_scores
      ) SELECT season,points,place FROM standings WHERE player=? ORDER BY season DESC LIMIT 120`,alias)
    ]);
    return {alias,season,...player.results[0],...wallet.results[0],history:history.results,rooms:rooms.results};
  }
  if(action==='load'){
    const p=await sql('SELECT revision,saved FROM players WHERE alias=?',alias).first();
    return {revision:p.revision,save:JSON.parse(p.saved)};
  }
  if(action==='save'){
    const {save,revision}=input;
    const p=save?.progression;
    check(Number.isSafeInteger(revision)&&revision>=0&&p&&Number.isInteger(p.cleared)&&p.cleared>=1&&p.cleared<=500&&
      Number.isInteger(p.xp)&&p.xp>=threshold(p.cleared)&&p.xp<=MAX_XP,'Invalid level or save.');
    await limit('save:'+alias,100);
    const writes=[sql(`UPDATE players SET saved=?,revision=revision+1,level=?,updated=? WHERE alias=? AND revision=?`,
      JSON.stringify(save),p.cleared,now,alias,revision)];
    // Self-reported daily activity can earn one small bonus per date. It never changes RP.
    const day=save.daily?.date;
    if(typeof day==='string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && Math.abs(Date.parse(day)-now)<2*DAY && save.history?.[day]===3){
      writes.push(sql(`INSERT OR IGNORE INTO awards(player,source,season,coins)
        SELECT alias,?,?,25 FROM players WHERE alias=? AND revision=? AND updated=? AND changes()=1`,
        'day-'+day,season,alias,revision+1,now));
    }
    const result=await db.batch(writes);
    check(result[0].meta.changes===1,'Cloud progress changed on another device. Download a copy before restoring.',409);
    return {revision:revision+1,updated:now,bonus:result[1]?.meta.changes?25:0};
  }

  const code=action==='create'?random(6).toUpperCase():input.code;
  check(typeof code==='string' && /^[A-F0-9]{12}$/.test(code),'Enter the 12-character room code.');
  if(action==='create'){
    check([2,4].includes(input.capacity)&&['normal','ranked'].includes(input.mode),'Choose room size and mode.');
    await limit('rooms:'+alias,12,DAY);
    const rated=input.mode==='ranked';
    const offset=parseInt(random(1),16)%12;
    const deck=Array.from({length:7},(_,i)=>trial((rated?90:5)+i*4,(i+offset)%12,rated?2:0));
    const [year,month]=season.split('-').map(Number);
    const expires=Math.min(now+DAY,Date.UTC(year,month+1,1)-19800000);
    await db.batch([
      sql('INSERT INTO rooms(code,season,mode,capacity,deck,expires) VALUES(?,?,?,?,?,?)',code,season,input.mode,input.capacity,JSON.stringify(deck),expires),
      sql('INSERT INTO entries(room,player) VALUES(?,?)',code,alias)
    ]);
    tidy();
  }else if(action==='join'){
    await limit('join:'+alias,40);
    await sql(`INSERT OR IGNORE INTO entries(room,player) SELECT code,? FROM rooms WHERE code=? AND season=? AND expires>?
      AND (SELECT COUNT(*) FROM entries WHERE room=code)<capacity`,alias,code,season,now).run();
  }else check(['room','submit'].includes(action),'Unknown action.',404);

  const room=await sql(`SELECT rooms.*,entries.score FROM rooms JOIN entries ON code=room
    WHERE code=? AND player=? AND season=? AND expires>?`,code,alias,season,now).first();
  check(room,'Room full, expired or unavailable. Check the code.',404);
  const deck=JSON.parse(room.deck);
  if(action==='submit'){
    const guesses=input.guesses;
    check(Array.isArray(guesses)&&guesses.length===7&&guesses.every(n=>Number.isInteger(n)&&n>=0&&n<4),'Answer all seven questions.');
    const score=deck.filter((item,i)=>item.answer===guesses[i]).length;
    // Only the last submission settles a full room. One award per player per room.
    await db.batch([
      sql('UPDATE entries SET score=? WHERE player=? AND room=? AND score IS NULL',score,alias,code),
      sql(`INSERT OR IGNORE INTO awards(player,source,season,coins,rp,cup)
        SELECT e.player,'room-'||r.code,r.season,CASE r.capacity WHEN 4 THEN 20 ELSE 10 END,
        CASE WHEN r.mode='normal' THEN 0 WHEN r.capacity=4 THEN 40 ELSE 20 END,1
        FROM rooms r JOIN entries e ON r.code=e.room WHERE r.code=? AND
        (SELECT COUNT(score) FROM entries WHERE room=r.code)=r.capacity AND e.score>0 AND
        e.score=(SELECT MAX(score) FROM entries WHERE room=r.code) AND
        (SELECT COUNT(*) FROM entries WHERE room=r.code AND score=e.score)=1`,code)
    ]);
  }
  const all=(await sql('SELECT player,score FROM entries WHERE room=? ORDER BY score DESC,player',code).all()).results;
  const complete=all.filter(row=>row.score!==null).length===room.capacity;
  const submitted=all.find(row=>row.player===alias).score!==null;
  const members=all.map(({player,score})=>complete?{player,score,winner:score===all[0].score&&score>0&&all[1]?.score!==score}:{player,done:score!==null});
  return {code,mode:room.mode,capacity:room.capacity,expires:room.expires,complete,members,submitted,
    questions:submitted?undefined:deck.map(({topic,question,choices,hint})=>({topic,question,choices,hint}))};
}
