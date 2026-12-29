// What Ohana tells the Teaching page (his word, 29 Dec 2026), over a service
// binding with RPC, entrypoint "Teaching": read-only, not reachable from the
// internet, asked when the page opens and never stored here.
//
// Ohana is the one place a class is marked held or skipped and the only home
// of a student's name and payments. This file is the whole contract.

export interface TaughtClass {
  /** Stays the same for good: notes here hang on it. */
  id: string;
  /** 'YYYY-MM-DD' in Johannesburg. */
  date: string;
  starts: string | null;
  status: 'open' | 'held' | 'skipped';
}

export interface TeachingStudent {
  id: string;
  name: string;
  /** Pays for so many classes at a time; null when invoiced by the month. */
  every: number | null;
  held: number;
  /** Of `every`. */
  used: number | null;
  payment: {
    kind: 'invoice' | 'lot';
    /** The next day an invoice is made; null for a lot. */
    due: string | null;
    /** invoice: held and not invoiced yet. lot: left in it. */
    classes: number;
    cents: number | null;
    /** Null is the home currency. */
    currency: string | null;
  } | null;
  /** Oldest first. */
  classes: TaughtClass[];
  /** The calendar's, after today, soonest first. */
  upcoming: Array<{ date: string; starts: string | null }>;
}

export interface TeachingRpc {
  read(): Promise<{ students: TeachingStudent[] }>;
}
