# Teddy Profile

Lifecycle-first orchestration profile for OMP, derived from the TeDDy
method. The main session routes work across six lifecycle roles —
`pathfinder`, `architect`, `prototyper`, `developer`, `debugger`, and
`assistant` — while six domain charters (product strategy, engineering, QA,
design, content, marketing) remain available as autoloaded expertise that
supports those roles. Subagent spawning is bounded by
`task.maxRecursionDepth: 2` (main → lifecycle agent → leaf worker).

Current package version: **3.0.1** (see [`CHANGELOG.md`](CHANGELOG.md)).

## Who it is for

Choose Teddy when you want lifecycle order with explicit human control:
intent and scope are clarified and approved before build, technical design
and spikes run only on defined triggers, slices are built test-first, and
defects are fixed at the root cause with regression tests. Small, clear
chores skip the ceremony and go straight to the `assistant` role.

Choose a sibling profile instead — `digital-product-studio` or
`digital-product-studio-plus`, separate profile repositories — if you want
the same studio routing with different scope-guard and planning weight.

## How it works

- **Routing by lifecycle role** — new or ambiguous ideas go to
  `pathfinder` (intent, scope, success criteria); approved direction that
  needs technical design goes to `architect`; material uncertainty blocking
  commitment goes to `prototyper` (bounded spike); approved slices are built
  by `developer` (test-first Red-Green-Refactor); defects go to `debugger`
  (reproduce, root-cause, regression test); small clear chores go to
  `assistant`. Cross-role decomposition and integration stay with the main
  session (`agent/RULES.md`).
- **Shortcuts and approvals** — small, clear, low-risk work may skip
  Pathfinder and spikes; user approval is required for material scope,
  direction, or hard-to-reverse choices. These prompts instruct that
  behavior; they do not technically enforce it.
- **Expertise, not phases** — the six domain charters under
  `agent/skills/` are autoloaded by the lifecycle roles that need them
  (the explicit mapping is in `agent/RULES.md`). OMP resolves each
  `autoloadSkills` name against the parent session's skills and injects it
  before the child's first prompt; unknown names are ignored. There is no
  automatic inheritance or dynamic skill loading beyond this mechanism.
- **Artifacts** — lifecycle work products follow the templates under
  `agent/templates/`: `requirements-brief.md`, `architecture-contract.md`,
  `spike-report.md`, `vertical-slice.md`, `debug-case.md`, and
  `completion-report.md`. Template use is conditional and proportionate.

## Relationship to TeDDy

This profile is **derived from** the TeDDy method: it adopts the lifecycle
roles, the test-first discipline, and the approval boundaries as prompt
prescriptions. It is **not** the full TeDDy harness: there is no immutable
session history, no plan reviewer, no technical TDD enforcement, and no CI
gate. The agents' prompts instruct that behavior; nothing in the profile
technically enforces it.

## License

This profile is licensed under the GNU Affero General Public License v3.0
— see [`LICENSE`](LICENSE). It is an adaptation of the TeDDy method
(<https://github.com/atte500/TeDDy>, pinned commit
`1ab9230e00f04f7716309c069d768566813724a9`), modified for OMP on
2026-11-30. This profile is not an official TeDDy release and is not
affiliated with or endorsed by the upstream project. The installed
payload carries the same license text and attribution notice at
[`agent/LICENSES/AGPL-3.0.txt`](agent/LICENSES/AGPL-3.0.txt) and
[`agent/NOTICE.md`](agent/NOTICE.md).

## Installation

Prerequisite: the `omp-profile` CLI — see the
[installer repository](https://github.com/digi4care/omp-profile-installer)
for install instructions. Run these commands from the repository root,
which is the installer source root. `config.yml` defines no default
profile, so pass your own.

```sh
# Preview the planned changes first
omp-profile install --profile teddy \
  --source . \
  --target-profile teddy --dry-run

# Install for real
omp-profile install --profile teddy \
  --source . \
  --target-profile teddy
```

To install from GitHub instead of a local checkout, use the remote source
`github:digi4care/omp-profile-teddy` in place of `--source .`.

Optionally pass `--alias <name>` to create an executable wrapper that
launches OMP with the target profile, or `--agent-dir <path>` instead of
`--target-profile` to install into an explicit agent directory.

## Updating

Update an existing installation by its install ID. `status` reports source
freshness; confirm the version in this repository's `config.yml` before
updating. For 3.0.1, wait until it has been published at
`github:digi4care/omp-profile-teddy`, then preview the update:

```sh
omp-profile status --install-id <install-id>
omp-profile update --install-id <install-id> \
  --source github:digi4care/omp-profile-teddy --version 3.0.1 --dry-run
```

Review the preview, then repeat without `--dry-run` to update.

`omp-profile update --source <new-source>` changes the registered source only
after a successful update. The installer's default config-candidate behavior
preserves an existing user-edited active config; review any `config.yml.new`
candidate separately. Do not use `--config-merge` or `--config-replace`
without intending to change the active config.

## Limitations and non-goals

- Spawning is bounded to main → lifecycle agent → leaf worker
  (`task.maxRecursionDepth: 2`); only lifecycle agents may spawn generic
  `task` workers, and only within their assigned role and scope
  (`agent/RULES.md`).
- Model routes in `agent/config.yml` are machine-specific; adjust them when
  applying the overlay on another machine.
- Worktree isolation applies only when an assignment explicitly requests it
  (`agent/config.yml`).
- Architecture work is conditional, not a default gate: small,
  well-understood changes skip the Architect entirely
  (`agent/agents/architect.md`).
- The profile does not technically enforce TDD, approvals, or TeDDy harness
  features (see *Relationship to TeDDy*).
- Only `agent/` is installed; `README.md`, `CHANGELOG.md`, `LICENSE`, and
  `docs/` remain at the repository root outside the installed payload (an
  identical license copy and the attribution notice ship inside `agent/`).

## Package files

The repository root is the installer source root: it contains this
human-facing README, the manifest `config.yml`, one `CHANGELOG.md`, the
`agent/` payload, and profile-specific design records in `docs/`. Pass
`--source .` from the repository root; only `agent/` is installed.

- [`config.yml`](config.yml) — package manifest metadata and description
- [`CHANGELOG.md`](CHANGELOG.md) — the package's single changelog, beside the manifest
- [`LICENSE`](LICENSE) — GNU Affero General Public License v3.0
- [`agent/RULES.md`](agent/RULES.md) — top-level orchestration policy
- [`agent/config.yml`](agent/config.yml) — task and model-role overlay
- [`agent/agents/`](agent/agents/) — lifecycle-role agent definitions
- [`agent/skills/`](agent/skills/) — domain charters autoloaded as expertise
- [`agent/templates/`](agent/templates/) — lifecycle artifact templates
- [`agent/LICENSES/AGPL-3.0.txt`](agent/LICENSES/AGPL-3.0.txt) — installed copy of the license text
- [`agent/NOTICE.md`](agent/NOTICE.md) — installed TeDDy attribution notice
- [`docs/PROFILE-DESIGN.md`](docs/PROFILE-DESIGN.md) — stable design record
- [`docs/PROFILE-MIGRATION-PLAN.md`](docs/PROFILE-MIGRATION-PLAN.md) — migration record (3.0.0 lifecycle migration, 3.0.1 license attribution)
