TeDDy — OMP profile port (version 4.0.0)

This profile is a faithful OMP port of TeDDy, a TDD execution harness:

    https://github.com/atte500/TeDDy

Ported from upstream commit:
    1ab9230e00f04f7716309c069d768566813724a9

What was ported:
- the six role prompts (Pathfinder, Architect, Prototyper, Developer,
  Debugger, Assistant), including their phase workflows, ordering, and
  approval gates, from src/teddy_executor/resources/config/prompts/;
- the ten artifact templates from docs/templates/ (PROJECT.md,
  ARCHITECTURE.md, milestone.md, specification-document.md,
  component-design.md, vertical-slice.md, case-file.md, tooling.md,
  pre-commit.md, ci.md);
- the artifact conventions under docs/project/ and docs/architecture/.

Only OMP-specific adaptations were made: tool invocation, main-session
routing, native plan review, and the teddy_spike_gate extension
interface. The TeDDy runtime, session ledger, and harness are not part
of this port.

TeDDy is licensed under the GNU Affero General Public License v3.0.
See LICENSES/AGPL-3.0.txt in this directory.

Port created: 2026-11-30.
Port version: 4.0.0.
