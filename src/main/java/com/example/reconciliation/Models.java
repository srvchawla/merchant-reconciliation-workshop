package com.example.reconciliation;

import java.util.List;

public final class Models {
    private Models() {}

    public record Payment(String reference, String currency, long amountMinor) {}
    public record Batch(String id, String merchantId, List<Payment> merchantRecords,
                        List<Payment> providerRecords) {}
    public record CreateRunRequest(String batchId) {}
    public enum ResultStatus {
        MATCHED, AMOUNT_MISMATCH, MISSING_PROVIDER, MISSING_MERCHANT, CURRENCY_MISMATCH
    }
    public record Result(String reference, ResultStatus status, Payment merchantRecord,
                         Payment providerRecord) {}
    public record Summary(int total, int matched, int discrepancies, int amountMismatch,
                          int missingProvider, int missingMerchant, int currencyMismatch) {}
    public record Run(String id, String batchId, Summary summary, List<Result> results) {}
    public record ApiError(String code, String message) {}
}
