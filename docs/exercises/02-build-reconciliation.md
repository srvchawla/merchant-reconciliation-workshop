# 2. Build reconciliation (30 minutes)

**Goal:** implement the happy path and preserve ownership while keeping the API
contract stable. Start with the reviewed plan from exercise 1.

## Step 1: approve a bounded implementation

In the same Copilot app session, approve the plan using its plan approval control
and continue with implementation (or switch to an interactive coding mode in
your version). Review native tool permission requests before approving. Paste:

```text
Implement exercise 2 now, following our reviewed plan and docs/api-contract.md.
Do not implement the optional context exercise or add infrastructure.

Use the existing models and BatchStore. Add a small reconciliation service and
owner-aware, thread-safe in-memory run storage. Replace the POST and GET 501
stubs with working create/detail endpoints; remove their 501 annotations.
POST accepts {"batchId":"batch-a"}, resolves the batch with the authenticated
merchant from DemoAuthFilter, returns HTTP 201 and a fresh URL-safe opaque id
(UUID is fine), batchId, summary, results. Never accept caller-supplied ownership.
Store the owner internally; GET returns the stored body only to its owner.
Unknown and cross-merchant batches/runs both return 404 with the same NOT_FOUND
code and message, not a revealing 403. Repeated POSTs create distinct runs.

For unique input references: produce one result per exact case-sensitive
reference in the union, sorted by reference. Preserve original merchantRecord
and providerRecord; absent side must be null. Missing side classification comes
first; for two present records currency mismatch precedes amount mismatch.
Use long minor amounts and never sum money across currencies.
batch-a must produce total=5, matched=1, discrepancies=4, and exactly one each of
AMOUNT_MISMATCH, MISSING_PROVIDER, MISSING_MERCHANT, CURRENCY_MISMATCH.
The total and all category counts must agree with the results.

Add focused unit tests for all five statuses, a case with both currency and
amount mismatch, exact-reference behavior, retained source values/nulls and
summary invariants. Add HTTP tests for 201 creation, same-body 200 retrieval,
unknown/cross-merchant 404, and distinct run IDs. Keep existing baseline tests
green. Run ./mvnw -B test and report actual output and changed files.

Exercise 3 will add complete missing/blank batchId validation, duplicate-input
rejection on either source side, and negative regression coverage. Do not claim
those are complete yet. Never silently overwrite duplicates as a final design.
Stop after this scope; do not commit, push or open a PR.
```

**What the agent does:** edits the stubs, introduces a small service/store, and
writes/tests the defined behavior. It may make several attempts. A green check
or a confident summary is not a substitute for reading the actual diff.

## Step 2: inspect the diff

Open the app's diff view. Read the algorithm, owner lookup, storage, and tests.
Ensure the fixture data was not altered to make results pass. Inspect that
`@ResponseStatus(NOT_IMPLEMENTED)` was removed when replacing each stub.
Check the source records for PAY-102 and PAY-105 are retained, not rewritten to
agree. Confirm authentication still covers the new routes.

Run in the session terminal:

```sh
./mvnw -B test
git diff --stat
```

Expected: all baseline and new tests pass, no frontend/DB dependencies, only
relevant backend/test changes. If an assertion fails, ask for a fix without
loosening the contract:

```text
Investigate the failing test output. Explain the actual cause, fix the
implementation or a demonstrably incorrect test without changing the contract,
and rerun the affected tests plus the baseline suite. Do not delete assertions
or modify seed values to make the test pass.
```

## Step 3: exercise the API

Start a fresh server with `./mvnw spring-boot:run`, then run:

```sh
curl -i -H 'Authorization: Bearer merchant-a-demo-token' \
  -H 'Content-Type: application/json' \
  -d '{"batchId":"batch-a"}' http://localhost:8080/api/reconciliation-runs
```

Expect HTTP `201`, an opaque `id`, and the exact summary/results in the
[contract](../api-contract.md). Copy **your actual `id` value** from the response
and replace `RUN_ID_FROM_RESPONSE` below (the example is not a literal ID):

```sh
curl -i -H 'Authorization: Bearer merchant-a-demo-token' \
  http://localhost:8080/api/reconciliation-runs/RUN_ID_FROM_RESPONSE
curl -i -H 'Authorization: Bearer merchant-b-demo-token' \
  http://localhost:8080/api/reconciliation-runs/RUN_ID_FROM_RESPONSE
```

Expect the same run with `200` for A, `404` for B. Do not restart between creation
and retrieval: memory is intentionally ephemeral. Stop your server with Ctrl+C.
The `baseline` checker now intentionally fails its old `501` expectations; the
`final` checker is for **after exercise 3**.

**Checkpoint / precise expected outcome:** create/detail no longer return `501`
for valid owned requests, PAY-101..105 match all five expected categories,
summaries agree, retrieval preserves the run, merchant B cannot see A's run,
and tests pass. Missing/blank validation and duplicates remain exercise 3 work.

**What you learned:** how precise acceptance criteria guide agent implementation,
how to check domain logic and tenancy rather than just compilation, and how an
in-memory API can remain stable for a later frontend.

**GitHub Copilot app features used:** plan approval, coding agent session,
permission-aware terminal/test execution, file diff inspection, iterative prompts.

Next: [3. Harden the boundaries](03-harden-boundaries.md).
