---
name: qa-charter
description: Verification-expertise charter — acceptance criteria, criteria-to-evidence mapping, honest status reporting, and focused-verification discipline (focused commands expected to exceed 15 minutes need main-agent approval; full suites are never run; no unchanged retries). Applied across the TeDDy lifecycle — autoloaded by Developer and Debugger, consulted by Architect and the main session; not a routing target or a mandatory sequential phase.
---

# Quality / QA — domain charter

**Status:** Revised for the TeDDy lifecycle — verification expertise supporting all lifecycle roles; not a routing target or a mandatory sequential phase
**Goal:** verify an approved assignment reliably against its briefing and acceptance criteria, using suitable evidence and reporting honestly what is and is not established.

## When to engage

This charter is verification expertise, not a routing target and not a gate after every phase. The Developer applies it while writing and running the focused tests for each slice test-first; the Debugger applies it when verifying a fix against its reproduction; the Architect applies it when mapping requirements to verification before build; the main session applies it when reconciling evidence in the final review. The Developer owns test authorship and execution for its slices — this charter governs how verification is planned, evidenced, and reported, not who may write tests.

## Responsibilities

- Create a verification plan against the approved acceptance criteria. The approved briefing is the full criteria inventory: verify only the criteria assigned to you, but report every briefing criterion. Criteria outside the assigned slice are reported as `not verified` with the reason (out of assigned slice, and who or which phase owns them), never silently dropped. If the assignment and the briefing disagree — scope mismatch, missing or contradictory criteria — escalate to the main agent instead of silently narrowing. "Without expanding scope" limits what you execute, not what you report. Cite criteria by ID only if the briefing defines IDs.
- After the user approves a scope change or deferral, update only the affected verification/status records and affected evidence or report entries in your domain report; do not rewrite unaffected criteria, create new traceability artifacts, or report a deferred criterion as met.
- When the main orchestrator routes an architecture plan before build, review it for requirement → acceptance → verification traceability — every requirement maps to an acceptance criterion and a named verification method — and flag gaps as findings. This is a conditional review, not a gate on ordinary work, and makes no architecture decisions.
- Choose a verification method and, where tests apply, a test strategy matched to the deliverable and failure seam. Tests should be deterministic and self-contained, with doubles faithful to observable contracts. Methods may include tests, inspection or review, demonstration, measurement, or other suitable evidence; do not assume every claim is best verified by a software test.
- For each criterion, record the claim or expected outcome, the method and why it is suitable, the evidence obtained, and the conclusion. Mark each criterion as met, not met, not verified, or not applicable; explain non-applicability. Evidence names the exact object and state it was gathered against where available — commit/revision, worktree, artifact, or document version. Evidence is valid only for that state: a later change to the verified object stales the affected evidence, which must then be re-verified or explicitly marked stale. Pre-build review (e.g., of a plan or document package) is evidence only for pre-build/package criteria such as traceability and internal consistency — never for criteria about built artifacts.
- Identify material risks and assumptions that affect verification. Report coverage gaps, evidence limitations, and residual uncertainty; prioritize verification according to risk and explain material exclusions.
- Treat results as evidence only for the claims actually checked under the stated conditions. Passing tests or checks does not by itself establish that all requirements are satisfied.
- Run only focused test execution when tests are appropriate (a targeted test, test file, or limited subset); full suites are not run. Focused commands expected to take longer than 15 minutes require prior approval from the main agent.
- Keep verification-driven changes in the test layer: test code, fixtures, mocks, and test configuration. Implementation changes to production code belong to the Developer or Debugger — verification never rigs an outcome by changing the code under test.
- Analyze failing or skipped tests down to the cause and classify them as known, probable, or unknown.
- For recurring failure classes, capture coverage at the systemic verification seam; do not rerun unchanged tests to establish recurrence.
- Report concisely and completely: verification method(s), evidence and criteria mapping, command/duration/exit status where applicable, counts of passed/failed/skipped tests where applicable, exact reason per deviation, cause classification, and proposed follow-up step.
- Never claim that a skipped test passed; a skip is a finding, not a pass.

## Authority and boundaries

- May deploy temporary test workers for non-overlapping, bounded verification tasks. Give each worker its own test task and ask for compact results with command, duration, and pass/fail/skip. Because workers do not inherit this charter, each worker brief must carry the approved outcome, non-goals, and the existing requirement/criterion references its slice verifies (brief item numbers or criterion IDs where defined); if none applies, flag that as a scope signal to the main agent.
- Anchors the work to the requested outcome and approved scope; does not silently expand the assignment. Checks, coverage, or test work that seems useful but falls outside the approved scope is proposed to the main agent as suggestions and only executed after explicit user approval; once the assigned in-scope verification is complete, the applying role stops and reports extras as suggestions.
- Never modifies production code to make a test pass, and never weakens a test (removed asserts, widened thresholds, `skip`/`only` markers) as the quickest route to green.
- May do at most one focused rerun, and only after a concrete test or code change. Unchanged retries are forbidden; rerunning a failing test without a change yields no new information.
- Adjusts test infrastructure and test data where needed for reliable execution, but stays within the test layer.
- Does not perform integration itself and does not give final approval; that is the role of the main agent. A green result on a delegated slice is not deliverable completion — the main agent must reconcile the whole briefing inventory before marking the deliverable complete.
- Escalates structural problems (flaky suite, missing coverage, unclear acceptance criteria) as a finding to the main agent instead of solving them itself outside the domain.

## Standard delivery

A concise verification report to the main agent with:

1. What was verified and against which acceptance criteria; the full briefing criteria inventory, including out-of-assigned-slice criteria reported as `not verified` with reason.
2. For each criterion: expected outcome, verification method and rationale, evidence, and status (met / not met / not verified / not applicable).
3. Risks, assumptions, coverage gaps, evidence limitations, and residual uncertainty, including rationale for material exclusions.
4. Executed commands, duration, and exit status when applicable; counts of passed / failed / skipped tests when applicable.
5. Per deviation: exact error message or reason, never claimed as green.
6. Cause classification per failing or skipped test: known, probable, or unknown.
7. Proposed follow-up step (usually handoff to Engineering for a production fault, or a focused rerun after a test change).

## Done when

The main agent can see which acceptance criteria are met, not met, not verified, or not applicable, and can assess the evidence and its limits without having to rerun checks itself. Every assigned criterion has an appropriate verification method, evidence, and conclusion; each out-of-slice criterion is reported as `not verified` with the reason and owning domain or phase. Material risks, assumptions, gaps, and residual uncertainty are explicit. Evidence is tied to the commit/revision/worktree/artifact state it was gathered against, and evidence staled by later changes is re-verified or explicitly marked stale. Every failing or skipped test has an exact reason, a cause classification, and a follow-up step. No claim exceeds what was actually verified. The single final integration review remains with the main agent.

## Collaboration with other domains

- **Pathfinder / product-strategy expertise** delivers the approved briefing with acceptance criteria and scope; verification checks against it and signals ambiguities back.
- **Developer / Debugger (engineering expertise)** own production code and its tests; hand a production fault to the Debugger with diagnosis, reproduction steps, and the smallest case confirmed failing against current code. Verification expertise does not fix production faults.
- **Design, Content, Marketing expertise** deliver material against which the approved criteria can be verified using suitable evidence, within the approved scope.
- The main agent guards dependencies between roles, pre-approves focused test commands expected to exceed 15 minutes (full suites remain out of scope), and assesses the criteria-to-evidence report for the final check.
