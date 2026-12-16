(() => {
"use strict";
const $ = (s, root=document) => root.querySelector(s);
const photoInput=$("#photoInput");
const uploadZone=$("#uploadZone");
const reply=$("#aiReply");
const button=$("#askAssistant");
const replyActions=$("#replyActions");
const recentBox=$("#recentBox");
const recentList=$("#recentList");
let lastQuestion="";
const endpoint="https://broad-bonus-ca3fgdzrx-ai.artemfilimonov0683.workers.dev/";

// На телефоне и компьютере доступны два понятных режима ввода.
const taskField=$("#taskText");
const plainField=$("#taskPlain");
let inputMode="text";
function setInputMode(mode,shouldFocus=true){
 inputMode=mode==="math"?"math":"text";
 document.querySelectorAll("[data-input-mode]").forEach(btn=>{
  const active=btn.dataset.inputMode===inputMode;
  btn.classList.toggle("active",active);
  btn.setAttribute("aria-pressed",String(active));
 });
 plainField.classList.toggle("hidden",inputMode!=="text");
 taskField.classList.toggle("hidden",inputMode!=="math");
 $(".math-toolbar").classList.toggle("hidden",inputMode!=="math");
 $(".prompt-label").textContent=inputMode==="text"?"Текст задания":"Математическая запись";
 $(".prompt-label").htmlFor=inputMode==="text"?"taskPlain":"taskText";
 if(shouldFocus){if(inputMode==="math")taskField.focus();else plainField.focus();}
}
document.querySelectorAll("[data-input-mode]").forEach(btn=>btn.addEventListener("click",()=>setInputMode(btn.dataset.inputMode)));
setInputMode("text",false);
document.querySelectorAll("[data-math-latex]").forEach(symbolButton=>{
 symbolButton.addEventListener("click",()=>{
  if(inputMode!=="math")setInputMode("math");
  taskField.focus();
  taskField.insert(symbolButton.dataset.mathLatex||"",{selectionMode:"placeholder",focus:true});
 });
});
function getQuestion(){
 if(inputMode==="text"){
  const text=plainField.value.trim();
  return text ? "Условие задания:\\n"+text : "";
 }
 const latex=taskField.getValue("latex").trim();
 return latex ? "Условие задания: \\("+latex+"\\)" : "";
}
function getQuestionText(){
 return inputMode==="text"?plainField.value.trim():taskField.getValue("latex").trim();
}
function textAsLatex(value){
 return "\\text{"+String(value).replace(/[\\{}%$&#_]/g,"\\$&").replace(/\s*\n\s*/g," ")+"}";
}
function escapeHtml(value){
 return String(value).replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
}
function renderAnswer(value){
 let source=String(value||"").replace(/\r\n?/g,"\n");
 source=source.replace(/\x60{3}(?:latex|tex|math)\s*([\s\S]*?)\x60{3}/gi,(_,formula)=>"\\["+formula.trim()+"\\]");
 source=source.split("\n").map(line=>{
  if(/\\\(|\\\[|\$/.test(line))return line;
  const match=line.match(/\\(?:frac|dfrac|tfrac|sqrt|sum|int|lim|cdot|times|div|pi|leq|geq)\b|\^[{0-9a-z]/);
  if(!match)return line;
  const index=(match[0].startsWith("^")?Math.max(0,(match.index||0)-1):(match.index||0));
  const prefix=line.slice(0,index);
  const formula=line.slice(index).trim();
  return prefix+(index===0?"\\["+formula+"\\]":"\\("+formula+"\\)");
 }).join("\n");
 let safe=escapeHtml(source);
 safe=safe.replace(/^###\s+(.+)$/gm,"<h4>$1</h4>").replace(/^##\s+(.+)$/gm,"<h3>$1</h3>").replace(/^#\s+(.+)$/gm,"<h2>$1</h2>");
 safe=safe.replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>").replace(/\*(.+?)\*/g,"<em>$1</em>");
 safe=safe.replace(/^[-*]\s+(.+)$/gm,"<span class=\"answer-list-item\">• $1</span>");
 reply.innerHTML=safe.replace(/\n/g,"<br>");
 reply.classList.remove("error");
 if(window.MathJax?.typesetPromise){
  window.MathJax.typesetClear?.([reply]);
  window.MathJax.typesetPromise([reply]).catch(err=>console.warn("MathJax:",err));
 }
}

let selectedPhoto=null;

function showPhoto(file){
 if(!file)return;
 if(file.type && !file.type.startsWith("image/")){
  alert("Выбери файл изображения.");return;
 }
 if(file.size>20*1024*1024){
  alert("Фотография должна быть меньше 20 МБ.");return;
 }
 selectedPhoto=file;
 $("#photoImage").src=URL.createObjectURL(file);
 $("#photoName").textContent=file.name;
 $("#photoPreview").classList.remove("hidden");
 uploadZone.classList.add("has-photo");
}
photoInput.addEventListener("change",()=>showPhoto(photoInput.files?.[0]));
$("#removePhoto").addEventListener("click",()=>{
 selectedPhoto=null;photoInput.value="";$("#photoImage").removeAttribute("src");
 $("#photoPreview").classList.add("hidden");uploadZone.classList.remove("has-photo");
});
["dragenter","dragover"].forEach(type=>uploadZone.addEventListener(type,event=>{
 event.preventDefault();uploadZone.classList.add("drag-over");
}));
["dragleave","drop"].forEach(type=>uploadZone.addEventListener(type,event=>{
 event.preventDefault();uploadZone.classList.remove("drag-over");
}));
uploadZone.addEventListener("drop",event=>{
 const file=event.dataTransfer?.files?.[0];if(file)showPhoto(file);
});
async function optimizePhoto(file){
 // Унифицируем снимки с телефонов (включая HEIC, если браузер умеет его декодировать)
 // и уменьшаем размер JSON-запроса перед отправкой в AI.
 let source=null, bitmap=null, objectUrl=null;
 try{
  if(typeof createImageBitmap==="function"){
   try{bitmap=await createImageBitmap(file);source=bitmap;}catch{}
  }
  if(!source){
   objectUrl=URL.createObjectURL(file);
   const img=new Image();
   img.src=objectUrl;
   await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error("Телефонный формат фото не удалось открыть. Попробуй сохранить снимок как JPG."));});
   source=img;
  }
  const width=source.width||source.naturalWidth;
  const height=source.height||source.naturalHeight;
  if(!width||!height)throw new Error("Не удалось определить размер фотографии.");
  const scale=Math.min(1,1600/Math.max(width,height));
  const canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(width*scale));
  canvas.height=Math.max(1,Math.round(height*scale));
  const ctx=canvas.getContext("2d",{alpha:false});
  if(!ctx)throw new Error("Браузер не смог обработать фотографию.");
  ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(source,0,0,canvas.width,canvas.height);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",0.82));
  if(!blob)throw new Error("Не удалось подготовить фотографию к отправке.");
  if(blob.size>7*1024*1024)throw new Error("Фото слишком большое даже после сжатия. Попробуй выбрать снимок меньшего размера.");
  return new File([blob],"gdzrx-photo.jpg",{type:"image/jpeg"});
 }finally{
  if(bitmap?.close)bitmap.close();
  if(objectUrl)URL.revokeObjectURL(objectUrl);
 }
}
function toBase64(file){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>resolve(String(reader.result).split(",")[1]||"");
  reader.onerror=()=>reject(new Error("Не удалось прочитать фотографию."));
  reader.readAsDataURL(file);
 });
}
function displayError(message){
 reply.classList.add("error");
 reply.textContent=message;
 replyActions.classList.add("hidden");
}
function getRecent(){try{return JSON.parse(localStorage.getItem("gdzrx_recent")||"[]")}catch{return []}}
function renderRecent(){
 const items=getRecent();recentBox.classList.toggle("hidden",!items.length);
 recentList.innerHTML="";
 items.forEach(item=>{
  const b=document.createElement("button");b.type="button";b.className="recent-item";b.textContent=item;
  b.addEventListener("click",()=>{setInputMode("text");plainField.value=item;});
  recentList.appendChild(b);
 });
}
function saveRecent(question){
 if(!question)return;
 const items=[question,...getRecent().filter(x=>x!==question)].slice(0,5);
 try{localStorage.setItem("gdzrx_recent",JSON.stringify(items))}catch{}
 renderRecent();
}
document.querySelectorAll("[data-prompt]").forEach(b=>b.addEventListener("click",()=>{
 setInputMode("math");taskField.insert(textAsLatex(b.dataset.prompt),{mode:"latex",selectionMode:"after",focus:true});
}));
$("#copyAnswer").addEventListener("click",async()=>{
 try{await navigator.clipboard.writeText(reply.innerText);$("#copyAnswer").textContent="Скопировано ✓";setTimeout(()=>$("#copyAnswer").textContent="Копировать ответ",1600)}
 catch{$("#copyAnswer").textContent="Не удалось скопировать"}
});
$("#explainAgain").addEventListener("click",()=>{
 setInputMode("text");plainField.value="Объясни предыдущий ответ ещё проще, подробно по каждому шагу. Предыдущее задание: "+lastQuestion+" Предыдущий ответ: "+reply.innerText;
 plainField.focus();
});
$("#clearRecent").addEventListener("click",()=>{try{localStorage.removeItem("gdzrx_recent")}catch{}renderRecent()});
renderRecent();
button.addEventListener("click",async()=>{
 const question=getQuestion();
 if(!question&&!selectedPhoto){
  reply.classList.remove("hidden","error");
  reply.textContent="Добавь фотографию или напиши условие задания — и я начну разбор.";
  $("#taskText").focus();return;
 }
 lastQuestion=question;
 saveRecent(getQuestionText() || question || "Задание по фотографии");
 replyActions.classList.add("hidden");
 button.disabled=true;
 button.textContent="Решаю…";
 reply.classList.remove("hidden","error");
 reply.textContent="Помощник анализирует задание. Обычно это занимает несколько секунд…";
 try{
  const payload={question};
  if(selectedPhoto){
   const compactPhoto=await optimizePhoto(selectedPhoto);
   payload.imageBase64=await toBase64(compactPhoto);
   payload.mimeType=compactPhoto.type;
  }
  const response=await fetch(endpoint,{
   method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)
  });
  const data=await response.json().catch(()=>({}));
  if(!response.ok){
   const details=data.details||data.error||data.message||"Сервис временно недоступен.";
   if(/high demand|overloaded|resource exhausted|429/i.test(details)){
    throw new Error("Сейчас у ИИ высокая нагрузка. Подожди минуту и попробуй ещё раз. Текст и фото задания останутся на месте.");
   }
   throw new Error(details);
  }
  renderAnswer(data.answer||"ИИ не вернул ответ. Попробуй ещё раз.");
  replyActions.classList.remove("hidden");
 }catch(error){
  console.error("GdzRX assistant:",error);
  displayError("Не удалось получить ответ: "+(error.message||"ошибка соединения"));
 }finally{
  button.disabled=false;
  button.innerHTML='Решить задание <span>→</span>';
 }
});

// Награда за 25 нажатий на сквиш — один раз за загрузку сайта.
const squishRewardProgress = document.querySelector("#squishRewardProgress");
const squishRewardCount = document.querySelector("#squishRewardCount");
let squishRewardClicks = 0;
let squishRewardShown = false;
function showSquishReward(){
 if(squishRewardShown)return;
 squishRewardShown=true;
 const overlay=document.createElement("div");
 overlay.className="squish-reward-overlay";
 overlay.innerHTML='<section class="squish-reward-card" role="dialog" aria-modal="true" aria-label="Сюрприз"><button class="squish-reward-close" type="button" aria-label="Закрыть">×</button><div class="squish-reward-caption">✦ ТВОЙ СЮРПРИЗ ✦</div><img class="squish-reward-image" alt="Праздничная фотография" src="'+(window.GDZRX_SECRET_PHOTO||"")+'"><div class="squish-reward-footer">Ты открыл секретный сюрприз!</div></section>';
 document.body.appendChild(overlay);
 const close=()=>overlay.remove();
 overlay.querySelector(".squish-reward-close").addEventListener("click",close);
 overlay.addEventListener("click",e=>{if(e.target===overlay)close();});
 const esc=e=>{if(e.key==="Escape"){close();document.removeEventListener("keydown",esc);}};
 document.addEventListener("keydown",esc);
 overlay.querySelector(".squish-reward-close").focus();
}
function countSquishPress(){
 if(squishRewardShown||squishRewardClicks>=25)return;
 squishRewardClicks++;
 if(squishRewardCount)squishRewardCount.textContent=String(squishRewardClicks);
 const bar=document.querySelector(".squish-reward-track span");
 if(bar)bar.style.width=(squishRewardClicks/25*100)+"%";
 if(squishRewardProgress)squishRewardProgress.setAttribute("aria-label","Нажатий: "+squishRewardClicks+" из 25");
 if(squishRewardClicks===25)showSquishReward();
}
const rewardStyle=document.createElement("style");
rewardStyle.textContent=`
.squish-reward-progress{width:min(100%,360px);margin:18px auto 0;padding:13px 17px;border:1px solid rgba(255,255,255,.55);border-radius:20px;background:linear-gradient(135deg,rgba(255,255,255,.20),rgba(255,255,255,.07));backdrop-filter:blur(24px) saturate(180%);-webkit-backdrop-filter:blur(24px) saturate(180%);box-shadow:0 12px 36px rgba(13,17,45,.16);text-align:center;color:inherit}
.squish-reward-progress strong{display:block;font-size:13px;letter-spacing:.01em}.squish-reward-progress small{display:block;margin-top:4px;opacity:.72;font-size:11px}
.squish-reward-track{height:5px;margin-top:10px;border-radius:99px;background:rgba(255,255,255,.22);overflow:hidden}.squish-reward-track span{display:block;width:0;height:100%;border-radius:99px;background:linear-gradient(90deg,#ffb66d,#ffdf9a);transition:width .2s ease}
.squish-reward-overlay{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;padding:22px;background:rgba(8,10,22,.58);backdrop-filter:blur(22px) saturate(140%);-webkit-backdrop-filter:blur(22px) saturate(140%);animation:squishFadeIn .24s ease}
.squish-reward-card{position:relative;width:min(92vw,460px);max-height:88vh;overflow:auto;padding:14px;border:1px solid rgba(255,255,255,.55);border-radius:30px;background:linear-gradient(145deg,rgba(255,255,255,.30),rgba(255,255,255,.12));box-shadow:0 30px 90px rgba(0,0,0,.4);backdrop-filter:blur(30px) saturate(180%);-webkit-backdrop-filter:blur(30px) saturate(180%);animation:squishPopIn .32s cubic-bezier(.2,.8,.2,1)}
.squish-reward-close{position:absolute;top:23px;right:23px;z-index:2;width:38px;height:38px;border:1px solid rgba(255,255,255,.65);border-radius:50%;background:rgba(20,22,32,.48);color:white;font-size:27px;line-height:1;cursor:pointer;box-shadow:0 3px 12px #0003}
.squish-reward-caption{text-align:center;padding:9px 45px 13px;color:white;font-size:11px;font-weight:800;letter-spacing:.18em;text-shadow:0 1px 5px #0005}
.squish-reward-image{display:block;width:100%;max-height:68vh;object-fit:contain;border-radius:19px;background:rgba(0,0,0,.18)}
.squish-reward-footer{text-align:center;padding:14px 5px 5px;color:white;font-size:14px;font-weight:700;text-shadow:0 1px 5px #0005}
@keyframes squishFadeIn{from{opacity:0}to{opacity:1}}@keyframes squishPopIn{from{opacity:0;transform:translateY(12px) scale(.96)}to{opacity:1;transform:translateY(0) scale(1)}}
@media(prefers-reduced-motion:reduce){.squish-reward-overlay,.squish-reward-card{animation:none}}
`;
document.head.appendChild(rewardStyle);

})();