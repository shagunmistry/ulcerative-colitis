// Maps pipeline (not-yet-approved) trial mechanism classes to the closest
// therapy the SIMULATOR can draw, so the trials hub and the simulator can
// cross-link. Lives in the web app on purpose: @uc/evidence must not depend on
// @uc/sim, so the Mechanism -> TherapyId mapping is wiring, not evidence.
import { MECHANISMS, mechanismHref, type Mechanism } from "@uc/evidence";
import type { TherapyId } from "@uc/sim";

export interface PipelineLink {
  mechanism: Mechanism;
  therapy: TherapyId;
  /** Short chip label on the simulator panel. */
  label: string;
  /** Why this sim therapy stands in for the pipeline class. Shown as tooltip/aria. */
  note: string;
  href: string;
}

const STAND_IN = "The simulator's stand-in is illustrative, not the real mechanism";

// Every entry below is an ILLUSTRATIVE NEIGHBOUR, not the same mechanism:
//  - microbiome -> microbial: the simulator's microbiome-directed therapy
//    (probiotics/FMT family) is the closest modelled relative of live
//    biotherapeutics and FMT trials — same class in spirit, still unapproved.
//  - tl1a -> cytokine: TL1A inhibitors block an immune signal in the TNF/TNFR
//    superfamily; the simulator has no TL1A node, so the cytokine signal
//    blocker class is used as an illustrative neighbour. NOT the same mechanism.
//  - tyk2 -> cytokine: TYK2 is a JAK-family kinase relaying cytokine signals;
//    the cytokine class is a reasonable illustrative stand-in, but TYK2's
//    selective intracellular action is not the same as antibody blockade.
// Pipeline mechanisms with no sensible simulator counterpart (e.g.
// "small-molecule-other") are deliberately omitted.
const RAW_LINKS: Omit<PipelineLink, "href">[] = [
  {
    mechanism: "microbiome",
    therapy: "microbial",
    label: "Microbiome therapies (pipeline)",
    note: `${STAND_IN}: this stands in for live biotherapeutics and FMT trials. Illustrative only.`,
  },
  {
    mechanism: "tl1a",
    therapy: "cytokine",
    label: "TL1A inhibitors (pipeline)",
    note: `${STAND_IN}: TL1A inhibitors are modelled here as a cytokine signal blocker. Illustrative neighbour, not the same mechanism.`,
  },
  {
    mechanism: "tyk2",
    therapy: "cytokine",
    label: "TYK2 inhibitors (pipeline)",
    note: `${STAND_IN}: TYK2 relays cytokine signals, so the cytokine class stands in. Illustrative neighbour, not the same mechanism.`,
  },
];

// Guarded by test/research-links.test.ts: only pipeline mechanisms are mapped.
export const PIPELINE_LINKS: PipelineLink[] = RAW_LINKS.filter((l) =>
  MECHANISMS.some((m) => m.id === l.mechanism && m.pipeline),
).map((l) => ({ ...l, href: mechanismHref(l.mechanism) }));
