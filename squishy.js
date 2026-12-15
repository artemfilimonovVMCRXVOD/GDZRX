(() => {
 "use strict";
 const init = () => {
  const squishy = document.getElementById("bookSquishy");
  if (!squishy || squishy.dataset.squishReady === "1") return;
  squishy.dataset.squishReady = "1";

  const modalStyle = document.createElement("style");
  modalStyle.textContent = `
   .squish-reward-overlay{position:fixed!important;inset:0!important;z-index:2147483647!important;width:100vw!important;height:100dvh!important;min-height:100vh!important;margin:0!important;padding:clamp(10px,2.4vw,28px)!important;display:flex!important;align-items:center!important;justify-content:center!important;overflow:hidden!important;box-sizing:border-box!important;background:radial-gradient(ellipse at 50% 12%,rgba(104,126,180,.30),transparent 55%),rgba(5,8,18,.72)!important;backdrop-filter:blur(34px) saturate(185%) brightness(.78)!important;-webkit-backdrop-filter:blur(34px) saturate(185%) brightness(.78)!important;isolation:isolate!important}
   .squish-reward-card{position:relative!important;width:min(100%,760px)!important;height:min(100%,940px)!important;max-width:760px!important;max-height:940px!important;margin:0!important;padding:0!important;border:1px solid rgba(255,255,255,.32)!important;border-radius:clamp(22px,4vw,38px)!important;overflow:hidden!important;display:flex!important;flex-direction:column!important;align-items:stretch!important;justify-content:center!important;box-sizing:border-box!important;background:linear-gradient(145deg,rgba(255,255,255,.19),rgba(255,255,255,.055) 42%,rgba(160,180,220,.09))!important;box-shadow:0 35px 100px rgba(0,0,0,.52),inset 0 1px 0 rgba(255,255,255,.42),inset 0 -1px 0 rgba(255,255,255,.10)!important;backdrop-filter:blur(32px) saturate(180%)!important;-webkit-backdrop-filter:blur(32px) saturate(180%)!important}
   .squish-reward-card:before{content:'';position:absolute;inset:0;z-index:2;pointer-events:none;border-radius:inherit;background:linear-gradient(125deg,rgba(255,255,255,.22),transparent 24%,transparent 72%,rgba(255,255,255,.10));box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
   .squish-reward-caption{position:relative;z-index:3;flex:0 0 auto;align-self:center;margin:calc(env(safe-area-inset-top) + 18px) 70px 12px;padding:11px 20px;border:1px solid rgba(255,255,255,.28);border-radius:999px;background:linear-gradient(135deg,rgba(255,255,255,.24),rgba(255,255,255,.08));box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 8px 26px rgba(0,0,0,.12);backdrop-filter:blur(24px) saturate(190%);-webkit-backdrop-filter:blur(24px) saturate(190%);text-align:center;color:#fff;font:700 10px/1.2 -apple-system,BlinkMacSystemFont,'SF Pro Display',sans-serif;letter-spacing:.22em;text-shadow:0 1px 10px rgba(0,0,0,.3)}
   .squish-reward-image{position:relative;z-index:1;display:block;width:100%;height:0;min-height:0;flex:1 1 auto;object-fit:contain;object-position:center;border-radius:0;background:rgba(0,0,0,.08);image-rendering:auto;-webkit-transform:translateZ(0);transform:translateZ(0)}
   .squish-reward-footer{position:relative;z-index:3;flex:0 0 auto;align-self:center;margin:12px 18px calc(env(safe-area-inset-bottom) + 16px);padding:12px 20px;border:1px solid rgba(255,255,255,.24);border-radius:999px;background:linear-gradient(135deg,rgba(255,255,255,.20),rgba(255,255,255,.07));box-shadow:inset 0 1px 0 rgba(255,255,255,.26),0 8px 24px rgba(0,0,0,.13);backdrop-filter:blur(22px) saturate(180%);-webkit-backdrop-filter:blur(22px) saturate(180%);text-align:center;color:#fff;font:500 13px/1.35 -apple-system,BlinkMacSystemFont,'SF Pro Text',sans-serif;text-shadow:0 1px 8px rgba(0,0,0,.3)}
   .squish-reward-close{position:absolute;top:calc(env(safe-area-inset-top) + 14px);right:14px;z-index:5;width:46px;height:46px;border:1px solid rgba(255,255,255,.42);border-radius:50%;background:linear-gradient(145deg,rgba(255,255,255,.28),rgba(255,255,255,.09));color:white;font:300 29px/1 -apple-system,BlinkMacSystemFont,sans-serif;box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 8px 24px rgba(0,0,0,.2);backdrop-filter:blur(26px) saturate(190%);-webkit-backdrop-filter:blur(26px) saturate(190%);cursor:pointer}
   .squish-reward-close:active{transform:scale(.94);background:rgba(255,255,255,.32)}
   @media(max-width:600px){.squish-reward-overlay{padding:0}.squish-reward-card{width:100vw;height:100dvh;max-width:none;max-height:none;border-radius:0;border:0}.squish-reward-caption{margin-top:calc(env(safe-area-inset-top) + 18px)}.squish-reward-close{top:calc(env(safe-area-inset-top) + 12px);right:14px}}
  `;
  document.head.appendChild(modalStyle);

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