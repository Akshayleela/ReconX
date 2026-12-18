CREATE TABLE imports (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    source text NOT NULL,
    sha256 text NOT NULL,
    starts timestamptz NOT NULL,
    ends timestamptz NOT NULL,
    cutoff timestamptz NOT NULL,
    declared_complete boolean NOT NULL,
    complete boolean NOT NULL,
    UNIQUE(source,sha256,starts,ends,cutoff,declared_complete)
);
CREATE TABLE events (
    source text NOT NULL, event_id text NOT NULL, payment_id text NOT NULL,
    rrn text NOT NULL, occurred_at timestamptz NOT NULL,
    amount_paise bigint NOT NULL CHECK(amount_paise > 0),
    currency text NOT NULL CHECK(currency='INR'),
    event_type text NOT NULL, detail text NOT NULL,
    PRIMARY KEY(source,event_id)
);
CREATE INDEX events_payment ON events(payment_id);
CREATE TABLE import_rows (
    import_id bigint REFERENCES imports,
    line_no bigint NOT NULL,
    event_id text, result text NOT NULL, reason text,
    PRIMARY KEY(import_id,line_no)
);
