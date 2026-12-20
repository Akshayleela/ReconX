CREATE TABLE snapshots (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ledger bigint NOT NULL REFERENCES imports,
    switch_file bigint NOT NULL REFERENCES imports,
    network bigint NOT NULL REFERENCES imports,
    UNIQUE(ledger,switch_file,network)
);
CREATE INDEX import_event_lookup ON import_rows(import_id,event_id);
