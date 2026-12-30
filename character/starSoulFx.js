// 天启星魂 · 共用 600 × 600 星图坐标。动画只读取本次结算的终点。
const tau=Math.PI*2, step=tau/12, {cos,sin,exp}=Math;
const clamp=x=>Math.max(0,Math.min(1,x));
const out=x=>1-(1-clamp(x))**3;
function smooth(x){x=clamp(x);return x*x*(3-2*x)}
function rand(i){const x=sin(i*73.137+3)*24718.135;return x-Math.floor(x)}
const sprites=new Map(),paths=new Map(),live=new WeakMap();
const gold='#ffda8f',pearl='#fff9dc',ice='#89faff',lilac='#edbaff',navy='#090e32';
export const starTimes={dial:1570,rewind:1570,starRise:1090,starDust:820,dreamGift:1190,dreamVeil:990,starFlight:670,voidSpear:640,voidWard:1080};
const flightContact=.78, contactMs=starTimes.starFlight*flightContact;
export function starDuration(key,n){return (key==='dial'&&n===12)||(key==='rewind'&&n===0)?3020:starTimes[key]}
function haze(color){
 if(sprites.has(color))return sprites.get(color);
 const a=document.createElement('canvas');a.width=a.height=160;
 const c=a.getContext('2d',{willReadFrequently:true}),g=c.createRadialGradient(80,80,0,80,80,80);
 for(const [x,o] of [[0,'ff'],[.09,'cd'],[.23,'80'],[.52,'32'],[1,'00']])g.addColorStop(x,color+o);
 c.fillStyle=g;c.fillRect(0,0,160,160);sprites.set(color,a);return a;
}
// Planet surfaces and interstellar clouds are rasterized once.
// Only warm when the character is in use. Bake in short row batches and
// retain a cheap gradient until each complete texture can be swapped in.
const baking=[];
let queued=false,dialReady=false;
function scheduleTexture(){
 if(queued||!baking.length)return;
 queued=true;
 const run=deadline=>{
  queued=false;
  const job=baking[0],start=performance.now();
  try{
   if(job.prepare){
    job.prepare();
    baking.shift();
   }else do{
    if(job.rows.next().done){sprites.set(job.key,job.canvas);baking.shift();break}
   }while(performance.now()-start<1.5&&(!deadline||deadline.timeRemaining()>1));
  }catch(err){baking.shift();console.warn('[朔夜] 星云预热失败',err)}
  scheduleTexture();
 };
 if(window.requestIdleCallback)window.requestIdleCallback(run,{timeout:160});
 else setTimeout(run,16);
}
function tile(key,size,paint){
 if(sprites.has(key))return sprites.get(key);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const ctx=canvas.getContext('2d',{willReadFrequently:true}),violet=key.endsWith('true');
 const fallback=document.createElement('canvas');fallback.width=fallback.height=64;
 const q=fallback.getContext('2d',{willReadFrequently:true});
 const g=colors(q.createRadialGradient(21,17,0,32,32,32),violet?['#f3dafa','#9345ff','#161035']:['#ddfaff','#4684de','#0b1243']);
 diskLight(q,32,32,31,g);
 const early=key.startsWith('mist')?haze(violet?'#8138d6':'#3268bf'):fallback;
 sprites.set(key,early);
 baking.push({key,canvas,rows:paint(ctx)});scheduleTexture();
 return early;
}
function preheat(view,config,media){
 world(false);nebula(false);world(true);nebula(true);
 // 星图纹理做好后，另找一个空闲帧准备刻度、指针和光晕。只执行绘图，不触发报时。
 if(!view||dialReady||media?.matches)return;
 baking.push({prepare(){
  if(dialReady||!view.isConnected||document.hidden||config.animation===false||media?.matches)return;
  const el=document.createElement('canvas');
  el.width=el.height=150;
  const c=el.getContext('2d',{willReadFrequently:true});
  if(!c)return;
  c.setTransform(.25,0,0,.25,75,75);
  drawStar(c,'dial',4,.42,-.7,!!config.low_performance);
  dialReady=true;
 }});
 scheduleTexture();
}
function colors(g,stops){
 stops.forEach((col,i)=>g.addColorStop(i/(stops.length-1),col));return g;
}
function nebula(violet){
 return tile('mist'+violet,160,function*(q){
  const im=q.createImageData(160,160),a=im.data;
  const noise=(x,y)=>{
   const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);
   const k=i+j*311;
   return (rand(k)*(1-u)+rand(k+1)*u)*(1-v)+(rand(k+311)*(1-u)+rand(k+312)*u)*v;
  };
  for(let j=0;j<160;j++){if(j%2===0)yield;for(let i=0;i<160;i++){
   let f=0;
   for(let k=1;k<=32;k*=2)f+=(noise(i*k/46,j*k/46)-.45)/k**.72;
   const m=(j*160+i)*4,d=1-Math.hypot(i-80,j-80)/80,l=clamp(.42+f);
   a[m]=violet?46+160*l:8+59*l;a[m+1]=violet?18+69*l:39+155*l;a[m+2]=95+160*l;
   a[m+3]=255*clamp(.27+f)*smooth(d);
  }
  }
  q.putImageData(im,0,0);
 });
}
// Sample a warped cloud field on a sphere. Lighting and rim scattering
// use the sphere normal, so the eclipse and day side share the same limb.
function world(violet){
 return tile('world'+violet,384,function*(q){
  const im=q.createImageData(384,384),data=im.data;
  const seed=new Float32Array(65536);
  for(let i=0;i<seed.length;i++){if(i%4096===0)yield;seed[i]=rand(i)}
  function noise(x,y){
   const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j),k=i+(j<<8);
   return (seed[k&65535]*(1-u)+seed[(k+1)&65535]*u)*(1-v)+(seed[(k+256)&65535]*(1-u)+seed[(k+257)&65535]*u)*v;
  }
  function field(x,y){
   let val=0;
   for(let i=1;i<=32;i*=2)val+=(noise(x*i,y*i)-.5)/i**.68;
   return val;
  }
  for(let j=0;j<384;j++){if(j%3===0)yield;for(let i=0;i<384;i++){
   const x=(i-192)/190,y=(j-192)/190,r=Math.hypot(x,y);
   if(r>=1)continue;
   const z=Math.sqrt(1-r*r),a=3*Math.atan2(x,z),b=5*Math.asin(y);
   const f=field(a+field(a,b)*1.6,b*2+field(a*.6,b)*2.7);
   const h=field(a+f*1.4,b*1.8+f*2),cloud=clamp(.48+h*.94+f*.39);
   const L=clamp(.5-x*.46-y*.68-z*.13),rim=(1-z)**2.5;
   const frost=clamp((cloud-.63)*3)*L;
   const air=clamp(1-z)**1.3,shade=violet?.54:.98;
   const k=(j*384+i)*4,filament=exp(-Math.abs(h+.1)*37)*L;
   data[k]=10+L*(violet?136:49)+cloud*L*99+rim*169+frost*96+filament*61;
   data[k+1]=13+L*(violet?34:102)+cloud*L*104+air*113+frost*88+filament*54;
   data[k+2]=44+(shade+.42)*L*97+cloud*(80+L*40)+air*196+frost*47;
   data[k+3]=255*clamp((1-r)*190);
  }
  }
  q.putImageData(im,0,0);
 });
}
// Front of the tilted ellipse. Slot n always docks here at rest.
const frontSlot=4*step;
function slotAngle(slot,count){return frontSlot+(slot-count)*step}
function turnState(n,back,time){
 const before=back?n+1:n-1;
 const v=smooth((time-.15)/.55);
 return {v,position:before+(n-before)*v,lit:time<.78?before:n,changing:back?before:n};
}
function pulseIndex(time,end){
 return time<.78?0:end&&time>=1.63?2:1;
}
export function drawStar(c,key,n,t,angle=-.7,light=false){
 t=clamp(t);
 const back=key==='rewind',clock=back||key==='dial',end=clock&&n===(back?0:12);
 const dream=key.startsWith('dream'),purple=back||dream||key==='voidWard';
 const tint=purple?lilac:ice,blue=purple?'#9345ff':'#227fff',dir=clock?(back?1:-1):1;
 const time=t*starDuration(key,n)*.001,impact=clock?.78:key==='voidSpear'?.045:.43;
 const dt=time-impact,hit=exp(-Math.abs(dt)*9),open=out(time/.33),burst=out(dt/.65);
 const fade=smooth(time/(key==='voidSpear'?.045:.15))*smooth((1-t)/.21);
 const metal=c.createLinearGradient(-65,-170,76,160);
 ['#fffed2','#bf7d39','#ffeca8','#9e6236','#fffad2','#d89a49','#fff3bc'].forEach((v,i)=>metal.addColorStop(i/6,v));
 function at(x,y,r,sx,sy,fn,alpha=1){
  if(alpha<=0)return;
  c.save();c.globalAlpha*=clamp(alpha);c.translate(x,y);c.rotate(r);c.scale(sx,sy);fn();c.restore();
 }
 function glow(x,y,r,col,a=1,h=r){
  if(a<=0||r<=0)return;
  c.save();c.globalAlpha*=clamp(a);c.drawImage(haze(col),x-r,y-h,r*2,h*2);c.restore();
 }
 function path(d,f,s,w=1){
  if(!paths.has(d))paths.set(d,new Path2D(d));
  const p=paths.get(d);
  if(f){c.fillStyle=f;c.fill(p)}
  if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}
 }
 function stroke(col,w){c.strokeStyle=col;c.lineWidth=w;c.stroke()}
 function arc(r,col,w=1,a=0,l=tau){
  c.beginPath();c.arc(0,0,r,a,a+l);stroke(col,w);
 }
 function dot(x,y,r,col){if(!(r>0))return;c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill()}
 function spark(x,y,r,col=tint,rot=0){
  at(x,y,rot,r,r,()=>path('M0 -1 Q.05 -.09 .74 0 Q.05 .08 0 1 Q-.05 .08 -.74 0 Q-.05 -.09 0 -1',col));
 }
 function jewel(x,y,r){
  at(x,y,0,r/10,r/10,()=>{
   dot(0,0,11,metal);dot(0,0,9,navy);dot(0,0,7.6,blue);
   glow(1,3,9,tint);dot(-2,-3,2.6,pearl);arc(7,tint,1,.2,1.8);
  });
 }
 function repeat(count,rot,fn){
  c.save();c.rotate(rot);
  for(let i=0;i<count;i++){c.save();fn(i);c.restore();c.rotate(tau/count)}
  c.restore();
 }
 function orbit(r,tilt,rot,phase,count){
  at(0,0,rot,1,tilt,()=>{
   arc(r,gold+'80',1.4);arc(r+5,tint+'66',1);
   repeat(count,phase,()=>{
    arc(r,tint,3,-.68,.68);
    at(r,0,0,1,1/tilt,()=>{glow(0,0,27,tint);jewel(0,0,7)});
   });
  });
 }
 function stardust(count,flow,radius){
  for(let i=1;i<=(light?count/2:count);i++){
   const p=(rand(i)+time*.63)%1,f=flow>0?p:1-p;
   const a=i*2.4+flow*f*.83,r=radius*(.13+.86*f),x=r*cos(a),y=r*sin(a);
   const size=sin(Math.PI*p)*(1+rand(i+32)*5);
   if(i%4===0){glow(x,y,size*4,blue);spark(x,y,size*1.7,pearl,a)}
   else dot(x,y,size*.39,i%3?tint:gold);
  }
 }
 function rays(count,r,len,rot){
  repeat(count,rot,i=>{
   const h=len*(.38+.62*rand(i+41));
   at(0,-r,0,1,h,()=>path('M-1 0 L0 -1 L1 0Z',i%3?tint:pearl));
  });
 }
 function wing(side,scale){
  at(0,0,0,side*scale,scale,()=>{
   for(let i=0;i<5;i++){
    at(0,0,i*.215,1-i*.083,1-i*.09,()=>{
     path('M0 0 Q18 -56 104 -74 Q84 -47 77 -31 L86 -34 Q62 -2 0 0Z',blue+'9c',gold,1.5);
     path('M2 -2 Q30 -30 98 -70 Q60 -21 2 -2Z',tint+'c9');
     path('M5 -3 Q56 -8 76 -31',null,pearl,1.4);
     path('M7 -6 Q26 -46 97 -71 M13 -11 Q65 -20 78 -39',null,metal,1.5);
     for(let j=0;j<6;j++)dot(24+j*8,-18-j*4.8,1.1,pearl);
    });
   }
   jewel(0,0,9);
  });
 }
 // Translucent ribbons are sampled as moving strands, shaded across their width.
 function silk(fn,w,col,opacity=1){
  const N=light?22:44,pts=[];
  for(let i=0;i<=N;i++)pts.push(fn(i/N));
  const a=pts[0],b=pts[N],g=colors(c.createLinearGradient(...a,...b),[col+'00',col+'5a',col+'ed','#fffbe1',col+'00']);
  c.save();c.globalAlpha*=clamp(opacity);
  // 同一束光丝共享切线。先算出每个点的法线，再沿法线展开各根丝。
  for(let i=0;i<=N;i++){
   const pt=pts[i],prev=pts[Math.max(0,i-1)],next=pts[Math.min(N,i+1)];
   const dx=next[0]-prev[0],dy=next[1]-prev[1],len=Math.sqrt(dx*dx+dy*dy)||1;
   const k=w*sin(i/N*Math.PI)/len;
   pt[2]=dy*k;pt[3]=dx*k;
  }
  const count=light?3:8;
  for(let j=0;j<count;j++){
   c.beginPath();
   for(let i=0;i<=N;i++){
    const pt=pts[i],d=(j/count-.5)*(.85+.28*sin(i/N*9+j*.17+time*4));
    c.lineTo(pt[0]+d*pt[2],pt[1]-d*pt[3]);
   }
   stroke(g,j===0?1.65:.65);
  }
  c.restore();
 }
 function globe(x,y,r,violet,rot){
  glow(x,y,r*1.62,violet?'#c27cff':'#78cbff',.91);
  at(x,y,rot,1,1,()=>{
   c.drawImage(world(violet),-r,-r,2*r,2*r);
   arc(r*.985,pearl,1.35,3.3,1.67);arc(r*.98,tint,1.1,.03,1.54);
   if(r>35)for(let i=0;i<26;i++){
    const a=i*2.4,d=r*Math.sqrt(rand(i))*.87;
    dot(d*cos(a),d*sin(a),rand(i+14)*1.3,pearl+'ac');
   }
  });
 }
 function shard(x,y,rot,r,col){
  at(x,y,rot,r,r,()=>{
   path('M0 -1 L.33 -.12 0 1 -.33 .12Z',col);
   path('M0 -1 L.04 .03 -.33 .12Z',pearl);
   path('M.04 .03 L.33 -.12 0 1Z','#474192cd');
   path('M0 -1 L.33 -.12 0 1 -.33 .12Z',null,gold,.026);
  });
 }
 function corona(x,y,r,col){
  glow(x,y,r*1.65,col,.8);
  glow(x,y,r*2.4,pearl,.73,r*.083);
  spark(x,y,r,pearl);spark(x,y,r*.61,col,.78);
  spark(x,y,r*.51,'#ffffff');
 }
 function mist(radius,strength){
  for(let i=0;i<(light?5:12);i++){
   const a=i*2.4+time*(.29+.04*i)*dir;
   at(radius*cos(a),radius*.81*sin(a),a*.7,1,.76,()=>{
    c.drawImage(nebula(i%3?purple:!purple),-140,-140,280,280);
   },strength);
  }
 }
 function heavens(){
  const {v,position,lit,changing}=turnState(n,back,time);
  const release=end?smooth((time-.97)/.77):0;
  const drift=end?smooth((time-1.64)/1.1):0;
  const newborn=end&&back?smooth((time-1.76)/.69):0;
  const nova=end?exp(-Math.abs(time-1.63)*5.5):0;
  const r=(88+6*sin(time*2)+hit*6)*(.72+.28*open)*(1+release*(back?-.79:.26)+newborn*.64);
  const tilt=-.32-.044*sin(time*1.5),incline=.46+.07*sin(v*Math.PI);
  const span=(185+14*open)*(1+release*(back?-.82:.16)+newborn*.64);
  // Each crystal travels exactly one position. The lead comet sweeps ahead.
  const orbitPhase=dir*release*1.41;
  const sweep=smooth((time-.09)/.78);
  const head=dir*(sweep*1.36+time*.34+release*2.1);
  const fire=back?'#ff90ef':'#66fbff';
  function point(a,scale=1){
   const z=sin(a),x=span*cos(a)*scale,y=span*(incline*z-.219*Math.min(0,z))*scale;
   return [x*cos(tilt)-y*sin(tilt),x*sin(tilt)+y*cos(tilt),z];
  }
  function track(front){
   const start=front?0:Math.PI;
   // Gold, ice and lilac traces curve behind the world before crossing its face.
   for(const [scale,col,w] of [[.923,'#d0eaff84',1],[.99,'#07112bda',11],[.968,metal,4.1],[1,fire,3.1],[1.06,'#b6cfffcb',1.6]]){
    c.beginPath();
    // 前后两段分别是半椭圆，原来的逐点三角函数与这里的半轴完全等价。
    c.ellipse(0,0,span*scale,span*scale*(front?incline:incline-.219),tilt,start,start+Math.PI);
    stroke(col,w);
   }
   for(let i=0;i<(light?44:116);i++){
    const a=start+(rand(i)*3.14+head+8*Math.PI)%Math.PI;
    const [x,y]=point(a,.87+rand(i+73)*.26);dot(x,y,.35+rand(i+9)*.85,i%2?pearl:tint);
   }
   for(let j=0;j<3;j++){
    const a=head+j*tau/3;
    for(let k=0;k<22;k++){
     const f=k/22,b=a-dir*f*1.14;
     if((sin(b)>=0)!==front)continue;
     const [x,y]=point(b,1.12),[xx,yy]=point(b-dir*.062,1.12);
     c.save();c.globalAlpha*=(1-f)**1.4;
     c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);stroke(fire,8-5*f);stroke(pearl,2.8-2*f);c.restore();
    }
    if((sin(a)>=0)!==front)continue;
    const [x,y]=point(a,1.12),[xx,yy]=point(a+dir*.035,1.12);
    glow(x,y,31,fire,.95);
    at(x,y,Math.atan2(yy-y,xx-x),1,1,()=>{
     path('M15 0 L-10 -10 -5 0 -10 10Z',pearl,fire,1.8);
    });
   }
   for(let j=1;j<=12;j++){
    const a=slotAngle(j,position)+orbitPhase,[x,y,z]=point(a);
    if((z>=0)!==front)continue;
    const filled=j<=lit,picked=j===changing;
    const k=(15+z*3)*(1+.17*release);
    const focus=picked?(1-smooth((time-1.18)/.37)):0;
    const ignition=focus*smooth(dt/.09);
    if(picked&&dt<0){
     const tail=dir*(.15+.31*sin(v*Math.PI));
     silk(f=>point(a-tail*(1-f)).slice(0,2),9,back?lilac:gold,.8);
    }
    glow(x,y,k*2.5,navy,.96);
    if(filled){
     glow(x,y,k*2.6,tint,.82);
     shard(x,y,.2*sin(j+time),k*(1.35+ignition*.55),ignition>.1?gold:tint);
     spark(x,y,k*.7,pearl);
    }else{
     at(x,y,.08,1+.45*focus,1.45+.5*focus,()=>{path('M0 -10 L6 0 0 10 -6 0Z',navy,picked?pearl:gold,1.45)});
    }
    if(picked&&dt>=0){
     const pulse=clamp(dt/.39);
     at(x,y,0,1,1,()=>{
      arc(13+37*out(pulse),back?lilac:gold,2.6);
      repeat(8,.2,()=>spark(0,-(back?48-32*pulse:20+34*pulse),6,pearl));
     },1-pulse);
     if(!back){
      glow(x,y,63,gold,ignition*.86);
      spark(x,y,42*ignition,pearl);
     }
    }
   }
   if(front){
    const [x,y]=point(frontSlot);
    at(x,y+38,0,1,1,()=>{
     path('M-13 7 L0 -2 13 7 0 3Z',pearl,gold,1);
    },(1-release)*.9);
   }
  }
  mist(107+drift*47,.72);
  // Long filaments are lifted from the planet's poles, like the flowing hair
  // and fabric in the two portraits.
  for(const side of [-1,1])for(let j=0;j<(light?1:3);j++){
   const shift=time*dir*2+j*.64;
   silk(f=>[side*(50+173*f+17*sin(f*5+shift)),side*(-12-98*f+58*sin(f*5+shift))],22+j*6,j===1?ice:lilac,.79);
  }
  at(0,0,0,1,1,()=>track(false),1-drift*.8);
  if(end)at(0,0,0,1,1,()=>{
   repeat(12,dir*(time*.21+drift),i=>{
    const len=(i%2?166:214)*(back?1-release*.81:release);
    shard(0,-len,0,18+24*release,i%2?lilac:ice);
    glow(0,-len,36,tint,.72);
   });
   rays(82,67,177,time*.16);
  },smooth((time-.78)/.49)*(1-drift));
  globe(0,0,r,back,-.26+time*dir*.31);
  if(end&&time>1.49)at(0,0,0,1,1,()=>globe(0,0,r,!back,-.26+time*dir*.31),smooth((time-1.49)/.28));
  // A sliver of shadow crosses the purple hemisphere during the return.
  if(back)at(0,0,0,1,1,()=>{
   c.beginPath();c.arc(0,0,r*.976,0,tau);c.clip();
   dot(r*.27,-r*.11,r*.93,'#060722db');
   glow(0,0,r*.81,'#7642cd',.67);
  },1-newborn);
  at(0,0,.13*sin(time*1.7),1,1,()=>{
   for(const side of [-1,1])at(0,0,0,side,1,()=>{
    path('M0 54 C18 12 100 -3 48 -79 C76 -17 22 -13 0 21Z',metal);
    path('M11 11 Q67 -44 30 -66 Q78 -40 11 11Z',tint);
    path('M9 51 Q84 3 85 -42 Q100 2 9 51Z',metal);
    path('M6 68 Q37 69 58 37 Q41 72 6 68Z',gold);
    shard(42,-41,side*.06,17,lilac);
   });
   shard(0,-14,0,53,tint);
   corona(0,-10,21+hit*15,ice);
   shard(0,74,0,20,gold);
  },1-release*(back?.96:.5)+newborn*.9);
  at(0,0,0,1,1,()=>track(true),1-drift*.8);
  // Small companion moons travel on a separate, steeply inclined plane.
  for(let i=0;i<2;i++){
   const a=dir*(.25+time*1.1)+i*Math.PI;
   const x=230*cos(a)+59*sin(a),y=185*sin(a)-79*cos(a);
   globe(x,y,i?11:17,i===0,.43);
   at(x,y,-.53,1,.24,()=>arc(i?19:29,metal,3.6,-.24,3.7));
  }
  const h=184+10*cos(time*3)+release*24;
  at(0,-h,0,1,1,()=>{
   glow(0,0,100,blue,.59);
   for(const side of [-1,1])at(0,0,0,side,1,()=>{
    path('M0 39 Q23 -3 74 -19 Q32 -15 0 5Z',metal);
    path('M17 11 Q46 -3 66 3 Q35 4 17 11Z',tint);
   });
   shard(0,-2,0,39,ice);corona(0,-7,22,pearl);
  },open*(1-drift));
  if(end){
   // Outbound shock fronts for the nova. The eclipse pulls them inward first.
   const age=time-1.63;
   for(let j=0;j<3;j++){
    const u=back?clamp((age+.68-j*.085)/.69):clamp((age-j*.096)/.72);
    const radius=back?252*(1-u*u):254*out(u);
    at(0,0,tilt+j*.22,1,j===1?.46:.9,()=>{
     arc(radius,fire,9*(1-u)+1);arc(radius+2,pearl,2.4);
     repeat(16,dir*u,i=>shard(0,-radius,0,6+14*sin(i)**2,fire));
    },sin(u*Math.PI)*.87);
   }
   if(age>0)at(0,0,0,1,1,()=>{
    const p=out(age/.66);
    rays(72,p*178,102,dir*p*.3);
    arc(259*p,pearl,8-7*p);
    corona(0,0,154*(1-p),back?ice:gold);
   },1-smooth(age/.68));
   glow(0,0,275,pearl,nova);glow(0,0,282,tint,nova,14);
   if(drift>0){
    for(let i=0;i<(light?42:112);i++){
     const a=i*2.4+dir*drift*1.2,h=(back?1-drift:drift)*(50+212*rand(i));
     const x=h*cos(a),y=h*sin(a);
     glow(x,y,12,back?ice:lilac,.81);spark(x,y,rand(i+12)*6,pearl,a);
    }
   }
  }
 }
 function butterfly(x,y,s,angle){
  at(x,y,angle,s,s,()=>{
   glow(0,0,116,'#9556ff');
   for(const side of [-1,1])at(0,0,0,side*(.74+.24*cos(time*14)),1,()=>{
    path('M0 5 C4 -30 52 -56 85 -54 Q74 -44 75 -29 Q71 -6 37 1 Q66 11 44 33 Q26 32 29 58 Q9 45 0 5Z','#381977df',gold,2);
    path('M5 0 Q23 -38 77 -50 Q47 -21 5 0 M8 7 Q48 4 34 25 Q23 22 25 40Z',lilac);
    path('M7 2 Q35 -6 69 -34 Q66 -7 7 2 M3 6 Q22 23 25 48 Q7 32 3 6',ice);
    path('M0 0 Q0 -14 16 -19',null,gold,1.6);
    path('M5 0 Q58 -14 75 -48 M8 3 Q38 8 29 41 M22 -13 L28 -26 M33 -18 L42 -35 M42 -22 L52 -37',null,metal,1.4);
    for(let i=0;i<7;i++)dot(28+5*i,-4-i*i*.37,1.1,pearl);
    glow(49,-19,18,blue);jewel(49,-19,6);spark(28,14,7,pearl);
   });
   spark(0,0,27,pearl);
  });
 }
 function rise(){
  const dust=key==='starDust',f=dust?1-smooth(t):open;
  const y=82-105*f;
  at(0,65,0,1,.26,()=>{
   arc(177*f,metal,4);arc(159*f,ice,2);
   repeat(12,time,()=>shard(0,-168*f,0,13,ice));
  });
  for(let j=0;j<5;j++){
   const a=j*tau/5;
   const fn=u=>[f*(170-120*u)*cos(a+time*3+u*4),65-218*f*u+29*sin(a+u*4)];
   silk(fn,24,j%2?ice:lilac);
   globe(...fn(1),10,j%2===0,a);
  }
  if(dust)repeat(12,time,()=>{shard(0,-193*f,.3,17,ice);glow(0,-193*f,22,tint)});
  else for(const side of [-1,1])at(side*16,y,-side*.25,1,1,()=>wing(side,f*1.54));
  globe(0,y,51*f+.1,dust,time);
  glow(0,y,19+hit*28,pearl,.67,221);corona(0,y,32+hit*39,pearl);
 }
 function dreamScene(){
  const gift=key==='dreamGift';
  const arrival=gift?1-out(time/.55):0;
  const x=-127*arrival*cos(angle),y=-127*arrival*sin(angle)-14;
  if(gift){
   for(let j=0;j<3;j++){
    const fn=f=>[(f-.5)*414,79*sin(5*f+j*.5+time*3)-55*f+43];
    silk(fn,24,j===1?lilac:ice);
    butterfly(...fn(.12+j*.35),.38,j*.45-.4);
   }
   at(x,y,0,open,open,()=>{
    globe(0,0,65,true,time);
    butterfly(0,-11,1.86,.17*sin(time*6));
    shard(0,31,0,34,gold);
   });
  }else{
   globe(0,0,99*open,true,.26*time);
   repeat(8,time*.3,()=>{
    at(0,-64,0,1,open,()=>{
     path('M0 -114 Q64 -28 0 28 Q-64 -28 0 -114Z','#7448af82',metal,1.6);
     path('M0 -105 Q33 -53 0 -6 Q-32 -54 0 -105Z','#ddb2ff81',lilac);
     shard(0,-73,0,23,ice);spark(0,-73,12,pearl);
    });
   });
   orbit(185,.45,-.32,time*1.9,3);
   butterfly(0,0,1.21,0);
  }
 }
 function spear(){
  at(0,0,angle,1,1,()=>{
   // The travelling spear has already reached the target. Only show its exit and shock wave.
   const x=burst*211;
   for(let j=0;j<(light?3:6);j++){
    const fn=f=>[x-f*372,86*f*sin(5*f+time*8+j)];
    silk(fn,24,j%2?ice:lilac);
   }
   for(let i=0;i<3;i++){
    const r=(138-i*23)*out(time/.055);
    at(-115+i*72,0,0,.27,1,()=>{arc(r,metal,3);arc(r+6,ice,1.5)});
   }
   at(x,0,0,1,1,()=>{
    glow(-102,0,194,ice,.9,41);
    for(const side of [-1,1])at(0,0,0,1,side,()=>{
     path('M39 0 Q-87 -8 -181 -59 Q-122 -5 -2 5Z',metal);
     path('M0 0 Q-91 -22 -126 -67 Q-61 -19 0 -21Z','#84ddffbe',gold,1.5);
     shard(-73,-25,-1.21,45,lilac);
    });
    shard(-31,0,Math.PI/2,111,ice);globe(-32,0,18,false,time);corona(49,0,22,pearl);
   });
  });
  if(dt>0)at(0,0,angle,1,1,()=>{
   arc(238*burst,ice,7-6*burst);arc(198*burst,pearl,3);
   glow(0,0,225,ice,.85);corona(0,0,145*(1-burst),pearl);
   rays(43,38+119*burst,88,0);glow(0,0,220,pearl,1,16);
   repeat(9,time,()=>shard(0,-burst*169,.3,27,ice));
  },1-burst);
 }
 function ward(){
  const r=open*(144-21*hit);
  at(0,0,angle,r/144,r/144,()=>{
   globe(0,0,104,true,time*.21);
   dot(10,0,94,'#090920de');
   for(const side of [-1,1])at(0,0,0,1,side,()=>{
    path('M-142 0 Q-130 -137 73 -156 Q-85 -99 -99 0Z','#8576da80',metal,2.6);
    path('M-123 0 Q-114 -104 32 -141 Q-89 -81 -94 0Z','#f2c6ffae');
    for(let j=0;j<5;j++)at(0,0,j*.31,1,1,()=>shard(-148,0,-.34,24+j*3,j%2?ice:lilac));
    silk(f=>[-122+251*f,-155*sin(f*2.7)],15,lilac);
   });
   shard(-21,0,.04,79,ice);
   corona(-20,0,34,tint);corona(-137,0,22+hit*60,pearl);
   if(dt>0)for(const side of [-1,1]){
    const fn=f=>[-137+111*f,-side*185*f*burst];
    silk(fn,19,ice);globe(...fn(1),11,false,time);
   }
  });
 }
 c.save();c.globalAlpha*=fade;c.lineJoin='round';
 glow(0,0,282,navy,.95);glow(0,0,228,blue,.62);
 stardust(clock?120:90,back||key==='starDust'?-1:1,268);
 if(!clock){
  for(let i=0;i<(light?3:8);i++){
   const a=i*2.4+dir*time*.58;
   at(120*cos(a),120*sin(a),a,1,.79,()=>c.drawImage(nebula(i%3?purple:!purple),-110,-110,220,220),.54);
  }
 }
 if(clock){
  const shock=end&&time>1.63?exp(-(time-1.63)*7):0;
  at(9*shock*sin(time*104),7*shock*cos(time*87),0,1+.14*shock,1+.14*shock,heavens);
 }
 else if(dream)dreamScene();
 else if(key==='voidSpear')spear();
 else if(key==='voidWard')ward();
 else rise();
 c.restore();
}

// 局内播放现有钟声。每种音色只合成一次短采样，避免在星回命中帧同步打开音频设备。
const sounds=new Map(),chimeBatches=new Map();
let lastChime=-Infinity;
function chimeSample(back,final,step=Infinity){
 const key=Number(back)*2+Number(final);
 if(sounds.has(key))return sounds.get(key);
 if(!chimeBatches.has(key))chimeBatches.set(key,chimeWriter(back,final,key));
 const blob=chimeBatches.get(key)(step);
 if(blob){chimeBatches.delete(key);sounds.set(key,blob)}
 return blob;
}
function chimeWriter(back,final,key){
 const fs=48000,count=Math.ceil(fs*(final?1.05:.64));
 const pcm=new DataView(new ArrayBuffer(44+count*2));
 const tag=(at,str)=>{for(let i=0;i<str.length;i++)pcm.setUint8(at+i,str.charCodeAt(i))};
 const word=(at,v)=>pcm.setUint16(at,v,true),size=(at,v)=>pcm.setUint32(at,v,true);
 tag(0,'RIFF');size(4,36+count*2);tag(8,'WAVEfmt ');size(16,16);
 word(20,1);word(22,1);size(24,fs);size(28,2*fs);word(32,2);word(34,16);
 tag(36,'data');size(40,count*2);
 let wind=0,noise=7219+key,i=0;
 return step=>{
  const to=Math.min(count,i+step);
  for(;i<to;i++){
   const t=i/fs,f=t*(back?.78:1.12)*(final?.67:1),phase=f*(1+.041*exp(-t*15));
   noise=(Math.imul(noise,1664525)+1013904223)>>>0;
   wind=.925*wind+.075*(noise/2147483648-1);
   const glass=.2*sin(6117*phase)+.074*sin(9183*phase)+.046*sin(13842*phase);
   const sample=(glass+wind*.37+(final?.45*sin(280*t+11*(1-exp(-t*31)))+.26*wind:0))*Math.min(1,t*65)*exp(-t*(final?4.8:8.4));
   pcm.setInt16(44+i*2,Math.round(32767*Math.max(-1,Math.min(1,sample))),true);
  }
  if(i===count)return new Blob([pcm.buffer],{type:'audio/wav'});
 };
}
function prepareChime(back,final){
 if(typeof Audio!=='function')return;
 let uri,timer,audio;
 function release(){
  if(!uri)return;
  clearTimeout(timer);audio.onended=audio.onerror=null;
  URL.revokeObjectURL(uri);uri=null;
 }
 try{
  audio=new Audio();
  uri=URL.createObjectURL(chimeSample(back,final));
  audio.preload='auto';
  audio.onended=audio.onerror=release;
  timer=setTimeout(release,5000);
  audio.src=uri;
  return {release,play(level){
   if(!uri)return;
   try{audio.volume=clamp(level);audio.play()?.catch(release)}catch{release()}
  }};
 }catch{release()}
}
function starChime(level,back,final,prepared){
 if(!level||performance.now()-lastChime<90){prepared?.release();return}
 lastChime=performance.now();
 (prepared||prepareChime(back,final))?.play(level);
}

// The rear orbit is clipped against the seat. The near arc crosses the portrait.
const orbitStates=new WeakMap();
export function mountOrbit(seat,config={},demo=null){
 if(!seat)return;
 const current=orbitStates.get(seat);
 if(current){
  if(demo){current.n=demo.n;current.back=demo.back}
  return;
 }
 const cv=document.createElement('canvas'),c=cv.getContext('2d',{willReadFrequently:true});
 if(!c)return;
 cv.className='shuoye-orbit';cv.setAttribute('aria-hidden','true');
 cv.style.cssText='position:absolute;top:54%;left:50%;height:auto;transform:translate(-50%,-50%);pointer-events:none;z-index:8;transition:none';
 const state={start:-1000,until:0,n:demo?.n??0,back:demo?.back??false};
 orbitStates.set(seat,state);
 const media=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 // 上下两格分别存后半环和前半环，光点仍画在各自的弧线和刻度上方。
 const bands=document.createElement('canvas'),ink=bands.getContext('2d',{willReadFrequently:true});
 let timer,frame,seen=false,attempts=0,warmed=false;
 let due=0,refresh=0,slowUntil=0,avgCost=0,lastStart;
 let size=0,px,aspect,lastN,lastBack,lastLow,previous,phase=0;
 state.stop=()=>{clearTimeout(timer);cancelAnimationFrame(frame);cv.remove();orbitStates.delete(seat)};
 function sleep(ms){
  due=refresh=0;
  timer=setTimeout(safeDraw,ms);
 }
 function nextTime(now,target,period){
  // 用原定时间累加，避免 60 / 120 / 144 Hz 下取整误差逐帧累积。
  return (target&&now>=target-.9&&now-target<period?target:now)+period;
 }
 function clipSeat(ctx){
  ctx.beginPath();ctx.rect(-200,-200,400,400);ctx.rect(-100,-108*aspect,200,200*aspect);ctx.clip('evenodd');
 }
 function draw(now){
  const started=performance.now();
  if(!seat.isConnected){
   if(seen||++attempts>24)return state.stop();
   sleep(250);return;
  }
  seen=true;
  if(cv.parentNode!==seat)seat.appendChild(cv);
  const reduced=media?.matches,low=!!config.low_performance;
  const hidden=document.hidden||config.animation===false||seat.classList.contains('dead')||(seat.classList.contains('unseen')&&seat.name2!=="shuoye_tianqixinghun");
  if(hidden){cv.style.visibility='hidden';sleep(500);return}
  const time=reduced?0:now*.001,back=demo?state.back:!!seat.storage?.shuoyeZhoukeBack;
  const n=now-state.start<780?state.before:demo?state.n:(seat.countMark?.('shuoyezhouke')??state.n),dir=back?1:-1;
  const clock=now<state.until,covered=clock&&now>=state.start+155&&now<state.until-260;
  const busy=!!live.get(seat)?.size,slow=now<slowUntil;
  // 星盘叠加时常驻环只剩 5% 亮度，给前景演出让帧。慢设备不追补掉帧。
  let hz=low?30:60;
  if(slow||busy||!ink)hz/=2;
  if(clock)hz=low?8:15;
  if(covered)hz=low||slow?5:8;
  // 缓慢摆动的环体只需 15 / 8 Hz。退档时直接绘制，避免集中拷贝纹理。
  const cached=ink&&!slow&&!busy&&!clock&&!reduced;
  const repaint=!cached||now+.9>=refresh||n!==lastN||back!==lastBack||low!==lastLow;
  if(repaint){
   const w=seat.offsetWidth,h=seat.offsetHeight,rect=seat.getBoundingClientRect();
   if(!w||!h||!seat.getClientRects().length||rect.bottom<0||rect.top>innerHeight||rect.right<0||rect.left>innerWidth){
    cv.style.visibility='hidden';sleep(500);return;
   }
   if(cv.style.visibility==='hidden')cv.style.visibility='visible';
   if(!warmed){preheat(cv,config,media);warmed=true}
   aspect=h/w;
   px=200*Math.min(.737,Math.max(.574,(seat.parentElement.clientWidth-8)/(2*w)));
   const nextSize=Math.min(720,Math.round(w*(low?2.1:3.4)));
   if(size!==nextSize){
    // 仅裁去透明边缘，保留原来的像素密度与中心位置。
    size=nextSize;
    cv.width=size-2*Math.floor(size*.07);cv.height=size-2*Math.floor(size*.24);
    cv.style.width=200*cv.width/size+'%';
   }
   lastN=n;lastBack=back;lastLow=low;
   refresh=cached?nextTime(now,refresh,1000/(low?8:15)):0;
  }
  if(reduced)sleep(400);
  else{
   // 按屏幕时间排下一帧，淡出、换刻和复明的节点不随降频延后。
   due=nextTime(now,due,1000/hz);
   if(clock){
    if(covered)due=Math.min(due,state.until-260);
    if(now<state.start+780)due=Math.min(due,state.start+780);
    due=Math.min(due,state.until);
   }
   lastStart=state.start;
   frame=requestAnimationFrame(safeDraw);
  }
  // 换向时只改变后续位移，避免按整段游戏时间反算角度导致瞬移。
  phase=reduced?0:(phase+dir*(time-(previous??0))*.67)%tau;
  previous=time;
  const col=back?'#dfacff':'#88eeff',tilt=-.32+.035*sin(time*.81);
  const width=cv.width,height=cv.height,scale=size/400;
  const alpha=(.83+.1*sin(time*1.91))*(1-.95*clamp((state.until-now)/260)*clamp((now-state.start)/155));
  const ct=cos(tilt),st=sin(tilt);
  function point(a,k=1){
   const x=px*k*cos(a),y=px*.425*k*sin(a);
   return [x*ct-y*st,x*st+y*ct];
  }
  function paintBand(c,front){
   const start=front?0:Math.PI;
   for(const [k,line,width] of [[1,'#070d29aa',4.3],[1,col,1.8],[.958,gold,1.25],[1.046,col+'90',.8]]){
    c.beginPath();c.ellipse(0,0,px*k,px*.425*k,tilt,start,start+Math.PI);c.strokeStyle=line;c.lineWidth=width;c.stroke();
   }
   for(let i=1;i<=12;i++){
    const a=slotAngle(i,n);
    if((sin(a)>=0)!==front)continue;
    const [x,y]=point(a),lit=i<=n,tip=lit&&i===n,s=tip?11:lit?8:5.7;
    c.save();c.translate(x,y);c.rotate(.17*sin(a+time));
    if(lit)c.drawImage(haze(tip?gold:col),-18,-18,36,36);
    c.beginPath();c.moveTo(0,-s);c.lineTo(.56*s,0);c.lineTo(0,s);c.lineTo(-.56*s,0);c.closePath();
    c.fillStyle=tip?gold:lit?col:'#15193c';c.fill();c.strokeStyle=lit?pearl:gold;c.lineWidth=1.2;c.stroke();
    if(lit)diskLight(c,0,0,2,pearl);
    c.restore();
   }
  }
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,width,height);
  if(cached&&repaint){
   if(bands.width!==width||bands.height!==2*height){bands.width=width;bands.height=2*height}
   ink.setTransform(1,0,0,1,0,0);ink.clearRect(0,0,width,2*height);
   ink.globalAlpha=alpha;
  }
  for(const front of [false,true]){
   const top=front?height:0;
   if(cached){
    if(repaint){
     ink.save();ink.setTransform(scale,0,0,scale,width/2,top+height/2);
     if(!front)clipSeat(ink);
     paintBand(ink,front);ink.restore();
    }
    c.drawImage(bands,0,top,width,height,0,0,width,height);
   }
   c.save();c.setTransform(scale,0,0,scale,width/2,height/2);c.globalAlpha=alpha;
   if(!front)clipSeat(c);
   if(!cached)paintBand(c,front);
   for(let i=0;i<3;i++){
    const a=phase+i*tau/3;
    if((sin(a)>=0)!==front)continue;
    const [x,y]=point(a,1.03),rad=12+4*cos(3*time+i);
    c.drawImage(haze(col),x-rad,y-rad,2*rad,2*rad);
    diskLight(c,x,y,2.1,pearl);
   }
   c.restore();
  }
  // 绘制持续占时过高再退档，单次预热不触发。
  avgCost=.875*avgCost+.125*Math.min(6,performance.now()-started);
  if(avgCost>1)slowUntil=now+3000;
 }
 function safeDraw(now=performance.now()){
  if(now+.9<due&&state.start===lastStart){frame=requestAnimationFrame(safeDraw);return}
  if(due&&now-due>28)slowUntil=Math.max(slowUntil,now+1000);
  try{draw(now)}catch(err){state.stop();console.warn('[朔夜] 常驻星环绘制失败',err)}
 }
 safeDraw();
}
function diskLight(c,x,y,r,color){c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill()}
export function unmountOrbit(seat){
 orbitStates.get(seat)?.stop();live.get(seat)?.get('clock')?.();
 for(const [target,f] of flights)if(f.source===seat)flights.delete(target);
}

// Local line of flight, in client coordinates, shared with the replay.
export function drawFlight(c,x,y,tx,ty,unit,p){
 const dx=tx-x,dy=ty-y,d=Math.hypot(dx,dy),scale=unit/130;
 const u=clamp((p-.17)/(flightContact-.17)),front=d*(.24*u+.76*u*u),fade=smooth(p/.15)*smooth((1-p)/.21);
 c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));c.globalAlpha*=fade;
 const head=front,tail=Math.max(0,head-d*.68),length=head-tail;
 function halo(x,y,w,h,color){c.drawImage(haze(color),x-w,y-h,2*w,2*h)}
 halo(0,0,112*scale,112*scale,'#387dff');
 c.save();c.scale(scale,scale);
 for(let i=0;i<3;i++){
  c.beginPath();c.ellipse(0,0,54+i*9,25+i*6,p*3+i,0,tau);
  c.strokeStyle=i===1?gold:ice;c.lineWidth=1.7;c.stroke();
 }
 c.drawImage(world(false),-29,-29,58,58);c.restore();
 if(length>0){
  const g=colors(c.createLinearGradient(tail,0,head,0),['#9660ff00','#976aff83','#6feaff','#ffffed']);
  for(let j=-3;j<=3;j++){
   c.beginPath();
   for(let k=0;k<=32;k++){
    const f=k/32;
    c.lineTo(tail+length*f,scale*j*14*sin(f*6+p*14+j*.5)*(1-f));
   }
   c.strokeStyle=g;c.lineWidth=(j?2:10)*scale;c.stroke();
  }
  halo(head,0,136*scale,47*scale,'#35baff');
  c.save();c.translate(head,0);c.scale(scale,scale);
  for(const side of [-1,1]){
   c.save();c.scale(1,side);
   c.beginPath();c.moveTo(24,0);c.quadraticCurveTo(-30,6,-102,43);c.lineTo(-51,9);c.lineTo(-121,0);
   c.fillStyle='#8adfff';c.fill();c.strokeStyle=gold;c.lineWidth=2;c.stroke();
   c.restore();
  }
  halo(0,0,56,25,pearl);c.restore();
 }
 c.restore();
}
// One compositor for all concurrent trajectories. Read each seat once per frame.
const flights=new Map();
let sheet,flightFrame,flightTimeout,lastFlight=-Infinity;
function closeFlights(){
 cancelAnimationFrame(flightFrame);clearTimeout(flightTimeout);
 flights.clear();sheet?.cv.remove();sheet=null;lastFlight=-Infinity;
}
function flightTick(now){
 try{
  if(document.hidden)return closeFlights();
  const {cv,c}=sheet;
  if(!cv.isConnected)return closeFlights();
  const light=flights.size>2||[...flights.values()].some(f=>f.light);
  if(now-lastFlight<(light?32:15)){flightFrame=requestAnimationFrame(flightTick);return}
  lastFlight=now;
  const box=cv.getBoundingClientRect(),bounds=new Map();
  if(!box.width||!box.height)return closeFlights();
  const k=Math.min(light?.8:1.4,(light?1080:1600)/Math.max(box.width,box.height));
  const w=Math.max(1,Math.round(box.width*k)),h=Math.max(1,Math.round(box.height*k));
  const rect=seat=>{
   if(!bounds.has(seat))bounds.set(seat,seat.getBoundingClientRect());
   return bounds.get(seat);
  };
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  c.setTransform(k,0,0,k,-box.left*k,-box.top*k);c.clearRect(box.left,box.top,box.width,box.height);
  for(const [seat,f] of flights){
   const t=clamp((now-f.start)/starTimes.starFlight);
   if(t>=1||!seat.isConnected||!f.source.isConnected||f.config?.animation===false){flights.delete(seat);continue}
   const a=rect(f.source),b=rect(seat);
   drawFlight(c,a.left+a.width/2,a.top+a.height/2,b.left+b.width/2,b.top+b.height/2,Math.min(180,a.width,b.width),t);
   if(t>=flightContact)f.arrived=true;
  }
  if(!flights.size)return closeFlights();
  flightFrame=requestAnimationFrame(flightTick);
 }catch(err){closeFlights();console.warn('[朔夜] 星轨绘制失败',err)}
}
function launch(source,seat,light,config){
 if(!source?.isConnected||source===seat||!seat?.isConnected)return;
 if(!sheet){
  const cv=document.createElement('canvas'),c=cv.getContext('2d');
  if(!c)return;
  cv.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:10001;transition:none';
  cv.setAttribute('aria-hidden','true');cv.className='shuoye-flight';document.body.appendChild(cv);
  sheet={cv,c};flightFrame=requestAnimationFrame(flightTick);
 }
 flights.set(seat,{source,light,config,start:performance.now()});
 clearTimeout(flightTimeout);flightTimeout=setTimeout(closeFlights,1360);
}

const activeImpacts=new Set();
export function playStar({seat,side,angle,source},key,n,light,config={},art){
 if(!seat?.isConnected||document.hidden||config.animation===false)return;
 light ||= !!art?.crowded?.();
 if(key==='starFlight')return launch(source,seat,light,config);
 const orbit=orbitStates.get(seat);
 if(orbit&&(key==='dial'||key==='rewind')){
  orbit.before=key==='rewind'?n+1:n-1;
  orbit.start=performance.now();orbit.until=orbit.start+starDuration(key,n);
  orbit.n=n;orbit.back=n===12||(key==='rewind'&&n>0);
 }
 const lane=key==='dial'||key==='rewind'?'clock':key.startsWith('dream')?'dream':key.startsWith('void')?'void':'stars';
 const layers=live.get(seat)||new Map();
 layers.get(lane)?.();
 // 星盘和星体贴图使用一致的绘制路径，避免密集光弧在跨画布合成时丢失。
 const canvas=document.createElement('canvas');
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 if(!ctx)return;
 if(key==='voidSpear'&&activeImpacts.size>=2)light=true;
 const width=side*(lane==='clock'?(n===0||n===12?3.66:2.85):2.23);
 const compactSize=Math.min(328,Math.ceil(width));
 const fullSize=lane==='clock'?Math.min(512,Math.ceil(width*1.4)):Math.min(720,Math.ceil(width*Math.max(1.55,devicePixelRatio||1)));
 let px=light?compactSize:fullSize;
 canvas.width=canvas.height=px;canvas.setAttribute('aria-hidden','true');
 canvas.style.cssText='position:absolute;left:50%;top:50%;pointer-events:none;transition:none;transform:translate(-50%,-50%);width:'+width+'px;height:'+width+'px;z-index:'+(lane==='clock'?103:102);
 seat.appendChild(canvas);live.set(seat,layers);layers.set(lane,stop);
 if(key==='voidSpear')activeImpacts.add(stop);
 const nowMs=performance.now(),duration=starDuration(key,n);
 const flight=key==='voidSpear'?flights.get(seat):null;
 const pending=flight&&flight.source===source?flight:null;
 const start=pending?Math.max(nowMs,pending.start+contactMs):nowMs;
 const timer=setTimeout(stop,start-nowMs+duration+300);
 let id,cancel,last=-Infinity,heard=0,drawCost=0,slowFrames=0;
 const cues=[];
 // 在转盘开始时预解码，音效仍由原有的刻度阈值触发。
 const prepare=[];
 if(lane==='clock'&&config.background_audio!==false){
  // 将两次音效准备分散在不同的节拍前，避免与第一帧同时生成。
  for(let k=1;k<=(duration>2000?2:1);k++){
   const run=()=>{
    if(!canvas.isConnected||document.hidden||config.background_audio===false||heard>=k)return;
    if(!chimeSample(key==='rewind',k===2,3072)){
     prepare[k-1]=setTimeout(run,0);
     return;
    }
    cues[k]=prepareChime(key==='rewind',k===2);
   };
   prepare[k-1]=setTimeout(run,k===1?180:965);
  }
 }
 function stop(){
  for(const timer of prepare)clearTimeout(timer);
  for(const sound of cues)sound?.release();
  activeImpacts.delete(stop);
  clearTimeout(timer);if(cancel)cancel();else cancelAnimationFrame(id);canvas.remove();
  if(layers.get(lane)===stop)layers.delete(lane);
 }
 function advance(){if(!cancel)id=requestAnimationFrame(frame)}
 function frame(now,busy,compact){
  // 只在实际绘制较慢且帧间隔已经拉长时收起外围细节，刻度、方向和音效时机不变。
  if(!light&&(compact||(now-last>30&&last>0&&(drawCost>11||slowFrames>=2)))){
   light=true;px=compactSize;
   if(canvas.width!==px)canvas.width=canvas.height=px;
  }
  const t=Math.max(0,(now-start)/duration);
  if(t>=1||!seat.isConnected||!canvas.isConnected||document.hidden||config.animation===false)return stop();
  if(now<start||(pending&&!pending.arrived&&flights.get(seat)===pending)){
   advance();return;
  }
  const reduced=light||(key==='voidSpear'&&activeImpacts.size>2);
  if((cancel&&(compact||!reduced))||now-last>=(reduced?30:15)){
   slowFrames=last>0&&now-last>30?slowFrames+1:0;
   last=now;
   try{
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,px,px);
    ctx.setTransform(px/600,0,0,px/600,px/2,px/2);
    const started=performance.now();
    drawStar(ctx,key,n,t,angle,reduced);
    if(lane==='clock')dialReady=true;
    drawCost=performance.now()-started;
    if(key==='voidSpear'&&!heard&&t*duration>=45&&config.background_audio!==false){
     heard=1;starChime(.46*clamp((config.volumn_audio??8)/8),false,true);
    }
    if(lane==='clock'&&config.background_audio!==false){
     const end=duration>2000,beat=pulseIndex(t*duration/1000,end);
     if(beat>heard){
      heard=beat;
      starChime(.62*clamp((config.volumn_audio??8)/8),key==='rewind',end&&beat===2,cues[beat]);
      cues[beat]=null;
     }
    }
   }catch(err){stop();console.warn('[朔夜] 星盘绘制失败',err);return}
  }
  advance();
 }
 if(art?.schedule)cancel=art.schedule(frame,stop,light);
 else advance();
}
