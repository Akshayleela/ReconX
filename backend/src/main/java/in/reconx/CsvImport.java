package in.reconx;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.security.MessageDigest;
import java.time.*;
import java.time.format.DateTimeParseException;
import java.util.*;
import org.apache.commons.csv.*;
import org.springframework.boot.*;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;

@Component
class CsvImport implements ApplicationRunner {
    private final JdbcTemplate db;
    private final Environment env;
    private static final Map<String,String> HEADERS = Map.of(
        "ledger","entry_type,original_event_id",
        "switch","kind,status",
        "network","outcome,failure_reason");

    private final CaseWorkflow workflow;

    CsvImport(JdbcTemplate db, Environment env, CaseWorkflow workflow) {
        this.workflow=workflow;
        this.db = db;
        this.env = env;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void run(ApplicationArguments args) throws Exception {
        if (args.containsOption("reconx.import")) {
            if (!"none".equals(env.getProperty("spring.main.web-application-type")))
                throw new IllegalArgumentException("Use batch mode");
            load(Path.of(env.getRequiredProperty("reconx.import")));
        }
    }

    @Transactional(propagation = Propagation.NESTED, rollbackFor = Exception.class)
    public Map<String,Map<String,Integer>> load(Path folder) throws Exception {
        Map<String,Map<String,Integer>> summary = new TreeMap<>();
        Properties config = new Properties();
        try (var reader = Files.newBufferedReader(folder.resolve("coverage.properties"))) {
            config.load(reader);
        }
        var cutoff = OffsetDateTime.parse(config.getProperty("cutoff"));
        Map<String,Long> inputs = new HashMap<>();
        for (String source : List.of("ledger","switch","network")) {
            var start = OffsetDateTime.parse(config.getProperty(source+".start", config.getProperty("start")));
            var end = OffsetDateTime.parse(config.getProperty(source+".end", config.getProperty("end")));
            String flag = config.getProperty(source+".complete","");
            if (!start.isBefore(end) || !Set.of("true","false").contains(flag))
                throw new IllegalArgumentException("Invalid coverage for "+source);
            var file = folder.resolve(source+".csv");
            if (Files.size(file) > 16_777_216) throw new IOException("File exceeds 16 MiB");
            byte[] bytes = Files.readAllBytes(file);
            String hash = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
            boolean complete = Boolean.parseBoolean(flag);
            var ids = db.queryForList("""
                insert into imports(source,sha256,starts,ends,cutoff,declared_complete,complete)
                values (?,?,?,?,?,?,?) on conflict do nothing returning id
                """, Long.class, source,hash,start,end,cutoff,complete,complete && !end.isAfter(cutoff));
            boolean replay = ids.isEmpty();
            if (replay) {
                inputs.put(source,db.queryForObject("""
                    select id from imports where (source,sha256,starts,ends,cutoff,declared_complete)
                    = (?,?,?,?,?,?)
                    """,Long.class,source,hash,start,end,cutoff,complete));
                System.out.println(source+" already imported");
                if (!Boolean.TRUE.equals(db.queryForObject("""
                    select exists(select 1 from import_rows where import_id=? and result='REJECTED'
                    and rejected_payment_id is null)
                    """,Boolean.class,inputs.get(source)))) continue;
            } else {
                inputs.put(source,ids.getFirst());
            }
            try (var parser = CSVFormat.DEFAULT.builder().setHeader().setSkipHeaderRecord(true)
                    .setIgnoreEmptyLines(false).get().parse(new InputStreamReader(
                        new ByteArrayInputStream(bytes), StandardCharsets.UTF_8.newDecoder()))) {
                String header = "event_id,payment_id,rrn,occurred_at,amount_paise,currency,"+HEADERS.get(source);
                if (!parser.getHeaderNames().equals(List.of(header.split(","))))
                    throw new IOException("Invalid header for "+source);
                var pending = new ArrayList<Line>(512);
                Map<String,Integer> counts = new TreeMap<>();
                for (CSVRecord row : parser) {
                    if (row.getRecordNumber()>100000) throw new IOException("Row limit exceeded");
                    String payment = row.size()>1 && !row.get(1).isBlank() ? row.get(1) : null;
                    if (replay) {
                        // The exact file hash and coverage matched. Restore only missing provenance.
                        if (payment!=null) db.update("""
                            update import_rows set rejected_payment_id=? where import_id=? and line_no=?
                            and result='REJECTED' and rejected_payment_id is null
                            """,payment,inputs.get(source),parser.getCurrentLineNumber());
                        continue;
                    }
                    Object[] event=null;
                    String reason=null;
                    try {
                        event = validate(source,row,start,end,cutoff);
                    } catch (IllegalArgumentException | DateTimeParseException e) {
                        reason = e instanceof NumberFormatException ? "Invalid amount" :
                            e instanceof DateTimeParseException ? "Invalid timestamp" : e.getMessage();
                    }
                    pending.add(new Line(parser.getCurrentLineNumber(),row.get(0),payment,event,reason));
                    if (pending.size()==512) flush(ids.getFirst(),pending,counts);
                }
                if (replay) continue;
                flush(ids.getFirst(),pending,counts);
                if (counts.containsKey("REJECTED")) db.update("update imports set complete=false where id=?",ids.getFirst());
                System.out.println(source+" "+counts);
                summary.put(source,counts);
            }
        }
        workflow.lock();
        var published=db.queryForList("insert into snapshots(ledger,switch_file,network) values (?,?,?) on conflict do nothing returning id",Long.class,
            inputs.get("ledger"),inputs.get("switch"),inputs.get("network"));
        if (!published.isEmpty()) workflow.published(published.getFirst());
        return summary;
    }

    private record Line(long number,String id,String payment,Object[] event,String reason) {}

    private void flush(long file,List<Line> lines,Map<String,Integer> counts) {
        if (lines.isEmpty()) return;
        // All rows in a chunk share one source. Consume each returned ID once, in CSV order.
        var params=new ArrayList<Object[]>();
        for (var line:lines) if (line.event()!=null) params.add(line.event());
        var inserted=new HashSet<String>();
        if (!params.isEmpty()) {
            String values=String.join(",",Collections.nCopies(params.size(),"(?,?,?,?,?,?,?,?,?)"));
            inserted.addAll(db.queryForList("insert into events values "+values+
                " on conflict do nothing returning event_id",String.class,flatten(params)));
        }
        params.clear();
        for (var line:lines) {
            String reason=line.reason();
            String result;
            if (reason!=null) result="REJECTED";
            else if (line.event()==null) result="DEFERRED";
            else if (inserted.remove(line.id())) result="ACCEPTED";
            else if (identical(line.event())) result="REPEATED";
            else {
                result="REJECTED";
                reason="Conflicting event ID";
            }
            counts.merge(result,1,Integer::sum);
            params.add(new Object[]{file,line.number(),line.id(),result,reason,reason!=null?line.payment():null});
        }
        String values=String.join(",",Collections.nCopies(params.size(),"(?,?,?,?,?,?)"));
        db.update("insert into import_rows(import_id,line_no,event_id,result,reason,rejected_payment_id) values "+
            values,flatten(params));
        lines.clear();
    }

    private static Object[] flatten(List<Object[]> rows) {
        return rows.stream().flatMap(Arrays::stream).toArray();
    }

    private Object[] validate(String source, CSVRecord r, OffsetDateTime start,
                        OffsetDateTime end, OffsetDateTime cutoff) {
        if (r.size()!=8 || r.get(0).isBlank() || r.get(1).isBlank() || r.get(2).isBlank())
            throw new IllegalArgumentException("Missing identifier or invalid field count");
        var time = OffsetDateTime.parse(r.get(3));
        if (time.isBefore(start) || !time.isBefore(end))
            throw new IllegalArgumentException("Outside coverage");
        if (time.isAfter(cutoff)) return null;
        long amount = Long.parseLong(r.get(4));
        if (amount<=0 || !"INR".equals(r.get(5))) throw new IllegalArgumentException("Invalid amount or currency");
        String type = r.get(6), detail = r.get(7);
        boolean valid = switch (source) {
            case "ledger" -> type.equals("DEBIT") && detail.isEmpty() ||
                type.equals("REVERSAL") && !detail.isBlank() && !detail.equals(r.get(0));
            case "switch" -> Set.of("TRANSFER","MERCHANT").contains(type) &&
                Set.of("SUCCESS","FAILED","TIMEOUT").contains(detail);
            default -> Set.of("CREDIT_CONFIRMED","FAILED","PENDING").contains(type);
        };
        if (!valid) throw new IllegalArgumentException("Invalid event fields");
        return new Object[]{source,r.get(0),r.get(1),r.get(2),time,amount,"INR",type,detail};
    }

    private boolean identical(Object[] fields) {
        return Boolean.TRUE.equals(db.queryForObject("""
            select exists(select 1 from events where
            (source,event_id,payment_id,rrn,occurred_at,amount_paise,currency,event_type,detail)
            = (?,?,?,?,?,?,?,?,?))
            """,Boolean.class,fields));
    }
}
