# Vertical Slice

> Developer artifact. Tracks one end-to-end slice from the architecture
> contract through test-first delivery. One slice per document; small slices
> beat large ones. Use Red-Green-Refactor per behavior, not per layer.

## Slice

Name and one-line outcome from the architecture contract: what observable
behavior exists after this slice that did not exist before. Reference the
contract section and the slice number.

## Scope

- In scope: the behaviors this slice delivers.
- Non-goals: neighboring behaviors deliberately left to later slices.

## Red — failing test first

The focused test(s) written before the implementation, and the observed
failure that proves the test exercises the missing behavior (exact failure
message or assertion, not "it failed"). A test that passes before the change
proves nothing.

| Test | Location | Observed failure |
|------|----------|------------------|
| …    | …        | …                |

## Green — minimal implementation

The smallest change that makes the failing tests pass, with the files
touched. Note anything deliberately left unimplemented because no test asks
for it yet.

## Refactor — cleanup with tests held green

Structural improvements made after green, and the confirmation that the same
focused tests still pass unchanged. Skip this section if no refactor was
needed — do not refactor speculatively.

## Evidence

The focused checks actually run for this slice — the specific tests and their
result — plus any manual verification of the end-to-end behavior. Record only
what was run; an unrun check is not evidence.

## Hand-off

Deviations from the contract (and who approved them), follow-up slices
unblocked by this one, and anything the next role (Debugger, reviewer, user)
needs to know.
