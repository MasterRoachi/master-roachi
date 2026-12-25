-- What the till has been told about a sale (the agreed changes of 25 Dec 2026:
-- shop sales reach Ohana through the till). costs_sent_at is set when the till
-- accepted the order's costs, refund_sent_at when it accepted the refund; a
-- null one is sent again, from the orders page and the daily cron, until the
-- till says yes. refunded_on is the day he marked a full refund (the first day
-- stands, as at the till). sale_refused and refund_refused keep the till's
-- answer when it said no (an order paid by hand or before the till existed has
-- no payment there): those are not sent again, so they cannot block newer ones.

ALTER TABLE orders ADD COLUMN costs_sent_at TEXT;
ALTER TABLE orders ADD COLUMN refunded_on TEXT;
ALTER TABLE orders ADD COLUMN refund_sent_at TEXT;
ALTER TABLE orders ADD COLUMN sale_refused TEXT;
ALTER TABLE orders ADD COLUMN refund_refused TEXT;
