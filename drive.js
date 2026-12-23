/* DEPOT MANAGER — interactive local vehicle driving simulation, no device access. */
(() => {
  'use strict';
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), lerp=(a,b,t)=>a+(b-a)*t;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt=n=>String(Math.floor(n)).padStart(2,'0');
  const kmh=mps=>mps*3.6;
  const DT_SCALE=1.7; // compressed playable time, real distance in metres
  let live=null;
  const seedHash=s=>Array.from(String(s||'')).reduce((h,c)=>(h*31+c.codePointAt(0))>>>0,1);
  function chooseRoute(E,v){
    return E.state.routes.find(r=>r.id===v.routeId)||E.state.routes.find(r=>r.unlocked!==false)||E.state.routes[0];
  }
  function modelFor(E,v){return (Array.isArray(E.catalog)?E.catalog.find(m=>m.id===v.modelId):E.catalog?.[v.modelId])||E.models?.[v.modelId]||{}}
  function makeSession(v,model,route){
    const rawStops=(route?.stops||[]).map(x=>typeof x==='string'?x:x.name).filter(Boolean);
    const fallback=['Вокзал','Площа Соборна','Університет','Кінцева'];
    const count=rawStops.length>=4?4:3;
    let length=clamp(Number(route?.length||route?.lengthKm||8)*1000*.145,570,865);
    length=Math.min(length,Math.max(180,Number(route?.length||route?.lengthKm||8)*2000));
    const stops=Array.from({length:count},(_,i)=>({id:i,distance:Math.round(length*(i+1)/(count+1)),name:rawStops[Math.min(rawStops.length-1,Math.floor(i*rawStops.length/count))]||fallback[i],state:'waiting',passengers:0,error:0}));
    const capacity=Math.max(20,Number(model.capacity||model.passengers||90));
    return {tripId:'drive-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12),distance:0,speed:0,x:0,steer:0,elapsed:0,routeLength:length,stops,lights:[{distance:Math.round(length*.44),phaseOffset:7,passed:false},{distance:Math.round(length*.81),phaseOffset:16,passed:false}],hazards:[{distance:Math.round(length*.55),lane:-.20,passed:false,kind:'van'}],boarding:0,doorOpen:false,boardingStop:null,load:Math.round(capacity*.19),capacity,passengers:0,incidents:0,score:100,overspeed:0,speedPenalty:false,edgePenalty:false,finished:false,paused:false,started:false,messages:[],lastMessage:'Тримайтеся правої смуги. Зупиніться біля павільйону та відчиніть двері.',lastTone:'',ticks:0,roadSeed:seedHash(route?.id||route?.name),energyRate:Number(model.energyKwh||model.energy||model.consumption||2.0),accelRate:clamp(Number(model.power||150)/Math.max(10,Number(model.length||12))*.115,1.02,1.78),maxMps:model.type==='класичний'?16.2:17.3,routeId:route?.id,payments:0};
  }
  const nextStop=s=>s.stops.find(x=>x.state==='waiting'||x.state==='boarding');
  const speedLimit=s=>{const station=nextStop(s);if(station&&station.distance-s.distance<65&&station.distance>=s.distance-15)return 35;return (Math.floor(s.distance/180)%2===0?50:40)};
  function signalColor(light,time){
    const p=(time+light.phaseOffset)%27;
    return p<12?'red':p<24?'green':'amber';
  }
  function feedback(s,msg,kind='info'){s.lastMessage=msg;s.lastTone=kind;s.messages.unshift({text:msg,kind,time:s.elapsed});if(s.messages.length>5)s.messages.pop();}
  function incident(s,msg,points=10){s.incidents++;s.score=clamp(s.score-points,0,100);feedback(s,msg,'bad');}
  function toggleDoors(s){
    if(s.finished||s.paused)return false;
    if(s.doorOpen){
      if(s.boarding>0){feedback(s,'Зачекайте, пасажири ще сідають.','warn');return false;}
      s.doorOpen=false;feedback(s,'Двері зачинені. Рух дозволено.','good');return true;
    }
    if(s.speed>.45){feedback(s,'Зупиніть транспорт повністю перед відкриттям дверей.','warn');return false;}
    const stop=nextStop(s);
    if(!stop||Math.abs(s.distance-stop.distance)>13){feedback(s,'Двері відчиняються лише на зупинці, у межах 13 м.','warn');return false;}
    if(stop.state!=='waiting')return false;
    s.speed=0;s.doorOpen=true;s.boarding=3.2;s.boardingStop=stop.id;s.started=true;stop.state='boarding';stop.error=Math.abs(s.distance-stop.distance);
    feedback(s,'Посадка та висадка пасажирів…','good');return true;
  }
  function step(s,dt,input={}){
    if(s.finished||s.paused)return;
    dt=clamp(dt,0,.11);s.ticks++;
    const movingInput=input.throttle||input.brake||input.left||input.right;s.started ||= !!movingInput;if(!s.started)return;s.elapsed+=dt*DT_SCALE;
    if(s.boarding>0){
      s.speed=0;s.boarding=Math.max(0,s.boarding-dt);
      if(s.boarding<=0){
        const p=s.stops.find(x=>x.id===s.boardingStop);
        if(p&&p.state==='boarding'){
          const leaving=Math.round(s.load*.25),available=s.capacity-(s.load-leaving);
          const entering=clamp(8+(s.roadSeed+13*p.id)%21,3,available);
          s.load=clamp(s.load-leaving+entering,0,s.capacity);s.passengers+=entering;p.passengers=entering;p.state='served';
          if(p.error<=4){s.score=Math.min(100,s.score+3);feedback(s,'Ідеальна зупинка! +' + entering + ' пасажирів. Зачиніть двері.','good')}
          else {s.score=clamp(s.score-2,0,100);feedback(s,'Посадка завершена: +' + entering + ' пасажирів. Зачиніть двері.','good')}
        }
        s.boardingStop=null;
      }
      return;
    }
    if(s.doorOpen){s.speed=0;if(input.throttle&&s.ticks%40===0)feedback(s,'Спочатку зачиніть двері.','warn');return;}
    const prev=s.distance;
    let accel=input.brake?-3.8:input.throttle?(s.accelRate||1.46):-.52;
    if(s.speed>15.5&&accel>0)accel=.22;
    s.speed=clamp(s.speed+accel*dt*DT_SCALE,0,s.maxMps||17.3);
    if(s.speed<.06&&!input.throttle)s.speed=0;
    const steer=(input.right?1:0)-(input.left?1:0);s.steer=lerp(s.steer,steer,clamp(dt*6,0,1));
    if(s.speed>.5){s.x=clamp(s.x+s.steer*dt*(.36+s.speed*.038),-.88,.88)}
    if(Math.abs(s.x)>.85&&s.speed>6&&!s.edgePenalty){s.edgePenalty=true;incident(s,'Ви зачепили бордюр. Тримайте дистанцію.');s.speed*=.55}
    if(Math.abs(s.x)<.70)s.edgePenalty=false;
    s.distance=Math.min(s.routeLength,s.distance+s.speed*dt*DT_SCALE);
    for(const st of s.stops){if(st.state==='waiting'&&s.distance>st.distance+16){st.state='missed';incident(s,'Пропущено зупинку «'+st.name+'».',13)}}
    for(const light of s.lights)if(!light.passed&&prev<light.distance&&s.distance>=light.distance){light.passed=true;if(signalColor(light,s.elapsed)==='red'){incident(s,'Проїзд на червоне світло.');s.speed*=.65}else feedback(s,'Перехрестя пройдено.','good');}
    for(const hz of s.hazards)if(!hz.passed&&prev<hz.distance&&s.distance>=hz.distance){hz.passed=true;if(Math.abs(s.x-hz.lane)<.34&&s.speed>1.6){incident(s,'Небезпечне зближення з автомобілем.',14);s.speed*=.30}else feedback(s,'Перешкоду об’їхано безпечно.','good');}
    const limit=speedLimit(s);if(kmh(s.speed)>limit+3){s.overspeed+=dt*DT_SCALE;if(s.overspeed>2&&!s.speedPenalty){s.speedPenalty=true;incident(s,'Перевищення швидкісного обмеження.',6)}}else{s.overspeed=Math.max(0,s.overspeed-2*dt);if(s.overspeed===0)s.speedPenalty=false}
    if(s.distance>=s.routeLength-0.01){s.finished=true;s.speed=0;if(s.stops.every(st=>st.state==='served'))s.score=clamp(s.score+2,0,100);}
  }
  function result(s){return {tripId:s.tripId,runId:s.tripId,distanceKm:Number((s.distance/1000).toFixed(3)),passengers:Math.round(s.passengers),incidents:Math.round(s.incidents),score:Math.round(s.score),minutes:clamp(Math.ceil(s.elapsed/60),1,180),energyKwh:Math.max(0,Number((s.distance/1000*Math.max(.1,s.energyRate||2)*(1+s.incidents*.03)).toFixed(2))),routeId:s.routeId};}
  function rgba(hex,alpha){return /^#[0-9a-f]{6}$/i.test(hex||'')?'rgba('+[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(',')+','+alpha+')':'rgba(112,199,165,'+alpha+')'}
  function polygon(g,pts,fill){g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.closePath();g.fillStyle=fill;g.fill();}
  function box(g,x,y,w,h,r,fill,stroke){g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.stroke()}}
  function line(g,a,b,color,width){g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.strokeStyle=color;g.lineWidth=width;g.stroke();}
  function canvasView(canvas,s,v,model,route){
    const rect=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
    const w=Math.max(240,rect.width),h=Math.max(230,rect.height);
    if(Math.abs(canvas.width-w*dpr)>2||Math.abs(canvas.height-h*dpr)>2){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
    const g=canvas.getContext('2d');if(!g)return;
    g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
    const horizon=h*.38,ground=h*.84,road=w*.64;
    const bend=z=>Math.sin((s.distance+z)*.015)*.20-Math.sin(s.distance*.015)*.20;
    const project=(z,x=0,y=0)=>{const p=18/(Math.max(0,z)+18);return {x:w*.50+(x-s.x*.54+bend(z))*road*p,y:horizon+(ground-horizon)*p-y*h*.035*p,p}};
    const sky=g.createLinearGradient(0,0,0,horizon+45);sky.addColorStop(0,'#779eac');sky.addColorStop(.72,'#c7d8d5');sky.addColorStop(1,'#ebddd1');g.fillStyle=sky;g.fillRect(0,0,w,ground);
    // City skyline at horizon: the distinct roof shapes of a Ukrainian mixed block.
    for(let i=0;i<16;i++){let bw=w/15,bl=(.035+(i*17%7)*.009)*h;g.fillStyle=i%3===0?'#7d9494':i%2===0?'#8d9ea0':'#9aabaa';g.fillRect(i*bw-8,horizon-bl,bw+3,bl);if(i%5===2){g.beginPath();g.moveTo(i*bw-8,horizon-bl);g.lineTo(i*bw+bw*.35,horizon-bl-h*.025);g.lineTo(i*bw+bw+2,horizon-bl);g.fill();}}
    g.fillStyle='#aebcb2';g.fillRect(0,horizon,w,ground-horizon);
    const roadBand=(z1,z2)=>{
      const p=(a,b)=>project(a,b);
      const colors=['#677e7b','#8da2a0','#9aa8a3','#444d51'];
      polygon(g,[p(z1,-2.0),p(z1,2.0),p(z2,2.0),p(z2,-2.0)],colors[0]);
      polygon(g,[p(z1,-1.42),p(z1,1.42),p(z2,1.42),p(z2,-1.42)],colors[2]);
      polygon(g,[p(z1,-1),p(z1,1),p(z2,1),p(z2,-1)],colors[3]);
      // Curb strips and roadway edges.
      for(const x of [-1,1])polygon(g,[p(z1,x),p(z1,x+(x>0?.04:-.04)),p(z2,x+(x>0?.04:-.04)),p(z2,x)],'#d0d4cc');
      const idx=Math.floor((s.distance+z1)/8);
      if(idx%2===0){const x=-.54;polygon(g,[p(z1,x-.012),p(z1,x+.012),p(z2,x+.012),p(z2,x-.012)],'#e4e0be');}
      // Lane divider — expected driving lane is slightly right of the road center.
      if(idx%2===1){const x=.48;polygon(g,[p(z1,x-.009),p(z1,x+.009),p(z2,x+.009),p(z2,x-.009)],'#c2c3bf')}
    };
    const offset=8-(s.distance%8);
    for(let z=offset+220;z>0;z-=8)roadBand(Math.max(0,z-8),z);
    roadBand(0,Math.min(offset,8));
    // Poles/buildings recede down a true moving world rather than a static scenery image.
    function building(z,side,i){
      const x=side*1.58,base=project(z,x),far=project(z+18,x),p=project(z,x,9+(i*7%5)*2),pf=project(z+18,x,9+(i*7%5)*2),outer=project(z,x+side*.9),outTop=project(z,x+side*.9,9+(i*7%5)*2);
      if(base.p<.06)return;
      const col=['#a8afaa','#a38f82','#82979a','#d1c4a7','#919da4'][i%5];
      polygon(g,[base,far,pf,p],col);polygon(g,[base,outer,outTop,p],i%2===0?'#87938d':'#8e9690');
      const floorCount=3+(i%3);
      for(let floor=0;floor<floorCount;floor++){
        const frac=(floor+.22)/floorCount, up=(floor+.62)/floorCount;
        for(let c=0;c<3;c++){
          const a=.12+c*.27,b=a+.12;
          const win=(xx,yy)=>({x:lerp(lerp(base.x,outer.x,xx),lerp(p.x,outTop.x,xx),yy),y:lerp(lerp(base.y,outer.y,xx),lerp(p.y,outTop.y,xx),yy)});
          polygon(g,[win(a,frac),win(b,frac),win(b,up),win(a,up)],(i+c+floor)%4===0?'#d2c4a2':'#435b63');
        }
      }
    }
    function pole(z,side){
      const x=side*1.23,b=project(z,x),t=project(z,x,7.1);
      line(g,b,t,'#455b5b',Math.max(1,b.p*3.4));line(g,t,project(z,side*.23,7.1),'#526261',Math.max(.6,b.p*1.5));
      line(g,project(z,x,5.5),project(z,x+side*.36,5.5),'#485d5d',Math.max(.6,b.p*2));
      const lamp=project(z,x+side*.36,5.5);g.fillStyle='#d8decf';g.fillRect(lamp.x-4*b.p,lamp.y,8*b.p,2*b.p);
    }
    for(let i=Math.ceil((s.distance+210)/28);i>=Math.floor(s.distance/28);i--){
      const z=i*28-s.distance;if(z<.5)continue;
      building(z,-1,i+s.roadSeed%9);building(z+7,1,i+3+s.roadSeed%7);pole(z,-1);pole(z,1);
    }
    // Two contact wires per direction, visible above roadway.
    for(const x of [-.38,-.27,.24,.34]){
      for(let z=180;z>=0;z-=8){const a=project(z,x,7),b=project(z+8,x,7);line(g,a,b,'#253b40',Math.max(.6,a.p*2));}
    }
    function shelter(z,stop){
      if(z<-3||z>190)return;
      const base=project(z,1.20),left=project(z,1.08,0),right=project(z,1.52,0),topL=project(z,1.08,3.0),topR=project(z,1.52,3.0);
      polygon(g,[left,right,topR,topL],rgba('#b7d4d4',.70));line(g,left,topL,'#486264',3*base.p);line(g,right,topR,'#486264',3*base.p);line(g,topL,topR,'#344f52',7*base.p);
      const sign=project(z-1,1.12,3.7);box(g,sign.x-15*base.p,sign.y-12*base.p,30*base.p,22*base.p,3*base.p,'#284b6a','#dae8e9');g.fillStyle='#fff';g.font=(10*base.p)+'px sans-serif';g.textAlign='center';g.fillText('Т',sign.x,sign.y+2*base.p);
      if(base.p>.22){g.fillStyle='#123742';g.font='600 '+Math.max(9,13*base.p)+'px sans-serif';g.textAlign='center';g.fillText(stop.name,base.x,topL.y-17*base.p);}
      // waiting people are clearly silhouettes, local fictional game characters.
      if(stop.state==='waiting')for(let j=0;j<3;j++){let p=project(z+3+j*1.7,1.18+j*.09),head=project(z+3+j*1.7,1.18+j*.09,1.6);g.fillStyle=['#c69264','#547388','#8a6d7d'][j];g.beginPath();g.arc(head.x,head.y,2.9*p.p,0,Math.PI*2);g.fill();line(g,head,p,g.fillStyle,Math.max(2,5*p.p));}
      const a=project(Math.max(0,z+4),.46),b=project(Math.max(0,z-4),.46),c=project(Math.max(0,z-4),.98),d=project(Math.max(0,z+4),.98);polygon(g,[a,b,c,d],rgba('#70c7a5',stop.state==='served'?.12:.30));
    }
    function light(z,signal){
      if(z<0||z>180)return;
      const color=signalColor(signal,s.elapsed),p=project(z,1.06),top=project(z,1.06,5.2);line(g,p,top,'#4b5b5c',3*p.p);
      box(g,top.x-8*p.p,top.y-6*p.p,16*p.p,37*p.p,3*p.p,'#203335','#819697');
      const cl=['red','amber','green'];cl.forEach((q,i)=>{g.fillStyle=q===color?({red:'#fa7372',amber:'#ffd677',green:'#65e99e'}[q]):'#425657';g.beginPath();g.arc(top.x,top.y+3*p.p+i*10*p.p,3.5*p.p,0,Math.PI*2);g.fill()});
      const a=project(z-.7,-.99),b=project(z+.1,-.99),c=project(z+.1,.99),d=project(z-.7,.99);polygon(g,[a,b,c,d],'#d3dbd5');
    }
    function van(z,hz){
      if(z<0||z>125)return;const p=project(z,hz.lane),left=project(z,hz.lane-.20),right=project(z,hz.lane+.20),up=project(z,hz.lane,1.5);
      let ww=right.x-left.x,hh=p.y-up.y;
      box(g,left.x,p.y-hh,ww,hh,Math.max(1,4*p.p),'#b6b9b4','#3d5158');g.fillStyle='#49616b';g.fillRect(left.x+ww*.16,p.y-hh*.83,ww*.68,hh*.32);g.fillStyle='#e27769';g.fillRect(left.x+ww*.08,p.y-hh*.27,ww*.17,hh*.11);g.fillRect(left.x+ww*.75,p.y-hh*.27,ww*.17,hh*.11);
    }
    for(const st of [...s.stops].reverse())shelter(st.distance-s.distance,st);
    for(const l of [...s.lights].reverse())light(l.distance-s.distance,l);
    for(const hz of s.hazards)if(!hz.passed)van(hz.distance-s.distance,hz);
    // Warm Ukrainian trolleybus driver's cabin: windshield, mirrors, dashboard, instruments.
    const frame=g.createLinearGradient(0,0,0,h);frame.addColorStop(0,'#2b3e42');frame.addColorStop(1,'#162a31');
    g.fillStyle=frame;g.fillRect(0,0,w,h*.035);g.fillRect(0,0,w*.022,h*.80);g.fillRect(w*.978,0,w*.022,h*.80);g.fillRect(w*.66,0,w*.012,h*.78);
    const mirrorW=w*.12,mirrorH=h*.12;box(g,10,h*.08,mirrorW,mirrorH,7,'#1a2b30','#7b9192');box(g,14,h*.08+4,mirrorW-8,mirrorH-8,4,'#8faeb3');polygon(g,[{x:16,y:h*.08+mirrorH-6},{x:10+mirrorW-6,y:h*.08+mirrorH-6},{x:10+mirrorW*.72,y:h*.08+mirrorH*.35},{x:10+mirrorW*.52,y:h*.08+mirrorH*.35}],'#586a70');g.fillStyle='#dae1d4';g.fillRect(10+mirrorW*.52,h*.08+mirrorH*.43,2,mirrorH*.45);
    const dashY=h*.79;const dash=g.createLinearGradient(0,dashY,0,h);dash.addColorStop(0,model.type==='класичний'?'#62645d':'#31474d');dash.addColorStop(.25,model.type==='класичний'?'#3f4942':'#1d343a');dash.addColorStop(1,'#0d2028');polygon(g,[{x:0,y:dashY+h*.03},{x:w*.20,y:dashY},{x:w*.80,y:dashY},{x:w,y:dashY+h*.02},{x:w,y:h},{x:0,y:h}],dash);
    const stripeColor=/синьо|жовт/i.test(v.livery||'')?'#d9c260':/зелен|еко/i.test(v.livery||'')?'#70c7a5':'#63888a';g.fillStyle=stripeColor;g.fillRect(w*.04,dashY+h*.02,w*.18,2);
    const wheelX=w*.27,wheelY=h*.99,rr=h*.11;g.save();g.translate(wheelX,wheelY);g.rotate(s.steer*.40);g.beginPath();g.arc(0,0,rr,0,2*Math.PI);g.strokeStyle='#0d2027';g.lineWidth=13;g.stroke();g.beginPath();g.arc(0,0,rr-2,0,2*Math.PI);g.strokeStyle='#586b6d';g.lineWidth=3;g.stroke();for(const angle of [0,Math.PI*.66,Math.PI*1.33])line(g,{x:0,y:0},{x:rr*.82*Math.cos(angle),y:rr*.82*Math.sin(angle)},'#33464a',8);g.fillStyle='#17292e';g.beginPath();g.arc(0,0,rr*.28,0,Math.PI*2);g.fill();g.restore();
    const meterX=w*.55,meterY=h*.89,r=Math.min(w*.065,h*.07);
    g.beginPath();g.arc(meterX,meterY,r,Math.PI*.80,Math.PI*2.20);g.strokeStyle='#122930';g.lineWidth=8;g.stroke();
    g.beginPath();g.arc(meterX,meterY,r,Math.PI*.80,Math.PI*.80+Math.PI*1.4*clamp(kmh(s.speed)/65,0,1));g.strokeStyle=kmh(s.speed)>speedLimit(s)?'#ea887a':'#7bd0b1';g.lineWidth=5;g.stroke();g.textAlign='center';g.fillStyle='#e6f2ef';g.font='bold '+Math.max(12,Math.round(r*.65))+'px sans-serif';g.fillText(Math.round(kmh(s.speed)),meterX,meterY+3);g.font='8px sans-serif';g.fillStyle='#a9c6c6';g.fillText('км/год',meterX,meterY+12);
    const panelX=w*.68,panelY=h*.824;box(g,panelX,panelY,w*.28,h*.12,6,'#10292d','#406360');g.fillStyle='#70c7a5';g.font='700 '+Math.max(10,w*.025)+'px system-ui';g.textAlign='left';g.fillText(String(v.number||v.id)+' · '+String(route?.name||'Маршрут').slice(0,17),panelX+8,panelY+16);g.fillStyle='#d1dfdb';g.font='10px system-ui';g.fillText(s.doorOpen?'ДВЕРІ ВІДЧИНЕНІ':'ГОТОВИЙ ДО РУХУ',panelX+8,panelY+31);
    if(s.doorOpen){g.fillStyle=rgba('#70c7a5',.12);g.fillRect(w*.93,0,w*.07,h*.79);g.fillStyle='#70c7a5';g.fillRect(w*.93,0,3,h*.79);}
    if(s.paused){g.fillStyle='#08202bdd';g.fillRect(0,0,w,h);g.textAlign='center';g.fillStyle='#e5f2ef';g.font='700 26px system-ui';g.fillText('ПАУЗА',w/2,h*.43);g.font='13px system-ui';g.fillText('Натисніть ▶, щоб продовжити',w/2,h*.50);}
  }
  const controls=[
    {key:'left',label:'Ліворуч',symbol:'←'},{key:'right',label:'Праворуч',symbol:'→'},
    {key:'brake',label:'Гальмо',symbol:'◀'},{key:'throttle',label:'Хід',symbol:'▶'},
    {key:'doors',label:'Двері',symbol:'▮▮'}
  ];
  function mount(container,vehicleId,E,U){
    if(container&&typeof container==='object'&&!container.nodeType&&container.container){({container,vehicleId,E,U}=container)}
    destroy();
    if(typeof container==='string')container=document.querySelector(container);
    if(!container||!E||!U)return ()=>{};
    const v=E.state.fleet.find(x=>String(x.id)===String(vehicleId));
    if(!v){container.innerHTML='<div class="dd-error">Транспорт не знайдено.</div>';return ()=>{};}
    const model=modelFor(E,v),route=chooseRoute(E,v);
    if(!route){container.innerHTML='<div class="dd-error">Немає доступного маршруту.</div>';return ()=>{};}
    const blocked=!['ready','active'].includes(String(v.status).toLowerCase())||Number(v.condition??100)<25;
    if(blocked){container.innerHTML='<div class="dd-error">Транспорт потребує ремонту. <button data-dd-exit>До парку</button></div>';container.querySelector('[data-dd-exit]')?.addEventListener('click',()=>U.go('fleet'));return ()=>{};}
    const s=makeSession(v,model,route);
    const title=model.name||model.model||model.title||v.modelId;
    const context={container,E,U,v,model,route,s,input:{},raf:0,timer:0,dead:false,submitted:false,lastFrame:0,lastHud:0,cleanup:[],sound:false,audio:null};
    live=context;
    container.innerHTML=`<section class="dd-drive" aria-label="Симулятор керування">
      <header class="dd-top"><div class="dd-title"><span class="dd-kicker">РЕЖИМ ВОДІЯ · НА ЛІНІЇ</span><h2>${esc(title)} <span>№${esc(v.number||v.id)}</span></h2><p>${esc(route.name||'Маршрут')} · коротка навчальна ділянка</p></div><div class="dd-tools"><button type="button" id="dd-sound" aria-label="Увімкнути звук" aria-pressed="false">♩</button><button type="button" id="dd-pause" aria-label="Пауза">Ⅱ</button><button type="button" id="dd-exit" aria-label="Повернутися до парку">×</button></div></header>
      <div class="dd-metrics"><div class="dd-metric dd-speed"><span>ШВИДКІСТЬ</span><b id="dd-speed">0</b><small>км/год</small></div><div class="dd-metric dd-limit"><span>ЛІМІТ</span><b id="dd-limit">50</b><small>км/год</small></div><div class="dd-metric"><span>ПАСАЖИРИ</span><b id="dd-load">${s.load}</b><small>із ${s.capacity}</small></div><div class="dd-metric"><span>ОЦІНКА</span><b id="dd-score">100</b><small id="dd-incidents">0 порушень</small></div></div>
      <div class="dd-windshield"><canvas id="dd-canvas" role="img" aria-label="Вигляд з кабіни транспортного засобу"></canvas><div class="dd-screen-hud"><div id="dd-stop-hud"><small>НАСТУПНА ЗУПИНКА</small><strong id="dd-stop-name">${esc(s.stops[0].name)}</strong><span id="dd-stop-distance">≈ ${Math.round(s.stops[0].distance)} м</span></div><div id="dd-signal" class="dd-signal" hidden>●</div></div><div id="dd-hazard-hud" class="dd-hazard-hud" hidden></div><div class="dd-boarding" id="dd-board" hidden><b>ПОСАДКА ПАСАЖИРІВ</b><div><i id="dd-board-fill"></i></div></div></div>
      <div class="dd-progress"><div class="dd-progress-line"><i id="dd-route-fill"></i>${s.stops.map((st,i)=>`<span id="dd-st-${i}" class="dd-st-pin" style="left:${100*st.distance/s.routeLength}%" title="${esc(st.name)}"></span>`).join('')}</div><div class="dd-route-meta"><span id="dd-km">0 м</span><span id="dd-stops-done">0 / ${s.stops.length} зупинок</span><span>${Math.round(s.routeLength)} м</span></div></div>
      <div id="dd-feedback" class="dd-feedback" aria-live="polite">${esc(s.lastMessage)}</div>
      <div class="dd-control-row">${controls.map(c=>`<button class="dd-control dd-control-${c.key}" data-dd-key="${c.key}" type="button" aria-label="${c.label}"><span>${c.symbol}</span><small>${c.label}</small></button>`).join('')}</div>
      <div class="dd-instructions"><span>Утримуйте хід чи гальмо · стрілки / WASD</span><span>Пробіл — двері · P — пауза · звук за бажанням</span></div>
    </section>`;
    const q=id=>container.querySelector('#'+id), canvas=q('dd-canvas');
    const track=(el,event,fn,opts)=>{el.addEventListener(event,fn,opts);context.cleanup.push(()=>el.removeEventListener(event,fn,opts));};
    const tone=(kind='info')=>{if(!context.sound)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;context.audio||=new C();const a=context.audio;a.resume();const o=a.createOscillator(),g=a.createGain();o.frequency.value=kind==='bad'?190:kind==='good'?660:425;o.type=kind==='bad'?'triangle':'sine';g.gain.setValueAtTime(.05,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+.25);o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+.27);}catch{}}
    const syncControls=()=>container.querySelectorAll('[data-dd-key]').forEach(b=>b.classList.toggle('pressed',b.dataset.ddKey==='doors'?s.doorOpen:!!context.input[b.dataset.ddKey]));
    function drawHud(){
      q('dd-speed').textContent=Math.round(kmh(s.speed));q('dd-limit').textContent=speedLimit(s);q('dd-speed').parentNode.classList.toggle('overspeed',kmh(s.speed)>speedLimit(s)+3);q('dd-load').textContent=s.load;q('dd-score').textContent=Math.round(s.score);q('dd-incidents').textContent=s.incidents+' порушень';
      const st=nextStop(s);q('dd-stop-name').textContent=st?.name||'Завершення ділянки';q('dd-stop-distance').textContent=st?'≈ '+Math.max(0,Math.round(st.distance-s.distance))+' м':'≈ '+Math.round(s.routeLength-s.distance)+' м';
      const dist=st?Math.abs(st.distance-s.distance):99;q('dd-stop-hud').classList.toggle('near',dist<13&&s.speed<.45);
      const light=s.lights.find(l=>!l.passed&&l.distance>=s.distance&&l.distance-s.distance<95);const badge=q('dd-signal');badge.hidden=!light;if(light){const color=signalColor(light,s.elapsed);badge.dataset.color=color;badge.textContent=(color==='red'?'● ЧЕРВОНЕ':color==='green'?'● ЗЕЛЕНЕ':'● ЖОВТЕ')+' · '+Math.round(light.distance-s.distance)+' м'}
      const hazard=s.hazards.find(h=>!h.passed&&h.distance>=s.distance&&h.distance-s.distance<75);q('dd-hazard-hud').hidden=!hazard;if(hazard)q('dd-hazard-hud').textContent='⚠ Автомобіль попереду · '+Math.round(hazard.distance-s.distance)+' м · об’їдьте праворуч';
      q('dd-board').hidden=s.boarding<=0;q('dd-board-fill').style.width=100*(1-s.boarding/3.2)+'%';
      q('dd-route-fill').style.width=100*s.distance/s.routeLength+'%';q('dd-km').textContent=Math.round(s.distance)+' м';q('dd-stops-done').textContent=s.stops.filter(x=>x.state==='served').length+' / '+s.stops.length+' зупинок';
      s.stops.forEach((st,i)=>q('dd-st-'+i).dataset.state=st.state);
      const out=q('dd-feedback');if(out.textContent!==s.lastMessage){out.textContent=s.lastMessage;out.dataset.kind=s.lastTone;tone(s.lastTone)}
      q('dd-pause').textContent=s.paused?'▶':'Ⅱ';q('dd-pause').setAttribute('aria-label',s.paused?'Продовжити':'Пауза');syncControls();
    }
    function onComplete(){
      if(context.dead||context.submitted)return;
      context.submitted=true;
      const r=result(s), repBefore=Number(E.state.reputation||0);let outcome;
      try{outcome=E.driveComplete(v.id,r);}catch(e){outcome={ok:false,message:'Не вдалося зберегти результат.'}}
      const status=outcome?.ok===true;const repChange=Number(E.state.reputation||0)-repBefore;const revenue=Number(outcome?.revenue||0);
      const grade=s.score>=90?'Відмінно':s.score>=70?'Добре':'Потрібна практика';
      context.cleanup.forEach(fn=>fn());context.cleanup=[];
      if(live!==context)return;
      container.innerHTML=`<section class="dd-result"><span class="dd-kicker">РЕЙС ЗАВЕРШЕНО</span><div class="dd-result-medal">${s.score>=90?'★':s.score>=70?'✓':'↗'}</div><h2>${grade}</h2><p>${esc(title)} · №${esc(v.number||v.id)} · ${esc(route.name||'Маршрут')}</p><div class="dd-result-grid"><div><span>ОЦІНКА</span><strong>${Math.round(s.score)} / 100</strong></div><div><span>ПАСАЖИРИ</span><strong>${r.passengers}</strong></div><div><span>ДИСТАНЦІЯ</span><strong>${r.distanceKm.toFixed(2)} км</strong></div><div><span>ЕНЕРГІЯ</span><strong>${r.energyKwh.toFixed(2)} кВт·год</strong></div><div><span>ЗУПИНКИ</span><strong>${s.stops.filter(st=>st.state==='served').length} / ${s.stops.length}</strong></div><div><span>ПОРУШЕННЯ</span><strong>${r.incidents}</strong></div></div><div class="dd-result-note ${status?'':'failed'}">${esc(outcome?.message||(status?'Рейс додано до історії. Доходи, стан машини й репутація оновлено.':'Результат не збережено.'))}</div>${status?`<div class="dd-revenue-bar"><div><span>ВИРУЧКА З РЕЙСУ</span><strong>${revenue.toLocaleString('uk-UA')} ₴</strong></div><div><span>ЗМІНА РЕПУТАЦІЇ ДЕПО</span><strong>${repChange>=0?'+':''}${repChange.toFixed(2)}</strong></div></div>`: ''}<div class="dd-result-actions"><button id="dd-return">До автопарку</button><button id="dd-overview">До диспетчерської</button></div></section>`;
      track(q('dd-return'),'click',()=>U.go('fleet'));track(q('dd-overview'),'click',()=>U.go('overview'));
    }
    function pause(){s.paused=!s.paused;context.input={};drawHud()}
    function exit(){if(s.started&&!s.finished){s.paused=true;context.input={};drawHud();if(typeof U.modal==='function'){U.modal('Завершити керування?',`<p>Незавершений рейс не буде зараховано.</p><div class="dd-exit-actions"><button id="dd-leave-confirm">Вийти без результату</button><button id="dd-leave-stay">Продовжити</button></div>`);setTimeout(()=>{document.getElementById('dd-leave-confirm')?.addEventListener('click',()=>{U.closeModal?.();U.go('fleet')},{once:true});document.getElementById('dd-leave-stay')?.addEventListener('click',()=>{U.closeModal?.();s.paused=false;drawHud()},{once:true})},0);return;}}
      U.go('fleet');
    }
    const clickDoor=()=>{toggleDoors(s);drawHud();tone(s.lastTone)};
    const keyMap={arrowleft:'left',a:'left',ф:'left',arrowright:'right',d:'right',в:'right',arrowup:'throttle',w:'throttle',ц:'throttle',arrowdown:'brake',s:'brake',і:'brake'};
    track(window,'keydown',e=>{const key=e.key.toLowerCase();if(key in keyMap){e.preventDefault();context.input[keyMap[key]]=true;syncControls()}else if(!e.repeat&&(e.code==='Space'||key===' ')){e.preventDefault();clickDoor()}else if(!e.repeat&&(key==='p'||key==='з')){e.preventDefault();pause()}});
    track(window,'keyup',e=>{const key=e.key.toLowerCase();if(key in keyMap){e.preventDefault();context.input[keyMap[key]]=false;syncControls()}});
    track(window,'blur',()=>{context.input={};if(s.started&&!s.finished){s.paused=true;drawHud()}});
    track(document,'visibilitychange',()=>{if(document.hidden){s.paused=true;context.input={};drawHud()}});
    container.querySelectorAll('[data-dd-key]').forEach(b=>{
      const key=b.dataset.ddKey;if(key==='doors'){track(b,'click',clickDoor);return;}
      track(b,'pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}context.input[key]=true;syncControls()});
      ['pointerup','pointercancel','lostpointercapture','pointerleave'].forEach(type=>track(b,type,e=>{context.input[key]=false;syncControls()}));
      track(b,'contextmenu',e=>e.preventDefault());
    });
    track(q('dd-sound'),'click',()=>{context.sound=!context.sound;q('dd-sound').setAttribute('aria-pressed',context.sound);q('dd-sound').textContent=context.sound?'♪':'♩';q('dd-sound').setAttribute('aria-label',context.sound?'Вимкнути звук':'Увімкнути звук');if(context.sound)tone('good')});
    track(q('dd-pause'),'click',pause);track(q('dd-exit'),'click',exit);
    function frame(now){
      if(context.dead||live!==context)return;
      const dt=context.lastFrame?Math.min(.075,(now-context.lastFrame)/1000):0;context.lastFrame=now;
      if(!s.paused)step(s,dt,context.input);canvasView(canvas,s,v,model,route);
      if(now-context.lastHud>90){drawHud();context.lastHud=now}
      if(s.finished){drawHud();onComplete();return;}
      context.raf=requestAnimationFrame(frame);
    }
    drawHud();context.raf=requestAnimationFrame(frame);
    return ()=>{if(live===context)destroy()};
  }
  function destroy(){
    const c=live;if(!c)return;live=null;c.dead=true;cancelAnimationFrame(c.raf);clearTimeout(c.timer);c.cleanup.forEach(fn=>{try{fn()}catch{}});try{c.audio?.close()}catch{};c.input={};
  }
  window.DepotDrive={mount,destroy,_test:{makeSession,step,toggleDoors,result,signalColor,speedLimit,chooseRoute,getSession(){return live?.s},getInput(){return live?.input}}};
})();
