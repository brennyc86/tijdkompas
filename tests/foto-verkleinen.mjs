// Tijdkompas — browsertest (Playwright, lokaal; niet in Actions; serveert de repo zelf via page.route) van verkleinFoto (v213):
// foto's van een telefoon gaan verkleind (hooguit 2560 px aan de lange kant, JPEG 85%) naar het doorgeefluik.
//  - grote JPEG → JPEG van 2560 px, kleiner, naam .jpg; kleine JPEG en gewone PNG blijven precies hetzelfde bestand;
//  - grote PNG blijft PNG (2560 px); de draaiing van een telefoonfoto (EXIF Orientation 6 = staand) blijft goed;
//  - HEIC die de browser niet kan lezen (Chromium) → het origineel (in Safari wordt het JPEG; dat kan hier niet getest worden);
//  - dit alles op index.html zelf, dus met de Content-Security-Policy van de app (plaatjes via data:, geen blob:).
// Draai met:  cd tests && node foto-verkleinen.mjs
import { createRequire } from "module";
import fs from "fs";
import path from "path";
const require = createRequire(import.meta.url);
const ROOT = new URL("..", import.meta.url).pathname;
const pw = require(process.env.TK_PLAYWRIGHT || "/mnt/claude-data/home-data/node-test/node_modules/playwright-core");
const chrome = process.env.TK_CHROME || "/home/claude/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell";
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json" };
const fouten = [], fout = (x) => { fouten.push(x); console.log("  ✗ " + x); }, ok = (x) => console.log("  ✓ " + x);

const browser = await pw.chromium.launch({ executablePath: chrome });
const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
await ctx.route("**/*", (r) => {
  const u = new URL(r.request().url());
  if (u.host !== "tk.test") return r.abort();
  const p = path.join(ROOT, decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) return r.fulfill({ status: 404, body: "" });
  r.fulfill({ status: 200, contentType: TYPE[path.extname(p)] || "application/octet-stream", body: fs.readFileSync(p) });
});
const app = await ctx.newPage();
const pagFout = [], cspFout = [];
app.on("pageerror", e => pagFout.push(e.message));
app.on("console", m => { if (/Content Security Policy|Refused to load/i.test(m.text())) cspFout.push(m.text()); });
await app.goto("https://tk.test/index.html"); await app.waitForTimeout(800);

const uit = await app.evaluate(async () => {
  const B = await import("/js/bestanden.js");
  const doek = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d");
    // ruis + vlakken: lijkt qua grootte op een foto (JPEG comprimeert dit slecht)
    const d = g.createImageData(w, h); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = (i * 7) % 256 ^ (Math.random() * 90); d.data[i + 1] = (i >> 9) % 256; d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0); g.fillStyle = "#c00"; g.fillRect(0, 0, w / 4, h / 4); return c; };
  const blob = (c, type, q) => new Promise(ok => c.toBlob(ok, type, q));
  const maat = (f) => new Promise((ok, mis) => { const r = new FileReader(); r.onload = () => { const i = new Image(); i.onload = () => ok([i.naturalWidth, i.naturalHeight]); i.onerror = () => mis(new Error("geen beeld")); i.src = r.result; }; r.readAsDataURL(f); });
  const res = {};
  // 1. grote telefoonfoto (4032 × 3024)
  const groot = new File([await blob(doek(4032, 3024), "image/jpeg", 0.95)], "IMG_0001.jpg", { type: "image/jpeg" });
  const g1 = await B.verkleinFoto(groot);
  res.groot = { voor: groot.size, na: g1.size, naam: g1.name, type: g1.type, maat: await maat(g1), zelfde: g1 === groot };
  // 2. kleine JPEG en 3. gewone PNG: ongemoeid
  const klein = new File([await blob(doek(800, 600), "image/jpeg", 0.8)], "klein.jpg", { type: "image/jpeg" });
  res.klein = { zelfde: (await B.verkleinFoto(klein)) === klein, grootte: klein.size };
  const png = new File([await blob(doek(1200, 800), "image/png")], "schets.png", { type: "image/png" });
  res.png = { zelfde: (await B.verkleinFoto(png)) === png };
  // 4. grote PNG: PNG van 2560 px
  const pngGroot = new File([await blob(doek(3000, 2000), "image/png")], "scherm.png", { type: "image/png" });
  const p4 = await B.verkleinFoto(pngGroot);
  res.pngGroot = { naam: p4.name, type: p4.type, maat: await maat(p4) };
  // 5. staande telefoonfoto: 3000 × 1500 opgeslagen, EXIF Orientation 6 (90° draaien) → hoort 1280 × 2560 te worden
  const ruw = new Uint8Array(await (await blob(doek(3000, 1500), "image/jpeg", 0.9)).arrayBuffer());
  const exif = new Uint8Array([0xFF, 0xE1, 0x00, 0x22, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00, 0x4D, 0x4D, 0x00, 0x2A, 0x00, 0x00, 0x00, 0x08,
    0x00, 0x01, 0x01, 0x12, 0x00, 0x03, 0x00, 0x00, 0x00, 0x01, 0x00, 0x06, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);
  const gedraaid = new File([ruw.slice(0, 2), exif, ruw.slice(2)], "IMG_0005.JPG", { type: "image/jpeg" });
  res.exif = { voor: await maat(gedraaid), na: await maat(await B.verkleinFoto(gedraaid)) };
  // 6. HEIC die deze browser niet kan lezen → origineel
  const heic = new File([new Uint8Array(3000).map((_, i) => i % 251)], "IMG_0006.HEIC", { type: "image/heic" });
  res.heic = { zelfde: (await B.verkleinFoto(heic)) === heic };
  // 7. pdf: niet aankomen
  const pdf = new File(["%PDF-1.4"], "a.pdf", { type: "application/pdf" });
  res.pdf = { zelfde: (await B.verkleinFoto(pdf)) === pdf };
  return res;
});

const { groot, klein, png, pngGroot, exif, heic, pdf } = uit;
if (groot.zelfde || groot.type !== "image/jpeg" || groot.naam !== "IMG_0001.jpg" || Math.max(...groot.maat) !== 2560 || groot.maat.join("x") !== "2560x1920" || groot.na >= groot.voor)
  fout("grote JPEG niet goed verkleind: " + JSON.stringify(groot));
else ok(`grote JPEG 4032×3024 (${(groot.voor / 1e6).toFixed(1)} MB) → ${groot.maat.join("×")} (${(groot.na / 1e6).toFixed(1)} MB), ${groot.naam}`);
if (klein.grootte > 1.5e6) fout("opzet: kleine JPEG is niet klein " + klein.grootte);
if (!klein.zelfde) fout("kleine JPEG toch veranderd"); else ok("kleine JPEG ongemoeid");
if (!png.zelfde) fout("gewone PNG toch veranderd"); else ok("PNG van 1200 px ongemoeid");
if (pngGroot.type !== "image/png" || pngGroot.naam !== "scherm.png" || pngGroot.maat.join("x") !== "2560x1707") fout("grote PNG: " + JSON.stringify(pngGroot));
else ok("grote PNG → PNG van 2560×1707");
if (exif.voor.join("x") !== "1500x3000") fout("opzet: browser draait de EXIF-foto niet (" + exif.voor + ")");
else if (exif.na.join("x") !== "1280x2560") fout("staande telefoonfoto verkeerd gedraaid na verkleinen: " + exif.na);
else ok("staande telefoonfoto (EXIF 6) blijft staand: 1280×2560");
if (!heic.zelfde) fout("HEIC die de browser niet kan lezen: niet het origineel"); else ok("onleesbare HEIC → origineel (mag ook naar het doorgeefluik)");
if (!pdf.zelfde) fout("pdf veranderd"); else ok("pdf ongemoeid");
if (cspFout.length) fout("CSP houdt iets tegen: " + cspFout[0]);
if (pagFout.length) fout("fouten op de pagina: " + pagFout.join(" | "));
await browser.close();
console.log(fouten.length ? `FOUT (${fouten.length})` : "✓ foto-verkleinen geslaagd");
process.exit(fouten.length ? 1 : 0);
