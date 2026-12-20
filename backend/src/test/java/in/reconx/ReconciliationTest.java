package in.reconx;

import com.fasterxml.jackson.databind.*;
import java.nio.file.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ReconciliationTest {
    @Autowired CsvImport importer;
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    JsonNode read(String path) throws Exception {
        var response = mvc.perform(get("/api/reconciliation"+path)).andReturn().getResponse();
        assertEquals(200,response.getStatus());
        return json.readTree(response.getContentAsByteArray());
    }

    @Test void partialLedger(@Autowired org.springframework.jdbc.core.JdbcTemplate db) throws Exception {
        var folder = Path.of("../fixtures/day2");
        importer.load(folder);
        var path="/"+read("").get(0).get("id").asLong();
        var cases=read(path).get("cases");
        assertEquals("MATCHED",cases.path("P1").path("status").asText());
        assertEquals("PENDING",cases.path("P2").path("status").asText());
        assertEquals("REJECTED",cases.path("P3").path("status").asText());
        assertEquals(5,cases.path("P3").path("events").get(0).path("line").asInt());
        db.update("update import_rows set rejected_payment_id=null where result='REJECTED'");
        assertFalse(read(path).get("cases").has("P3"));
        importer.load(folder);
        assertEquals(cases,read(path).get("cases"));
        var stats=read("/analytics").get(0);
        assertEquals(3,stats.path("total").asInt());
        assertEquals(6,stats.path("events").asInt());
        assertEquals(2,stats.path("complete").asInt());
        assertEquals("250000",stats.path("debits").asText());
        assertEquals("0",stats.path("reviewPaise").asText());
    }

    @Test void snapshots(@TempDir Path temp) throws Exception {
        assertEquals(0,read("/analytics").size());
        var folder = Path.of("../fixtures/day3");
        importer.load(folder);
        importer.load(folder);
        assertEquals(1,read("").size());
        var expected = Files.readAllLines(folder.resolve("expected.csv"));
        for (int pass=0; pass<2; pass++) {
            var result = read("/"+read("").get(0).get("id").asLong());
            var cases = result.get("cases");
            assertEquals(11,cases.size());
            assertEquals("50000",result.get("reviewPaise").asText());
            var analytics = read("/analytics").get(0);
            assertEquals("50000",analytics.path("reviewPaise").asText());
            assertEquals("300000",analytics.path("debits").asText());
            assertEquals("50000",analytics.path("reversals").asText());
            assertEquals(11,analytics.path("total").asInt());
            assertEquals(7,analytics.path("review").asInt());
            assertEquals(3,analytics.path("cleared").asInt());
            assertEquals(1,analytics.path("pending").asInt());
            assertEquals(5,analytics.path("unpriced").asInt());
            assertEquals(1,analytics.path("exceptions").path("DUPLICATE_DEBIT").asInt());
            assertEquals(35,analytics.path("events").asInt());
            assertEquals("RX-1.1",result.get("version").asText());
            for (String line : expected.subList(1,expected.size())) {
                var parts = line.split(",");
                assertEquals(parts[1],cases.get(parts[0]).get("status").asText(),parts[0]);
                assertTrue(cases.get(parts[0]).get("events").size()>=2);
            }
            if (pass==0) {
                Files.copy(folder.resolve("coverage.properties"),temp.resolve("coverage.properties"));
                for (String name : List.of("ledger.csv","switch.csv","network.csv")) {
                    var lines = Files.readAllLines(folder.resolve(name));
                    Collections.reverse(lines.subList(1,lines.size()));
                    lines.add(lines.get(1));
                    Files.write(temp.resolve(name),lines);
                }
                importer.load(temp);
            }
        }
        var config=temp.resolve("coverage.properties");
        Files.writeString(config,Files.readString(config).replace("network.complete=true","network.complete=false"));
        importer.load(temp);
        var cases=read("/"+read("").get(0).get("id").asLong()).get("cases");
        assertEquals("PENDING",cases.get("RX-3").get("status").asText());
        assertEquals(3,read("").size());
        assertEquals(2,read("/analytics").get(0).path("complete").asInt());
        Files.writeString(config,Files.readString(config).replace("network.complete=false","network.complete=true"));
        Files.writeString(temp.resolve("ledger.csv"),
            "DL1,RX-1,00001,2026-03-12T10:00:00+05:30,1,INR,DEBIT,\n", StandardOpenOption.APPEND);
        importer.load(temp);
        assertEquals("EVENT_CONFLICT",read("/"+read("").get(0).get("id").asLong())
            .get("cases").get("RX-1").get("status").asText());
        var baseline = Files.readString(config);
        for (int day=14; day<=16; day++) {
            Files.writeString(config,baseline.replace("cutoff=2026-03-13","cutoff=2026-03-"+day));
            importer.load(temp);
        }
        assertEquals(6,read("/analytics").size());
        var oldest=read("/analytics?page=1");
        assertEquals(1,oldest.size());
        assertEquals("50000",oldest.get(0).get("reviewPaise").asText());
    }
}
