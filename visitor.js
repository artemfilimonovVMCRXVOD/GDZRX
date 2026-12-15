(() => {
  "use strict";
  const API = "https://broad-bonus-ca3fgdzrx-ai.artemfilimonov0683.workers.dev/";
  const KEY = "gdzrx_visitor_id";
  let visitorId = "";
  try {
    visitorId = localStorage.getItem(KEY) || "";
    if (!visitorId) {
      visitorId = (crypto.randomUUID ? crypto.randomUUID() : "v-" + Date.now() + "-" + Math.random().toString(36).slice(2));
      localStorage.setItem(KEY, visitorId);
    }
  } catch {
    visitorId = "session-" + Math.random().toString(36).slice(2);
  }

  async function send(action, extra = {}) {
    const response = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, visitorId, page: location.pathname, ...extra })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Не удалось сохранить данные.");
    return data;
  }

  send("track").catch(error => console.warn("GdzRX visit tracking:", error));

  const form = document.getElementById("visitorNickForm");
  const input = document.getElementById("visitorNick");
  if (form && input) {
    try { input.value = localStorage.getItem("gdzrx_nickname") || ""; } catch {}
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const nickname = input.value.trim().replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 24);
      if (!nickname) {
        input.focus();
        return;
      }
      const submit = form.querySelector("button");
      submit.disabled = true;
      const previous = submit.textContent;
      submit.textContent = "…";
      try {
        await send("set_nickname", { nickname });
        try { localStorage.setItem("gdzrx_nickname", nickname); } catch {}
        submit.textContent = "Сохранено ✓";
      } catch (error) {
        console.error(error);
        submit.textContent = "Ошибка";
        alert("Не удалось сохранить ник. Попробуй ещё раз.");
      } finally {
        setTimeout(() => { submit.textContent = previous; submit.disabled = false; }, 1600);
      }
    });
  }
})();