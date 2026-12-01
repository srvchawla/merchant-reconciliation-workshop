# Optional follow-up: reusable repository context (20-30 minutes)

This is **outside the 90-minute core workshop**. Complete exercises 1-4 first.
No custom instructions or skills are required to get the starter running.

**Goal:** turn lessons from your implementation into verified shared context,
then exercise a real repository-local skill.

## Step 1: understand the two mechanisms

| Mechanism | Location you will create | Purpose |
|---|---|---|
| Repository custom instructions | `.github/copilot-instructions.md` | Always-on shared rules in supported clients: structure, invariants, build/test commands |
| Agent skill | `.github/skills/verify-reconciliation/SKILL.md` | A focused procedure loaded/invoked when a verification task is relevant |

`AGENTS.md` is the minimal existing baseline. Do not replace it or create
contradictory rules. This starter intentionally contains neither completed
custom instructions nor an installed skill: **you author them in this exercise**.
The [official references](../copilot-reference.md) explain support and discovery;
client versions and policies vary.

## Step 2: author from repository evidence

In your Copilot app repository session, paste:

```text
Do the optional repository-context exercise, not a backend feature change.
Inspect the actual implementation, tests, README, AGENTS.md and API contract.

Create .github/copilot-instructions.md with concise repository-wide rules:
Java 17, actual source/test layout, exact ./mvnw -B test and
./mvnw spring-boot:run commands, long minor amounts, no money sums across
currencies, exact reference matching, currency before amount, preserve source
records, server-derived tenant ownership, consistent error shape, reject
duplicates before storage, fake data only, no infrastructure or frontend.
Keep it consistent with AGENTS.md. Do not claim unsupported behavior.

Create one real repository-local skill at
.github/skills/verify-reconciliation/SKILL.md with valid YAML frontmatter:
name: verify-reconciliation
description: Verify reconciliation API changes against the workshop contract;
  use when reviewing or validating reconciliation behavior.

Its body must define a reusable verification workflow, not vague coding advice:
inspect docs/api-contract.md and current diff; run ./mvnw -B test; confirm all
five seeded outcomes/count invariants, source preservation, currency precedence,
400/401/404/422 errors, duplicates on either side and merchant isolation; if a
service is already running confirm which workspace/version owns it before
using BASE_URL=http://localhost:8080 bash scripts/check-api.sh final; otherwise
request permission to start a helper, wait for health, run the checker and
stop only that helper. Never kill another process or overwrite a port.
Report exactly what ran, failures, unavailable checks and remaining limitations.
Do not silently treat 501 as acceptable after the core exercises.
Do not add tool permission grants, secrets or machine-specific paths.

Show both files for review. Explain which rules are broadly applicable versus
task-specific. Do not commit or change the backend.
```

**What the agent does:** creates shared instructions from observed code and a
task-specific skill containing real verification commands and invariants.
Review both files in the diff view. Fix any invented directory, test name,
environment assumption or dangerous cleanup command.

A minimal valid skill header looks like this (this fenced example is not an
installed skill; the actual file must also contain the useful procedure):

```yaml
---
name: verify-reconciliation
description: Verify reconciliation API changes; use when reviewing or validating reconciliation behavior.
---
```

## Step 3: verify discovery and exercise the skill

In the app, inspect **Customize > Skills** for `verify-reconciliation`.
If it is not shown, verify the exact file path, uppercase `SKILL.md`, and YAML
header, then start a new repository session or refresh/reopen as your client
requires. Do not assume live rediscovery or a universal slash command. If your
client does not support repository skills, record that limitation and use a
supported client before claiming this checkpoint complete.

In a fresh session in your fork, request:

```text
Read the repository custom instructions and identify the concrete build command
and money/tenant invariants they specify. Use the verify-reconciliation skill to
validate my completed workshop implementation. Report whether the skill was
actually available/loaded. Do not claim invocation based only on reading this
prompt. Ask before starting a service; do not commit, push, or modify code.
```

Observe the actual commands and compare them to the skill. A model repeating
the name does not prove loading: check the client's skill invocation/context
indicator where available. If you cannot verify loading, say **discovery
unverified**, not "skill successfully tested." You may explicitly attach/read the
file as a manual fallback, but that is not automatic skill invocation.

## Step 4: checkpoint and save

Run `git diff --check` and inspect `git diff` (new untracked files also need to be
opened directly until staged). Confirm no secret, local personal path, production
endpoint or unverified test claim appears. After review, ask the agent to commit
only these context files on your own session branch.

**Checkpoint / precise expected outcome:** two real repository files with valid
paths/frontmatter and useful commands; instructions consistent with the code;
a verification report separating observed execution from discovery/host limits.
No application behavior change.

**What you learned:** how broadly applicable custom instructions differ from
on-demand procedural skills, and how to verify reusable context instead of
assuming a file is automatically active everywhere.

**GitHub Copilot app features used:** repository context, coding session, diff
review, Customize > Skills discovery, supported skill invocation and terminal
verification. Availability is client/version/policy dependent.
