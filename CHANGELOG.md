# Changelog

All notable changes to the `teddy` profile package are documented here. The format
is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and
this profile adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [4.0.1] - 2026-12-03

### Added

- Added the kit-owned schema aid for `agent/config.yml` and its YAML
  Language Server modeline.

## [4.0.0] - 2026-11-30

### Changed

- **Breaking:** the profile is now a faithful port of the upstream TeDDy
  method at pinned commit `1ab9230e00f04f7716309c069d768566813724a9`,
  replacing the simplified 3.x lifecycle routing. The six role agents
  (`pathfinder`, `architect`, `prototyper`, `developer`, `debugger`,
  `assistant`) under `agent/agents/` were rewritten from the upstream role
  prompts: their phase workflows, ordering, step details, and approval
  gates are preserved; only OMP tool invocation, main-session routing,
  OMP-native plan review, and the `teddy_spike_gate` tool interface are
  adapted.
- **Breaking:** the six domain charters under `agent/skills/`
  (`product-strategy-charter`, `engineering-charter`, `qa-charter`,
  `design-charter`, `content-charter`, `marketing-charter`) are removed.
  They were an OMP-specific addition, not part of TeDDy; no replacements
  are added.
- **Breaking:** the six custom 3.x artifact templates under
  `agent/templates/` (`requirements-brief.md`, `architecture-contract.md`,
  `spike-report.md`, `debug-case.md`, `completion-report.md`, and the
  custom `vertical-slice.md`) are replaced by the ten upstream TeDDy
  templates: `PROJECT.md`, `ARCHITECTURE.md`, `milestone.md`,
  `specification-document.md`, `component-design.md`, `vertical-slice.md`,
  `case-file.md`, `tooling.md`, `pre-commit.md`, and `ci.md`. Project
  artifacts now follow the upstream `docs/project/` and
  `docs/architecture/` conventions, bootstrapped explicitly and previewed
  — never silently overwritten.
- Developer and Debugger now run the project's full test command at the
  per-deliverable Integration and Verification gates, per upstream TeDDy's
  continuous-green discipline; this supersedes the 3.x focused-tests-only
  rule.
- `agent/RULES.md` rewritten: routing by the upstream role phase gates,
  artifact path conventions, quality gates as project artifacts, and the
  spike-gate contract. The charter mapping and `autoloadSkills` coupling
  are gone.
- `agent/config.yml`: model roles `qa-model` and `design-model` removed
  (no longer referenced); `task` and `engineering-model` retained.
- README rewritten: TeDDy's real process, OMP-native plan review and
  extensions, and the documented boundary of the spike gate (direct
  structured writes only; shell, eval, and nested helpers are not a hard
  security boundary).

### Added

- `agent/extensions/teddy-spike-gate.ts`: OMP extension exposing the
  `teddy_spike_gate` custom tool (`begin`/`approve`/`conclude`). During
  an active spike it scopes direct OMP `write`/`edit` calls to
  `spikes/prototypes/<scope-slug>/`; user approval of the spike artifact
  via `ctx.ui.confirm` authorizes the Prototyper Documentation →
  Conclusion continuation while the write gate stays active, and only
  `conclude` — reporting that the continuation has returned — lifts the
  gate for the Developer handoff. Denial is terminal for that spike.

## [3.0.1] - 2026-11-30

### Added

- **License and attribution:** the package is now licensed under the GNU
  Affero General Public License v3.0, matching the upstream TeDDy project
  it is derived from. Added a verbatim `LICENSE` at the repository root,
  an identical installed copy at `agent/LICENSES/AGPL-3.0.txt`, and an
  attribution notice at `agent/NOTICE.md` (upstream repository, pinned
  commit `1ab9230e00f04f7716309c069d768566813724a9`, OMP modification
  date, and a non-affiliation statement).
- README gained a matching license and attribution section.

### Changed

- Package version `3.0.0` → `3.0.1`. No behavioral changes to agents,
  charters, templates, routing, or configuration.

## [3.0.0] - 2026-11-30

### Changed

- **Breaking:** the user-facing workflow now routes by the TeDDy lifecycle
  instead of by six domains. The six domain-lead agents (`product-strategy`,
  `engineering`, `qa`, `design`, `content`, `marketing`) under
  `agent/agents/` are replaced by six lifecycle-role agents: `pathfinder`,
  `architect`, `prototyper`, `developer`, `debugger`, and `assistant`.
- `agent/RULES.md` now routes by lifecycle role, documents the shortcuts
  (small clear work may skip Pathfinder and spikes) and the human approval
  boundaries for material scope, direction, and hard-to-reverse choices.
- The six domain charters under `agent/skills/` remain and are mapped to the
  lifecycle roles as autoloaded expertise (`autoloadSkills`), not as
  sequential phases.
- README rewritten for the lifecycle model, including the package's
  installation and update procedure, approval boundaries, and an explicit
  statement that the profile's prompts prescribe TDD and approval behavior
  but do not technically enforce it.

### Added

- Six lifecycle artifact templates under `agent/templates/`:
  `requirements-brief.md`, `architecture-contract.md`, `spike-report.md`,
  `vertical-slice.md`, `debug-case.md`, and `completion-report.md`.
- `docs/PROFILE-DESIGN.md`: stable design record of the lifecycle/expertise
  model and the verified OMP `autoloadSkills` contract.


## [2.0.0] - 2026-11-30

### Changed

- **Breaking:** migrated to the v0.4 standalone package source contract. The
  repository root is now the installer source root: `config.yml`, this
  `CHANGELOG.md`, and the `agent/` payload moved from `profile/` to the
  repository root, where GitHub sources read them.
- Install from a repository checkout with `--source .` (previously
  `--source ./profile`), or use the GitHub remote source
  `github:digi4care/omp-profile-teddy`.
- Only `agent/` is installed; `README.md`, `CHANGELOG.md`, and `docs/` remain
  at the repository root outside the installed payload.

## [1.0.1] - 2026-11-25

### Fixed

- Made Engineering's verification boundary internally consistent:
  Engineering never runs tests, and builds/linters run only when explicitly
  assigned; the Scout restriction now applies only to broad read-only
  inventory, not to inspecting code paths relevant to an approved briefing.
- Made QA's full-suite ban absolute — full suites are not run, and
  pre-approval applies only to focused commands over 15 minutes — and
  required QA to report out-of-slice acceptance criteria as not verified.
- Product Strategy now requires the user to approve the finalized execution
  brief (success criteria, acceptance criteria, scope, non-goals) after
  choosing a direction and before any work is distributed.
