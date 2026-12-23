package in.reconx;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties="reconx.upload=false")
@AutoConfigureMockMvc
class ReadOnlyTest {
    @Test void noImportsOrCaseHistory(@Autowired MockMvc mvc) throws Exception {
        mvc.perform(multipart("/api/imports").file("files",new byte[]{1}).header("X-ReconX","local"))
            .andExpect(status().isForbidden());
        mvc.perform(get("/api/cases?payment=GEN1")).andExpect(status().isNotFound());
        mvc.perform(get("/api/reconciliation")).andExpect(status().isOk())
            .andExpect(header().string("Cache-Control","no-store"));
    }
}
