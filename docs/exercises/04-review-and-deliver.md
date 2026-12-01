# 4. Review and deliver (15 minutes)

**Goal:** deliver a reviewed backend in your own fork, with a precise next-day
frontend handoff. A pull request is optional; a reviewed local commit is enough.

## Step 1: request a review, not more features

Open the app's diff view and review every changed file. Then paste:

```text
Review my workshop changes against docs/api-contract.md and docs/openapi.yaml.
Do not add features. Inspect the algorithm, source-record preservation, long
amounts, currency-before-amount precedence, summary counts, auth on both routes,
owner-aware lookup/storage, uniform JSON errors, duplicate rejection and tests.
Look for meaningful correctness gaps rather than style preferences.
For each finding give the file, defect, concrete failing scenario, and smallest
fix. Distinguish observed failures from unverified concerns.
Do not change code, commit, push or open a PR yet.
```

**What the agent does:** reads the changes and identifies possible problems.
This is agent-assisted review, not independent assurance. If your app shows an
Agent assessment, treat it as self-reported evidence, not proof of correctness.
You remain responsible for accepting or rejecting findings.

For a real finding, use this bounded correction prompt:

```text
Fix the confirmed contract violations we just identified, with regression tests
that fail before the fix. Keep scope unchanged. Run the relevant tests and
./mvnw -B test. Report results and leave delivery actions for my approval.
```

## Step 2: collect delivery evidence

In the session workspace:

```sh
./mvnw -B test
git diff --check
git status --short
git diff --stat
```

Start the service and run `bash scripts/check-api.sh final` in the same workspace,
as in exercise 3. Inspect the printed JSON and stop your service afterward.
Expected: passing tests/status checks, no whitespace errors, no unrelated
files or credentials in the diff, exact target contract preserved.

## Step 3: commit only to your workspace / fork

Ask the agent:

```text
Prepare the backend handoff. Summarize actual changes, commands run and results,
and limitations without claiming checks you did not run. Include the frontend
base URL, Authorization header with FAKE demo tokens, create -> id -> retrieve
flow, status categories, error shape, and in-memory reset behavior.
State that a browser frontend needs an explicit allowed origin configured later,
not wildcard CORS. Do not implement the frontend.

Show git status and git remote -v. Confirm this is my attendee-owned fork, not
srvchawla/merchant-reconciliation-workshop. Stage only the reviewed implementation
and tests, and create a descriptive commit on this session's branch after I
approve the action. Do not push or open a PR.
```

Inspect the app's commit diff (or `git show --stat` after committing). A local
commit is the required delivery checkpoint. **Do not push to the shared workshop
upstream.** If `origin` points to `srvchawla/merchant-reconciliation-workshop`
and you are not its owner, stop and work from your own fork.

If you explicitly want a PR and have write access to **your own fork**, use this
separate opt-in prompt only after checking the actual owner/repo and branch:

```text
I opt in to remote delivery to my own fork only. Show the exact destination
repository, branch and PR base before acting. After my confirmation, push this
session branch normally to my fork and open a PR targeting main IN MY FORK,
not the shared workshop upstream. Include the actual test evidence, frontend
handoff and limitations. Do not merge it.
```

**Checkpoint / precise expected outcome:** a reviewed local commit with passing
checks and a concise frontend handoff; optionally an explicitly approved PR in
your own fork. No unrequested upstream write or frontend implementation.

**What you learned:** how to evaluate an agent's work, use tests and diffs as
evidence, keep delivery scoped to the right remote, and hand off a stable API.

**GitHub Copilot app features used:** diff review, agent-assisted critique,
terminal/test execution, permission-reviewed git commit; optional own-fork PR.

Continue later: [Optional context follow-up](05-repository-context.md).
