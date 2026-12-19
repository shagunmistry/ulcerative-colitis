export interface DrugFact {
  fact: string;
  sourceId: string;
}

export interface Drug {
  id: string;
  title: string;
  class: "aminosalicylate" | "corticosteroid" | "biologic-anticytokine" | "antitrafficking" | "jak" | "sip";
  onset: DrugFact;
  monitoring: DrugFact[];
  tapering?: DrugFact;
  vaccines?: DrugFact;
}

/** The drug guides belong to a medicine topic: its id matches, or the topic lists it here. */
export const TOPIC_DRUGS: Record<string, string[]> = {
  aminosalicylate: ["aminosalicylate"],
  corticosteroid: ["corticosteroid"],
  cytokine: ["cytokine", "jak"],
  trafficking: ["trafficking", "sip"],
};

export const DRUGS: Drug[] = [
  {
    id: "aminosalicylate",
    title: "Mesalazine and sulfasalazine (5-ASA medicines)",
    class: "aminosalicylate",
    onset: {
      fact: "Oral 5-ASA medicines usually start to improve symptoms within a few weeks of starting treatment. Guidelines expect an answer to 5-ASA therapy early, and people whose flare has not responded are moved on to other treatments rather than left on the same dose indefinitely.",
      sourceId: "acg-2019",
    },
    monitoring: [
      {
        fact: "Kidney function is checked before treatment and monitored during it, because 5-ASA medicines can rarely affect the kidneys. Tell your doctor if you pass less urine or notice blood in it.",
        sourceId: "nhs-mesalazine",
      },
      {
        fact: "Sulfasalazine can lower the count of certain white blood cells, so blood counts are checked while you take it. It can also turn your urine orange-yellow, which is harmless.",
        sourceId: "nhs-sulfasalazine",
      },
    ],
    vaccines: {
      fact: "5-ASA medicines do not calm the immune system, so they do not need the vaccine checks or tuberculosis screening that stronger medicines require.",
      sourceId: "acg-2019",
    },
  },
  {
    id: "corticosteroid",
    title: "Prednisolone and budesonide MMX (steroids)",
    class: "corticosteroid",
    onset: {
      fact: "Steroids work quickly: people with a flare usually notice improvement within days to a couple of weeks. They are short-term medicines to get the disease under control, not long-term keepers of remission.",
      sourceId: "acg-2019",
    },
    monitoring: [
      {
        fact: "Longer courses need checks on blood pressure, blood sugar and bone health, and eyes for clouding. Your team may prescribe calcium and vitamin D alongside.",
        sourceId: "nhs-prednisolone",
      },
      {
        fact: "Budesonide MMX is a colon-release tablet that brings a steroid straight to the bowel lining, so less reaches the rest of the body. It beat placebo at inducing remission in an 8-week trial in mild to moderate disease.",
        sourceId: "core1-budesonide",
      },
    ],
    tapering: {
      fact: "Do not stop steroids suddenly. The dose is stepped down gradually once symptoms improve, because stopping abruptly can make you very unwell and the disease can flare back.",
      sourceId: "nhs-prednisolone",
    },
  },
  {
    id: "cytokine",
    title: "Biologics: anti-TNF and anti-IL-23 medicines",
    class: "biologic-anticytokine",
    onset: {
      fact: "These medicines are assessed after their induction course: in trials, benefit was measured between weeks 6 and 14 of treatment. Anti-TNF drugs given into a vein for severe flares can act sooner.",
      sourceId: "aga-2024",
    },
    monitoring: [
      {
        fact: "Tuberculosis screening, with a skin or blood test, is required before starting any anti-TNF medicine, and hepatitis B status is checked too.",
        sourceId: "bsg-2025",
      },
      {
        fact: "Infliximab, adalimumab and golimumab block TNF; ustekinumab blocks IL-12 and IL-23; mirikizumab blocks IL-23. Treatment is watched for infections and infusion or injection reactions.",
        sourceId: "aga-2020",
      },
      {
        fact: "Adalimumab can make you more prone to infections, so sore throat, fever or other infection signs should be reported to your team.",
        sourceId: "nhs-adalimumab",
      },
    ],
    vaccines: {
      fact: "Vaccination status is reviewed before starting a biologic. Live vaccines are avoided while on anti-TNF treatment, and yearly flu vaccines are recommended.",
      sourceId: "bsg-2025",
    },
  },
  {
    id: "trafficking",
    title: "Vedolizumab",
    class: "antitrafficking",
    onset: {
      fact: "Vedolizumab is given as a course of infusions at weeks 0, 2 and 6, then every 8 weeks. In its trial, the induction benefit was measured at week 6.",
      sourceId: "gemini-vedolizumab",
    },
    monitoring: [
      {
        fact:
          "It works in the gut rather than the whole body: it blocks the integrin that guides inflammation-causing immune cells into the bowel, so it does not broadly damp immunity elsewhere.",
        sourceId: "aga-2020",
      },
      {
        fact: "Infusion-day checks and routine infection watch apply as with other infused medicines; report any infections before your next infusion.",
        sourceId: "nhs-uc",
      },
    ],
  },
  {
    id: "jak",
    title: "Upadacitinib (JAK inhibitor)",
    class: "jak",
    onset: {
      fact: "As a daily tablet it acts quickly: in trials, improvement was already measured within the first two weeks, and remission was assessed at week 8.",
      sourceId: "uachieve-upadacitinib",
    },
    monitoring: [
      {
        fact: "Blood counts and cholesterol are checked before treatment and during it, and tuberculosis screening is required first. This sits in the US prescribing information.",
        sourceId: "fda-rinvoq",
      },
      {
        fact: "JAK inhibitors carry a class warning: in a large study of an older medicine in this class, tofacitinib, higher rates of heart problems, blood clots, cancer and death were seen compared with anti-TNF treatment. The warning covers the whole class and frames how upadacitinib is prescribed: for people who have not done well on, or cannot take, other medicines.",
        sourceId: "fda-rinvoq",
      },
    ],
    vaccines: {
      fact: "Live vaccines are avoided while taking upadacitinib, and your vaccination status is reviewed before treatment starts.",
      sourceId: "fda-rinvoq",
    },
  },
  {
    id: "sip",
    title: "Ozanimod and etrasimod (S1P medicines)",
    class: "sip",
    onset: {
      fact: "Both are daily tablets. In trials, ozanimod was assessed at week 10 and etrasimod at week 12.",
      sourceId: "truenorth-ozanimod",
    },
    monitoring: [
      {
        fact: "A heart check (ECG) is done before the first dose of ozanimod, because it can briefly slow the heart rate as treatment starts; the dose is built up over the first week.",
        sourceId: "fda-zeposia",
      },
      {
        fact: "Before starting etrasimod, blood counts and skin and eye checks are part of the work-up; heart rate effects are monitored as with other S1P medicines, per the prescribing information.",
        sourceId: "fda-velsipity",
      },
      {
        fact: "The starting work-up for S1P medicines also includes a check of the back of the eye, and any vision changes on treatment are reported promptly.",
        sourceId: "fda-zeposia",
      },
    ],
    vaccines: {
      fact: "Live vaccines are avoided during treatment, and vaccinations should be finished before starting, per the ozanimod prescribing information.",
      sourceId: "fda-zeposia",
    },
  },
];

export const drugHref = (d: Drug) => `/treatments/${d.id}`;

/** Drug pages a medicine topic links to: the topic's own id, plus anything it references. */
export const drugsForTopic = (topicId: string) =>
  DRUGS.filter((d) => d.id === topicId || TOPIC_DRUGS[topicId]?.includes(d.id));
