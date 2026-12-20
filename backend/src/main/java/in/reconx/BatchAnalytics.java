package in.reconx;

import java.math.BigInteger;
import java.time.Instant;
import java.util.*;

record BatchAnalytics(long id, Instant cutoff, String version, int total, int cleared,
                      int review, int pending, int unpriced, int complete, int events,
                      String debits, String reversals, String reviewPaise,
                      Map<String,Integer> exceptions, Map<String,Integer> sources,
                      Map<String,String> principalByType) {
    static BatchAnalytics summarize(long id, Reconciliation.Report report) {
        int cleared=0, pending=0, review=0, unpriced=0, events=0;
        BigInteger debits=BigInteger.ZERO, reversals=BigInteger.ZERO;
        var exceptions = new TreeMap<String,Integer>();
        var sources = new TreeMap<String,Integer>();
        var amounts = new TreeMap<String,BigInteger>();
        for (var finding : report.cases().values()) {
            switch (finding.status()) {
                case "MATCHED", "REVERSED" -> cleared++;
                case "PENDING" -> pending++;
                default -> {
                    review++;
                    exceptions.merge(finding.status(),1,Integer::sum);
                    if (finding.reviewPaise()==null) unpriced++;
                    else amounts.merge(finding.status(),new BigInteger(finding.reviewPaise()),BigInteger::add);
                }
            }
            for (var event : finding.events()) {
                if (event.type().equals("REJECTED")) continue;
                events++;
                sources.merge(event.source(),1,Integer::sum);
                if (!event.source().equals("ledger")) continue;
                if (event.type().equals("DEBIT")) debits=debits.add(new BigInteger(event.amount()));
                if (event.type().equals("REVERSAL")) reversals=reversals.add(new BigInteger(event.amount()));
            }
        }
        var byType = new TreeMap<String,String>();
        amounts.forEach((key,value)->byType.put(key,value.toString()));
        int complete=(int)report.inputs().stream().filter(Reconciliation.Input::complete).count();
        return new BatchAnalytics(id,report.inputs().getFirst().cutoff(),report.version(),
            report.cases().size(),cleared,review,pending,unpriced,complete,events,
            debits.toString(),reversals.toString(),report.reviewPaise(),exceptions,sources,byType);
    }
}
