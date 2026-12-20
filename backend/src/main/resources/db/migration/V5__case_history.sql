CREATE TABLE case_history (
    payment text NOT NULL,
    revision integer NOT NULL CHECK (revision > 0),
    batch bigint NOT NULL REFERENCES snapshots,
    recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    actor text NOT NULL,
    action text NOT NULL CHECK (action IN ('START','NOTE','RESOLVE','DISMISS','REOPEN')),
    state text NOT NULL CHECK (state IN ('OPEN','INVESTIGATING','RESOLVED','DISMISSED')),
    note text NOT NULL,
    finding text NOT NULL,
    rule_version text NOT NULL,
    PRIMARY KEY(payment,revision),
    CHECK (action='START' OR length(trim(note))>0)
);

CREATE INDEX events_case_lookup ON events(payment_id,source,event_id);
CREATE INDEX rejected_case_lookup ON import_rows(rejected_payment_id) WHERE rejected_payment_id IS NOT NULL;
