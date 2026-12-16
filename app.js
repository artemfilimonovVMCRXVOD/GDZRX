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

 
// Счётчик тапов и достижения сквиша. Число сохраняется в этом браузере.
(() => {
 const STORAGE_KEY = "gdzrx_squish_taps_v1";
 const thresholds = [1000, 100000, 1000000];
 const cards = [...document.querySelectorAll("[data-achievement]")];
 const totalNode = document.querySelector("#squishTotalTaps");
 let taps = 0;
 try {
  const saved = Number.parseInt(localStorage.getItem(STORAGE_KEY) || "0", 10);
  taps = Number.isFinite(saved) && saved > 0 ? saved : 0;
 } catch (error) {
  console.warn("GdzRX: не удалось прочитать сохранённые тапы", error);
 }
 function formatNumber(value) {
  return new Intl.NumberFormat("ru-RU").format(value);
 }
 function render() {
  if (totalNode) totalNode.textContent = formatNumber(taps);
  cards.forEach((card, index) => {
   const goal = thresholds[index];
   const unlocked = taps >= goal;
   const previous = index === 0 ? 0 : thresholds[index - 1];
   const progress = Math.min(100, Math.max(0, (taps - previous) / (goal - previous) * 100));
   const status = card.querySelector(".achievement-status");
   const bar = card.querySelector(".achievement-progress-fill");
   const value = card.querySelector(".achievement-progress-value");
   card.classList.toggle("is-unlocked", unlocked);
   card.setAttribute("aria-label", card.dataset.title + (unlocked ? ", получено" : ", ещё не получено"));
   if (status) status.textContent = unlocked ? "Получено ✓" : "Ещё впереди";
   if (bar) bar.style.width = progress + "%";
   if (value) value.textContent = unlocked ? "100%" : formatNumber(taps) + " / " + formatNumber(goal);
  });
 }
 function save() {
  try { localStorage.setItem(STORAGE_KEY, String(taps)); }
  catch (error) { console.warn("GdzRX: не удалось сохранить тапы", error); }
 }
 document.addEventListener("gdzrx:squish-tap", () => {
  taps += 1;
  save();
  render();
 });
 render();
})();
 
})();