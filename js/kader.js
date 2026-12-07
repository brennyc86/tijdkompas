// Tijdkompas — niet in een frame van een andere site draaien (tegen "clickjacking": iemand legt Tijdkompas onzichtbaar over
// zijn eigen pagina en laat je zo op bijv. "Koppelen" of "Delen" klikken). GitHub Pages kan geen X-Frame-Options/frame-ancestors
// meesturen (en frame-ancestors werkt niet in een <meta>), dus controleren we het hier, als allereerste module van app.js.
// Geen inlogstap heeft index.html in een frame nodig: Google/Firebase/Microsoft gebruiken hun eigen vensters en frames, en de
// stille Microsoft-vernieuwing laadt auth.html (zonder scripts). We leiden top.location niet zelf om (browsers blokkeren dat
// zonder klik); je krijgt alleen een link om Tijdkompas in een eigen venster te openen.
export const inFrame = (() => { try { return window.top !== window.self; } catch { return true; } })();
if (inFrame) {
  const p = document.createElement("p"), a = document.createElement("a");
  a.href = location.href; a.target = "_top"; a.textContent = "Open Tijdkompas in een eigen venster";
  p.append("Tijdkompas opent alleen in een eigen venster. ", a);
  p.style.cssText = "font:16px system-ui,sans-serif;padding:24px;text-align:center";
  document.body.replaceChildren(p);
  throw new Error("Tijdkompas in een frame geweigerd");
}
