package in.reconx;

import java.nio.file.Path;
import java.nio.file.Files;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class ImportTest {
    @Test
    void rollbackAndReorder(@TempDir Path temp, @Autowired CsvImport importer,
                            @Autowired JdbcTemplate db) throws Exception {
        var folder = Path.of("../fixtures/day2");
        for (String name : new String[]{"coverage.properties","ledger.csv","switch.csv","network.csv"})
            Files.copy(folder.resolve(name),temp.resolve(name));
        var network = temp.resolve("network.csv");
        Files.writeString(network,"bad,header\n");
        assertThrows(java.io.IOException.class, () -> importer.load(temp));
        assertEquals(0,db.queryForObject("select count(*) from imports",Integer.class));
        var lines = Files.readAllLines(folder.resolve("network.csv"));
        java.util.Collections.swap(lines,1,2);
        Files.write(network,lines);
        importer.load(temp);
        importer.load(folder);
        assertEquals(6,db.queryForObject("select count(*) from events",Integer.class));
        assertEquals(250000L,db.queryForObject("select sum(amount_paise) from events where source='network'",Long.class));
    }
    @Test
    void replay(@Autowired CsvImport importer, @Autowired JdbcTemplate db) throws Exception {
        var folder = Path.of("../fixtures/day2");
        importer.load(folder);
        importer.load(folder);
        assertEquals(3, db.queryForObject("select count(*) from imports", Integer.class));
        assertEquals(6, db.queryForObject("select count(*) from events", Integer.class));
        assertEquals(1, db.queryForObject("select count(*) from import_rows where result='REJECTED'", Integer.class));
        assertEquals(1, db.queryForObject("select count(*) from import_rows where result='REPEATED'", Integer.class));
        assertEquals(250000L, db.queryForObject("select sum(amount_paise) from events where source='ledger'", Long.class));
    }
}
