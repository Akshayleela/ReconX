package in.reconx;

import java.util.*;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;


@RestController
@RequestMapping("/api/reconciliation")
class ReconciliationController {
    private final JdbcTemplate db;

    private final Reports reports;

    ReconciliationController(JdbcTemplate db, Reports reports) {
        this.reports = reports;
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
    Reconciliation.Report report(@PathVariable long id) { return reports.report(id); }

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
