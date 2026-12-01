# Migratieverslag: TeDDy-lifecycle voor het teddy-profiel

**Status 3.0.1 (2026-11-30): gepubliceerd en geïnstalleerd. Na de lokale
3.0.0-migratie is licentie-attributie (AGPL-3.0) toegevoegd als 3.0.1
(§8). Package 3.0.1 is gepubliceerd op origin/main (commit
`3dfa915672fd949534519d0c1dbd6a2c61f746c2`) en via
`omp-profile update --install-id omp-teddy --version 3.0.1` geïnstalleerd
op `omp-teddy`; de actieve `config.yml` is handmatig gereconcilieerd
(`task.autoParallel: on`), `config.yml.new` is verwijderd en
`status`/`doctor` rapporteren gezond. Beads-slices `teddy-7jj.6` en
`teddy-7jj.7` zijn gesloten.**

**Status 4.0.0 (2026-11-30): gecommitteerd op PR-branch, niet
gepubliceerd. Het profiel is omgezet naar een getrouwe port van upstream
TeDDy op de vastgelegde commit (§9). De wijzigingen staan gecommitteerd
op branch `feat/teddy-faithful-omp-port`; zij zijn nog niet gemerged of
gepubliceerd en er is geen live-update — de installatie `omp-teddy`
draait nog 3.0.1.**


Dit document was oorspronkelijk een voorstel voor de herinrichting van het
profiel rond de TeDDy-lifecycle. Het is nu het verslag van die migratie:
wat is gerealiseerd, welk OMP-gedrag is vastgesteld, en welke stap nog
open staat. Het blijvende ontwerp staat in `docs/PROFILE-DESIGN.md`.

## 1. Uitgevoerde wijzigingen (lokaal)

De pakketwijzigingen zijn lokaal doorgevoerd; er is geen commit/push gedaan.
Tijdens het aanmaken van de deferred Beads-slice is per ongeluk een
`omp-profile update` uitgevoerd, waardoor de registratie en installatie naar
de nieuwe GitHub-bron wezen terwijl die nog versie 2.0.0 serveerde. Dat
voorval is later opgelost: 3.0.1 is op die bron gepubliceerd en op
`omp-teddy` geïnstalleerd (§6).

- **Lifecycle-agenten** onder `agent/agents/`: `pathfinder.md`,
  `architect.md`, `prototyper.md`, `developer.md`, `debugger.md`,
  `assistant.md` — ter vervanging van de zes domeinagenten
  (`product-strategy`, `engineering`, `qa`, `design`, `content`,
  `marketing`).
- **Routering** in `agent/RULES.md` herschreven naar lifecycle-first:
  routingtabel per rol, afkortingen en goedkeuringsgrenzen, en de expliciete
  charter-mapping (welke expertise welke rol autoloaded).
- **Charters behouden** onder `agent/skills/` als domeinexpertise; geen
  zes extra fasen.
- **Zes templates toegevoegd** onder `agent/templates/`:
  `requirements-brief.md`, `architecture-contract.md`, `spike-report.md`,
  `vertical-slice.md`, `debug-case.md`, `completion-report.md`.
- **Manifest** `config.yml`: versie `2.0.0` → `3.0.0`, beschrijving
  herschreven naar het lifecycle-model; naam `teddy` en
  `installable: true` ongewijzigd.
- **Changelog** `CHANGELOG.md`: gedateerde 3.0.0-entry met de breaking
  change vastgelegd.
- **README** herschreven: doel, doelgroep/taken, werkelijk geïnstalleerd
  gedrag, vereisten, beperkingen/non-goals, goedkeuringsgrenzen, installatie-
  en update-procedure, en de eerlijke relatie tot TeDDy.
- **Ontwerprecord** `docs/PROFILE-DESIGN.md` toegevoegd.

## 2. Gerealiseerde doelstructuur

```
README.md                                   aangescherpt (dit traject)
PACKAGE-CONTRACT.md                         ongewijzigd (inmiddels verwijderd; zie notitie onder)
CHANGELOG.md                                3.0.0-entry toegevoegd
config.yml                                  versie 3.0.0, lifecycle-beschrijving
docs/
  PROFILE-DESIGN.md                         ontwerprecord (nieuw)
  PROFILE-MIGRATION-PLAN.md                 dit verslag
agent/                                      enige geïnstalleerde payload
  RULES.md                                  lifecycle-first routering
  config.yml                                task- en model-role overlay
  agents/
    pathfinder.md  architect.md  prototyper.md
    developer.md   debugger.md   assistant.md
  skills/                                   zes domeincharters (behouden)
    product-strategy-charter/  engineering-charter/  qa-charter/
    design-charter/            content-charter/     marketing-charter/
  templates/
    requirements-brief.md      architecture-contract.md  spike-report.md
    vertical-slice.md          debug-case.md             completion-report.md
```

Deze structuur is die van 3.0.0/3.0.1; de 4.0.0-port heeft de charters
verwijderd en de zes eigen templates vervangen door de tien
upstream-templates (§9).

**Notitie (2026-12-01):** `PACKAGE-CONTRACT.md` is inmiddels als verweesd
document verwijderd; de canonieke
[profielpakketspecificatie](https://github.com/digi4care/omp-profile-installer/blob/main/omp-profile-example/docs/PROFILE-PACKAGE-SPEC.md)
in de installer-repository is leidend voor het pakketcontract. De
vermelding in de structuur hierboven beschrijft de historische toestand.

De pakketstructuur zelf voldeed al aan het contract (repositoryroot als
installatiebron; alleen `agent/` installeert) en is niet verplaatst.

## 3. Vastgesteld OMP-gedrag (`autoloadSkills`)

Het in het voorstel openstaande vraagstuk is opgelost voor OMP 19.4.0:
`autoloadSkills` in agent-frontmatter lost namen op tegen de skills van de
ouder-sessie en injecteert die vóór de eerste prompt van de subagent als
verborgen skill-berichten; onbekende namen worden genegeerd. Er is geen
automatische overerving naar subagenten en geen dynamisch laden. Charters
zijn daarom expliciet per lifecycle-agent gekoppeld; worker-briefs dragen
chartercontext zelf. Details en bronverwijzingen staan in de 3.x-versie
van `docs/PROFILE-DESIGN.md`; het huidige ontwerprecord beschrijft de
4.0.0-port en bevat deze details niet meer. De 3.x-tekst is beschikbaar
in de bestandshistorie van dit document, bijvoorbeeld op commit
`3dfa915672fd949534519d0c1dbd6a2c61f746c2`.

## 4. Versiebeslissing

De migratie verandert het gebruikersgerichte workflowcontract — routing op
zes domeinen wordt routing op de TeDDy-lifecycle — en is daarmee een breuk.
SemVer vereist dan een Major-bump: **`2.0.0` → `3.0.0`**, gedateerd
2026-11-30 in `CHANGELOG.md`.

## 5. Beads-tracking

De uitvoering liep via Beads-epic `teddy-7jj` met zeven slices:

| ID | Slice | Status in dit traject |
|---|---|---|
| `teddy-7jj.1` | Lifecycle- en expertise-routering vaststellen | Uitgevoerd; `autoloadSkills`-gedrag geverifieerd (§3) |
| `teddy-7jj.2` | Lifecycle-first agent-routering implementeren | Uitgevoerd: `agent/agents/`, `agent/RULES.md` |
| `teddy-7jj.3` | Lifecycle-artefacttemplates toevoegen | Uitgevoerd: `agent/templates/` |
| `teddy-7jj.4` | README en package metadata afstemmen | Uitgevoerd: README, `config.yml`, `CHANGELOG.md`, `docs/` |
| `teddy-7jj.5` | Standalone package valideren | Uitgevoerd — `list --source .` en dry-run-installatie geslaagd; geen live installatie |
| `teddy-7jj.6` | Bestaande installatie bijwerken na publicatie 3.0.1 | **Gesloten** — 3.0.1 gepubliceerd op origin/main (commit `3dfa915672fd949534519d0c1dbd6a2c61f746c2`) en geïnstalleerd op `omp-teddy` |
| `teddy-7jj.7` | Licentie-attributie (AGPL-3.0) toevoegen | **Gesloten** — `LICENSE`, `agent/LICENSES/AGPL-3.0.txt` en NOTICE toegevoegd; versie 3.0.1 (§8) |

## 6. Bron- en registratie-omzetting

De oude bron is uit de registratie verwijderd. De gebruiker koos ervoor geen
verdere installatie-update te doen totdat de migratie op de nieuwe bron
beschikbaar was. Inmiddels is 3.0.1 gepubliceerd en op het bestaande
doelprofiel geïnstalleerd.

**Huidige, geverifieerde status (na publicatie 3.0.1):**

- Install-ID `omp-teddy`, doelprofiel `teddy`,
  `/home/digi4care/.omp/profiles/teddy/agent`.
- De registratiebron is `github:digi4care/omp-profile-teddy`;
  `github:digi4care/omp-topologies` staat niet meer als bron geregistreerd.
- De bron dient **3.0.1** op origin/main (commit
  `3dfa915672fd949534519d0c1dbd6a2c61f746c2`); de installatie `omp-teddy`
  is via `omp-profile update --install-id omp-teddy --version 3.0.1`
  bijgewerkt. Het geïnstalleerde payload bevat de zes lifecycle-agenten
  en de attributie- en licentiebestanden onder `agent/`
  (`agent/LICENSES/AGPL-3.0.txt`, `agent/NOTICE.md`); de `LICENSE` op de
  repositoryroot is een repo-niveau bestand en maakt geen deel uit van
  het geïnstalleerde payload.
- De installer liet de actieve `config.yml` ongemoeid en maakte een
  `config.yml.new`-kandidaat; die is handmatig gereconcilieerd
  (`task.autoParallel: on` overgenomen) en verwijderd. Er is geen
  `--config-merge` of `--config-replace` gebruikt.
- `omp-profile status --install-id omp-teddy` en
  `omp-profile doctor --install-id omp-teddy` rapporteren gezond op het
  gepubliceerde commit. Beads-slices `teddy-7jj.6` en `teddy-7jj.7` zijn
  gesloten.

Historisch voorval (opgelost): de huidige bron is aangepast tijdens het
aanmaken van Beads-slice `.6` — shell-substitutie voerde de ingesloten
CLI-opdracht uit voordat versie 3.0.0 beschikbaar was, waardoor de
registratie en installatie toen naar een bron met nog 2.0.0 wezen. De
gebruiker koos de registratie te laten staan en pas na publicatie opnieuw
bij te werken; dat is met de 3.0.1-publicatie en -installatie alsnog
gebeurd.

Vervolgstappen:

1. Lokale package-validatie is afgerond via `teddy-7jj.5`.
2. Publicatie van 3.0.1 op `github:digi4care/omp-profile-teddy` en de
   update van `omp-teddy` naar 3.0.1 zijn uitgevoerd (`teddy-7jj.6`,
   gesloten).
3. De 4.0.0-port staat klaar op branch `feat/teddy-faithful-omp-port`;
   publicatie daarvan en een latere live-update vallen buiten dit
   traject.

## 7. Grenzen van dit traject

- De 3.0.0-wijzigingen zijn zonder commit/push doorgevoerd; de
  4.0.0-port is gecommitteerd op branch `feat/teddy-faithful-omp-port`
  maar niet gemerged of gepubliceerd. De 3.0.1-publicatie op origin/main
  is de enige push naar de hoofdlijn in dit dossier (§6).
- De 4.0.0-port is niet in het actieve profiel geïnstalleerd; `omp-teddy`
  draait 3.0.1.
- Geen config-merge of config-replace; de actieve gebruikersconfig is bij
  de 3.0.1-update handmatig gereconcilieerd, niet overschreven.
- De geregistreerde bron is omgezet en dient inmiddels 3.0.1; de
  4.0.0-payload staat alleen lokaal.

## 8. Licentie-attributie (3.0.1)

Na de 3.0.0-migratie is de licentie van het package vastgelegd, eveneens
lokaal en zonder commit/push:

- **`LICENSE`** (repositoryroot) en **`agent/LICENSES/AGPL-3.0.txt`**
  (geïnstalleerde payload): twee identieke, verbatim kopieën van de
  GNU Affero General Public License v3.0 uit het upstream TeDDy-project
  (`atte500/TeDDy`, commit
  `1ab9230e00f04f7716309c069d768566813724a9`).
- **`agent/NOTICE.md`**: attributie met upstream-repository, vastgelegde
  commit, aanpassingsdatum voor OMP (2026-11-30) en een expliciete
  vermelding dat dit profiel geen officieel TeDDy-release is en niet
  geaffilieerd is met het upstream-project.
- **README**: bijpassende licentie- en attributiesectie toegevoegd.
- **Versie** `3.0.0` → `3.0.1` in `config.yml` en `CHANGELOG.md`; de
  release- en updateverwijzingen in README en dit verslag zijn op 3.0.1
  gezet. 3.0.1 is inmiddels gepubliceerd op origin/main (commit
  `3dfa915672fd949534519d0c1dbd6a2c61f746c2`) en geïnstalleerd op
  `omp-teddy` (§6).

## 9. Getrouwe TeDDy-port (4.0.0)

Na 3.0.1 is het profiel omgezet naar een getrouwe port van de upstream
TeDDy-methode op commit `1ab9230e00f04f7716309c069d768566813724a9`. De
wijzigingen zijn gecommitteerd op branch `feat/teddy-faithful-omp-port`
maar nog niet gemerged of gepubliceerd; de live-installatie is niet
aangeraakt en draait nog 3.0.1:

- **Rollen:** de zes agents onder `agent/agents/` zijn herschreven vanuit
  de upstream rolprompts (`src/teddy_executor/resources/config/prompts/`).
  De fasen, volgorde, stapdetails en goedkeuringspoorten zijn behouden;
  alleen OMP-tool-aanroepen, routering via de hoofdsessie, OMP-native
  planreview en de `teddy_spike_gate`-toolinterface zijn aangepast.
- **Charters verwijderd:** de zes domeincharters onder `agent/skills/`
  zijn verwijderd. Het waren een OMP-specifieke toevoeging, geen onderdeel
  van TeDDy; er komen geen vervangers.
- **Templates vervangen:** de zes eigen 3.x-templates zijn vervangen door
  de tien upstream-templates onder `agent/templates/` (`PROJECT.md`,
  `ARCHITECTURE.md`, `milestone.md`, `specification-document.md`,
  `component-design.md`, `vertical-slice.md`, `case-file.md`,
  `tooling.md`, `pre-commit.md`, `ci.md`). Projectartefacten volgen de
  upstream-conventies `docs/project/` en `docs/architecture/`;
  bootstrapping is expliciet en met voorbeeldweergave, nooit stil
  overschrijvend.
- **Spike-gate:** nieuwe extensie `agent/extensions/teddy-spike-gate.ts`
  met de custom tool `teddy_spike_gate` (`begin`/`approve`/`conclude`). De
  hoofdsessie is de enige aanroeper: zij roept `begin` aan vóór de eerste
  dispatch van de Prototyper-subagent, waarna directe
  OMP-`write`/`edit`-aanroepen in die sessie worden begrensd tot
  `spikes/prototypes/<scope-slug>/`. De hoofdsessie zorgt vóór `begin`
  dat de toegewezen slice al bestaat; een ontbrekende slice wordt in een
  eerdere artefactfase aangemaakt, niet door de eerste
  Prototyper-dispatch. Na terugkeer van de eerste dispatch (Triage →
  Prototyping → Alignment) leest en beoordeelt de hoofdsessie het
  artefact en roept zij `approve` aan via `ctx.ui.confirm` op het
  Alignment-punt. Alleen een expliciete goedkeuring leidt tot een
  vervolgdispatch voor Documentation → Conclusion; de
  write/edit-begrenzing blijft daarbij actief. Zodra die vervolgdispatch
  terugkeert meldt de hoofdsessie dat met `conclude` — alleen `conclude`
  heft de begrenzing op — en pas daarna staat een overdracht aan de
  developer toe. Weigering is definitief voor die spike en stopt vóór
  Documentation/Conclusion en de developer; het bewijs blijft bewaard.
  De gate-status is per OMP-sessie en wordt niet overgeërfd door
  kind-sessies — de write/edit-hook bewaakt alleen de sessie die de gate
  bezit; de Prototyper-subagent (die zelf de gate nooit aanroept en geen
  leaf-workers spawnt) wordt gestuurd door zijn prompt en de overdracht
  via de hoofdsessie. De gate dekt alleen directe gestructureerde writes
  — shell, eval en helperprocessen zijn expliciet geen harde
  beveiligingsgrens.
- **Kwaliteitspoorten als projectartefacten:** pre-commit- en
  CI-inrichting zijn projectartefacten die uit de templates worden
  opgebouwd (Milestone 0 of expliciete adoptie); de profielinstallatie
  configureert ze niet automatisch.
- **Verificatie:** Developer en Debugger draaien per deliverable de
  volledige testsuite via het projectcommando (Integration- en
  Verification-fase), conform upstream; dit vervangt de 3.x-regel
  "alleen gefocuste tests".
- **Config:** in `agent/config.yml` zijn de modelrollen `qa-model` en
  `design-model` verwijderd; `task` en `engineering-model` blijven.
- **Versie:** `3.0.1` → `4.0.0` in `config.yml` en `CHANGELOG.md`; README,
  ontwerprecord en NOTICE bijgewerkt.
