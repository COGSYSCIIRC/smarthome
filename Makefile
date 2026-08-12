## CIIRC Smart Home Showroom — task runner.
## Run `make help` for the list of targets.
.DEFAULT_GOAL := help
SHELL := /usr/bin/env bash

COMPOSE      := docker compose -f compose.yaml
COMPOSE_HW   := docker compose -f compose.yaml -f compose.hardware.yaml
COMPOSE_PROD := docker compose -f compose.production.yaml

.PHONY: help doctor bootstrap up up-hardware down restart logs ps \
        validate lint test test-unit test-integration test-e2e acceptance \
        scenario commission backup restore release deploy-staging deploy-production clean-runtime

help: ## Show this help
	@grep -E '^[a-zA-Z0-9_-]+:.*?## .*$$' $(MAKEFILE_LIST) | \
	  awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-20s\033[0m %s\n", $$1, $$2}'

doctor: ## Check host prerequisites
	@bash scripts/doctor.sh

bootstrap: ## One-command local bootstrap (simulation stack, onboarding, acceptance)
	@bash scripts/bootstrap.sh

up: ## Start the local simulation stack
	@$(COMPOSE) up -d
	@bash scripts/wait-for-stack.sh || true

up-hardware: ## Start the stack with real Zigbee hardware (Zigbee2MQTT)
	@$(COMPOSE_HW) up -d

down: ## Stop the stack
	@$(COMPOSE) down

restart: ## Restart the stack
	@$(COMPOSE) restart

logs: ## Tail logs
	@$(COMPOSE) logs -f --tail=100

ps: ## Show container status
	@$(COMPOSE) ps

validate: ## Lint, typecheck, unit tests, inventory, compose + HA config, docs build
	@bash scripts/validate.sh

lint: ## ESLint + Prettier check
	@npm run lint
	@npm run format:check

test: ## All unit tests
	@npm run test:unit

test-unit: ## Unit tests
	@npm run test:unit

test-integration: ## Integration tests (real Mosquitto)
	@npm run test:integration

test-e2e: ## End-to-end test against the running stack
	@npm run test:e2e

acceptance: ## Acceptance test against the running stack
	@bash scripts/acceptance.sh

scenario: ## Run a simulation scenario: make scenario SCENARIO=visitor-enters
	@test -n "$(SCENARIO)" || { echo "usage: make scenario SCENARIO=<id>"; exit 1; }
	@source scripts/lib.sh && load_env && \
	  curl -fsS -X POST -H "Authorization: Bearer $$CONTROLLER_TOKEN" \
	  "http://localhost:$${CADDY_HTTP_PORT:-8080}/showroom-api/api/v1/scenarios/$(SCENARIO)/run" && echo

commission: ## Commission a physical device: make commission ROLE=entrance_presence
	@bash scripts/commission-device.sh

backup: ## Create an encrypted backup
	@bash scripts/backup.sh

restore: ## Restore a backup: make restore BACKUP=<path> CONFIRM=YES
	@bash scripts/restore.sh

release: ## Build a release artifact: make release VERSION=1.0.0
	@bash scripts/release.sh

deploy-staging: ## Deploy staging on this host: make deploy-staging VERSION=1.0.0
	@TARGET=staging bash scripts/deploy.sh

deploy-production: ## Deploy production (safety gate): make deploy-production VERSION=1.0.0
	@TARGET=production bash scripts/deploy.sh

clean-runtime: ## Remove runtime data (DANGER): make clean-runtime CONFIRM=YES
	@test "$(CONFIRM)" = "YES" || { echo "refusing without CONFIRM=YES"; exit 1; }
	@$(COMPOSE) down -v || true
	@rm -rf runtime/homeassistant runtime/mosquitto runtime/simulator runtime/zigbee2mqtt runtime/caddy
	@echo "runtime data removed"
