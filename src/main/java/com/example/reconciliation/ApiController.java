package com.example.reconciliation;

import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import static com.example.reconciliation.Models.*;

@RestController
@RequestMapping("/api")
public class ApiController {
    private final BatchStore batches;

    public ApiController(BatchStore batches) {
        this.batches = batches;
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "UP");
    }

    @GetMapping("/batches")
    public List<Batch> batches(@RequestAttribute(DemoAuthFilter.MERCHANT_ATTRIBUTE) String merchantId) {
        return batches.forMerchant(merchantId);
    }

    @PostMapping("/reconciliation-runs")
    @ResponseStatus(HttpStatus.NOT_IMPLEMENTED)
    public ApiError create(@RequestBody CreateRunRequest request) {
        return new ApiError("NOT_IMPLEMENTED", "Implement run creation in exercise 2");
    }

    @GetMapping("/reconciliation-runs/{id}")
    @ResponseStatus(HttpStatus.NOT_IMPLEMENTED)
    public ApiError detail(@PathVariable String id) {
        return new ApiError("NOT_IMPLEMENTED", "Implement run retrieval in exercise 2");
    }
}
