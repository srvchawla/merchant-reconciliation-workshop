# API contract: starter versus target

Base URL: `http://localhost:8080`. JSON requests and responses.
The [OpenAPI file](openapi.yaml) describes the completed target, with `501`
responses documenting the starter stubs. It is a contract, not generated proof
that the target has been implemented.

## Already working

`GET /api/health` is public and returns `200 {"status":"UP"}`.

All other `/api/` routes require exactly one of these illustrative bearer tokens:

| Header | Server-derived merchant |
|---|---|
| `Authorization: Bearer merchant-a-demo-token` | `merchant-a` |
| `Authorization: Bearer merchant-b-demo-token` | `merchant-b` |

Missing/invalid tokens return `401` with an `ApiError` JSON body. Never accept a
merchant ID from the caller as proof of ownership. This is demonstration auth,
not OAuth, not production security, and not a place for real tokens.

`GET /api/batches` returns an array of the authenticated merchant's complete input
batches, including `id`, `merchantId`, `merchantRecords`, and `providerRecords`.
Merchant A sees `batch-a` and `batch-duplicates`; merchant B sees only `batch-b`.
Each source payment has `reference`, `currency`, and `amountMinor` (Java `long`).
The lists retain duplicates so validation can detect rather than hide them.
There is no upload or batch-creation endpoint in scope.

## Starter stubs (intentional)

With valid auth, `POST /api/reconciliation-runs` with a well-formed body such as
`{"batchId":"batch-a"}`, and `GET /api/reconciliation-runs/anything`, return
`501 {"code":"NOT_IMPLEMENTED","message":"..."}`.
Malformed JSON already returns `400`. Missing/blank batch ID validation and
resource ownership checks for these new run operations are exercises 2-3.
The existing baseline suite does not pin the stubs to `501`: replace their
behavior, not the working health/auth/list behavior.

## Completed target (exercises 2-3)

### Create: `POST /api/reconciliation-runs`

Body: `{"batchId":"batch-a"}`. Do not accept source records or a merchant identity
in the request. Resolve the seeded batch with the authenticated merchant.
Return `201` with a fresh nonempty opaque URL-safe string `id` (letters, digits,
hyphens or underscores; a UUID is fine), `batchId`, `summary`,
and `results`. Repeated valid POSTs create distinct runs; idempotency is not in scope.
Keep the owner internally in the in-memory run store, not as a caller input.
Do not leak another merchant's data.

One result per **exact**, case-sensitive reference in the union of both sides.
Do not trim, normalize, or fuzzy-match references. Validate duplicates within
each side first (a reference appearing once on each side is normal).
For valid data use this precedence:

1. No merchant record: `MISSING_MERCHANT`.
2. No provider record: `MISSING_PROVIDER`.
3. Both present, currency differs: `CURRENCY_MISMATCH` (even if amounts also differ).
4. Same currency, amount differs: `AMOUNT_MISMATCH`.
5. Otherwise: `MATCHED`.

Preserve both original source records in each result. A missing side is JSON
`null`, not an invented zero payment. Return results sorted by reference for a
predictable UI. Do not aggregate money across currencies.

For `batch-a`, the exact target is:

| Reference | Merchant input | Provider input | Status |
|---|---|---|---|
| PAY-101 | USD 10000 | USD 10000 | MATCHED |
| PAY-102 | USD 7500 | USD 7000 | AMOUNT_MISMATCH |
| PAY-103 | USD 5000 | absent | MISSING_PROVIDER |
| PAY-104 | absent | USD 2500 | MISSING_MERCHANT |
| PAY-105 | USD 4000 | EUR 4000 | CURRENCY_MISMATCH |

Example response (the actual run ID varies):

```json
{
  "id": "example-run-id",
  "batchId": "batch-a",
  "summary": {
    "total": 5,
    "matched": 1,
    "discrepancies": 4,
    "amountMismatch": 1,
    "missingProvider": 1,
    "missingMerchant": 1,
    "currencyMismatch": 1
  },
  "results": [
    {"reference":"PAY-101","status":"MATCHED","merchantRecord":{"reference":"PAY-101","currency":"USD","amountMinor":10000},"providerRecord":{"reference":"PAY-101","currency":"USD","amountMinor":10000}},
    {"reference":"PAY-102","status":"AMOUNT_MISMATCH","merchantRecord":{"reference":"PAY-102","currency":"USD","amountMinor":7500},"providerRecord":{"reference":"PAY-102","currency":"USD","amountMinor":7000}},
    {"reference":"PAY-103","status":"MISSING_PROVIDER","merchantRecord":{"reference":"PAY-103","currency":"USD","amountMinor":5000},"providerRecord":null},
    {"reference":"PAY-104","status":"MISSING_MERCHANT","merchantRecord":null,"providerRecord":{"reference":"PAY-104","currency":"USD","amountMinor":2500}},
    {"reference":"PAY-105","status":"CURRENCY_MISMATCH","merchantRecord":{"reference":"PAY-105","currency":"USD","amountMinor":4000},"providerRecord":{"reference":"PAY-105","currency":"EUR","amountMinor":4000}}
  ]
}
```

`total = results.size = matched + discrepancies`.
`discrepancies = amountMismatch + missingProvider + missingMerchant + currencyMismatch`.
Each result contributes to exactly one category. `batch-b` produces total 1,
matched 1, discrepancies 0.

### Retrieve: `GET /api/reconciliation-runs/{id}`

Return `200` and the same stored run body for its owner. Unknown IDs and IDs
belonging to a different merchant both return the same `404` error shape/message.
Runs last only for this process. Restarting clears runs and restores seed inputs.

### Errors

All expected errors have `{"code":"UPPER_SNAKE_CASE","message":"human-readable text"}`.
Do not return stack traces or the other merchant's identifiers. Use identical
`NOT_FOUND` code and message for unknown and cross-merchant resources.

| HTTP | Code | When |
|---|---|---|
| 400 | BAD_REQUEST | Missing body, malformed JSON, missing/null/empty/whitespace-only `batchId` |
| 401 | UNAUTHORIZED | Missing or invalid demo token (already implemented) |
| 404 | NOT_FOUND | Unknown or cross-merchant batch/run |
| 422 | DUPLICATE_REFERENCE | Duplicate reference within either side of a batch |
| 501 | NOT_IMPLEMENTED | Starter stubs only; removed as exercises are implemented |

Reject duplicates before creating/storing a run; never silently overwrite one.
The seeded `batch-duplicates` has two merchant `DUP-1` records. Also test duplicate
provider inputs with a unit-test fixture. No new public fixture endpoint is needed.
Validation failures must not leave partial runs in storage.

## Scope and next-day frontend

Keep the supplied model field names and JSON types. Add a small reconciliation
service and owner-aware in-memory run storage; do not add a DB, event bus,
external SDK, production authentication, refund/fee logic, or frontend.
Document the base URL, bearer header, create/detail flow, status labels, empty/error
states, and reset behavior in your delivery. Browser calls from another origin
will need explicit CORS configuration later; do not use `*` as a workshop shortcut.
