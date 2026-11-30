# Architecture Contract

> Architect artifact. Records the relevant as-built state, the contracts the
> work must honor, and the vertical slices that deliver it. Base every claim
> on inspected code or configuration, not on assumptions about how things
> probably work.

## Inspected state

What actually exists today, with evidence: file paths, symbols, configuration
keys, and versions that were opened and read. Mark anything inferred rather
than inspected as `[INFERENCE]`.

## Contracts

Interfaces, data shapes, behaviors, and invariants the change must preserve
or deliberately alter. For each: name it, state where it lives, and state
whether this work keeps it, extends it, or breaks it (and who approved a
break).

## Decisions

Material design choices made here, each with its rationale and the rejected
alternative in one line. Hard-to-reverse or direction-changing decisions
require user approval — flag them and record the outcome.

## Vertical slices

The work split into end-to-end slices, each independently deliverable and
verifiable. A slice cuts through all layers it needs (data, logic, interface)
to produce observable behavior — it is never a horizontal layer ("all
models", "all UI"). Order slices by dependency; note which can run in
parallel.

| # | Slice | Delivers | Depends on | Verification |
|---|-------|----------|------------|--------------|
| 1 | …     | …        | —          | …            |

## Risks and uncertainties

What could invalidate this design. For each material uncertainty, decide:
resolve it with a Prototyper spike before building, or accept it and say so.
