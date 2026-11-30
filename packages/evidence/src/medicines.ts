/**
 * Facts shown side by side on /treatments/compare. Trial percentages are checked against
 * PubMed abstracts by verify-evidence. Label text and prices were read on 2026-11-30 and
 * need a manual check when the label or the quarterly Medicare file changes.
 */

/** Earlier anti-TNF treatment, such as infliximab. "failed" means it did not work, stopped working or caused problems. */
export type History = "all" | "naive" | "failed";

export interface HistoryResult {
  history: History;
  measure: "Clinical response" | "Clinical remission";
  week: number;
  drugPercent: number;
  placeboPercent: number;
  /** exact strings expected in the abstract, drug arm then placebo arm */
  quoted: [string, string];
  /** which patients the percentages count */
  counted: string;
  sourceId: string;
}

export interface Price {
  product: string;
  /** milligrams in one billing unit */
  unitMg: number;
  /** Medicare payment limit for one billing unit, in US dollars */
  limit: number;
}

export interface MedicineProfile {
  id: string;
  name: string;
  brand: string;
  given: string;
  results: HistoryResult[];
  /** shown when there is no result for the reader's treatment history */
  historyGap: string;
  sideEffects: {
    /** the label's boxed warning, its strongest kind; null when it has none */
    boxed: string | null;
    warnings: string[];
    rates: { label: string; drug: string; placebo: string }[];
    rateNote: string;
    sourceId: string;
  };
  cost: {
    /** the first price is the brand named above */
    prices: Price[];
    exampleMg: number;
    exampleNote: string;
    sourceId: string;
  };
  assistance: { note: string; sourceId: string };
}

const result = (
  history: History,
  measure: HistoryResult["measure"],
  week: number,
  quoted: [string, string],
  counted: string,
  sourceId: string,
): HistoryResult => ({
  history,
  measure,
  week,
  quoted,
  drugPercent: parseFloat(quoted[0]),
  placeboPercent: parseFloat(quoted[1]),
  counted,
  sourceId,
});

const EVERYONE = "Everyone randomly assigned at the start";
const RESPONDERS = "Only people who had responded by week 6";
const SWITCHED = "The placebo group had the medicine first, then switched to placebo";

export const MEDICINE_PROFILES: MedicineProfile[] = [
  {
    id: "vedolizumab",
    name: "Vedolizumab",
    brand: "Entyvio",
    given: "Drip into a vein at weeks 0 and 2, then either a drip or an injection under the skin from week 6.",
    results: [
      result("all", "Clinical response", 6, ["47.1%", "25.5%"], EVERYONE, "gemini-vedolizumab"),
      result("all", "Clinical remission", 52, ["41.8%", "15.9%"], `${RESPONDERS}; drip every 8 weeks. ${SWITCHED}`, "gemini-vedolizumab"),
      result("naive", "Clinical response", 6, ["53.1%", "26.3%"], "People who had never had an anti-TNF medicine; analysed after the trial", "gemini-history"),
      result("naive", "Clinical remission", 52, ["46.9%", "19.0%"], `${RESPONDERS}, never given an anti-TNF medicine; analysed after the trial. ${SWITCHED}`, "gemini-history"),
      result("failed", "Clinical response", 6, ["39.0%", "20.6%"], "People for whom an anti-TNF medicine had failed; analysed after the trial", "gemini-history"),
      result("failed", "Clinical remission", 52, ["36.1%", "5.3%"], `${RESPONDERS}, after an anti-TNF medicine had failed; analysed after the trial. ${SWITCHED}`, "gemini-history"),
    ],
    historyGap: "Not reported for this treatment history. The results below are for the whole trial.",
    sideEffects: {
      boxed: null,
      warnings: [
        "Reactions during or after the drip, and allergic reactions",
        "Infections, some serious",
        "PML, a rare brain infection: the label says a risk cannot be ruled out",
        "Liver injury",
        "Vaccines: check with your care team",
      ],
      rates: [
        { label: "Nasopharyngitis (cold-like illness)", drug: "13%", placebo: "7%" },
        { label: "Headache", drug: "12%", placebo: "11%" },
        { label: "Joint pain", drug: "12%", placebo: "10%" },
        { label: "Nausea", drug: "9%", placebo: "8%" },
        { label: "Fever", drug: "9%", placebo: "7%" },
        { label: "Upper respiratory tract infection", drug: "7%", placebo: "6%" },
        { label: "Fatigue", drug: "6%", placebo: "3%" },
      ],
      rateNote:
        "Drip into a vein, up to 52 weeks. The label's table includes people with Crohn's disease as well as ulcerative colitis. These are the most frequent rows, not the whole table.",
      sourceId: "label-entyvio",
    },
    cost: {
      prices: [{ product: "Entyvio drip", unitMg: 1, limit: 20.949 }],
      exampleMg: 300,
      exampleNote: "one 300 mg drip, the labelled dose. The injection pen is priced differently and is not shown",
      sourceId: "cms-part-b",
    },
    assistance: {
      note: "The maker runs a co-pay program for people with commercial insurance. Government plans such as Medicare and Medicaid are excluded from it. Terms and yearly limits apply.",
      sourceId: "help-entyvio",
    },
  },
  {
    id: "infliximab",
    name: "Infliximab",
    brand: "Remicade",
    given: "Drip into a vein at weeks 0, 2 and 6, then every 8 weeks. The dose depends on body weight.",
    results: [
      result("all", "Clinical response", 8, ["69 percent", "37 percent"], `${EVERYONE} (trial ACT 1, 5 mg per kg)`, "act-infliximab"),
      result("all", "Clinical response", 54, ["45 percent", "20 percent"], `${EVERYONE} (trial ACT 1, 5 mg per kg)`, "act-infliximab"),
    ],
    historyGap:
      "Not reported: the label describes these trials as enrolling adults whose conventional medicines had not worked, and gives no results by earlier anti-TNF use. The results below are for the whole trial.",
    sideEffects: {
      boxed:
        "Serious infections, including tuberculosis, that can lead to hospital or death. Lymphoma and other cancers, some fatal, reported in children and teenagers on this type of medicine. A rare, often deadly lymphoma (hepatosplenic T-cell lymphoma), mostly in teenage and young adult males with Crohn's disease or ulcerative colitis, almost all also taking azathioprine or 6-mercaptopurine.",
      warnings: [
        "Hepatitis B coming back",
        "Liver damage",
        "Heart failure",
        "Low blood counts",
        "Allergic and infusion reactions",
        "Nervous system problems",
        "Autoimmunity",
        "Taking it with, or switching between, other biologic medicines",
        "Live vaccines",
      ],
      rates: [
        { label: "Reaction during or just after the drip (all diseases studied)", drug: "about 20%", placebo: "10%" },
        { label: "Infection treated with antimicrobials (ulcerative colitis)", drug: "27%", placebo: "18%" },
      ],
      rateNote:
        "The label has no full side-effect table for ulcerative colitis. For infections, people on infliximab were followed longer (41 weeks on average) than people on placebo (32 weeks).",
      sourceId: "label-remicade",
    },
    cost: {
      prices: [
        { product: "Remicade", unitMg: 10, limit: 29.856 },
        { product: "Inflectra (biosimilar)", unitMg: 10, limit: 28.456 },
        { product: "Renflexis (biosimilar)", unitMg: 10, limit: 25.649 },
        { product: "Avsola (biosimilar)", unitMg: 10, limit: 34.686 },
      ],
      exampleMg: 350,
      exampleNote: "one dose of 5 mg per kg for someone weighing 70 kg (154 lb)",
      sourceId: "cms-part-b",
    },
    assistance: {
      note: "The maker runs a savings program for people with commercial or private insurance. It is not valid with Medicare, Medicaid or other government programs. Yearly limits apply. Biosimilars have their own programs.",
      sourceId: "help-remicade",
    },
  },
];

/** The results to show for a treatment history, falling back to the whole trial when there are none. */
export function resultsFor(medicine: MedicineProfile, history: History) {
  const matching = medicine.results.filter((r) => r.history === history);
  if (matching.length > 0) return { results: matching, gap: null };
  return { results: medicine.results.filter((r) => r.history === "all"), gap: medicine.historyGap };
}

export const doseCost = (price: Price, mg: number) => (mg / price.unitMg) * price.limit;
