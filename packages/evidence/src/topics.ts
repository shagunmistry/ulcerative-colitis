import { CAUSES, COMPLEMENTARY } from "./content";

export interface Topic {
  id: string;
  group: "basics" | "cause" | "medicine" | "other" | "research";
  title: string;
  /** how firm the evidence is, or a verdict */
  badge?: string;
  /** everyday language, always visible */
  plain: string;
  /** always visible */
  caveat: string;
  /** detail, collapsed by default */
  science: string[];
  sourceIds: string[];
}

/** When to get help, as listed by the NHS. */
export const URGENT = {
  emergency: [
    "severe tummy pain",
    "bleeding from your bottom that does not stop",
    "a lot of blood, or large clots, when you poo",
    "vomiting blood or poo, or vomit that looks like coffee grounds or soil",
  ],
  urgent: [
    "very bad or bloody diarrhoea",
    "a high temperature, or feeling hot, cold or shivery",
    "a fast heartbeat",
    "being unable to poo or pass wind",
    "symptoms that worry you",
  ],
  sourceId: "nhs-uc",
};

const BASICS: Topic[] = [
  {
    id: "what-it-is",
    group: "basics",
    title: "What it is",
    plain:
      "Ulcerative colitis is a long-term disease of the large bowel. The immune system causes swelling and sores on the inner lining. It often comes and goes.",
    caveat: "It differs between people. Your own care team knows what applies to you.",
    science: [
      "It is one of the inflammatory bowel diseases, alongside Crohn's disease and microscopic colitis.",
      "Inflammation affects the inner lining of the large intestine. How much of the bowel is involved shapes which treatments are suggested.",
      "It is most likely to appear between the ages of 15 and 30, though it can start at any age.",
      "Times with symptoms are called flares. Times without are called remission, which can last weeks or years.",
    ],
    sourceIds: ["niddk-definition", "niddk-symptoms", "nhs-uc"],
  },
  {
    id: "symptoms",
    group: "basics",
    title: "Symptoms",
    plain:
      "Common signs are diarrhoea, blood in the poo, tummy cramps and a sudden need to go. Some people feel very tired. Symptoms range from mild to severe.",
    caveat: "These symptoms have other causes too. See a doctor rather than diagnosing yourself.",
    science: [
      "Other bowel symptoms include passing mucus or pus, and feeling you need to go when the bowel may be empty (tenesmus).",
      "Severe or widespread disease more often brings fatigue, fever, nausea and weight loss.",
      "It can also affect joints, skin, eyes, the liver and bile ducts, and raise the risk of blood clots.",
      "Possible complications include anaemia, weaker bones and a higher risk of bowel cancer, which is why screening colonoscopies are offered.",
      "Anti-inflammatory painkillers such as ibuprofen can make symptoms worse. Ask a doctor before taking them.",
    ],
    sourceIds: ["niddk-symptoms", "niddk-definition", "niddk-treatment", "nhs-uc"],
  },
  {
    id: "diagnosis",
    group: "basics",
    title: "How it is diagnosed",
    plain:
      "A doctor asks about your health and does tests. A camera test looks inside the bowel and takes tiny tissue samples. This confirms what is going on.",
    caveat: "No result on this website can tell you whether you have it.",
    science: [
      "Blood tests look for anaemia and signs of infection.",
      "Stool tests look for other causes, such as infections, and for signs of bowel inflammation.",
      "Colonoscopy views the whole colon and rectum. Flexible sigmoidoscopy views the rectum and lower colon.",
      "Biopsies examined under a microscope confirm the diagnosis, rule out other conditions and show how severe and widespread it is.",
      "Scans such as ultrasound, CT or X-ray are sometimes used.",
    ],
    sourceIds: ["niddk-diagnosis", "nhs-uc"],
  },
  {
    id: "treatment-goals",
    group: "basics",
    title: "What treatment aims for",
    plain:
      "Treatment aims to calm a flare and then keep the disease quiet for as long as possible. Most people need medicine long term. Some need surgery.",
    caveat: "Do not stop prescribed medicine because you feel well, without talking to your care team.",
    science: [
      "The choice of medicine depends on how severe the disease is and how much bowel is affected.",
      "Severe flares are usually treated in hospital.",
      "Surgery removes the colon and rectum. Waste then leaves through an opening on the tummy (ileostomy) or an internal pouch made from the small bowel.",
      "Surgery may be advised for cancer or precancer, dangerous complications, or disease that medicines do not control.",
    ],
    sourceIds: ["niddk-treatment", "nhs-uc"],
  },
];

const MEDICINES: Topic[] = [
  {
    id: "aminosalicylate",
    group: "medicine",
    title: "5-ASA medicines",
    plain:
      "These calm inflammation in the bowel lining. They include mesalazine and sulfasalazine. They are often used for mild or moderate disease.",
    caveat: "They are not enough for everyone, particularly in more severe disease.",
    science: [
      "In pooled trials, 71% of people taking oral 5-ASA did not reach remission, compared with 83% on placebo.",
      "For keeping remission, about 37% relapsed within six to twelve months on 5-ASA, compared with 55% on placebo.",
    ],
    sourceIds: ["cochrane-5asa-induction", "cochrane-5asa-maintenance", "niddk-treatment", "nhs-uc"],
  },
  {
    id: "corticosteroid",
    group: "medicine",
    title: "Corticosteroids (steroids)",
    plain:
      "Steroids such as prednisolone damp down the immune system. They are used to treat flares. They are usually taken for a short time only.",
    caveat: "Long-term use can cause serious side effects, including weaker bones. They are not used to maintain remission.",
    science: [
      "They are used for moderate to severe disease, and for milder disease that has not responded to 5-ASA.",
      "Symptoms that only stay controlled with continuous steroids are one reason surgery may be discussed.",
    ],
    sourceIds: ["niddk-treatment", "niddk-definition", "nhs-uc"],
  },
  {
    id: "cytokine",
    group: "medicine",
    title: "Medicines that block immune messages",
    plain:
      "These block signals that keep inflammation switched on. Some are given by drip or injection, others as tablets. They are used for moderate to severe disease.",
    caveat: "They can raise the risk of infection. Risks differ between drugs, and none works for everyone.",
    science: [
      "Anti-TNF drugs include infliximab, adalimumab and golimumab. Anti-IL-23 drugs include mirikizumab, risankizumab and guselkumab. Ustekinumab blocks IL-12 and IL-23.",
      "Tofacitinib and upadacitinib are tablets that block JAK enzymes, which carry signals inside cells.",
      "In trials these drugs beat placebo. The size of the benefit cannot be compared across separate trials.",
    ],
    sourceIds: [
      "aga-2024",
      "niddk-treatment",
      "nhs-uc",
      "act-infliximab",
      "ultra2-adalimumab",
      "pursuit-golimumab",
      "unifi-ustekinumab",
      "lucent-mirikizumab",
      "inspire-risankizumab",
      "quasar-guselkumab",
      "octave-tofacitinib",
      "uachieve-upadacitinib",
    ],
  },
  {
    id: "trafficking",
    group: "medicine",
    title: "Medicines that keep immune cells out of the gut",
    plain:
      "These stop some immune cells from reaching the bowel. Vedolizumab is given by drip or injection. Ozanimod and etrasimod are tablets.",
    caveat: "Each has its own safety checks and side effects. Your care team will explain them.",
    science: [
      "Vedolizumab blocks the integrin that guides lymphocytes into gut tissue.",
      "Ozanimod and etrasimod act on S1P receptors, which control when lymphocytes leave lymph nodes.",
      "All three beat placebo in phase 3 trials.",
    ],
    sourceIds: ["gemini-vedolizumab", "truenorth-ozanimod", "elevate-etrasimod", "aga-2024"],
  },
];

/** Research-grade work that a reader may hear about, but that is not part of care. */
const RESEARCH: Topic[] = [
  {
    id: "subspecies",
    group: "research",
    title: "Gut bacteria at the strain level",
    badge: "Research only",
    plain:
      "Bacteria are grouped into species. Inside one species, strains differ in their genes, and so in what they do. A 2025 catalogue sets out to measure strains, not just species.",
    caveat:
      "This is research, not a test. The paper studied colorectal cancer, not ulcerative colitis, so its relevance to your disease is indirect.",
    science: [
      "Bacteria are named by species, such as E. coli. Within a species, a subspecies or strain is a group whose genomes differ slightly but consistently from the rest. The genes one strain has and another lacks can change what the bacterium makes.",
      "Most microbiome studies report species, and how much of a sample each one makes up. A species figure adds its strains together, so two people with the same species can carry different strains. The authors say this can hide real associations and makes studies harder to compare.",
      "HuMSub is a reference catalogue of the human gut microbiome below species level, built from HumGut, a public catalogue of genomes recovered from gut samples. The paper calls each entry an operational subspecies unit, and its authors report that this resolution holds across the populations they studied.",
      "It is released as two sourmash indexes. One, with k-mer length 51, is for counting subspecies in general. The other, k-mer length 21, is for querying the Mastiff database, which records where subspecies have been found.",
      "The paper's disease analysis is in colorectal cancer. It found subspecies associated with colorectal cancer that their sibling subspecies, or their species, did not show, and a machine-learning test built on subspecies beat one built on species.",
      "That is an association, not a cause. The paper does not show that any subspecies causes cancer, and it did not study ulcerative colitis or inflammatory bowel disease.",
      "Strain-level work in inflammatory bowel disease is separate. One trial found the probiotic strain E. coli Nissle 1917 kept remission about as well as mesalazine. That is a result about one strain used as a treatment, not about profiling.",
      "Profiling needs sequencing of a stool sample in a research laboratory, so it is research-grade and not a clinical test. The catalogue's authors also warn that it keeps some genomes from outside the gut, which should be read with care.",
    ],
    sourceIds: ["humsub-paper", "humsub-data", "humsub-code", "humsub-query", "nissle-2004"],
  },
];

export const TOPICS: Topic[] = [
  ...BASICS,
  ...CAUSES.map((c): Topic => ({
    id: c.id,
    group: "cause",
    title: c.title,
    badge: c.strength,
    plain: c.plain,
    caveat: c.caveat,
    science: [c.summary],
    sourceIds: c.sourceIds,
  })),
  ...MEDICINES,
  ...COMPLEMENTARY.map((c): Topic => ({
    id: c.id,
    group: "other",
    title: c.title,
    badge: c.verdict,
    plain: c.plain,
    caveat: c.caveat,
    science: [c.summary],
    sourceIds: c.sourceIds,
  })),
  ...RESEARCH,
];

export const topicsIn = (group: Topic["group"]) => TOPICS.filter((t) => t.group === group);

const PAGES: Record<Topic["group"], string> = {
  basics: "/understand",
  cause: "/understand",
  medicine: "/treatments",
  other: "/treatments/other",
  research: "/understand",
};

export const topicHref = (topic: Topic) => `${PAGES[topic.group]}#${topic.id}`;
