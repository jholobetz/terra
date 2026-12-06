---
trigger: always_on
description: Sandbox execution overrides for Git index/network operations and local MariaDB CLI sync
---

# 🛡️ Sandbox Execution Overrides for Git & MariaDB CLI Sync

To prevent noisy, guaranteed-to-fail sandbox errors (`fatal: Unable to create '.git/index.lock': Operation not permitted`, `Could not resolve host: github.com`, and `SQLSTATE[HY000] [2002] Operation not permitted` on the local MariaDB Unix socket):

1. **Read-Only Git Commands (Sandboxed with `--no-optional-locks`)**:
   - Whenever running a read-only Git command (`status`, `diff`, `log`, `show`) inside the standard sandbox (`BypassSandbox: false`), ALWAYS pass `--no-optional-locks` (e.g., `git --no-optional-locks status -s`) so Git does not attempt to write `.git/index.lock`.
   - Reminder: The Zero-Interruption Mandate in `.agents/rules/equation_repair.md` still applies during single-pass `fixlatex` equation repairs.

2. **Mutating / Network Git Commands (Direct `BypassSandbox: true`)**:
   - Once the user authorizes staging, committing, pulling, or pushing, invoke `git add`, `git commit`, `git push`, and `git pull` **directly with `BypassSandbox: true`** on the first attempt—do NOT run a guaranteed-to-fail `BypassSandbox: false` attempt first.
   - Keep each command separate and prefix-matchable (`git add ...`, `git commit -m "..."`, `git push origin master`) rather than chaining with `&&` so CLI prefix approvals match cleanly.

3. **Local MariaDB CLI Synchronization (Direct `BypassSandbox: true`)**:
   - Invoke `php cli_sync.php` **directly with `BypassSandbox: true`** on the first attempt (as the standard sandbox blocks the local MariaDB Unix socket), keeping preparation and test suites (`pytest`, `composer test`, `node`, `scripts/fixlineage`, `scripts/assess`) inside `BypassSandbox: false`.
