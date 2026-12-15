(() => {
 "use strict";
 const init = () => {
  const squishy = document.getElementById("bookSquishy");
  if (!squishy || squishy.dataset.squishReady === "1") return;
  squishy.dataset.squishReady = "1";

  const modalStyle = document.createElement("style");
  modalStyle.textContent = `
   .squish-reward-overlay{position:fixed!important;inset:0!important;z-index:2147483647!important;width:100vw!important;height:100dvh!important;min-height:100vh!important;margin:0!important;padding:0!important;display:flex!important;align-items:center!important;justify-content:center!important;overflow:hidden!important;box-sizing:border-box!important;background:rgba(7,10,20,.78)!important;backdrop-filter:blur(28px) saturate(170%)!important;-webkit-backdrop-filter:blur(28px) saturate(170%)!important}
   .squish-reward-card{position:relative!important;inset:auto!important;width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;overflow:hidden!important;display:flex!important;flex-direction:column!important;align-items:stretch!important;justify-content:center!important;box-sizing:border-box!important;background:linear-gradient(145deg,rgba(255,255,255,.18),rgba(255,255,255,.06))!important;box-shadow:none!important}
   .squish-reward-caption{flex:0 0 auto!important;padding:calc(env(safe-area-inset-top) + 22px) 60px 14px!important;text-align:center!important;color:#fff!important;font-size:12px!important;letter-spacing:.2em!important}
   .squish-reward-image{display:block!important;width:100%!important;height:calc(100dvh - 112px - env(safe-area-inset-top) - env(safe-area-inset-bottom))!important;max-height:none!important;flex:1 1 auto!important;min-height:0!important;object-fit:contain!important;object-position:center!important;border-radius:0!important;background:transparent!important}
   .squish-reward-footer{flex:0 0 auto!important;padding:14px 12px calc(18px + env(safe-area-inset-bottom))!important;text-align:center!important;color:#fff!important;font-size:14px!important}
   .squish-reward-close{position:fixed!important;top:calc(env(safe-area-inset-top) + 14px)!important;right:18px!important;z-index:2147483647!important;width:44px!important;height:44px!important;border:1px solid rgba(255,255,255,.6)!important;border-radius:50%!important;background:rgba(25,28,40,.55)!important;color:white!important;font-size:30px!important;line-height:1!important;backdrop-filter:blur(18px)!important;-webkit-backdrop-filter:blur(18px)!important}
  `;
  document.head.appendChild(modalStyle);
\n  let releaseTimer = null;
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
   document.documentElement.appendChild(overlay);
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