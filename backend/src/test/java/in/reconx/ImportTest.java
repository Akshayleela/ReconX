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
    void duplicateAcrossChunks(@TempDir Path dir,@Autowired CsvImport importer,
                               @Autowired JdbcTemplate db) throws Exception {
        var base=Path.of("../fixtures/day2");
        for (String name:new String[]{"coverage.properties","switch.csv","network.csv"})
            Files.copy(base.resolve(name),dir.resolve(name));
        var lines=Files.readAllLines(base.resolve("ledger.csv"));
        var first=lines.get(1);
        try(var writer=Files.newBufferedWriter(dir.resolve("ledger.csv"))){
            writer.write(lines.getFirst()+"\n"+first+"\n");
            for(int i=1;i<=510;i++) writer.write(first.replace("L1,","E"+i+",")+"\n");
            writer.write(first+"\n"+first+"\n"+first.replace("240000","240001")+"\n");
        }
        var result=importer.load(dir);
        assertEquals(java.util.Map.of("ACCEPTED",511,"REPEATED",2,"REJECTED",1),result.get("ledger"));
        assertEquals("REJECTED",db.queryForObject("""
            select result from import_rows join imports on id=import_id
            where source='ledger' and line_no=515 and reason='Conflicting event ID'
            and rejected_payment_id='P1' and not complete
            """,String.class));
        assertTrue(importer.load(dir).isEmpty());
    }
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
