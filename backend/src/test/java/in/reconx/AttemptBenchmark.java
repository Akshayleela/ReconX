package in.reconx;

import java.nio.file.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicLong;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties={
    "spring.datasource.url=jdbc:postgresql://127.0.0.1:5432/reconx_test?currentSchema=reconx_bench",
    "spring.flyway.default-schema=reconx_bench"})
@Transactional
class AttemptBenchmark {
    @Test void measure(@TempDir Path dir,@Autowired CsvImport importer,@Autowired Reports reports,
                       @Autowired JdbcTemplate db) throws Exception {
        assertEquals("reconx_test.reconx_bench",db.queryForObject(
            "select current_database()||'.'||current_schema()",String.class));
        assertEquals(0,db.queryForObject("select count(*) from events",Integer.class));
        int count=100000;
        Files.copy(Path.of("../fixtures/day2/coverage.properties"),dir.resolve("coverage.properties"));
        try(var ledger=Files.newBufferedWriter(dir.resolve("ledger.csv"));
            var sw=Files.newBufferedWriter(dir.resolve("switch.csv"));
            var network=Files.newBufferedWriter(dir.resolve("network.csv"))){
            String header="event_id,payment_id,rrn,occurred_at,amount_paise,currency,";
            ledger.write(header+"entry_type,original_event_id\n");
            sw.write(header+"kind,status\n");
            network.write(header+"outcome,failure_reason\n");
            for(int i=1;i<=count;i++){
                String common=i+",GEN"+i+",00000"+i+",2026-03-10T12:00:00+05:30,"+(100*i)+",INR,";
                ledger.write("GL"+common+"DEBIT,\n");
                sw.write("GS"+common+"TRANSFER,"+(i%5==0?"TIMEOUT":"SUCCESS")+"\n");
                network.write("GN"+common+(i%5==0?"PENDING":"CREDIT_CONFIRMED")+",\n");
            }
        }
        var peak=new AtomicLong();
        var runtime=Runtime.getRuntime();
        var sampler=Executors.newSingleThreadScheduledExecutor();
        sampler.scheduleAtFixedRate(()->peak.accumulateAndGet(runtime.totalMemory()-runtime.freeMemory(),
            Math::max),0,10,TimeUnit.MILLISECONDS);
        try {
            long start=System.nanoTime();
            var loaded=importer.load(dir);
            long imported=System.nanoTime();
            long id=db.queryForObject("select max(id) from snapshots",Long.class);
            var report=reports.report(id);
            var stats=BatchAnalytics.summarize(id,report);
            var delays=report.reversals();
            long end=System.nanoTime();
            System.out.printf(Locale.ROOT,"BENCH import=%.3fs evaluate=%.3fs total=%.3fs peakHeap=%.1fMiB%n",
                (imported-start)/1e9,(end-imported)/1e9,(end-start)/1e9,peak.get()/1048576.0);
            assertEquals(3,loaded.size());
            loaded.values().forEach(rows->assertEquals(Map.of("ACCEPTED",count),rows));
            assertEquals(count*3,stats.events());
            assertEquals(count,stats.total());
            assertEquals(80000,stats.cleared());
            assertEquals(20000,stats.pending());
            assertEquals("500005000000",stats.debits());
            assertEquals("0",stats.reviewPaise());
            assertTrue(delays.isEmpty());
            for(int i=1;i<=count;i++)assertEquals(i%5==0?"PENDING":"MATCHED",report.cases().get("GEN"+i).status());
            assertTrue(importer.load(dir).isEmpty());
            assertEquals(1,db.queryForObject("select count(*) from snapshots",Integer.class));
        } finally {sampler.shutdownNow();}
    }
}
