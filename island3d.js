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
 // Each region has its own skyline. Landmarks use the same camera as the terrain.
 const ivory='#fff3cf',gold='#ffc457',red='#f36552';
 function jewel(x,y,z,r,c){
  shape(x,y-r,z,0,r,r,c,8);shape(x,y,z,r,r,0,c,8);
 }
 function band(x,y,z,r,c,slope=0){
  const point=(i,r)=>[x+r*cos(i*T/32),y+r*sin(i*T/32),z+r*sin(i*T/32)*slope];
  for(let i=0;i<32;i++)face([point(i,r),point(i+1,r),point(i+1,r-.09),point(i,r-.09)],c);
 }
 function flag(x,y,z,c){
   shape(x,y,z,.04,.78,.035,ivory,4);
   face([[x,y+.76,z],[x+.74,y+.55,z],[x,y+.36,z]],c);
 }
 function tree(x,z,h,c){
  shape(x,0,z,.12,h,.08,'#683e33',5);
  shape(x,h*.65,z,.35*h,.35*h,.68*h,c);
  shape(x,h,z,.68*h,h*.72,.05,c);
 }
 function boat(x,z,scale){
  const v=(a,b)=>[x+a*scale,.2+b*scale,z];
  face([v(-.72,0),v(.72,0),v(.43,-.2),v(-.43,-.2)],near);
  shape(x,.18,z,.025,1.28*scale,.02,near);
  face([v(.03,.09),v(.03,1.25),v(.74,.1)],ivory);
  face([v(-.06,.09),v(-.06,1),v(-.56,.11)],red);
 }
 const many=(n,fn)=>{for(let i=0;i<n;i++)fn(i)};
 const scatter=(n,fn)=>many(n,i=>{const a=i*T/n,r=2.7+random()*.68;fn(r*cos(a),r*sin(a),i)});
 const peak=(x,z,h,c)=>{shape(x,0,z,h*.49,h,0,c,5);shape(x,h*.65,z,h*.18,h*.37,0,'#ebf9ff',5)};
 switch(w.id){
 case 'neutral':
  face(ring(.55,.09,1.1,1.38,18),water);
  scatter(15,(x,z,i)=>{if(z<.4||Math.abs(x)>2)tree(x,z,.66+random()*.76,i%3?mid:near)});
  shape(-.9,0,-.35,1.24,1.15,1.17,ivory,6);
  shape(-.9,1.14,-.35,1.48,1.36,0,'#da6749',6);
  shape(-.9,0,.72,.36,.9,.33,'#994f37',6);
  shape(-1.6,1.5,-.65,.18,.92,.19,near,4);
  many(9,i=>shape(-1.7+i*.18,.09,1.1+i*.24,.23,.1,.22,'#db9d61',4));
  break;
 case 'doom':
  many(3,k=>shape(0,.36*k,0,2.58-.44*k,.36,2.44-.44*k,near,4));
  many(5,i=>{
    const x=i===4?0:1.35*(i%2?1:-1),z=i===4?0:i<2?-1.25:1.25,h=i===4?2.7:i<2?2:1.4;
    shape(x,.25,z,.63,h,.42,mid,6);shape(x,h+.25,z,.49,.12,.5,light,6);
    shape(x,h+.37,z,.49,.75,0,near,6);
  });jewel(0,1.92,1.06,.45,light);break;
 case 'thor':
  many(3,i=>peak((i-1)*1.8,-1.34,2+random(),near));
  many(5,i=>{const x=(i-2)*1.34,h=.66+.78*(i%2);
   shape(x,0,.6,.53,h,.42,mid,6);shape(x,h,.6,.5,.15,.5,gold,6)});
  face([[.32,3.8,.9],[-.92,2,.9],[-.2,2,.9],[-.6,.98,.9],[.92,2.48,.9],[.2,2.48,.9]],light);
  break;
 case 'cap':
  face(ring(0,.09,0,3.8,20),water);
  many(2,i=>{const x=i?1.6:-1.6;shape(x,0,-.8,.84,1.7,.68,ivory,8);shape(x,1.7,-.8,.91,.3,.85,red,8);flag(x,2,-.8,gold)});
  many(10,i=>shape(-1.55+i*.35,.1,-.8,.31,.9,.29,near,4));
  boat(-1,1.75,1.36);boat(1.85,.92,.83);break;
 case 'kite':
  for(const x of [-2.3,2.3]){
   many(6,i=>shape(x,.32*i,-.45,1.31-.09*i,.33,1.27-.09*i,i%2?mid:near,6));
   flag(x,1.9,-.4,light);
  }
  many(16,i=>{const x=-2.25+.3*i;shape(x,1+.16*x*x,-.4,.25,.11,.24,ivory,4)});
  face([[-.1,3.45,1],[.55,2.96,1],[-.1,2.1,1],[-.75,2.96,1]],gold);
  face([[-.1,3.45,1],[-.1,2.1,1],[-.75,2.96,1]],red);
  many(6,i=>jewel(-.1+.13*sin(i),2.06-.19*i,1,.075,light));break;
 case 'forge':
  many(3,i=>{const x=1.45*(i-1),h=2+i*.54;
   shape(x,0,-1,.66,h,.37,near,8);shape(x,h,-1,.44,.2,.45,'#e99251',8);face(ring(x,h+.21,-1,.35),light)});
  shape(0,0,1,1.33,.78,1.54,'#af5936',10);face(ring(0,.79,1,1.32,10),'#ffc13c');
  scatter(12,(x,z)=>jewel(x,.26,z,.26,'#e4874d'));break;
 case 'veil':
  band(0,1.85,-.72,1.64,light);band(0,1.85,-.72,1.31,gold);
  jewel(0,1.83,-.72,.91,'#eaafff');
  scatter(13,(x,z)=>{const h=.5+random()*1.26;shape(x,0,z,.42,h,0,z>0?mid:light,5)});
  many(6,i=>shape(0,i*.13,2.8-i*.46,1,.14,.99,near,4));break;
 case 'dusk':
  face(ring(0,.09,0,3.75,20),water);
  shape(-.75,0,-.63,1.84,.64,1.22,near);
  many(5,i=>shape(-.75,.64+i*.42,-.63,.78-i*.063,.43,.72-i*.063,i%2?red:ivory,10));
  shape(-.75,2.74,-.63,.68,.16,.68,near);shape(-.75,2.9,-.63,.37,.53,.37,light);shape(-.75,3.43,-.63,.58,.46,0,red);
  boat(1.57,1,1);many(8,i=>shape(-1.5,.09,.05+i*.42,.39,.21,.39,'#cc9764',4));break;
 case 'crag':
  for(const x of [-1.45,1.45]){many(4,i=>shape(x,i*.51,-.62,.73,.54,.67,i%2?mid:near,6));tree(x*1.62,.8,1.12,'#4e8b45')}
  many(7,i=>shape(-1.47+i*.49,1.89+sin(i*PI/6)*.49,-.62,.59,.6,.57,mid,5));
  many(7,i=>shape(.38*sin(i),.05,3.3-i*.55,.44,.17,.45,ivory,6));break;
 case 'pixel':
  many(5,i=>{const x=(i-2)*1.1;many(1+i%3,k=>shape(x,k*.8,-.6,.72,.8,.72,(i+k)%2?mid:near,4))});
  band(0,2,.7,1.48,light,.8);jewel(0,2,.7,.8,gold);
  scatter(8,(x,z,i)=>shape(x,.3+(i%3)*.5,z,.36,.44,.36,i%2?light:ivory,4));break;
 case 'rime':
  many(4,i=>peak(i*1.42-2.2,-1.4,1.6+1.75*sin((i+1)*.72),mid));
  face(ring(0,.09,1.21,1.6,12),'#a6f3ff');
  scatter(14,(x,z)=>{if(Math.abs(x)>1.26)shape(x,0,z,.44,.6+random()*1.53,0,'#caf7ff',5)});break;
 case 'nori':
  many(4,k=>shape(0,k*.19,0,2.65-.26*k,.2,2.58-.26*k,near,12));
  shape(0,.76,0,1.41,1.17,1.41,ivory,12);shape(0,1.93,0,1.68,.45,1.37,water,12);shape(0,2.38,0,1.37,.65,.49,water,12);
  shape(.73,2.13,0,.34,1.31,.46,mid,8);jewel(.73,3.45,0,.32,light);
  scatter(7,(x,z,i)=>{if(z<1.5){shape(x,0,z,.2,1,.16,ivory);band(x,1.45,z,.49,light)}});break;
 }
 scatter(20+w.stage*2,(x,z,i)=>{shape(x,.04,z,.13,.08+random()*.15,0,i%3?mid:light,5)});
 if(w.wear)scatter(7,(x,z,i)=>{
   const h=w.wear==='bloom'?.45:1.1+random()*.66;
   shape(x,0,z,.024,h,.024,ivory);
   if(w.wear==='moons'){jewel(x,h,z,.28,gold);band(x,h,z,.36,ivory)}
   if(w.wear==='hearts'){for(const dx of [-.13,.13])jewel(x+dx,h,z,.23,'#ff5687');jewel(x,h-.14,z,.21,'#ff5687')}
   if(w.wear==='bloom'){many(6,k=>jewel(x+.16*cos(T*k/6),h+.16*sin(T*k/6),z,.1,ivory));jewel(x,h,z,.13,gold)}
 });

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
   return [width/2+f*(x*C-z*S),height*.53+f*(front*.45-y*.89)+scale*.045*sin(t),depth];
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
  if(w.id==="neutral")for(let i=0;i<6;i++){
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
  width=canvas.clientWidth;height=canvas.clientHeight;scale=Math.min(width/9.7,height/8.8);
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
