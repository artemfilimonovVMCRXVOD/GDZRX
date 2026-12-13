(() => {
"use strict";
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const safeRead = (key, fallback) => { try { const v=JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; } };
const safeWrite = (key, value) => localStorage.setItem(key, JSON.stringify(value));

const subjectSets = {
  primary:["Математика","Русский язык","Английский язык","Литература","Окружающий мир","Информатика","Музыка","Технология","Физкультура","ИЗО","Немецкий язык","Французский язык"],
  middle:["Математика","Русский язык","Английский язык","Литература","История","География","Биология","Обществознание","Информатика","Немецкий язык","Физика","Химия","ОБЖ","Музыка","Технология"],
  senior:["Алгебра","Геометрия","Русский язык","Английский язык","Литература","История","География","Биология","Обществознание","Информатика","Физика","Химия","Немецкий язык"]
};
const symbols = {"Математика":"∑","Алгебра":"x²","Геометрия":"△","Русский язык":"АЯ","Английский язык":"EN","Литература":"Б","История":"⌛","География":"◎","Биология":"⌁","Обществознание":"§","Информатика":"⌘","Физика":"Φ","Химия":"⚗","Окружающий мир":"🌍"};
let chosenClass=6, chosenSubject="Математика", activeBook=null, activeExercise=1;
const classGrid=$("#classGrid"), subjectGrid=$("#subjectGrid");
const catalogBooks = [
 ["Математика","5","Виленкин, Жохов","Учебник · части 1–2","2021–2026"],
 ["Математика","6","Виленкин, Жохов","Учебник · части 1–2","2021–2026"],
 ["Математика","3","Моро, Бантова","Школа России · части 1–2","2015–2026"],
 ["Математика","4","Моро, Бантова","Школа России · части 1–2","2015–2026"],
 ["Математика","2","Петерсон","Углублённый уровень · части 1–3","2016–2025"],
 ["Алгебра","7","Макарычев, Миндюк","Базовый уровень","2015–2026"],
 ["Алгебра","8","Макарычев, Миндюк","Базовый уровень","2015–2026"],
 ["Алгебра","9","Макарычев, Миндюк","Базовый уровень","2015–2026"],
 ["Геометрия","7","Атанасян, Бутузов","Учебник","2016–2026"],
 ["Русский язык","5","Ладыженская, Баранов","Учебник · части 1–2","2016–2025"],
 ["Русский язык","6","Ладыженская, Баранов","Учебник · части 1–2","2015–2026"],
 ["Русский язык","7","Ладыженская, Баранов","Учебник","2015–2026"],
 ["Английский язык","5","Ваулина, Дули","Spotlight","2015–2026"],
 ["Английский язык","6","Ваулина, Дули","Spotlight","2015–2026"],
 ["Английский язык","8","Ваулина, Дули","Spotlight","2016–2026"],
 ["Физика","7","Перышкин, Иванов","Базовый уровень","2016–2023"],
 ["Химия","8","Габриелян, Остроумов","Базовый уровень","2018–2025"],
 ["История","10","Мединский, Торкунов","История России","2023"],
 ["Биология","6","Пасечник","Учебник","2016–2025"],
 ["География","5","Алексеев, Николина","Полярная звезда","2018–2023"],
 ["Литература","5","Коровина, Коровин","Учебник · части 1–2","2016–2023"],
 ["Физика","8","Перышкин","Учебник","2016–2025"],
 ["Химия","9","Габриелян","Учебник","2018–2025"]
].map((v,i)=>({id:"b"+i,subject:v[0],grade:v[1],authors:v[2],kind:v[3],years:v[4],name:`${v[0]} · ${v[1]} класс`}));
let favorites = new Set(safeRead("gdzrx-favorites", []));
let recent = safeRead("gdzrx-recent", []);
let comments = safeRead("gdzrx-comments", {});
let feedback = safeRead("gdzrx-feedback", {});

function renderClasses(){
 classGrid.innerHTML=Array.from({length:11},(_,i)=>`<button class="class-btn ${i+1===chosenClass?'active':''}" data-class="${i+1}" aria-label="${i+1} класс">${i+1}</button>`).join("");
}
function renderSubjects(){
 const pool=chosenClass<=4?subjectSets.primary:chosenClass<=6?subjectSets.middle:subjectSets.senior;
 $("#selectedClassLabel").textContent=`${chosenClass} класс`;
 $("#subjectTitle").textContent=`Предметы · ${chosenClass} класс`;
 subjectGrid.innerHTML=pool.map(s=>`<button class="subject-card" data-subject="${s}"><span class="subject-symbol">${symbols[s]||"✳"}</span><span>${s}</span><span class="row-arrow">→</span></button>`).join("");
}
renderClasses(); renderSubjects();
classGrid.addEventListener("click",e=>{const b=e.target.closest("[data-class]");if(!b)return;chosenClass=+b.dataset.class;renderClasses();renderSubjects();$("#subjects").scrollIntoView({behavior:"smooth"});});
subjectGrid.addEventListener("click",e=>{const b=e.target.closest("[data-subject]");if(!b)return;chosenSubject=b.dataset.subject;const match=catalogBooks.find(x=>x.grade===String(chosenClass)&&x.subject===chosenSubject);openBook(match||{name:`${chosenSubject} · ${chosenClass} класс`,authors:"Каталог авторов"});});

function rememberBook(book){
 const item={id:book.id||`${book.subject||chosenSubject}-${book.grade||chosenClass}`,name:book.name||String(book),authors:book.authors||""};
 recent=[item,...recent.filter(x=>x.id!==item.id)].slice(0,8); safeWrite("gdzrx-recent",recent); drawRecent();
}
function openBook(book){
 activeBook=typeof book==="string"?{name:book,id:null,authors:""}:book;
 $("#dialogTitle").textContent=activeBook.name+(activeBook.authors?` · ${activeBook.authors}`:"");
 $("#solutionMessage").textContent="Выбери номер упражнения. Страница и навигация работают, но проверенное решение появится после подключения лицензированной базы заданий.";
 $("#exerciseNumber").value=""; $("#commentText").value=""; $("#commentList").innerHTML="";
 const key=activeBook.id||activeBook.name;
 (comments[key]||[]).forEach(addCommentNode);
 $("#feedbackStatus").textContent=feedback[key]||"";
 $("#bookDialog").showModal(); rememberBook(activeBook);
}
$$("[data-book]").forEach(b=>b.addEventListener("click",()=>openBook(b.dataset.book)));
$("#closeDialog").addEventListener("click",()=>$("#bookDialog").close());

function drawCatalog(){
 const q=($("#catalogFilter").value||"").toLowerCase(), g=$("#gradeFilter").value, s=$("#subjectFilter").value;
 const found=catalogBooks.filter(b=>(!q||`${b.subject} ${b.grade} ${b.authors} ${b.kind}`.toLowerCase().includes(q))&&(!g||b.grade===g)&&(!s||b.subject===s));
 const target=$("#catalogGrid");
 target.innerHTML=found.length?found.map(b=>`<article class="catalog-card"><div class="eyebrow">${b.grade} КЛАСС · ${b.years}</div><h3>${b.name}</h3><p>${b.authors}<br>${b.kind}</p><div class="catalog-actions"><button class="primary" data-book-id="${b.id}">Открыть учебник →</button><button class="${favorites.has(b.id)?"saved":""}" data-fav="${b.id}" title="В избранное">${favorites.has(b.id)?"★":"☆"}</button></div></article>`).join(""):'<div class="empty-catalog">Ничего не найдено. Измени фильтры или запрос.</div>';
 $$("[data-book-id]",target).forEach(el=>el.addEventListener("click",()=>openBook(catalogBooks.find(b=>b.id===el.dataset.bookId))));
 $$("[data-fav]",target).forEach(el=>el.addEventListener("click",()=>toggleFavorite(el.dataset.fav)));
}
function drawFavorites(){
 const items=catalogBooks.filter(b=>favorites.has(b.id)), target=$("#favoriteList");
 target.innerHTML=items.length?items.map(b=>`<div class="result-item">${b.name} · ${b.authors}<button data-open-fav="${b.id}">Открыть →</button></div>`).join(""):'<p class="muted">Пока ничего не добавлено. Нажми ☆ на карточке учебника.</p>';
 $$("[data-open-fav]",target).forEach(el=>el.addEventListener("click",()=>openBook(catalogBooks.find(b=>b.id===el.dataset.openFav))));
 $("#profileStats").textContent=`Избранное: ${favorites.size} · Недавно открыто: ${recent.length}`;
}
function toggleFavorite(id){if(favorites.has(id))favorites.delete(id);else favorites.add(id);safeWrite("gdzrx-favorites",[...favorites]);drawCatalog();drawFavorites();}
$("#catalogFilter").addEventListener("input",drawCatalog);
$("#gradeFilter").addEventListener("change",drawCatalog);
$("#subjectFilter").addEventListener("change",drawCatalog);
function drawRecent(){
 const target=$("#recentList");
 target.innerHTML=recent.length?recent.map(b=>`<div class="result-item">${b.name}<button data-reopen="${b.id}">Продолжить →</button></div>`).join(""):'<p class="muted">Пока здесь пусто.</p>';
 $$("[data-reopen]",target).forEach(el=>el.addEventListener("click",()=>{const b=catalogBooks.find(x=>x.id===el.dataset.reopen)||recent.find(x=>x.id===el.dataset.reopen);if(b)openBook(b);}));
}
function drawAll(){drawCatalog();drawFavorites();drawRecent();}
drawAll();

$("#favoriteCurrent").addEventListener("click",()=>{if(activeBook?.id)toggleFavorite(activeBook.id);else $("#solutionMessage").textContent="Этот раздел пока не привязан к конкретной карточке каталога.";});
function showExercise(n){
 activeExercise=Math.max(1,Math.floor(Number(n)||1)); $("#exerciseNumber").value=activeExercise;
 $("#solutionMessage").textContent=`Выбрано упражнение №${activeExercise}. Переход по номерам работает; фактическое решение появится после подключения базы ответов.`;
}
$("#prevExercise").addEventListener("click",()=>showExercise(activeExercise-1));
$("#nextExercise").addEventListener("click",()=>showExercise(activeExercise+1));
$("#exerciseForm").addEventListener("submit",e=>{e.preventDefault();showExercise($("#exerciseNumber").value);});

function addCommentNode(text){
 const el=document.createElement("div");el.className="comment";el.textContent=text;$("#commentList").prepend(el);
}
$("#sendComment").addEventListener("click",()=>{
 const value=$("#commentText").value.trim();if(!value)return;
 const key=activeBook?.id||activeBook?.name||"general";
 comments[key]=comments[key]||[];comments[key].push(value);safeWrite("gdzrx-comments",comments);addCommentNode(value);$("#commentText").value="";
});
function voteAnswer(value){
 const key=activeBook?.id||activeBook?.name||"general";feedback[key]=value;safeWrite("gdzrx-feedback",feedback);
 $("#feedbackStatus").textContent=value;
}
$("#helpfulAnswer").addEventListener("click",()=>voteAnswer("Спасибо за отзыв: полезно"));
$("#notHelpfulAnswer").addEventListener("click",()=>voteAnswer("Спасибо за отзыв: нужно улучшить"));

function search(q){
 const r=$("#results"), list=$("#resultList");r.classList.remove("hidden");
 const matches=catalogBooks.filter(b=>`${b.name} ${b.authors} ${b.subject} ${b.grade}`.toLowerCase().includes(q.toLowerCase()));
 list.innerHTML=matches.length?matches.map(b=>`<div class="result-item">${b.name} · ${b.authors}<button data-search-open="${b.id}">Открыть →</button></div>`).join(""):`<div class="result-item">По запросу «${q}» совпадений в текущем каталоге нет. Попробуй другое название или автора.</div>`;
 $$("[data-search-open]",list).forEach(b=>b.addEventListener("click",()=>openBook(catalogBooks.find(x=>x.id===b.dataset.searchOpen))));
 r.scrollIntoView({behavior:"smooth"});
}
$("#searchForm").addEventListener("submit",e=>{e.preventDefault();const q=$("#globalSearch").value.trim();if(q)search(q);});
$$("[data-query]").forEach(b=>b.addEventListener("click",()=>{$("#globalSearch").value=b.dataset.query;search(b.dataset.query);}));
$("#clearSearch").addEventListener("click",()=>$("#results").classList.add("hidden"));
$("#menuBtn").addEventListener("click",()=>{const nav=$(".topnav");nav.classList.toggle("nav-open");});
$("#clearRecent").addEventListener("click",()=>{recent=[];safeWrite("gdzrx-recent",recent);drawRecent();});

const photoInput=$("#photoInput");
photoInput.addEventListener("change",()=>{
 const file=photoInput.files?.[0];if(!file)return;
 if(file.size>10*1024*1024){alert("Файл больше 10 МБ. Выбери изображение поменьше.");photoInput.value="";return;}
 if(!file.type.startsWith("image/")){alert("Выбери файл изображения.");photoInput.value="";return;}
 const url=URL.createObjectURL(file);$("#photoImage").src=url;$("#photoName").textContent=file.name;$("#photoPreview").classList.remove("hidden");
});
$("#removePhoto").addEventListener("click",()=>{photoInput.value="";$("#photoPreview").classList.add("hidden");$("#photoImage").removeAttribute("src");});
const GdzRX_AI_ENDPOINT = "https://broad-bonus-ca3fgdzrx-ai.artemfilimonov0683.workers.dev/";

function fileToBase64(file){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>resolve(String(reader.result).split(",")[1]||"");
  reader.onerror=()=>reject(new Error("Не удалось прочитать фотографию."));
  reader.readAsDataURL(file);
 });
}

$("#askAssistant").addEventListener("click",async()=>{
 const prompt=$("#taskText").value.trim(), reply=$("#aiReply"), file=photoInput.files?.[0];
 reply.classList.remove("hidden");
 if(!prompt&&!file){reply.textContent="Сначала напиши задание или прикрепи фотографию.";return;}
 const button=$("#askAssistant");
 button.disabled=true;
 reply.textContent="GdzRX AI решает задание. Это может занять несколько секунд…";
 try{
  const payload={question:prompt};
  if(file){
   payload.imageBase64=await fileToBase64(file);
   payload.mimeType=file.type||"image/jpeg";
  }
  const response=await fetch(GdzRX_AI_ENDPOINT,{
   method:"POST",
   headers:{"Content-Type":"application/json"},
   body:JSON.stringify(payload)
  });
  const data=await response.json();
  if(!response.ok) throw new Error(data.details||data.error||("Ошибка сервера: "+response.status));
  reply.textContent=data.answer||"ИИ не вернул текстовый ответ. Попробуй ещё раз.";
 }catch(error){
  console.error("GdzRX AI:",error);
  reply.textContent="Не удалось получить ответ от ИИ: "+(error.message||"неизвестная ошибка")+". Попробуй ещё раз.";
 }finally{
  button.disabled=false;
 }
});

const materialOutput=$("#materialOutput");
const materials={
 formulas:`<h3>Краткий справочник формул</h3><div class="formula-list"><p><b>Площадь прямоугольника:</b> S = a × b</p><p><b>Периметр прямоугольника:</b> P = 2(a + b)</p><p><b>Путь:</b> s = v × t</p><p><b>Проценты:</b> p% от числа a = a × p / 100</p><p><b>Линейное уравнение:</b> ax + b = c → x = (c − b) / a</p></div>`,
 terms:`<h3>Словарь терминов</h3><div class="formula-list"><p><b>Гипотенуза</b> — сторона прямоугольного треугольника напротив прямого угла.</p><p><b>Молекула</b> — наименьшая частица вещества, сохраняющая его химические свойства.</p><p><b>Причастие</b> — форма глагола, обозначающая признак предмета по действию.</p><p><b>Экосистема</b> — сообщество организмов и среда их обитания, связанные обменом веществ и энергии.</p></div>`,
 quiz:`<h3>Мини-тест по математике</h3><p>Сколько будет 15% от 200?</p><div class="quiz-options"><button data-answer="10">10</button><button data-answer="20">20</button><button data-answer="30">30</button><button data-answer="40">40</button></div><p id="quizResult" class="muted">Выбери ответ — проверим его.</p>`
};
$$("[data-material]").forEach(btn=>btn.addEventListener("click",()=>{
 materialOutput.classList.remove("hidden");materialOutput.innerHTML=materials[btn.dataset.material]||"";
 if(btn.dataset.material==="quiz")$$("[data-answer]",materialOutput).forEach(a=>a.addEventListener("click",()=>{$("#quizResult",materialOutput).textContent=a.dataset.answer==="30"?"Верно! 200 × 0,15 = 30.":"Пока неверно. Подсказка: 10% от 200 — это 20, а 5% — 10."; }));
 materialOutput.scrollIntoView({behavior:"smooth",block:"nearest"});
}));

$("#profileAction").addEventListener("click",()=>alert("Профиль гостя работает локально. Для регистрации, входа по паролю и синхронизации между устройствами нужно подключить отдельный сервер авторизации и базу данных GdzRX."));

})();