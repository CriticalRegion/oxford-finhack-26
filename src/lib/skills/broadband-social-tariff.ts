// Signpost read from Ofcom (sourceUrl) on 29 Nov 2026. Self-help: nothing goes to the council.
import type { Skill } from "@contracts/types";
import { draft, val } from "./util";

export const broadbandSocialTariff: Skill = {
  id: "broadband-social-tariff",
  version: "v1",
  title: "Cheaper broadband (social tariff)",
  sourceUrl: "https://www.ofcom.org.uk/phones-and-broadband/saving-money/social-tariffs",
  councils: "any",
  subject: "household",
  requiredFacts: ["on_universal_credit"],
  origin: "team",
  check(facts, ctx) {
    const uc = val(facts, "on_universal_credit");
    if (uc === undefined) return { status: "needs_fact", fact: "on_universal_credit", hint: "Do they receive Universal Credit?" };
    if (uc !== true)
      return { status: "does_not_apply", why: "This skill covers the Universal Credit route only. Providers also include people on Pension Credit and some other benefits, so it is still worth asking a provider." };
    return {
      status: "applies",
      why: "The resident is on Universal Credit: \"If you or someone in your household claims Universal Credit, you could switch to any of the tariffs available\".",
      action: draft(this, ctx, {
        kind: "self_help",
        title: "Cheaper broadband (do this yourself today)",
        body: "Social tariffs are cheaper broadband and phone packages for people claiming Universal Credit. Check whether your current provider offers one and ask to switch. Ofcom, the communications regulator, lists every tariff at https://www.ofcom.org.uk/phones-and-broadband/saving-money/social-tariffs. If your provider offers one, you can switch to it at any time, free of charge. The provider decides whether you can have it. Nothing about this is sent to the council.",
      }),
    };
  },
};
