import {fresh} from './variety.js';
import {shuffle,range,int} from './extraGames.js';
const bits=[1,2,4,8];
const rotate=v=>(v<<1&15)|(v>>3);
export const pipeIcon={3:'└',6:'┌',12:'┐',9:'┘',5:'│',10:'─',0:'·'};
export function river(d){
 const n=d<4?4:d<8?5:6;
 const adjacent=i=>[i>=n?i-n:-1,i%n<n-1?i+1:-1,i<n*(n-1)?i+n:-1,i%n?i-1:-1];
 const route=fresh('river-plan',()=>{
   const path=[int(n)*n],seen=new Set(path);
   let budget=850;
   function carve(){
    if(--budget<0)return false;
    const tail=path.at(-1);
    if(tail%n===n-1&&path.length>=n*2+Math.floor(d*.8))return true;
    for(const j of shuffle(adjacent(tail))){
      if(j<0||seen.has(j))continue;
      path.push(j);seen.add(j);
      if(carve())return true;
      path.pop();seen.delete(j);
    }
    return false;
   }
   if(carve())return path;
   return range(n*n).map(i=>Math.floor(i/n)+(i%n)*(n)).map((v,i)=>Math.floor(i/n)%2?v%n+(n-1-i%n)*n:v);
 });
 const solution=range(n*n).map(()=>0);
 route.forEach((i,j)=>{
  const edges=adjacent(i);
  solution[i]=(j?bits[edges.indexOf(route[j-1])]:8)|(j===route.length-1?2:bits[edges.indexOf(route[j+1])]);
 });
 const fixed=new Set(shuffle(route).slice(0,Math.ceil(route.length/4)));
 const tiles=solution.map((v,i)=>{
   if(fixed.has(i))return v;
   for(let j=0,k=v?1+int(v===5||v===10?1:3):0;j<k;j++)v=rotate(v);
   return v;
 });
 function trace(){
   let at=route[0],inlet=8;const wet=new Set();
   while(at>=0&&!wet.has(at)&&tiles[at]&inlet){
     wet.add(at);
     const out=tiles[at]^inlet;
     if(at===route.at(-1)&&out===2)return {wet,ok:wet.size===route.length};
     const dir=bits.indexOf(out);at=adjacent(at)[dir];inlet=bits[(dir+2)%4];
   }
   return {wet,ok:false};
 }
 return {n,route,tiles,solution,trace,turn:i=>tiles[i]=rotate(tiles[i])};
}
