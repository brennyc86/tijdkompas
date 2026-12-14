// Tijdkompas — nagebootste OneDrive (Microsoft Graph, de app-map Apps › Tijdkompas = me/drive/special/approot) en MSAL, voor de
// tests (v222: OneDrive gelijk aan Google Drive). Geen echte diensten.
//   inhoud: Map pad → string | Uint8Array, bijv. "tijdkompas-kopie.json" of "Bestanden/b123/foto.jpg" (mappen volgen uit de paden)
//   Ondersteund: PUT …approot:/<pad>:/content, POST …:/createUploadSession (+ delen naar uploadUrl), GET …approot:/<pad> (met
//   @microsoft.graph.downloadUrl, eTag), GET …:/children, GET …approot/children (v225), GET/PATCH(naam)/DELETE items/<id>; DELETE = naar de prullenbak.
//   v230: stand.weiger = { status, code, message } → elke schrijfactie (PUT/POST/PATCH/DELETE) krijgt die Graph-fout (zoals een werkaccount
//   waar de beheerder de app-map niet toestaat); stand.aangemaakt = de app-map bestaat pas na de eerste schrijfactie (webUrl, children).
import { pathToFileURL } from "url";

export function nepOneDrive({ inhoud = new Map(), token = "ms-tok" } = {}) {
  const ids = new Map(), paden = new Map(), sessies = new Map(), prullenbak = [], log = [], stand = { kapot: false, t: 0, weiger: null, aangemaakt: inhoud.size > 0 };
  let nr = 0;
  const idVan = (p) => { if (!ids.has(p)) { const id = "OD" + String(++nr).padStart(4, "0"); ids.set(p, id); paden.set(id, p); } return ids.get(p); };
  const ouder = (p) => p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : "";
  const isMap = (p) => p === "" || [...inhoud.keys()].some(k => k.startsWith(p + "/"));
  const bytes = (x) => x instanceof Uint8Array ? x : new TextEncoder().encode(String(x ?? ""));
  const etag = (p) => { const b = bytes(inhoud.get(p)); let h = 7; for (const c of b) h = (h * 31 + c) >>> 0; return `"{${h}},${b.length}"`; };
  const kinderen = (p) => {
    const pre = p ? p + "/" : "", uit = new Set();
    for (const k of inhoud.keys()) if (k.startsWith(pre)) uit.add(pre + k.slice(pre.length).split("/")[0]);
    return [...uit];
  };
  const item = (p) => {
    const naam = p.split("/").pop() || "approot", basis = { id: idVan(p), name: naam, parentReference: { id: idVan(ouder(p)), path: "/drive/special/approot:/" + ouder(p) } };
    if (!inhoud.has(p)) return { ...basis, folder: { childCount: kinderen(p).length }, webUrl: `https://onedrive.live.com/?id=${idVan(p)}` };
    return { ...basis, size: bytes(inhoud.get(p)).length, eTag: etag(p), lastModifiedDateTime: new Date().toISOString(), file: {},
      webUrl: `https://onedrive.live.com/?id=${idVan(p)}`, "@microsoft.graph.downloadUrl": `https://dl.onedrive.nep/${idVan(p)}` };
  };
  const antw = (x, status = 200) => new Response(x instanceof Uint8Array ? x : typeof x === "string" ? x : JSON.stringify(x), { status });
  const lijf = async (b) => b instanceof Uint8Array ? b : typeof b === "string" ? b : new Uint8Array(await new Response(b).arrayBuffer());
  const ontleed = (rest) => {   // ":/Bestanden/b1/foto.jpg:/content" → { pad, actie }
    const s = rest.replace(/^:\//, ""), i = s.indexOf(":/");
    const ruw = i >= 0 ? s.slice(0, i) : s.replace(/:$/, ""), actie = i >= 0 ? s.slice(i + 2) : "";
    return { pad: ruw.split("/").map(decodeURIComponent).join("/"), actie };
  };
  async function fetchDeel(url, o = {}) {
    const u = new URL(String(url)), m = (o.method || "GET").toUpperCase();
    if (u.host === "dl.onedrive.nep") { const p = paden.get(u.pathname.slice(1)); return p !== undefined && inhoud.has(p) ? antw(bytes(inhoud.get(p))) : antw("weg", 404); }
    if (u.host === "upload.onedrive.nep") {
      const s = sessies.get(u.pathname); if (!s) return antw({}, 404);
      const [, a, b, tot] = /bytes (\d+)-(\d+)\/(\d+)/.exec(o.headers["Content-Range"]).map(Number);
      s.delen.push([a, bytes(await lijf(o.body))]);
      if (b + 1 < tot) return antw({ nextExpectedRanges: [`${b + 1}-`] }, 202);
      const alles = new Uint8Array(tot); for (const [p, d] of s.delen) alles.set(d, p);
      inhoud.set(s.pad, alles); return antw(item(s.pad), 201);
    }
    if (u.host !== "graph.microsoft.com") return null;
    if (o.headers?.Authorization !== "Bearer " + token) return antw({ error: { code: "InvalidAuthenticationToken" } }, 401);
    log.push(`${m} ${decodeURIComponent(u.pathname)}`);
    if (stand.kapot) return antw({ error: { code: "serviceNotAvailable" } }, 503);
    if (stand.weiger && m !== "GET") return antw({ error: { code: stand.weiger.code || "accessDenied", message: stand.weiger.message || "Access denied" } }, stand.weiger.status || 403);
    if (m !== "GET") stand.aangemaakt = true;
    const AR = "/v1.0/me/drive/special/approot", IT = "/v1.0/me/drive/items/";
    if (u.pathname === AR + "/children" && m === "GET") return antw({ value: kinderen("").map(item) });   // v225: wat er in de app-map staat
    if (u.pathname.startsWith(AR)) {
      const { pad, actie } = ontleed(u.pathname.slice(AR.length));
      if (m === "PUT" && actie === "content") { inhoud.set(pad, await lijf(o.body)); return antw(item(pad), 201); }
      if (m === "POST" && actie === "createUploadSession") { const plek = "/s" + ++nr; sessies.set(plek, { pad, delen: [] }); return antw({ uploadUrl: "https://upload.onedrive.nep" + plek }); }
      if (m === "GET" && actie === "children") return isMap(pad) ? antw({ value: kinderen(pad).map(item) }) : antw({ error: { code: "itemNotFound" } }, 404);
      if (m === "GET" && !actie) return inhoud.has(pad) || isMap(pad) ? antw(item(pad)) : antw({ error: { code: "itemNotFound" } }, 404);
      return antw({ error: "niet nagebootst: " + m + " " + u.pathname }, 400);
    }
    if (u.pathname.startsWith(IT)) {
      const [ruwId, sub = ""] = u.pathname.slice(IT.length).split("/"), id = decodeURIComponent(ruwId), p = paden.get(id);
      if (p === undefined || (!inhoud.has(p) && !isMap(p))) return antw({ error: { code: "itemNotFound" } }, 404);
      if (m === "PUT" && sub === "content") { inhoud.set(p, await lijf(o.body)); return antw(item(p)); }
      if (m === "POST" && sub === "createUploadSession") { const plek = "/s" + ++nr; sessies.set(plek, { pad: p, delen: [] }); return antw({ uploadUrl: "https://upload.onedrive.nep" + plek }); }
      if (m === "GET") return antw(item(p));
      if (m === "DELETE") {   // OneDrive: naar de prullenbak
        for (const k of [...inhoud.keys()]) if (k === p || k.startsWith(p + "/")) { prullenbak.push([k, inhoud.get(k)]); inhoud.delete(k); }
        return new Response(null, { status: 204 });
      }
      if (m === "PATCH") {
        const b = JSON.parse(o.body || "{}");
        if (!b.name) return antw({ error: "alleen hernoemen nagebootst" }, 400);
        const nieuw = (ouder(p) ? ouder(p) + "/" : "") + b.name;
        if (inhoud.has(nieuw) || isMap(nieuw)) return antw({ error: { code: "nameAlreadyExists" } }, 409);
        // verplaatsen houdt de id's (zoals OneDrive): de map en alles erin
        for (const k of [...inhoud.keys()]) if (k === p || k.startsWith(p + "/")) { const nk = nieuw + k.slice(p.length); inhoud.set(nk, inhoud.get(k)); inhoud.delete(k); }
        for (const [k, i] of [...ids]) if (k === p || k.startsWith(p + "/")) { const nk = nieuw + k.slice(p.length); ids.delete(k); ids.set(nk, i); paden.set(i, nk); }
        return antw(item(nieuw));
      }
    }
    return antw({ error: "niet nagebootst: " + m + " " + u.pathname }, 400);
  }
  return { inhoud, fetchDeel, prullenbak, log, stand, idVan };
}

/** MSAL in node: het script geldt als geladen en geeft altijd dezelfde toegangssleutel (zoals acquireTokenSilent) */
export function nepMsal(ROOT, { username = "ik@werk.nl", token = "ms-tok" } = {}) {
  const src = pathToFileURL(ROOT + "/js/vendor/msal-browser-3.28.1.min.js").href;
  globalThis.document.scripts = [{ src, dataset: { geladen: "1" } }];
  globalThis.msal = { PublicClientApplication: class {
    async initialize() {}
    getAccountByHomeId(h) { return h ? { homeAccountId: h, username } : null; }
    async acquireTokenSilent() { return { accessToken: token }; }
    async ssoSilent() { return { account: { homeAccountId: "h1", username }, accessToken: token }; }
    async loginPopup() { return { account: { homeAccountId: "h1", username }, accessToken: token }; }
    async clearCache() {}
  } };
}
