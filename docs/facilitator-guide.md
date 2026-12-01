# Facilitator guide

This file is for the workshop leader, not the participant path.

## Schedule (90 minutes)

| Time | Activity |
|---|---|
| 0-5 | Orientation: fake-data scenario, fork ownership, app workspace and approvals |
| 5-20 | Exercise 1: baseline, contract walkthrough, plan (downloads in this window) |
| 20-50 | Exercise 2: implementation and positive tests |
| 50-70 | Exercise 3: negative tests, duplicate handling, tenant boundaries |
| 70-85 | Exercise 4: review, evidence, local commit, frontend handoff |
| 85-90 | Q&A |

Optional context exercise is 20-30 minutes after the session, not a fifth core
exercise crammed into the 90 minutes. Highlight both the "What you learned" and
"GitHub Copilot app features used" blocks when closing each exercise.

## Before the room arrives

Rehearse from a fresh fork/session on the same host type attendees will use.
Confirm app sign-in, permissions, policy and any account usage limits. Run
`java -version` (17), `./mvnw -B test`, then the service and baseline HTTP checker.
Warm Maven downloads in prepared environments. Do not imply no downloads are
needed. Verify a Codespace build separately if offering that route: its existence
does not prove desktop-app remote attachment is supported.

This repo intentionally ships no reference implementation, pre-completed skill,
or full custom-instructions file. Do not ask the agent to regenerate scaffolding.
Keep production names, tokens, customer data and internal PayPal logic out of
prompts and screenshots. The public fake tokens are teaching fixtures, not a
security strategy. Keep forwarded ports private.

## Demo cues

Exercise 1: show actual source fixtures and distinguish `501` from a failure in
setup. In Plan mode, reject a plan that sums USD/EUR or skips ownership.
Exercise 2: compare the generated five results with the contract table; inspect
both the implementation and tests. Currency-before-amount needs an extra test
where both values differ because PAY-105 alone does not demonstrate precedence.
Exercise 3: show how a map can hide duplicates; require 422 on either side and no
partial write. Demo auth/listing already work: harden the new routes, not a fake
production-auth migration.
Exercise 4: inspect the diff and actual terminal output before git actions. A
local commit is sufficient. Remote delivery is explicitly opt-in to attendees'
own forks, never to the shared workshop upstream. Self-assessment is not an
independent code review.

## Recovery and known gotchas

- **Permissions denied/unattended execution:** switch to an interactive session
  and let the user approve the requested operation. Do not bypass denials.
- **Wrong Java:** use a JDK 17 and set `JAVA_HOME`; `java` on PATH and Maven's
  selected JVM must agree. Check `./mvnw -version`. Do not "fix" the project to
  require the newest JDK available on a leader's machine. If a machine-level
  Maven startup script overrides the selected JDK, check with
  `MAVEN_SKIP_RC=true ./mvnw -version` after setting `JAVA_HOME` to JDK 17.
- **Dependency downloads fail:** inspect proxy/network errors for Maven Central.
  Use the prepared Java environment if permitted; do not claim tests passed.
- **Port occupied:** use another port and `BASE_URL`; do not kill shared processes.
  Stop only a server you started. Ensure tests, source edits and server all refer
  to the same workspace. A stale server commonly still returns `501`.
- **Baseline checker fails after implementation:** it intentionally expects
  `501`; use `final` after exercise 3. The checker verifies status codes, while
  implementation tests and human inspection must prove JSON contents.
- **Run disappears:** restart resets in-memory storage. Create again and use the
  new ID; do not copy the example contract ID into requests.
- **Agent expands scope:** restate the current exercise and contract. Reject DB,
  authentication redesigns, upload endpoints, frontend/CORS shortcuts and real
  payment calls.
- **Attendee falls behind:** have them finish the current checkpoint instead of
  claiming completion of all steps. Pair for review if useful; do not silently
  supply a completed solution and call it a starter.
- **Instruction/skill not loaded:** inspect correct paths and YAML, start a new
  supported session, check discovery. Manual reading is a fallback, not proof
  of native skill invocation. Consult docs/copilot-reference.md.

## Next-day frontend readiness

Retain OpenAPI shapes and field names, demo ownership, JSON errors, sorting and
reset semantics. Record actual base URL/port and tests. Tomorrow add a narrowly
allowed browser origin only after the actual frontend URL is known. No wildcard
CORS or public deployment with demo auth. The optional context follow-up should
encode these concrete lessons, not generic "write clean code" instructions.
