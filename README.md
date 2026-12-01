# TeDDy Profile

An OMP profile based on the TeDDy method. Six roles guide project work from
first idea to delivery: clarifying goals, shaping designs, investigating
uncertainties, building with test-driven development, and debugging
carefully — with clear stages and your approval at key decision points.

The package slug is `teddy`. The profile is a faithful port of upstream
[TeDDy](https://github.com/atte500/TeDDy) at pinned commit
`1ab9230e00f04f7716309c069d768566813724a9`: the six role agents keep their
upstream phase workflows, ordering, step details, and approval gates; only
OMP tool invocation, main-session routing, OMP-native plan review, and the
`teddy_spike_gate` tool interface are adapted. The TeDDy runtime, session
ledger, and harness are not part of this profile. The port is licensed
under the GNU Affero General Public License v3.0 (see [`LICENSE`](LICENSE),
`agent/LICENSES/AGPL-3.0.txt`, and `agent/NOTICE.md`).

## Intended use

For developers and teams who want a disciplined, stage-gated TDD workflow
in OMP: behavioral deliverables are classified, designed, and approved before
they are built; Developer-implemented builds follow Red-Green-Refactor.
Non-behavioral documentation and narrowly qualified fixes can be handled
directly by the Pathfinder, while the Assistant takes bounded tactical work
through a direct edit-and-verify pass. The profile suits work that
benefits from explicit phases — starting or re-planning a project,
designing boundaries before implementation, resolving technical unknowns
with throwaway spike code, implementing vertical slices, or fixing bugs
from causal evidence rather than guesses.

The profile adds:

- Six role agents under `agent/agents/` with fixed phase workflows.
- Routing, phase-gate, artifact, and spike-gate rules in `agent/RULES.md`.
- Ten upstream artifact templates under `agent/templates/` for project
  documentation (`PROJECT.md`, milestones, slices, specs, case files,
  architecture documents, tooling, pre-commit, CI).
- The `teddy_spike_gate` extension (`agent/extensions/teddy-spike-gate.ts`)
  that scopes direct writes during prototype spikes.
- A task and model-role overlay (`agent/config.yml`).

It expects a project with a test runner: the project commands are defined
in `docs/project/PROJECT.md` under `## Tooling`; agents use them for test
steps, and commit with explicit path-limited Git commits when unrelated
work must be preserved.

## Roles

TeDDy has exactly six lifecycle roles. There are no domain agents or
charters.

| Role | Phases | Responsibility |
|---|---|---|
| `pathfinder` | Triage → Discovery → Documentation → Alignment → Conclusion | Classify incoming work, maintain the roadmap and `PROJECT.md`, and put unresolved domain questions to the user |
| `architect` | Exploration → Design → Alignment → Conclusion | Contract-first Ports & Adapters design; milestones and vertical slices; `docs/architecture/` documents |
| `prototyper` | Triage → Prototyping → Alignment → Documentation → Conclusion | Investigate technical, functional, or harness unknowns empirically inside `spikes/prototypes/<scope-slug>/` |
| `developer` | Orientation → Implementation → Integration → Documentation → Delivery → Verification → Conclusion | Implement one atomic deliverable at a time, Red → Green → Refactor, with the project's full test command green |
| `debugger` | Reproduction → Investigation → Alignment → Conclusion | Case file, minimal reproducible example, causal model, and isolated replica evidence before any fix |
| `assistant` | Execution → Alignment → Conclusion | Tactical one-off work with a clear, bounded target |

The human's role is approver: designs, spike artifacts, and behavioral
changes proceed only after explicit approval at the Alignment gates.

## Routing and coordination

The main session routes work to one of the six roles based on the artifact
and phase the work is in — never by domain keywords. Routing, phase gates,
artifact conventions, and the spike-gate contract are defined in
`agent/RULES.md`.

Subagent behavior is bounded by `agent/config.yml`:

- `task.maxRecursionDepth: 2` — main session → lifecycle role → leaf
  worker. Leaf workers never spawn further agents.
- `task.eager: always`, `task.autoParallel: on`, `task.maxConcurrency: 4`
  — independent slices are dispatched in parallel, capped at four
  concurrent subagents.
- `task.isolation.enabled: true` with `merge: patch` — applies only to
  git-worktree work an assignment explicitly requests, not by default.

The Pathfinder, Architect, Developer, and Debugger may spawn generic
`task` leaf workers for bounded slices within their own assignment. The
Prototyper and the Assistant spawn none. The Prototyper is dispatched by
the main session in two runs around the spike gate (see Approval
boundaries). Model roles: `architect`, `developer`, and `debugger`
run on `engineering-model`; `pathfinder`, `prototyper`, `assistant`, and
generic leaf workers run on `task`.

## Approval boundaries

What the profile does autonomously versus what needs your explicit
approval, as enforced by `agent/RULES.md` and the role prompts:

- **Design approval.** An architect design goes to implementation only
  after your approval; the approval flow is the main session's OMP-native
  plan review — there is no separate plan reviewer.
- **Spike approval.** A prototype spike runs in two Prototyper dispatches
  around the `teddy_spike_gate` tool, which only the main session calls.
  The first dispatch (Triage → Prototyping → Alignment) returns the
  artifact and evidence; the main session reviews it and calls
  `approve(sliceId, artifactPath, summary)`, which asks for your explicit
  confirmation. Only approval leads to the continuation dispatch
  (Documentation → Conclusion); when that returns, the main session calls
  `conclude(sliceId)`, which lifts the write gate so work may go to the
  Developer. Denial is terminal for that spike: it stops before
  Documentation/Conclusion and permanently denies that spike's Developer
  handoff, while lifting the write gate so unrelated and newly directed
  work is writable again; the evidence is preserved.
- **Slice discipline.** The Developer works only on an existing approved
  slice; a missing slice stops and routes back, never gets created and
  implemented unapproved.
- **Debugger evidence.** The Debugger never fixes production code before
  an isolated replica reproduces the failure and verifies the proposed
  fix, and never before your approval at the Alignment gate; the case
  stays Unresolved until the production fix is verified.
- **Scope.** The Pathfinder invents no scope — classification proposals
  and discovery questions go to you. Material product, architecture, or
  process decisions return from any role to the main session and you.
- **Quality gates as project artifacts.** Pre-commit hooks and CI are
  bootstrapped from the `pre-commit.md` and `ci.md` templates during
  Milestone 0 or an explicit adoption step; the profile never installs or
  configures them automatically.

## Installation

Requires the `omp-profile` CLI (see the
[`omp-profile-installer`](https://github.com/digi4care/omp-profile-installer)
repository README for install instructions). Set `PROFILE_SLUG` to the name
in `config.yml`, `PROFILE_SOURCE` to the package source (`.` from this
repository root, or `github:digi4care/omp-profile-teddy`), and
`OMP_PROFILE` to the target OMP profile.

```sh
PROFILE_SLUG=teddy
PROFILE_SOURCE=.
OMP_PROFILE=teddy

# Preview the planned changes first
omp-profile install --profile "$PROFILE_SLUG" \
  --source "$PROFILE_SOURCE" \
  --target-profile "$OMP_PROFILE" --dry-run

# Install for real
omp-profile install --profile "$PROFILE_SLUG" \
  --source "$PROFILE_SOURCE" \
  --target-profile "$OMP_PROFILE"
```

The repository root is the installer source root; only `agent/` is
installed. Profile-specific notes:

- The installer registers the `teddy-spike-gate` extension in the selected
  profile's active config from the relative `extensions:` entry in
  `agent/config.yml`; no manual extension setup is needed.
- In the default candidate config mode, a pre-existing or user-edited
  active config is preserved and the package config is published as
  `config.yml.new` for manual reconciliation; use `--config-merge` or
  `--config-replace` only if you want those semantics instead.
- The model routes in `agent/config.yml` (`openai-codex/…`,
  `kimi-code/…`) are machine- and provider-specific; adjust them when
  applying this overlay on another machine.

## Updating

After publishing a higher version to the recorded source, check whether
the source has changed, then update the existing installation. `status`
reports source freshness, not whether the package version is higher;
verify the version declared in the source `config.yml`.

```sh
omp-profile status --install-id <install-id>
omp-profile update --install-id <install-id> --version <new-version>
```

The update uses the source recorded for the existing installation by
default. `--version` asserts the exact package version to install. The
installer refuses older versions and updates the existing installation; it
does not create a new installation. Find the install ID with
`omp-profile profiles list` (it defaults to the target profile name unless
`--install-id` was set at install time).

## For AI agents

Install the `omp-profile` CLI using the
[installer instructions](https://github.com/digi4care/omp-profile-installer),
then follow the Installation and Updating sections above. Use the source
and target profile specified by the user. For updates, identify the
correct existing install ID with `omp-profile profiles list`; ask the user
if it's unclear. Preview installs with `--dry-run`, and install or update
only when requested.

## Versioning

This profile follows [Semantic Versioning](https://semver.org): every
change to its payload or metadata bumps `version` in `config.yml` and is
recorded in the one [`CHANGELOG.md`](CHANGELOG.md) beside the manifest.
These versions are independent of the `omp-profile` CLI's own releases.
Use `omp-profile update --install-id <install-id> --version X.Y.Z` to
assert the exact version an update installs.

## Limits

- The role prompts prescribe TeDDy's phase order, evidence requirements,
  atomic TDD, and continuous-green checks; they do not technically enforce
  TDD or guarantee a full test run. Upstream TeDDy treats the full test
  suite as a mandatory per-deliverable gate, run via the project command
  in `docs/project/PROJECT.md` (`## Tooling`) — the profile supplies the
  discipline, the project supplies the runner.
- The spike gate hooks only direct, structured OMP `write`/`edit` calls,
  and only in the session that owns the gate; gate state is per OMP
  session and is not inherited by child sessions. The Prototyper child is
  governed by its prompt and the main-session handoff — not sandboxed.
- Shell commands, eval, and helper processes bypass the gate; it is
  explicitly not a hard security boundary. There is no automatic
  "evidence passed" signal — the user approves a real artifact path and a
  real summary.
- Pre-commit hooks and CI are opt-in project artifacts; the profile does
  not install or configure them automatically.
- The TeDDy runtime, session ledger, and harness are not included; this
  profile ports the method (roles, phases, artifacts, gates) to OMP.

## Source of truth

| File | Contents |
|---|---|
| [`config.yml`](config.yml) | Package manifest: `name`, `version`, `description`, `installable: true` |
| [`CHANGELOG.md`](CHANGELOG.md) | Package version history; one dated entry per `version` bump |
| `agent/RULES.md` | Routing, phase gates, artifact conventions, spike-gate contract, quality gates |
| `agent/config.yml` | Task and model-role overlay installed into the target profile (distinct from the root package manifest); the relative `extensions:` path resolves against the package `agent/` directory |
| `agent/agents/` | The six TeDDy role agents |
| `agent/templates/` | The ten upstream artifact templates |
| `agent/extensions/teddy-spike-gate.ts` | Spike-gate extension exposing `teddy_spike_gate` (`begin`/`approve`/`conclude`) |
| `agent/NOTICE.md` | TeDDy attribution: upstream source, pinned commit, port scope |

## Docs

Profile-specific design records live in this repository's root `docs/`:

- [`docs/PROFILE-DESIGN.md`](docs/PROFILE-DESIGN.md) — the enduring design
  record: chosen model, routing, spike gate, and known boundaries.
- [`docs/PROFILE-MIGRATION-PLAN.md`](docs/PROFILE-MIGRATION-PLAN.md) —
  the migration report from the 3.x lifecycle model to the faithful 4.0.0
  TeDDy port.

These tracked documents are outside the installed `agent/` payload. The
canonical authoring contract for this package layout is the
[profile package specification](https://github.com/digi4care/omp-profile-installer/blob/main/omp-profile-example/docs/PROFILE-PACKAGE-SPEC.md)
in the installer repository, whose shared project guidance lives under its
root `docs/`.
