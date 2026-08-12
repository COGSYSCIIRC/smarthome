# Changelog

All notable changes to the CIIRC Smart Home Showroom Platform are documented in
this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- **Floor plan of the timber-frame build** — the site inventory
  (`inventory/sites/ciirc-showroom.yaml`) gains an optional `floor_plan` section
  describing the physical KVH stick-frame structure erected in the CIIRC lab: the
  6-layer construction stack (sole plates → studs → noggins → biodeska cladding →
  ring beam → ceiling joists, one layer per construction sketch), rooms with
  polygons mapped to logical `areas`, the lab structural column, and door/window
  openings. Extended `SiteInventorySchema` (`packages/contracts`) validates it and
  it stays fully backward compatible (the block is optional).
- **Interactive 3D floor plan** in the docs (`/docs/sites/floor-plan`): a
  dependency-free canvas isometric viewer with orbit and a construction-phase
  slider that rebuilds the structure phase by phase, plus a top-down SVG plan —
  both generated from the same `floor_plan` source of truth.
- **Home Assistant 3D floor-plan dashboard** ("Půdorys" in the sidebar): a
  `picture-elements` view that overlays every site role/sensor onto an isometric
  floor plan. Both the background (`homeassistant/www/floorplan.svg`) and the
  entity positions (`homeassistant/dashboards/floorplan.yaml`) are generated from
  the inventory by `npm run floorplan:generate`, so sensors always land on the
  right room.
- Room geometry taken from the 1:50 layout drawing (`260309 ASIST BYT CIIRK`):
  the assistive-technology flat — zádveří, koupelna, kuchyň + obytný prostor,
  oddělená ložnice and the terrace — with labelled areas (`area_m2`).

## [1.0.0] - 2026-07-16

### Added

- **Initial platform release** — a monorepo (npm workspaces) demonstrating a
  smart-home showroom with stable logical entities backed by either simulated or
  real Zigbee devices.
- **Normalization layer** (`apps/showroom-controller`) that owns Home Assistant
  MQTT discovery and maps every driver onto the canonical MQTT namespace
  `ciirc/showroom/v1/<site>/<role>/{state,set,availability,metadata}` (plus
  `.../system/{status,release,drift,acceptance}`). Zigbee2MQTT discovery is
  disabled so the controller is the single source of stable entities such as
  `binary_sensor.ciirc_entrance_presence`.
- **Device simulator** (`apps/device-simulator`) driving roles from device
  profiles and scenarios in `inventory/`.
- **Home Assistant bootstrap** (`apps/ha-bootstrap`) for idempotent HA
  configuration.
- **Shared contracts** package (`packages/contracts`): Zod schemas, MQTT and
  entity-id helpers, and the production safety gate.
- **Driver model** supporting `simulator`, `zigbee2mqtt` and generic `mqtt`
  bindings, selected per environment in `inventory/environments/*`.
- **Docker Compose stacks**: `compose.yaml` (simulation), `compose.hardware.yaml`
  (adds Zigbee2MQTT + USB mapping) and `compose.production.yaml`.
- **Pinned components**: Home Assistant 2026.7.2, Zigbee2MQTT 2.12.1, Eclipse
  Mosquitto 2.1.2-alpine, Caddy 2.11.1-alpine, Node 24.16.0-alpine,
  VitePress 1.6.4 (tracked in `versions.env`).
- **MQTT security**: no anonymous access, per-service accounts
  (`homeassistant`, `zigbee2mqtt`, `showroom-controller`, `device-simulator`) with
  topic ACLs; bearer-token authorization for mutating APIs.
- **Production safety gate**: production inventory ships `commissioned: false`
  with placeholder IEEE addresses; deployment is refused until commissioned with
  real hardware bindings.
- **CI/CD pipeline** (`.gitlab-ci.yml`) with stages validate, test, build,
  integration, package and deploy — including HA config validation, docker compose
  config checks, VitePress build with dead-link checking, image builds tagged with
  the commit SHA, and a gated production deploy restricted to `vX.Y.Z` tags.
- **Deployment automation**: Ansible roles (`common`, `docker`, `firewall`,
  `app`) supporting the Debian and RedHat families, a systemd unit
  (`ciirc-showroom.service`) for the production stack, and helper scripts
  (`bootstrap`, `doctor`, `validate`, `acceptance`, `backup`, `restore`,
  `release`, `deploy`).
- **Documentation**: VitePress docs site plus top-level `ARCHITECTURE.md`,
  `SECURITY.md`, `CONTRIBUTING.md` and `THIRD_PARTY_NOTICES.md`.

[1.0.0]: https://ciirc.cvut.cz/
