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

// MathLive: настоящий визуальный редактор формул (не текстовый LaTeX).
const taskField=$("#taskText");
const mathField=$("#mathInput");
document.querySelectorAll("[data-math-latex]").forEach(symbolButton=>{
 symbolButton.addEventListener("click",()=>{
  if(!mathField)return;
  mathField.focus();
  mathField.insert(symbolButton.dataset.mathLatex||"",{selectionMode:"placeholder",focus:true});
 });
});
function getQuestion(){
 const text=taskField.value.trim();
 const formula=mathField?.value?.trim()||"";
 return [text,formula?("Математическое выражение: \\("+formula+"\\) "):""].filter(Boolean).join("\n\n");
}
function escapeHtml(value){
 return String(value).replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
}
function renderAnswer(value){
 let source=String(value||"").replace(/\r\n?/g,"\n");
 source=source.replace(/\x60{3}(?:latex|tex|math)\s*([\s\S]*?)\x60{3}/gi,(_,formula)=>"\\["+formula.trim()+"\\]");
 // Формулы без скобок автоматически выделяются; поясняющий текст остаётся обычным.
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
 if(!["image/jpeg","image/png","image/webp"].includes(file.type)){
  alert("Поддерживаются только JPG, PNG и WEBP.");return;
 }
 if(file.size>10*1024*1024){
  alert("Фотография должна быть меньше 10 МБ.");return;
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
 // Большие снимки уменьшаются перед отправкой, чтобы сократить загрузку.
 if(file.size<900*1024)return file;
 try{
  const bitmap=await createImageBitmap(file);
  const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement("canvas");
  canvas.width=Math.round(bitmap.width*scale);
  canvas.height=Math.round(bitmap.height*scale);
  const ctx=canvas.getContext("2d",{alpha:false});
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  bitmap.close();
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",0.82));
  return blob&&blob.size<file.size?new File([blob],"gdzrx-photo.jpg",{type:"image/jpeg"}):file;
 }catch{return file}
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
  b.addEventListener("click",()=>{$("#taskText").value=item;$("#taskText").focus();});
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
 const field=$("#taskText");field.value=(field.value.trim()?field.value.trim()+"\n\n":"")+b.dataset.prompt;field.focus();
}));
$("#copyAnswer").addEventListener("click",async()=>{
 try{await navigator.clipboard.writeText(reply.innerText);$("#copyAnswer").textContent="Скопировано ✓";setTimeout(()=>$("#copyAnswer").textContent="Копировать ответ",1600)}
 catch{$("#copyAnswer").textContent="Не удалось скопировать"}
});
$("#explainAgain").addEventListener("click",()=>{
 $("#taskText").value="Объясни предыдущий ответ ещё проще, подробно по каждому шагу.\n\nПредыдущее задание: "+lastQuestion+"\n\nПредыдущий ответ: "+reply.innerText;
 $("#taskText").focus();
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
 saveRecent(question || "Задание по фотографии");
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
   const details=data.details||data.error||"Сервис временно недоступен.";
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

const bookSquishy=$("#bookSquishy");
if(bookSquishy){
 let releaseTimer;
 const pressBook=event=>{
  clearTimeout(releaseTimer);
  if(event && event.pointerId!==undefined){try{bookSquishy.setPointerCapture(event.pointerId)}catch(error){}}
  bookSquishy.classList.remove("is-releasing");
  bookSquishy.classList.add("is-squishing");
  bookSquishy.setAttribute("aria-pressed","true");
 };
 const releaseBook=()=>{
  if(!bookSquishy.classList.contains("is-squishing"))return;
  bookSquishy.classList.remove("is-squishing");
  bookSquishy.classList.add("is-releasing");
  bookSquishy.setAttribute("aria-pressed","false");
  releaseTimer=setTimeout(()=>bookSquishy.classList.remove("is-releasing"),950);
 };
 bookSquishy.addEventListener("pointerdown",pressBook);
 ["pointerup","pointercancel","lostpointercapture"].forEach(type=>bookSquishy.addEventListener(type,releaseBook));
 bookSquishy.addEventListener("keydown",event=>{
  if(event.code==="Space"||event.code==="Enter"){event.preventDefault();pressBook(event);}
 });
 bookSquishy.addEventListener("keyup",event=>{
  if(event.code==="Space"||event.code==="Enter"){event.preventDefault();releaseBook();}
 });
 bookSquishy.addEventListener("blur",releaseBook);
 window.addEventListener("blur",releaseBook);
}
})();