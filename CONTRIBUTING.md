# Contributing — CIIRC Smart Home Showroom Platform

Děkujeme za příspěvek do platformy showroomu CIIRC ČVUT. Tento dokument popisuje
vývojové prostředí, coding standards, testování, práci s větvemi a to, jak je
zablokované produkční nasazení.

## Předpoklady

- **Node.js 24** (lokální vývoj používá `npm`; runtime kontejnerů běží na
  `node:24.16.0-alpine`).
- **Docker** + Docker Compose plugin (pro simulační/hardware stack).
- `make` (orchestruje běžné úlohy).

## Vývojové prostředí

```bash
make bootstrap     # instalace závislostí a inicializace prostředí
make doctor        # kontrola prerekvizit (Node, Docker, konfigurace)
make up            # nastartuje simulační stack (compose.yaml)
make down          # zastaví stack
```

Aplikace jsou npm workspaces:

- `packages/contracts` — sdílená Zod schémata, MQTT/entity-id helpery, gate
- `apps/showroom-controller` — normalizační vrstva + API
- `apps/device-simulator` — simulace zařízení
- `apps/ha-bootstrap` — bootstrap konfigurace Home Assistant
- `docs` — VitePress dokumentace

## Coding standards

- **TypeScript strict.** `tsconfig.base.json` je ve strict módu. **Žádné `any`** —
  místo toho přesné typy nebo `unknown` s validací (Zod).
- **ESLint + Prettier.** Flat config je `eslint.config.js`; formát řídí
  `.prettierrc.json`. Kód musí projít `npm run lint` i `npm run format:check`.
- **Jazyk.** Kód, identifikátory, komentáře a technické logy jsou **anglicky**.
  Uživatelské (UI) texty pro showroom jsou **česky**.
- **Validace na hranicích.** Vstupy (MQTT payloady, inventáře, API) se validují
  Zod schématy z `packages/contracts`; nedůvěřuj neověřeným datům.
- **Pinned verze.** Nikdy nepřidávej `latest`/`stable` tagy; verze komponent
  patří do `versions.env`.

Před odesláním změny lokálně spusť:

```bash
npm run lint
npm run format:check
npm run typecheck
npm test
```

nebo hromadně přes `make lint`, `make validate`, `make test`.

## Testování

Platforma má několik úrovní testů (Vitest + integrační/akceptační):

```bash
make test              # kompletní testy
make test-unit         # jednotkové testy (npm run test:unit)
make test-integration  # integrační testy proti brokeru (npm run test:integration)
make test-e2e          # end-to-end
make acceptance        # akceptační kontrola běžícího stacku
make validate          # lint + typecheck + validace inventáře + gate
```

Nové funkce vyžadují testy; opravy chyb ideálně s regresním testem. Coverage se
sbírá při `test:unit` (viz CI artefakt).

## Inventáře a schémata

- Definice site, profilů, scénářů a prostředí jsou v `inventory/`.
- Změny inventáře musí projít validátorem: `npm run inventory:validate`
  (spouští se i v CI ve stage `validate`).

## Commit konvence

- **Conventional Commits**: `type(scope): subject`, např.
  `feat(controller): add drift topic`, `fix(simulator): clamp battery level`,
  `docs(architecture): update data flow`.
- Typy: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `ci`, `build`.
- Subject v imperativu, stručně; detaily do těla commitu.

## Větve a merge

- Vývoj v **feature větvích** (`feat/...`, `fix/...`), integrace přes merge
  request do `main`.
- MR musí mít zelený pipeline (validate, test, build, integration).
- `main` je zdroj pro staging nasazení; produkce jde **jen z tagů**.

## Releases a nasazení

```bash
make release VERSION=x.y.z   # vytvoří release (scripts/release.sh)
make deploy-staging          # nasazení na staging
make deploy-production       # nasazení na produkci (gated, viz níže)
```

- Staging se nasazuje automaticky z `main` (CI job `deploy-staging`).
- **Produkce se nasazuje jen ze semver tagu** `vX.Y.Z`, ručně, po úspěšném
  stagingu a s předchozím backupem.

## Jak je produkční nasazení zablokované (safety gate)

Produkci nelze nasadit, dokud není inventář commissioned:

- `inventory/environments/production.yaml` má `commissioned: false` a placeholder
  IEEE adresy `0x0000000000000000`.
- `scripts/validate.sh` a production gate v `packages/contracts` **odmítnou**
  nasazení, dokud `commissioned` není `true` a všechny povinné role nemají reálné
  `ieee_address` (ne simulator/placeholder).
- IEEE adresy jsou externí vstup z commissioning fáze — **nikdy se nevymýšlejí**.

Detaily architektury viz [ARCHITECTURE.md](./ARCHITECTURE.md), bezpečnosti
[SECURITY.md](./SECURITY.md).
