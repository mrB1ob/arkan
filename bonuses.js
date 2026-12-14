// Баланс и календарь загружаются с сервера. В журнал отправляются только отметки.
let wallet=null,claimBusy=false,requestQueue=Promise.resolve(),pendingNote;
function rewardInfo(extra){
 const d=today();
 return {rated:S.rt[d]!=null,note:!!notes()?.[d]?.text,pro:Math.floor((S.pro||0)/1000),...extra};
}
function syncActivity(action,remove,bonus){
 const run=()=>sendActivity(action,remove,bonus);
 requestQueue=requestQueue.then(run,run);
 return requestQueue
}
function applyRewards(w){
 if(!w)return;
 wallet=w;
 const credits=w.spreads-(S.paidGifts||0),days=w.days-(S.giftDays||0);
 if(credits>0){S.cr+=credits;S.paidGifts=w.spreads}
 if(days>0){S.pro=Math.max(Date.now(),S.pro||0)+days*864e5;S.giftDays=w.days}
 if(w.skin&&!S.skins.includes("crystal"))S.skins.push("crystal");
 if(w.message)toast(w.message);
 if($("walletHome"))$("walletHome").innerHTML=walletBanner();
 if($("rewardContent")&&!$("promoCode")?.value)paintRewards();
}
function medals(){
 const count=collected(),all=count+S.m.filter(x=>x>0).length;
 return [
 ["☾","Посвящённый","Открыть первую карту",S.seen||wallet?.best?1:0,1],
 ["✷","Постоянство","Открывать карты 7 дней подряд",Math.max(wallet?.best||0,S.st||0,S.rw.includes(7)?7:0),7],
 ["✎","Летописец","Сделать записи в 10 разных дней",Math.max(wallet?.notes||0,Object.keys(notes()||{}).length),10],
 ["✧","Коллекционер","Собрать старшие арканы",count,22],
 ["♛","Мастер Таро","Собрать всю колоду",all,78],
 ["♡","Проводник","Пригласить 5 друзей",S.invites||0,5]]
}
function walletBanner(){
 const won=medals().filter(m=>m[3]>=m[4]).length;
 return `<span><b>${wallet?wallet.balance+" 💎":"Кристаллы"}</b><small>Календарь подарков · Медали ${won}/6</small></span><span>›</span>`
}
function openRewards(){
 backBtn("me");window.scrollTo(0,0);
 app.innerHTML=`<h1>Мои награды</h1><div id="rewardContent"></div><button class="btn ghost" id="rewardBack">В профиль</button>`;
 $("rewardBack").onclick=()=>go("me");paintRewards();
 if(!LOCAL)syncActivity("status").then(ok=>{if(!ok&&$("rewardContent"))paintRewards()})
}
function paintRewards(){
 const box=$("rewardContent");if(!box)return;
 const w=wallet,active=!!w&&online&&canSave,done=w?.claimed,step=w?.step||0;
 box.innerHTML=`<div class="purse"><small>БАЛАНС КРИСТАЛЛОВ</small><b>${w?w.balance:"—"} 💎</b><span>${w?fmtDate(w.day)+" · МСК":"Данные из Telegram"}</span></div>
 ${active?"":'<p class="small mute">Для начислений откройте «Карты» через меню бота в Telegram. Если связь прервалась, отправьте /start и откройте новую ссылку.</p>'}
 <h2>Семь подарков</h2><p class="small mute">Забирайте по одному в день. При пропуске прогресс сохраняется. На седьмой день вас ждёт расклад, затем цикл начнётся заново.</p>
 <div class="weekGrid gifts">${[5,10,15,20,25,30,"✦"].map((n,i)=>`<div class="${w&&i===step?"current":""}"><small>${i+1}</small><b>${i<step||i===step&&done?"✓":n}</b></div>`).join("")}</div>
 <button class="btn" data-op="gift" ${done||!active?"disabled":""}>${done?"Подарок получен · до завтра":step===6?"Забрать расклад":"Забрать "+[5,10,15,20,25,30][step]+" 💎"}</button>
 <details><summary>Как зарабатывать кристаллы</summary><p class="small">Карта дня +5, оценка +3, запись за сегодня +2. Все три задания дают ещё 10. За каждые 7 дней подряд +100, за нового друга после открытия карты +50.</p></details>
 <h2>Обменять кристаллы</h2>
 ${[["spread","Ещё один расклад",100],["skin","Рубашка «Аметист»",300],["pro","Три дня Pro",700]].map(([op,title,cost])=>`<button class="btn ghost trade" data-op="${op}" ${!active||w.balance<cost||op==="skin"&&w.skin?"disabled":""}><span>${title}</span> <b>${op==="skin"&&w?.skin?"Получено":cost+" 💎"}</b></button>`).join("")}
 ${w?.skin?'<button class="btn ghost" id="pickCrystal">Выбрать рубашку в магазине</button>':""}
 <div class="promoLine"><input id="promoCode" maxlength="24" aria-label="Промокод" placeholder="Промокод"><button class="btn" data-op="promo" ${active?"":"disabled"}>Применить</button></div>
 <h2>Достижения</h2>${medals().map(([icon,name,task,v,n])=>`<div class="medal ${v>=n?"won":""}"><i>${icon}</i><span><b>${name}</b><small>${task}</small></span><strong>${v>=n?"✓":v+"/"+n}</strong></div>`).join("")}`;
 if($("pickCrystal"))$("pickCrystal").onclick=boutique;
 box.querySelectorAll("[data-op]").forEach(b=>b.onclick=async()=>{
  if(claimBusy||!active)return;
  const op=b.dataset.op,code=$("promoCode").value.trim();
  if(op==="promo"&&!code)return toast("Введите промокод");
  if(b.classList.contains("trade")&&!confirm("Подтвердить обмен? "+b.innerText))return;
  claimBusy=true;b.disabled=true;
  const request=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");
  const ok=await syncActivity("status",undefined,{op,code:op==="promo"?code:"",request});
  claimBusy=false;
  if(!ok)toast("Нет подтверждения. Обновите баланс перед повтором.");
  paintRewards()
 })
}

