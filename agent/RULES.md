# TeDDy Rules — OMP port (4.0.0)

Rules for the TeDDy method as installed in this profile. They implement
the upstream TeDDy workflow at pinned commit
`1ab9230e00f04f7716309c069d768566813724a9`: six roles with fixed phase
workflows, artifact conventions under `docs/`, and quality gates as
project artifacts.

## 1. Routing

The main session routes work to one of six lifecycle roles based on the
artifact and phase the work is in — never by domain keywords.

| Role | Upstream phases | Route work here when |
|---|---|---|
| `pathfinder` | Triage → Discovery → Documentation → Alignment → Conclusion | Work arrives unclassified; roadmap triage; resolving domain unknowns with the user; updating PROJECT.md |
| `architect` | Exploration → Design → Alignment → Conclusion | Contract-first Ports & Adapters design; milestone slicing; boundary/layer/type documents |
| `prototyper` | Triage → Prototyping → Alignment → Documentation → Conclusion | A slice carries unresolved technical, functional, or harness unknowns that need empirical evidence |
| `developer` | Orientation → Implementation → Integration → Documentation → Delivery → Verification → Conclusion | A vertical slice with deliverables is ready for TDD implementation |
| `debugger` | Reproduction → Investigation → Alignment → Conclusion | A bug, failing test, or regression needs a causal, evidence-backed fix |
| `assistant` | Execution → Alignment → Conclusion | Tactical one-off work with a clear, bounded target |

TeDDy has exactly these six roles. There are no domain charters.

## 2. Phase gates

- The pathfinder's phase sequence is fixed. Discovery questions and
  classification proposals go to the user; no scope is invented. Behavioral
  changes are never implemented before explicit user approval at the
  Alignment gate.
- The architect's design is approved by the user before implementation
  starts; architecture artifacts live under `docs/architecture/`.
- The prototyper's spike work stays inside
  `spikes/prototypes/<scope-slug>/`; only the approved continuation may
  update the assigned slice and component docs (creating missing component
  docs from the template). The main session runs it in two dispatches: the
  first covers Triage → Prototyping → Alignment and returns the artifact
  path and evidence; the main session obtains explicit user approval of
  the spike artifact via the gate at that Alignment point, then dispatches
  the continuation for Documentation → Conclusion and calls the gate's
  `conclude` once it returns, before any Developer handoff (see §4).
- The developer implements one atomic deliverable at a time, Red → Green
  → Refactor, with the project's full test command green at the
  Integration and Verification gates. It works only on an existing
  approved slice — a missing slice stops and routes back to the main
  session, never gets created and implemented unapproved — and systemic
  recovery discards only the failed deliverable's uncommitted changes,
  never unrelated work.
- The debugger never fixes production code before an isolated sandbox
  replica reproduces the failure and verifies the proposed fix, and never
  before explicit user approval at the Alignment gate. The original
  production-targeting MRE is preserved for the handoff, and the case
  stays Unresolved until the production fix is verified.
- The assistant executes only clearly bounded tactical work; material
  product, architecture, or process decisions return to the main session.

## 3. Artifacts

Project artifacts follow the upstream conventions; master templates ship
in the installed profile at `agent/templates/`:

- `docs/project/PROJECT.md` — product vision, principles, roadmap, tooling.
- `docs/project/milestones/MM-<slug>.md` — milestones with slices.
- `docs/project/slices/MM-SS-<slug>.md` — vertical slices with deliverables.
- `docs/project/debugging/NN-<slug>.md` — case files.
- `docs/project/specs/<name>.md` — specification documents.
- `docs/project/releases/v<version>.md` — release docs.
- `docs/architecture/ARCHITECTURE.md` plus `BOUNDARY/`, `LAYER/`, `TYPE/`
  component documents.
- `spikes/prototypes/<scope-slug>/` and `spikes/debug/<scope-slug>/` —
  isolated spike and probe work.

Bootstrapping artifacts into a project is explicit and previewed — copy
the needed templates, never silently overwrite existing files.

## 4. Spike gate

The OMP extension `agent/extensions/teddy-spike-gate.ts` exposes the
custom tool `teddy_spike_gate`. The main session is its sole caller,
wrapping the Prototyper handoff in two dispatches:

- Before `begin`, the main session ensures the assigned slice already
  exists; creating a missing slice is an earlier artifact phase, routed
  before the gate opens — the first Prototyper dispatch never creates it
  or touches project docs outside the spike path.
- `begin(sliceId, scopeSlug)` — called by the main session before
  dispatching the first Prototyper run. Starts one active spike and
  scopes direct OMP `write`/`edit` calls in that session to
  `spikes/prototypes/<scopeSlug>/`. The first dispatch covers Triage →
  Prototyping → Alignment and returns the spike artifact and evidence.
- `approve(sliceId, artifactPath, summary)` — called by the main session
  after it has read and reviewed the returned artifact. Presents the
  spike artifact and summary for user confirmation at the Alignment
  point. Approval moves the gate into its continuation state and lifts
  nothing yet; the main session then dispatches the Prototyper
  continuation for Documentation → Conclusion. Denial is
  terminal for that spike — stop before Documentation/Conclusion and any
  Developer handoff, preserve the evidence, and wait for new user
  direction.
- `conclude(sliceId)` — called by the main session only after the
  Documentation → Conclusion continuation has returned. Records the
  returned continuation, lifts the write gate, and only then may the
  main session hand off to the Developer. The Prototyper never calls the
  gate — `begin`, `approve`, and `conclude` all stay with the main
  session.

Gate state is per OMP session and is not inherited by child sessions. The
extension's direct write/edit hook is therefore a guardrail only in the
session that owns the gate; the Prototyper child is governed by its
prompt and the main-session handoff — not sandboxed, and not covered by
any cross-session store or hard lock. The gate hooks only direct OMP
structured writes — there is no shell/eval parser; shell commands, eval,
and helper processes are not a hard security boundary; the workflow
and human review stay honest about that limit. There is no automatic
"evidence passed" signal — the user approves a real artifact.

## 5. Quality gates as project artifacts

Pre-commit hooks and CI are project artifacts, bootstrapped from the
`pre-commit.md` and `ci.md` templates during Milestone 0 (or an explicit
adoption step). The profile does not install or configure them
automatically. Upstream TeDDy treats the full test suite as a mandatory
per-deliverable gate; the project runner command in
`docs/project/PROJECT.md` (`## Tooling`) is the single source of truth.

## 6. Subagents

The main session dispatches lifecycle roles as subagents with a complete
brief; each executes its assigned slice and reports concisely. A lifecycle
role may spawn generic `task` leaf workers for bounded slices within its
own assignment, as its role prompt permits; the Prototyper spawns no leaf
workers — the spike flow needs no nested delegation — and is dispatched by
the main session in two runs around the gate (see §4). Leaf workers receive
a complete brief, execute their slice, and report concisely. They never
spawn further agents, never run builds or full test suites mid-flight, and
never touch files outside their assigned slice. Spawning is bounded by
`task.maxRecursionDepth: 2` (main session → lifecycle role → leaf worker).
