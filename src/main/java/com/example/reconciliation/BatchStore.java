package com.example.reconciliation;

import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Component;
import static com.example.reconciliation.Models.*;

@Component
public class BatchStore {
    private final List<Batch> batches = List.of(
        new Batch("batch-a", "merchant-a",
            List.of(new Payment("PAY-101", "USD", 10000),
                    new Payment("PAY-102", "USD", 7500),
                    new Payment("PAY-103", "USD", 5000),
                    new Payment("PAY-105", "USD", 4000)),
            List.of(new Payment("PAY-101", "USD", 10000),
                    new Payment("PAY-102", "USD", 7000),
                    new Payment("PAY-104", "USD", 2500),
                    new Payment("PAY-105", "EUR", 4000))),
        new Batch("batch-duplicates", "merchant-a",
            List.of(new Payment("DUP-1", "USD", 100),
                    new Payment("DUP-1", "USD", 200)),
            List.of(new Payment("DUP-1", "USD", 100))),
        new Batch("batch-b", "merchant-b",
            List.of(new Payment("B-1", "USD", 300)),
            List.of(new Payment("B-1", "USD", 300)))
    );

    public List<Batch> forMerchant(String merchantId) {
        return batches.stream().filter(batch -> batch.merchantId().equals(merchantId)).toList();
    }

    public Optional<Batch> find(String id, String merchantId) {
        return forMerchant(merchantId).stream().filter(batch -> batch.id().equals(id)).findFirst();
    }
}
