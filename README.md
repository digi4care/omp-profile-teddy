# teddy — OMP-profiel (TeDDy-port)

OMP-profielpakket dat de TeDDy-werkwijze (Test-Driven Development met een
vaste set rollen, roadmap-artefacten en spike-proces) als agents, regels,
templates en een spike-gate-extensie in OMP installeert.

Dit is een getrouwe port van upstream TeDDy op commit
`1ab9230e00f04f7716309c069d768566813724a9`
([github.com/atte500/TeDDy](https://github.com/atte500/TeDDy)). De zes
rolagents volgen de upstream rolprompts met hun fasen, volgorde,
stapdetails en goedkeuringspoorten; alleen OMP-tool-aanroepen, routering
via de hoofdsessie, OMP-native planreview en de
`teddy_spike_gate`-toolinterface zijn aangepast. De TeDDy-runtime en
harnas zijn geen onderdeel van dit profiel.

## Licentie en herkomst

Dit profiel is een port van TeDDy en valt onder de GNU Affero General
Public License v3.0. Zie `LICENSE` (repositoryroot),
`agent/LICENSES/AGPL-3.0.txt` (volledige licentietekst) en
`agent/NOTICE.md` (bronvermelding). De upstream-bron en vastgelegde
commit staan in `agent/NOTICE.md`.

## Voorwaarden

- OMP met profielondersteuning en de [`omp-profile`-CLI](https://github.com/digi4care/omp-profile-installer)
  (install/update via `omp-profile`, niet via `omp profile`).
- Een project met een testrunner; de projectcommando's staan in
  `docs/project/PROJECT.md` onder `## Tooling` en worden door de agents
  gebruikt voor alle test-, commit- en push-stappen.

## Installatie

```bash
omp-profile install --profile teddy \
  --source github:digi4care/omp-profile-teddy \
  --target-profile teddy --install-id omp-teddy
```

De repositoryroot is de bron; alleen de map `agent/` wordt geïnstalleerd
(zie `PACKAGE-CONTRACT.md`). De `--install-id` is de registratienaam
waaronder latere `update`- en `status`-aanroepen deze installatie
aanspreken; laat je hem weg, dan geldt de doelprofielnaam.

## Hoe TeDDy werkt

TeDDy kent zes rollen met vaste fase-workflows. De hoofdsessie routeert
werk op artefact en fase — niet op domeinwoord — naar één van deze rollen:

| Rol | Fasen | Wanneer |
|---|---|---|
| `pathfinder` | Triage → Discovery → Documentation → Alignment → Conclusion | Werk classificeren; roadmap bijhouden; domeinvragen aan de gebruiker |
| `architect` | Exploration → Design → Alignment → Conclusion | Contract-first Ports & Adapters-ontwerp; mijlpalen en slices |
| `prototyper` | Triage → Prototyping → Alignment → Documentation → Conclusion | Onzekerheden empirisch onderzoeken in `spikes/prototypes/<scope-slug>/` |
| `developer` | Orientation → Implementation → Integration → Documentation → Delivery → Verification → Conclusion | Eén atomaire deliverable tegelijk, TDD, continuous green |
| `debugger` | Reproduction → Investigation → Alignment → Conclusion | Case file, MRE, causaal model, replica-bewijs vóór de fix |
| `assistant` | Execution → Alignment → Conclusion | Tactisch eenmalig werk |

Vaste poorten in het proces:

- Ontwerpen gaan pas na gebruikersgoedkeuring naar implementatie; die
  goedkeuring verloopt via de OMP-native planreview van de hoofdsessie.
- Een spike werkt uitsluitend in `spikes/prototypes/<scope-slug>/` en
  levert empirisch bewijs. De hoofdsessie opent de gate vóór de eerste
  Prototyper-dispatch (Triage → Prototyping → Alignment), reviewt het
  teruggeleverde artefact en vraagt op dat Alignment-punt expliciete
  gebruikersgoedkeuring. Pas na goedkeuring volgt een vervolgdispatch
  voor Documentation → Conclusion; zodra die terugkeert meldt de
  hoofdsessie dat met `conclude` — alleen `conclude` heft de
  schrijfgate op — en pas daarna gaat het werk naar de developer.
- De developer draait per deliverable de volledige testsuite via het
  projectcommando. De rol-prompts schrijven dit continuous-green-gedrag
  voor; het profiel dwingt het niet technisch af.
- De debugger repareert geen productiecode voordat een geïsoleerde
  replica de fout reproduceert en de voorgestelde fix verifieert.
- Pre-commit-hooks en CI zijn projectartefacten die uit de meegeleverde
  templates worden opgebouwd (Milestone 0 of expliciete adoptie); de
  profielinstallatie configureert ze niet automatisch.

## Artefacten

Projectartefacten volgen de upstream-conventies:

- `docs/project/PROJECT.md` — visie, principes, roadmap, tooling.
- `docs/project/milestones/MM-<slug>.md` — mijlpalen met slices.
- `docs/project/slices/MM-SS-<slug>.md` — verticale slices.
- `docs/project/debugging/NN-<slug>.md` — case files.
- `docs/project/specs/<name>.md` — specificaties.
- `docs/project/releases/v<version>.md` — releases.
- `docs/architecture/` — ARCHITECTURE.md plus BOUNDARY/LAYER/TYPE-docs.
- `spikes/prototypes/<scope-slug>/`, `spikes/debug/<scope-slug>/` —
  geïsoleerd spike- en probeerwerk.

De tien upstream-templates staan in `agent/templates/` (`PROJECT.md`,
`ARCHITECTURE.md`, `milestone.md`, `specification-document.md`,
`component-design.md`, `vertical-slice.md`, `case-file.md`, `tooling.md`,
`pre-commit.md`, `ci.md`). Bootstrappen in een project is expliciet en
met voorbeeldweergave — bestaande bestanden worden nooit stil
overschreven.

## Planreview, extensies en de grens van de spike-gate

Planreview is native in OMP: ontwerp- en spike-goedkeuringen lopen via de
review- en bevestigingsstromen van de hoofdsessie; er is geen aparte
TeDDy-planreviewer nodig.

De extensie `agent/extensions/teddy-spike-gate.ts` levert de custom tool
`teddy_spike_gate`. De hoofdsessie is de enige aanroeper en gebruikt de
tool rond de Prototyper-handoff:

- `begin(sliceId, scopeSlug)` — aangeroepen door de hoofdsessie vóór de
  eerste dispatch van de Prototyper-subagent. Start één actieve spike en
  begrenst directe OMP-`write`/`edit`-aanroepen in die sessie tot
  `spikes/prototypes/<scopeSlug>/`. De hoofdsessie zorgt vóór `begin`
  dat de toegewezen slice al bestaat; een ontbrekende slice wordt in een
  eerdere artefactfase aangemaakt, niet door de eerste
  Prototyper-dispatch.
- `approve(sliceId, artifactPath, summary)` — aangeroepen door de
  hoofdsessie nadat zij het door de eerste dispatch (Triage →
  Prototyping → Alignment) teruggeleverde artefact heeft gelezen en
  beoordeeld. Toont artefact en samenvatting ter bevestiging aan de
  gebruiker, op het Alignment-punt van de spike. Alleen een expliciete
  goedkeuring leidt tot een vervolgdispatch voor Documentation →
  Conclusion; de write/edit-begrenzing blijft actief tot dat vervolg
  terugkeert. Weigering is definitief voor die spike en stopt
  vóór Documentation/Conclusion en de developer; het bewijs blijft
  bewaard. Zonder UI (headless) geldt de spike als geweigerd.
- `conclude(sliceId)` — aangeroepen door de hoofdsessie zodra het
  goedgekeurde Prototyper-vervolg voor Documentation → Conclusion is
  teruggekeerd. Alleen `conclude` heft de write/edit-begrenzing op; pas
  daarna staat een overdracht aan de developer toe.

De gate-status is per OMP-sessie en wordt niet overgeërfd door
kind-sessies. De write/edit-hook van de extensie is daardoor alleen een
vangrail in de sessie die de gate bezit; de Prototyper-subagent wordt
gestuurd door zijn prompt en de overdracht via de hoofdsessie, niet door
een harde sessie-overstijgende blokkade. De Prototyper roept de gate zelf
nooit aan en spawnt geen leaf-workers.

Bekende grens: de gate haakt alleen op directe gestructureerde writes van
OMP. Shell-commando's, eval en helperprocessen vallen buiten de gate en
zijn expliciet geen harde beveiligingsgrens. De workflow en menselijke
review blijven eerlijk over die grens; er is geen automatisch
"evidence passed"-signaal — de gebruiker keurt een echt artefactpad en
een echte samenvatting.

## Process rules and OMP enforcement

- The role prompts prescribe TeDDy's phase order, evidence requirements,
  atomic TDD, and continuous-green checks. They do not technically enforce
  TDD or guarantee a full test run.
- OMP's native plan-review handles planning approval. The main session is
  the sole caller of the spike extension: it calls `begin` before the
  first Prototyper dispatch (Triage → Prototyping → Alignment) and
  `approve` after reviewing the returned artifact, at the spike's
  Alignment point. Only after approval does it dispatch the Prototyper
  continuation for Documentation → Conclusion; when that continuation
  returns it reports the return via `conclude` — the only action that
  lifts the write gate — and only after `conclude` may it hand work to
  the Developer. The extension's
  direct-`write`/`edit` block outside the active prototype directory
  applies only in the session that owns the gate; its state is per OMP
  session and is not inherited by the Prototyper child. The child is
  governed by its prompt and the main-session handoff, not sandboxed, and
  the main session remains responsible for the phase order around the
  gate.
- The gate is not a sandbox: Bash/Eval and helper processes can bypass
  the direct-write hook. The Prototyper must inspect the project
  diff/status before reporting back and stop if production files changed.
- Pre-commit and CI templates are opt-in project artifacts; the profile
  does not install or configure them automatically.

## Migratie, release en update

- Dit is versie 4.0.0, een breaking wijziging ten opzichte van 3.x: de
  zes domeincharters onder `agent/skills/` zijn verwijderd en de zes
  eigen 3.x-templates zijn vervangen door de tien upstream-templates.
  Zie `CHANGELOG.md` en `docs/PROFILE-MIGRATION-PLAN.md`.
- Updaten naar een nieuwe release (op de install-ID uit de
  installatiestap):

  ```bash
  omp-profile update --install-id omp-teddy
  ```

## Bestanden

| Pad | Rol |
| --- | --- |
| `config.yml` | pakketmetadata (naam, versie, beschrijving) |
| `agent/config.yml` | subagent- en modelconfiguratie |
| `agent/RULES.md` | routing-, fase-, artefact- en gate-regels |
| `agent/agents/*.md` | de zes TeDDy-rolagents |
| `agent/templates/*.md` | de tien upstream-artefacttemplates |
| `agent/extensions/teddy-spike-gate.ts` | spike-gate-extensie |
| `agent/NOTICE.md` | bronvermelding TeDDy |
| `docs/PROFILE-DESIGN.md` | ontwerprecord |
| `docs/PROFILE-MIGRATION-PLAN.md` | migratieverslag |
