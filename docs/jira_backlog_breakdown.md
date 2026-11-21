# PDLC Compass — Jira Backlog Breakdown (`Business Epic > Capability > Feature`)

This document decomposes the **PDLC Compass** application into a Jira-ready backlog following the **`Business Epic > Capability > Feature`** hierarchy. Every item specifies its **parent–child relationships**, **named user group / business value**, and **machine-testable Acceptance Criteria** written in deterministic `Given / When / Then` (BDD) format suitable for automated UI/E2E testing (e.g., Playwright, Cypress) or unit/integration test harnesses.

---

## 1. Parent–Child Traceability Matrix

| Key | Issue Type | Parent Key | Child Keys | Title | Named User Group / Domain |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **BE-01** | Business Epic | — | `CAP-01`, `CAP-02`, `CAP-03`, `CAP-04` | PDLC Compass — Operating Model Visibility, Continuous Improvement & Delivery Governance Platform | Enterprise Product, Engineering, Agile & Executive Leadership |
| **CAP-01** | Capability | `BE-01` | `FEAT-01` .. `FEAT-08`, `FEAT-26`, `FEAT-28`, `FEAT-29` | Review & Insights — Executive Reporting, Ways of Working Visibility & Agile Events, Work Mix & Outcome Hit-Rate, Stage Causality Diagnostics & Peer Learning | Executives, Portfolio & Journey Lab Leaders, Agile Coaches, Team Members & New Joiners |
| **FEAT-01** | Feature | `CAP-01` | — | Quarterly Business Review (QBR) & Full-Screen Presentation Export | Review & Insights · Page 1 (`qbr`) |
| **FEAT-02** | Feature | `CAP-01` | — | Delivery Rollup | Review & Insights · Page 2 (`portfolio`) |
| **FEAT-03** | Feature | `CAP-01` | — | Ways of Working Improvement | Review & Insights · Page 3 (`trends`) |
| **FEAT-04** | Feature | `CAP-01` | — | Community of Practice (Peer Benchmarking) | Review & Insights · Page 4 (`compare`) |
| **FEAT-05** | Feature | `CAP-01` | — | Ways of Working | Review & Insights · Page 5 (`grid`) |
| **FEAT-06** | Feature | `CAP-01` | — | Ways of Working History | Review & Insights · Page 6 (`audit`) |
| **FEAT-07** | Feature | `CAP-01` | — | Playbooks | Review & Insights · Page 7 (`onboarding`) |
| **FEAT-08** | Feature | `CAP-01` | — | Delivery Reviews | Review & Insights · Page 8 (`workitems`) |
| **FEAT-26** | Feature | `CAP-01` | — | Stage-to-Outcome & Stage-to-TTM Causality Diagnostic Callouts | Review & Insights · `trends` & `workitems` |
| **FEAT-28** | Feature | `CAP-01` | — | Configurable Outcome Hit-Rate & Work Mix Cascade on KPIs, Portfolio Epics & QBR | Review & Insights + Configure (`kpis`, `qbr`, `workitems`, `run_review`, `config_deliverables`) |
| **FEAT-29** | Feature | `CAP-01` | — | Ways of Working Agile Events, Separate Docs/Event Deep-Linking & All-Stages Retrospective Event | Review & Insights + Configure (`grid`, `config_wow`, `onboarding`) |
| **CAP-02** | Capability | `BE-01` | `FEAT-09`, `FEAT-10`, `FEAT-11`, `FEAT-27`, `FEAT-32`, `FEAT-33` | Inspect & Adapt — Periodic Healthchecks, 4-Tier Goal & Healthcheck RAG & Simplification Tracking | Guiding Teams (Portfolio, Journey Lab, Domain & Squad Leads), Agile Coaches & Delivery Leads |
| **FEAT-09** | Feature | `CAP-02` | — | Ways of Working Healthcheck | Inspect & Adapt · Page 1 (`healthcheck`) |
| **FEAT-10** | Feature | `CAP-02` | — | Delivery Healthcheck | Inspect & Adapt · Page 2 (`run_review`) |
| **FEAT-11** | Feature | `CAP-02` | — | Goals Healthcheck | Inspect & Adapt · Page 3 (`results_healthcheck`) |
| **FEAT-27** | Feature | `CAP-02` | — | Simplification Tracking (Process Weight / Consultation Bloat Warnings, Action WIP Guard & Verified Action Impact) | Inspect & Adapt + Ways of Working (`grid`, `config_wow`, `healthcheck`, `trends`) |
| **FEAT-32** | Feature | `CAP-02` | — | 4-Tier Goal Attainment RAG (`Blue` Met/Exceeded · `Green` Above Min · `Amber` Below Min w/ Active Work · `Red` Below Min w/ No Work) | Inspect & Adapt + QBR + Quarterly Goals (`results_healthcheck`, `qbr`, `kpis`) |
| **FEAT-33** | Feature | `CAP-02` | — | Blue Healthcheck RAG Tier (`Blue` — Exceeded & No Longer Adding Value to Measure / Candidate to Retire) | Inspect & Adapt + Rollups + Trends + QBR (`healthcheck`, `run_review`, `portfolio`, `trends`, `qbr`) |
| **CAP-03** | Capability | `BE-01` | `FEAT-12` .. `FEAT-15`, `FEAT-22`, `FEAT-23` | Configure & Govern — Operating Model, Role Blueprints, Goals, Ways of Working, Deliverables & Bulk CSV Administration | Portfolio Agile PMO Leads, COO / Operating Model Governors, Product & Engineering Leaders |
| **FEAT-12** | Feature | `CAP-03` | — | Organization Structure | Configure & Govern · Page 1 (`org`) |
| **FEAT-13** | Feature | `CAP-03` | — | Role Blueprint & Roster (incl. Governance Deviation Queue) | Configure & Govern · Page 2 (`som`) |
| **FEAT-14** | Feature | `CAP-03` | — | Quarterly Goals & Alignment | Configure & Govern · Page 3 (`kpis`) |
| **FEAT-15** | Feature | `CAP-03` | — | Ways of Working & Stage Goals | Configure & Govern · Page 4 (`config_wow`) |
| **FEAT-22** | Feature | `CAP-03` | — | Deliverables & Jira Import | Configure & Govern · Page 5 (`config_deliverables`) |
| **FEAT-23** | Feature | `CAP-03` | — | Configure & Govern CSV Template Export & Bulk CSV Import | Configure & Govern · All 5 Admin Sections (`org`, `som`, `kpis`, `config_wow`, `config_deliverables`) |
| **CAP-04** | Capability | `BE-01` | `FEAT-16` .. `FEAT-21`, `FEAT-24`, `FEAT-25`, `FEAT-30`, `FEAT-31` | Cross-Cutting Platform Experience — Search, ADS Alignment, 3-Pillar Visual System, Active User Session, Dynamic Quarter Calculation, Usability Hardening & Persistence | All PDLC Compass Users |
| **FEAT-16** | Feature | `CAP-04` | — | Global Quick-Jump Search & Command Palette (`Ctrl/Cmd+K`) | Cross-Cutting · Search & Discovery |
| **FEAT-17** | Feature | `CAP-04` | — | Appearance, Official ADS Color Alignment & Theme Switching (System / Light / Dark) | Cross-Cutting · Visual Accessibility & Preferences |
| **FEAT-18** | Feature | `CAP-04` | — | Contextual Dual-Hierarchy Scope Bar & Operating Model Tooltips | Cross-Cutting · Hierarchy Navigation & Context |
| **FEAT-19** | Feature | `CAP-04` | — | Collapsible Responsive Sidebar, Slide-Over Drawers & Keyboard Ergonomics | Cross-Cutting · Shell Layout & Interaction |
| **FEAT-20** | Feature | `CAP-04` | — | Local State Auto-Persistence & Demo Data Reset | Cross-Cutting · Client State Resilience |
| **FEAT-21** | Feature | `CAP-04` | — | 3-Pillar Metric Visual System (`WoW` · `Delivery` · `Goals`) | Cross-Cutting · Metric Identity & Disambiguation |
| **FEAT-24** | Feature | `CAP-04` | — | Active User Display, Roster User Switcher & Team Auto-Filtering | Cross-Cutting · User Session & Auto-Scoping |
| **FEAT-25** | Feature | `CAP-04` | — | Dynamic Quarter Calculation (Current Quarter, Historical Results Window & Forward Planning Horizon) | Cross-Cutting · Temporal Horizon & Quarter Engine |
| **FEAT-30** | Feature | `CAP-04` | — | Usability & Accessibility Hardening (P0/P1 Audit Remediation) | Cross-Cutting · Ergonomics, Keyboard Navigation & WCAG 2.1 AA |
| **FEAT-31** | Feature | `CAP-04` | — | Atlassian Design System (ADS) Elevation, Spacing, Typography & Interaction Alignment | Cross-Cutting · Official ADS Visual Design System |

```mermaid
flowchart TD
  BE["BE-01: PDLC Compass Platform"]
  BE --> C1["CAP-01: Review & Insights"]
  BE --> C2["CAP-02: Inspect & Adapt"]
  BE --> C3["CAP-03: Configure & Govern"]
  BE --> C4["CAP-04: Cross-Cutting Platform Experience"]

  C1 --> F1["FEAT-01: Quarterly Business Review"]
  C1 --> F2["FEAT-02: Delivery Rollup"]
  C1 --> F3["FEAT-03: Ways of Working Improvement"]
  C1 --> F4["FEAT-04: Community of Practice"]
  C1 --> F5["FEAT-05: Ways of Working"]
  C1 --> F6["FEAT-06: Ways of Working History"]
  C1 --> F7["FEAT-07: Playbooks"]
  C1 --> F8["FEAT-08: Delivery Reviews"]
  C1 --> F26["FEAT-26: Stage Causality Diagnostics"]
  C1 --> F28["FEAT-28: Configurable Work Mix & Hit-Rate"]
  C1 --> F29["FEAT-29: WoW Agile Events & Retrospective"]

  C2 --> F9["FEAT-09: Ways of Working Healthcheck"]
  C2 --> F10["FEAT-10: Delivery Healthcheck"]
  C2 --> F11["FEAT-11: Goals Healthcheck"]
  C2 --> F27["FEAT-27: Simplification Tracking"]
  C2 --> F32["FEAT-32: 4-Tier Goal Attainment RAG"]
  C2 --> F33["FEAT-33: Blue Healthcheck RAG Tier"]

  C3 --> F12["FEAT-12: Organization Structure"]
  C3 --> F13["FEAT-13: Role Blueprint & Roster"]
  C3 --> F14["FEAT-14: Quarterly Goals & Alignment"]
  C3 --> F15["FEAT-15: Ways of Working & Stage Goals"]
  C3 --> F22["FEAT-22: Deliverables & Jira Import"]
  C3 --> F23["FEAT-23: Configure & Govern CSV Export/Import"]

  C4 --> F16["FEAT-16: Quick-Jump Search"]
  C4 --> F17["FEAT-17: ADS Theme & Color Alignment"]
  C4 --> F18["FEAT-18: Dual-Hierarchy Scope & Tooltips"]
  C4 --> F19["FEAT-19: Responsive Sidebar & Drawers"]
  C4 --> F20["FEAT-20: Persistence & Demo Reset"]
  C4 --> F21["FEAT-21: 3-Pillar Metric Visual System"]
  C4 --> F24["FEAT-24: Active User & Team Auto-Filter"]
  C4 --> F25["FEAT-25: Dynamic Quarter Calculation"]
  C4 --> F30["FEAT-30: Usability & A11y Hardening"]
  C4 --> F31["FEAT-31: ADS Design Alignment"]
```

---

## 2. Business Epic

### `BE-01`: PDLC Compass — Operating Model Visibility, Continuous Improvement & Delivery Governance Platform

- **Issue Type:** Business Epic
- **Parent Key:** None (Top-Level Business Epic)
- **Child Keys:** `CAP-01`, `CAP-02`, `CAP-03`, `CAP-04`
- **Business Benefit Statement:**
  Enterprise product organizations operating across multiple Portfolios, Journey Labs, Domains, and Squads frequently lose visibility into how execution practices affect strategic outcomes, suffer from slow Time to Elaborate (TTE) and Time to Market (TTM), and struggle to govern a Standard Operating Model without stifling team autonomy. **PDLC Compass** provides a unified operating-model governance and continuous-improvement platform across the 7-stage Product Development Life Cycle (`INTAKE → BACKLOG → IDEATE → READY → IN PROGRESS → DONE → RELEASED`). It delivers measurable business value by:
  1. **Linking Ways of Working to Strategic Outcomes:** Directly connecting periodic team healthchecks, named procedure changes, and delivery lessons to TTE/TTM flow metrics and quarterly OKR attainment counts.
  2. **Closing the Inspect → Adapt Loop:** Converting Amber/Red healthcheck findings, peer benchmarking insights, and delivery lessons into tracked Improvement Actions and versioned procedure updates.
  3. **Balancing Standardization with Autonomy:** Enforcing clear single-Accountable (`A`) RACI governance, default per-level Ways of Working baselines, and PMO→COO role deviation approvals while allowing teams to customize procedures and maintain private self-improvement checks.
  4. **Accelerating Executive Alignment & Onboarding:** Eliminating manual QBR deck assembly through reconciled, exportable executive scorecards and providing role-tailored onboarding playbooks.

#### Acceptance Criteria (`BE-01`)
- **AC-BE-01.1 (End-to-End Closed-Loop Traceability):**
  - **Given** a user completes a Ways of Working Healthcheck with a new Improvement Action, promotes a Delivery Review lesson, or logs a Community of Practice adoption action for a team
  - **When** the user navigates to `Delivery Rollup`, `Ways of Working Improvement`, and `Quarterly Business Review` (including exported Slide 6)
  - **Then** the newly created open Improvement Action count and item text appear consistently across all three Review & Insights views and the exported presentation HTML with zero unhandled runtime errors.
- **AC-BE-01.2 (Transparent Direct RAG Math Invariant):**
  - **Given** any team, stage, rollup, trend point, or QBR Ways of Working summary across the application with at least 1 standard healthcheck rating
  - **When** RAG percentages are computed and rendered
  - **Then** `bluePct + greenPct + amberPct + redPct === 100`, `blue + green + amber + red === total`, and custom team self-improvement checks are excluded from `total`.
- **AC-BE-01.3 (Full 16-View Navigation & Scope Integrity):**
  - **Given** the application is loaded with default seed data
  - **When** an automated runner clicks each of the 16 sidebar navigation views across `Review & Insights`, `Inspect & Adapt`, and `Configure & Govern`
  - **Then** every view renders non-empty content inside `#appContent`, renders at most one `#pageScopeBar`, and throws `0` uncaught exceptions or console errors.

---

## 3. Capabilities & Features

---

### `CAP-01`: Review & Insights — Executive Reporting, Ways of Working Visibility, Stage Causality Diagnostics & Peer Learning

- **Issue Type:** Capability
- **Parent Key:** `BE-01`
- **Child Keys:** `FEAT-01`, `FEAT-02`, `FEAT-03`, `FEAT-04`, `FEAT-05`, `FEAT-06`, `FEAT-07`, `FEAT-08`, `FEAT-26`, `FEAT-28`, `FEAT-29`
- **Named User Groups & Capability Statement:**
  Gives **Executives, Portfolio Leaders, Journey Lab Leads, Agile Coaches, Engineering/Product Managers, and New Joiners** a read-first visibility suite ordered from broadest executive scope (`Quarterly Business Review`) to narrowest team/deliverable scope (`Delivery Reviews`), enabling them to track OKR delivery, compare peer practices, inspect stage-level Ways of Working improvement, review version history, onboard new role holders, and audit delivered work without risking accidental configuration edits.

#### Acceptance Criteria (`CAP-01`)
- **AC-CAP-01.1 (Menu Ordering & Broadest-to-Narrowest Structure):**
  - **Given** the sidebar navigation is rendered
  - **When** inspecting buttons under the `Review & Insights` section in DOM order
  - **Then** the exact ordered sequence of views is `qbr`, `portfolio`, `trends`, `compare`, `grid`, `audit`, `onboarding`, `workitems`.
- **AC-CAP-01.2 (Shared Read-Context Preservation Across WoW Read Views):**
  - **Given** a user selects Squad `Checkout Squad` (`sq_checkout`) on `Ways of Working` (`grid`)
  - **When** the user navigates to `Ways of Working History` (`audit`) and then to `Playbooks` (`onboarding`)
  - **Then** both views preserve `Checkout Squad` as the active target without forcing re-selection.
- **AC-CAP-01.3 (Read-Only Separation from Governance Edits):**
  - **Given** a user is on any `Review & Insights` view (`qbr`, `portfolio`, `trends`, `compare`, `grid`, `audit`, `onboarding`, `workitems`)
  - **When** inspecting the rendered view
  - **Then** standard Ways of Working RACI grids and OKR target inputs are read-only, and modifying procedures or running assessments directs the user to `Inspect & Adapt` or `Configure & Govern`.

---

#### `FEAT-01`: Quarterly Business Review (QBR) & Full-Screen Presentation Export
- **Issue Type:** Feature
- **Parent Key:** `CAP-01`
- **View Key:** `qbr`
- **Description:** Executive QBR view combining (1) 6-quarter Goal attainment counts (`Goals Met / Exceeded`, `Minimums Met`, `Below Minimum`) across 3 historical quarters, the selected quarter, and 2 projected quarters filtered strictly to the single highest Goal org level based on the Scope Selector (`All Portfolios` / Portfolio → `Portfolio Goals`; Journey Lab → `Journey Lab Goals`; Domain → `Domain Goals`; Squad → `Squad Goals`) with non-overlapping `CURRENT` / `2-QUARTER PROJECTION` top chart pills, (2) Business Epics delivered in the quarter (`Resolution Date` in quarter) vs. due in the quarter without a `Resolution Date` grouped by `Portfolio › Portfolio Epic`, (3) Ways of Working Healthcheck overview broken down by Portfolio aggregating Journey Lab standard checks and open Improvement Actions, and (4) an uncluttered executive layout (omitting methodology links, Goal short codes, and Jira reference IDs) with true full-screen 6-slide HTML presentation launch (`window.open` Blob URL + `100vw × 100vh` fallback overlay).
- **Acceptance Criteria:**
  - **AC-FEAT-01.1 (100% Goal Reconciliation & Highest-Level Portfolio Scoping at Enterprise / Portfolio Scope):**
    - **Given** the user is on `qbr` with Enterprise scope (`All Portfolios`) or a specific Portfolio selected (`portfolioId !== 'all'`, `labId === 'all'`, `domainId === 'all'`, `squadId === 'all'`)
    - **When** comparing the current-quarter total in the Executive Headline Card, the current-quarter stacked bar in the 6-quarter SVG chart, and the row count of the Goal Scorecard Table
    - **Then** all three counts are strictly equal (`trajectorySeries[3].total === okrRows.length`), every scorecard row belongs exclusively to `portfolio` (`okrScopeLevel === 'portfolio'`, `okrScopeLabel === 'Portfolio Goals'`), and no `Portfolio & Lab Goals` / `All Org Levels` toggle is rendered.
  - **AC-FEAT-01.2 (Highest-Level Goal Scoping Across Journey Lab, Domain & Squad Selections):**
    - **Given** the user narrows the Scope Selector on `qbr` to a specific Journey Lab, Domain, or Squad
    - **When** `computeQbrData` and `QbrView` re-render
    - **Then** QBR shows **only** Goals for that single highest selected org level (`lab` → `Journey Lab Goals`, `domain` → `Domain Goals`, `squad` → `Squad Goals`), excludes parent-level and child-level Goals from the Headline Card, 6-quarter chart, Scorecard Table, and Slides 1–3, and reconciles `trajectorySeries[3].total === okrRows.length` 100%.
  - **AC-FEAT-01.3 (Business Epics Quarter Partitioning — Delivered vs. Due & Undelivered):**
    - **Given** a selected QBR quarter `Q`
    - **When** Section 02 renders
    - **Then** subsection 1 lists only Business Epics (`level === 'lab'`) whose Jira `resolutionDate` falls within `Q` (badged `Delivered`), subsection 2 lists only Business Epics with empty `resolutionDate` and `dueDate` falling within `Q` (badged `Due · Undelivered`), and both counts match the Business Epics Headline Card.
  - **AC-FEAT-01.4 (Portfolio-Grouped Journey Lab WoW Aggregate & True Full-Screen 6-Slide Presentation):**
    - **Given** the user clicks `Export Presentation (HTML)` or `Present Full-Screen`
    - **When** `buildQbrPresentationHtml(qbr)` generates the presentation document
    - **Then** the output is a valid HTML document containing exactly 6 `<section class="slide">` elements, `Present Full-Screen` opens a Blob URL in a new full-screen browser tab (falling back to a `100vw × 100vh` overlay if pop-ups are blocked), Slide 5 displays Portfolio-grouped Journey Lab WoW healthcheck aggregates with stacked bars and open action badges, Slide 6 includes `Active Improvement Actions` for the next quarter, and Slide 1–3 Goal counts match the active QBR Goal scope.
  - **AC-FEAT-01.5 (Executive Visual Tidy-Up & Non-Overlapping Section 01 Chart Header):**
    - **Given** the QBR screen and the 6-slide presentation HTML are rendered
    - **When** inspecting Section 01, Section 02, and Slides 1–6
    - **Then** zero `Methodology Docs` links, zero Goal short codes (e.g., `TTM ·`, `CONV ·`), and zero Jira reference keys (e.g., `PF-12`, `PUR-44`) appear on the QBR screen or slides, and the Section 01 chart renders `CURRENT` and `2-QUARTER PROJECTION` header pills clearly above `N Goals` totals without overlap.

---

#### `FEAT-02`: Delivery Rollup
- **Issue Type:** Feature
- **Parent Key:** `CAP-01`
- **View Key:** `portfolio`
- **Description:** Expandable 4-level guiding-team matrix (`Portfolio › Journey Lab › Domain › Squad`, collapsed by default at the Portfolio level) displaying compact 100% stacked RAG bars with exception-first captions across all 7 PDLC stages, clickable open Improvement Action chips opening a slide-over tracker drawer, TTE and TTM against active targets, and strict single-team focus mode (no child teams) when a specific unit is scoped.
- **Acceptance Criteria:**
  - **AC-FEAT-02.1 (Collapsed Default & Level-by-Level Expansion):**
    - **Given** the user opens `Delivery Rollup` with `Display All` scope and default state
    - **When** the table renders
    - **Then** only Portfolio rows are initially visible; clicking `▶` on a Portfolio expands its Journey Labs, and clicking `Expand All` / `Collapse All` toggles all 4 hierarchy levels deterministically.
  - **AC-FEAT-02.2 (Strict Single-Team Scoping — No Child Leak):**
    - **Given** the user selects a specific Journey Lab in the Scope Bar on `Delivery Rollup`
    - **When** the table renders
    - **Then** exactly 1 data row is displayed for that Journey Lab using only its own `lab`-level healthcheck ratings (zero child Domain or Squad rows are rendered).
  - **AC-FEAT-02.3 (Compact Stacked Stage Bars & Action Drawer):**
    - **Given** `Delivery Rollup` is rendered
    - **When** inspecting stage cells and clicking a team's `🎯 N open` action chip
    - **Then** stage cells render `.rag-mini-bar` stacked bars with exception-first captions (and zero `.rag-mini-trio` 3-pill rows) with full G/A/R tooltip text, and clicking `🎯 N open` opens the slide-over drawer listing that team's Improvement Actions with functional Open/Done checkboxes.

---

#### `FEAT-03`: Ways of Working Improvement
- **Issue Type:** Feature
- **Parent Key:** `CAP-01`
- **View Key:** `trends`
- **Description:** Time-series improvement dashboard plotting 100% stacked standard RAG healthcheck trends with a green top stroke alongside color-matched TTM (Blue) and TTE (Teal) flow & dashed Goal/Min target lines on a right Y-axis (days), staggered clickable Named Ways of Working Version pills (with Before vs. After impact drawer), staggered clickable Delivered Item pills plotted by Jira `Resolution Date` (green on-time / red late with stems & bottom dots), X-axis ADS RAG `%` lozenges, a dedicated **4-column Chart Key**, a `Show RAGs For` level selector, a 7-stage PDLC drilldown filter, and an Active Improvement Actions panel.
- **Acceptance Criteria:**
  - **AC-FEAT-03.1 (Show RAGs For Level Selector Scope Rules):**
    - **Given** the user selects a Portfolio (or `All Portfolios`) on `Ways of Working Improvement`
    - **When** inspecting the `Show RAGs For` selector
    - **Then** options `Portfolio Level`, `Journey Lab Level`, and `Domain Level` are available; when a Journey Lab is selected, `Journey Lab Level` and `Domain Level` are available; switching between them recomputes the KPI cards, chart series, and Recorded Healthchecks table strictly from units at the selected RAG level.
  - **AC-FEAT-03.2 (PDLC Stage Drilldown Filtering):**
    - **Given** the user selects a specific stage button (e.g., `READY`) in the `Filter by PDLC Stage` bar
    - **When** `resolveTrendsData()` recomputes
    - **Then** every series point's `dist.total` equals strictly the count of standard checks belonging to `READY` across the scoped target units (strictly less than `All 7 Stages`), and the Active Improvement Actions panel filters to `stageId === 'ready'`.
  - **AC-FEAT-03.3 (Interactive Version Milestones & Delivered Items):**
    - **Given** `WoW Versions` and `Delivered Items` chart toggles are enabled
    - **When** clicking a version milestone pill or a delivered item pill
    - **Then** clicking a version opens the Version Details Drawer displaying Before vs. After RAG/TTE/TTM impact, and clicking a delivered item navigates directly to `workitems` with that deliverable selected.
  - **AC-FEAT-03.4 (4-Column Chart Key & Synchronized Overlay Plotting):**
    - **Given** `Ways of Working Improvement` is rendered with trend series data
    - **When** inspecting the chart card and SVG
    - **Then** the card renders a 4-column **Chart Key** explaining (1) Ways of Working Health RAG bands, (2) Blue TTM & Teal TTE lines + Goal/Min target lines, (3) WoW Version markers, and (4) Delivered Items (on-time green / late red), and the SVG plots right-axis day ticks, dashed target reference lines, staggered overlay pills, and X-axis RAG `%` lozenges.

---

#### `FEAT-04`: Community of Practice (Peer Benchmarking)
- **Issue Type:** Feature
- **Parent Key:** `CAP-01`
- **View Key:** `compare`
- **Description:** Peer benchmarking matrix that cascades automatically by selected scope (`All Portfolios → Portfolios`; `Portfolio → Journey Labs`; `Journey Lab → Domains`; `Domain → Squads`; `Squad → Sibling Squads`), featuring automated **Peer Learning Highlights** (`Approved Procedures to Adopt` and `Peer Coaching Matches`) with one-click SOP inspection and **`🎯 Log Adoption / Coaching Action`** buttons, compact stacked stage RAG bars, and `Custom` vs. `Default` procedure badges.
- **Acceptance Criteria:**
  - **AC-FEAT-04.1 (Cascading Peer Level Matrix):**
    - **Given** the user switches the Scope Bar successively across `All Portfolios`, a single Portfolio, a single Journey Lab, and a single Domain on `compare`
    - **Then** the matrix columns switch respectively to Portfolios, that Portfolio's Journey Labs, that Journey Lab's Domains, and that Domain's Squads, comparing strictly level-specific checks for each peer.
  - **AC-FEAT-04.2 (Automated Peer Learning Highlights & One-Click Action Logging):**
    - **Given** 2 or more peers are displayed on `compare`
    - **When** clicking `🎯 Log Adoption Action` or `🎯 Log Coaching Action` on a Peer Learning card
    - **Then** a new open Improvement Action is added to `state.improvementActions` targeting the learner team and stage, duplicate clicks do not create duplicate actions, and clicking `📄 Inspect SOP` / `📄 Shared SOP` opens the SOP drawer.
  - **AC-FEAT-04.3 (Compact Bars & Custom vs. Default Procedure Badges):**
    - **Given** `compare` is rendered
    - **When** inspecting table cells
    - **Then** every stage cell renders `.rag-mini-bar` (zero `.rag-mini-trio`), displays either a `Custom` or `Default` badge next to the procedure name, and includes an inline `📄 SOP` link.

---

#### `FEAT-05`: Ways of Working
- **Issue Type:** Feature
- **Parent Key:** `CAP-01`
- **View Key:** `grid`
- **Description:** Read-only `Role × Stage` RACI matrix showing procedures, single-Accountable (`A`) ownership, role notes, external Documentation links, in-app SOP checklists, compact stacked stage health bars, and support for inspecting either each level's `★ Default Ways of Working` or an individual team.
- **Acceptance Criteria:**
  - **AC-FEAT-05.1 (Explicit Single-Target Selector Including Default Ways of Working):**
    - **Given** no read target has been chosen yet and the user opens `Ways of Working`
    - **When** the page renders
    - **Then** a target picker is shown with no `All` / `Display All` option; selecting a level exposes `★ Default Ways of Working` alongside each team at that level.
  - **AC-FEAT-05.2 (Single-Accountable Display & SOP Access):**
    - **Given** a team or `★ Default Ways of Working` is selected on `grid`
    - **When** inspecting every PDLC stage column
    - **Then** each stage displays exactly one `A` (Accountable) pill, renders a compact stacked stage RAG bar for team targets, and provides clickable `📄 SOP` triggers that open the SOP checklist drawer.

---

#### `FEAT-29`: Ways of Working Agile Events, Deep-Linking & All-Stages Retrospective Event
- **Issue Type:** Feature
- **Parent Key:** `CAP-01`
- **View Keys:** `grid`, `config_wow`, `onboarding`
- **Description:** Extends every PDLC stage procedure (`StageProcedure.agileEvent`) to define a **Key Agile Event** (name, cadence, separate **Event Documentation URL** `docUrl`, and **Supporting Event Link** `link` to either an in-app PDLC Compass page or an external URL) alongside its SOP and Procedure Documentation link (`proc.docUrl`), and adds an overall **All-Stages Retrospective Event** (`defaultRetrospectiveEvents` / `unit.retrospectiveEvent`) with separate configurable **Documentation URL** and **Supporting Retrospective Link** spanning all 7 stages across **Ways of Working**, **Ways of Working & Stage Goals**, and **Playbooks**.
- **Acceptance Criteria:**
  - **AC-FEAT-29.1 (Stage Agile Event & Deep-Link Resolution):**
    - **Given** any `(OrgLevel, StageId)` in Default or team-specific Ways of Working
    - **When** `getStageProcedure(state, level, unit, stageId)` and `getRetrospectiveEvent(state, level, unit)` execute
    - **Then** every stage resolves a default or custom `agileEvent` with name, cadence, separate `docUrl` (Event Documentation), and internal/external `link` (Supporting Event Page), and every unit/default resolves an all-stages `retrospectiveEvent` with separate `docUrl` and changeable `link` with safe fallback to `DEFAULT_RETROSPECTIVE_EVENTS[level]`.
  - **AC-FEAT-29.2 (Stage Agile Event Display, Separate Docs + Supporting Event Links & Editing):**
    - **Given** a team or Default Ways of Working is selected on `Ways of Working` (`grid`), `Ways of Working & Stage Goals` (`config_wow`), or `Playbooks` (`onboarding`)
    - **When** inspecting any stage column/card and editing the stage procedure in `config_wow` to configure separate Documentation URLs (`proc.docUrl` and `agileEvent.docUrl`) alongside an internal page or external URL Supporting Event Link (`agileEvent.link`)
    - **Then** the stage renders its SOP, Procedure Docs link, `🗓️` Agile Event name/cadence, separate `📖 Event Docs` link, and clickable Supporting Event link (`↗ <In-App Page>` or `🔗 <External URL>`).
  - **AC-FEAT-29.3 (All-Stages Retrospective Event Banner & Separate Docs + Changeable Supporting Link):**
    - **Given** a team or Default Ways of Working is selected on `Ways of Working`, `Ways of Working & Stage Goals`, or `Playbooks`
    - **When** viewing the `wow-retrospective-banner` and editing it via `edit-retrospective-btn` in `config_wow`
    - **Then** the banner spans all 7 stages with the Retrospective Event name, cadence, purpose, separate `📖 Retro Docs` link (`docUrl`), and changeable Supporting Retrospective Link (`internal` in-app page or `external` URL), and saving updates persists to `localStorage` and propagates immediately to `Ways of Working` and `Playbooks`.

---

#### `FEAT-06`: Ways of Working History
- **Issue Type:** Feature
- **Parent Key:** `CAP-01`
- **View Key:** `audit`
- **Description:** Read-only chronological log of descriptively named (never numeric-only) Ways of Working version updates for individual teams and `★ Default Ways of Working`, with clickable rows opening the Version Details Drawer showing effective date, author, summary, and Before vs. After RAG/TTE/TTM impact.
- **Acceptance Criteria:**
  - **AC-FEAT-06.1 (Target Selection & Default Baseline History Support):**
    - **Given** a user selects a team or `★ Default Ways of Working` on `Ways of Working History`
    - **When** versions exist for that `(level, unitId)` (including `unitId === '__default__'`)
    - **Then** rows are sorted descending by `effectiveDate` and clicking any version button opens the Version Details Drawer with that version's name, author, area, and summary without throwing errors.
  - **AC-FEAT-06.2 (Read-Context Sync with Ways of Working & Playbooks):**
    - **Given** the user changes the selected target on `audit`
    - **When** navigating to `grid` or `onboarding`
    - **Then** `state.wowReadTarget` matches the newly selected target across all three read screens.

---

#### `FEAT-07`: Playbooks
- **Issue Type:** Feature
- **Parent Key:** `CAP-01`
- **View Key:** `onboarding`
- **Description:** Role-filtered onboarding and execution playbook across all 7 PDLC stages for either a level's `★ Default Ways of Working` or an individual team, with the Role selector integrated into the Playbook target bar, an `All 7 Stages | Active Only · A/R` filter, one-click in-app SOP Checklist drawers, rostered Key Stage Collaborators (`A`/`R`), and "What Good Looks Like" Green/Avoid quality criteria.
- **Acceptance Criteria:**
  - **AC-FEAT-07.1 (Integrated Role Selector & Active-Stage Filtering):**
    - **Given** a team or Default Ways of Working is selected on `Playbooks`
    - **When** inspecting the `#pageScopeBar` and clicking `Active Only · A/R`
    - **Then** the Role dropdown is rendered inside the Playbook target bar, and toggling `Active Only · A/R` renders strictly the subset of stages where the selected role holds `A` or `R`.
  - **AC-FEAT-07.2 (Actionable Stage Card Content):**
    - **Given** a specific team (e.g., `Checkout Squad`) and role are selected on `Playbooks`
    - **When** inspecting any stage card
    - **Then** the card renders the Stage Goal, a clickable `📄 Open SOP Checklist` button, a `Key Stage Collaborators` section listing `A`/`R` partner roles with rostered assignees when populated, and a `What Good Looks Like` box listing that stage's standard Green and Avoid criteria.

---

#### `FEAT-08`: Delivery Reviews
- **Issue Type:** Feature
- **Parent Key:** `CAP-01`
- **View Key:** `workitems`
- **Description:** Collapsible 1-N delivery hierarchy (`Portfolio › Portfolio Epic › Business Epic › Capability › Feature`) with quick status filters (`All`, `In Flight`, `At Risk / Late`, `Missing Outcome`), compact stage RAG pipeline bars, Schedule & Resolution dates, owning-team Primary & Secondary OKRs, measured outcomes, lessons learnt, historical check log, and one-click promotion of `Recommended Approach Update` into an Improvement Action or `Ways of Working & Stage Goals`.
- **Acceptance Criteria:**
  - **AC-FEAT-08.1 (Quick-Filter Hierarchy Preservation):**
    - **Given** the user clicks `At Risk / Late` or `In Flight` on `Delivery Reviews`
    - **When** the hierarchy table re-renders
    - **Then** all matching deliverables and their ancestor chain remain visible and auto-expanded, and the filter chip count matches the count of items satisfying `matchesDeliveryReviewFilter()`.
  - **AC-FEAT-08.2 (Lesson Promotion to Improvement Action & Ways of Working Handoff):**
    - **Given** a selected deliverable has a non-empty `recommendedApproachChange`
    - **When** the user clicks `🎯 Create Improvement Action`
    - **Then** a new open Improvement Action referencing `sourceWorkItemKey === item.key` is added on the owning team; and when the user clicks `🛠️ Update Ways of Working ↗`, the app navigates to `config_wow` with the owning team pre-selected and displays a dismissible `Delivery Lesson Context` banner.
  - **AC-FEAT-08.3 (Stage-Gated Pipeline Visualization):**
    - **Given** an in-flight deliverable whose `currentStage` is earlier than `released`
    - **When** inspecting the 7-stage pipeline in the detail panel
    - **Then** stages at or before `currentStage` render compact stacked RAG bars (`.rag-mini-bar`) and durations, while stages after `currentStage` display `🔒 Upcoming` and `—`.
  - **AC-FEAT-08.4 (Read-First Separation — No Create/Edit/Delete/Import Controls on Delivery Reviews):**
    - **Given** the user is on `Delivery Reviews` (`workitems`)
    - **When** inspecting the page header and deliverable rows
    - **Then** zero `+ New Deliverable`, `📥 Import Jira CSV`, or row-level edit/delete controls are rendered on `Delivery Reviews` (all work item creation, editing, deletion, and Jira CSV import reside under `Configure & Govern › Deliverables & Jira Import`).

---

#### `FEAT-26`: Stage-to-Outcome & Stage-to-TTM Causality Diagnostic Callouts
- **Issue Type:** Feature
- **Parent Key:** `CAP-01`
- **View Keys:** `trends`, `workitems`
- **Description:** Computes and surfaces automated diagnostic callouts on **Ways of Working Improvement** (`trends`) and **Delivery Reviews** (`workitems`) proving empirical causality between upstream PDLC stage quality and downstream business & flow outcomes:
  1. **`IDEATE` Quality → Outcome Success**: Compares the percentage of deliverables achieving `Exceeded` / `Met` outcomes (and average `TTE`) when `IDEATE` stage checks are **Green** (`red === 0 && greenPct >= 67`) versus when `IDEATE` checks are **Amber/Red**.
  2. **`READY` + `IN PROGRESS` Quality → TTM Speed**: Compares average Time to Market (`TTM` days) and on-time delivery percentage when `READY` & `IN PROGRESS` stage checks are **Green** versus when they are **Amber/Red**, plus per-deliverable stage causality callout cards inside the selected deliverable detail panel on `Delivery Reviews`.
- **Acceptance Criteria:**
  - **AC-FEAT-26.1 (Cohort Stage-to-Outcome & Stage-to-TTM Causality Engine):**
    - **Given** a set of deliverables across the organization or within a selected scope
    - **When** `computeStageCausalityDiagnostics(state, items)` executes
    - **Then** it partitions reached deliverables into **Green `IDEATE`** vs. **Amber/Red `IDEATE`** cohorts (reporting `greenIdeateHitRatePct`, `weakIdeateHitRatePct`, and `hitRateLiftPts`) and into **Green `READY + IN PROGRESS`** vs. **Amber/Red `READY + IN PROGRESS`** cohorts (reporting `greenExecAvgTtm`, `weakExecAvgTtm`, and `ttmSavedDays`), where in default seed data `greenIdeateHitRatePct > weakIdeateHitRatePct` and `greenExecAvgTtm < weakExecAvgTtm`.
  - **AC-FEAT-26.2 (Per-Deliverable Stage-to-Outcome & Stage-to-TTM Diagnostic Computation):**
    - **Given** an individual deliverable `item` (e.g., `PUR-44` with Green `IDEATE`/`READY`/`IN PROGRESS` vs. `PUR-51` with Amber `IDEATE`/`READY` and Red `IN PROGRESS`)
    - **When** `computeItemStageDiagnostic(state, item)` executes
    - **Then** `PUR-44` produces `ideateSignal === 'green'` and `ttmSignal === 'green'` with causal explanations linking Green `IDEATE` to its `exceeded` outcome and Green `READY & IN PROGRESS` to beating its `TTM` goal, while `PUR-51` produces `ideateSignal === 'red'` and `ttmSignal === 'red'` highlighting how upstream `IDEATE`/`READY`/`IN PROGRESS` gaps drove its `partial` outcome and elevated `TTM`.
  - **AC-FEAT-26.3 (Diagnostic Callout Rendering on Ways of Working Improvement & Delivery Reviews):**
    - **Given** the user navigates to `Ways of Working Improvement` (`trends`) and `Delivery Reviews` (`workitems`)
    - **When** inspecting both views
    - **Then** both views render the `stage-causality-callout` card containing `diagnostic-ideate-outcome` (`IDEATE Quality → Outcome Success`) and `diagnostic-ready-ttm` (`READY + IN PROGRESS Quality → TTM Speed`), and selecting a deliverable on `Delivery Reviews` renders `item-stage-diagnostic` with that deliverable's specific `IDEATE → Outcome` and `READY + IN PROGRESS → TTM` diagnostic callouts.

---

#### `FEAT-28`: Configurable Outcome Hit-Rate & Work Mix Cascade (`Strategic` / `Simplification` / `Resilience` / `KTLO`) on KPIs, Portfolio Epics & QBR
- **Issue Type:** Feature
- **Parent Key:** `CAP-01`
- **View Keys:** `kpis`, `qbr`, `workitems`, `run_review`, `config_deliverables`
- **Description:** Makes Work Mix categories fully configurable (`state.workMixCategories`, defaulting to `Strategic`, `Simplification`, `Resilience`, `KTLO`) in **Configure & Govern › Quarterly Goals & Alignment**, lets leaders assign categories at the highest levels (**Portfolio Goals / KPIs** via `workMixId` and **Portfolio Epics** via `workMix`), and cascades categories automatically down to child KPIs (`parentKpiRef`) and child Deliverables using **Option A precedence** (explicit item category → Primary Goal KPI cascade → ancestor Portfolio Epic fallback → `Unclassified`), surfacing **Outcome Hit-Rate** alongside dynamic Work Mix distribution on **Delivery Reviews**, **Deliverables & Jira Import**, and **QBR** Section 02 + Slide 4.
- **Acceptance Criteria:**
  - **AC-FEAT-28.1 (Configurable Work Mix Categories & Option A Cascade Engine):**
    - **Given** configurable `state.workMixCategories`, KPIs with `workMixId` + `parentKpiRef`, and deliverables with `primaryKpiId` + `parentWorkItemId`
    - **When** `resolveKpiWorkMix(state, kpiId)`, `resolveWorkItemWorkMix(state, item)`, and `computeWorkMixAndOutcomeSummary(state, items)` execute
    - **Then** child KPIs inherit their parent KPI's category automatically, child deliverables resolve their category from **Primary Goal (`primaryKpiId` → `parentKpiRef`) first** and fall back to their **ancestor Portfolio Epic (`parentWorkItemId`)** when unlinked, and `computeWorkMixAndOutcomeSummary` computes accurate category counts/percentages and `hitRatePct` across all configured categories.
  - **AC-FEAT-28.2 (Configuring Categories & Assigning on KPIs and Portfolio Epics):**
    - **Given** the user is on `Quarterly Goals & Alignment` (`kpis`) or `Deliverables & Jira Import` (`config_deliverables`)
    - **When** adding/renaming a Work Mix category (e.g., `Compliance`), assigning it to a Portfolio Goal or Portfolio Epic, and leaving child deliverables on `Auto (Inherit from Primary Goal / Portfolio Epic)`
    - **Then** `state.workMixCategories` persists to `localStorage`, the category cascades automatically to aligned child Goals and Deliverables without manual child tagging, and newly added categories appear dynamically across `QBR`, `Delivery Reviews`, and `Deliverables & Jira Import`.
  - **AC-FEAT-28.3 (QBR & Delivery Reviews Outcome Hit-Rate + Dynamic Work Mix Reporting):**
    - **Given** the user views `Quarterly Business Review` (`qbr`) and `Delivery Reviews` (`workitems`)
    - **When** inspecting QBR Section 02, QBR Presentation Slide 4 HTML, and Delivery Reviews
    - **Then** each renders `work-mix-outcome-strip` with `outcome-hit-rate-badge` and counts/percentages for all configured Work Mix categories (plus `Unclassified` if any deliverable lacks both a categorized Goal and Portfolio Epic).

---

### `CAP-02`: Inspect & Adapt — Periodic Healthchecks & Simplification Tracking for Ways of Working, Delivery & Goals

- **Issue Type:** Capability
- **Parent Key:** `BE-01`
- **Child Keys:** `FEAT-09`, `FEAT-10`, `FEAT-11`, `FEAT-27`, `FEAT-32`, `FEAT-33`
- **Named User Groups & Capability Statement:**
  Gives **Guiding Teams (Portfolio, Journey Lab, Domain & Squad Leads), Agile Coaches, and Delivery Leads** structured, cadence-driven assessment workflows to inspect execution health, evaluate in-flight and completed deliverables, capture quarterly KPI actuals with transparent telemetry vs. override tracking, and convert findings into owned Improvement Actions.

#### Acceptance Criteria (`CAP-02`)
- **AC-CAP-02.1 (Menu Composition):**
  - **Given** the sidebar navigation is rendered
  - **When** inspecting buttons under `Inspect & Adapt`
  - **Then** exactly 3 views appear in order: `Ways of Working Healthcheck` (`healthcheck`), `Delivery Healthcheck` (`run_review`), and `Goals Healthcheck` (`results_healthcheck`).
- **AC-CAP-02.2 (Immediate Propagation to Review & Insights):**
  - **Given** a user saves a new Ways of Working Healthcheck, Delivery Healthcheck, or Results Healthcheck edit
  - **When** navigating immediately to `qbr`, `portfolio`, `trends`, or `workitems`
  - **Then** the saved RAG distribution, improvement actions, deliverable dates/lessons, or KPI attainment counts reflect the newly saved values with zero page reload required.

---

#### `FEAT-09`: Ways of Working Healthcheck
- **Issue Type:** Feature
- **Parent Key:** `CAP-02`
- **View Key:** `healthcheck`
- **Description:** Strict single-team Ways of Working assessment enforcing blank-slate selection on sidebar entry (no `All`, no pre-selected default team, no TTM/TTE goal inputs), capturing Check-in Date, Label, and Facilitator, displaying Previous Check-in RAG per standard check, showing inline root-cause/evidence inputs on Amber/Red checks, supporting private Custom Self-Improvement Checks (excluded from charts), and managing carried-forward and new Improvement Actions (`Stage`, `Owner`, `Target Date`, `Open/Done`).
- **Acceptance Criteria:**
  - **AC-FEAT-09.1 (Strict Blank-Slate Entry & Absence of TTM/TTE Inputs):**
    - **Given** the user clicks `Ways of Working Healthcheck` in the sidebar
    - **When** the view renders
    - **Then** `getSelectedHealthcheckTeam()` returns `null`, no `All` / `Display All` option exists, and after selecting a team, zero TTM/TTE goal inputs (`hcTtmInput`, `hcTteInput`) exist in the DOM.
  - **AC-FEAT-09.2 (Check-in Metadata, Previous RAG & Conditional Amber/Red Notes):**
    - **Given** a team is selected on `healthcheck`
    - **When** a standard check is rated `amber` or `red`
    - **Then** an inline evidence/root-cause text input renders for that check, each check displays its `Prev (MM-DD)` badge, and Check-in Date, Label, and Facilitator inputs bind to `state.draftHealthcheckMeta`.
  - **AC-FEAT-09.3 (Save Persists Healthcheck & Improvement Actions Without Contaminating Charts with Custom Checks):**
    - **Given** the user adds a Custom Check, toggles a carried-forward action to Done, adds a new draft Improvement Action, and clicks `💾 Save Healthcheck & Actions`
    - **When** save completes
    - **Then** `state.healthchecks.length` increments by 1 with the recorded `date`, `label`, `facilitator`, and `checkNotes`; `state.improvementActions` includes the newly added open action and updated Done status; and `computeStandardRagDist()` excludes the Custom Check from `total`.

---

#### `FEAT-10`: Delivery Healthcheck
- **Issue Type:** Feature
- **Parent Key:** `CAP-02`
- **View Key:** `run_review`
- **Description:** Stage-gated deliverable assessment workflow across the delivery hierarchy allowing teams to create/edit deliverables, set `Current Stage Status` (locking future stages in read-only preview and locking `Resolution Date` until `RELEASED`), link strictly owning-team Primary & Secondary OKRs (preventing duplicate selection), capture stage durations/RAG checks, and record Measured Outcomes, Lessons Learnt, and Recommended Approach Changes.
- **Acceptance Criteria:**
  - **AC-FEAT-10.1 (Stage-Gated Locking & Resolution Date Guard):**
    - **Given** a deliverable is opened in the Delivery Healthcheck runner with `currentStage === 'ready'`
    - **When** inspecting all 7 stage cards and the `Resolution Date` input
    - **Then** stages `INTAKE`, `BACKLOG`, `IDEATE`, and `READY` have enabled RAG buttons and duration inputs, stages `IN PROGRESS`, `DONE`, and `RELEASED` have disabled inputs (`🔒 Upcoming · Locked`), and `Resolution Date` is disabled until `currentStage` is changed to `released`.
  - **AC-FEAT-10.2 (Owning-Team OKR Restriction & Primary/Secondary De-Duplication):**
    - **Given** a deliverable owned by team `T` is opened in the Delivery Healthcheck runner
    - **When** selecting OKR `K1` as `Primary OKR`
    - **Then** only OKRs owned by `T` appear in Primary and Secondary lists, `K1` is automatically removed from `secondaryKpiIds`, and `K1`'s Secondary checkbox is disabled and labeled `(Primary)`.
  - **AC-FEAT-10.3 (Persistence of Delivery Check History):**
    - **Given** the user edits ratings, outcome, lessons, and clicks `💾 Save Healthcheck, Dates & Lessons`
    - **When** save completes
    - **Then** a new timestamped entry is prepended to `item.checksHistory` with computed reached-stage RAG counts/percentages and the deliverable's updated fields persist to `Delivery Reviews`.
  - **AC-FEAT-10.4 (Work Item Management & Jira CSV Import Access from Delivery Healthcheck):**
    - **Given** the user is on `Delivery Healthcheck`
    - **When** clicking `+ New Deliverable`, `📥 Import Jira CSV`, or row-level `✎` Edit / `🗑️` Delete controls
    - **Then** the user can create, edit, delete, or bulk-import Jira CSV deliverables without leaving the Delivery Healthcheck workspace.

---

#### `FEAT-11`: Goals Healthcheck
- **Issue Type:** Feature
- **Parent Key:** `CAP-02`
- **View Key:** `results_healthcheck`
- **Description:** Quarterly Goal actuals and commentary capture across the **current quarter and previous 3 quarters** (4-quarter window), distinguishing auto-derived live telemetry (`⚡ Live Telemetry` for `TTM`, `TTE`, `Q-GREEN`) from manual overrides (`✎ Override` + one-click `↺ Reset`), persisting timestamped snapshots via `💾 Save Snapshot`, and organizing teams into collapsible cards with live G/A/R attainment badges.
- **Acceptance Criteria:**
  - **AC-FEAT-11.1 (4-Quarter Editable Window & Live vs. Manual Override Transparency):**
    - **Given** the user is on `Results Healthcheck` for the current quarter
    - **When** modifying a current-quarter `TTM`, `TTE`, or `Q-GREEN` value away from its live healthcheck value
    - **Then** the metric switches from `⚡ Live Telemetry` to `✎ Override (Live: ...)` with a `↺ Reset` button, the 4th KPI card (`Telemetry & Snapshot Status`) increments the Override count, and clicking `↺ Reset` restores `actual = null` and returns the badge to `⚡ Live Telemetry`.
  - **AC-FEAT-11.2 (Real Snapshot Persistence):**
    - **Given** the user clicks `💾 Save Snapshot`
    - **When** the handler completes
    - **Then** a new record containing `{ quarter, savedAt, green, amber, red, measured, total }` is added to `state.resultsSnapshots` and the 4th KPI card displays `Snapshot saved <timestamp>`.
  - **AC-FEAT-11.3 (Collapsible Team Cards & Non-Duplicate Quarter Chrome):**
    - **Given** `Results Healthcheck` renders
    - **When** clicking `Collapse All` / `Expand All` or clicking a team card header
    - **Then** team tables collapse/expand while keeping team B/G/A/R attainment badges visible, and only one quarter selector exists on the page (no duplicate 4-button quarter KPI card).

---

#### `FEAT-32`: 4-Tier Goal Attainment RAG (`Blue` / `Green` / `Amber` / `Red` with Active-Work Awareness)
- **Issue Type:** Feature
- **Parent Key:** `CAP-02`
- **View Keys:** `results_healthcheck`, `qbr`, `kpis`
- **Description:** Upgrades Goal measurement across **Quarterly Business Review**, **Goals Healthcheck**, and **Quarterly Goals & Alignment** to a 4-tier RAG model (`GoalRagScore = 'blue' | 'green' | 'amber' | 'red'`): **Blue** = Goal Met or Exceeded; **Green** = Above Minimum Expected (not yet at Goal); **Amber** = Below Minimum Expected with active In-Flight work linked directly or via aligned child Goals; **Red** = Below Minimum Expected with no active In-Flight work.
- **Acceptance Criteria:**
  - **AC-FEAT-32.1 (4-Tier Goal Evaluator & Active-Work Detection):**
    - **Given** a Goal target (`goal`, `minExpected`, `direction`) and an actual value
    - **When** `evaluateGoalStatus(val, target, hasActiveWork)` and `hasActiveWorkForGoal(state, ownerType, ownerId, code)` execute
    - **Then** meeting/exceeding `goal` returns `rag: 'blue'` (`Goal Met / Exceeded`); meeting/exceeding `minExpected` (below `goal`) returns `rag: 'green'` (`Above Minimum`); falling below `minExpected` with `hasActiveWork === true` returns `rag: 'amber'` (`Below Min · In Progress`); and falling below `minExpected` with `hasActiveWork === false` returns `rag: 'red'` (`Below Min · No Active Work`).
  - **AC-FEAT-32.2 (Active-Work Rollup via Parent Goal Alignment):**
    - **Given** an In-Flight deliverable (`!resolutionDate`) linked to a Journey Lab Goal (`CHK-DROP`) that aligns up `parentKpiRef` to a Portfolio Goal (`REV-CONV`)
    - **When** `hasActiveWorkForGoal` checks both `CHK-DROP` and `REV-CONV` vs. an unlinked Goal (`WAL-FAIL`)
    - **Then** both `CHK-DROP` and `REV-CONV` return `true` (so if below min they score **Amber**), while `WAL-FAIL` returns `false` (so below min it scores **Red**).
  - **AC-FEAT-32.3 (UI & QBR 4-Bucket Goal Attainment Counts & Chart):**
    - **Given** the user views `Quarterly Business Review`, `Goals Healthcheck`, and `Quarterly Goals & Alignment`
    - **When** inspecting Goal attainment cards, per-Goal status badges, the 6-quarter QBR stacked chart, and exported QBR presentation Slides 1–3
    - **Then** all four tiers (`Blue` Met/Exceeded, `Green` Above Min, `Amber` Below Min · Active Work, `Red` Below Min · No Work) are rendered consistently and reconcile 100% across cards, charts, and tables.

---

#### `FEAT-33`: Blue Healthcheck RAG Tier (`Blue` — Exceeded & No Longer Adding Value to Measure)
- **Issue Type:** Feature
- **Parent Key:** `CAP-02`
- **View Keys:** `healthcheck`, `run_review`, `portfolio`, `trends`, `qbr`
- **Description:** Adds a **Blue** RAG category across all Healthchecks (**Ways of Working Healthcheck** and **Delivery Healthcheck**) and all downstream rollups, stage compact bars, longitudinal RAG trend charts, and QBR Section 03 summaries to indicate that a measure has been **exceeded and is no longer adding value to measure** (candidate to retire).
- **Acceptance Criteria:**
  - **AC-FEAT-33.1 (4-Tier Healthcheck RAG Math & Healthy Rollup Semantics):**
    - **Given** standard healthcheck ratings containing `'blue'`, `'green'`, `'amber'`, and `'red'` values
    - **When** `computeRagDistFromCounts(g, a, r, b)`, `computeStandardRagDist`, `computeStageRagMap`, and `computeReachedRagDist` execute
    - **Then** `blue + green + amber + red === total`, `bluePct + greenPct + amberPct + redPct === 100`, `dominantRagFromDist` returns `'blue'` when all checks are Blue, and downstream healthy metrics (`Q-GREEN`, stage causality flags) treat `blue` as exceeded/healthy.
  - **AC-FEAT-33.2 (Blue Rating Selection & Persistence in Ways of Working Healthcheck):**
    - **Given** a team is selected in `Ways of Working Healthcheck` (`healthcheck`)
    - **When** the user rates one or more standard checks as `Blue` and saves the healthcheck
    - **Then** the Blue choice button highlights with `sel-blue`, the summary distribution renders a Blue lozenge (`rag-blue`), and the saved healthcheck persists `'blue'` ratings for trend charts and QBR rollups.
  - **AC-FEAT-33.3 (Blue Rating Selection & Persistence in Delivery Healthcheck):**
    - **Given** a deliverable is opened in `Delivery Healthcheck` (`run_review`)
    - **When** the user rates a reached stage check as `Blue` and saves
    - **Then** the reached-stage RAG summary renders a Blue lozenge (`rag-blue`) and the saved deliverable persists `'blue'` in `checkRatings` and `checksHistory`.

---

#### `FEAT-27`: Simplification Tracking (Process Weight / Consultation Bloat Warnings, Action WIP Guard & Verified Action Impact)
- **Issue Type:** Feature
- **Parent Key:** `CAP-02`
- **View Keys:** `grid`, `config_wow`, `healthcheck`, `trends`
- **Description:** Embeds *"simplifying as we go"* and *"getting better as we go"* directly into Ways of Working and periodic healthcheck rituals by (1) flagging RACI **Consultation Bloat** (`≥ 3 C` roles or `≥ 5 R+C` handoffs) and **Heavy Process Weight** (`≥ 7` SOP steps/checks) in `Ways of Working` and `Ways of Working & Stage Goals`, (2) surfacing an **Action WIP Guard** (`ACTION_WIP_LIMIT = 3`) badge and warning banner inside `Ways of Working Healthcheck` when open actions exceed 3, and (3) capturing and displaying **Verified Action Impact** (`verifiedImpact`) whenever an Improvement Action is marked `Done`.
- **Acceptance Criteria:**
  - **AC-FEAT-27.1 (Process Weight & Consultation Bloat Analyzer):**
    - **Given** any team or Default Ways of Working across the 7 PDLC stages
    - **When** `computeUnitProcessWeightSummary(state, level, unit)` executes
    - **Then** any stage with `cCount >= 3`, `rCount + cCount >= 5`, or `sopStepCount >= 7` is flagged with descriptive warnings, and `RaciGrid` renders the `process-weight-banner` summarizing flagged stages (or `Lean` status when zero stages are flagged).
  - **AC-FEAT-27.2 (Action WIP Guard in Ways of Working Healthcheck):**
    - **Given** a team is selected in `Ways of Working Healthcheck` (`healthcheck`)
    - **When** the count of open carried-forward actions plus newly drafted actions exceeds `ACTION_WIP_LIMIT` (`3`)
    - **Then** `action-wip-badge` switches to red (`Action WIP: N / 3`) and `action-wip-warning` renders instructing the team to finish and verify existing actions before adding more.
  - **AC-FEAT-27.3 (Verified Action Impact Capture & Cross-View Propagation):**
    - **Given** a carried-forward Improvement Action is checked `Done` in `Ways of Working Healthcheck`
    - **When** the user enters a verified impact statement (e.g., `"READY turned Green and TTM dropped 3d"`)
    - **Then** `action.verifiedImpact` persists on the `ImprovementAction` record in state/`localStorage` and displays as a verified impact callout on `Ways of Working Improvement` (`trends`).

---

### `CAP-03`: Configure & Govern — Operating Model, Role Blueprints, Goals, Ways of Working & Deliverables Administration

- **Issue Type:** Capability
- **Parent Key:** `BE-01`
- **Child Keys:** `FEAT-12`, `FEAT-13`, `FEAT-14`, `FEAT-15`, `FEAT-22`, `FEAT-23`
- **Named User Groups & Capability Statement:**
  Gives **Portfolio Agile PMO Leads, COO / Operating Model Governors, and Product & Engineering Leaders** controlled administration over the 4-tier organization hierarchy, Standard Operating Model role blueprints and deviation approvals, multi-quarter Goal targets and vertical alignment, versioned Ways of Working procedures and stage goals, and 4-tier Deliverable creation, maintenance, and Jira CSV ingestion.

#### Acceptance Criteria (`CAP-03`)
- **AC-CAP-03.1 (Menu Composition):**
  - **Given** the sidebar navigation is rendered
  - **When** inspecting buttons under `Configure & Govern`
  - **Then** exactly 5 views appear in order: `Organization Structure` (`org`), `Role Blueprint & Roster` (`som`), `Quarterly Goals & Alignment` (`kpis`), `Ways of Working & Goals` (`config_wow`), and `Deliverables & Jira Import` (`config_deliverables`).
- **AC-CAP-03.2 (Governance Invariants Enforced on Write):**
  - **Given** a user saves changes in `Configure & Govern`
  - **When** publishing a procedure version, assigning `A` in RACI, or escalating a role deviation
  - **Then** numeric-only version names are rejected, single-Accountable (`A`) RACI is automatically enforced, and role deviations follow the `pending_pmo → escalated_coo → approved_coo / rejected` state machine.

---

#### `FEAT-12`: Organization Structure
- **Issue Type:** Feature
- **Parent Key:** `CAP-03`
- **View Key:** `org`
- **Description:** 4-column cascading organization configurator (`Portfolios › Journey Labs › Domains › Squads`) driven by the unified Scope Bar, supporting adding/editing units at every tier and providing direct per-team shortcuts to `Roster` (`som`), `Healthcheck` (`openTeamHealthcheck`), and `Edit`.
- **Acceptance Criteria:**
  - **AC-FEAT-12.1 (Cascading Column Scoping & CRUD):**
    - **Given** the user clicks a Portfolio card in column 1 on `org`
    - **When** the view re-renders
    - **Then** columns 2, 3, and 4 filter strictly to Journey Labs, Domains, and Squads under that Portfolio; adding a new unit via `+ Add` appends it under the active parent and makes it immediately selectable in the Scope Bar.
  - **AC-FEAT-12.2 (Direct Team Healthcheck & Roster Shortcuts):**
    - **Given** the user clicks the `Healthcheck` button on a specific Squad card (e.g., `Checkout Squad`) in `org`
    - **When** `openTeamHealthcheck('squad', 'sq_checkout')` executes
    - **Then** the app opens `Ways of Working Healthcheck` with `Checkout Squad` directly selected (unlike sidebar entry which resets to blank-slate); clicking `Roster` opens `som` in `roster` mode scoped to that unit.
  - **AC-FEAT-12.3 (Team Deletion with Cascading Child Cleanup & Last-Portfolio Guard):**
    - **Given** the user clicks `Delete` on a Squad, Domain, Journey Lab, or Portfolio (when more than one Portfolio exists) in `org`
    - **When** `deleteOrgUnit(level, unitId)` executes
    - **Then** the target unit and all descendant org units, associated healthchecks, custom checks, OKRs, versions, improvement actions, and owned work items are cleanly removed, active scope filters pointing to removed units reset safely, and deleting the final remaining Portfolio is prevented.

---

#### `FEAT-13`: Role Blueprint & Roster (incl. Default Level Blueprints & Governance Deviation Queue)
- **Issue Type:** Feature
- **Parent Key:** `CAP-03`
- **View Key:** `som`
- **Description:** Manages Standard Operating Model role assignments per org level, lets governors configure the **Default Role Blueprint for each org level** (`Portfolio`, `Journey Lab`, `Domain`, `Squad`), and governs Non-Blueprint Role Deviations through the `Portfolio Agile PMO → COO` workflow, offering **`🏛️ Team Roster`**, **`📐 Default Blueprints`**, and **`⚖️ Deviation Queue`** modes.
- **Acceptance Criteria:**
  - **AC-FEAT-13.1 (Role Blueprint Assignment & Fill Status):**
    - **Given** the user is in `Team Roster` mode on `som`
    - **When** clearing or filling a blueprint role assignee input
    - **Then** the row status badge toggles deterministically between `Vacant` and `Filled`, and the updated fill rate propagates to `QBR` Section 03 (`wowOverall.bpFillPct`).
  - **AC-FEAT-13.2 (Enterprise Governance Deviation Queue Workflow):**
    - **Given** the user switches to `⚖️ Deviation Queue` on `som` with `All Portfolios` scope
    - **When** clicking `PMO: Escalate →` on a `pending_pmo` deviation and then `COO: Approve ✓` on an `escalated_coo` deviation
    - **Then** the deviation transitions `pending_pmo → escalated_coo → approved_coo` with audit notes/date recorded, disappears from the `Action Needed` filter once approved, and suppresses the single-team fallback banner while in `queue` mode.
  - **AC-FEAT-13.3 (Configurable Default Role Blueprints per Level & Live Propagation):**
    - **Given** the user switches to `📐 Default Blueprints` on `som`
    - **When** adding a new default role (e.g., `Site Reliability Architect`) to the `Squad` blueprint, editing a role name, removing a non-PMO role, or clicking `↺ Reset Defaults`
    - **Then** `state.blueprintRoles[level]` updates and persists to `localStorage`, the Portfolio PMO governance role and at least 1 role per level remain protected from deletion, and the updated blueprint roles propagate immediately to `Team Roster`, `Ways of Working` RACI grids, `Playbooks`, and `QBR` Section 03 Blueprint Fill Rate.

---

#### `FEAT-14`: Quarterly Goals & Alignment
- **Issue Type:** Feature
- **Parent Key:** `CAP-03`
- **View Key:** `kpis`
- **Description:** Multi-quarter Goal target and vertical-alignment manager covering the **current quarter and up to 5 quarters in advance** (6 quarters), displaying `Planned` status for future quarters (never live current-quarter actuals), providing optional **Measurement Methodology & Documentation URLs** (`docUrl`), and offering a **`📋 Team Tables` | `🌳 Alignment Tree`** view switcher with **`⚠️ Orphan Goals`** detection and inline parent mapping.
- **Acceptance Criteria:**
  - **AC-FEAT-14.1 (Future-Quarter Planning Integrity — No Stale Live Actuals):**
    - **Given** the user selects any future quarter (`QUARTERS[1]` through `QUARTERS[5]`, i.e., `+1Q` to `+5Q`) in `Planning Quarter`
    - **When** `QuarterlyOkrsView` renders
    - **Then** the header shows `Future Planning`, every row displays `—` and `Planned` (never `Goal Met` or live `TTM`/`TTE`/`Q-GREEN` actuals from the current quarter), and the `Capture Actuals →` shortcut is hidden.
  - **AC-FEAT-14.2 (Goal Alignment Tree & Orphan Detection):**
    - **Given** at least one non-Portfolio Goal has an empty `parentKpiRef`
    - **When** switching to `🌳 Alignment Tree` or toggling `⚠️ Orphan Goals` in `📋 Team Tables`
    - **Then** the `Orphan Goals` counter equals the exact number of unmapped non-Portfolio Goals in scope, Tree view displays an `Unmapped / Orphan Goals` alert with inline parent `<select>` mapping, and selecting a parent Goal moves that node under its parent branch and decrements `orphanCount` by 1.
  - **AC-FEAT-14.3 (Methodology Documentation URL Support):**
    - **Given** the user adds or edits a `docUrl` on a Goal via the Add/Edit Goal drawer
    - **When** saving a valid URL
    - **Then** a clickable `🔗 Methodology Docs` anchor (`target="_blank"`, `rel="noopener noreferrer"`) renders on that Goal in `kpis` and `results_healthcheck` (while executive `qbr` intentionally hides methodology links for visual clarity).
  - **AC-FEAT-14.4 (Goal Deletion with Built-In Protection & Dangling-Reference Cleanup):**
    - **Given** the user is on `Quarterly Goals & Alignment`
    - **When** clicking `✕` (`delete-okr-<CODE>`) on a non-built-in Goal
    - **Then** the Goal is removed from its quarterly KPI record, any child Goals referencing it via `parentKpiRef` have their parent link cleared cleanly, and required built-in flow Goals (`TTM`, `TTE`) remain protected without a delete control.

---

#### `FEAT-15`: Ways of Working & Stage Goals
- **Issue Type:** Feature
- **Parent Key:** `CAP-03`
- **View Key:** `config_wow`
- **Description:** Strict blank-slate configuration screen for editing either a level's **`★ Default Ways of Working`** or an individual team's stage procedures, Documentation links, SOP checklists, Single-Accountable (`A`) RACI, Named Approach Versions (rejecting numeric-only names), and per-level High-Level Stage Goals, plus displaying delivery-lesson context when launched from `Delivery Reviews`.
- **Acceptance Criteria:**
  - **AC-FEAT-15.1 (Blank-Slate Write Gate & Default Inheritance):**
    - **Given** the user clicks `Ways of Working & Goals` in the sidebar
    - **When** the view renders
    - **Then** `getSelectedConfigWowTeam()` returns `null` (forcing explicit selection of a level's `★ Default Ways of Working` or a single team).
  - **AC-FEAT-15.2 (Single-Accountable RACI Enforcement & Named Version Validation):**
    - **Given** the user opens the Procedure Drawer for a stage
    - **When** assigning `A` to a second role and attempting to save with a numeric-only version name (e.g., `v1.0` or `2.3`)
    - **Then** the previous `A` role automatically shifts to `R` (maintaining strictly 1 `A`), saving a numeric-only version name is blocked with validation feedback, and saving a descriptive name logs a new entry in `state.approachVersions` (including `unitId: '__default__'` for Default edits).

---

#### `FEAT-22`: Deliverables & Jira Import
- **Issue Type:** Feature
- **Parent Key:** `CAP-03`
- **View Key:** `config_deliverables`
- **Description:** Dedicated **Configure & Govern** administration workspace (`Deliverables & Jira Import`) using the 4-tier Delivery Scope Bar (`Portfolio › Portfolio Epic › Business Epic › Capability › Feature`) to create new deliverables (`+ New Deliverable`), edit existing deliverables (`✎`), delete deliverables (`🗑️` with safe child promotion), and bulk-import deliverables from Jira CSV exports (`📥 Import Jira CSV`) with RFC-4180 parsing, interactive column mapping, live preview, Upsert/Append modes, and automatic 1-N `Parent Key` resolution.
- **Acceptance Criteria:**
  - **AC-FEAT-22.1 (Work Item Create, Edit & Delete Lifecycle):**
    - **Given** the user is on `Configure & Govern › Deliverables & Jira Import` (`config_deliverables`)
    - **When** clicking `+ New Deliverable` to create a work item, clicking `✎` to edit its title/tier/parent/dates/Goal, and clicking `🗑️` to delete it
    - **Then** the work item is immediately created in `state.workItems`, updates propagate across `Delivery Reviews` and `QBR`, and deletion removes the item while cleanly detaching any child `parentWorkItemId` references.
  - **AC-FEAT-22.2 (Jira CSV Import with Interactive Column Mapping):**
    - **Given** the user clicks `📥 Import Jira CSV` on `Deliverables & Jira Import`
    - **When** uploading a `.csv` file (or pasting CSV / loading sample Jira CSV), mapping CSV columns to PDLC Compass Work Item fields (`key`, `title`, `issueType`, `currentStage`, `parentKey`, `teamName`, `targetStart`, `targetEnd`, `dueDate`, `resolutionDate`, `outcome`, `lessons`), reviewing the live preview table, choosing `Upsert by Jira Key` or `Append New Only`, and clicking `Import N Work Items`
    - **Then** RFC-4180 quoted fields are parsed accurately, Jira issue types and workflow statuses normalize to PDLC tiers and stages, in-batch and existing `parentKey` links resolve into 1-N `parentWorkItemId` relationships, and all valid items are created or upserted into `state.workItems`.
  - **AC-FEAT-22.3 (Delivery Scope Bar & Immediate Cross-View Propagation):**
    - **Given** deliverables are created or imported on `config_deliverables`
    - **When** navigating to `Delivery Reviews` (`workitems`), `Delivery Healthcheck` (`run_review`), or `Quarterly Business Review` (`qbr`)
    - **Then** `#pageScopeBar` on `config_deliverables` renders the Delivery hierarchy selectors, and all newly created/imported items appear immediately across the downstream views.
  - **AC-FEAT-22.4 (Stored Deliverables Export as Round-Trip Jira CSV Template):**
    - **Given** the user is on `Deliverables & Jira Import` (`config_deliverables`) or inside the `📥 Import Jira CSV` drawer
    - **When** clicking `📤 Export CSV` or `📤 Download Current as CSV Template` (or `📋 Load Current Data into Editor`)
    - **Then** all currently stored scoped deliverables are exported as an RFC-4180 CSV with standard Jira headers (`Issue key`, `Summary`, `Issue Type`, `Status`, `Parent key`, `Owning Team`, `Target start`, `Target end`, `Due date`, `Resolved`, `Outcome`, `Lessons`), ordered parent-before-child so it re-imports into `Import Jira CSV` with 100% auto-mapped columns and zero validation errors.

---

#### `FEAT-23`: Configure & Govern CSV Template Export & Bulk CSV Import
- **Issue Type:** Feature
- **Parent Key:** `CAP-03`
- **View Keys:** `org`, `som`, `kpis`, `config_wow`, `config_deliverables`
- **Description:** Provides consistent **`📤 Export CSV`** (downloading currently stored data as a ready-to-edit RFC-4180 CSV template) and **`📥 Import CSV`** (slide-over drawer supporting `.csv` file upload, **📤 Download Current as CSV Template**, **📋 Load Current Data into Editor**, paste editing, auto-mapped editable column dropdowns, Upsert vs. Append mode, and live validation preview table) across every single section under **Configure & Govern**.
- **Acceptance Criteria:**
  - **AC-FEAT-23.1 (Organization Structure CSV Template Export & Top-Down In-Batch Import):**
    - **Given** the user is on `Organization Structure` (`org`)
    - **When** exporting stored teams via `📤 Export CSV`, editing/appending a new 4-tier branch (`Portfolio › Journey Lab › Domain › Squad`) in CSV, and uploading via `📥 Import CSV`
    - **Then** the exported CSV contains all scoped org units (`Level`, `Team ID`, `Team Name`, `Parent Team`, `Squad Size`, `Sponsor`), re-importing upserts existing units by ID/Name while preserving role rosters/procedures, and newly defined child teams resolve parents created in the same CSV batch.
  - **AC-FEAT-23.2 (Role Blueprint & Roster Dual-Dataset CSV Export & Import):**
    - **Given** the user is on `Role Blueprint & Roster` (`som`)
    - **When** exporting/importing from **`📐 Default Blueprints`** (`Level`, `Role ID`, `Role Name`, `Short Label`, `Is PMO`) or from **`🏛️ Team Roster` / `⚖️ Deviation Queue`** (`Level`, `Team Name`, `Entry Type`, `Role ID`, `Role Name`, `Assigned Person`, `Status`, `Justification`, `PMO Note`) — or switching datasets directly inside the Import CSV drawer
    - **Then** blueprint CSV imports add/update level blueprint roles while preserving the Portfolio PMO governance flag, and roster CSV imports bulk-update blueprint role assignments (`Filled`/`Vacant`) and create/update Non-Blueprint Role Deviations with normalized governance statuses (`pending_pmo`, `escalated_coo`, `approved_coo`, `rejected`).
  - **AC-FEAT-23.3 (Quarterly Goals CSV Template Export & In-Batch Parent Alignment Import):**
    - **Given** the user is on `Quarterly Goals & Alignment` (`kpis`) for an active planning quarter
    - **When** exporting stored Goals (`Quarter`, `Level`, `Team Name`, `Goal Code`, `Goal Name`, `Unit`, `Direction`, `Goal`, `Min Expected`, `Parent Goal Code`, `Actual`, `Methodology Doc URL`), modifying targets or adding new parent & child Goals, and importing via `📥 Import CSV`
    - **Then** existing built-in `TTM`/`TTE` Goals retain their `builtIn` protection, updated/new Goals persist cleanly, and `Parent Goal Code` links resolve automatically against parent team Goals (including newly created parent Goals in the same CSV batch).
  - **AC-FEAT-23.4 (Ways of Working & Stage Goals CSV Export & Governance-Validated Import):**
    - **Given** the user is on `Ways of Working & Goals` (`config_wow`) — either on the blank-slate picker or with a Default/Team target selected
    - **When** exporting stored procedures/RACI/stage goals (`Target Type`, `Level`, `Team Name`, `Stage`, `Stage Goal`, `Procedure Name`, `SOP ID`, `Doc URL`, `RACI`, `Version Name`, `Change Summary`) and uploading edits via `📥 Import CSV`
    - **Then** rows with invalid RACI (0 or >1 `A` Accountable) or numeric-only version names (e.g., `v1.0`) are blocked with row-level error badges in the live preview table, while valid rows update `state.stageGoals`, `defaultStageProcedures` / team `stageProcedures`, and log descriptive Named Versions to `state.approachVersions`.
  - **AC-FEAT-23.5 (Consistent Configure & Govern Drawer UX & End-to-End Live UI Propagation):**
    - **Given** any of the 5 sections under `Configure & Govern`
    - **When** opening `📥 Import CSV` (or `📥 Import Jira CSV`), clicking `📤 Download Current as CSV Template` or `📋 Load Current Data into Editor`, editing CSV rows, and applying the import
    - **Then** all 5 views expose `📤 Export CSV` and `📥 Import CSV`, column dropdowns auto-map exported template headers, preview counts accurately reflect `New` / `Update` / `Error`, and applying the import updates the rendered view immediately and auto-persists to `localStorage`.

---

### `CAP-04`: Cross-Cutting Platform Experience — Search, Appearance, Contextual Scoping, Navigation & Persistence

- **Issue Type:** Capability
- **Parent Key:** `BE-01`
- **Child Keys:** `FEAT-16`, `FEAT-17`, `FEAT-18`, `FEAT-19`, `FEAT-20`, `FEAT-21`, `FEAT-24`, `FEAT-25`, `FEAT-30`, `FEAT-31`
- **Named User Groups & Capability Statement:**
  Gives **All PDLC Compass Users** fast cross-application navigation, accessible visual themes, unambiguous dual-hierarchy context, responsive viewport ergonomics, and safe local state persistence—supporting every core workflow without being tied to a single business page.

#### Acceptance Criteria (`CAP-04`)
- **AC-CAP-04.1 (Global Availability Across All 15 Views):**
  - **Given** a user is on any of the 15 application views
  - **When** triggering `Ctrl/Cmd+K`, switching themes, collapsing the sidebar, or pressing `Escape` with a drawer open
  - **Then** each cross-cutting interaction operates consistently without corrupting active view state or duplicating shell DOM elements.

---

#### `FEAT-16`: Global Quick-Jump Search & Command Palette (`Ctrl/Cmd+K`)
- **Issue Type:** Feature
- **Parent Key:** `CAP-04`
- **Description:** Modal command palette accessible via `Ctrl+K` / `Cmd+K` or the sidebar `🔍 Quick Jump...` button, filtering across all 15 views, all org units (Portfolios, Journey Labs, Domains, Squads), all deliverables by key/title (e.g., `PUR-44`), and active OKRs, with full keyboard navigation (`↑`, `↓`, `Enter`, `Esc`).
- **Acceptance Criteria:**
  - **AC-FEAT-16.1 (Trigger & Non-Destructive Open/Close):**
    - **Given** the user is on any active view (e.g., `qbr`)
    - **When** clicking `🔍 Quick Jump...` in the sidebar or pressing `Ctrl+K` / `Cmd+K` and then pressing `Escape`
    - **Then** `#quickJumpBackdrop` gains and loses `.open`, `state.view` remains unchanged, and `#pageScopeBar` count remains strictly `1` (never duplicated).
  - **AC-FEAT-16.2 (Cross-Entity Search & Direct Jump):**
    - **Given** the Quick-Jump modal is open
    - **When** typing `PUR-44` and pressing `Enter` (or clicking the top result)
    - **Then** the results list contains `PUR-44`, the modal closes, and the application navigates directly to `Delivery Reviews` (`workitems`) with `PUR-44` selected and expanded in the tree.

---

#### `FEAT-17`: Appearance, Official ADS Color Alignment & Theme Switching (System / Light / Dark)
- **Issue Type:** Feature
- **Parent Key:** `CAP-04`
- **Description:** Official Atlassian Design System (ADS) Light & Dark theme engine supporting `System` (default, tracking `prefers-color-scheme`), `Light`, and `Dark` preferences persisted in `localStorage` (`pdlc-compass:theme-pref`), enforcing ADS inverse button/toast contrast, high-contrast `<select>` / `<option>` styling in both themes, and dynamic re-theming of inline SVG charts (Trend chart & QBR chart).
- **Acceptance Criteria:**
  - **AC-FEAT-17.1 (Theme Token Application & Persistence):**
    - **Given** the user clicks `🌙 Dark` and then `☀ Light` in `#themeSwitcher`
    - **When** `setThemePreference()` runs
    - **Then** `document.documentElement.getAttribute('data-theme')` updates to `'dark'` / `'light'`, `localStorage.getItem('pdlc-compass:theme-pref')` persists the choice, and SVG charts re-render with matching dark/light palettes.
  - **AC-FEAT-17.2 (System Default Alignment):**
    - **Given** no theme preference is stored in `localStorage`
    - **When** the application initializes
    - **Then** `themePreference` defaults to `'system'` and follows `window.matchMedia('(prefers-color-scheme: dark)')`.
  - **AC-FEAT-17.3 (Official ADS Token, Inverse Contrast & High-Contrast Dropdown Compliance):**
    - **Given** Light or Dark theme is active
    - **When** inspecting CSS tokens in `src/index.css`
    - **Then** `:root` and `:root[data-theme="dark"]` declare explicit `color-scheme`, high-contrast `--select-bg`/`--select-text`/`--select-option-bg`/`--select-option-text` tokens, and official ADS `--primary-btn-text` (`#ffffff` light / `#1d2125` dark) and `--toast-bg`/`--toast-text` inverse tokens.

---

#### `FEAT-18`: Contextual Dual-Hierarchy Scope Bar & Operating Model Tooltips
- **Issue Type:** Feature
- **Parent Key:** `CAP-04`
- **Description:** Automatically renders the appropriate contextual scope bar (`#pageScopeBar`) directly below each page's `.page-header`: Team/WoW hierarchy (`Portfolio › Journey Lab › Domain › Squad`), Delivery hierarchy (`Portfolio › Portfolio Epic › Business Epic › Capability › Feature`), Trends RAG-level scope bar, or Explicit Single-Team selector bar—paired with hover tooltips on every level lozenge showing Jira Issue Type, OKR focus, and Operating Model context.
- **Acceptance Criteria:**
  - **AC-FEAT-18.1 (Automatic Scope Bar Mode Switching):**
    - **Given** the user navigates between `qbr`, `trends`, `grid`, `healthcheck`, and `workitems`
    - **When** each view renders
    - **Then** `#pageScopeBar` renders directly after `.page-header`, switching deterministically to Team/WoW hierarchy on `qbr`, Trends RAG-level bar on `trends`, Single-Team (with Default) on `grid`, Single-Team (strict, no Default) on `healthcheck`, and Delivery hierarchy on `workitems`.
  - **AC-FEAT-18.2 (Operating Model Hover Tooltips):**
    - **Given** any `.lvl-tip` lozenge (`Portfolio`, `Journey Lab`, `Domain`, `Squad`, or delivery issue-type badge)
    - **When** pointer hover enters and leaves the lozenge
    - **Then** `#globalTooltip` becomes visible with the corresponding Jira Issue Type (`Portfolio Epic`, `Business Epic`, `Capability`, `Feature`) and hides cleanly on mouse leave.

---

#### `FEAT-19`: Collapsible Responsive Sidebar, Slide-Over Drawers & Keyboard Ergonomics
- **Issue Type:** Feature
- **Parent Key:** `CAP-04`
- **Description:** Collapsible navigation sidebar (`«` / `»` button + automatic narrow-rail collapse at `≤1180px` viewport width), unified slide-over detail/edit drawers (`#drawerBackdrop`) with backdrop-click and `Escape`-key dismissal, and transient confirmation toast notifications (`#toast`).
- **Acceptance Criteria:**
  - **AC-FEAT-19.1 (Sidebar Collapse/Expand & Responsive Breakpoint):**
    - **Given** a desktop viewport (`width > 1180px`)
    - **When** the user clicks `#sidebarToggleBtn` twice
    - **Then** `#appSidebar` toggles `.collapsed` (`width: 56px`) on the first click (`»`) and restores full width (`260px`, `«`) on the second click; at `≤1180px`, `.sidebar:not(.force-open)` collapses automatically via CSS `@media`.
  - **AC-FEAT-19.2 (Drawer Backdrop & `Escape` Dismissal):**
    - **Given** any slide-over drawer (SOP, Version Details, Team Actions, Org Edit, OKR Add/Edit, Deliverable Edit) is open (`#drawerBackdrop.open`)
    - **When** the user presses `Escape` or clicks the backdrop outside `.drawer`
    - **Then** `#drawerBackdrop` removes `.open` cleanly without mutating unsaved draft state.

---

#### `FEAT-20`: Local State Auto-Persistence & Demo Data Reset
- **Issue Type:** Feature
- **Parent Key:** `CAP-04`
- **Description:** Automatically persists mutable application state (org units, healthchecks, improvement actions, OKRs, results snapshots, procedure versions, and deliverables) to `localStorage` (`pdlc-compass:state-v1`) on render, safely hydrates on page load with schema-version checking, and provides a confirmed **`↺ Reset`** button in the sidebar footer to restore the pristine default dataset.
- **Acceptance Criteria:**
  - **AC-FEAT-20.1 (State Persistence Across Reloads):**
    - **Given** the user creates a new Improvement Action or saves a Healthcheck
    - **When** `render()` completes and the page is reloaded (`hydrateAppState()`)
    - **Then** `localStorage.getItem('pdlc-compass:state-v1')` contains schema `v: 1` with the newly created record, and the hydrated `state` retains that record after reload.
  - **AC-FEAT-20.2 (Pristine Demo Data Reset & Corrupt Storage Resilience):**
    - **Given** the user has modified demo data and clicks `↺ Reset` (confirming the dialog)
    - **When** `resetDemoData()` executes
    - **Then** `localStorage.removeItem('pdlc-compass:state-v1')` runs, all persisted collections match `DEFAULT_DEMO_SNAPSHOT` byte-for-byte, and if `localStorage` contains malformed JSON or mismatched schema version on load, `hydrateAppState()` fails safely without crashing startup.

---

#### `FEAT-21`: 3-Pillar Metric Visual System (`WoW` · `Delivery` · `Goals`)
- **Issue Type:** Feature
- **Parent Key:** `CAP-04`
- **Description:** Unmistakable visual disambiguation system using official Atlassian Design System (ADS) Accent Tokens — **ADS Purple (`P`)** for `🧭 WoW`, **ADS Teal (`T`)** for `📦 Delivery`, and **ADS Magenta (`M`)** for `🎯 Goals` — with concise high-contrast solid saturated pills (`#ffffff` text, without the word `Metric`) and rich `200`/`1000` tints so users never confuse Ways of Working, Delivery, and Goals metrics (or mistake them for RAG Green/Amber/Red lozenges).
- **Acceptance Criteria:**
  - **AC-FEAT-21.1 (Sidebar Pillar Indicators & Persistent Metric Pillars Key):**
    - **Given** the application shell is rendered
    - **When** inspecting the left navigation sidebar
    - **Then** metric-bearing views display matching `.pillar-dot-wow`, `.pillar-dot-delivery`, or `.pillar-dot-goals` indicators and the sidebar footer renders the `.sidebar-metric-key` legend explaining `WoW`, `Delivery`, and `Goals`.
  - **AC-FEAT-21.2 (Concise Pillar Pills Without "Metric", Multi-Pillar Legend Strips & Section Accents):**
    - **Given** the user navigates across single-pillar views (`Ways of Working Healthcheck`, `Delivery Healthcheck`, `Goals Healthcheck`, `Quarterly Goals & Alignment`) and multi-pillar views (`Quarterly Business Review`, `Delivery Rollup`, `Ways of Working Improvement`, `Delivery Reviews`)
    - **When** each view renders
    - **Then** every `.metric-pill` renders concise pillar labels (`🧭 WoW`, `📦 Delivery`, or `🎯 Goals`, never containing the word `Metric`), multi-pillar views render a `.metric-legend-bar` key explaining all pillars on screen, and QBR KPI cards and Sections 01/02/03 carry matching `.metric-goals` / `.metric-delivery` / `.metric-wow` top/left borders.
  - **AC-FEAT-21.3 (Grouped Table Headers, Chart Key & QBR Presentation Slide Consistency):**
    - **Given** the user views `Delivery Rollup`, `Delivery Reviews`, `Ways of Working Improvement`, or generates the 6-slide QBR presentation HTML
    - **When** inspecting the tables, chart key, and slides
    - **Then** `Delivery Rollup` and `Delivery Reviews` display 2-row grouped table headers (`.th-group-wow`, `.th-group-delivery`, `.th-group-goals`), the `Ways of Working Improvement` Chart Key tags each legend group with its pillar pill, and QBR Slides 1–5 display matching solid `.mpill-wow`, `.mpill-delivery`, and `.mpill-goals` badges (`🧭 WoW`, `📦 Delivery`, `🎯 Goals`).
  - **AC-FEAT-21.4 (Fixed Leading Pillar Pill Before Title & Non-Breaking KPI Metric/Badge Pairs):**
    - **Given** the user views KPI cards and section headers across `Quarterly Business Review`, `Ways of Working Improvement`, `Goals Healthcheck`, and `Deliverables & Jira Import`
    - **When** inspecting `.kpi-card-head` headers, QBR section kickers, and `.kpi-card .kpi-value` elements
    - **Then** every `.kpi-card-head` and QBR section header renders `.metric-pill` as its first child before the title (maintaining a fixed leading position), every `(metric value + descriptor badge)` pair is wrapped inside a non-breaking `.kpi-pair` container (`white-space: nowrap`), and no `.kpi-card .kpi-value .badge` embeds the numeric metric value inside the badge text.

---

#### `FEAT-24`: Active User Display, Roster User Switcher & Team Auto-Filtering
- **Issue Type:** Feature
- **Parent Key:** `CAP-04`
- **Description:** Displays who is currently logged in within the persistent sidebar shell (`Administrator` by default on startup), opens a searchable User Switcher modal populated dynamically from the organization's User Roster (`blueprintAssignments` and filled `nonBlueprintRoles` across Portfolios, Journey Labs, Domains, and Squads) plus a non-roster **`Administrator`** account, and automatically filters all screens (Team/WoW views, Delivery views, and Single-Team views) to the logged-in roster user's team on selection and view navigation—while allowing manual Scope Bar exploration with a 1-click **`👤 My Team`** reset.
- **Acceptance Criteria:**
  - **AC-FEAT-24.1 (Default Administrator Session & Non-Roster Isolation):**
    - **Given** the application loads with a clean state
    - **When** inspecting the logged-in user display (`current-user-btn`), `Role Blueprint & Roster` (`som`), and exported Roster CSV
    - **Then** the active user displays **`Administrator`** (`All Teams · Unrestricted`), no views are auto-filtered (`All Portfolios`), and `Administrator` never appears in any team's Role Blueprint & Roster or exported Roster CSV.
  - **AC-FEAT-24.2 (Dynamic Roster User Switcher Filtering Placeholders):**
    - **Given** the user clicks the logged-in user button (`current-user-btn`)
    - **When** the `Switch Active User` dialog opens
    - **Then** it lists **`Administrator`** at the top followed by all named roster members across `Portfolios`, `Journey Labs`, `Domains`, and `Squads` (including filled non-blueprint role holders), excludes non-person placeholders (`Vacant`, `N/A`, `TBD`, `4 Engineers`, `3 Engineers`), and filters results live via the search input.
  - **AC-FEAT-24.3 (Automatic Team Filtering Across All Screens on Login & Navigation):**
    - **Given** the user selects a Roster User (e.g., `Priya Patel` — `Product Manager`, `Checkout Squad`) in the User Switcher
    - **When** navigating across Team/WoW views (`QBR`, `Delivery Rollup`, `Quarterly Goals & Alignment`, `Organization Structure`), Delivery views (`Delivery Reviews`, `Deliverables & Jira Import`), and Single-Team views (`Ways of Working`, `Playbooks`, `Ways of Working Healthcheck`, `Ways of Working & Goals`)
    - **Then** `state.scope` auto-filters to that user's org lineage (`pf_consumer › lab_purchase › dom_payments › sq_checkout`), Delivery views auto-filter to deliverables owned by that user's team/subtree (plus ancestor hierarchy), and Single-Team views auto-select that user's team (and role in Playbooks).
  - **AC-FEAT-24.4 (Manual Scope Exploration, 1-Click `My Team` Reset & Switch Back to Administrator):**
    - **Given** a Roster User is logged in and auto-filtered to their team
    - **When** manually clicking `Display All` in the Scope Bar, then clicking `👤 My Team`, and finally switching back to `Administrator`
    - **Then** `Display All` allows unrestricted temporary exploration, `👤 My Team` restores the user's team filter in one click, and switching to `Administrator` clears auto-filtering across all views and restores blank-slate write gates on `Ways of Working Healthcheck` and `Ways of Working & Goals`.
  - **AC-FEAT-24.5 (Session Persistence & Graceful Fallback on Roster Deletion):**
    - **Given** a Roster User is selected and persisted to `localStorage`
    - **When** the application remounts or the user's team/role is deleted from the org structure
    - **Then** remounting restores the logged-in Roster User automatically, and if their team/role no longer exists, the session safely falls back to `Administrator`.

---

#### `FEAT-25`: Dynamic Quarter Calculation (Current Quarter, Historical Results Window & Forward Planning Horizon)
- **Issue Type:** Feature
- **Parent Key:** `CAP-04`
- **Description:** Dynamically computes the active calendar quarter (`getCurrentQuarter(refDate)`), the 6-quarter forward planning horizon (`buildPlanningQuarters(5, refDate)` → `QUARTERS`, covering `Current` through `+5Q`), and the 4-quarter historical results window (`buildResultsQuarters(3, refDate)` → `RESULTS_QUARTERS`, covering `-3Q` through `Current`) directly from the current date instead of static quarter definitions—automatically aligning `activeQuarter`, `resultsQuarter`, `qbrQuarter`, quarter selector labels (`(Current)`, `(-3Q)`..`(-1Q)`, `(+1Q)`..`(+5Q)`), and seed KPI/deliverable references across year boundaries.
- **Acceptance Criteria:**
  - **AC-FEAT-25.1 (Dynamic Current Quarter, 6-Quarter Planning Horizon & 4-Quarter Results Window):**
    - **Given** any reference date `refDate` (defaulting to `new Date()`) across `Q1`, `Q2`, `Q3`, or `Q4` of any year
    - **When** `getCurrentQuarter(refDate)`, `buildPlanningQuarters(5, refDate)`, and `buildResultsQuarters(3, refDate)` execute
    - **Then** `getCurrentQuarter(refDate)` returns `Q<1..4> <YYYY>` matching `Math.floor(refDate.getMonth() / 3) + 1`, `buildPlanningQuarters(5, refDate)` returns 6 consecutive quarters starting at the current quarter (`[Current, +1Q, +2Q, +3Q, +4Q, +5Q]`) rolling cleanly across year boundaries, and `buildResultsQuarters(3, refDate)` returns 4 consecutive quarters ending at the current quarter (`[-3Q, -2Q, -1Q, Current]`) rolling cleanly across year boundaries.
  - **AC-FEAT-25.2 (Default State & Seed Data Alignment with Dynamic Current Quarter):**
    - **Given** `createInitialState(refDate)` initializes the application state
    - **When** inspecting `state.activeQuarter`, `state.resultsQuarter`, `state.qbrQuarter`, `state.quarterlyKpis`, and deliverable KPI references
    - **Then** `state.activeQuarter`, `state.resultsQuarter`, and `state.qbrQuarter` all default to `getCurrentQuarter(refDate)`, `QUARTERS[0]` equals `RESULTS_QUARTERS[RESULTS_QUARTERS.length - 1]`, and historical/current KPI records and deliverable `primaryKpiId`/`secondaryKpiIds` align dynamically with the calculated quarter window.
  - **AC-FEAT-25.3 (Consistent Relative Quarter Offsets Across QBR, Goals Healthcheck & Quarterly Goals):**
    - **Given** the user views `Quarterly Business Review` (`qbr`), `Goals Healthcheck` (`results_healthcheck`), and `Quarterly Goals & Alignment` (`kpis`)
    - **When** inspecting the quarter selector `<select>` options on each view
    - **Then** `QBR` and `Goals Healthcheck` list the 4 dynamic `RESULTS_QUARTERS` labeled `(-3Q)`, `(-2Q)`, `(-1Q)`, and `(Current)`, while `Quarterly Goals & Alignment` lists the 6 dynamic `QUARTERS` labeled `(Current)` through `(+5Q)`.

---

#### `FEAT-30`: Usability & Accessibility Hardening (P0/P1 Audit Remediation)
- **Issue Type:** Feature
- **Parent Key:** `CAP-04`
- **Description:** Remediates the P0 and P1 usability and accessibility findings across the application: exposes the missing `Outcome Rating` selector and explicit `Duration (days)` labels in **Delivery Healthcheck**, adds auto-dismiss (4.5s) and a manual `✕` close button to toast notifications, enables `.force-open` sidebar expansion + icon tooltips below `1180px`, adds sticky bottom save bars (`.sticky-save-bar`) to long Healthcheck forms, adds responsive CSS breakpoints (`≤1100px` / `≤768px`), adds global `:focus-visible` outlines and `ArrowUp`/`ArrowDown`/`Enter`/`Escape` keyboard navigation in **Quick Jump**, and upgrades collapsible team cards and inline numeric inputs to semantic `<button aria-expanded>` and `aria-label` controls.
- **Acceptance Criteria:**
  - **AC-FEAT-30.1 (Delivery Healthcheck Outcome Rating, Stage Duration Labels & Sticky Save Bar):**
    - **Given** a deliverable is opened in `Delivery Healthcheck` (`run_review`)
    - **When** inspecting the runner form
    - **Then** an `#wiOutcomeRating` selector (`Exceeded Target`, `Met Outcome`, `On Track`, `Partially Met`, `Missed Outcome`) updates and persists `outcomeRating`, all 7 stage duration inputs display explicit `Duration (days):` labels, and a `.sticky-save-bar` provides bottom-of-page saving.
  - **AC-FEAT-30.2 (Auto-Dismissing & Manually Dismissible Toasts + Narrow-Viewport Sidebar):**
    - **Given** an action triggers a toast notification or the user toggles the sidebar
    - **When** clicking `Dismiss notification` (`✕`) on the toast or toggling `#sidebarToggleBtn`
    - **Then** the toast closes immediately (and auto-dismisses after 4.5s), and the sidebar toggles both `.collapsed` and `.force-open` with `title` tooltips and `aria-current="page"` on navigation buttons.
  - **AC-FEAT-30.3 (Keyboard Navigation, Focus Visibility & Semantic Controls):**
    - **Given** the user opens `Quick Jump` (`⌘K`) or inspects `Goals Healthcheck` / `Quarterly Goals & Alignment`
    - **When** navigating results with `ArrowDown`/`ArrowUp`/`Enter` or toggling collapsible team cards
    - **Then** `Quick Jump` selects and navigates without mouse input, all buttons/links show `:focus-visible` rings, collapsible team cards use semantic `<button aria-expanded>`, and inline numeric inputs include `aria-label` attributes.

---

#### `FEAT-31`: Atlassian Design System (ADS) Elevation, Spacing, Typography & Interaction Alignment
- **Issue Type:** Feature
- **Parent Key:** `CAP-04`
- **Description:** Completes the end-to-end Atlassian Design System (ADS) design review and aligns spacing, elevation shadows, typography, navigation indicators, button interaction states, and table scanability across Light and Dark themes.
- **Acceptance Criteria:**
  - **AC-FEAT-31.1 (ADS 4px/8px Spacing Grid, Elevation Shadows & Typography):**
    - **Given** `src/index.css` and `mockup/pdlc-compass-mockup.html` are loaded in Light or Dark mode
    - **When** inspecting surface tokens, cards, drawers, modals, and headings
    - **Then** official ADS `--space-*`, `--shadow-raised`, and `--shadow-overlay` tokens are applied consistently, headings follow ADS scale (`24px` page title, `16px` card title), and numeric tables/KPIs use `tabular-nums`.
  - **AC-FEAT-31.2 (ADS Interactive States — Sidebar Accent, Button Variants & Table Row Hover):**
    - **Given** a user interacts with navigation items, buttons, and data tables
    - **When** hovering, activating, or disabling `.btn` variants, viewing the active sidebar item, or scanning `.data-table` rows
    - **Then** `.nav-btn.active::before` renders the 3px ADS Brand Blue indicator bar, all button variants (`primary`, `secondary`, `ghost`, `danger`) provide distinct `:hover`/`:active`/`:disabled` states, and `.data-table tbody tr:hover` highlights rows using theme-aware `--surface-hovered`.

---

## 4. Roadmap ToDos (Planned Future Backlog)

- **`TODO-RBAC` — Role-Based Access Control (RBAC):** Enforce granular view, edit, and approval permissions based on the active logged-in user's roster role and `Administrator` privileges (e.g., restricting `Configure & Govern` configuration writes, Default Role Blueprint modifications, and `PMO → COO` Deviation approvals to authorized governance roles or `Administrator`, while scoping team contributors to their own team's `Inspect & Adapt` workflows).
- **`TODO-HELP` — Inline Help Documentation:** Provide contextual in-app help documentation, interactive metric/formula popovers, PDLC stage guidance, and a slide-over Help reference panel for every workspace view.
- **`TODO-ROLE-NAV` — Dynamic Highlighting of Pages for Current User's Role:** Dynamically highlight and badge sidebar pages and recommended actions that best support the currently logged-in user's role (e.g., highlighting `Playbooks`, `Delivery Healthcheck`, and `Quarterly Goals` for a Product Manager, or `Role Blueprint & Roster › Deviation Queue` and `QBR` for a Portfolio Agile PMO Lead).
- **`TODO-SECURITY` — Security Review:** Perform a security review covering RFC-4180 CSV & JSON payload sanitization, HTML escaping in exported QBR presentation decks, safe external URL handling (`https://` allowlisting for `docUrl`), and automated dependency auditing.
- **`TODO-A11Y` — Accessibility Review:** Perform a full WCAG 2.1 AA/AAA accessibility review covering keyboard focus traps in modals/drawers, ARIA semantics on interactive SVG charts and tables, and screen-reader announcements.
