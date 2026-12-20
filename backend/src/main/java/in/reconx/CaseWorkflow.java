package in.reconx;

import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Service
class CaseWorkflow {
    private final JdbcTemplate db;
    private final Reports reports;

    CaseWorkflow(JdbcTemplate db, Reports reports) {
        this.db=db;
        this.reports=reports;
    }

    record Command(String payment, long batch, int revision, String action, String text) {}
    record Case(String state, int revision, long latest, List<Map<String,Object>> history) {}

    // Serialize local writes with publication of a snapshot, including the first case action.
    void lock() {
        db.execute("lock table case_history in share row exclusive mode");
    }

    List<?> states(long batch) {
        return db.queryForList("""
            select distinct on (h.payment) h.payment,h.state,h.action
            from case_history h join payment_batches p on p.payment=h.payment
            where p.batch=? order by h.payment,h.revision desc
            """,batch);
    }

    private long latest(String payment) {
        return db.queryForList("""
            select batch from payment_batches where payment=?
            order by cutoff desc,batch desc limit 1
            """,Long.class,payment).stream().findFirst()
            .orElseThrow(()->new ResponseStatusException(NOT_FOUND));
    }

    Case read(String payment) {
        long batch=latest(payment);
        var history=db.queryForList("""
            select revision,batch,recorded_at,actor,action,state,note as text,finding,rule_version
            from case_history where payment=? order by revision desc
            """,payment);
        return new Case(history.isEmpty()?"OPEN":history.getFirst().get("state").toString(),
            history.size(),batch,history);
    }

    @Transactional(propagation=Propagation.NESTED)
    public Case apply(Command cmd) {
        if (cmd.payment()==null || cmd.action()==null) throw new ResponseStatusException(BAD_REQUEST);
        String text=Objects.toString(cmd.text(),"").strip();
        if (text.length()>2000 || text.indexOf(0)>=0 || (!cmd.action().equals("START") && text.isBlank()))
            throw new ResponseStatusException(BAD_REQUEST);
        lock();
        var current=read(cmd.payment());
        if (cmd.revision()!=current.revision() || cmd.batch()!=current.latest())
            throw new ResponseStatusException(CONFLICT);
        var item=reports.report(cmd.batch()).cases().get(cmd.payment());
        if (item==null || Set.of("MATCHED","REVERSED").contains(item.status()))
            throw new ResponseStatusException(CONFLICT);
        String next=switch(cmd.action()) {
            case "START" -> current.state().equals("OPEN")?"INVESTIGATING":null;
            case "NOTE" -> current.state().equals("INVESTIGATING")?"INVESTIGATING":null;
            case "RESOLVE" -> current.state().equals("INVESTIGATING")?"RESOLVED":null;
            case "DISMISS" -> current.state().equals("INVESTIGATING")?"DISMISSED":null;
            default -> null;
        };
        if(next==null) throw new ResponseStatusException(BAD_REQUEST);
        append(cmd.payment(),current.revision()+1,cmd.batch(),"Local analyst",cmd.action(),next,text,item.status());
        return read(cmd.payment());
    }

    private void append(String payment,int revision,long batch,String actor,String action,
                        String state,String text,String finding) {
        db.update("""
            insert into case_history(payment,revision,batch,actor,action,state,note,finding,rule_version)
            values (?,?,?,?,?,?,?,?,?)
            """,payment,revision,batch,actor,action,state,text,finding,Reconciliation.VERSION);
    }

    void published(long batch) {
        var closed=db.queryForList("""
            select h.* from (
              select distinct on (payment) payment,state,batch,revision,finding
              from case_history order by payment,revision desc
            ) h join payment_batches p on h.payment=p.payment
            where p.batch=? and h.state in ('RESOLVED','DISMISSED')
            """,batch);
        if(closed.isEmpty()) return;
        var report=reports.report(batch);
        var previous=new HashMap<Long,Reconciliation.Report>();
        for(var row:closed) {
            String payment=(String)row.get("payment");
            var item=report.cases().get(payment);
            if(item==null || Set.of("MATCHED","REVERSED","PENDING").contains(item.status())
                    || latest(payment)!=batch) continue;
            long prior=(Long)row.get("batch");
            var old=previous.computeIfAbsent(prior,reports::report).cases().get(payment);
            var added=signals(item);
            added.removeAll(signals(old));
            if(added.isEmpty() && item.status().equals(row.get("finding"))
                    && Objects.equals(item.reviewPaise(),old.reviewPaise())) continue;
            String reason="Batch #"+prior+" → #"+batch+" · "+row.get("finding")+" → "+item.status()
                +(added.isEmpty()?". Changed assessment.":" · New evidence: "+String.join(", ",added.stream().limit(5).toList()));
            append(payment,(Integer)row.get("revision")+1,batch,"System","REOPEN","OPEN",reason,item.status());
        }
    }

    // Accepted event IDs are immutable per source. Ignore line order, repeat rows and file IDs.
    private Set<String> signals(Reconciliation.Finding finding) {
        var keys=new TreeSet<String>();
        for(var e:finding.events()) {
            if(e.type().equals("PENDING") || e.detail().equals("TIMEOUT")) continue;
            keys.add(e.source()+"/"+e.id()+" ("+e.type()+")");
        }
        return keys;
    }
}
