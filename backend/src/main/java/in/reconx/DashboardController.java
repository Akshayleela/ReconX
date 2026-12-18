package in.reconx;

import java.io.*;
import java.nio.file.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api")
class DashboardController {
    private final JdbcTemplate db;
    private final CsvImport importer;
    private final boolean enabled;
    private static final Set<String> NAMES = Set.of("ledger.csv","network.csv","switch.csv","coverage.properties");

    DashboardController(JdbcTemplate db, CsvImport importer, @Value("${reconx.upload:false}") boolean enabled) {
        this.db = db;
        this.importer = importer;
        this.enabled = enabled;
    }

    private static final String COUNTS = """
        count(*) filter(where result='ACCEPTED') accepted,
        count(*) filter(where result='REJECTED') rejected,
        count(*) filter(where result='REPEATED') repeated,
        count(*) filter(where result='DEFERRED') deferred
        """;

    @GetMapping("/dashboard")
    Map<String,Object> dashboard() {
        return Map.of("enabled",enabled,
            "stats",db.queryForMap("select "+COUNTS+" from import_rows"),
            "sources",db.queryForList("select source,count(*) total from events group by source order by source"));
    }

    @GetMapping("/imports")
    List<?> history(@RequestParam(defaultValue="0") int page) {
        return db.queryForList("""
            select id,source,starts,ends,cutoff,declared_complete,complete,
            """+COUNTS+"""
             from imports left join import_rows on id=import_id
             group by id order by id desc limit 11 offset ?
            """,10L*Math.max(page,0));
    }

    @GetMapping("/imports/{id}")
    List<?> rows(@PathVariable long id,@RequestParam(defaultValue="0") int page) {
        return db.queryForList("""
            select line_no,event_id,result,reason from import_rows where import_id=?
            order by (result='REJECTED') desc,line_no limit 11 offset ?
            """,id,10L*Math.max(page,0));
    }

    @GetMapping("/events")
    List<?> events(@RequestParam(defaultValue="") String q,@RequestParam(defaultValue="") String source,
                   @RequestParam(defaultValue="0") int page) {
        return db.queryForList("""
            select payment_id,event_id,source,rrn,occurred_at,amount_paise::text amount,event_type,detail
            from events where (?='' or source=?) and
            (strpos(lower(payment_id),lower(?))>0 or strpos(lower(event_id),lower(?))>0 or strpos(rrn,?)>0)
            order by occurred_at desc,payment_id,source,event_id limit 11 offset ?
            """,source,source,q,q,q,10L*Math.max(page,0));
    }

    @PostMapping(value="/imports",headers="X-ReconX=local")
    ResponseEntity<?> upload(@RequestParam("files") MultipartFile[] files) throws Exception {
        if (!enabled) return ResponseEntity.status(403).build();
        Path dir = Files.createTempDirectory("reconx-");
        try {
            var missing = new HashSet<>(NAMES);
            for (var file : files) {
                String name = file.getOriginalFilename();
                if (!missing.remove(name) || file.isEmpty() ||
                    (name.equals("coverage.properties") && file.getSize()>65536))
                    return ResponseEntity.badRequest().body("Check file names, sizes and duplicates.");
                file.transferTo(dir.resolve(name));
            }
            if (!missing.isEmpty()) return ResponseEntity.badRequest().body("Missing "+missing);
            try {
                return ResponseEntity.ok(importer.load(dir));
            } catch (IOException | UncheckedIOException | IllegalArgumentException |
                     java.time.DateTimeException | NullPointerException ex) {
                return ResponseEntity.badRequest().body("Check CSV headers, UTF-8 encoding and coverage dates. No files imported.");
            }
        } finally {
            for (String name : NAMES) Files.deleteIfExists(dir.resolve(name));
            Files.deleteIfExists(dir);
        }
    }
}
