// Which orders are waiting on him: the gold rows on the Shop page, and the
// number on the Shop door. One rule in one place, so the door and the page it
// opens never disagree.

/** The fields of an order the rule reads. */
export interface OrderState {
  status: 'received' | 'paid' | 'fulfilled' | 'dismissed';
  printful_id: number | null;
  printful_status: string | null;
  /** Set when he marked it refunded in full: nothing more is his to do, and it must not go to print. */
  refunded_on?: string | null;
}

/**
 * Whether an order is waiting on him. Received wants checking against the
 * payment; paid and unsent wants sending; a Printful draft wants confirming in
 * Printful. Everything else is either done or not his move.
 */
export function orderWaiting(order: OrderState): boolean {
  if (order.refunded_on) return false;
  if (order.status === 'received') return true;
  if (order.status !== 'paid') return false;
  return order.printful_id === null || order.printful_status === 'draft';
}

/** The one big next step for an order, if it has one. */
export type Primary =
  | { kind: 'send' }
  | { kind: 'mark'; to: 'paid' | 'fulfilled'; label: string }
  | null;

/*
 * One gold button per order (his pick, 2026-11-10, Shop orders: A). Received:
 * Mark paid. Paid and not yet sent: Send to Printful where Printful is set up
 * and the address is still there, Mark fulfilled otherwise. An order already
 * with Printful has no button of its own, because the next move is Printful's
 * or is made in Printful; Mark fulfilled for it is under More. A refunded
 * order has none: it must not go to print.
 */
export function orderPrimary(
  order: OrderState & { redacted_at: string | null },
  printful: boolean,
): Primary {
  if (order.refunded_on) return null;
  if (order.status === 'received') return { kind: 'mark', to: 'paid', label: 'Mark paid' };
  if (order.status === 'paid' && order.printful_id === null) {
    return printful && !order.redacted_at
      ? { kind: 'send' }
      : { kind: 'mark', to: 'fulfilled', label: 'Mark fulfilled' };
  }
  return null;
}
