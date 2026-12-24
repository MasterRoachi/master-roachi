// work.'s Today page asking the CRM what is waiting (his yes, 24 Dec 2026).
// Fjord's Worker calls the CRM Worker (work-clients) through a service binding
// with RPC, entrypoint "Today": not reachable from the internet, and read-only.
//
// It tells only what kind of thing is waiting and when: never the stored
// title, a client's name or an amount. Tasks are still ticked off in the CRM,
// which the link opens.
//
// This file is the whole contract. It holds no data and may be copied into
// the caller's repo as it is.

export interface TodayTask {
  /** The task's kind in the CRM: todo, follow_up, renewal, billing, build or admin. */
  kind: string;
  /** Made from what the task is ("An invoice to send"), never from its stored title. */
  title: string;
  /** The day it was due, 'YYYY-MM-DD' in Johannesburg. */
  due: string;
  /** Opens it in the CRM: the client's page, or Today for a task with no client. */
  url: string;
}

export interface TodayResult {
  /** Due or overdue, not done, not snoozed; oldest first; at most 20. */
  tasks: TodayTask[];
  /** How many there are in all, so the page can say "and 5 more". */
  total: number;
}

export interface TodayRpc {
  openTasks(): Promise<TodayResult>;
}
