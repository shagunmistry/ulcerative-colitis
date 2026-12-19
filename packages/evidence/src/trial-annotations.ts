// Mechanism annotations over the active UC trials snapshot.
// Editorial fact, guarded by test/trial-annotations.test.ts: every nctId below
// was located in data/trials.json by title search and hand-classified by drug
// mechanism. `pipeline: true` means no medicine in that class is yet an
// approved ulcerative colitis therapy — those entries carry a caveat.
import { activeTrials, Trial } from "./trials";

export type Mechanism =
  | "tl1a"
  | "il23"
  | "il1223"
  | "integrin"
  | "jak"
  | "tyk2"
  | "sip"
  | "tnf"
  | "microbiome"
  | "small-molecule-other"
  | "unclassified";

export interface MechanismMeta {
  id: Mechanism;
  label: string;
  pipeline: boolean;
  caveat?: string;
  /** topic id (see src/topics.ts) this mechanism page can link out to */
  topicAnchor?: string;
}

const PIPELINE_CAVEAT =
  "No medicine in this class is approved for ulcerative colitis yet — these are experimental trials.";

export const MECHANISMS: MechanismMeta[] = [
  {
    id: "tl1a",
    label: "TL1A inhibitors",
    pipeline: true,
    caveat: PIPELINE_CAVEAT,
    topicAnchor: "immune",
  },
  { id: "il23", label: "IL-23 inhibitors", pipeline: false, topicAnchor: "immune" },
  { id: "il1223", label: "IL-12/23 inhibitors", pipeline: false, topicAnchor: "cytokine" },
  { id: "integrin", label: "Anti-trafficking (integrin blockers)", pipeline: false, topicAnchor: "trafficking" },
  { id: "jak", label: "JAK inhibitors", pipeline: false, topicAnchor: "cytokine" },
  {
    id: "tyk2",
    label: "TYK2 inhibitors",
    pipeline: true,
    caveat: PIPELINE_CAVEAT,
    topicAnchor: "cytokine",
  },
  { id: "sip", label: "S1P modulators", pipeline: false, topicAnchor: "trafficking" },
  { id: "tnf", label: "Anti-TNF", pipeline: false, topicAnchor: "cytokine" },
  {
    id: "microbiome",
    label: "Microbiome therapies (FMT, live biotherapeutics)",
    pipeline: true,
    caveat: PIPELINE_CAVEAT,
    topicAnchor: "fmt",
  },
  {
    id: "small-molecule-other",
    label: "Other oral small molecules",
    pipeline: true,
    caveat: PIPELINE_CAVEAT,
  },
  { id: "unclassified", label: "Not classified by mechanism", pipeline: false },
];

export interface Annotation {
  nctId: string;
  mechanism: Mechanism;
  note?: string;
}

// Hand-curated from the committed snapshot (fetchedOn 2026-12-19) by searching
// trial titles for the named programs. Phase 2/3/4 interventional-looking UC
// programs only; healthy-volunteer, purely observational and retrospective
// studies were left unclassified on purpose.
export const ANNOTATIONS: Annotation[] = [
  // TL1A (tulisokibart, duvakitug) — pipeline
  { nctId: "NCT06052059", mechanism: "tl1a", note: "Tulisokibart (MK-7240), anti-TL1A" },
  { nctId: "NCT06651281", mechanism: "tl1a", note: "Tulisokibart long-term extension" },
  { nctId: "NCT07184996", mechanism: "tl1a", note: "Duvakitug induction, anti-TL1A" },
  { nctId: "NCT07185009", mechanism: "tl1a", note: "Duvakitug maintenance, anti-TL1A" },

  // IL-23 p19 (guselkumab, risankizumab, mirikizumab)
  { nctId: "NCT04033445", mechanism: "il23", note: "Guselkumab (QUASAR induction)" },
  { nctId: "NCT05528510", mechanism: "il23", note: "Guselkumab maintenance" },
  { nctId: "NCT03398135", mechanism: "il23", note: "Risankizumab efficacy and safety study" },
  { nctId: "NCT06880744", mechanism: "il23", note: "Risankizumab disease-activity study" },
  { nctId: "NCT03519945", mechanism: "il23", note: "Mirikizumab long-term extension (LUCENT)" },
  { nctId: "NCT06937086", mechanism: "il23", note: "Mirikizumab co-administered with tirzepatide" },

  // IL-12/23 (ustekinumab)
  { nctId: "NCT05092269", mechanism: "il1223", note: "Ustekinumab pediatric long-term extension" },
  { nctId: "NCT06453317", mechanism: "il1223", note: "Ustekinumab vs infliximab, alone and combined" },

  // Integrin anti-trafficking (vedolizumab)
  { nctId: "NCT03221036", mechanism: "integrin", note: "Vedolizumab IV, Chinese participants" },
  { nctId: "NCT04738942", mechanism: "integrin", note: "Vedolizumab IV q4w, Japanese participants" },
  { nctId: "NCT05442567", mechanism: "integrin", note: "Vedolizumab in children with UC" },
  { nctId: "NCT06614387", mechanism: "integrin", note: "Vedolizumab vs infliximab, pediatric UC" },

  // JAK (upadacitinib, tofacitinib, filgotinib)
  { nctId: "NCT03006068", mechanism: "jak", note: "Upadacitinib long-term extension" },
  { nctId: "NCT05782907", mechanism: "jak", note: "Upadacitinib pediatric" },
  { nctId: "NCT04624230", mechanism: "jak", note: "Tofacitinib pediatric" },
  { nctId: "NCT06865417", mechanism: "jak", note: "Filgotinib in children and teenagers" },
  { nctId: "NCT07297069", mechanism: "jak", note: "Infliximab + tofacitinib for acute severe UC (CINTO)" },

  // TYK2 (TAK-279) — pipeline
  { nctId: "NCT06254950", mechanism: "tyk2", note: "TAK-279, oral TYK2 inhibitor" },
  { nctId: "NCT06764615", mechanism: "tyk2", note: "TAK-279 continuation study" },

  // S1P (ozanimod, etrasimod, ponesimod)
  { nctId: "NCT05076175", mechanism: "sip", note: "Ozanimod pediatric" },
  { nctId: "NCT05287126", mechanism: "sip", note: "Etrasimod in adolescents" },
  { nctId: "NCT07782242", mechanism: "sip", note: "Etrasimod vs mesalazine, Chinese adults" },
  { nctId: "NCT07686081", mechanism: "sip", note: "Ponesimod, oral S1P1 modulator" },

  // Anti-TNF (adalimumab-era programs still recruiting)
  { nctId: "NCT04183608", mechanism: "tnf", note: "Adalimumab, treat-to-target vs standard of care" },

  // Microbiome (FMT, live biotherapeutics) — pipeline
  { nctId: "NCT03483246", mechanism: "microbiome", note: "Fecal microbiota transplantation" },
  { nctId: "NCT07154784", mechanism: "microbiome", note: "FMT long-term efficacy and safety" },
  { nctId: "NCT04373473", mechanism: "microbiome", note: "Lyophilized oral FMT" },
  { nctId: "NCT06725017", mechanism: "microbiome", note: "Live SK08 bacterial powder" },
  { nctId: "NCT07913347", mechanism: "microbiome", note: "MGT-006 microbiome consortium (ROOT)" },

  // Other oral small molecules — pipeline
  { nctId: "NCT07665294", mechanism: "small-molecule-other", note: "CurQD curcumin + vedolizumab; botanical, not an approved UC therapy" },
];

/** Group every active trial under its annotated mechanism (plus the unclassified remainder). */
export function byMechanism(): { cls: Mechanism; trials: Trial[] }[] {
  const byId = new Map(ANNOTATIONS.map((a) => [a.nctId, a.mechanism]));
  const groups = new Map<Mechanism, Trial[]>(MECHANISMS.map((m) => [m.id, []]));
  for (const t of activeTrials()) {
    groups.get(byId.get(t.nctId) ?? "unclassified")!.push(t);
  }
  return MECHANISMS.map((m) => ({ cls: m.id, trials: groups.get(m.id)! }));
}

/** Anchor for this mechanism's section on the research trials page. */
export function mechanismHref(m: Mechanism): string {
  return `/research/trials#${m}`;
}
