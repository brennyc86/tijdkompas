// Tijdkompas — hulp voor de browsertests (v182): de app start zoals bij iemand die hier ingelogd was en alles toestond.
// Sinds v182 krijgt wie niet is ingelogd de welkomstpagina, en wordt niets optioneels bewaard zonder keuze (cookies en opslag).
// De browsertests zetten hun gegevens in tijdkompas_v1 zonder echt in te loggen (Firebase wordt daar niet geladen); met
// tk_account en een keuze 'alles toestaan' blijft de planning in beeld en wordt hij bewaard, net als vóór v182.
import { ITEMS } from "../js/toestemming.js";

const ALLES = ITEMS.filter(i => i.groep !== "nodig").map(i => i.id);
export async function alsIngelogdeBrowser(ctx) {
  await ctx.addInitScript((aan) => {
    try {
      if (!localStorage.getItem("tk_toestemming")) localStorage.setItem("tk_toestemming", JSON.stringify({ v: 1, t: new Date().toISOString(), aan }));
      localStorage.setItem("tk_account", "1");
    } catch {}
  }, ALLES);
}
