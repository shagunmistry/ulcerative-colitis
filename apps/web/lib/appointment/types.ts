import type { Entry } from "@/lib/tracker/types";

/** Patient-entered medication line for the appointment sheet. */
export interface Med {
  name: string;
  dose: string;
}

/** Patient-entered question for the appointment sheet. */
export interface Question {
  text: string;
}

/** Everything the export/import round-trip carries. */
export interface Sheet {
  meds: Med[];
  questions: Question[];
  entries: Entry[];
}
