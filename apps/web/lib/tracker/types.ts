export interface Entry {
  /** YYYY-MM-DD, the only identity — no names, ever */
  date: string;
  /** 0..20 */
  stools: number;
  /** 1..7 */
  bristol: number;
  /** none | trace | lots */
  blood: 0 | 1 | 2;
  pain: 0 | 1 | 2 | 3;
  urgency: 0 | 1 | 2 | 3;
  /** 3 = best */
  energy: 0 | 1 | 2 | 3;
  medsTaken: boolean;
  /** max 500 chars, client-enforced */
  note: string;
}
