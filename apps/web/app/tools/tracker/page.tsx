import { Page } from "@/components/Page";
import { Tracker } from "@/components/tracker/Tracker";

export const metadata = { title: "Tracker" };

export default function TrackerPage() {
  return (
    <Page title="Daily tracker" intro="A one-minute check-in: stools, blood, pain, energy. Watch your own trend take shape over the weeks.">
      <p className="mb-8 max-w-prose text-[var(--signal)]">
        Kept on this device only. Nothing is sent anywhere. This tracker does not diagnose — it shows your
        entries and the NHS&apos;s own guidance about them.
      </p>
      <Tracker />
    </Page>
  );
}
