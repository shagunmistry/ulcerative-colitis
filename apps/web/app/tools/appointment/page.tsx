import { Page } from "@/components/Page";
import { AppointmentSheet } from "@/components/tracker/AppointmentSheet";

export const metadata = { title: "Appointment" };

export default function AppointmentPage() {
  return (
    <Page
      title="Appointment sheet"
      intro="Bring your own data to the consultation: a 30-day summary, your medicines, and the questions you want answered."
    >
      <p className="mb-8 max-w-prose text-[var(--signal)]">
        Kept on this device only. Nothing is sent anywhere. This sheet does not diagnose — it organises what you
        already tracked so you can hand your consultant a one-page printout.
      </p>
      <AppointmentSheet />
    </Page>
  );
}
