(() => {
 "use strict";
 const init = () => {
  const squishy = document.getElementById("bookSquishy");
  if (!squishy || squishy.dataset.squishReady === "1") return;
  squishy.dataset.squishReady = "1";
  let releaseTimer = null;
  let clicks = 0;
  let rewardShown = false;
  const count = document.getElementById("squishRewardCount");
  const bar = document.querySelector(".squish-reward-track span");
  const release = () => {
   if (!squishy.classList.contains("is-squishing")) return;
   squishy.classList.remove("is-squishing");
   squishy.classList.add("is-releasing");
   squishy.setAttribute("aria-pressed", "false");
   clearTimeout(releaseTimer);
   releaseTimer = setTimeout(() => squishy.classList.remove("is-releasing"), 950);
  };
  const press = () => {
   clearTimeout(releaseTimer);
   squishy.classList.remove("is-releasing");
   squishy.classList.add("is-squishing");
   squishy.setAttribute("aria-pressed", "true");
  };
  const reward = () => {
   if (rewardShown) return;
   rewardShown = true;
   const overlay = document.createElement("div");
   overlay.className = "squish-reward-overlay";
   overlay.innerHTML = '<section class="squish-reward-card" role="dialog" aria-modal="true" aria-label="Сюрприз"><button class="squish-reward-close" type="button" aria-label="Закрыть">×</button><div class="squish-reward-caption">✦ ТВОЙ СЮРПРИЗ ✦</div><img class="squish-reward-image" alt="Праздничная фотография" src="' + (window.GDZRX_SECRET_PHOTO || "") + '"><div class="squish-reward-footer">Ты открыл секретный сюрприз!</div></section>';
   document.body.appendChild(overlay);
   const close = () => overlay.remove();
   overlay.querySelector(".squish-reward-close").addEventListener("click", close);
   overlay.addEventListener("click", event => { if (event.target === overlay) close(); });
   const onEscape = event => {
    if (event.key === "Escape") { close(); document.removeEventListener("keydown", onEscape); }
   };
   document.addEventListener("keydown", onEscape);
   overlay.querySelector(".squish-reward-close").focus();
  };
  squishy.addEventListener("pointerdown", press);
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(type => squishy.addEventListener(type, release));
  squishy.addEventListener("pointerleave", release);
  squishy.addEventListener("click", () => {
   if (rewardShown || clicks >= 25) return;
   clicks += 1;
   if (count) count.textContent = String(clicks);
   if (bar) bar.style.width = (clicks / 25 * 100) + "%";
   if (clicks === 25) reward();
  });
  squishy.addEventListener("keydown", event => {
   if (event.code === "Space" || event.code === "Enter") { event.preventDefault(); press(); }
  });
  squishy.addEventListener("keyup", event => {
   if (event.code === "Space" || event.code === "Enter") { event.preventDefault(); release(); }
  });
  squishy.addEventListener("blur", release);
  window.addEventListener("blur", release);
 };
 if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, {once:true});
 else init();
})();