import { doseCost, MEDICINE_PROFILES, type MedicineProfile } from "@uc/evidence";
import { MedicineCompare } from "@/components/MedicineCompare";
import { Cite, Page } from "@/components/Page";
import { TreatmentsSwitch } from "@/components/TreatmentsSwitch";
import { pageMetadata } from "@/meta";

export const metadata = pageMetadata(
  "Compare medicines",
  "Vedolizumab and infliximab side by side: trial results by earlier treatment, side effects, warnings and costs, with sources.",
  "medicines",
);

const h2 = "display mt-14 text-3xl";
const prose = "mt-3 max-w-prose";
const caution = "mt-5 max-w-prose border-l-2 border-[var(--signal)] pl-4 text-[var(--signal)]";

const dollars = (value: number) => value.toLocaleString("en-US", { style: "currency", currency: "USD" });

function Columns({ children }: { children: (medicine: MedicineProfile) => React.ReactNode }) {
  return (
    <div className="mt-6 grid gap-6 md:grid-cols-2">
      {MEDICINE_PROFILES.map((medicine) => (
        <div key={medicine.id} className="panel min-w-0 p-5">
          <h3 className="display mb-3 text-2xl">{medicine.name}</h3>
          {children(medicine)}
        </div>
      ))}
    </div>
  );
}

export default function Compare() {
  return (
    <Page
      content="/treatments/compare"
      title="Compare medicines"
      intro="Three questions to take to your care team: how often a medicine worked in its trials, what side effects it can have, and what it may cost. Two medicines so far."
    >
      <TreatmentsSwitch current="/treatments/compare" />

      <h2 className="display text-3xl">Did it work in trials?</h2>
      <p className={caution}>
        These numbers cannot tell you which is better. The trials enrolled different people and measured different things
        at different times. They show groups, not your own chance.
      </p>
      <p className={`${prose} mb-6 text-[var(--ink-soft)]`}>
        Response means a meaningful improvement. Remission means little or no disease activity, a higher bar. Placebo is
        a dummy treatment.
      </p>
      <MedicineCompare />

      <h2 className={h2}>What side effects can it have?</h2>
      <p className={`${prose} text-[var(--ink-soft)]`}>
        From the US prescribing information. Rates from different trials should not be compared with each other. Ask your
        care team what to watch for, and tell them about new symptoms.
      </p>
      <Columns>
        {({ sideEffects }) => (
          <>
            {sideEffects.boxed ? (
              <p className="border-2 border-[var(--signal)] p-3">
                <strong className="slug block text-[var(--signal)]">Boxed warning, the label&apos;s strongest</strong>
                {sideEffects.boxed}
              </p>
            ) : (
              <p className="text-sm">The label has no boxed warning, its strongest kind. It still carries the warnings below.</p>
            )}
            <h4 className="slug mt-4">Other warnings on the label</h4>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {sideEffects.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
            <table className="mt-5 w-full text-left text-sm">
              <caption className="mb-2 text-left text-[var(--ink-soft)]">{sideEffects.rateNote}</caption>
              <thead>
                <tr className="slug border-b border-[var(--rule)]">
                  <th scope="col" className="py-1 pr-2 font-medium">Side effect</th>
                  <th scope="col" className="py-1 pr-2 font-medium">Medicine</th>
                  <th scope="col" className="py-1 font-medium">Placebo</th>
                </tr>
              </thead>
              <tbody>
                {sideEffects.rates.map((rate) => (
                  <tr key={rate.label} className="border-b border-[var(--rule)] align-top">
                    <th scope="row" className="py-1 pr-2 font-normal">{rate.label}</th>
                    <td className="timecode py-1 pr-2">{rate.drug}</td>
                    <td className="timecode py-1">{rate.placebo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Cite ids={[sideEffects.sourceId]} />
          </>
        )}
      </Columns>

      <h2 className={h2}>What might it cost?</h2>
      <p className={caution}>
        This is not your bill. It is the most Medicare allows for the drug itself from October to December 2026. It leaves
        out the fee for giving the drip, and private insurers set their own prices. Under Medicare Part B the listed share
        for the patient is usually 20%, which other insurance may cover. Ask your insurer for your own figure.
      </p>
      <Columns>
        {({ cost, assistance }) => (
          <>
            <p className="text-sm text-[var(--ink-soft)]">For {cost.exampleNote}:</p>
            <ul className="mt-2 divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
              {cost.prices.map((price) => (
                <li key={price.product} className="flex flex-wrap justify-between gap-x-4 py-2">
                  <span>{price.product}</span>
                  <span className="text-right">
                    <strong className="timecode">{dollars(doseCost(price, cost.exampleMg))}</strong>
                    <span className="block text-sm text-[var(--ink-soft)]">
                      20% share: <span className="timecode">{dollars(doseCost(price, cost.exampleMg) * 0.2)}</span>
                    </span>
                  </span>
                </li>
              ))}
            </ul>
            <h4 className="slug mt-4">Help with cost</h4>
            <p className="mt-2 text-sm">{assistance.note}</p>
            <Cite ids={[cost.sourceId, assistance.sourceId]} />
          </>
        )}
      </Columns>

      <h2 className={h2}>Questions for your care team</h2>
      <ul className="mt-3 max-w-prose list-disc space-y-2 pl-5">
        <li>Which of these results is closest to my situation, and what is different about me?</li>
        <li>How and when will we know whether it is working, and what happens if it is not?</li>
        <li>Which side effects and infections should I report, and how quickly?</li>
        <li>Which vaccines or tests do I need before starting?</li>
        <li>What will I pay each time, and is there a biosimilar or a cost program for me?</li>
      </ul>
    </Page>
  );
}
