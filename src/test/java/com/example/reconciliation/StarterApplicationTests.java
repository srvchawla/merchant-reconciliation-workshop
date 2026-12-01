package com.example.reconciliation;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class StarterApplicationTests {
    @Autowired MockMvc mvc;

    @Test
    void healthIsPublic() throws Exception {
        mvc.perform(get("/api/health")).andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void missingAndInvalidTokensAreRejected() throws Exception {
        mvc.perform(get("/api/batches")).andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
        mvc.perform(get("/api/batches").header("Authorization", "Bearer invalid"))
            .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/reconciliation-runs").contentType("application/json")
                .content("{\"batchId\":\"batch-a\"}"))
            .andExpect(status().isUnauthorized());
        mvc.perform(get("/api/reconciliation-runs/unknown"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void batchesAreMerchantScopedAndExposeSourceRecords() throws Exception {
        mvc.perform(get("/api/batches").header("Authorization", "Bearer merchant-a-demo-token"))
            .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(2)))
            .andExpect(jsonPath("$[*].merchantId", everyItem(is("merchant-a"))))
            .andExpect(jsonPath("$[0].merchantRecords", hasSize(4)))
            .andExpect(jsonPath("$[0].providerRecords", hasSize(4)));
        mvc.perform(get("/api/batches").header("Authorization", "Bearer merchant-b-demo-token"))
            .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(1)))
            .andExpect(jsonPath("$[0].id").value("batch-b"));
    }

    @Test
    void malformedJsonUsesTheErrorContract() throws Exception {
        mvc.perform(post("/api/reconciliation-runs")
                .header("Authorization", "Bearer merchant-a-demo-token")
                .contentType("application/json").content("{"))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("BAD_REQUEST"));
    }
}
