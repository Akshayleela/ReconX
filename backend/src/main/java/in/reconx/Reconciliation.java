package in.reconx;

import java.math.BigInteger;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

final class Reconciliation {
    static final String VERSION = "RX-1.1";

    record Input(long file, String source, Instant start, Instant end, Instant cutoff, boolean complete,
                 String sha256, boolean declaredComplete, long rowCount) {
        boolean covers(Instant at) {
            return complete && !at.isBefore(start) && at.isBefore(end) && !at.isAfter(cutoff);
        }
    }

    record Event(long file, long line, String source, String id, String payment, String rrn,
                 Instant time, String amount, String type, String detail, boolean conflict) {}
    record Finding(String status, String reason, String reviewPaise, List<Event> events) {}
    record Report(String version, List<Input> inputs, Map<String,Finding> cases, String reviewPaise) {
        @com.fasterxml.jackson.annotation.JsonProperty("reversals")
        public Map<String,ReversalGuard> reversals() { return ReversalGuard.evaluate(this); }
    }

    static Report run(List<Input> inputs, List<Event> events) {
        var groups = events.stream().collect(Collectors.groupingBy(Event::payment));
        var cases = new TreeMap<String,Finding>();
        BigInteger sum = BigInteger.ZERO;
        for (var group : groups.entrySet()) {
            var finding = classify(inputs,group.getValue());
            cases.put(group.getKey(),finding);
            if (finding.reviewPaise()!=null)
                sum = sum.add(new BigInteger(finding.reviewPaise()));
        }
        return new Report(VERSION,inputs,cases,sum.toString());
    }

    private static Finding classify(List<Input> inputs, List<Event> events) {
        var first = events.getFirst();
        if (events.stream().anyMatch(Event::conflict))
            return new Finding("EVENT_CONFLICT","An event ID has conflicting rows. Check the rejected input.",null,events);
        if (events.stream().anyMatch(e -> e.type.equals("REJECTED")))
            return new Finding("REJECTED","A source row for this payment failed validation. Check the reason below and correct the source file.",null,events);
        if (events.stream().anyMatch(e -> !first.rrn.equals(e.rrn)))
            return new Finding("REFERENCE_CONFLICT","The payment has different retrieval references.",null,events);
        if (events.stream().anyMatch(e -> !first.amount.equals(e.amount)))
            return new Finding("AMOUNT_MISMATCH","Source amounts disagree. Verify the original postings.",null,events);

        var debits = events.stream().filter(e -> e.type.equals("DEBIT")).toList();
        var reversed = new HashSet<String>();
        var finals = new HashSet<String>();
        var kinds = new HashSet<String>();
        var sources = new HashSet<String>();
        boolean credit = false, failed = false;
        for (var e : events) {
            sources.add(e.source);
            if (e.type.equals("REVERSAL")) {
                if (!reversed.add(e.detail) || debits.stream().noneMatch(d ->
                        d.id.equals(e.detail) && !d.time.isAfter(e.time)))
                    return new Finding("INVALID_REVERSAL","Reversal link is absent, repeated or precedes its debit.",null,events);
            }
            if (e.source.equals("switch")) {
                kinds.add(e.type);
                if (!e.detail.equals("TIMEOUT")) finals.add(e.detail);
            }
            if (e.source.equals("network")) {
                credit |= e.type.equals("CREDIT_CONFIRMED");
                failed |= e.type.equals("FAILED");
            }
        }
        if (kinds.size()>1 || finals.size()>1 || (credit && (failed || finals.contains("FAILED"))) ||
                (failed && finals.contains("SUCCESS")) || (credit && reversed.size()==debits.size() && !debits.isEmpty()))
            return new Finding("STATUS_CONFLICT","Final payment outcomes conflict. Verify the credit and debit history.",null,events);

        boolean covered = inputs.stream().allMatch(i -> i.covers(first.time));
        if (debits.size()>1) {
            int extra = debits.size()-reversed.size()-1;
            boolean singleCredit = events.stream().filter(e -> e.type.equals("CREDIT_CONFIRMED")).count()==1;
            String amount = covered && sources.size()==3 && singleCredit && extra>0
                ? new BigInteger(first.amount).multiply(BigInteger.valueOf(extra)).toString() : null;
            return new Finding("DUPLICATE_DEBIT","Distinct debits share one payment ID. Check for excess postings.",amount,events);
        }
        if (sources.size()==3 && credit && debits.size()==1)
            return new Finding("MATCHED","The debit, switch record and confirmed credit agree for this payment.",null,events);
        if (sources.size()==3 && !credit && !failed)
            return new Finding("PENDING","No final network outcome yet. Check the next report.",null,events);
        if (!covered)
            return new Finding("PENDING","At least one report has incomplete coverage for this payment.",null,events);
        if (sources.size()!=3) {
            var missing = new TreeSet<>(List.of("ledger","switch","network"));
            missing.removeAll(sources);
            return new Finding("MISSING","No record in covered source: "+String.join(", ",missing)+".",null,events);
        }
        if (failed && !reversed.isEmpty())
            return new Finding("REVERSED","Network failure with a full linked reversal.",null,events);
        if (failed)
            return new Finding("REVERSAL_DUE","Network failure with an unreversed debit. Check reversal progress.",first.amount,events);
        return new Finding("PENDING","Check the debit evidence.",null,events);
    }
}
