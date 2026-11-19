# Changelog

All notable changes to **PDLC Compass** are documented in this file.

## [Unreleased]

### Added
- **QBR OKR Reconciliation & Scope Toggle**: Added a segmented **Portfolio & Lab OKRs** vs. **All Org Levels** toggle in Quarterly Business Review Section 01 (when scoped to Enterprise, Portfolio, or Journey Lab) so the Executive Headline Strip, 6-quarter stacked bar chart, Scorecard Table, and Exported Presentation Slides 1–3 always reconcile 100% to the exact same OKR set.
- **Ways of Working Healthcheck Inspect → Adapt Workflow**: Added Check-in Date, Check-in Label, and Facilitator metadata inputs, per-check **Previous Check-in RAG** reference indicators, inline root-cause/evidence notes on Amber and Red checks, and an **Improvement Actions** tracker (reviewing carried-forward open actions and logging new actions with Stage, Owner, Target Date, and Open/Done status).
- **Community of Practice Automated Peer Learning Highlights**: Added two automated insight cards above the CoP matrix across every cascading org level—**Approved Procedures to Adopt** (peers using a different procedure with stronger RAG) and **Peer Coaching Matches** (peers achieving stronger RAG with the same procedure)—complete with one-click SOP inspection links.
- **OKR Measurement Methodology Documentation Links**: Added an optional `Measurement Methodology & Documentation URL` (`docUrl`) field when adding a new OKR (and an inline edit drawer to add/update links on existing OKRs). Links render as clickable `🔗 Methodology Docs` pills across **Quarterly OKRs & Alignment**, **Results Healthcheck**, and **Quarterly Business Review**.

### Changed
- **Compact Delivery Rollup & Ways of Working Stage Cells**: Replaced the dense 3-pill RAG trio inside Delivery Rollup matrix rows and Ways of Working stage headers with a clean 100% stacked RAG bar and a single exception-first caption (`1 Red · 67% G`, `67% G · 33% A`, or `100% Green`), keeping full G/A/R counts and percentages in hover tooltips and detail cards.
- **Consistent Read-Context Navigation & Naming (`Ways of Working` ↔ `Ways of Working History` ↔ `Playbooks`)**: Standardized naming to **Ways of Working History** across code and docs, added **Ways of Working History** to the single-target selector (supporting both individual teams and Default Ways of Working, with Default procedure edits logged to history), and unified a shared persistent read target across **Ways of Working**, **Ways of Working History**, and **Playbooks** while preserving the strict blank-slate forced-selection reset on write/assessment pages (**Ways of Working Healthcheck** and **Ways of Working & Stage Goals**).
- **OKR Attainment Counts & Phrasing**: Replaced single-percentage attainment headlines with explicit counts of **Goals Met / Exceeded**, **Minimums Met**, and **Below Minimum** across QBR (including a 6-quarter stacked count bar chart and Slide 1–2 of the presentation export), Results Healthcheck, and Quarterly OKRs. Fixed a projection clamping bug where lower-is-better KPIs below `0.5` were clamped upward.
- **Business Epics Quarter Counts**: Updated QBR headline metrics, Section 02, and presentation Slides 1 & 4 to count both Business Epics **Completed in Quarter** (`resolutionDate` in quarter) and Business Epics **Due in Quarter — Resolution Date Not Set** (`dueDate` in quarter with no `resolutionDate`), both grouped by `Portfolio › Parent Portfolio Epic`.
- **Direct Ways of Working RAG Counts & Percentages (Portfolio-Grouped Journey Lab Aggregate in QBR)**: Removed the weighted stage score and downstream propagation estimator across all screens—replacing them with direct counts of **Green**, **Amber**, and **Red** standard checks expressed as percentages of the total between them (summing to 100%). In QBR Section 03 and Presentation Slide 5, the Ways of Working Healthcheck Overview breaks down by **Portfolio** and aggregates strictly the **Journey Lab** level checks under each Portfolio.
- **Ways of Working Single-Target Navigation & Default Ways of Working**:
  - Removed TTM/TTE goal displays and inputs from **Ways of Working Healthcheck**.
  - Unified single-target navigation (Level → Team selector bar + 4-column picker, no `All`/`Display All`, no pre-selected default team) across **Ways of Working Healthcheck**, **Ways of Working & Stage Goals**, **Ways of Working**, **Ways of Working History**, and **Playbooks** (renamed from Onboarding Playbook, with the Role selector integrated directly into the `Playbook:` bar).
  - Added a **`★ Default Ways of Working`** option per org level on **Ways of Working & Stage Goals**, **Ways of Working**, **Ways of Working History**, and **Playbooks** so teams and coaches can inspect or update each level's standard blueprint procedures, RACI, stage goals, and role playbooks (inherited by teams without custom overrides).
  - Enforced strict level scoping across Ways of Working views (**Delivery Rollup**, **Ways of Working Improvement**, **Ways of Working**, and **Ways of Working Healthcheck**), and aligned **Community of Practice** to cascade cleanly across levels (`All Portfolios` → compares Portfolios; single `Portfolio` → compares its Journey Labs; single `Journey Lab` → compares its Domains; single `Domain` → compares its Squads; single `Squad` → compares sibling Squads in its Domain).
- **Review & Insights Navigation Order**: Reordered **Review & Insights** from broadest to narrowest scope while keeping related views grouped: `Quarterly Business Review` → `Delivery Rollup` → `Ways of Working Improvement` → `Community of Practice` → `Ways of Working` → `Ways of Working History` → `Playbooks` → `Delivery Reviews`.
- **Ways of Working History (Renamed from Version Audit Log)**: Renamed **Version Audit Log** to **Ways of Working History** across navigation, page header, Version Details Drawer, and documentation.
- **Ways of Working Improvement (Renamed from Flow & RAG Trends)**:
  - Renamed **Flow & RAG Trends** to **Ways of Working Improvement** to reflect tracking improvement in Ways of Working over time.
  - Added a **Show RAGs For** level selector (`Portfolio Level | Journey Lab Level | Domain Level` when scoped to a Portfolio/Enterprise; `Journey Lab Level | Domain Level` when scoped to a Journey Lab) that aggregates direct Green / Amber / Red counts & percentages over time across all scoped units at the chosen level.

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
