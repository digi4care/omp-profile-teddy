# Debug Case

> Debugger artifact. Drives a defect from symptom to verified fix: reproduce
> minimally, isolate the root cause, fix the cause — never the symptom. If
> the root cause cannot be reached, say so and report what was ruled out.

## Symptom

The observed misbehavior as reported: exact error text, stack trace, or
wrong-output description, plus the environment and conditions under which it
appeared. Treat the user's report as fact; do not re-litigate it.

## Minimal reproduction

The smallest input, command, or scenario that reliably triggers the defect,
and the observed result. Note how often it reproduces (always / intermittent
/ once) — intermittency changes the investigation strategy.

## Isolation

What was varied and what stayed constant while narrowing the cause: inputs,
configuration, versions, code paths. Record ruled-out hypotheses in one line
each with the evidence that ruled them out.

## Root cause

The actual mechanism of the defect, stated precisely enough that the fix
follows from it: the file, function, and line-level logic that is wrong, and
why it produces the symptom under the reproducing conditions. Distinguish
proven cause from best current hypothesis.

## Fix

The change made at the root cause, with the files touched. Confirm it is a
fix and not a suppression: the error is no longer produced, not merely
hidden, caught broadly, or special-cased around.

## Verification

The evidence the fix works: the minimal reproduction now passing, the
focused test(s) covering the defect (added or existing), and the result of
the neighboring tests most likely to be affected. Record only checks
actually run.

## Residual risk

Related code paths that share the faulty pattern but were not changed, and
anything that remains unverified. Route follow-up work rather than silently
expanding this case.
