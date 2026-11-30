# Spike Report

> Prototyper artifact. A spike exists only to resolve material uncertainty
> that blocks a design or build decision. It is throwaway work: isolated from
> the product code, never merged as-is, and deleted or archived once the
> question is answered. If there is no material uncertainty, there is no
> spike.

## Question

The single uncertainty this spike answers, stated so a yes/no or concrete
answer is possible (e.g. "Does library X sustain 1k msg/s under our payload
shape?"). One spike answers one question.

## Why it blocks

Which decision waits on this answer and what changes depending on the
outcome. If nothing changes either way, the spike should not run.

## Setup and isolation

Where the spike ran and how it was kept away from production code and data:
scratch directory, disposable environment, synthetic or sanitized inputs.
State explicitly what it could NOT touch.

## What was tried

Approach, key parameters, and enough detail to reproduce the result. Note
dead ends in one line each — they are part of the evidence.

## Findings

The observed result, with the numbers, errors, or behaviors that were
actually seen — not expectations. Distinguish measured facts from
interpretation.

## Recommendation

The decision this evidence supports, and the residual uncertainty that
remains. If the answer changes the agreed scope or direction, route it for
user approval before build work continues.

## Disposal

Confirm the spike artifacts were removed or quarantined, and name anything
deliberately kept (and where) for later reference.
