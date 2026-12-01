# 3. Harden the boundaries (20 minutes)

**Goal:** reject invalid inputs without corrupting data, and prove that the new
endpoints do not leak across merchants.

## Step 1: ask for targeted hardening

Continue the same coding session. Paste:

```text
Implement exercise 3 only, using docs/api-contract.md and the current code.
First inspect existing behavior and tests; demo auth and scoped batch listing
already work. Do not redesign them or pretend we are adding production auth.

Complete validation for POST /api/reconciliation-runs:
- Missing body, malformed JSON, and missing/null/empty/whitespace-only batchId
  return HTTP 400 with {"code":"BAD_REQUEST","message":"..."}.
- Missing/invalid token stays 401 with the same JSON error shape.
- Unknown or other-merchant batch/run is 404 with identical NOT_FOUND code
  and message; do ownership lookup before revealing batch contents.
- Duplicate reference within merchantRecords OR within providerRecords returns
  422 DUPLICATE_REFERENCE before storing anything. One matching reference on
  opposite sides is normal. Do not silently overwrite, deduplicate, or add totals.
- Discrepancies in a valid batch remain successful HTTP 201 runs, not errors.

Add focused negative tests: all blank/missing variants; malformed JSON; auth on
both new routes; unknown and cross-tenant batch and run; duplicate merchant
fixture; duplicate provider fixture created only in a test. Prove rejected
duplicates leave no partial run, using a service/store-level test if necessary.
Retain exercise 2's positive tests and exact output. Avoid unnecessary public
endpoints for testing. Run ./mvnw -B test, report actual output and any remaining
contract gaps. Do not commit, push, open a PR, or add custom instructions/skills.
```

**What the agent does:** adds validation and meaningful regression tests around
the new logic. Some requirements may already work after exercise 2; retain and
verify that behavior rather than making unnecessary changes.

## Step 2: read tests as executable requirements

Open the app diff view, then the negative tests. Check that assertions verify
HTTP status **and** error JSON. A `404` with another merchant's details in its
message is still a failure. Verify duplicates on both sides are covered before
converting records into any map. A duplicate-key map exception accidentally
returning `500` is not acceptable. Do not remove the duplicate fixture.

Run:

```sh
./mvnw -B test
```

Expect the baseline, positive, and negative tests all to pass. If a mock/unit
test passes but the HTTP boundary is wrong, request a real HTTP/MockMvc
regression test rather than only adding another mock.

## Step 3: check actual HTTP behavior

Restart your server from the changed code:

```sh
./mvnw spring-boot:run
```

In a second terminal:

```sh
bash scripts/check-api.sh final
```

The script uses `curl` and extracts the create response's run ID without `jq`.
It checks status codes; **read the printed JSON** against the contract. The
new tests must verify JSON contents, preserved source records and count invariants.
Expected: `200` health/batches; `401` missing/invalid auth; `201` create;
`200` owner retrieval; `404` unknown and cross-merchant resources; `400` missing
or blank ID; `422` duplicate batch. No expected case should return `500` or `501`.
Stop this server with Ctrl+C when finished.

**Checkpoint / precise expected outcome:** all contract validation/error cases
covered, same five correct reconciliation results, no partial run on rejection,
no cross-merchant disclosure, passing tests and final HTTP status checks.

**What you learned:** how to prompt for failure modes, distinguish business
discrepancies from HTTP failures, preserve evidence rather than hide duplicates,
and test tenant isolation at the new endpoint boundaries.

**GitHub Copilot app features used:** follow-up coding prompts, targeted
test execution, terminal feedback, diff inspection.

Next: [4. Review and deliver](04-review-and-deliver.md).
