package in.reconx;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class SampleTest {
    @Test
    void servesOrderedEvidenceFromPostgres(@Autowired MockMvc mvc) throws Exception {
        mvc.perform(get("/api/sample")).andExpect(status().isOk())
            .andExpect(jsonPath("$.rrn").value("001234567890"))
            .andExpect(jsonPath("$.amountPaise").isString())
            .andExpect(jsonPath("$.amountPaise").value("240000"))
            .andExpect(jsonPath("$.networkCoveredUntil").value("2026-03-10T04:40:00Z"))
            .andExpect(jsonPath("$.events.length()").value(2))
            .andExpect(jsonPath("$.events[0].eventId").value("L-104"))
            .andExpect(jsonPath("$.events[1].status").value("Timeout"));
    }
}
