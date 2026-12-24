import {pref} from './interface.js';
import {followLanguage} from './languages.js';
import {phrases} from './phrases.js';
import {regional,extend} from './regional.js';
const languages=['en','gu','hi','zh','es','fr','bn','mr'];
phrases.push(...regional);extend(phrases);
let lang='en', translator, serial=0, cache=new Map(), map, matcher;
const originals=new WeakMap();
const keys=phrases.map(row=>row[0]);
const fields=['placeholder','aria-label','title'];
const blocked='script,style,textarea,code,[translate=no],.mine,#question,#name-microHabit[data-custom],#record[data-custom],#studio strong,.brand-name,.player-key,.letters';
function rebuild(){
 const index=languages.indexOf(lang);
 map=new Map(phrases.map(row=>[row[0].toLowerCase(),row[index]]));
 const words=keys.filter(k=>k!=='You'&&map.get(k.toLowerCase())).sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
 matcher=new RegExp('(^|[^A-Za-z])('+words.join('|')+')(?![A-Za-z])','gi');
}
function render(node,key='text'){
 const text=key==='text',element=text?node.parentElement:node;
 if(!element||element.closest(blocked))return;
 const read=()=>text?node.data:node.getAttribute(key);
 const value=read();
 if(!value)return;
 if(!originals.has(node))originals.set(node,{});
 const data=originals.get(node);
 if(data[key]?.version===serial&&data[key].last===value&&data[key].model===!!translator)return;
 const original=data[key]?.last===value?data[key].original:value;
 const src=original.trim();
 if(!/[a-zA-Z]{2}/.test(src)||/^(Pine-[\da-f]+|[A-F0-9]{12}|[A-Fa-f0-9]{48}|DoomBreak|Frosta)$/.test(src))return;
 const write=output=>{
   if(!node.isConnected)return;
   const last=original.replace(src,()=>output);
   data[key]={original,last,version:serial,model:!!translator};
   if(last===read())return;
   if(text)node.data=last;else node.setAttribute(key,last);
 };
 if(lang==='en')return write(src);
 const exact=map.get(src.toLowerCase());
 if(exact)return write(exact);
 const template=map.get(src.toLowerCase().replace(/\d+/g,'#'));
 if(template){
   const numbers=src.match(/\d+/g)||[];
   return write(template.replace(/#/g,()=>numbers.shift()||'#'));
 }
 const local=src.replace(matcher,(_,before,match)=>before+(map.get(match.toLowerCase())||match));
 write(local);
 if(!translator||!/[A-Za-z]{2,}/.test(local)||element.closest('[data-world],.calendar,.rank-row,.ink-sample,.spelled,.tile-mark,.player-summary,.level-rail,.brand,#f-log .mine')||src.includes('@'))return;
 const entry=data[key],version=serial;
 if(!cache.has(src)){
   if(cache.size>750)cache.clear();
   cache.set(src,translator.translate(src).catch(()=>null));
 }
 cache.get(src).then(result=>{
   if(result&&version===serial&&entry===data[key]&&entry.last===read())write(result);
 });
}
function scan(root){
 if(root.nodeType===3)return render(root);
 if(root.nodeType!==1)return;
 const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 while(walk.nextNode())render(walk.currentNode);
 for(const element of [root,...root.querySelectorAll('[aria-label],[placeholder],[title]')]){
   for(const attr of fields)if(element.hasAttribute(attr))render(element,attr);
 }
}
function full(){scan(document.body)}
export async function changeLanguage(next,initial=false){
 const version=++serial;
 lang=languages.includes(next)?next:'en';
 if(!initial)followLanguage(lang);
 translator?.destroy?.();translator=null;cache=new Map();
 rebuild();
 if(!initial||lang!=='en')full();
 if(lang==='en'||!('Translator' in window))return;
 try{
   const pair={sourceLanguage:'en',targetLanguage:lang};
   if(initial&&await Translator.availability(pair)!=='available')return;
   if(serial!==version)return;
   const pack=await Translator.create(pair);
   if(serial!==version)return pack.destroy?.();
   translator=pack;full();
 }catch{/* Built-in strings work without a browser translation model. */}
}
export function startLanguages(){
 changeLanguage(pref('lang','en'),true);
 new MutationObserver(records=>{
   if(lang==='en')return;
   for(const r of records){
     if(!r.target.isConnected)continue;
     if(r.type==='childList')r.addedNodes.forEach(scan);
     else if(r.type==='characterData')render(r.target);
     else render(r.target,r.attributeName);
   }
 }).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:fields});
}
