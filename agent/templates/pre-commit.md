# Pre-Commit Template

> **⚠️ This is an example template.** Adapt the runner, hook set, and tool-specific details (e.g., `uv run`, the pre-commit hook list) to match your project's actual setup. The concrete examples shown may not work verbatim in all environments.

This template documents how to set up the [Pre-commit](https://pre-commit.com/) framework as the project's local quality gate. It runs fast checks before a commit is recorded and the full test suite after, keeping the repository green-to-green.

Pre-commit has two stages:

- **`pre-commit`** — fast checks (formatters, linters, type checkers, secret scanners), scoped strictly to the files being committed.
- **`post-commit`** — the full test suite, run after the commit is recorded. If it fails, the commit is reverted while keeping the changes staged. This stage is **not** affected by `--no-verify`; like every local hook it can still be disabled by the clone's owner, so the blocking CI test suite is the authoritative enforcement.

## 1. Install the Pre-commit framework

```shell
uv tool install pre-commit   # or: pip install pre-commit   # or: brew install pre-commit
pre-commit --version
```

For CI, install the framework in the workflow itself (`uv pip install pre-commit` after `uv sync`, or add `pre-commit` to your locked dev dependencies) — a clean runner has nothing pre-installed. See the [CI Template](./ci.md) for the exact step.

## 2. Create `.pre-commit-config.yaml`

Place this in the project root. Start with the universal hooks, then add security and project-local hooks that shell out to the project runner.

```yaml
# Exclude experimental sandboxes from every hook.
exclude: '^spikes/'
repos:
  # ── Universal (every project) ──
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v6.0.0
    hooks:
      - id: trailing-whitespace
      - id: end-of-file-fixer
      - id: check-toml
      - id: check-yaml
      - id: check-json
      - id: check-added-large-files
        args: ['--maxkb=500']
      - id: check-case-conflict
      - id: check-merge-conflict

  # ── Secrets ──
  - repo: https://github.com/Yelp/detect-secrets
    rev: v1.5.0
    hooks:
      - id: detect-secrets
        args: ['--baseline', '.secrets.baseline']

  # ── Language-specific: fast auto-fixers through the project runner ──
  - repo: local
    hooks:
      - id: ruff-lint
        name: Ruff Linter
        entry: uv run ruff check --fix --force-exclude
        language: system
        types: [python]
        require_serial: true
      - id: ruff-format
        name: Ruff Formatter
        entry: uv run ruff format --force-exclude
        language: system
        types: [python]
        require_serial: true

  # ── Repository-wide structural checks (CI-only manual stage) ──
  # The blocking static-analysis CI job runs these via `--hook-stage manual`;
  # every hook id it invokes MUST be defined here.
  - repo: local
    hooks:
      - id: check-architecture-boundaries
        name: Architecture Boundary Check
        entry: uv run python .githooks/check_architecture_boundaries.py
        language: system
        types: [python]
        stages: [manual]
      - id: mypy
        name: Mypy Type Checker
        entry: uv run mypy
        language: system
        types: [python]
        stages: [manual]
      - id: bandit
        name: Bandit Security Linter
        entry: uv run bandit
        language: system
        types: [python]
        stages: [manual]
      - id: pip-audit
        name: Dependency Vulnerability Audit
        entry: uv run pip-audit
        language: system
        stages: [manual]
        pass_filenames: false

  # ── Post-commit test gate (not skipped by --no-verify) ──
  - repo: local
    hooks:
      - id: post-commit-test-gate
        name: Post-commit test gate
        entry: uv run python .githooks/post-commit.py
        language: system
        stages: [post-commit]
        always_run: true
        pass_filenames: false
```

**Local vs CI scope:** keep only fast auto-fixers (`ruff --fix`, `ruff format`, `trailing-whitespace`, `end-of-file-fixer`), `detect-secrets`, `check-merge-conflict`, and zero-false-positive anti-pattern lints (e.g. Ruff `TID251` banned-API rules for forbidden test mocks or raw adapter-only libraries) locally. Noisy static analysis (`mypy`, `bandit`, `pip-audit`) and repository-wide architectural boundary checkers belong in CI's `manual` stage, run by the blocking static-analysis job — keeping them out of the local hook loop avoids the real friction, which is hook false positives forcing inline suppressions, not blocking at merge time. See the Quality-Gate Bypass Policy for the config-level-vs-inline bypass rule.

**Tip:** Pin exact `rev` tags so every teammate runs identical checks.

**Initialize the secrets baseline:** the `detect-secrets` hook fails if `.secrets.baseline` does not exist. Generate it once and commit it so every clone — including clean CI runners — can run the hook:

```shell
uvx --from detect-secrets==1.5.0 detect-secrets scan > .secrets.baseline   # match the hook's `rev`
git add .secrets.baseline
```

Re-run the scan whenever you intentionally add a false positive, and re-audit the baseline periodically. The baseline must be generated, reviewed, and committed locally: CI never regenerates `.secrets.baseline` — the pipeline fails if the file is absent, so a missing baseline is fixed by committing it locally, not in CI (see the [CI Template](./ci.md)).

**Line endings:** The whitespace hooks (`trailing-whitespace`, `end-of-file-fixer`) fix trailing spaces and the missing final newline. They do NOT normalize LF versus CRLF. Add a committed `.gitattributes` with the rule `* text=auto eol=lf`. Git then stores and checks out text as LF on every platform. This rule applies to every clone and to unstaged files, so it is more robust than a hook.

## 3. Install the hooks

```shell
pre-commit install                          # pre-commit stage
pre-commit install --hook-type post-commit  # post-commit test gate
```

`pre-commit install` writes the runner into `.git/hooks/`. The pre-commit stage runs only against the files you have staged; the post-commit stage runs the full suite after every commit.

## 4. Run hooks manually

```shell
pre-commit run --all-files             # run all pre-commit hooks against the repo (first setup)
pre-commit run ruff-lint --all-files   # run a single hook
```

`--all-files` is for the initial setup only; normal commits check just the staged files.

## 5. The post-commit test gate

The post-commit stage is the local safety net: `--no-verify` does not skip it, but as a local hook it can still be disabled by the clone's owner, so CI remains the enforcement of record. It invokes a project script (e.g. `.githooks/post-commit.py`) that:

1. **Guards against automated git operations.** During `git pull --rebase`, Git fires the `post-commit` hook once per replayed commit. Because the hook reverts on failure (soft-resetting `HEAD` back one commit), a failing replay silently drops that commit while the rebase still reports success. The hook MUST exit immediately (skipping the suite) when `rebase-merge`, `rebase-apply`, `MERGE_HEAD`, or `CHERRY_PICK_HEAD` exists under the git dir. This makes the push command's `git pull --rebase` safe.
2. Verifies the runner and test framework are available, printing a clear, actionable error if not.
3. Runs the full test suite via the project's test command (e.g. `uv run pytest` or `just test`).
4. On failure, reverts the commit while keeping all changes staged for investigation — handling the root commit (no parent to reset to) and amends (restoring the pre-amend commit) so no user work is ever lost.

```python
# .githooks/post-commit.py (sketch)
import subprocess
import sys
from pathlib import Path

def _in_progress_git_operation() -> bool:
    """True during rebase/merge/cherry-pick, when the suite must NOT run."""
    git_dir = Path(
        subprocess.run(
            ["git", "rev-parse", "--git-dir"],
            capture_output=True,
            text=True,
            check=True,
        ).stdout.strip()
    )
    markers = ("rebase-merge", "rebase-apply", "MERGE_HEAD", "CHERRY_PICK_HEAD")
    return any((git_dir / marker).exists() for marker in markers)

def _last_reflog_action() -> str:
    return subprocess.run(
        ["git", "reflog", "-1", "--format=%gs"],
        capture_output=True,
        text=True,
        check=True,
    ).stdout.strip()

def _undo_commit_preserving_work() -> None:
    """Move HEAD back one commit, keeping every change staged.

    - Root commit: no parent exists, so delete the branch ref instead of
      resetting; the index and worktree stay untouched.
    - Amend: HEAD@{1} is the pre-amend commit, which is fully contained in
      the failed amended commit, so resetting to it loses nothing.
    - Normal commit: soft-reset to the parent.
    """
    action = _last_reflog_action()
    if action.startswith("commit (initial)"):
        subprocess.run(["git", "update-ref", "-d", "HEAD"], check=True)
    elif action.startswith("commit (amend)"):
        subprocess.run(["git", "reset", "--soft", "HEAD@{1}"], check=True)
    else:
        subprocess.run(["git", "reset", "--soft", "HEAD~1"], check=True)

def main() -> None:
    # Guard: skip during automated git operations (rebase/merge/cherry-pick).
    if _in_progress_git_operation():
        return
    # Pre-flight: verify the runner + test framework are available.
    # Run the full suite.
    result = subprocess.run(["uv", "run", "pytest", "--tb=short", "-q"])
    # On failure, revert the commit but keep the changes staged.
    if result.returncode != 0:
        print("TESTS FAILED — reverting commit")
        _undo_commit_preserving_work()
        sys.exit(1)

if __name__ == "__main__":
    main()
```

Because the hook is declared with `stages: [post-commit]`, `git commit --no-verify` does not skip it.

## 6. Bypass (emergency only)

```shell
git commit --no-verify      # skip the pre-commit stage for this commit
SKIP=ruff-lint git commit   # skip a single hook
```

The **post-commit test gate is not affected by `--no-verify`**, but it remains a local hook: anyone with access to the clone can disable it (e.g. `git -c core.hooksPath=/dev/null commit`, uninstalling the hook, or editing `.git/hooks`). Treat the blocking CI test suite — enforced via branch protection — as the only authoritative gate, and treat a pre-commit bypass as a temporary measure followed by a cleanup commit that resolves the underlying issue.

## Reference
- [ARCHITECTURE.md Template](./ARCHITECTURE.md) — pre-commit + post-commit conventions.
- [Tooling Template](./tooling.md) — test and commit workflow.
- [Pre-commit documentation](https://pre-commit.com/)
