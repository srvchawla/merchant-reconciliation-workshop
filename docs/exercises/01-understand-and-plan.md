# 1. Understand the starter and plan (15 minutes)

**Goal:** explain the supplied backend and approve a bounded plan, without
rebuilding the starter or implementing reconciliation yet.

## Step 1: open your workspace

Follow [Start here](../../README.md#start-here) in your own fork. In the Copilot
app, select that repository and create a coding session. Open its file/diff view
and locate `pom.xml`, `AGENTS.md`, `src/main`, `src/test`, and
`docs/api-contract.md`. Select **Plan** in the session's mode control before
submitting the following prompt. If labels differ, use your release's documented
planning mode; do not approve implementation yet.

## Step 2: copy this prompt

```text
We are doing exercise 1 of this repository's workshop. Work in this session's
workspace. The starter already exists; do not recreate or implement it.

Read README.md, AGENTS.md, docs/api-contract.md, docs/openapi.yaml, the Java
sources and baseline tests. Explain the request flow for health, demo auth,
merchant-scoped batch listing, and the two deliberate 501 reconciliation stubs.
Point to the relevant files. Identify what already works versus what remains.

Run ./mvnw -B test, if terminal execution is available and I approve it.
Do not install unrelated tooling or alter code to hide an environment failure.

Propose a small plan for exercise 2 only: reconciliation service, owner-aware
in-memory run store, create/detail endpoints and targeted tests. Keep the existing
JSON contract. Explain the five categories, exact-reference matching, currency
precedence, source preservation, summary invariants and run ownership. Separate
exercise 3's missing/blank batchId validation and duplicate rejection work.
Include a test where both currency and amount differ. No database, Docker,
external calls, credentials, frontend or production-auth redesign.
List uncertainties and stop for my plan review; do not modify files.
```

**What the agent does:** reads the actual repository, runs the existing baseline
when permitted, and proposes implementation steps. Read the output rather than
assuming every named feature is already implemented.

## Step 3: check the baseline yourself

In the session terminal, run the following if the agent has not already done so:

```sh
java -version
./mvnw -B test
```

Expect Java 17 and a passing test summary. Start the server in a separate terminal:

```sh
./mvnw spring-boot:run
```

Wait for the Spring startup message, then in a second terminal:

```sh
curl -i http://localhost:8080/api/health
curl -i -H 'Authorization: Bearer merchant-a-demo-token' http://localhost:8080/api/batches
bash scripts/check-api.sh baseline
```

Expect health `200`, merchant A's two batches with both source lists, merchant B's
data absent from A's response, and authenticated create/detail `501`. The script
also checks missing/invalid auth. **A `501` here is intentional, not a bug.**
Read the source lists: four records on each side produce five unique references,
not eight results. Stop this server with Ctrl+C before changing/restarting code.

## Step 4: inspect and refine the plan

Compare the plan with the contract's PAY-101 through PAY-105 table. If it proposes
floating-point amounts, sums USD and EUR, matches by amount, drops missing-side
records, or trusts a caller merchant ID, send:

```text
Revise the plan before implementation. Follow docs/api-contract.md exactly:
long minor amounts, exact reference union, null for a missing side, currency
before amount, no cross-currency sum, and server-derived merchant ownership.
Keep this exercise read-only and show the corrected acceptance criteria.
```

**Checkpoint / precise expected outcome:** unchanged source files, passing
baseline, observed working routes and deliberate stubs, and a reviewed plan you
can explain. Do not select implementation until exercise 2.

**What you learned:** how to ground an agent in a contract and a working starter;
how to distinguish observations, assumptions, and planned behavior.

**GitHub Copilot app features used:** repository coding session, Plan mode,
repository context, terminal/test execution with permission review.

Next: [2. Build reconciliation](02-build-reconciliation.md).
