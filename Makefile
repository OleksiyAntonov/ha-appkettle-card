# SPDX-FileCopyrightText: 2026 Oleksiy Antonov
# SPDX-License-Identifier: Apache-2.0
.DEFAULT_GOAL := help
UV ?= uv
PY ?= 3.14
NPM ?= npm
# Same rule engine (markdownlint 0.42.2) as the VS Code markdownlint extension.
MARKDOWNLINT ?= npx --yes markdownlint-cli2@0.24.2

.PHONY: help setup ci-deps lint markdownlint format typecheck reuse test test-card test-scripts build traceability traceability-check docs docs-serve check clean \
	version-show version-check version-bump version-major version-minor version-patch

help: ## Show available targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "%-20s %s\n", $$1, $$2}'

setup: ## Install locked npm and Python development dependencies
	$(NPM) ci
	$(UV) sync --python $(PY)

ci-deps: ## CI: install locked npm and Python dependencies without changing lock files
	$(NPM) ci
	$(UV) sync --locked --python $(PY)

lint: ## Run eslint, the TypeScript compiler and ruff lint and format checks
	$(NPM) run lint
	$(UV) run ruff check .
	$(UV) run ruff format --check .

markdownlint: ## Lint all Markdown files (needs Node.js)
	$(MARKDOWNLINT)

format: ## Apply eslint and ruff fixes and ruff formatting
	$(NPM) exec -- eslint --fix .
	$(UV) run ruff check --fix .
	$(UV) run ruff format .

typecheck: ## Run strict tsc and strict mypy
	$(NPM) exec -- tsc --noEmit
	$(UV) run mypy

reuse: ## Check SPDX license headers (REUSE)
	$(UV) run reuse lint

test: test-card test-scripts ## Run all tests with coverage

test-card: ## Run the card tests with coverage (vitest)
	$(NPM) test

test-scripts: ## Run the repository tooling tests with coverage (pytest)
	$(UV) run pytest --cov --cov-report=term

build: ## Bundle the card into dist/appkettle-card.js
	$(NPM) run build

traceability: ## Regenerate docs/requirements/traceability.md
	$(UV) run python scripts/traceability.py

traceability-check: ## Fail if the traceability matrix is stale or inconsistent
	$(UV) run python scripts/traceability.py --check

version-show: ## Show the card version
	$(UV) run python scripts/versioning.py show

version-check: ## Fail on an invalid version, a stale package-lock.json or a stale changelog
	$(UV) run python scripts/versioning.py check

version-bump: ## Bump the card version: PART=major|minor|patch
	@test -n "$(PART)" || { echo "usage: make version-bump PART=major|minor|patch"; exit 2; }
	$(UV) run python scripts/versioning.py bump $(PART)

version-major: ## Bump the MAJOR version (breaking change)
	@$(MAKE) --no-print-directory version-bump PART=major

version-minor: ## Bump the MINOR version (new feature)
	@$(MAKE) --no-print-directory version-bump PART=minor

version-patch: ## Bump the PATCH version (bug fix)
	@$(MAKE) --no-print-directory version-bump PART=patch

docs: ## Build the documentation site (warnings are errors)
	$(UV) run sphinx-build -W --keep-going -b html docs docs/_build/html

docs-serve: ## Serve the documentation with live reload on http://127.0.0.1:8000
	$(UV) run sphinx-autobuild docs docs/_build/html

check: lint markdownlint typecheck reuse test traceability-check version-check build docs ## Run every local quality gate

clean: ## Remove build and cache artifacts
	rm -f dist/appkettle-card.js.map
	rm -rf build coverage .mypy_cache .ruff_cache .pytest_cache .coverage coverage.xml htmlcov docs/_build
