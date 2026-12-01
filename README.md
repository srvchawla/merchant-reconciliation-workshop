# Merchant reconciliation workshop

**Build a backend with GitHub Copilot in 90 minutes.** Start from a working Java
service, plan a change, implement reconciliation, strengthen its boundaries, and
review and commit your work. You write the requirements and inspect the evidence;
the agent helps with code and tests.

This workshop is for backend engineers using the **GitHub Copilot desktop app**.
It uses illustrative, fake merchant/payment data only. It is not a description of
PayPal's internal systems and makes no production-readiness claim.

## What is already here?

Java 17, Spring Boot, a real Maven Wrapper, seeded in-memory batches, demo
authentication, passing baseline tests, and an API contract. **Reconciliation is
deliberately not implemented.** Its two endpoints return HTTP `501` until exercise 2.
There is no database, Docker requirement for local use, real payment integration,
credential setup, or frontend.

| Route | Starter | After the core exercises |
|---|---|---|
| `GET /api/health` | `200`, public | unchanged |
| `GET /api/batches` | `200`, merchant-scoped source records | unchanged |
| `POST /api/reconciliation-runs` | authenticated `501` stub | `201`, stored run and results |
| `GET /api/reconciliation-runs/{id}` | authenticated `501` stub | `200` for an owned run |

## Start here

1. Sign in to the GitHub Copilot app with an account that can use Copilot. Your
   organization's policy, subscription limits, network, OS, and app availability
   can affect which execution environments and features you can use.
2. **Fork this repository into your own GitHub namespace.** In the app, add/open
   **your fork**, then start a repository coding session. Use the app's local
   workspace unless your workshop environment explicitly supplies another option.
   The app may create an isolated worktree; run commands in that session's
   workspace, not a different clone. You do not need to recreate this starter.
3. Use a terminal in that workspace (or ask the agent to execute the commands).
   You need a **JDK 17**, Git, and `curl`. You do not need a global Maven install.
   The first Maven run needs internet access to Maven Central and may take a few
   minutes. Verify both `java -version` and `./mvnw -version` report 17; set
   `JAVA_HOME` to your JDK 17 if needed.
4. Run:

   ```sh
   ./mvnw -B test
   ./mvnw spring-boot:run
   ```

   Windows without a Unix-like shell: use `mvnw.cmd -B test` and
   `mvnw.cmd spring-boot:run`; the supplied `.sh` request scripts require Bash
   (for example Git Bash). The Copilot app's supported platforms may differ.

5. Leave the service terminal open. In a second terminal in the **same workspace**:

   ```sh
   curl -i http://localhost:8080/api/health
   bash scripts/check-api.sh baseline
   ```

   Expected: tests pass, health is `{"status":"UP"}`, and the baseline request
   checks pass including the intentional `501` responses. Stop your service with
   Ctrl+C when finished. Do not stop other users' processes if a port is occupied;
   use `./mvnw spring-boot:run -Dspring-boot.run.arguments=--server.port=8081`
   and `BASE_URL=http://localhost:8081 bash scripts/check-api.sh baseline`.

### Optional prepared environment

The **Code > Codespaces** menu on your fork can create a Java 17 devcontainer using
[the included configuration](.devcontainer/devcontainer.json). Its creation
command runs the baseline tests; it does **not** start the server. Run
`./mvnw spring-boot:run` inside the Codespace, then wait for the startup log and
check health from its terminal. Port 8080 is forwarded for your own inspection.
Keep port visibility **private**: these published demo tokens are not real security.
Codespaces requires eligibility, quota/billing, and network access. Local Java
does not require containers. Do not assume the Copilot desktop app automatically
attaches to a Codespace: use only an execution host your app/account actually
supports, or stay local. Commands must run alongside the code being edited.

## Four core exercises

The 90-minute path is: 5-minute orientation, the four exercises below (80 minutes),
then 5 minutes for Q&A. First-run downloads are included in exercise 1; a prepared
environment helps if your network is slow.

| Exercise | Time | What you will learn | GitHub Copilot app features used |
|---|---:|---|---|
| [1. Understand and plan](docs/exercises/01-understand-and-plan.md) | 15 min | Ground a plan in an existing codebase and contract | Repository session, Plan mode, code context, terminal |
| [2. Build reconciliation](docs/exercises/02-build-reconciliation.md) | 30 min | Turn acceptance criteria into implementation and tests | Plan approval, coding agent session, diff, test execution |
| [3. Harden the boundaries](docs/exercises/03-harden-boundaries.md) | 20 min | Validate inputs, reject duplicates, isolate merchants | Iterative agent prompts, targeted tests, diff inspection |
| [4. Review and deliver](docs/exercises/04-review-and-deliver.md) | 15 min | Inspect evidence and produce a frontend-ready handoff | Diff review, terminal checks, git delivery; optional own-fork PR |

Afterward, independently:
[**Optional follow-up: reusable repository context**](docs/exercises/05-repository-context.md)
(20-30 minutes). Author real shared custom instructions and a reusable skill;
neither is required for the core workshop.

## Contract and checkpoints

- [API contract and exact expected reconciliation](docs/api-contract.md)
- [OpenAPI 3.0 specification](docs/openapi.yaml) (target behavior; stubs marked)
- [Baseline/final request checker](scripts/check-api.sh)
- [Official feature references and environment caveats](docs/copilot-reference.md)

Use `Authorization: Bearer merchant-a-demo-token` for merchant A, and
`Authorization: Bearer merchant-b-demo-token` for merchant B. These are **public,
fake tokens**, mapped server-side solely to demonstrate isolation. Never replace
them with real credentials for this workshop.

All data and future runs are in memory and disappear on restart. A successful
run with discrepancies is still a successful request, not an HTTP error. Money
uses integer minor units, never floating point or a total across currencies.
Tomorrow's frontend will consume this API's stable JSON contract; there is no
frontend work today and no wildcard CORS enabled. Configure an explicit trusted
frontend origin only when integrating it.

## Workshop checks

The project extension provides a **Workshop checks** canvas for tracking exercise
progress and recording input-validation, error-handling, UI, and automated-check
outcomes. It uses a dark, colorful dashboard. The checklist is a starter template;
adapt it to the current exercise. The canvas records results but does not execute
tests. Progress is saved in the user's Copilot extension data, outside the checkout.
