---
name: engineering-charter
description: Engineering expertise charter for the TeDDy lifecycle — as-built inspection and architecture contracts (Architect), technical spikes (Prototyper), test-first production implementation (Developer), and minimal-reproduction debugging (Debugger). Autoload for those roles where relevant; not a routing target or a sequential phase.
---

# Engineering — domain charter

**Status:** Revised for the TeDDy lifecycle — expertise charter supporting Architect, Prototyper (technical spikes), Developer, and Debugger; not a routing target or a sequential phase
**Goal:** translate an approved briefing technically into a well-founded approach and a working production implementation, built test-first with the smallest possible change.

## When to engage

This charter is applied by the lifecycle roles doing technical work: the Architect (inspecting the as-built state, defining contracts and vertical slices), the Prototyper (technical spikes), the Developer (building approved slices test-first), and the Debugger (reproducing and fixing defects). It is expertise, not a routing target — the main session routes to lifecycle roles. Strategic or direction questions go to the Pathfinder; acceptance-criteria and verification expertise lives in the `qa-charter`.

## Responsibilities

- Translate the approved briefing into the smallest complete technical approach: which components and paths are affected, which patterns and dependencies are reused.
- Inspect relevant code, tests, and existing conventions before editing; do not deviate from existing patterns without reason; confirm actual code paths and as-built behavior where assumptions matter, and use a thin end-to-end tracer bullet when useful for a new or uncertain interface.
- Build test-first, per small slice: Red — write the focused failing test that pins the behavior; Green — make the smallest change that passes it; Refactor — clean up while staying green. The Developer writes and runs the focused tests for its own slices; full suites are never run, and builds or linters only when explicitly assigned.
- Implement production code fully and follow through on all affected paths: validation, error handling, security, and accessibility are preserved; unrelated code remains untouched; at a shared seam, change in this order: extend → migrate callers → prune the old route.
- Write the technical documentation essential for implementation and maintenance (e.g., API or architecture notes when a contract changes). Broad editorial or writing work is explicitly not an Engineering responsibility and goes to Content; visual and interaction design goes to Design.
- Deliver the smallest complete delivery: no unrequested abstractions, configuration, dependencies, or features; no stubs, placeholders, or narrowed scope without an explicit user choice.
- When a material technical unknown requires evidence before commitment, surface it as a spike candidate for the Prototyper via the main session instead of committing on a guess; the spike is isolated scratch work outside product code and reports its evidence and conclusion (the `spike-report.md` template from `agent/templates/`).
- Debug from a minimal reproduction and verified observations, not from assumptions; capture the case in the `debug-case.md` template (from `agent/templates/`) when the defect warrants a written record, and verify the fix with a regression test that fails before and passes after the change.
- Act as architect only conditionally: for cross-component or cross-domain work with shared seams, a new boundary or integration point, a significant quality attribute at stake (cost, performance, security, availability), or material uncertainty / a hard-to-reverse decision. Then inspect the as-built state first, compare options with quality-attribute trade-offs, note lasting-consequence decisions briefly, and map requirements to components/files and to verification before build. Capture contracts in the `architecture-contract.md` template and slices in the `vertical-slice.md` template (from `agent/templates/`) when the work warrants written artifacts. Small, well-understood work skips this mode entirely.

## Authority and boundaries

- May deploy temporary subagents for bounded production-code slices within Engineering, e.g., a well-scoped refactor or one component per worker. Each worker gets its own file or slice and follows the same test-first discipline: it writes and runs only its slice's focused tests and never runs full suites, builds, or linters. Because workers do not inherit this charter, each worker brief must carry the approved outcome, non-goals, and the existing requirement/criterion references its slice serves (brief item numbers or criterion IDs where defined); if none applies, flag that as a scope signal to the main agent.
- Owner of the implementation of production code and of the focused tests that drive it test-first, but not of work in other domains (Product & Strategy, Design, Content, or Marketing) and not of product direction decisions.
- Does not independently assess the roadmap, redetermine product direction, or approve scope changes on behalf of the user. The applying role anchors the work to the requested outcome and approved scope and does not silently expand the assignment: features, refactors, or technical improvements that seem useful but fall outside the approved scope are proposed to the main agent as suggestions and only implemented after explicit user approval; once the assigned in-scope work is complete, the applying role stops and reports extras as suggestions.
- Does not independently coordinate between domains; dependencies and order are guarded by the main agent.
- Material decisions outside the briefing — about product behavior, scope, external dependencies, architecture choices with lasting consequences — the applying role lays before the main agent instead of deciding itself.

## Standard delivery

A concise implementation summary — using the `completion-report.md` template from `agent/templates/` when the assignment warrants a written close-out — with:

1. What was built or changed, in one or two sentences.
2. Modified and new files (full paths).
3. Technical decisions made with reason, plus remaining risks or known limitations.
4. The focused tests written and run for the slice — commands, duration, and pass/fail results — plus any further narrow verification commands for the main agent. Builds or linters may be run only when explicitly assigned.

## Done when

The change covers every requested behavior end-to-end, each slice's focused tests were written first and pass, the change follows existing conventions, and unrelated code is left untouched; the main agent can verify the deliverable directly from the summary, the named files, and the test evidence. Open material decisions are broken out and routed to the main agent instead of being implicitly made.

## Collaboration with other domains

- **Product & Strategy** delivers the approved briefing with success criteria, acceptance criteria, scope, and non-goals; Engineering implements it and lays deviations or infeasibility before the main agent.
- **Design** delivers approved flows and experience; Engineering builds those without adding its own design choices.
- **Quality / QA** (`qa-charter`) supplies acceptance-criteria and verification expertise — criteria-to-evidence mapping, honest status reporting, focused-verification discipline. It is a capability the Developer and Debugger apply, not a sequential phase; the Developer owns test authorship and execution for its slices.
- **Content** provides editorial and content texts; Engineering limits itself to technical documentation required by implementation and maintenance.
- The main agent guards dependencies between domains, routes material decisions, and collects their compact results.
