package in.reconx;

import com.fasterxml.jackson.databind.*;
import java.nio.file.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

@SpringBootTest(properties="reconx.upload=true")
@AutoConfigureMockMvc
@Transactional
class CaseTest {
    @Autowired CsvImport importer;
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired JdbcTemplate db;

    long latest(){ return db.queryForObject("select max(id) from snapshots",Long.class); }

    JsonNode read() throws Exception {
        var res=mvc.perform(get("/api/cases").param("payment","RX-3")).andReturn().getResponse();
        assertEquals(200,res.getStatus());
        return json.readTree(res.getContentAsByteArray());
    }

    void write(long batch,int revision,String action,String text,int status) throws Exception {
        var payload=Map.of("payment","RX-3","batch",batch,"revision",revision,"action",action,"text",text);
        var res=mvc.perform(post("/api/cases").header("X-ReconX","local")
            .contentType("application/json").content(json.writeValueAsBytes(payload))).andReturn().getResponse();
        assertEquals(status,res.getStatus());
    }

    @Test void workflow(@TempDir Path temp) throws Exception {
        Path base=Path.of("../fixtures/day3");
        importer.load(base);
        long original=latest();
        write(original,0,"RESOLVE","Premature",400);
        write(original,0,"START","",200);
        write(original,1,"NOTE","Asked for credit confirmation",200);
        write(original,1,"NOTE","Stale",409);
        write(original,2,"DISMISS","  ",400);
        write(original,2,"DISMISS","Duplicate alert",200);
        importer.load(base);
        assertEquals("DISMISSED",read().path("state").asText());
        for(String name:List.of("ledger.csv","switch.csv","network.csv","coverage.properties"))
            Files.copy(base.resolve(name),temp.resolve(name));
        var network=temp.resolve("network.csv");
        var lines=Files.readAllLines(network);
        Collections.reverse(lines.subList(1,lines.size()));
        Files.write(network,lines);
        importer.load(temp);
        assertEquals(3,read().path("history").size());
        Files.writeString(network,"DN3,RX-3,00003,2026-03-12T10:05:00+05:30,26000,INR,CREDIT_CONFIRMED,\n",StandardOpenOption.APPEND);
        importer.load(temp);
        var result=read();
        assertEquals("OPEN",result.path("state").asText());
        assertEquals(4,result.path("history").size());
        assertEquals("REOPEN",result.path("history").get(0).path("action").asText());
        assertEquals("Duplicate alert",result.path("history").get(1).path("text").asText());
        write(original,4,"START","",409);
        write(latest(),4,"START","",200);
        write(latest(),5,"RESOLVE","Posting corrected",200);
        importer.load(temp);
        var config=temp.resolve("coverage.properties");
        Files.writeString(config,Files.readString(config).replace("cutoff=2026-03-13T00:00:00","cutoff=2026-03-12T22:00:00"));
        importer.load(temp);
        assertEquals("RESOLVED",read().path("state").asText());
        assertEquals(6,read().path("history").size());
        mvc.perform(get("/api/cases").param("batch",String.valueOf(original)))
            .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$[0].state").value("RESOLVED"));
    }
}
