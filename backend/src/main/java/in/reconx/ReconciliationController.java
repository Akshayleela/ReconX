package in.reconx;

import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/reconciliation")
class ReconciliationController {
    private final JdbcTemplate db;

    ReconciliationController(JdbcTemplate db) {
        this.db = db;
    }

    @GetMapping
    List<?> snapshots() {
        return db.queryForList("""
            select s.id,i.cutoff,s.ledger,s.switch_file,s.network
            from snapshots s join imports i on i.id=s.ledger order by s.id desc
            """);
    }

    @GetMapping("/{id}")
    Reconciliation.Report report(@PathVariable long id) {
        var inputs = db.query("""
            select i.* from snapshots s join imports i on i.id in (s.ledger,s.switch_file,s.network)
            where s.id=? order by i.source
            """,(r,n)->new Reconciliation.Input(r.getLong("id"),r.getString("source"),
                r.getTimestamp("starts").toInstant(),r.getTimestamp("ends").toInstant(),
                r.getTimestamp("cutoff").toInstant(),r.getBoolean("complete")),id);
        if (inputs.size()!=3) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        var events = db.query("""
            with evidence as (
              select i.id,i.source,r.event_id,min(r.line_no) filter(where result in ('ACCEPTED','REPEATED')) as line,
                     bool_or(reason='Conflicting event ID') conflict
              from snapshots s join imports i on i.id in (s.ledger,s.switch_file,s.network)
              join import_rows r on r.import_id=i.id where s.id=?
              group by i.id,i.source,r.event_id
            )
            select e.*,x.id,x.line,x.conflict from evidence x join events e using(source,event_id)
            where x.line is not null
            order by e.payment_id,e.occurred_at,e.source,e.event_id
            """,(r,n)->new Reconciliation.Event(r.getLong("id"),r.getLong("line"),r.getString("source"),
                r.getString("event_id"),r.getString("payment_id"),r.getString("rrn"),
                r.getTimestamp("occurred_at").toInstant(),r.getString("amount_paise"),
                r.getString("event_type"),r.getString("detail"),r.getBoolean("conflict")),id);
        events.addAll(db.query("""
            select i.id,i.source,r.line_no as line,r.event_id,r.rejected_payment_id,r.reason
            from snapshots s join imports i on i.id in (s.ledger,s.switch_file,s.network)
            join import_rows r on r.import_id=i.id
            where s.id=? and r.result='REJECTED' and r.rejected_payment_id is not null
            order by i.source,r.line_no
            """,(r,n)->new Reconciliation.Event(r.getLong("id"),r.getLong("line"),r.getString("source"),
                r.getString("event_id"),r.getString("rejected_payment_id"),"",null,null,
                "REJECTED",r.getString("reason"),false),id));
        return Reconciliation.run(inputs,events);
    }

    @GetMapping("/analytics")
    List<BatchAnalytics> analytics(@RequestParam(defaultValue="0") int page,
                                  jakarta.servlet.http.HttpServletResponse response) {
        var ids = db.queryForList("""
            select s.id from snapshots s join imports i on i.id=s.ledger
            order by i.cutoff desc, s.id desc limit 7 offset ?
            """,Long.class,6L*Math.max(0,page));
        response.setHeader("X-Has-More",Boolean.toString(ids.size()>6));
        return ids.stream().limit(6).map(id->BatchAnalytics.summarize(id,report(id))).toList();
    }
}
