package in.reconx;

import java.nio.file.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties="reconx.upload=true")
@AutoConfigureMockMvc
@Transactional
class DashboardTest {
    @Test void uploadAndRead(@Autowired MockMvc mvc) throws Exception {
        var request = multipart("/api/imports");
        request.header("X-ReconX","local");
        for (var name : new String[]{"ledger.csv","switch.csv","network.csv","coverage.properties"})
            request.file(new MockMultipartFile("files",name,"text/plain",Files.readAllBytes(Path.of("../fixtures/day2",name))));
        mvc.perform(request).andExpect(status().isOk()).andExpect(jsonPath("$.size()").value(3));
        mvc.perform(request).andExpect(jsonPath("$.size()").value(0));
        mvc.perform(get("/api/dashboard")).andExpect(jsonPath("$.stats.accepted").value(6))
            .andExpect(jsonPath("$.stats.rejected").value(1)).andExpect(jsonPath("$.stats.repeated").value(1));
        mvc.perform(get("/api/events?q=0001&source=ledger"))
            .andExpect(header().string("Cache-Control","no-store"))
            .andExpect(jsonPath("$[0].amount").value("240000"));
        mvc.perform(multipart("/api/imports").file("files",new byte[0])
            .header("X-ReconX","local")).andExpect(status().isBadRequest());
    }
}
