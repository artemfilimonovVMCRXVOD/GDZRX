(() => {
"use strict";
const $ = (s, root=document) => root.querySelector(s);
const photoInput=$("#photoInput");
const uploadZone=$("#uploadZone");
const reply=$("#aiReply");
const button=$("#askAssistant");
const endpoint="https://broad-bonus-ca3fgdzrx-ai.artemfilimonov0683.workers.dev/";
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
}
button.addEventListener("click",async()=>{
 const question=$("#taskText").value.trim();
 if(!question&&!selectedPhoto){
  reply.classList.remove("hidden","error");
  reply.textContent="Добавь фотографию или напиши условие задания — и я начну разбор.";
  $("#taskText").focus();return;
 }
 button.disabled=true;
 button.textContent="Решаю…";
 reply.classList.remove("hidden","error");
 reply.textContent="Помощник анализирует задание. Обычно это занимает несколько секунд…";
 try{
  const payload={question};
  if(selectedPhoto){
   payload.imageBase64=await toBase64(selectedPhoto);
   payload.mimeType=selectedPhoto.type;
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
  reply.textContent=data.answer||"ИИ не вернул ответ. Попробуй ещё раз.";
 }catch(error){
  console.error("GdzRX assistant:",error);
  displayError("Не удалось получить ответ: "+(error.message||"ошибка соединения"));
 }finally{
  button.disabled=false;
  button.innerHTML='Решить задание <span>→</span>';
 }
});
})();