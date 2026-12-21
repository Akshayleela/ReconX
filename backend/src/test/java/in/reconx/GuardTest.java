package in.reconx;

import java.nio.file.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import com.fasterxml.jackson.databind.*;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class GuardTest {
    @Test void calendar(@Autowired CsvImport importer,@Autowired Reports reports,
            @Autowired ObjectMapper json,@Autowired JdbcTemplate db,@TempDir Path dir) throws Exception {
        Path base=Path.of("../fixtures/day7");
        importer.load(base);
        importer.load(base);
        for(int pass=0;pass<2;pass++){
            var report=reports.report(db.queryForObject("select max(id) from snapshots",Long.class));
            JsonNode rows=json.valueToTree(report).path("reversals");
            assertEquals(6,rows.size());
            assertEquals("20000",rows.path("RG-1").path("estimate").asText());
            assertEquals("DUE_TODAY",rows.path("RG-2").path("status").asText());
            assertEquals("LATE_RETURN",rows.path("RG-3").path("status").asText());
            assertEquals("10000",rows.path("RG-3").path("estimate").asText());
            assertEquals("UPCOMING",rows.path("RG-4").path("status").asText());
            assertEquals("UNKNOWN",rows.path("RG-6").path("status").asText());
            assertTrue(rows.path("RG-6").path("estimate").isNull());
            long sum=0;
            for(var row:rows)sum+=row.path("estimate").asLong();
            assertEquals(40000,sum);
            assertEquals("125000",report.reviewPaise());
            if(pass==0){
                Files.copy(base.resolve("coverage.properties"),dir.resolve("coverage.properties"));
                for(String file:List.of("ledger.csv","switch.csv","network.csv")){
                    var lines=Files.readAllLines(base.resolve(file));
                    Collections.reverse(lines.subList(1,lines.size()));
                    Files.write(dir.resolve(file),lines);
                }
                importer.load(dir);
            }
        }
    }
}
