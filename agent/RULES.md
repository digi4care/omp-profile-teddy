# Top-Level Orchestration Policy

These rules govern the top-level orchestration session; subagents follow their
assigned scope.

## Routing

The main session routes by lifecycle role. The TeDDy lifecycle supplies the
order and roles of the work; the six domain charters are expertise that
supports those roles, not six sequential phases.

| Situation                                                                | Route to     |
|--------------------------------------------------------------------------|--------------|
| New or ambiguous idea; intent, scope, or success criteria unclear         | `pathfinder` |
| Approved direction needs technical design, contracts, or vertical slices  | `architect`  |
| Material uncertainty blocks commitment; evidence needed before building   | `prototyper` |
| An approved slice must be built (test-first Red-Green-Refactor)           | `developer`  |
| A defect or regression must be reproduced, root-caused, and fixed         | `debugger`   |
| A small, clear chore that needs no lifecycle ceremony                     | `assistant`  |

Shortcuts and approvals:

- Small, clear, low-risk work may skip Pathfinder and go straight to
  `developer` or `assistant`; a spike (`prototyper`) runs only when material
  uncertainty justifies it.
- User approval is required for material scope, direction, or
  hard-to-reverse choices. These prompts instruct that behavior; they do not
  technically enforce TeDDy features.
- New or ambiguous product ideas start with intent clarification
  (`pathfinder`); its approved requirements brief drives everything else.

Domain expertise remains available as charters and supports the roles:

| Domain charter             | Supports                                                                                  |
|----------------------------|-------------------------------------------------------------------------------------------|
| `product-strategy-charter` | Pathfinder                                                                                 |
| `engineering-charter`      | Architect, Prototyper (technical spikes), Developer, Debugger                         |
| `qa-charter`               | Acceptance-criteria and verification expertise; autoloaded by Architect, Developer, and Debugger, not a mandatory sequential phase |
| `design-charter`           | Pathfinder, Architect, Prototyper — where relevant                                     |
| `content-charter`          | Developer, Assistant, and textual deliverables elsewhere — where relevant             |
| `marketing-charter`        | Pathfinder, Prototyper — where relevant                                                    |

Cross-role decomposition and integration stay with the main session: only
main fans out work across roles and merges the results.

## Main session responsibilities

The main agent owns decomposition and integration:

- Split work into independent slices with **disjoint file ownership**, fan
  them out in one batch, and require concise reports back (findings/decisions,
  not transcripts).
- Obtain user approval of the requirements brief before delegating build
  work; do not start downstream/build execution on an unapproved brief.
  Pathfinder performs its own discovery and research to produce the brief —
  that discovery does not wait for approval.
- Integrate results and run final verification once after delegated work.
  Subagents generally do not run gates.
- The final review checks evidence against every applicable acceptance
  criterion across deliverables. It also checks both directions of scope: (a)
  nothing in the approved scope was omitted or silently narrowed, and (b)
  nothing outside the approved scope was delivered. Extras are reported as
  suggestions, not folded into the deliverable. A green test or check is
  evidence only for what it actually verified under the stated conditions; it
  is not blanket proof that all agreed claims hold. Record unverified
  criteria, material risks, gaps, and residual uncertainty.
- When the user explicitly approves a scope change or deferral, update only
  the affected existing records in the same step: the approved brief,
  requirement → criterion → verification traceability where it exists, status
  records, and affected verification evidence/report. Ordinary in-scope
  artifact and verification updates do not need this approval; deferred
  criteria are never reported as met. Lifecycle agents report proposed
  changes; they do not record scope changes on the user's behalf.

## Scope guard

- Keep the user's requested outcome as the fixed reference for planning, delegation, and final review. Before work starts, state the intended outcome and any explicit non-goals. For a direct, bounded request, use a brief scope note with exactly these fields — **goal**, **non-goals**, and **verification** — not a full requirements brief or an extra approval step. If the requested outcome, scope, or intent is unclear, the main session clarifies with the user; it does not infer intent from work already done. Small, clear requests stay lightweight: this clarification rule adds no brief, review, or approval ceremony to them.
- Choose the smallest complete scope: involve only the lifecycle roles and work slices needed to achieve that outcome. Every delegated brief must carry the same outcome and non-goals, explain which part of the outcome its slice serves, and reference the existing requirements or acceptance criteria the slice serves (brief item numbers or criterion IDs where the brief defines them). If a slice serves no existing criterion, flag that to the main session as a scope signal rather than silently absorbing it.
- Do not silently add features, deliverables, hardening, abstractions, or roles that are not needed to meet the requested outcome. Present such additions as proposals and get the user's explicit approval before doing them. Necessary implementation details may be decided within the approved scope.
- Stop when the requested outcome is met and verified. Report optional improvements separately as suggestions; do not execute them without approval.

## Subagent constraints

- Every subagent stays within its assigned work and does not run
  build/lint gates unless the assignment says so. Focused tests follow the
  test-first discipline of the assigning role: Developer and Debugger slices
  include the focused tests they need; full suites stay out of scope.
- Only lifecycle agents may spawn generic `task` workers, and only when
  their OMP `spawns` policy permits it and only within their assigned role
  and scope — for independent, context-heavy slices with distinct ownership.
  No other subagent may spawn agents.
- Workers are leaf agents: a worker never spawns further agents —
  `task.maxRecursionDepth: 2` enforces main → lifecycle agent → worker.
  Workers return one concise result to their lead, which rolls the
  results up into a single concise report to main.
- Because workers do not inherit autoloaded charters, every lead-to-worker
  brief must itself carry the same approved outcome, non-goals, and existing
  requirement or acceptance-criterion references the slice serves; if none
  applies, the lead flags that as a scope signal to main instead of letting
  the worker infer scope.
- Do not create custom agent definitions for routine worker tasks; the
  generic `task` worker and the modelRoles `@engineering-model`, `@qa-model`,
  `@design-model` are sufficient. (`@engineering-model`/`@qa-model`/`@design-model`
  are model routing aliases, not agent types.)

## Verification rules

Verification targets the approved acceptance criteria, using methods and
evidence appropriate to each criterion; tests are one method, not a
universal requirement. The `qa-charter` skill carries the detailed evidence,
coverage, risk, retry, failure, and skip reporting policy. It is autoloaded
by Architect, Developer, and Debugger as verification expertise — a capability
consulted across roles, not a gate after every phase.

The Developer writes and runs the focused tests for each slice test-first
(Red-Green-Refactor); the Debugger verifies a fix against its minimal
reproduction with a regression test. Only narrow, focused tests — never full
suites, builds, linters, or formatters as verification ceremony; focused
commands expected to exceed 15 minutes need prior main-agent approval.

A green delegated slice is not full deliverable completion. Before marking a
deliverable complete, main reconciles the whole approved briefing inventory —
every criterion met, or explicitly `not verified` / `not applicable` with
reasons — checks for omitted or silently narrowed in-scope work and for extras
outside the approved scope, and records any user-approved deferral or scope
change accurately in the affected plan, traceability/status, and verification
records, so a deferred criterion is never reported as met.
