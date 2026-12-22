package in.reconx;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
class Reports {
    private final JdbcTemplate db;

    Reports(JdbcTemplate db) {
        this.db = db;
    }

    Reconciliation.Report report(long id) {
        var inputs = db.query("""
            select i.*, (select count(*) from import_rows r where r.import_id=i.id) as row_count
            from snapshots s join imports i on i.id in (s.ledger,s.switch_file,s.network)
            where s.id=? order by i.source
            """,(r,n)->new Reconciliation.Input(r.getLong("id"),r.getString("source"),
                r.getTimestamp("starts").toInstant(),r.getTimestamp("ends").toInstant(),
                r.getTimestamp("cutoff").toInstant(),r.getBoolean("complete"),
                r.getString("sha256"),r.getBoolean("declared_complete"),r.getLong("row_count")),id);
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
}
