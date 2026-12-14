// Для отдельного домена укажите здесь полный адрес своего HTTPS-обработчика.
// Older Telegram menu buttons can still contain the previous tunnel after a restart.
const launchTunnel=new URLSearchParams(location.search).get("t");
const tunnelId=launchTunnel==="5c8a03bc730c95"?"5861b77373e4bf":launchTunnel;
const ACTIVITY_URL=/^[a-z0-9-]{5,60}$/.test(tunnelId||"")?"https://"+tunnelId+".app.lhr.life/arkan-api":"";
const activityPublic="MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAixmMJauQgaCP+mPVSWdT1kj6PHd/8yIm3/nagMxSKuf2aKPRvTYav3nObj09+qwz9LPCojFJ5X5eeP+v8/1FfZsoodkcQSd29/c4QF4jwLdnvjGCaQYqaPPz8GG9EhEJ8jH2nyqiW86zJVRpAtE1SVkaHVLnLwomnfA+hJVwxtCZLHZ9QMuQMMZz3W3rOMl7Ta9L+BkPdQInNxivN93S6MlDzvgXsYXJSQsxHPut/fJ4T52cxzggEu74r29hGuyAFeBUj6DQvr1HeKWIDuEOp4L0UBtdzF9opvYiHvBdEP1sqCH4ayzILY+iQ/u2x5y9S2jOf2MPypkkZqqZmzhP8QIDAQAB";
async function exchange(payload){
 const bytes=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0)), encode=s=>new TextEncoder().encode(s);
 const c=crypto.subtle, pub=await c.importKey("spki",bytes(activityPublic),{name:"RSA-OAEP",hash:"SHA-256"},false,["encrypt"]);
 const raw=crypto.getRandomValues(new Uint8Array(32)), iv=crypto.getRandomValues(new Uint8Array(12));
 const key=await c.importKey("raw",raw,"AES-GCM",false,["encrypt","decrypt"]);
 const wrap=await c.encrypt("RSA-OAEP",pub,raw);
 const msg=await c.encrypt({name:"AES-GCM",iv,additionalData:encode("request")},key,encode(JSON.stringify({...payload,ts:Date.now()/1000})));
 const body=btoa(String.fromCharCode(...new Uint8Array(wrap),...iv,...new Uint8Array(msg)));
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
 let reply;
 try{
  const res=await fetch(ACTIVITY_URL,{method:"POST",redirect:"error",credentials:"omit",referrerPolicy:"no-referrer",body,signal:controller.signal});
  if(!res.ok)throw Error();
  reply=bytes(await res.json());
 }finally{clearTimeout(timer)}
 return JSON.parse(new TextDecoder().decode(await c.decrypt({name:"AES-GCM",iv:reply.slice(0,12),additionalData:encode("response")},key,reply.slice(12))));
}
const designs=[
 ["crystal","Аметист",0],
 ["moon","Лунная ночь",0],["skin1","Цветение сакуры",29],["skin2","Золотой дракон",49],
 ["skin3","Звёздная бездна",69],["skin4","Императорская",99],["friend","Созвездие друзей",0],["series","Солнечный венец",0]
];
function owns(key){
 return key==="moon"||key==="friend"&&S.invites>=3||key==="series"&&S.rw.includes(30)||(S.skins||[]).includes(key);
}
function appearance(){
 const root=document.documentElement;
 root.classList.toggle("dark",!!S.dark);
 root.dataset.skin=owns(S.skin)?S.skin:"moon";
 const color=S.dark?"#161529":"#fbf0e2";
 try{if(inTg){tg.setHeaderColor(color);tg.setBackgroundColor(color)}}catch{}
}
let mutual=[],online=false;
async function sendActivity(action,remove,bonus){
 if(!inTg||!uid||!ACTIVITY_URL)return;
 try{
  const data=await exchange({init:tg.initData,action,remove,rewards:rewardInfo(bonus)});
  online=true;mutual=data.friends;
  if(!canSave)return true;
  const before=JSON.stringify(S);
  S.skins=[...new Set([...(S.skins||[]),...data.skins])];
  S.invites=Math.max(S.invites||0,data.count);
  for(const n of [1,3,5,10]){
   if(S.invites<n||S.bonus>=n)continue;
   if(n===1)S.cr++;
   if(n>=5)S.pro=Math.max(Date.now(),S.pro||0)+(n===5?7:30)*864e5;
   S.bonus=n;toast("Подарок за друзей — "+({1:"расклад",3:"новая рубашка",5:"7 дней Pro",10:"30 дней Pro"})[n]);
  }
  applyRewards(data.wallet);
  if(JSON.stringify(S)!==before)save();
  return true;
 }catch{online=false;return false}
}
function boutique(){
 backBtn("me");window.scrollTo(0,0);
 app.innerHTML=`<h1>Рубашки карт</h1><p class="small mute">Оформление меняется во всей колоде. ${LOCAL?"Деморежим · покупки без списания звёзд.":"Покупка действует бессрочно."}</p>
 <div class="skinShelf">${designs.map(([k,t,p])=>`<div><div class="swatch ${k}"></div><b>${t}</b>
 <button class="btn ${owns(k)?"ghost":""}" data-skin="${k}" ${!p&&!owns(k)?"disabled":""}>${owns(k)?(document.documentElement.dataset.skin===k?"✓ Выбрано":"Выбрать"):p?"Купить · "+p+" ⭐":k==="series"?"30 дней подряд":k==="crystal"?"За 300 💎":"За 3 друзей"}</button></div>`).join("")}</div><button id="leaveShop" class="btn ghost">В профиль</button>`;
 $("leaveShop").onclick=()=>go("me");
 app.querySelectorAll("[data-skin]").forEach(b=>b.onclick=()=>{
  const k=b.dataset.skin, select=()=>{S.skin=k;save();appearance();b.textContent="✓ Выбрано";app.querySelectorAll(".skinShelf button").forEach(x=>{if(x!==b&&owns(x.dataset.skin))x.textContent="Выбрать"})};
  if(!canSave)return toast("Перезапустите приложение для сохранения");
  if(owns(k))select();else buy(k,select);
 });
}
let sound;
function music(){
 if(sound){clearInterval(sound.timer);sound.close();sound=null;return}
 try{
  const ctx=new (window.AudioContext||window.webkitAudioContext)();sound=ctx;
  let step=0;
  function play(){
   const t=ctx.currentTime,base=[146.83,110,130.81,98][step++%4];
   [1,1.5,2,3,4].forEach((ratio,i)=>{
    const at=t+i*.45,o=ctx.createOscillator(),v=ctx.createGain();
    o.frequency.value=base*ratio;v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(.035/(1+i*.25),at+.55);
    v.gain.exponentialRampToValueAtTime(.0001,at+5);o.connect(v).connect(ctx.destination);o.start(at);o.stop(at+5.1)
   })
  }
  ctx.resume();play();ctx.timer=setInterval(play,3600)
 }catch{toast("Звук недоступен")}
}
function monday(){return shiftDate(today(),-((new Date().getDay()+6)%7))}
function tasks(){
 const done=[S.seen===today(),S.rt[today()]!=null,!!notes()?.[today()]];
 return `<h2>Задания дня</h2>${["Открыть карту","Оценить совпадение","Записать мысль в дневник"].map((t,i)=>`<div class="hist">${done[i]?"✓":"○"} &nbsp; ${t}</div>`).join("")}
 <button id="toTasks" class="btn ghost">К карте дня · ${done.filter(Boolean).length}/3</button>
 <button class="btn" id="wheel">Колесо фортуны${S.spin===monday()?" · результат":""}</button>`
}
function fortune(){
 backBtn("me");window.scrollTo(0,0);
 const used=S.spin===monday(), labels=["+1","✦","☾","+2","☼","✧"];
 app.innerHTML=`<h1>Колесо фортуны</h1><p class="mute">Один бесплатный поворот в неделю. Два сектора дают расклады, четыре — вопрос для размышления. Все шансы равны.</p>
 <div class="c">▼</div><div id="fortune">${labels.map((v,i)=>`<span style="transform:rotate(${i*60}deg)">${v}</span>`).join("")}</div>
 <div id="prize"></div><button class="btn ghost" id="leave">В профиль</button>`;
 $("leave").onclick=()=>go("me");
 const disk=$("fortune"), prize=$("prize");
 function show(){prize.innerHTML=sec("Ваш подарок",S.sector===0?"Начислен один расклад":S.sector===3?"Начислены два расклада":ASK[S.promptId])+`<p class="small mute">Следующий поворот — ${fmtDate(shiftDate(S.spin,7))}</p>`}
 if(used){disk.style.transform="rotate("+(-S.sector*60)+"deg)";return show()}
 prize.innerHTML='<button id="spin" class="btn">Крутить бесплатно</button>';
 $("spin").onclick=()=>{
  if(S.spin===monday()||!canSave)return;
  S.spin=monday();S.sector=crypto.getRandomValues(new Uint32Array(1))[0]%6;S.promptId=draw(1)[0];
  S.cr+=S.sector===0?1:S.sector===3?2:0;save();prize.textContent="Колесо вращается…";
  const ms=matchMedia("(prefers-reduced-motion: reduce)").matches?0:2600;
  disk.style.transition="transform "+ms+"ms cubic-bezier(.15,.55,.18,1)";
  disk.style.transform="rotate("+(1800-S.sector*60)+"deg)";setTimeout(show,ms)
 }
}
function pairPanel(){
 const list=LOCAL?[[123,"Друг · демо",true]]:mutual;
 return `<h2>Карта для двоих</h2><p class="small mute">Обменяйтесь ссылками и откройте карты дня. Взаимные друзья видят, открыта ли карта. Карты пары рассчитываются по московской дате и могут отличаться от местных.</p>
 ${!online&&!LOCAL?'<p class="small mute">Синхронизация пока недоступна.</p>':list.map(([id,name,ready])=>{
  const d=new Date(Date.now()+10800000).toISOString().slice(0,10);
  if(!ready||S.seen!==today())return `<p>${esc(name)} · ${!ready?"ждём карту друга":"откройте свою карту"}</p>`;
  const i=hash([uid,id].sort().join("|")+"|"+d)%C.length;
  return `<div class="journal"><b>Вы и ${esc(name)}</b><p class="small">${C[dayCardOf(myId(),d)][0]} · ${C[dayCardOf(id,d)][0]}</p><div class="birth">${cardHTML(i,"sm static",true)}<div><b>${C[i][0]}</b><p class="small">${C[i][6]}</p></div></div></div>`
 }).join("")}
 <button class="btn ghost" id="refreshPair">Обновить</button>
 <h2>Подарки за друзей · ${S.invites||0}</h2><p class="small">Первый друг — расклад, 3 — рубашка, 5 — неделя Pro, 10 — 30 дней Pro. Учитывается первое открытие карты новым пользователем по приглашению.</p>`
}


