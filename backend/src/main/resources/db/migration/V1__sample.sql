CREATE TABLE demo_payment (
    payment_id text PRIMARY KEY,
    rrn text NOT NULL,
    amount_paise bigint NOT NULL CHECK (amount_paise > 0),
    network_covered_until timestamptz NOT NULL
);
CREATE TABLE demo_event (
    event_id text PRIMARY KEY,
    payment_id text NOT NULL REFERENCES demo_payment,
    source text NOT NULL,
    status text NOT NULL,
    occurred_at timestamptz NOT NULL
);
INSERT INTO demo_payment VALUES ('RX-2400', '001234567890', 240000, '2026-03-10 10:10:00+05:30');
INSERT INTO demo_event VALUES
    ('L-104', 'RX-2400', 'Ledger', 'Debited', '2026-03-10 10:15:00+05:30'),
    ('S-982', 'RX-2400', 'Switch', 'Timeout', '2026-03-10 10:15:30+05:30');
