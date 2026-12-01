# Ontwerprecord: het teddy-profiel

Dit document legt het blijvende ontwerp van het `teddy`-profiel vast:
wat het is, welke keuzes zijn gemaakt, waarom, en waar de grenzen liggen.
Het is geen plan of werkinstructie. Versie en datum staan alleen in
`config.yml` en `CHANGELOG.md`.

## Doel

Het profiel maakt van OMP een getrouwe TeDDy-werkwijze: zes rollen met
hun upstream fase-workflows, artefactconventies onder `docs/`, en
kwaliteitspoorten als projectartefacten. TeDDy is een TDD-harnas
(Test-Driven Development) met een vast patroon van rolprompts,
roadmap-artefacten en spike-proces; dit profiel port dat patroon naar
OMP. De upstream-bron en de vastgelegde commit staan in
`agent/NOTICE.md`.

## Gekozen model

**Getrouwe port van de TeDDy-methode op commit
`1ab9230e00f04f7716309c069d768566813724a9`.** De zes rollen onder
`agent/agents/` zijn herschreven vanuit de upstream rolprompts; hun fasen,
volgorde, stapdetails en goedkeuringspoorten zijn behouden. Alleen
OMP-tool-aanroepen, routering via de hoofdsessie, OMP-native planreview
en de `teddy_spike_gate`-toolinterface zijn aangepast.

De zes rollen:

- **pathfinder** — Triage → Discovery → Documentation → Alignment →
  Conclusion. Classificeert binnenkomend werk (niet-gedragswerk,
  mijlpaal, ad-hoc slice, case file), onderhoudt PROJECT.md en legt
  onopgeloste domeinvragen aan de gebruiker voor.
- **architect** — Exploration → Design → Alignment → Conclusion.
  Contract-first Ports & Adapters-ontwerp, mijlpalen en verticale
  slices; artefacten onder `docs/architecture/`.
- **prototyper** — Triage → Prototyping → Alignment → Documentation →
  Conclusion. Triageert technische, functionele en harness-onzekerheden;
  werkt alleen in `spikes/prototypes/<scope-slug>/`; empirisch bewijs.
  De hoofdsessie draait de rol in twee dispatches: de eerste dekt
  Triage → Prototyping → Alignment en rapporteert artefactpad en bewijs;
  de hoofdsessie regelt via de gate op dat Alignment-punt expliciete
  gebruikersgoedkeuring en dispatcht pas daarna het vervolg voor
  Documentation → Conclusion. Zodra dat vervolg terugkeert meldt de
  hoofdsessie dat met `conclude` — alleen `conclude` heft de
  write/edit-begrenzing op — en pas daarna volgt de Developer-overdracht.
- **developer** — Orientation → Implementation → Integration →
  Documentation → Delivery → Verification → Conclusion. Eén atomaire
  deliverable tegelijk, Red-Green-Refactor, continuous green via het
  projectcommando.
- **debugger** — Reproduction → Investigation → Alignment → Conclusion.
  Case file, MRE, causaal model, geïsoleerde replica en bewijs vóór de
  productie-fix.
- **assistant** — Execution → Alignment → Conclusion. Tactisch
  eenmalig werk; geeft materieel werk terug aan de hoofdsessie.

De zes domeincharters uit 3.x (`product-strategy-`, `engineering-`,
`qa-`, `design-`, `content-`, `marketing-charter`) zijn verwijderd. Het
waren een OMP-specifieke toevoeging, geen onderdeel van TeDDy; er komen
geen vervangers.

## Routing

De hoofdsessie routeert op artefact en fase, niet op domeinwoord. De
fasen van elke rol zijn vaste poorten: een ontwerp zonder
gebruikersgoedkeuring gaat niet naar de developer; een spike gaat pas na
een goedgekeurd artefact, een teruggekeerde
Documentation/Conclusion-vervolgdispatch en de `conclude`-melding
daarvan naar de implementatie; een bug
zonder gerepliceerd causaal model krijgt geen productie-fix. De volledige
routing- en poortregels staan in `agent/RULES.md`.

## Spike-gate

De extensie `agent/extensions/teddy-spike-gate.ts` levert de custom tool
`teddy_spike_gate` met drie acties. De hoofdsessie is de enige aanroeper
en gebruikt de tool rond de Prototyper-handoff:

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
  beoordeeld. Toont artefact en samenvatting via `ctx.ui.confirm` op het
  Alignment-punt van de spike. Goedkeuring laat de gate actief; de
  hoofdsessie dispatcht daarna het Prototyper-vervolg voor
  Documentation → Conclusion, terwijl de write/edit-begrenzing van
  kracht blijft. Weigering is definitief voor die spike — stop vóór
  Documentation/Conclusion en de developer, bewaar het bewijs en wacht
  op nieuwe richting van de gebruiker.
- `conclude(sliceId)` — aangeroepen door de hoofdsessie zodra het
  goedgekeurde Prototyper-vervolg voor Documentation → Conclusion is
  teruggekeerd. Alleen `conclude` heft de write/edit-begrenzing op; pas
  daarna staat een overdracht aan de developer toe.

Alleen de minimale actieve gate-beslissing wordt gepersisteerd
(`pi.appendEntry` plus session-start replay); projectartefacten blijven
de bron van waarheid.

**Status is per sessie:** de gate-status leeft in de OMP-sessie die
`begin` aanriep en wordt niet overgeërfd door kind-sessies. De
write/edit-hook is daardoor een vangrail in alleen de sessie die de gate
bezit. De Prototyper-subagent roept de gate zelf nooit aan, spawnt geen
leaf-workers, en wordt gestuurd door zijn prompt en de overdracht via de
hoofdsessie — niet gesandboxt en niet gedekt door een harde
sessie-overstijgende blokkade. Er is bewust geen cross-session global
store.

**Grens van de gate:** de gate haakt alleen op directe gestructureerde
writes. Shell-commando's, eval en helperprocessen zijn expliciet geen
harde beveiligingsgrens. De workflow en menselijke review blijven eerlijk
over die grens; er is geen automatisch "evidence passed"-signaal — de
gebruiker keurt een echt artefactpad en een echte samenvatting.

## Artefacten en kwaliteitspoorten

Projectartefacten volgen de upstream-conventies: `docs/project/`
(PROJECT.md, milestones/, slices/, debugging/, specs/, releases/) en
`docs/architecture/` (ARCHITECTURE.md plus BOUNDARY/LAYER/TYPE). De tien
upstream-templates staan als mastervoorschriften in `agent/templates/`
en worden expliciet en met voorbeeldweergave in een project
gebootstrapt — nooit stil overschrijvend.

Pre-commit-hooks en CI zijn projectartefacten die uit de templates
`pre-commit.md` en `ci.md` worden opgebouwd (Milestone 0 of expliciete
adoptie). De profielinstallatie configureert ze niet automatisch.
Upstream TeDDy behandelt de volledige testsuite als verplichte poort per
deliverable; het projectcommando in `docs/project/PROJECT.md`
(`## Tooling`) is de enige bron van waarheid. Dit vervangt de 3.x-regel
"alleen gefocuste tests".

## Configuratie

- `task.maxRecursionDepth: 2` — hoofdsessie → lifecycle-rol → leaf-worker.
- `task.eager: always`, `task.autoParallel: on`, `task.maxConcurrency: 4`.
- `task.isolation.enabled: true` met `merge: patch` — alleen voor
  expliciet geïsoleerd werk (git-worktrees), niet als standaard.
- Modelrollen: `task` (algemene subagents) en `engineering-model`
  (developer en debugger). De rollen `qa-model` en `design-model` uit
  3.x zijn verwijderd omdat niets ernaar verwijst.

## Installeren en updaten

Installatie en update lopen via de `omp-profile`-CLI volgens het
omp-profile contract: de repositoryroot is de bron, alleen `agent/`
wordt geïnstalleerd. Installeren:

```sh
omp-profile install --profile teddy \
  --source github:digi4care/omp-profile-teddy \
  --target-profile teddy --install-id omp-teddy
```

Updaten van een bestaande installatie vereist de install-ID:

```sh
omp-profile update --install-id omp-teddy
```

Het contract staat in de canonieke
[profielpakketspecificatie](https://github.com/digi4care/omp-profile-installer/blob/main/omp-profile-example/docs/PROFILE-PACKAGE-SPEC.md)
in de installer-repository. Versies staan in
`config.yml` en `CHANGELOG.md`.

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
| `docs/PROFILE-DESIGN.md` | dit ontwerprecord |
| `docs/PROFILE-MIGRATION-PLAN.md` | migratieverslag |

## Open punten

- De live-installatie `omp-teddy` draait 3.0.1 (gepubliceerd op
  origin/main, commit `3dfa915672fd949534519d0c1dbd6a2c61f746c2`). Deze
  4.0.0-port is gecommitteerd op branch `feat/teddy-faithful-omp-port`
  maar nog niet gemerged of gepubliceerd; er is geen live-update
  uitgevoerd.
- De spike-gate haakt alleen op directe gestructureerde writes;
  shell-, eval- en helperpaden zijn geen harde beveiligingsgrens (zie
  "Grens van de gate").
- De gate-status is per OMP-sessie en wordt niet overgeërfd door
  kind-sessies; de write/edit-hook bewaakt alleen de sessie die de gate
  bezit. De Prototyper-subagent valt buiten die hook en wordt gestuurd
  door zijn prompt en de overdracht via de hoofdsessie (zie "Status is
  per sessie").
- Er is geen onveranderbaar auditspoor: alleen de minimale actieve
  gate-beslissing wordt gepersisteerd; projectartefacten blijven de
  enige bron van waarheid.
