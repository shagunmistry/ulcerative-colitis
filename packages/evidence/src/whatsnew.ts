/**
 * Hand-curated monthly digest of notable ulcerative colitis papers.
 *
 * Each month is assembled from the shortlist produced by
 * `pnpm fetch:whats-new` (packages/evidence/data/whats-new.json). Items are
 * picked by hand — landmark trials, big reviews, guideline work — and every
 * takeaway is a plain-language sentence traceable to the cited paper.
 */
export interface DigestItem {
  /** the paper's own title */
  title: string;
  /** one or two plain-language sentences, ≤22 words each */
  takeaway: string;
  /** must exist in SOURCES */
  sourceId: string;
  /** PubMed id, when the source is a paper (matches the source's PMID) */
  pmid?: string;
}

export interface Digest {
  id: string;
  /** ISO month, YYYY-MM */
  month: string;
  items: DigestItem[];
}

export const DIGEST: Digest[] = [
  {
    id: "december-2026",
    month: "2026-12",
    items: [
      {
        title:
          "Efficacy and safety of subcutaneous guselkumab induction and maintenance therapy through 1 year in moderately to severely active ulcerative colitis: phase 3 ASTRO study results",
        takeaway:
          "Subcutaneous guselkumab kept working through one year in a phase 3 trial of moderate-to-severe ulcerative colitis. The one-year results were exploratory.",
        sourceId: "whatsnew-astro-guselkumab",
        pmid: "43138782",
      },
      {
        title:
          "Evidence for treatment targets in ulcerative colitis: a systematic review and evidence map informing STRIDE-III",
        takeaway:
          "A review feeding the next treat-to-target guideline found faecal calprotectin the best-supported non-invasive marker of inflammation in ulcerative colitis.",
        sourceId: "whatsnew-stride3-map",
        pmid: "43198565",
      },
      {
        title:
          "Proactive Fecal Calprotectin Home Monitoring in Ulcerative Colitis: Results of a Prospective Randomized Controlled Trial",
        takeaway:
          "Home stool calprotectin testing every two months did not prevent symptomatic flares in a 611-patient randomized trial. Escalation was left to physicians, not a protocol.",
        sourceId: "whatsnew-fc-home-monitoring",
        pmid: "42336164",
      },
      {
        title:
          "Meta-Analysis: Bayesian Treatment-Level Association Between Faecal Calprotectin Target Attainment and Endoscopic Outcomes in Ulcerative Colitis",
        takeaway:
          "Across randomized trial arms, treatments that normalised faecal calprotectin also tended to produce better endoscopic outcomes, supporting it as a surrogate marker.",
        sourceId: "whatsnew-fc-surrogate",
        pmid: "43161252",
      },
      {
        title:
          "Combined Upadacitinib and Vedolizumab as 8-Week Induction Therapy for Moderate-to-Severe Ulcerative Colitis: A Multicenter, Randomized Controlled Trial",
        takeaway:
          "An open-label trial found that adding upadacitinib to vedolizumab for eight weeks raised endoscopic remission versus vedolizumab alone. It was small and stopped early, so caution is warranted.",
        sourceId: "whatsnew-combo-upa-vedo",
        pmid: "42173298",
      },
      {
        title:
          "The Efficacy and Safety of Etrasimod in Mildly to Moderately Active Ulcerative Colitis: Results From the Phase II GLADIATOR Trial",
        takeaway:
          "Etrasimod is already approved for moderate-to-severe disease; this phase 2 trial tested it in milder ulcerative colitis.",
        sourceId: "whatsnew-gladiator-etrasimod",
        pmid: "42248437",
      },
      {
        title:
          "Comparative efficacy of advanced therapies in biological-exposed ulcerative colitis - a network meta-analysis of randomized trials",
        takeaway:
          "A network meta-analysis ranked advanced therapies for ulcerative colitis after biologic failure. The authors caution that comparative evidence in this group remains limited.",
        sourceId: "whatsnew-nma-bio-exposed",
        pmid: "42429193",
      },
      {
        title:
          "Infectious Complications of Advanced Therapies in Crohn's Disease and Ulcerative Colitis: Risk Assessment and Mitigation Strategies",
        takeaway:
          "A review stresses screening for latent tuberculosis and hepatitis B, plus vaccination, before and during advanced therapies.",
        sourceId: "whatsnew-infection-review",
        pmid: "43154926",
      },
    ],
  },
];

/** The newest digest month. */
export function latestDigest(): Digest {
  return [...DIGEST].sort((a, b) => b.month.localeCompare(a.month))[0];
}

export const digestHref = (d: Digest) => `/research/whats-new#${d.month}`;
