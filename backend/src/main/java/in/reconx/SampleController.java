package in.reconx;

import java.time.Instant;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class SampleController {
    private final JdbcClient db;

    SampleController(JdbcClient db) {
        this.db = db;
    }

    record Event(String eventId, String source, String status, Instant occurredAt) {}
    record Sample(String paymentId, String rrn, String amountPaise,
                  Instant networkCoveredUntil, List<Event> events) {}

    @GetMapping("/api/sample")
    Sample sample() {
        String id = "RX-2400";
        var events = db.sql("""
                SELECT * FROM demo_event WHERE payment_id = ?
                ORDER BY occurred_at, event_id
                """).param(id).query((row, index) -> new Event(
                    row.getString("event_id"), row.getString("source"),
                    row.getString("status"), row.getTimestamp("occurred_at").toInstant())).list();
        return db.sql("SELECT * FROM demo_payment WHERE payment_id = ?")
                .param(id).query((row, index) -> new Sample(id, row.getString("rrn"),
                    row.getString("amount_paise"), row.getTimestamp("network_covered_until").toInstant(),
                    events)).single();
    }
}
