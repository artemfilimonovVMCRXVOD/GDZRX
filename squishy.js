(() => {
 "use strict";
 const init = () => {
  const squishy = document.getElementById("bookSquishy");
  if (!squishy || squishy.dataset.squishReady === "1") return;
  squishy.dataset.squishReady = "1";
  let releaseTimer = null;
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
  squishy.addEventListener("pointerdown", press);
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(type => squishy.addEventListener(type, release));
  squishy.addEventListener("pointerleave", release);
  squishy.addEventListener("click", () => {
   document.dispatchEvent(new CustomEvent("gdzrx:squish-tap"));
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