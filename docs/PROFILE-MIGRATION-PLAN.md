# Migratieverslag: TeDDy-lifecycle voor het teddy-profiel

**Status: package 3.0.1 lokaal gereed (2026-11-30), niet gepubliceerd.
Na de lokale 3.0.0-migratie is licentie-attributie (AGPL-3.0) toegevoegd
als 3.0.1 (§8). De registratie is naar de nieuwe GitHub-bron omgezet, maar
het geïnstalleerde payload is nog 2.0.0 en gebruikt de oude
domeinroutering.**


Dit document was oorspronkelijk een voorstel voor de herinrichting van het
profiel rond de TeDDy-lifecycle. Het is nu het verslag van die migratie:
wat is gerealiseerd, welk OMP-gedrag is vastgesteld, en welke stap nog
open staat. Het blijvende ontwerp staat in `docs/PROFILE-DESIGN.md`.

## 1. Uitgevoerde wijzigingen (lokaal)

De pakketwijzigingen zijn lokaal doorgevoerd; er is geen commit/push gedaan.
Tijdens het aanmaken van de deferred Beads-slice is per ongeluk een
`omp-profile update` uitgevoerd. De registratie en installatie wijzen nu naar
de nieuwe GitHub-bron, maar die serveert nog versie 2.0.0; de geïnstalleerde
agents zijn dus nog de oude domeinagenten, niet deze lokale migratie.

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
PACKAGE-CONTRACT.md                         ongewijzigd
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

De pakketstructuur zelf voldeed al aan het contract (repositoryroot als
installatiebron; alleen `agent/` installeert) en is niet verplaatst.

## 3. Vastgesteld OMP-gedrag (`autoloadSkills`)

Het in het voorstel openstaande vraagstuk is opgelost voor OMP 19.4.0:
`autoloadSkills` in agent-frontmatter lost namen op tegen de skills van de
ouder-sessie en injecteert die vóór de eerste prompt van de subagent als
verborgen skill-berichten; onbekende namen worden genegeerd. Er is geen
automatische overerving naar subagenten en geen dynamisch laden. Charters
zijn daarom expliciet per lifecycle-agent gekoppeld; worker-briefs dragen
chartercontext zelf. Details en bronverwijzingen:
`docs/PROFILE-DESIGN.md` §4.

## 4. Versiebeslissing

De migratie verandert het gebruikersgerichte workflowcontract — routing op
zes domeinen wordt routing op de TeDDy-lifecycle — en is daarmee een breuk.
SemVer vereist dan een Major-bump: **`2.0.0` → `3.0.0`**, gedateerd
2026-11-30 in `CHANGELOG.md`.

## 5. Beads-tracking

De uitvoering liep via Beads-epic `teddy-7jj` met zes slices:

| ID | Slice | Status in dit traject |
|---|---|---|
| `teddy-7jj.1` | Lifecycle- en expertise-routering vaststellen | Uitgevoerd; `autoloadSkills`-gedrag geverifieerd (§3) |
| `teddy-7jj.2` | Lifecycle-first agent-routering implementeren | Uitgevoerd: `agent/agents/`, `agent/RULES.md` |
| `teddy-7jj.3` | Lifecycle-artefacttemplates toevoegen | Uitgevoerd: `agent/templates/` |
| `teddy-7jj.4` | README en package metadata afstemmen | Uitgevoerd: README, `config.yml`, `CHANGELOG.md`, `docs/` |
| `teddy-7jj.5` | Standalone package valideren | Uitgevoerd — `list --source .` en dry-run-installatie geslaagd; geen live installatie |
| `teddy-7jj.6` | Bestaande installatie bijwerken na publicatie 3.0.1 | **Uitgesteld** — registratie staat al op de nieuwe bron; wacht op release 3.0.1 |

## 6. Bron- en registratie-omzetting

De oude bron is uit de registratie verwijderd. De gebruiker koos ervoor geen
verdere installatie-update te doen totdat 3.0.0 op de nieuwe bron beschikbaar
is. De lokale payload is dus nog niet op het bestaande doelprofiel geïnstalleerd.

**Huidige, geverifieerde status:**

- Install-ID `omp-teddy`, doelprofiel `teddy`,
  `/home/digi4care/.omp/profiles/teddy/agent`.
- De registratiebron is nu `github:digi4care/omp-profile-teddy`;
  `github:digi4care/omp-topologies` staat niet meer als bron geregistreerd.
- De nieuwe GitHub-bron serveert nog **2.0.0** met de oude
  zes-domeinbeschrijving. De geïnstalleerde `agent/agents/` bevat nog de zes
  oude domeinagenten. De lokale 3.0.0-migratie is dus nog niet geïnstalleerd.
- `omp-profile status --install-id omp-teddy` rapporteerde
  `up-to-date`; `omp-profile doctor --install-id omp-teddy` rapporteerde
  `ok`.
- Een eerdere preview van 2.0.0 liet zien dat de update `config.yml.new`
  zou publiceren terwijl de actieve config behouden blijft. Voer vóór de
  latere 3.0.1-update opnieuw een dry-run uit; gebruik geen
  `--config-merge` of `--config-replace` zonder aparte toestemming.

De huidige bron is aangepast tijdens het aanmaken van Beads-slice `.6`:
shell-substitutie voerde de ingesloten CLI-opdracht uit voordat de versie
3.0.0 beschikbaar was. De status is nagekeken; de gebruiker heeft gevraagd
de registratie op de nieuwe bron te laten staan en pas na publicatie opnieuw
bij te werken.

Vervolgstappen:

1. Lokale package-validatie is afgerond via `teddy-7jj.5`.
2. Publiceer 3.0.1 op `github:digi4care/omp-profile-teddy`
   (commit/push valt buiten dit traject).
3. Voer daarna voor de bestaande installatie
   `omp-profile update --install-id omp-teddy --version 3.0.1` uit. Controleer
   eerst de dry-run en daarna de registry en targetstatus. Beads-slice
   `teddy-7jj.6` staat hiervoor uitgesteld.

## 7. Grenzen van dit traject

- Geen commit of push.
- Geen installatie van de lokale 3.0.0-payload in het actieve profiel
  uitgevoerd.
- Geen config-merge of config-replace; de actieve gebruikersconfig is niet
  door dit traject bewust overschreven.
- De geregistreerde bron is al omgezet; de huidige target bevat nog niet de
  lokale TeDDy-lifecyclemigratie.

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
  gezet. De lokale 3.0.1 is nog niet gepubliceerd; registratie en
  live-target zijn ongewijzigd.
