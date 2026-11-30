# Profielontwerp: TeDDy-lifecycle met domeinexpertise

**Status: vast ontwerprecord — beschrijft het ontwerp zoals geïmplementeerd
in versie 3.0.1.** Dit document legt het blijvende ontwerp vast; het
migratieverslag staat in `docs/PROFILE-MIGRATION-PLAN.md`.

## 1. Kernidee: lifecycle als volgorde, expertise als capaciteit

De TeDDy-lifecycle levert de **volgorde en rollen** van het werk. De zes
domeincharters zijn **expertise die die rollen ondersteunt** — geen zes
extra verplichte fasen en geen zes domeinagenten. De hoofdsessie routeert
naar de lifecycle-rollen; charters worden als kennis geladen waar relevant.

## 2. Rollen en verantwoordelijkheden

| Rol | Verantwoordelijkheid |
|---|---|
| `pathfinder` | Verheldert intentie, scope en succescriteria met de gebruiker; levert de goedgekeurde requirements brief als scope-baseline. |
| `architect` | Onderzoekt de relevante bestaande toestand, definieert contracten en ontleedt werk in verticale slices met requirement → verificatie-traceerbaarheid. Alleen bij triggers; klein, goed begrepen werk slaat deze rol over. |
| `prototyper` | Draait uitsluitend bij materiële onzekerheid een afgebakende, geïsoleerde spike; rapporteert bewijs en conclusie. Nooit een verplichte fase. |
| `developer` | Bouwt goedgekeurde slices test-first (Red-Green-Refactor) en schrijft en draait de gefocuste tests die elke slice nodig heeft. |
| `debugger` | Reproduceert defecten minimaal, isoleert de grondoorzaak uit geverifieerde observaties en levert een geverifieerde fix met regressietest. |
| `assistant` | Handelt kleine, duidelijke klussen direct af, zonder lifecycle-ceremonie. |

Afkortingen en goedkeuringen:

- Klein, duidelijk, laag-risico werk mag Pathfinder en spikes overslaan en
  direct naar `developer` of `assistant`.
- Menselijke goedkeuring is vereist voor materiële scope-, richtings- of
  moeilijk omkeerbare keuzes.
- De prompts **instrueren** dit gedrag; ze handhaven geen
  TeDDy-harness-features technisch. Dit profiel bevat geen immutable
  sessiegeschiedenis, plan-reviewer, technische TDD-handhaving of CI-poort.

## 3. Domeinexpertise als charters

De zes charters onder `agent/skills/` blijven bestaan en zijn gekoppeld aan
de rollen via de expliciete mapping in `agent/RULES.md`:

| Domeincharter | Ondersteunt |
|---|---|
| `product-strategy-charter` | Pathfinder |
| `engineering-charter` | Architect, Prototyper (technische spikes), Developer, Debugger |
| `qa-charter` | Acceptatiecriteria- en verificatie-expertise; autoloaded bij Architect, Developer en Debugger — geen verplichte sequentiële fase |
| `design-charter` | Pathfinder, Architect, Prototyper — waar relevant |
| `content-charter` | Developer, Assistant en tekstdeliverables elders — waar relevant |
| `marketing-charter` | Pathfinder, Prototyper — waar relevant |

QA is hiermee expliciet een capaciteit rond criteria en verificatie, geen
poort na elke fase. Design, content en marketing komen alleen aan bod waar
het werk daarom vraagt.

## 4. Geverifieerd OMP-contract: `autoloadSkills`

Voor OMP 19.4.0 geldt, zoals geverifieerd:

- `autoloadSkills` in agent-frontmatter noemt skills uit de ouder-sessie.
- OMP lost die namen op tegen de skills van de ouder-sessie en injecteert
  ze **vóór de eerste prompt** van de subagent als verborgen
  skill-berichten.
- Onbekende skillnamen worden **genegeerd** — geen fout, geen lading.
- Er is **geen automatische overerving** van charters naar subagenten en
  **geen dynamisch skill-laden** buiten dit mechanisme.

Gevolgen voor het ontwerp:

- Elke lifecycle-agent koppelt zijn charters expliciet per naam in
  frontmatter (`agent/agents/*.md`).
- Workers (generieke `task`-subagenten) erven de autoloaded charters van
  hun lead **niet**; elke lead-brief moet daarom zelfstandig de outcome,
  non-goals en bestaande criteriumverwijzingen bevatten, met een verwijzing
  naar `skill://<charter>` waar chartercontext nodig is.

Zie [agent discovery][omp-agent-discovery] en [executor-injectie][omp-autoload].

[omp-agent-discovery]: https://github.com/can1357/oh-my-pi/blob/main/docs/task-agent-discovery.md
[omp-autoload]: https://github.com/can1357/oh-my-pi/blob/main/packages/coding-agent/src/task/executor.ts

## 5. Artefact- en goedkeuringsgrenzen

- **Artefacten** volgen de zes templates onder `agent/templates/`:
  `requirements-brief.md` (Pathfinder), `architecture-contract.md` en
  `vertical-slice.md` (Architect), `spike-report.md` (Prototyper),
  `debug-case.md` (Debugger), `completion-report.md` (close-out bij
  Developer/Debugger). Templategebruik is conditioneel en evenredig: geen
  schriftelijk artefact waar het werk dat niet rechtvaardigt.
- **Blijvende beslissingen** over dit profiel worden in `docs/` vastgelegd
  (dit ontwerprecord, het migratieverslag); werklogs en sessieverslagen
  horen daar niet.
- **Mensgerichte documentatie** (README, `docs/`) blijft buiten de
  geïnstalleerde payload; alleen `agent/` installeert.
- **Licentie en attributie** maken deel uit van de geïnstalleerde payload:
  `agent/LICENSES/AGPL-3.0.txt` bevat de volledige AGPL-3.0-tekst en
  `agent/NOTICE.md` de herkomst- en aanpassingsattributie (upstream TeDDy,
  vastgelegde commit `1ab9230e00f04f7716309c069d768566813724a9`, aangepast
  voor OMP op 2026-11-30, niet-officieel en niet-geaffilieerd).
- **Scope-wijzigingen** die de gebruiker expliciet goedkeurt, werken alleen
  de geraakte bestaande records bij; uitgestelde criteria worden nooit als
  gehaald gerapporteerd.
