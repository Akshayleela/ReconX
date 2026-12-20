CREATE VIEW payment_batches AS
SELECT DISTINCT s.id AS batch,i.cutoff,coalesce(r.rejected_payment_id,e.payment_id) AS payment
FROM snapshots s
JOIN imports i ON i.id IN (s.ledger,s.switch_file,s.network)
JOIN import_rows r ON r.import_id=i.id
LEFT JOIN events e ON e.source=i.source AND e.event_id=r.event_id
    AND r.result IN ('ACCEPTED','REPEATED')
WHERE coalesce(r.rejected_payment_id,e.payment_id) IS NOT NULL;
