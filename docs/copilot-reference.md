# Copilot features and environment

Official references checked on **2026-12-01**:

| Topic | Official documentation | Workshop use |
|---|---|---|
| App sessions and modes | [Working with agent sessions](https://docs.github.com/copilot/how-tos/github-copilot-app/agent-sessions) | Select Plan to review an approach before approving implementation. |
| App customization | [Customizing the GitHub Copilot app](https://docs.github.com/copilot/how-tos/github-copilot-app/customize-github-copilot-app) | Repository skills are available to the app; inspect Customize > Skills. |
| Shared instructions | [Adding repository custom instructions](https://docs.github.com/copilot/how-tos/copilot-on-github/customize-copilot/add-custom-instructions/add-repository-instructions) | `.github/copilot-instructions.md` holds repository-wide instructions in supported clients; `AGENTS.md` is an additional agent-instruction format. |
| Skills | [Adding agent skills](https://docs.github.com/copilot/how-tos/use-copilot-agents/coding-agent/create-skills) | `.github/skills/<name>/SKILL.md`, with required YAML `name` and `description`; task-specific workflow loaded when relevant. |
| Execution environment | [Codespaces overview](https://docs.github.com/en/codespaces/overview) | Optional devcontainer; eligibility/quota/network requirements apply. |

The exercises use repository sessions, Plan mode, coding, diff inspection,
terminal/test execution, and git delivery. They do not require Autopilot, MCP
connectors, parallel agents, custom skills, or cloud execution.

UI labels and available hosts vary by app release, OS, account, and organization
policy. Choose the supported local repository session if remote execution is not
available. A Codespace and a desktop local worktree are different filesystems;
starting one does not automatically connect the other.

Custom instructions provide shared, broadly applicable context; a skill provides
a reusable, focused procedure. Neither replaces tests or human review, and merely
creating files does not prove a client loaded them. Inspect the client's available
skills/context, begin a new session if discovery needs refreshing, and request
the skill by name in natural language. Do not assume a universal slash command.
Keep all instructions consistent with `AGENTS.md` and the actual repository.

An agent's own assessment, if your client includes one, is a self-reported
judgment, **not an independent review or correctness guarantee**.
