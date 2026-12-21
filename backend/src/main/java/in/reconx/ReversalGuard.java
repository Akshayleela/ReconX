package in.reconx;

import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;

record ReversalGuard(String status, String kind, LocalDate deadline, LocalDate returned,
                     long daysLate, String estimate, String rule, String reason) {
    private static final ZoneId IST=ZoneId.of("Asia/Kolkata");
    private static final String RULE="RG-1.0";

    static Map<String,ReversalGuard> evaluate(Reconciliation.Report report) {
        var rows=new TreeMap<String,ReversalGuard>();
        report.cases().forEach((id,f)->{
            if (Set.of("REVERSAL_DUE","REVERSED","INVALID_REVERSAL").contains(f.status())
                    || f.events().stream().anyMatch(e->e.type().equals("FAILED") && e.source().equals("network")))
                rows.put(id,check(f,report.inputs()));
        });
        return rows;
    }

    private static ReversalGuard unknown(String kind,String reason) {
        return new ReversalGuard("UNKNOWN",kind,null,null,0,null,RULE,reason);
    }

    private static ReversalGuard check(Reconciliation.Finding f,List<Reconciliation.Input> inputs) {
        var events=f.events();
        String kind=events.stream().filter(e->e.source().equals("switch")&&!e.type().equals("REJECTED"))
            .map(Reconciliation.Event::type).findFirst().orElse("Unknown");
        if (!Set.of("REVERSAL_DUE","REVERSED").contains(f.status()))
            return unknown(kind,"Resolve the evidence gap or conflicting records before estimating delay.");
        var failures=events.stream().filter(e->e.source().equals("network")&&e.type().equals("FAILED")).toList();
        boolean transfer=kind.equals("TRANSFER");
        String required=transfer?"UNCREDITABLE_EXTERNAL":"MERCHANT_NO_CONFIRMATION_EXTERNAL";
        if (failures.size()!=1 || !required.equals(failures.getFirst().detail()))
            return unknown(kind,"Verify the specific incident and that it was outside customer control.");
        var debit=events.stream().filter(e->e.type().equals("DEBIT")).findFirst().orElseThrow();
        var reversal=events.stream().filter(e->e.type().equals("REVERSAL")).findFirst();
        var cutoff=inputs.getFirst().cutoff();
        var stop=reversal.map(Reconciliation.Event::time).orElse(cutoff);
        if (inputs.stream().anyMatch(i->!i.covers(debit.time()) || i.end().isBefore(stop)))
            return unknown(kind,"Reports do not cover the full evaluation window.");
        LocalDate deadline=debit.time().atZone(IST).toLocalDate().plusDays(transfer?1:5);
        LocalDate end=stop.atZone(IST).toLocalDate();
        long delta=ChronoUnit.DAYS.between(deadline,end);
        boolean closed=reversal.isPresent();
        String status=closed?(delta>0?"LATE_RETURN":"ON_TIME"):
            delta>0?"OVERDUE":delta==0?"DUE_TODAY":"UPCOMING";
        long late=Math.max(0,delta);
        String reason=switch(status){
            case "OVERDUE" -> "Escalate the outstanding reversal for review.";
            case "DUE_TODAY" -> "Check for a linked reversal by the end of the cutoff date.";
            case "LATE_RETURN" -> "Principal returned. Check whether delay compensation was paid.";
            case "ON_TIME" -> "Linked reversal recorded within the deadline.";
            default -> "Monitor for a linked reversal.";
        };
        return new ReversalGuard(status,kind,deadline,closed?end:null,late,
            Long.toString(Math.multiplyExact(10000L,late)),RULE+(transfer?" · T+1":" · T+5"),reason);
    }
}
