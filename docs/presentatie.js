// Tijdkompas — eenvoudige presentatiespeler voor de docs (v4, 9 dec 2026). Geen externe scripts.
// Dia's: <section class="dia"> van 1920×1080, geschaald naar het venster (zwarte randen waar nodig).
// Toetsen: → ↓ spatie PageDown Enter = volgende · ← ↑ PageUp Backspace = vorige · Home/End · F = schermvullend ·
// O of Esc = overzicht van alle dia's · klik rechts = verder, klik links = terug · vegen op een telefoon. Printen = één dia per pagina.
(() => {
  const podium = document.querySelector(".podium");
  const dias = [...podium.querySelectorAll("section.dia")];
  const hullen = dias.map((d, k) => { const h = document.createElement("div"); h.className = "hul"; h.dataset.nr = k + 1; d.before(h); h.append(d); return h; });
  dias.forEach((d, k) => { const n = d.querySelector(".nr"); if (n) n.textContent = `${k + 1} / ${dias.length}`; });
  const teller = document.querySelector(".teller"), balk = document.querySelector(".voortgang i");
  let i = 0, overzicht = false;

  const schaal = () => {
    const s = Math.min(innerWidth / 1920, innerHeight / 1080);
    document.documentElement.style.setProperty("--s", s);
  };
  function toon(n, hash = true) {
    i = Math.max(0, Math.min(dias.length - 1, n));
    hullen.forEach((h, k) => h.classList.toggle("actief", k === i));
    if (teller) teller.textContent = `${i + 1} / ${dias.length}`;
    if (balk) balk.style.width = `${((i + 1) / dias.length) * 100}%`;
    if (hash) history.replaceState(null, "", "#" + (i + 1));
    document.title = (dias[i].dataset.titel || dias[i].querySelector("h1,h2")?.textContent || "Tijdkompas") + " — Tijdkompas op kantoor";
  }
  function zetOverzicht(aan) {
    overzicht = aan; document.body.classList.toggle("overzicht", aan);
    if (aan) hullen[i].scrollIntoView({ block: "center" });
  }
  const scherm = () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {}); };

  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"].includes(k)) { if (overzicht && k === "Enter") zetOverzicht(false); else if (!overzicht) toon(i + 1); e.preventDefault(); }
    else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(k)) { if (!overzicht) toon(i - 1); e.preventDefault(); }
    else if (k === "Home") { toon(0); e.preventDefault(); }
    else if (k === "End") { toon(dias.length - 1); e.preventDefault(); }
    else if (k === "f" || k === "F") scherm();
    else if (k === "o" || k === "O" || k === "Escape") zetOverzicht(!overzicht);
  });
  podium.addEventListener("click", (e) => {
    if (e.target.closest("a,button,summary")) return;
    if (overzicht) { const h = e.target.closest(".hul"); if (h) { toon(+h.dataset.nr - 1); zetOverzicht(false); } return; }
    const r = podium.getBoundingClientRect();
    toon(e.clientX < r.left + r.width * 0.3 ? i - 1 : i + 1);
  });
  document.querySelectorAll("[data-knop]").forEach(b => b.addEventListener("click", (e) => {
    e.stopPropagation();
    const w = b.dataset.knop;
    if (w === "vorige") toon(i - 1); else if (w === "volgende") toon(i + 1);
    else if (w === "scherm") scherm(); else if (w === "overzicht") zetOverzicht(!overzicht);
    else if (w === "print") print();
  }));
  let x0 = null;
  podium.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  podium.addEventListener("touchend", (e) => { if (x0 == null || overzicht) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) toon(dx < 0 ? i + 1 : i - 1); });
  // knoppen en hulp alleen als de muis beweegt (niet over de dia heen tijdens het presenteren)
  let muisTimer = null;
  const muis = () => { document.body.classList.add("muis"); clearTimeout(muisTimer); muisTimer = setTimeout(() => document.body.classList.remove("muis"), 2500); };
  addEventListener("mousemove", muis); muis();
  addEventListener("resize", schaal);
  addEventListener("hashchange", () => { const n = parseInt(location.hash.slice(1), 10); if (n) toon(n - 1, false); });
  schaal();
  toon((parseInt(location.hash.slice(1), 10) || 1) - 1, false);
})();
