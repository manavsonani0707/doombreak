// Small painter's renderer. Static geometry is rebuilt only when the world changes.
export function island(box,w){
 const canvas=box.querySelector('canvas'),ctx=canvas.getContext('2d');
 if(!ctx){box.hidden=true;box.nextElementSibling.open=true;return}
 const [sky,haze,far,mid,near,water,light]=w.colors;
 const {sin,cos,PI}=Math,T=2*PI,faces=[];
 let seed=w.id.split('').reduce((a,c)=>a*17+c.charCodeAt(0),13);
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function face(points,color,shade=0){faces.push({points,color,shade})}
 const ring=(x,y,z,r,n=8)=>Array.from({length:n},(_,i)=>[x+r*cos(T*i/n),y,z+r*sin(T*i/n)]);
 function join(a,b,c){
  a.forEach((p,i)=>{const j=(i+1)%a.length;face([p,a[j],b[j],b[i]],c,.05+.26*(1+sin(i*T/a.length))/2)});
 }
 function shape(x,y,z,r,h,top,c,n=7){
  const a=ring(x,y,z,r,n),b=ring(x,y+h,z,top,n);
  join(a,b,c);if(top)face(b,c);
 }
 const rim=ring(0,0,0,4,24).map(([x,y,z])=>{const r=.95+random()*.1;return [x*r,y,z*r]});
 const belt=rim.map(([x,y,z])=>[x*.94,-.3,z*.94]);
 const rock=belt.map(([x,y,z])=>[x*.83,-1-random(),z*.83]);
 join(rim,belt,mid);join(belt,rock,near);
 rock.forEach((p,i)=>{
  const j=(i+1)%24;
  face([p,rock[j],[0,-3,0]],mid,.25+random()*.45);
  face([rim[i],rim[j],[0,0,0]],far,.03+random()*.09);
 });
 for(let k=0;k<4;k++){
  const x=k*1.5-2.4,r=.95+random()*.6,h=1.5+random()*1.5;
  shape(x,.01,-1.75,r,h,0,mid,6);
  shape(x,h*.7,-1.75,r*.31,h*.32,0,'#fffaed',6);
 }
 for(let i=0;i<78;i++){
  const a=T*random(),r=2.1+random()*1.58,x=r*cos(a),z=r*sin(a);
  if(z>1&&x>-.1&&x<1.25)continue;
  face([[x,.05,z],[x-.04,.06,z+.04],[x+.07,.1+random()*.13,z]],i%4?mid:light);
 }
 const pond=ring(.55,.09,1.1,1.38,18);
 face(pond,water);
 for(let i=0;i<23+w.stage;i++){
  const a=T*i/32,r=2.5+random()*.94,x=r*cos(a+1.96),z=r*sin(a+1.96),h=.34+random()*.6;
  if(z>1&&Math.abs(x)<1.9)continue;
  shape(x,.04,z,.08,h*.5,.065,near,4);
  shape(x,.18,z,h*.42,h,0,i%3?mid:near,6);
  shape(x,h*.6,z,h*.32,h*.78,0,i%3?far:mid,6);
 }
 for(let i=0;i<1+Math.floor(w.stage/3);i++){
  const x=[-1.55,1.8,-2.45,0][i],z=[.46,-.3,-.45,-.95][i];
  shape(x,0,z,.68,1,.58,'#ffdea1',8);
  shape(x,1,z,.85,.95,0,i%2?sky:near,8);
  shape(x,1.93,z,.055,.46,.045,light,4);
  face([[x,2.4,z],[x+.6,2.25,z],[x,2.13,z]],'#ff9861');
  for(let j=0;j<4;j++)shape(x+.57*cos(j*PI/2),.25,z+.57*sin(j*PI/2),.107,.4,.107,light,4)
 }
 for(let i=0;i<9;i++)shape(-1.7+i*.18,.09,1.1+i*.24,.23,.1,.22,'#db9d61',4);
 for(let i=0;i<1+w.stage;i++){
  const a=T*i/10,x=cos(a)*2.46,z=sin(a)*2.46;
  shape(x,0,z,.05,.48,.16,light,5);shape(x,.48,z,.16,.38,0,'#fffce6',5)
 }
 let yaw=.25,grab=null,frame,last=0,width,height,scale;
 const calm=()=>document.documentElement.hasAttribute('data-calm-motion')||matchMedia('(prefers-reduced-motion:reduce)').matches;
 function draw(time){
  const t=calm()?0:time*.001;
  const phase=yaw+.055*sin(t*.44),C=cos(phase),S=sin(phase);
  function project([x,y,z]){
   const front=x*S+z*C,depth=front*.89+y*.45;
   const f=scale*17/(17-depth);
   return [width/2+f*(x*C-z*S),height*.49+f*(front*.45-y*.89)+scale*.045*sin(t),depth];
  }
  function polygon(p,col,shade=0){
   ctx.beginPath();for(const [x,y] of p)ctx.lineTo(x,y);
   ctx.closePath();ctx.fillStyle=col;ctx.fill();
   if(shade){ctx.fillStyle='rgba(10,20,47,'+shade+')';ctx.fill()}
  }
  function disk(x,y,r,color){ctx.beginPath();ctx.arc(x,y,r,0,T);ctx.fillStyle=color;ctx.fill()}
  const g=ctx.createLinearGradient(0,0,0,height);g.addColorStop(0,sky);g.addColorStop(.62,haze);g.addColorStop(1,far);
  ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
  for(let i=0;i<5;i++)disk(.78*width,height*.24,(.206-i*.03)*height,i===4?'#fff9d8':'#fff6cc23');
  for(let i=1;i<69;i++)disk(width*(.37*i%1),height*(.19*i%1),.8+.6*sin(i*t*.1),'#ffffff99');
  for(let i=0;i<10;i++){
   const x=((i*78.2+t*3)%(width+140))-70,y=height*(.25+.23*sin(i*3.45)+.45*(i%2));
   for(let k=-2;k<=2;k++)disk(x+k*15,y,22-Math.abs(k)*5,'#ffffff30')
  }
  for(let i=0;i<2;i++){
   ctx.globalAlpha=.18+i*.11;
   polygon([[0,height],...Array.from({length:27},(_,k)=>[width*k/26,height*(.64+i*.16+.1*sin(k*1.41+i)+.035*sin(k*6.8))]),[width,height]],mid);
  }
  ctx.globalAlpha=1;
  const falling=[];
  for(let i=0;i<6;i++){
   const x=.18+i*.15;
   falling.push({points:[[x,.12,1.16],[x+.16,.12,1.16],[x+.16,.12,4],[x,.12,4]],color:water});
   for(let k=0;k<10;k++){
    const y=.12-k*.33;
    falling.push({points:[[x,y,4],[x+.155,y,4],[x+.155,y-.34,4],[x,y-.34,4]],color:(k+10-Math.floor(t*5+i))%7===0?'#f2feff':water});
   }
  }
  const queue=faces.concat(falling).map(f=>{
   const p=f.points.map(project);return {...f,p,d:p.reduce((a,v)=>a+v[2],0)/p.length};
  });
  // Keep coplanar surface patches above the base from every angle.
  const layer=f=>f.points.every(p=>p[1]<=0)?0:f.points.every(p=>p[1]===.09||p[1]===.12)?1:2;
  queue.forEach(f=>f.layer=layer(f));
  queue.sort((a,b)=>a.layer-b.layer||a.d-b.d);
  for(const f of queue)polygon(f.p,f.color,f.shade);
  for(let i=0;i<20;i++){
   const a=i*2.4+t*.15,[x,y]=project([3.7*cos(a),.45+.45*sin(t+i),3.7*sin(a)]);
   if(sin(a+phase)>0){disk(x,y,4,light+'55');disk(x,y,1.6,'white')}
  }
 }
 function loop(ms){
  if(ms-last>55){draw(ms);last=ms}
  if(!calm()&&!document.hidden)frame=requestAnimationFrame(loop)
 }
 function resize(){
  const d=Math.min(devicePixelRatio||1,2);
  width=canvas.clientWidth;height=canvas.clientHeight;scale=Math.min(width/9.7,height/7.9);
  canvas.width=width*d;canvas.height=height*d;ctx.setTransform(d,0,0,d,0,0);draw(performance.now());
 }
 const ob=new ResizeObserver(resize);ob.observe(canvas);resize();
 const rotate=x=>{yaw+=x;draw(performance.now())};
 canvas.onpointerdown=e=>{grab=e.clientX;canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(grab!=null){rotate((grab-e.clientX)*.013);grab=e.clientX}};
 canvas.onlostpointercapture=()=>grab=null;
 canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();rotate(e.key==='ArrowLeft'?-.36:.36)}};
 box.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>rotate(i?.48:-.48));
 const restart=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(loop)};
 const motion=new MutationObserver(restart);motion.observe(document.documentElement,{attributeFilter:['data-calm-motion']});
 document.addEventListener('visibilitychange',restart);restart();
 return ()=>{motion.disconnect();document.removeEventListener('visibilitychange',restart);ob.disconnect();cancelAnimationFrame(frame)};
}
