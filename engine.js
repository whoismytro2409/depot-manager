(function(){
'use strict';
const KEY='depot-manager-save-v1';
const UAH=n=>new Intl.NumberFormat('uk-UA',{style:'currency',currency:'UAH',maximumFractionDigits:0}).format(n);
const int=(n,min,max)=>Math.min(max,Math.max(min,Math.round(Number.isFinite(+n)?+n:min)));
const num=(n,min,max)=>Math.min(max,Math.max(min,Number.isFinite(+n)?+n:min));
const round=n=>Math.round(n*100)/100;
const clone=x=>JSON.parse(JSON.stringify(x));
const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,String(key));
const within=(n,min,max)=>Number.isFinite(+n)&&Number.isInteger(+n)&&+n>=min&&+n<=max;
const model=(id,name,type,year,price,used,length,capacity,autonomy,power,condition,energy,description)=>({id,name,type,year,price,used,length,capacity,autonomy,power,condition,energy,description});
const catalog={
 skoda14tr:model('skoda14tr','Škoda 14Tr','класичний',1986,1050000,true,11.3,80,0,100,63,1.65,'Витривалий двовісний тролейбус. Дешевий ремонт, висока підлога та значний знос.'),
 skoda15tr:model('skoda15tr','Škoda 15Tr','зчленований',1992,1650000,true,17.4,145,0,200,64,2.15,'Містка гармошка для пікових маршрутів; потребує більше енергії.'),
 ziu9:model('ziu9','ЗіУ-682','класичний',1989,590000,true,11.9,85,0,110,52,1.90,'Стара техніка з високим споживанням та зростаючими ремонтами.'),
 yumzt2:model('yumzt2','ЮМЗ Т2','класичний',2001,880000,true,11.6,95,0,130,57,1.75,'Український двовісний тролейбус; ремонтопридатний, проте застарілий.'),
 laz_e183:model('laz_e183','ЛАЗ E183','низькопідлоговий',2007,1900000,true,12,100,0,140,70,1.55,'Український низькопідлоговий CityLAZ. Зручна посадка та економніший рух.'),
 bogdan_t701:model('bogdan_t701','Богдан Т701','низькопідлоговий',2016,2850000,true,12,105,0,180,74,1.40,'Сучасніша машина з асинхронним приводом. Добра місткість для основних маршрутів.'),
 electron_t191:model('electron_t191','Електрон T191','низькопідлоговий',2026,10500000,false,12,106,1,180,100,1.28,'Новий львівський тролейбус; доступний, тихий та енергоефективний.'),
 pts_t123:model('pts_t123','PTS Т123','автономний',2026,12100000,false,12,100,20,180,100,1.32,'Нова міська машина з автономним ходом для відхилень від мережі.'),
 dnipro_t203:model('dnipro_t203','Дніпро Т203','автономний',2026,11700000,false,12,103,18,180,100,1.34,'Український низькопідлоговий тролейбус з резервом автономного ходу.'),
 bogdan_t901:model('bogdan_t901','Богдан Т901','зчленований',2014,4250000,true,18.7,173,0,240,76,1.95,'Великий зчленований тролейбус для сильного пасажиропотоку.'),
 electron_t201:model('electron_t201','Електрон T201','зчленований',2026,15900000,false,18.7,165,15,240,100,1.88,'Нова містка машина з автономним ходом для найзавантаженіших ліній.')
};
const buildings={
 depot:{id:'depot',name:'Тролейбусне депо',description:'Розширення відстійних місць і обіг парку. +12 місць за рівень.',cost:2800000,maxLevel:5},
 workshop:{id:'workshop',name:'Ремонтні майстерні',description:'+3 ремонтні пости за рівень, коротший простій машин.',cost:1350000,maxLevel:5},
 substation:{id:'substation',name:'Тягова підстанція',description:'Зменшує витрати електроенергії, збільшує допустимий випуск.',cost:2200000,maxLevel:5},
 network:{id:'network',name:'Контактна мережа',description:'Розширює мережу: рівень 2 відкриває маршрут №5, рівень 3 — №6.',cost:3200000,maxLevel:4},
 wash:{id:'wash',name:'Мийний комплекс',description:'Чистіший салон, нижчий знос і краща репутація.',cost:720000,maxLevel:3},
 charging:{id:'charging',name:'Зарядна інфраструктура',description:'Дороговартісне обладнання автономних машин та економія енергії.',cost:1600000,maxLevel:3},
 dispatch:{id:'dispatch',name:'Диспетчерський центр',description:'Точніший розклад, менші втрати від нерівномірного руху.',cost:950000,maxLevel:4}
};
const donations={
 prague:{id:'prague',name:'Партнерство з Прагою',modelId:'skoda14tr',qty:5,cost:290000,description:'5 вживаних машин. Оплата логістики й оформлення; дві потребують ремонту.',minRep:40},
 brno:{id:'brno',name:'Допомога з Брно',modelId:'skoda15tr',qty:3,cost:420000,description:'3 зчленовані машини для магістральних маршрутів. Частина потребує обслуговування.',minRep:55},
 lublin:{id:'lublin',name:'Партнерство з Любліном',modelId:'bogdan_t701',qty:4,cost:510000,description:'Умовна передача 4 низькопідлогових тролейбусів; логістика не безкоштовна.',minRep:67},
 recovery:{id:'recovery',name:'Програма відновлення транспорту',modelId:'dnipro_t203',qty:2,cost:350000,description:'Дві автономні машини від умовного міжнародного фонду.',minRep:82}
};
const tenders={
 service:{id:'service',name:'Гарантований міський випуск',description:'Угода на якісний випуск. Додаткова субсидія щодня після виконання вимог.',cost:650000,reward:1800000,minRep:45,minRoadworthy:23,minActive:18,daily:18000},
 accessibility:{id:'accessibility',name:'Доступні перевезення',description:'Пакет міського фінансування для оновлення низькопідлогового парку.',cost:500000,reward:3300000,minRep:57,minRoadworthy:29,minActive:22,daily:12000},
 north:{id:'north',name:'Новий маршрут №5',description:'Підряд на обслуговування Північного району. Потрібний розвинений парк.',cost:1050000,reward:2500000,minRep:62,minRoadworthy:33,minActive:25,routeId:'r5',target:6,daily:20000},
 green:{id:'green',name:'Зелена транспортна програма',description:'Грант на модернізацію, скорочення витрат та роботу маршрутів №5–6.',cost:1700000,reward:6200000,minRep:75,minRoadworthy:39,minActive:30,routeId:'r6',target:7,daily:26000}
};
const liveries=['Стандартна','Міська синьо-жовта','Біло-синя','Зелена','Ретро','Біло-червона','Графітова','М’ятна'];
const weather=['Ясно','Хмарно','Дощ','Туман','Сніг'];
const routeSeeds=[
 {id:'r1',number:1,name:'Вокзал — Центр',length:9.8,demand:10200,target:7,color:'#2563eb',unlocked:true,stops:['Залізничний вокзал','Привокзальна площа','Вулиця Грушевського','Центральний ринок','Площа Свободи','Університет','Центр'],headway:12,start:360,end:1380},
 {id:'r2',number:2,name:'Південний — Центр',length:12.1,demand:8100,target:6,color:'#f59e0b',unlocked:true,stops:['Південний масив','Школа №12','Сонячна','Лікарня','Соборна','Площа Свободи','Центр'],headway:15,start:360,end:1380},
 {id:'r3',number:3,name:'Промислова — Університет',length:10.7,demand:6600,target:5,color:'#16a34a',unlocked:true,stops:['Промислова','Завод','Ринок','Парк','Бібліотека','Університет'],headway:18,start:360,end:1380},
 {id:'r4',number:4,name:'Депо — Лікарня',length:8.6,demand:4900,target:5,color:'#7c3aed',unlocked:true,stops:['Депо','Дубова','Житловий квартал','Школа','Парк','Лікарня'],headway:18,start:360,end:1380},
 {id:'r5',number:5,name:'Північний — Вокзал',length:13.6,demand:7900,target:6,color:'#db2777',unlocked:false,stops:['Північний масив','Новий квартал','Стадіон','Набережна','Площа Свободи','Вокзал'],headway:15,start:360,end:1380},
 {id:'r6',number:6,name:'Набережна — Аеропорт',length:15.2,demand:8700,target:7,color:'#0891b2',unlocked:false,stops:['Набережна','Музей','Центральний ринок','Проспект Миру','Промисловий парк','Аеропорт'],headway:15,start:360,end:1380}
];
const roster=[['skoda14tr',12],['skoda15tr',5],['ziu9',9],['yumzt2',10],['laz_e183',6],['bogdan_t701',5]];
const dailyBase=()=>({passengers:0,revenue:0,costs:0,energy:0,km:0,subsidy:0,maintenance:0,incidents:0,fares:0,payroll:0,investments:0,drivers:0,route:{},driven:0});
function fresh(){
 const s={version:1,day:1,minute:360,money:8400000,reputation:41,workers:{drivers:76,mechanics:28,admin:22},buildings:{depot:1,workshop:1,substation:1,network:1,wash:0,charging:0,dispatch:1},fleet:[],routes:clone(routeSeeds),daily:dailyBase(),totals:{passengers:0,revenue:0,costs:0,energy:0,km:0,incidents:0,driven:0,subsidy:0},history:[],log:[],donations:[],tenders:[],seed:290413,nextVehicle:1,nextLog:1,weather:'Хмарно',fare:12,electricity:8.1,speed:1,stage:1,municipality:0,lastEmergency:-3,driverTrips:0,completedTrips:[]};
 // Exactly 47 vehicles, 23 serviceable, 18 initially on routes.
 const perModelReady={skoda14tr:6,skoda15tr:3,ziu9:3,yumzt2:4,laz_e183:3,bogdan_t701:4};
 let idx=0,working=0;
 for(const [mid,count] of roster)for(let n=0;n<count;n++){
  const m=catalog[mid],ok=n<perModelReady[mid],active=ok&&working<18,i=idx++;
  const con=ok?55+((i*17+11)%29):21+((i*11+7)%29);
  const year=m.year+(m.used?(i%6):0);
  const route=active?(working<6?'r1':working<11?'r2':working<15?'r3':'r4'):null;
  const km=m.used?180000+((i*13753+82357)%760000):0;
  const id='v'+String(s.nextVehicle++).padStart(3,'0');
  s.fleet.push({id,number:String(100+i),modelId:mid,year,km,condition:con,status:active?'active':ok?'ready':'broken',routeId:route,driver:active?'Водій '+String(working+1).padStart(2,'0'):null,livery:i%5===0?'Міська синьо-жовта':'Стандартна',history:[{day:0,type:'inventory',message:'Інвентаризація старого парку'}],repairUntil:null,job:null,repairTarget:null,odoStart:km,energy:0,trips:0,passengers:0});
  if(ok)working++;
 }
 s.log.push({id:'l0',day:1,minute:360,type:'system',message:'Ви очолили депо: 47 машин, 23 справні, 126 працівників.',text:'Ви очолили депо: 47 машин, 23 справні, 126 працівників.'});
 return s;
}
let state=fresh();
function rand(){state.seed=(Math.imul(state.seed,1664525)+1013904223)>>>0;return state.seed/4294967296;}
const E={catalog,buildings,donations,tenders,liveries,state};
const ok=(message,extra={})=>({ok:true,message,...extra});
const fail=message=>({ok:false,message});
const now=()=>state.day*1440+state.minute;
function emit(){try{document.dispatchEvent(new CustomEvent('depot-change',{detail:snapshot()}));}catch{}}
function save(){try{window.localStorage.setItem(KEY,JSON.stringify(state));return true;}catch{return false;}}
function readSave(){try{const s=JSON.parse(window.localStorage.getItem(KEY)||'null');if(!s||s.version!==1||!Array.isArray(s.fleet)||s.fleet.length<1||!Array.isArray(s.routes)||s.routes.length!==routeSeeds.length||!s.workers||!s.buildings||!s.daily||!s.daily.route||!s.totals||!Array.isArray(s.log)||!Array.isArray(s.history)||!Array.isArray(s.donations)||!Array.isArray(s.tenders)||!Number.isFinite(s.money)||!within(s.day,1,1000000)||!within(s.minute,0,1439)||!Number.isFinite(s.reputation)||!Number.isFinite(s.seed)||!Number.isFinite(s.nextVehicle)||!Number.isFinite(s.nextLog))return null;if(!Object.keys(hireRates).every(k=>within(s.workers[k],0,300))||!Object.keys(buildings).every(k=>within(s.buildings[k],0,buildings[k].maxLevel)))return null;if(!s.fleet.every(v=>v&&own(catalog,v.modelId)&&typeof v.id==='string'&&['ready','active','broken','repairing'].includes(v.status)&&Number.isFinite(v.km)&&Number.isFinite(v.condition)&&Array.isArray(v.history)))return null;if(!s.routes.every(r=>r&&routeSeeds.some(t=>t.id===r.id)&&Array.isArray(r.stops)&&Number.isFinite(r.length)&&Number.isFinite(r.demand)&&Number.isFinite(r.target)&&Number.isFinite(r.start)&&Number.isFinite(r.end)))return null;if(!Object.keys(dailyBase()).filter(k=>k!=='route').every(k=>Number.isFinite(s.daily[k]))||!Object.keys(fresh().totals).every(k=>Number.isFinite(s.totals[k])))return null;return s;}catch{}return null;}
function load(){state=readSave()||fresh();if(!Array.isArray(state.completedTrips))state.completedTrips=[];E.state=state;emit();return state;}
function log(message,type='info'){state.log.unshift({id:'l'+state.nextLog++,day:state.day,minute:state.minute,type,message,text:message});state.log=state.log.slice(0,180);}
function vehicleRecord(v,type,message){v.history.unshift({day:state.day,minute:state.minute,type,message,text:message});v.history=v.history.slice(0,25);}
function mutate(message,type='info',extra={}){log(message,type);save();emit();return ok(message,extra);}
const find=id=>state.fleet.find(v=>v.id===id||v.number===String(id));
const route=id=>state.routes.find(r=>r.id===id||String(r.number)===String(id));
const activeCount=()=>state.fleet.filter(v=>v.status==='active').length;
const readyCount=()=>state.fleet.filter(v=>v.status==='ready').length;
const jobs=()=>state.fleet.filter(v=>v.status==='repairing').length;
const roadworthy=()=>state.fleet.filter(v=>v.status==='ready'||v.status==='active').length;
const slots=()=>Math.min(Math.floor(state.workers.mechanics/3),5+3*state.buildings.workshop);
const fleetCapacity=()=>47+12*state.buildings.depot;
const maxActive=()=>Math.min(Math.floor(state.workers.drivers/2),25+12*state.buildings.substation,Math.max(0,fleetCapacity()));
const routeUnits=id=>state.fleet.filter(v=>v.status==='active'&&v.routeId===id);
const rep=n=>{state.reputation=round(num(state.reputation+n,0,100));};
function objectives(){return [
 {id:'roadworthy',title:'Повернути парк до життя',description:'Відновіть до 30 справних тролейбусів.',progress:Math.min(roadworthy(),30),target:30,done:roadworthy()>=30},
 {id:'dispatch',title:'Стабільний випуск',description:'Випустіть щонайменше 25 тролейбусів.',progress:Math.min(activeCount(),25),target:25,done:activeCount()>=25},
 {id:'reputation',title:'Довіра мешканців',description:'Підніміть репутацію до 65.',progress:Math.min(Math.floor(state.reputation),65),target:65,done:state.reputation>=65},
 {id:'network',title:'Нова мережа',description:'Відкрийте всі 6 маршрутів.',progress:state.routes.filter(r=>r.unlocked).length,target:6,done:state.routes.every(r=>r.unlocked)},
 {id:'city',title:'Співпраця з містом',description:'Виграйте 3 міські угоди.',progress:Math.min(state.tenders.length,3),target:3,done:state.tenders.length>=3},
 {id:'ride',title:'Водій директор',description:'Завершіть 5 власних рейсів.',progress:Math.min(state.driverTrips||0,5),target:5,done:(state.driverTrips||0)>=5}
 ];}
function snapshot(){
 const active=activeCount(),ready=readyCount(),repairing=jobs(),broken=state.fleet.filter(v=>v.status==='broken').length;
 const routes=state.routes.map(r=>{const vs=routeUnits(r.id),d=state.daily.route[r.id]||{};return {...r,assigned:vs.length,active:vs.length,vehicles:vs,coverage:r.target?Math.min(100,Math.round(vs.length/r.target*100)):0,passengers:d.passengers||0,revenue:d.revenue||0,actualHeadway:vs.length?Math.round((r.length*2/19*60+8)/vs.length):null};});
 return {day:state.day,minute:state.minute,money:state.money,reputation:state.reputation,weather:state.weather,fleetTotal:state.fleet.length,fleet:state.fleet.length,roadworthy:active+ready,active,ready,broken,repairing,staffTotal:Object.values(state.workers).reduce((a,b)=>a+b,0),availableDrivers:Math.max(0,state.workers.drivers-active*2),availableMechanics:Math.max(0,state.workers.mechanics-repairing*3),repairSlots:slots(),freeRepairSlots:Math.max(0,slots()-repairing),fleetCapacity:fleetCapacity(),maxActive:maxActive(),passengers:state.daily.passengers,revenue:Math.round(state.daily.revenue),costs:Math.round(state.daily.costs),profit:Math.round(state.daily.revenue-state.daily.costs),energy:round(state.daily.energy),km:round(state.daily.km),routes,objectives:objectives(),daily:state.daily,totals:state.totals,fare:state.fare,history:state.history,stage:state.stage};
}
function debit(amount,kind='investment'){if(!Number.isFinite(+amount)||+amount<0)return false;amount=Math.max(0,Math.round(amount));if(state.money<amount)return false;state.money-=amount;state.daily.costs+=amount;if(kind==='investment')state.daily.investments+=amount;if(kind==='maintenance')state.daily.maintenance+=amount;state.totals.costs+=amount;return true;}
function income(amount,kind='fares'){amount=Math.max(0,Math.round(amount));state.money+=amount;state.daily.revenue+=amount;state.totals.revenue+=amount;if(kind==='fares')state.daily.fares+=amount;else if(kind==='subsidy'){state.daily.subsidy+=amount;state.totals.subsidy+=amount;}return amount;}
function operatingCost(amount){amount=Math.max(0,Math.round(amount));state.money-=amount;state.daily.costs+=amount;state.totals.costs+=amount;}
function chooseDriver(){const occupied=new Set(state.fleet.filter(v=>v.status==='active').map(v=>v.driver));for(let i=1;i<=Math.floor(state.workers.drivers/2);i++){const s='Водій '+String(i).padStart(2,'0');if(!occupied.has(s))return s;}return null;}
function setActive(v,r){if(v.status!=='ready'||!r.unlocked||activeCount()>=maxActive())return false;const d=chooseDriver();if(!d)return false;v.status='active';v.routeId=r.id;v.driver=d;vehicleRecord(v,'dispatch','Випуск на маршрут №'+r.number);return true;}
function dispatch(id,routeId){const v=find(id),r=route(routeId);if(!v)return fail('Тролейбус не знайдено.');if(!r||!r.unlocked)return fail('Маршрут поки недоступний.');if(v.status==='active'){if(v.routeId===r.id)return fail('Машина вже на цьому маршруті.');v.routeId=r.id;vehicleRecord(v,'dispatch','Переведено на маршрут №'+r.number);return mutate('№'+v.number+' переведено на маршрут №'+r.number+'.','dispatch');}
 if(v.status!=='ready')return fail('Спочатку потрібен ремонт.');if(activeCount()>=maxActive())return fail('Не вистачає водіїв або потужності підстанції.');if(!setActive(v,r))return fail('Випуск наразі неможливий.');return mutate('№'+v.number+' випущено на маршрут №'+r.number+'.','dispatch');}
function recall(id){const v=find(id);if(!v||v.status!=='active')return fail('Машина не на маршруті.');v.status=v.condition>=40?'ready':'broken';v.routeId=null;v.driver=null;vehicleRecord(v,'recall','Повернення до депо');return mutate('№'+v.number+' повернувся до депо.','dispatch');}
function repairCost(id){const v=typeof id==='object'?id:find(id);return v?Math.round(55000+(100-v.condition)*1700+Math.max(0,2026-v.year-15)*550):0;}
function overhaulCost(id){const v=typeof id==='object'?id:find(id);return v?Math.round(Math.max(350000,catalog[v.modelId].price*(catalog[v.modelId].used?.38:.075))+(100-v.condition)*2000):0;}
function paintCost(id){const v=typeof id==='object'?id:find(id);return v?Math.round(22000+catalog[v.modelId].length*1500):0;}
function startRepair(id,major){const v=find(id);if(!v)return fail('Машину не знайдено.');if(v.status==='active')return fail('Спочатку поверніть машину до депо.');if(v.status==='repairing')return fail('Ремонт уже виконується.');if(v.condition>=98)return fail('Машина у відмінному стані.');if(jobs()>=slots())return fail('Усі ремонтні пости зайняті.');const cost=major?overhaulCost(v):repairCost(v);if(!debit(cost,'maintenance'))return fail('Недостатньо коштів: '+UAH(cost)+'.');
 const duration=major?Math.max(2,5-Math.floor(state.buildings.workshop/2)):Math.max(1,Math.ceil((85-v.condition)/28)-Math.floor(state.buildings.workshop/3));
 v.status='repairing';v.routeId=null;v.driver=null;v.job=major?'overhaul':'repair';v.repairUntil=state.day+duration;v.repairTarget=major?98:Math.min(88,Math.max(v.condition+23,68));
 vehicleRecord(v,v.job,'Прийнято в '+(major?'капітальний ремонт':'ремонт')+' до дня '+v.repairUntil);
 return mutate('№'+v.number+': '+(major?'капітальний ремонт':'ремонт')+' за '+UAH(cost)+', готовність на день '+v.repairUntil+'.','maintenance');}
function repair(id){return startRepair(id,false);}function overhaul(id){return startRepair(id,true);}
function paint(id,livery){const v=find(id);if(!v)return fail('Машину не знайдено.');if(v.status==='active'||v.status==='repairing')return fail('Фарбування доступне лише в депо поза ремонтом.');const color=String(livery??'').trim();if(!color||color.length>60)return fail('Оберіть коректну ліврею.');if(v.livery===color)return fail('Ця ліврея вже використовується.');const cost=paintCost(v);if(!debit(cost,'maintenance'))return fail('Недостатньо коштів для фарбування.');v.livery=color;rep(.15);vehicleRecord(v,'paint','Нова ліврея: '+color);return mutate('№'+v.number+' пофарбовано: '+color+'. Витрати '+UAH(cost)+'.','maintenance');}
function newVehicle(mid,condition,source='purchase'){const m=catalog[mid],n=state.nextVehicle++,id='v'+String(n).padStart(3,'0');const v={id,number:String(99+n),modelId:mid,year:m.used?m.year+Math.floor(rand()*5):m.year,km:m.used?Math.round(180000+rand()*410000):0,condition,status:condition>=50?'ready':'broken',routeId:null,driver:null,livery:'Стандартна',history:[{day:state.day,type:source,message:source==='donation'?'Отримано в межах допомоги':'Придбано у постачальника'}],repairUntil:null,job:null,repairTarget:null,odoStart:0,energy:0,trips:0,passengers:0};v.odoStart=v.km;state.fleet.push(v);return v;}
function purchase(mid,qty=1){if(!own(catalog,mid))return fail('Модель відсутня в каталозі.');const m=catalog[mid];if(!within(qty,1,10))return fail('Кількість: від 1 до 10 цілих машин.');qty=+qty;if(state.fleet.length+qty>fleetCapacity())return fail('Не вистачає місць у депо. Розширте депо.');const cost=m.price*qty;if(!debit(cost))return fail('Недостатньо коштів: '+UAH(cost)+'.');const added=[];for(let i=0;i<qty;i++)added.push(newVehicle(mid,m.used?Math.min(90,m.condition+int(rand()*8,-4,8)):100));rep(qty*(m.used?.4:1.2));return mutate('Придбано '+qty+' × '+m.name+' за '+UAH(cost)+'.','purchase',{vehicles:added.map(v=>v.id)});}
function donation(id){const d=own(donations,id)?donations[id]:null;if(!d)return fail('Програма допомоги недоступна.');if(state.donations.includes(id))return fail('Цю допомогу вже отримано.');if(state.reputation<d.minRep)return fail('Потрібна репутація '+d.minRep+' або вище.');if(state.fleet.length+d.qty>fleetCapacity())return fail('Розширте депо для нових машин.');if(!debit(d.cost))return fail('Не вистачає коштів на логістику.');for(let i=0;i<d.qty;i++)newVehicle(d.modelId,id==='recovery'?95:(i%3===2||(id==='prague'&&i===4))?45:64+int(rand()*13,0,13),'donation');state.donations.push(id);rep(.9);return mutate('Отримано '+d.qty+' × '+catalog[d.modelId].name+' за програмою «'+d.name+'».','donation');}
const hireRates={drivers:18000,mechanics:16000,admin:14000};
const roleName={drivers:'водіїв',mechanics:'механіків',admin:'адміністраторів'};
function hireCost(role,count=1){return own(hireRates,role)&&within(count,1,25)?hireRates[role]*+count:0;}
function hire(role,count=1){const aliases={driver:'drivers',mechanic:'mechanics',administrator:'admin',administration:'admin'};role=own(aliases,role)?aliases[role]:role;if(!own(hireRates,role))return fail('Невідома посада.');if(!within(count,1,25))return fail('Кількість: від 1 до 25 працівників.');count=+count;if(state.workers[role]+count>300)return fail('Штат депо досяг ліміту.');const cost=hireCost(role,count);if(!debit(cost))return fail('Недостатньо коштів на навчання та прийом.');state.workers[role]+=count;return mutate('Прийнято '+count+' '+roleName[role]+'. Витрати '+UAH(cost)+'.','staff');}
function setRouteTarget(id,target){const r=route(id);if(!r||!r.unlocked)return fail('Маршрут не відкрито.');if(!within(target,0,20))return fail('План випуску: від 0 до 20 машин.');r.target=+target;return mutate('Маршрут №'+r.number+': план випуску '+r.target+' машин.','dispatch');}
function setTimetable(id,headway,start,end){const r=route(id);if(!r||!r.unlocked)return fail('Маршрут не відкрито.');if(typeof headway==='object'){const o=headway;headway=o.headway;start=o.start;end=o.end;}const parse=x=>typeof x==='string'&&x.includes(':')?+x.split(':')[0]*60+(+x.split(':')[1]||0):+x;const a=Number.isFinite(parse(start))?int(parse(start),0,1439):r.start,b=Number.isFinite(parse(end))?int(parse(end),1,1440):r.end;if(a>=b)return fail('Початок має бути раніше завершення.');r.headway=int(headway??r.headway,5,60);r.start=a;r.end=b;return mutate('Маршрут №'+r.number+': інтервал '+r.headway+' хв, графік оновлено.','dispatch');}
function autoDispatch(routeId){const rs=routeId?[route(routeId)].filter(Boolean):state.routes.filter(r=>r.unlocked);if(!rs.length)return fail('Маршрут не знайдено.');let assigned=0;const queue=state.fleet.filter(v=>v.status==='ready').sort((a,b)=>b.condition-a.condition||catalog[b.modelId].capacity-catalog[a.modelId].capacity);for(;;){const candidate=rs.filter(r=>r.unlocked&&routeUnits(r.id).length<r.target).sort((a,b)=>routeUnits(a.id).length/Math.max(1,a.target)-routeUnits(b.id).length/Math.max(1,b.target))[0];if(!candidate||!queue.length||activeCount()>=maxActive())break;const v=queue.shift();if(setActive(v,candidate))assigned++;}return assigned?mutate('Автоматичний випуск: '+assigned+' машин.','dispatch',{assigned}):fail('Немає вільних справних машин, водіїв або незаповнених планів.');}
function buildCost(id){const b=own(buildings,id)?buildings[id]:null;return b?Math.round(b.cost*(1+(state.buildings[id]||0)*.55)):0;}
function unlockRoutes(){const l=state.buildings.network||0;if(l>=2&&!state.routes[4].unlocked){state.routes[4].unlocked=true;log('Відкрито маршрут №5 «Північний — Вокзал».','progress');}if(l>=3&&!state.routes[5].unlocked){state.routes[5].unlocked=true;log('Відкрито маршрут №6 «Набережна — Аеропорт».','progress');}}
function build(id){const b=own(buildings,id)?buildings[id]:null;if(!b)return fail('Об’єкт не знайдено.');const level=state.buildings[id]||0;if(level>=b.maxLevel)return fail('Досягнуто максимального рівня.');const cost=buildCost(id);if(!debit(cost))return fail('Недостатньо коштів: '+UAH(cost)+'.');state.buildings[id]=level+1;if(id==='network')unlockRoutes();rep(.5);return mutate(b.name+': рівень '+(level+1)+'. Інвестиція '+UAH(cost)+'.','build');}
function tender(id){const t=own(tenders,id)?tenders[id]:null;if(!t)return fail('Тендер не знайдено.');if(state.tenders.includes(id))return fail('Цю угоду вже укладено.');if(state.reputation<t.minRep)return fail('Потрібна репутація '+t.minRep+'.');if(roadworthy()<t.minRoadworthy)return fail('Потрібно '+t.minRoadworthy+' справних машин.');if(activeCount()<(t.minActive||0))return fail('Потрібен випуск '+t.minActive+' машин.');if(id==='accessibility'&&state.fleet.filter(v=>v.status!=='broken'&&v.status!=='repairing'&&catalog[v.modelId].type!=='класичний').length<8)return fail('Потрібно 8 сучасних/доступних справних машин.');if(!debit(t.cost))return fail('Недостатньо коштів для гарантії тендеру.');state.tenders.push(id);income(t.reward,'subsidy');if(t.routeId){const r=route(t.routeId);if(r)r.unlocked=true;}rep(2);return mutate('Угоду «'+t.name+'» укладено. Отримано '+UAH(t.reward)+'.','tender');}
function negotiate(){if(state.day-state.lastEmergency<4)return fail('Місто розглядає повторне звернення раз на 4 дні.');if(state.money>1200000)return fail('Аварійна підтримка доступна за браку обігових коштів.');const amount=Math.max(380000,650000-Math.round(state.money*.1));income(amount,'subsidy');state.lastEmergency=state.day;rep(-1.2);return mutate('Місто надало аварійну підтримку '+UAH(amount)+'.','city');}
function setFare(n){if(!within(n,8,22))return fail('Тариф: від 8 до 22 грн.');const val=+n;state.fare=val;rep(val>16?-1:.1);return mutate('Тариф змінено на '+val+' грн.','city');}
function completeRepairs(){for(const v of state.fleet){if(v.status==='repairing'&&v.repairUntil<=state.day){v.condition=v.repairTarget||75;v.status='ready';const major=v.job==='overhaul';if(major){v.overhauledDay=state.day;v.overhauledYear=2026+Math.floor((state.day-1)/365);v.kmSinceOverhaul=0;}
 vehicleRecord(v,'ready',major?'Завершено капітальний ремонт':'Ремонт завершено');log('№'+v.number+' готовий до випуску.','maintenance');v.repairUntil=null;v.repairTarget=null;v.job=null;}}}
function recordRoute(rid,passengers,revenue,km){if(!rid)return;const x=state.daily.route[rid]||(state.daily.route[rid]={passengers:0,revenue:0,km:0});x.passengers+=passengers;x.revenue+=revenue;x.km=round(x.km+km);}
function operate(v,r,distance,passengers,energy,incidents=0){const gained=income(passengers*state.fare);operatingCost(energy*state.electricity+distance*1.4);state.daily.passengers+=passengers;state.totals.passengers+=passengers;state.daily.energy=round(state.daily.energy+energy);state.totals.energy=round(state.totals.energy+energy);state.daily.km=round(state.daily.km+distance);state.totals.km=round(state.totals.km+distance);state.daily.incidents+=incidents;state.totals.incidents+=incidents;v.km=round(v.km+distance);if(v.kmSinceOverhaul!=null)v.kmSinceOverhaul=round(v.kmSinceOverhaul+distance);v.energy=round((v.energy||0)+energy);v.passengers=(v.passengers||0)+passengers;recordRoute(r?.id,passengers,gained,distance);}
function breakdown(v,r){v.condition=Math.min(v.condition,39);v.status='broken';v.routeId=null;v.driver=null;state.daily.incidents++;state.totals.incidents++;rep(-.35);vehicleRecord(v,'breakdown','Несправність на маршруті №'+r.number+'; повернено до депо');log('№'+v.number+' зійшов з маршруту №'+r.number+' через несправність.','warning');}
function service(minutes,skipId){if(minutes<=0)return;const start=state.minute,end=start+minutes;
 for(const r of state.routes){if(!r.unlocked)continue;const duration=Math.max(0,Math.min(end,r.end)-Math.max(start,r.start));if(!duration)continue;const vs=routeUnits(r.id).filter(v=>v.id!==skipId);if(!vs.length)continue;
  const peak=(start>=420&&start<600)||(start>=960&&start<1140);const weatherFactor=state.weather==='Дощ'?1.1:state.weather==='Сніг'?1.17:1;
  const demandHour=r.demand/Math.max(1,(r.end-r.start)/60)*(peak?1.32:.9)*weatherFactor;const fareFactor=Math.max(.67,1-(state.fare-12)*.035);
  const dispatchBonus=1+(state.buildings.dispatch-1)*.05;const fleetPotential=vs.reduce((a,v)=>a+catalog[v.modelId].capacity*(duration/60)*.82,0);
  const routeDemand=demandHour*(duration/60)*fareFactor*(.75+state.reputation*.003)*dispatchBonus;
  const pax=Math.floor(Math.max(0,Math.min(fleetPotential,routeDemand)));
  for(const v of vs){const m=catalog[v.modelId],speed=m.length>15?17:19;const km=duration/60*speed*(peak?.86:1);const passengers=Math.floor(pax*(m.capacity*(duration/60)*.82/Math.max(1,fleetPotential)));
   const energy=km*m.energy*(1-Math.min(.19,(state.buildings.substation-1)*.035))*(m.autonomy&&state.buildings.charging>0?.97:1)*weatherFactor;
   operate(v,r,km,passengers,energy);
   const wear=km*(.0033+Math.max(0,2026-v.year)*.000045)*(v.overhauledDay?.73:1)*(1-(state.buildings.wash||0)*.04);v.condition=round(Math.max(0,v.condition-wear));
   if(v.condition<35||v.condition<48&&rand()<duration/60*.002*(52-v.condition))breakdown(v,r);
  }
 }
}
function settleDay(){
 const payroll=Math.round(state.workers.drivers*780+state.workers.mechanics*690+state.workers.admin*610);
 const utilities=12000+Object.values(state.buildings).reduce((a,b)=>a+b,0)*1150;
 // City support is paid for the planned social service, scaled by route coverage.
 const unlocked=state.routes.filter(r=>r.unlocked),goal=unlocked.reduce((n,r)=>n+r.target,0),coverage=Math.min(1,goal?activeCount()/goal:0);
 const contracts=state.tenders.reduce((n,id)=>{const t=own(tenders,id)?tenders[id]:null;return n+(t&&state.reputation>=t.minRep-5&&roadworthy()>=t.minRoadworthy-2&&activeCount()>=Math.max(0,t.minActive-2)?t.daily||0:0);},0);
 const subsidy=Math.round(62000+state.reputation*1050+coverage*38000+contracts);
 income(subsidy,'subsidy');operatingCost(payroll+utilities);state.daily.payroll+=payroll;
 if(goal>0){if(coverage>=.9&&state.daily.passengers>1000)rep(.75);else if(coverage>=.65&&state.daily.passengers>800)rep(.25);else if(coverage<.45)rep(-.3);}
 if(state.daily.incidents)rep(-Math.min(1,state.daily.incidents*.09));if(state.buildings.wash>0&&state.daily.passengers>1000)rep(.1*state.buildings.wash);
 const profit=state.daily.revenue-state.daily.costs;
 state.history.unshift({day:state.day,passengers:state.daily.passengers,revenue:Math.round(state.daily.revenue),costs:Math.round(state.daily.costs),profit:Math.round(profit),money:Math.round(state.money),active:activeCount(),roadworthy:roadworthy(),energy:state.daily.energy,km:state.daily.km,subsidy:state.daily.subsidy,reputation:state.reputation,incidents:state.daily.incidents});
 state.history=state.history.slice(0,90);
 log('День '+state.day+' підсумовано: '+state.daily.passengers.toLocaleString('uk-UA')+' пасажирів, '+(profit>=0?'профіцит ':'дефіцит ')+UAH(Math.abs(profit))+'.','economy');
 state.day++;state.minute=0;state.daily=dailyBase();state.weather=weather[Math.floor(rand()*weather.length)];
 completeRepairs();
 state.stage=1+objectives().filter(o=>o.done).length;
 // Predictable occasional municipal notices with small, non-arbitrary effects.
 if(state.day%7===0){const event=state.day%14===0?'Планова перевірка мережі завершена, депо працює стабільно.':'Місто оголосило тиждень громадського транспорту. Додаткова підтримка '+UAH(45000)+'.';if(state.day%14!==0)income(45000,'subsidy');log(event,'event');}
 if(state.money<-1800000){const aid=250000;income(aid,'subsidy');log('Тимчасовий антикризовий транш '+UAH(aid)+'. Скоротіть витрати та відновіть випуск.','warning');}
}
function advanceInternal(minutes,skipId){let remaining=minutes;while(remaining>0){const step=Math.min(remaining,60-(state.minute%60),1440-state.minute);service(step,skipId);state.minute+=step;remaining-=step;if(state.minute>=1440)settleDay();}}
function advanceTime(minutes=60){if(!within(minutes,1,1440*7))return fail('Час: від 1 хв до 7 днів.');minutes=+minutes;advanceInternal(minutes);save();emit();return ok('Час просунуто на '+minutes+' хв.');}
function advanceDay(n=1){if(!within(n,1,30))return fail('Оберіть від 1 до 30 днів.');n=+n;advanceInternal(n*1440);return mutate('Минуло '+n+' дн. Поточний день '+state.day+'.','economy');}
function driveComplete(id,result={}){if(!result||typeof result!=='object'||Array.isArray(result))return fail('Некоректний результат рейсу.');const tripId=String(result.tripId??result.runId??result.sessionId??'').slice(0,96);if(tripId&&state.completedTrips.includes(tripId))return fail('Результат цього рейсу вже зараховано.');const v=find(id);if(!v||!['ready','active'].includes(v.status))return fail('Ця машина не готова до рейсу.');const requested=route(result.routeId);const r=route(v.routeId)||(requested?.unlocked?requested:null)||state.routes.find(x=>x.unlocked);if(!r)return fail('Маршрут недоступний.');const km=round(num(result.distanceKm??result.distance,0,Math.min(r.length*2,60)));const minutes=int(result.minutes,1,180),passengers=int(result.passengers,0,catalog[v.modelId].capacity*4),incidents=int(result.incidents,0,12),score=int(result.score,0,100);if(km<=0&&passengers>0)return fail('Пасажири не можуть бути зараховані без пройденої відстані.');if(km<=0&&minutes<=1)return fail('Незавершений рейс.');const energy=round(num(result.energyKwh??(km*catalog[v.modelId].energy),0,km*catalog[v.modelId].energy*2.2));operate(v,r,km,passengers,energy,incidents);v.trips=(v.trips||0)+1;state.driverTrips=(state.driverTrips||0)+1;state.daily.driven++;state.totals.driven++;
 v.condition=round(Math.max(0,v.condition-km*.005-incidents*.35));rep((score-65)/120-incidents*.13);vehicleRecord(v,'drive','Рейс: '+km+' км, '+passengers+' пасажирів, оцінка '+score+'/100.');if(v.status==='active'&&v.condition<35)breakdown(v,r);else if(v.condition<40&&v.status==='ready')v.status='broken';
 if(tripId){state.completedTrips.unshift(tripId);state.completedTrips=state.completedTrips.slice(0,80);}advanceInternal(minutes,v.id);return mutate('Рейс №'+v.number+' завершено: '+passengers+' пасажирів, '+km+' км, бал '+score+'/100.','drive',{passengers,distanceKm:km,score,revenue:passengers*state.fare});}
function reset(){state=fresh();E.state=state;save();emit();return ok('Нову кар’єру розпочато.');}
Object.assign(E,{snapshot,save,load,reset,dispatch,recall,repair,overhaul,paint,purchase,donation,hire,setRouteTarget,setTimetable,autoDispatch,build,tender,negotiate,setFare,advanceDay,advanceTime,driveComplete,repairCost,overhaulCost,paintCost,hireCost,buildCost,tick:advanceTime,nextDay:advanceDay,find,route,actions:{dispatch,recall,repair,overhaul,paint,purchase,donation,hire,setRouteTarget,setTimetable,autoDispatch,build,tender,negotiate,setFare,advanceDay,advanceTime,driveComplete,reset}});
window.DepotEngine=E;
load();save();
})();
