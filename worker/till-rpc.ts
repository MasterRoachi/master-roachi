// The till: pay.masterroachi.com taking payments for his other projects.
// Each project keeps its own orders and prices; it hands only the payment to
// pay, which signs the PayFast form, receives PayFast's notification, checks
// it, and then tells the project it was paid. Both directions are service
// bindings with RPC: neither door is reachable from the internet.
//
//   project ── Till.createPayment ──▶ pay        (binding to work-clients-public, entrypoint "Till")
//   pay ── Orders.markPaid ──▶ project            (binding ORDERS_<PROJECT> on pay, entrypoint "Orders")
//
// This file is the whole contract. It holds no data and may be copied into a
// project's repo as it is.
//
// What pay keeps for a project's payment (its own D1, TILL, never the CRM's):
// project, ref, amount, PayFast's payment id and fee, status, times. Nothing
// about the buyer: an email or name passed here goes into PayFast's form and
// is not stored, and the notification log drops them.

/** A project's id: lowercase, 2–16 characters. Pay knows it by its ORDERS_<ID> binding. */
export const PROJECT_ID = /^[a-z][a-z0-9]{1,15}$/;
/** The project's own order reference: 1–64 of A–Z, a–z, 0–9, "_" and "-". */
export const ORDER_REF = /^[A-Za-z0-9_-]{1,64}$/;

export interface PaymentRequest {
  project: string;
  ref: string;
  /** What the buyer pays, in cents, worked out by the project. 1 to 10 000 000 (R100 000). */
  amountCents: number;
  /** Shown on PayFast's page and receipt. 1–100 characters. */
  itemName: string;
  /** Optional, up to 255 characters. */
  itemDescription?: string;
  /** Where PayFast sends the buyer back. https (http only on localhost). */
  returnUrl: string;
  cancelUrl: string;
  /** Optional, to fill PayFast's form. Passed through, never stored. */
  email?: string;
  nameFirst?: string;
  nameLast?: string;
}

export type PaymentResult =
  /** Post `fields`, in this order, to `action` (an HTML form, method POST). */
  | { ok: true; action: string; fields: [string, string][] }
  | { ok: false; error: string };

export interface TillRpc {
  /**
   * The same (project, ref) again, unpaid and for the same amount, gives a
   * fresh form for the same payment; a different amount, or one already
   * paid, is refused.
   */
  createPayment(req: PaymentRequest): Promise<PaymentResult>;
  /**
   * What a paid order cost, once the project knows: the artist's share and the
   * printing cost, in cents, null where still unknown (never 0 for unknown).
   * Send again whenever they change; the latest stands. Ohana is told.
   */
  saleCosts(req: SaleCosts): Promise<SaleResult>;
  /** A paid order refunded in full, on that day (YYYY-MM-DD). Ohana is told. */
  saleRefunded(req: SaleRefund): Promise<SaleResult>;
}

export interface SaleCosts {
  project: string;
  ref: string;
  artistCents: number | null;
  printingCents: number | null;
  /** Always rand; anything else is refused, so a foreign amount can't pass for rand. */
  currency?: "ZAR";
  /** True when the project converted a cost from another currency (Printful's USD) at its own rate. */
  converted?: boolean;
}

export interface SaleRefund {
  project: string;
  ref: string;
  refundedOn: string;
}

export type SaleResult = { ok: true } | { ok: false; error: string };

/** Sent once PayFast's notification has passed every check, the amount included. */
export interface PaidNotice {
  ref: string;
  /** PayFast's id for the payment: the same one on every retry. */
  pfPaymentId: string;
  grossCents: number;
  /** PayFast's fee as a positive number of cents, when it says. */
  feeCents: number | null;
  /** ISO time pay received the notification. */
  paidAt: string;
}

export type PaidResult =
  /** Recorded, or recorded already: markPaid must be idempotent on ref. */
  | { ok: true }
  /** retry: true means "try again later" (pay answers PayFast 5xx so PayFast retries); false means "never" (pay sets a task for him). */
  | { ok: false; retry: boolean; error: string };

export interface OrdersRpc {
  /** Should also refuse (retry: false) when grossCents isn't the order's own total. */
  markPaid(notice: PaidNotice): Promise<PaidResult>;
}
