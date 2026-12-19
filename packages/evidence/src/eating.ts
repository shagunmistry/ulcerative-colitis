export interface EatingRelated {
  label: string;
  href: string;
}

export interface EatingSection {
  id: string;
  title: string;
  /** everyday language, always visible */
  plain: string;
  /** always visible */
  caveat: string;
  /** detail, collapsed by default */
  science: string[];
  sourceIds: string[];
  /** cross-links to related site pages */
  related?: EatingRelated[];
}

export const EATING: EatingSection[] = [
  {
    id: "during-a-flare",
    title: "Eating during a flare",
    plain:
      "A flare can blunt your appetite and drain fluid. Try small, frequent meals, sip water through the day, and keep taking your prescribed medicine.",
    caveat:
      "If you cannot eat or drink enough, or you are losing weight quickly, contact your care team the same day. Severe flares are treated in hospital.",
    science: [
      "There is no single flare diet. Advice is to eat what you can manage, keep fluids up, and avoid long gaps without food.",
      "Lower-fibre foods may feel gentler on a very inflamed bowel for a while, but this is temporary comfort, not a treatment.",
      "A bad flare is managed with medicines, fluids and feeding support in hospital if needed. Changing food alone will not settle it.",
      "Your appetite and weight usually recover as the flare is brought under control. Keep your care team informed if they do not.",
    ],
    sourceIds: ["niddk-eating", "niddk-treatment", "nhs-uc", "ccuk-food", "bsg-2025"],
  },
  {
    id: "in-remission",
    title: "Eating in remission",
    plain:
      "In remission, most people can eat a normal, varied diet. Fibre and whole food groups are fine for many, unless a dietitian advises otherwise.",
    caveat:
      "If you cut out foods long-term, ask a dietitian to check you are not missing nutrients, such as iron after heavy flares.",
    science: [
      "Guidelines recommend a generally healthy, balanced diet rather than any special colitis diet.",
      "In one trial, a low-fat, high-fibre diet improved quality-of-life scores and inflammation markers in people with mild colitis.",
      "Blood loss during flares can leave iron low. A blood test shows whether you need a supplement.",
      "Some people find certain foods make them feel worse. A food diary can help you spot your own patterns.",
    ],
    sourceIds: ["niddk-eating", "ccuk-food", "ioibd-diet-2020", "fiber-qol-2021", "nhs-uc"],
  },
  {
    id: "evidence-supported",
    title: "Diets and supplements with some evidence",
    plain:
      "A few food-related approaches have been tested in trials. They may help symptoms for some people when added to, never instead of, your medicine.",
    caveat:
      "The evidence is small and early. None of these treats the inflammation itself, and none replaces prescribed treatment.",
    science: [
      "Curcumin, added to mesalazine, did better than placebo in two small trials.",
      "Probiotics may help induce remission, and one strain matched mesalazine at keeping it.",
      "Faecal microbiota transplantation is still experimental for colitis and offered mainly in trials.",
      "Anti-inflammatory diets have shown mixed results across small, varied trials. No consistent dietary guidance exists for this disease.",
    ],
    sourceIds: [
      "curcumin-maintenance-2006",
      "curcumin-induction-2015",
      "cochrane-probiotics-induction",
      "cochrane-probiotics-maintenance",
      "nissle-2004",
      "fmt-paramsothy",
      "aga-fmt-2024",
      "diet-meta-2026",
      "diet-sr-2023",
    ],
    related: [
      { label: "Curcumin", href: "/treatments/other#curcumin" },
      { label: "Probiotics", href: "/treatments/other#probiotics" },
      { label: "Faecal microbiota transplantation", href: "/treatments/other#fmt" },
      { label: "Anti-inflammatory diets", href: "/treatments/other#diet" },
    ],
  },
  {
    id: "myths-checked",
    title: "Myths checked",
    plain:
      "No food is known to cause ulcerative colitis. Diet does not cure it, and elimination diets are not a treatment. Be wary of anyone selling a strict diet as a cure.",
    caveat:
      "Some foods may make symptoms feel worse. That is not the same as causing the disease, and eating well does not mean treating it.",
    science: [
      "No specific food causes ulcerative colitis. Genes, the immune system and gut microbes drive the disease.",
      "Guidelines are clear that diet does not cure colitis, and no single diet works for everyone.",
      "Elimination diets are not a cure. Trials are small with mixed results, and cutting foods without advice risks malnutrition.",
      "Fibre is not forbidden. For many people in remission, higher-fibre eating is fine and part of a healthy diet.",
    ],
    sourceIds: ["niddk-symptoms", "ioibd-diet-2020", "ccuk-food", "diet-sr-2023", "bsg-2025", "fiber-qol-2021"],
  },
];

export const eatingHref = (section: EatingSection | string): string =>
  `/eating#${typeof section === "string" ? section : section.id}`;
