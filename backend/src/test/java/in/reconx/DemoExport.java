package in.reconx;

import com.fasterxml.jackson.databind.*;
import java.nio.file.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Opt-in release generator. Never read from a running application or export case history.
@SpringBootTest(properties={"reconx.upload=false",
    "spring.datasource.url=jdbc:postgresql://127.0.0.1:5432/reconx_test?currentSchema=reconx_demo_export",
    "spring.flyway.default-schema=reconx_demo_export"})
@AutoConfigureMockMvc
@Transactional
class DemoExport {
    @Autowired MockMvc api;
    @Autowired ObjectMapper json;

    private JsonNode read(String path) throws Exception {
        return json.readTree(api.perform(get("/api/"+path)).andExpect(status().isOk())
            .andReturn().getResponse().getContentAsByteArray());
    }

    @Test void export(@Autowired JdbcTemplate db,@Autowired CsvImport importer) throws Exception {
        assertEquals("reconx_test.reconx_demo_export",db.queryForObject(
            "select current_database()||'.'||current_schema()",String.class));
        db.execute("lock table imports,import_rows,events,snapshots in exclusive mode");
        for(var table:java.util.List.of("events","imports","import_rows","snapshots","case_history"))
            assertEquals(0,db.queryForObject("select count(*) from "+table,Integer.class));
        for(var name:java.util.List.of("day3","day7"))importer.load(Path.of("../fixtures",name));
        var routes=json.createObjectNode();
        for(var key:java.util.List.of("dashboard","reconciliation","reconciliation/analytics","imports"))
            routes.set(key,read(key));
        assertFalse(routes.path("dashboard").path("enabled").asBoolean());
        assertEquals(2,routes.path("reconciliation").size());
        for(var batch:routes.path("reconciliation")){
            var key="reconciliation/"+batch.path("id").asLong();
            routes.set(key,read(key));
        }
        for(var source:routes.path("imports")){
            var key="imports/"+source.path("id").asLong();
            var rows=routes.putArray(key);
            for(int page=0;;page++){
                var data=read(key+"?page="+page);
                for(int i=0;i<Math.min(10,data.size());i++)rows.add(data.get(i));
                if(data.size()<=10)break;
            }
        }
        var events=routes.putArray("events");
        for(int page=0;;page++){
            var data=read("events?page="+page);
            for(int i=0;i<Math.min(10,data.size());i++)events.add(data.get(i));
            if(data.size()<=10)break;
        }
        assertEquals(routes.path("dashboard").path("stats").path("accepted").asInt(),events.size());
        // Keep the case exercise separate from the dashboard totals.
        var exercise=routes.putObject("simulation");
        for(var phase:java.util.List.of("initial","late")){
            importer.load(Path.of("../fixtures/day6",phase));
            var id=read("reconciliation").get(0).path("id").asLong();
            var report=read("reconciliation/"+id);
            assertEquals(phase.equals("initial")?"PENDING":"AMOUNT_MISMATCH",
                report.path("cases").path("CASE-601").path("status").asText());
            exercise.set(phase,report);
        }
        json.writeValue(Path.of("target/demo.json").toFile(),routes);
    }
}
