// Tijdkompas — versleutelde brievenbus voor de AI-link (v196, schil-fase 4). Dezelfde rekenregels als in het doorgeefluik
// (worker/agenda-doorgeef.js, "Versleutelde brievenbus"); tests/bus.mjs controleert dat ze elkaar begrijpen.
//   id      = SHA-256("tijdkompas-bus-id|" + sleutel), base64url zonder '=' (43 tekens): het document in Firestore (aibus/<id>)
//   sleutel = SHA-256("tijdkompas-bus-sleutel|" + sleutel) als AES-GCM-256-sleutel
//   blob    = "b1." + base64(iv(12) + AES-GCM(gzip(tekst)))
// Alleen wie de AI-link heeft (de eigenaar en de agent) kan de inhoud lezen; Firestore en Cloudflare zien alleen onleesbare gegevens.
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = (u8) => { let t = ""; for (let i = 0; i < u8.length; i += 0x8000) t += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(t); };
const sha = async (t) => new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(t)));
const aesSleutel = async (s) => crypto.subtle.importKey("raw", await sha("tijdkompas-bus-sleutel|" + s), "AES-GCM", false, ["encrypt", "decrypt"]);
const pers = async (u8, uit) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(uit ? new DecompressionStream("gzip") : new CompressionStream("gzip"))).arrayBuffer());

export const busId = async (sleutel) => b64(await sha("tijdkompas-bus-id|" + sleutel)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export async function versleutel(sleutel, tekst) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesSleutel(sleutel), await pers(enc.encode(tekst))));
  const u = new Uint8Array(12 + ct.length); u.set(iv); u.set(ct, 12);
  return "b1." + b64(u);
}
export async function ontsleutel(sleutel, blob) {
  if (!/^b1\.[A-Za-z0-9+/=]+$/.test(String(blob || ""))) throw new Error("onbekend formaat");
  const u = Uint8Array.from(atob(blob.slice(3)), c => c.charCodeAt(0));
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: u.subarray(0, 12) }, await aesSleutel(sleutel), u.subarray(12));
  return dec.decode(await pers(new Uint8Array(pt), true));
}
