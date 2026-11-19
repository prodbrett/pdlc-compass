# Changelog

All notable changes to **PDLC Compass** are documented in this file.

## [0.1.0] - 2026-11-19

### Added
- **Interactive HTML Prototype (`mockup/pdlc-compass-mockup.html`)**:
  - Atlassian Design System (ADS) styling with **System (default) / Light / Dark** theme switcher.
  - Three-section navigation architecture: **Review & Insights**, **Inspect & Adapt**, and **Configure & Govern**.
  - Contextual **Selected Scope** bar placed beneath every page's Title & Description, automatically switching between Team/WoW (`Portfolio › Journey Lab › Domain › Squad`) and Delivery (`Portfolio › Portfolio Epic › Business Epic › Capability › Feature`) hierarchies.
  - **Delivery Rollup**: Collapsed-by-default 4-level matrix with stage RAG lozenges, TTE, and TTM.
  - **Quarterly Business Review (QBR)**: Executive summary with 6-quarter OKR trajectory (`-3Q` to `+2Q` projection), completed Business Epics grouped by `Portfolio › Portfolio Epic`, Ways of Working overview, and standalone 6-slide full-screen HTML presentation export.
  - **Flow & RAG Trends**: 100% stacked RAG distribution, color-matched TTM (Blue) and TTE (Teal) flow + target lines, clickable Named WoW Version markers with Before/After impact drawer, optional Resolved Items linking straight to Delivery Reviews, and an inline Chart Key.
  - **Ways of Working (RACI), Onboarding Playbook & Version Audit Log**: Single-Accountable (`A`) enforcement, Documentation links, SOP checklists, editable per-level Stage Goals, and Named Approach Versions.
  - **Ways of Working Healthcheck**: Level-specific standard checks plus private custom self-improvement checks excluded from charts.
  - **Delivery Reviews & Delivery Healthcheck**: 1-N parent-child delivery hierarchy with schedule dates (`Target Start`, `Target End`, `Due Date`, `Resolution Date`), stage-gated in-flight checks (future stages visible but locked), and owning-team restricted Primary & Secondary OKRs.
  - **Results Healthcheck**: Capture KPI values and commentary against team OKRs across the current quarter and previous 3 quarters.
  - **Quarterly OKRs & Alignment**: 6-quarter planning horizon (current quarter + up to 5 quarters in advance) with Quarterly Goals, Minimum Expected thresholds, and parent OKR mapping.
  - **Organization Structure & Role Blueprint / Roster**: Agile/SAFe role blueprints with `Portfolio PMO → COO` deviation approval workflow.
- **Repository Documentation**:
  - `README.md`, `CONTRIBUTING.md`, `LICENSE`, `CHANGELOG.md`, `docs/architecture.md`, `docs/implementation_plan.md`, and GitHub issue/PR templates.
