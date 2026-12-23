/* DEPOT MANAGER — original, data-driven isometric canvas depot & schematic network. */
(()=>{
'use strict';
const W=1200,H=690,instances=new WeakMap(),pal={grass:'#536c56',concrete:'#969d98',road:'#394950',park:'#46585e',brick:'#a65e4a',roof:'#71898f',glass:'#749fae',wire:'#c4cbca',ink:'#102734',cream:'#e4ddd0'};
const esc=v=>String(v??'').replace(/[&<>"]/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[s]);
const arr=v=>Array.isArray(v)?v:Object.values(v||{}),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function mix(a,b,t){let x=String(a).match(/^#([\da-f]{6})$/i),y=String(b).match(/^#([\da-f]{6})$/i);if(!x||!y)return a;let n=parseInt(x[1],16),m=parseInt(y[1],16);return '#'+[16,8,0].map(s=>Math.round((n>>s&255)*(1-t)+(m>>s&255)*t).toString(16).padStart(2,'0')).join('')}
const shade=(c,t)=>mix(c,t>0?'#ffffff':'#10232b',Math.abs(t));
const P=(x,y,z=0)=>[600+(x-y)*8.6,80+(x+y)*4.25-z*10];
function poly(g,p,fill,stroke,width=1){g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}}
function line(g,p,stroke,w=1,dash=[]){g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.lineWidth=w;g.strokeStyle=stroke;g.lineCap='round';g.setLineDash(dash);g.stroke();g.setLineDash([])}
const plane=(g,x,y,w,d,z,c,s)=>poly(g,[P(x,y,z),P(x+w,y,z),P(x+w,y+d,z),P(x,y+d,z)],c,s);
function box(g,x,y,w,d,h,col,roof=shade(col,.22),z=0){
 const a=P(x,y,z),b=P(x+w,y,z),c=P(x+w,y+d,z),d0=P(x,y+d,z),A=P(x,y,h+z),B=P(x+w,y,h+z),C=P(x+w,y+d,h+z),D=P(x,y+d,h+z);
 poly(g,[d0,c,C,D],shade(col,-.09),'#21384055');poly(g,[b,c,C,B],shade(col,-.25),'#21384055');poly(g,[A,B,C,D],roof,'#21384055');return [a,b,c,d0,A,B,C,D]
}
function face(g,x,y,z,w,h,fill,axis='x',stroke='#203c49'){
 const a=P(x,y,z),b=axis==='x'?P(x+w,y,z):P(x,y+w,z),c=axis==='x'?P(x+w,y,z+h):P(x,y+w,z+h),d=P(x,y,z+h);poly(g,[a,b,c,d],fill,stroke,.7)
}
function text(g,s,x,y,size=12,col=pal.ink,align='center',weight='600'){g.font=weight+' '+size+'px -apple-system,BlinkMacSystemFont,Segoe UI,sans-serif';g.textAlign=align;g.textBaseline='middle';g.fillStyle=col;g.fillText(s,x,y)}
function pill(g,s,x,y,bg='#183642',fg='#e7f4ef',size=10){g.font='600 '+size+'px -apple-system,Segoe UI,sans-serif';const w=g.measureText(s).width+14;g.fillStyle=bg;g.beginPath();if(g.roundRect)g.roundRect(x-w/2,y-9,w,18,6);else g.rect(x-w/2,y-9,w,18);g.fill();text(g,s,x,y,size,fg)}
function tree(g,x,y,size=1,variant=0){const [X,Y]=P(x,y);g.fillStyle='#192c2830';g.beginPath();g.ellipse(X+8,Y+3,14*size,5*size,-.17,0,Math.PI*2);g.fill();line(g,[[X,Y],[X,Y-18*size]],'#785747',4*size);let cols=variant?['#6c875e','#819b6b','#a3ad77']:['#355f4e','#4e7c58','#77a06b'];for(let i=0;i<3;i++){g.fillStyle=cols[i];g.beginPath();g.ellipse(X+(i-1)*5*size,Y-(18+i*3)*size,(11-i)*size,(14-i*2)*size,0,0,Math.PI*2);g.fill()}}
function pole(g,x,y,z=6.8){const [a,b]=P(x,y),[c,d]=P(x,y,z);line(g,[[a,b],[c,d]],'#35494b',3);line(g,[P(x-.8,y,z),P(x+1.4,y,z)],'#8f9b92',2);g.fillStyle='#dcebc5';g.fillRect(c+7,d-2,4,3)}
function lane(g,x,y,w,d){plane(g,x,y,w,d,0,pal.park);for(let i=0;i<d;i+=4){line(g,[P(x,y+i,.02),P(x+w,y+i,.02)],'#c6c3b2a0',1.2);}}
function building(g,E,x,y,w,d,h,type,label){
 const raw=E.state?.buildings?.[type];let lvl=Number(raw?.level??raw??1);
 const wall=type==='dispatch'?'#c7b6a0':type==='substation'?'#b8b9af':pal.brick;
 plane(g,x+.6,y+.6,w+1,d+1,0,'#28383b35');box(g,x,y,w,d,h,wall,type==='dispatch'?'#557680':'#799497');
 // clerestory & roof ribs
 if(type!=='dispatch'){
 for(let k=1;k<w;k+=3.5){line(g,[P(x+k,y,h+.01),P(x+k,y+d,h+.01)],'#d1e2dc70',1.6)}
 for(let k=2;k<w-1;k+=6){box(g,x+k,y+d*.27,3,d*.30,.25,'#6e999c','#a3c6c6',h)}
 // broad maintenance garage doors
 for(let k=.8;k<w-2.4;k+=4.4){
 face(g,x+k,y+d+.005,.05,3.5,h-.55,'#315560');
 for(let z=.8;z<h-.6;z+=.65)line(g,[P(x+k,y+d+.01,z),P(x+k+3.5,y+d+.01,z)],'#98b2b7a0',1);
 face(g,x+k+.5,y+d+.01,h-1.2,2.5,.48,'#a8bfc1');
 }
 }else{
 for(let k=1;k<w-1;k+=2.7){for(let z=.55;z<h-.5;z+=1.7){face(g,x+k,y+d+.006,z,1.6,.9,pal.glass);line(g,[P(x+k+.8,y+d+.01,z),P(x+k+.8,y+d+.01,z+.9)],'#e4dccc',.8)}}
 box(g,x+2,y+d,.9,2,.3,'#bdbdad');face(g,x+2,y+d+.02,0,.9,1.8,'#264e54');
 }
 // east side windows and brick lines
 for(let k=1;k<d-1;k+=2.8)face(g,x+w+.004,y+k,h*.5,1.6,Math.min(1,h*.3),'#7fa0a8','y');
 if(type!=='dispatch')for(let zz=.4;zz<h;zz+=.52)line(g,[P(x+w+.006,y,zz),P(x+w+.006,y+d,zz)],'#6f403b3b',1);
 if(lvl>1){for(let i=0;i<Math.min(lvl-1,4);i++)box(g,x+1+i*2.1,y+.7,1.7,1.8,.23,'#243f61','#3b7080',h+.03);}
 const [a,b]=P(x+w*.5,y+d+.02,h+.75);pill(g,label+' · L'+Math.max(0,lvl),a,b,'#294850');
}
const statusCol={ready:'#92e8aa',active:'#48c3e2',broken:'#eb716c',repairing:'#f0b764',maintenance:'#f0b764',parked:'#92e8aa'};
function model(E,v){let m=v.model??v.modelId??v.type??'';if(typeof m==='object')return m;const catalogs=[E.catalog?.models,E.catalog,E.models,E.CATALOG,E.MODELS,E.catalog?.fleet];for(const c of catalogs){if(c){let hit=Array.isArray(c)?c.find(a=>a.id===m||a.key===m||a.name===m):c[m];if(hit)return hit;}}return {}}
function vehicleColor(v,m){let color=v.paint||v.color||m.paint||m.color;const livery=v.livery||'';
 const painted={'Міська синьо-жовта':'#3178af','Біло-синя':'#cbdfe4','Зелена':'#4b9972','Ретро':'#d5ba80','Біло-червона':'#e5ddd4','Графітова':'#435965','М’ятна':'#9cd1b9'};if(painted[livery])return painted[livery]; if(typeof color==='object')color=color.primary||color.body||color[0]; if(typeof color==='string'&&/^#[\da-f]{6}$/i.test(color))return color;let key=String(v.model??v.modelId??v.type??v.id); let ix=[...key].reduce((s,c)=>s+c.charCodeAt(0),0)%6;return ['#e9c44f','#4c9d8d','#87bacb','#d25a54','#d9e2dc','#81a5cc'][ix];}
function drawVehicle(g,E,v,x,y,dir=1,active=false){
 const m=model(E,v),name=m.name||m.label||v.name||String(v.model??v.modelId??'Тролейбус');const articulated=Number(m.length||v.length||0)>=16||/(18|articul|зчлен)/i.test(name);
 const classic=m.type==='класичний'||/skoda|ziu|yumz/i.test(String(v.modelId));const l=articulated?11.8:8.25,w=2.2,z=classic?2.42:2.65,paint=vehicleColor(v,m),roof=shade('#d8ded6',-.1),ink='#213c4c';
 // shadows, tyres & floor; bodies broken into sections for actual articulation
 plane(g,x-.1,y-.05,l+.55,w+.5,0,'#11282b50');
 const sections=articulated?[[0,5.85],[6.22,5.58]]:[[0,l]];
 for(const [start,len] of sections){
  box(g,x+start,y,len,w,z,paint,roof,.28);
  face(g,x+start+.25,y+w+.013,.55,len-.5,classic?.34:.24,({'Міська синьо-жовта':'#f3cf55','Біло-синя':'#376dba','Біло-червона':'#bb4c40','Ретро':'#8f4039'})[v.livery]||shade(paint,-.28));if(Number(v.condition||100)<55){for(let k=.5;k<len;k+=2.7)face(g,x+start+k,y+w+.018,.31,.22,.09,'#8d6958');}
  // windshield & side row windows/doors
  face(g,x+start+.14,y+w+.016,1.15,len-.3,1.04,ink);
  for(let k=.65;k<len-.3;k+=classic?1.05:1.28){face(g,x+start+k,y+w+.02,1.23,.83,.83,'#70939d');line(g,[P(x+start+k+.16,y+w+.024,1.95),P(x+start+k+.56,y+w+.024,2.03)],'#bfdada',.7)}
  let doorOffsets=articulated?[2.2]:[1.2,4,6.6];
  for(let k of doorOffsets.filter(i=>i<len-1)){face(g,x+start+k,y+w+.022,.62,1.08,1.6,'#254a57');face(g,x+start+k+.11,y+w+.023,1.0,.4,1.05,'#86aab1');face(g,x+start+k+.58,y+w+.023,1.0,.4,1.05,'#86aab1');}
  for(let k of [1.3,len-1.4]){let [a,b]=P(x+start+k,y+w+.025,.32);g.fillStyle='#18282b';g.beginPath();g.ellipse(a,b,5.2,5.6,-.2,0,Math.PI*2);g.fill();g.fillStyle='#92a19d';g.beginPath();g.ellipse(a,b,2,2.6,-.2,0,Math.PI*2);g.fill()}
  box(g,x+start+len*.31,y+.52,len*.39,1.12,.16,'#9daea8','#c4d0cb',z+.28)
 }
 if(articulated){box(g,x+5.85,y+.09,.37,w-.18,z-.08,'#41484b','#83898a',.28);for(let a=0;a<3;a++)face(g,x+5.9+a*.105,y+w+.02,.65,.045,1.5,'#c3cfcd')}
 // front face; old and modern model cues based on body style
 const fx=x+l+.005;face(g,fx,y+.12,1.2,w-.24,1.03,ink,'y');face(g,fx+.005,y+.18,1.28,w-.36,.8,shade('#779daa',.1),'y');
 if(classic)line(g,[P(fx+.014,y+w/2,1.24),P(fx+.014,y+w/2,2.23)],'#182b33',1.4);else{face(g,fx+.015,y+.2,2.18,w-.4,.23,'#182e3a','y');line(g,[P(fx+.018,y+.3,2.31),P(fx+.018,y+w-.3,2.31)],'#e5ca69',1)}
 if(v.status==='repairing'){const [xx,yy]=P(x+l*.5,y+w+1,.0);poly(g,[[xx-3,yy],[xx+4,yy],[xx,yy-8]],'#f5a252','#5b4c42');}
 face(g,fx+.01,y+.3,.55,.40,.28,'#e9f3cb','y');face(g,fx+.01,y+w-.7,.55,.4,.28,'#e9f3cb','y');
 if(active){g.fillStyle='#e7f7c333';for(let i of [.42,w-.43]){let [a,b]=P(fx,y+i,.62);g.beginPath();g.ellipse(a+7,b+2,11,4,0,0,Math.PI*2);g.fill()}}
 const [a,b]=P(x+l*.5,y+w*.5,z+.4);
 // twin trolley poles lifted in motion, folded inside yard
 for(const delta of [-.38,.38]){line(g,[P(x+l*.64,y+w/2+delta,z+.42),P(x+l*.10,y+w/2+delta,active?6.25:z+.46)],active?'#29454a':'#465c5b',1.9);if(active){let [X,Y]=P(x+l*.10,y+w/2+delta,6.25);g.fillStyle='#e3d8a2';g.fillRect(X-2,Y-2,4,3)}}
 // vehicle number and actual condition indicator
 const fleetNo=v.number??v.fleetNo??v.no??String(v.id).slice(-3);
 let color=statusCol[v.status]||'#d6de93';
 g.beginPath();g.fillStyle=color;g.arc(a,b-12,3.5,0,Math.PI*2);g.fill();
 pill(g,String(fleetNo),a,b+2,'#13323bdc','#eff3df',9);
 return {x:a,y:b,rx:l*4.6+11,ry:24,id:v.id,name,status:v.status}
}
function worker(g,x,y,phase,j=0){
 let [a,b]=P(x,y);const s=Math.sin(phase*4+j);line(g,[[a,b-5],[a-2+s,b]],'#263c48',2);line(g,[[a,b-5],[a+2-s,b]],'#263c48',2);line(g,[[a,b-14],[a,b-5]],j%2?'#d7a34e':'#dae66a',4);g.fillStyle='#e8c1a0';g.beginPath();g.arc(a,b-17,2.6,0,Math.PI*2);g.fill();
}
function wires(g,x1,y1,x2,y2,step=12){for(let t=0;t<=1.0001;t+=1/Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)/step))){pole(g,x1+(x2-x1)*t,y1+(y2-y1)*t)}for(let offset of [-.38,.38])line(g,[P(x1,y1+offset,6.4),P(x2,y2+offset,6.4)],'#c5d6c7d0',1)}
function depot(g,E,phase,hit,options){
 let state=E.state||{},fleet=arr(state.fleet),time=Number(state.minute??600),night=time<360||time>1200,evening=!night&&(time<480||time>1050);
 let sky=g.createLinearGradient(0,0,0,H);sky.addColorStop(0,night?'#132b43':evening?'#ae9990':'#d7e2d9');sky.addColorStop(1,night?'#25414d':'#97a99d');g.fillStyle=sky;g.fillRect(0,0,W,H);
 // distant site contour, ground slab and bordering road
 plane(g,-3,-3,80,57,-.4,'#617864');plane(g,0,0,76,54,0,pal.grass,'#324943');
 plane(g,0,0,76,1,0,'#b8b6aa');plane(g,0,0,.8,54,0,'#b8b6aa');
 plane(g,0,45,76,9,0,pal.road);plane(g,66,0,10,54,0,pal.road);
 // tram-like rail grooves along the trolley depot
 for(let z of [47.6,50.9])line(g,[P(0,z,.01),P(76,z,.01)],'#172f38',3.6);for(let z of [47.65,50.95])line(g,[P(0,z,.025),P(76,z,.025)],'#9aacad',1);
 for(let k=2;k<65;k+=5){line(g,[P(k,49.25,.03),P(k+2.5,49.25,.03)],'#d9ceae',1.2)}
 // sidewalk strips and crosswalk
 plane(g,0,43.4,66,1.4,.08,'#b9b6ac');plane(g,64.5,0,1.5,45,.08,'#b9b6ac');
 for(let k=0;k<7;k++)plane(g,59+k*.85,44.3,.4,7.8,.025,'#c8cdc5');
 // central forecourt & parking
 plane(g,15,17,48,25,0,'#9ba5a0');lane(g,18,19,43,20);plane(g,16,40,48,2.4,0,'#b2b6aa');
 // perimeter fencing & pylons
 for(let i=0;i<=65;i+=5)line(g,[P(i,1,0),P(i,1,1.7)],'#465b4e',2);
 line(g,[P(0,1,.8),P(65,1,.8)],'#465b4e',1.2);line(g,[P(0,1,1.7),P(65,1,1.7)],'#465b4e',1.2);
 // entrance gate, inspection booth, route signs
 box(g,55,42.5,3.6,1.4,1.7,'#e4d7bb','#647d83');face(g,55.4,43.91,.7,2.8,.72,'#4c7b87');
 for(let x of [59,64])box(g,x,43,.34,.7,2.7,'#bd8060','#d5caca');
 line(g,[P(59,43.3,1.45),P(63.9,43.3,1.45)],'#ddc9a7',3);line(g,[P(59.7,43.3,1.45),P(60.5,43.3,1.45)],'#a34c4e',3);
 // building row
 building(g,E,6,3,26,12,5.3,'workshop','РЕМОНТНИЙ ЦЕХ');building(g,E,35,3,25,12,5,'depot','СТОЯНКОВИЙ ЦЕХ');
 building(g,E,3,18,11,8,4.8,'dispatch','ДИСПЕТЧЕРСЬКА');building(g,E,3,31,11,7.3,3.5,'substation','ПІДСТАНЦІЯ');
 // electrical equipment, transformer fins
 for(let k=0;k<3;k++){box(g,4+k*3.2,39.5,2.3,2.2,1.7,'#6e8584','#94a39c');for(let a=0;a<3;a++)line(g,[P(4+k*3.2+.3+a*.6,41.71,.2),P(4+k*3.2+.3+a*.6,41.71,1.4)],'#283e46',1.2)}
 // Visible upgrades: paid wash and charging infrastructure.
 const wash=Number(E.state?.buildings?.wash||0),charging=Number(E.state?.buildings?.charging||0),net=Number(E.state?.buildings?.network||1);
 if(wash>0){box(g,15.4,12,7,4,2.6,'#a5b5ac','#74a8ab');const [a,b]=P(19,16,3.3);pill(g,'МИЙКА · L'+wash,a,b)}
 if(charging>0){for(let i=0;i<charging;i++){box(g,61.3,19+i*5,.65,.9,1.65,'#82a89f','#c5d5ba');const [a,b]=P(61.7,19.6+i*5,1.7);pill(g,'⚡',a,b,'#1a6060','#e5f6c8',10)}}
 if(net>1)for(let i=1;i<=net;i++)pole(g,64.1,10+i*6,6.8);
 // garden trees
 for(const [x,y,s,v] of [[2,6,1.2,0],[2,13,.9,1],[3,28,1.15,0],[8,28,1,1],[13,28,.9,0],[2,43,1.15,0],[10,43,.9,1],[30,43,.8,0],[39,43,.95,1],[47,43,1,0],[62,17,1,0],[62,7,1.1,1],[62,27,.85,0]])tree(g,x,y,s,v)
 // parking fleet depth order — actual vehicles, not clones
 const parked=fleet.filter(v=>!['active','running','route','in_service'].includes(v.status));
 const running=fleet.filter(v=>['active','running','route','in_service'].includes(v.status));
 const queue=parked.slice(0,24).map((v,i)=>({v,x:19+(i%3)*14,y:19+Math.floor(i/3)*2.84,active:false}));
 const driveN=Math.min(running.length,4);
 for(let i=0;i<driveN;i++){let q=(phase*.022+i/driveN)%1;queue.push({v:running[i],x:2+q*58,y:50,active:true})}
 queue.sort((a,b)=>(a.x+a.y)-(b.x+b.y));for(const obj of queue)hit.push(drawVehicle(g,E,obj.v,obj.x,obj.y,1,obj.active));
 // overhead contact lines above roadway and yard
 if(options.wires){wires(g,0,49,76,49,13);wires(g,17,17,62,17,15);wires(g,17,40,62,40,15);line(g,[P(62,40,6.4),P(65,49,6.4)],'#c5d6c7d0',1)}
 for(let i=0;i<5;i++)worker(g,16+(i*8.7+Math.sin(phase*.48+i)*2)%44,42+(i%2)*.65,phase,i);
 // weather and day tint; never obscure foreground labels
 if(night||evening){g.fillStyle=night?'#10233d60':'#c6743a19';g.fillRect(0,0,W,H);for(let i=0;i<5;i++){let [x,y]=P(5+i*14,49,6.6);let glow=g.createRadialGradient(x,y,0,x,y,22);glow.addColorStop(0,'#f5df93a0');glow.addColorStop(1,'#f5df9300');g.fillStyle=glow;g.fillRect(x-23,y-23,46,46)}}
 let weather=String(state.weather?.id??state.weather?.name??state.weather??'').toLowerCase();if(/rain|дощ|snow|сніг/.test(weather)){let snow=/snow|сніг/.test(weather);for(let i=0;i<76;i++){let x=(i*103+phase*(snow?16:55))%W,y=(i*71+phase*(snow?22:105))%H;if(snow){g.fillStyle='#edf3f0a0';g.beginPath();g.arc(x,y,1.4,0,Math.PI*2);g.fill()}else line(g,[[x,y],[x-7,y+15]],'#daecf363',1)}}
 text(g,'ДЕПО  № 1',45,34,21,'#17363b','left','800');text(g,'ЕКСПЛУАТАЦІЙНИЙ МАЙДАНЧИК',45,56,10,'#17363b','left','700');
 pill(g,parked.length+' у депо · '+running.length+' на лінії',W-170,37,'#16363de8','#e1f1e3',13);
 if(parked.length>24)pill(g,'+'+(parked.length-24)+' у резерві',W-135,62);
}
// Fictional Ukrainian city map with original geometry and live route state.
const MAPW=1120,MAPH=650,cityRoutes=[
 [[220,395],[285,395],[340,355],[380,310],[430,310],[475,270],[510,245]],
 [[950,530],[840,470],[700,390],[580,390],[510,310],[475,270],[510,245]],
 [[110,575],[220,545],[320,480],[380,395],[420,315],[475,270]],
 [[240,545],[285,445],[310,395],[380,310],[470,310],[700,390]],
 [[210,90],[230,130],[290,205],[380,270],[430,310],[310,395],[220,395]],
 [[650,480],[650,390],[580,390],[510,310],[710,245],[850,180],[1040,110]]
],routeColors=['#eb9949','#5fc4be','#d96975','#8389db','#c5b765','#3597d2'];
const cityLabels=[['ПІВНІЧНИЙ',210,95],['ЛЕВАДА',930,90],['ЦЕНТРАЛЬНИЙ',470,258],['ВОКЗАЛЬНИЙ',255,440],['ПІВДЕННИЙ',1000,500],['ПРОМИСЛОВИЙ',125,570]];
function routePath(r,i){const pts=cityRoutes[i%cityRoutes.length];return i>=cityRoutes.length?pts.map(([x,y])=>[x+Math.floor(i/6)*7,y+Math.floor(i/6)*9]):pts}
function routeColor(r,i){return /^#[\da-f]{6}$/i.test(r.color||'')?r.color:routeColors[i%routeColors.length]}
function pointAt(p,t){let lens=p.slice(1).map((b,i)=>Math.hypot(b[0]-p[i][0],b[1]-p[i][1])),total=lens.reduce((a,b)=>a+b,0),u=t*total;for(let i=0;i<lens.length;i++){if(u<=lens[i]){let q=lens[i]?u/lens[i]:0;return [p[i][0]+(p[i+1][0]-p[i][0])*q,p[i][1]+(p[i+1][1]-p[i][1])*q]}u-=lens[i]}return p.at(-1)}
function distSeg(p,a,b){let x=b[0]-a[0],y=b[1]-a[1],t=clamp(((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y||1),0,1);return Math.hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*y)}
function network(g,E,phase,hit,opts){
 const state=E.state||{},rs=arr(state.routes),fleet=arr(state.fleet);
 g.fillStyle='#162e3a';g.fillRect(0,0,MAPW,MAPH);g.save();
 // parks (subtle contour and forest clusters)
 for(const p of [[[15,20],[160,20],[205,182],[130,246],[15,210]],[[785,15],[1105,10],[1100,115],[1000,145],[840,100]],[[720,450],[820,400],[900,490],[1080,510],[1100,635],[720,630]],[[15,470],[130,485],[225,640],[15,640]]]){poly(g,p,'#274b43','#345c4d',1.5);for(let i=0;i<10;i++){const [a,b]=p[i%p.length];g.fillStyle='#3e6c57';g.beginPath();g.arc(a+(i*29)%55,b+(i*17)%30,4,0,Math.PI*2);g.fill()}}
 // urban blocks inspired by real street geometry
 for(let y=72;y<620;y+=46)for(let x=25;x<1110;x+=54){const n=(x*37+y*13)%17;if(n<5||x>540&&x<705)continue;g.fillStyle=n%3===0?'#334951':'#263f48';g.fillRect(x+4,y+5,40,28);g.fillStyle='#57717a25';g.fillRect(x+8,y+8,29,2)}
 // blue river and banks; bridges match route crossings
 const river=[[620,0],[595,90],[630,145],[600,220],[645,310],[610,390],[655,475],[625,555],[660,650]];
 line(g,river,'#0f222d',78);line(g,river,'#387389',67);line(g,river.map(([x,y])=>[x+8,y]),'#528e9f6b',18);line(g,river.map(([x,y])=>[x-9,y]),'#8bb9bb19',1.2);
 // street corridors each route shared, underlying gray strokes
 for(const p of cityRoutes){line(g,p,'#102734',17);line(g,p,'#45616a',12);line(g,p,'#78909730',2)}
 // radial secondary streets, rail corridor 
 for(let j=0;j<cityRoutes.length-1;j++){const a=cityRoutes[j],b=cityRoutes[j+1];for(let i=0;i<=a.length-2;i+=3){line(g,[a[i],b[Math.min(i+1,b.length-1)]],'#304c55',4)}}
 line(g,[[0,530],[250,445],[360,470],[550,538],[740,580],[1120,580]],'#8fa1a0',3,[8,6]);
 for(const [label,x,y] of cityLabels)text(g,label,x,y,12,'#a6bab6','center','700');
 // Park icons and depot
 const depotPt=[240,545];g.fillStyle='#86d2a9';g.fillRect(depotPt[0]-10,depotPt[1]-10,20,20);g.strokeStyle='#173c42';g.lineWidth=2;g.strokeRect(depotPt[0]-10,depotPt[1]-10,20,20);text(g,'Д',...depotPt,13,'#183a3f','center','800');text(g,'ДЕПО',depotPt[0]+19,depotPt[1],10,'#a5ebc1','left');
 rs.forEach((r,i)=>{
  const path=routePath(r,i),color=routeColor(r,i),locked=r.unlocked===false||r.locked===true,selected=opts.selected===r.id;
  if(opts.routes===false&&locked)return;
  if(selected)line(g,path,'#daf9f45f',15);
  line(g,path,locked?'#6c7979':color,selected?8:5,locked?[7,7]:[]);
  const stops=arr(r.stops);let n=Math.max(2,stops.length||path.length),assigned=fleet.filter(v=>v.status==='active'&&(v.routeId===r.id||v.route===r.id||v.assignedRoute===r.id));
  for(let j=0;j<n;j++){let pos=pointAt(path,j/(n-1));g.beginPath();g.fillStyle=locked?'#687b7b':'#ecf6ef';g.arc(...pos,selected?5:3.6,0,Math.PI*2);g.fill();g.beginPath();g.strokeStyle=color;g.lineWidth=1.4;g.arc(...pos,selected?5:3.6,0,Math.PI*2);g.stroke();if(selected&&stops[j]&&j%Math.max(1,Math.ceil(n/8))===0){let label=typeof stops[j]==='object'?stops[j].name:stops[j];pill(g,String(label),pos[0],pos[1]-16,'#152d39eb','#e7f4e9',10)}}
  if(!locked){for(let j=0;j<Math.min(assigned.length,9);j++){let [x,y]=pointAt(path,(phase*.016+j/Math.max(1,Math.min(assigned.length,9)))%1);g.fillStyle=color;g.beginPath();g.arc(x,y,6.5,0,Math.PI*2);g.fill();g.fillStyle='#eff5ee';g.beginPath();g.roundRect?.(x-3,y-4,6,8,2);if(!g.roundRect)g.rect(x-3,y-4,6,8);g.fill();}}
  const first=path[0],last=path.at(-1),label=r.number??r.num??r.id;for(let p of [first,last])pill(g,String(label),p[0],p[1],locked?'#4c6165':color,'#132c35',13);
  hit.push({id:r.id,path,color,name:r.name,assigned:assigned.length})
 });g.restore();
 text(g,'МІСЬКА МЕРЕЖА',29,28,18,'#e1f0e7','left','800');text(g,'СХЕМАТИЧНА КАРТА · МАРШРУТИ ТА ЗУПИНКИ',29,49,10,'#9db9b4','left','650');
 const [x,y]=[MAPW-49,33];line(g,[[x,y+13],[x,y-14]],'#abc4bd',1.5);poly(g,[[x,y-16],[x-5,y-4],[x+5,y-4]],'#abc4bd');text(g,'Пн',x,y+24,9,'#bdd5cf');
}
function getInstance(container,E,U,mode){
 if(!container||!E)return null;instances.get(container)?.destroy();
 const map=mode==='network',baseW=map?MAPW:W,baseH=map?MAPH:H;
 container.innerHTML=`<div class="ds-wrap ${map?'ds-map':'ds-depot'}"><div class="ds-stage"><canvas aria-label="${map?'Схема маршрутів Черемира':'Ізометрична територія тролейбусного депо'}"></canvas><div class="ds-zoom"><button type="button" data-ds="plus" aria-label="Збільшити">+</button><button type="button" data-ds="minus" aria-label="Зменшити">−</button><button type="button" data-ds="reset" aria-label="Повний вид">⊙</button></div></div><div class="ds-foot"><div class="ds-legend"></div><button type="button" class="ds-toggle" data-ds="toggle">${map?'Усі маршрути':'Контактна мережа'} <span>●</span></button></div><div class="ds-hint" aria-live="polite"></div></div>`;
 const canvas=container.querySelector('canvas'),stage=container.querySelector('.ds-stage'),legend=container.querySelector('.ds-legend'),hint=container.querySelector('.ds-hint');
 if(!canvas||!stage)return null;
 const g=canvas.getContext('2d');if(!g)return null;
 let alive=true,raf=0,last=0,hit=[],fit=1,ox=0,oy=0,zoom=1,panX=0,panY=0,down=null,dirty=true,lastLegend='',opts={selected:null,wires:true,routes:true};
 function select(id){
 const target=U||window.DepotUI||window.UI;
 if(target&&typeof target.go==='function')target.go(map?'routes':'fleet',map?{routeId:id}:{vehicleId:id});else{container.dispatchEvent(new CustomEvent(map?'depot-route-select':'depot-vehicle-select',{detail:{id},bubbles:true}));}
 }
 function resize(){
 const rect=canvas.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1),w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;dirty=true}
 }
 function updateLegend(){
 const fleet=arr(E.state?.fleet),routes=arr(E.state?.routes);
 let html=map?routes.map((r,i)=>`<button type="button" class="ds-route-chip ${opts.selected===r.id?'chosen':''}" data-route="${esc(r.id)}" style="--route-color:${routeColor(r,i)}"><i></i><span>${esc(r.number??r.num??r.id)} · ${esc(r.name??'Маршрут')}</span></button>`).join(''):[
 ['ready','У депо'],['active','На лінії'],['broken','Несправні'],['repairing','У ремонті']].map(([x,label])=>`<span class="ds-stat"><i style="--route-color:${statusCol[x]}"></i>${label} <b>${fleet.filter(v=>v.status===x||(x==='active'&&['running','route','in_service'].includes(v.status))||(x==='ready'&&v.status==='parked')).length}</b></span>`).join('');
 if(html!==lastLegend){legend.innerHTML=html;lastLegend=html}
 }
 const start=performance.now();
 function frame(now){
 if(!alive||!container.isConnected){destroy();return}
 raf=requestAnimationFrame(frame);if(!dirty&&now-last<33)return;last=now;dirty=false;
 resize();g.setTransform(1,0,0,1,0,0);g.fillStyle=map?'#162e3a':'#a3b3a6';g.fillRect(0,0,canvas.width,canvas.height);
 fit=Math.min(canvas.width/baseW,canvas.height/baseH)*zoom;ox=(canvas.width-baseW*fit)/2+panX;oy=(canvas.height-baseH*fit)/2+panY;
 g.setTransform(fit,0,0,fit,ox,oy);hit=[];const phase=(now-start)/1000;
 if(map)network(g,E,phase,hit,opts);else depot(g,E,phase,hit,opts);g.setTransform(1,0,0,1,0,0);
 if(Math.floor(phase*3)!==Math.floor((phase-.034)*3))updateLegend();
 }
 function at(ev){let r=canvas.getBoundingClientRect(),x=(ev.clientX-r.left)*canvas.width/r.width,y=(ev.clientY-r.top)*canvas.height/r.height;return [(x-ox)/fit,(y-oy)/fit]}
 function hitAt(pos){if(map){let out=null,d=22;for(let item of hit)for(let k=0;k<item.path.length-1;k++){let z=distSeg(pos,item.path[k],item.path[k+1]);if(z<d){d=z;out=item}}return out}
  let found=null,best=1;for(let item of hit){let dist=((pos[0]-item.x)/item.rx)**2+((pos[1]-item.y)/item.ry)**2;if(dist<best){best=dist;found=item}}return found;
 }
 const pointerDown=ev=>{down={x:ev.clientX,y:ev.clientY,panX,panY};canvas.setPointerCapture?.(ev.pointerId)};
 const pointerMove=ev=>{if(down&&zoom>1&&Math.hypot(ev.clientX-down.x,ev.clientY-down.y)>6){let ratio=canvas.width/canvas.getBoundingClientRect().width;panX=clamp(down.panX+(ev.clientX-down.x)*ratio,-canvas.width,canvas.width);panY=clamp(down.panY+(ev.clientY-down.y)*ratio,-canvas.height,canvas.height);dirty=true;return}const h=hitAt(at(ev));canvas.style.cursor=h?'pointer':zoom>1?'grab':'default';hint.textContent=h?String(h.name||h.id)+(map?' · '+h.assigned+' призначено':h.status?' · '+( ({ready:'готовий',active:'на лінії',broken:'несправний',repairing:'ремонт'})[h.status]||h.status):''):map?'Торкніться лінії маршруту, щоб обрати':'Торкніться тролейбуса, щоб відкрити картку';};
 const pointerUp=ev=>{if(!down)return;const distance=Math.hypot(ev.clientX-down.x,ev.clientY-down.y);down=null;if(distance>8)return;let h=hitAt(at(ev));if(h){opts.selected=h.id;dirty=true;updateLegend();select(h.id)}};
 const click=ev=>{const b=ev.target.closest('button');if(!b)return;let a=b.dataset.ds;if(a==='plus')zoom=clamp(zoom+.3,1,2.5);if(a==='minus')zoom=clamp(zoom-.3,1,2.5);if(a==='reset'){zoom=1;panX=0;panY=0}if(a==='toggle'){if(map)opts.routes=!opts.routes;else opts.wires=!opts.wires;b.classList.toggle('off',map?!opts.routes:!opts.wires)}if(zoom===1){panX=0;panY=0}if(b.dataset.route!==undefined){const route=arr(E.state?.routes).find(r=>String(r.id)===b.dataset.route);if(route){opts.selected=route.id;updateLegend();select(route.id)}}dirty=true};
 const changed=()=>{dirty=true;updateLegend()};
 const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(()=>{dirty=true;resize()}):null;observer?.observe(stage);
 function destroy(){if(!alive)return;alive=false;cancelAnimationFrame(raf);observer?.disconnect();document.removeEventListener('depot-change',changed);canvas.removeEventListener('pointerdown',pointerDown);canvas.removeEventListener('pointermove',pointerMove);canvas.removeEventListener('pointerup',pointerUp);container.removeEventListener('click',click);if(instances.get(container)?.destroy===destroy)instances.delete(container)}
 canvas.addEventListener('pointerdown',pointerDown);canvas.addEventListener('pointermove',pointerMove);canvas.addEventListener('pointerup',pointerUp);canvas.addEventListener('pointercancel',()=>{down=null});container.addEventListener('click',click);document.addEventListener('depot-change',changed);updateLegend();hint.textContent=map?'Торкніться лінії маршруту, щоб обрати':'Торкніться тролейбуса, щоб відкрити картку';const api={destroy,resize,select};instances.set(container,api);raf=requestAnimationFrame(frame);return api;
}
window.DepotScene={mount:(container,E,U)=>getInstance(container,E,U,'depot'),mountNetwork:(container,E,U)=>getInstance(container,E,U,'network'),mountMap:(container,E,U)=>getInstance(container,E,U,'network'),destroy:container=>instances.get(container)?.destroy(),drawDepot:depot,drawNetwork:network};
})();
