# PDLC Compass — Implementation Plan (Final Architecture)

## Goal Description

Build **PDLC Compass**, a client-side web application (**React + Vite + TypeScript + Tailwind CSS**, browser `localStorage`, **JSON import/export**, and **Jira CSV import**) for Product Development teams, leaders, and Agile coaches to define, audit, measure, and continuously improve delivery across the **7 PDLC stages**:

`INTAKE` → `BACKLOG` → `IDEATE` → `READY` → `IN PROGRESS` → `DONE` → `RELEASED`

The application organizes delivery around **two complementary hierarchies**—a **Team & Ways of Working hierarchy** (`Portfolios › Journey Labs › Domains › Squads`) and a **Delivery ownership hierarchy** (`Portfolio › Portfolio Epic › Business Epic › Capability › Feature`)—structured cleanly across **Review & Insights**, **Inspect & Adapt**, and **Configure & Govern** workspaces, with a unified **3-Pillar Metric Visual System** (`🧭 WoW Metric` · `📦 Delivery Metric` · `🎯 Goals Metric`) so leaders never confuse process health, delivery flow, and goal attainment.

> [!NOTE]
> **Terminology Standard**
> - All user-facing references to OKRs and Results use **Goals** (e.g., *Quarterly Goals & Alignment*, *Goals Healthcheck*, *Primary Goal / Secondary Goals*, *Goal Alignment Cascade*).
> - All user-facing delivery completion states use **Delivered / Undelivered** (e.g., *Delivered On Time*, *Delivered Late*, *Due · Undelivered*, *Delivered Items*), while preserving Jira's underlying **`Resolution Date`** field name for clarity and CSV mapping accuracy.

---

### Core Capabilities

0. **Standard Operating Model (SOM), Multi-Level Teams, Jira Mapping & Quarterly Goals (`Portfolios › Journey Labs › Domains › Squads`)**
   - **Contextual `Selected Scope` Bar (Placed Under Page Title & Description)**: Uses `Portfolio › Journey Lab › Domain › Squad` on Team & Ways of Working screens and `Portfolio › Portfolio Epic › Business Epic › Capability › Feature` on Delivery screens (each offering `All` options + `Display All`).
   - **Clean Level Labels with Contextual Hover Tooltips (No Inline Jira Chip Clutter)**: Every `Portfolio`, `Journey Lab`, `Domain`, and `Squad` badge displays a rich hover tooltip revealing its **Jira Issue Type** (`Portfolio Epic`, `Business Epic`, `Capability`, `Feature`), **guiding focus**, **Goal role**, and **Standard Operating Model blueprint & PMO→COO governance context**.
   - **Standard Operating Model — Configurable Role Blueprints & Deviation Governance (`PMO → COO`)**:
     - Each of the 4 levels (`Portfolio`, `Journey Lab`, `Domain`, `Squad`) has a **configurable Default Role Blueprint** persisted in `state.blueprintRoles` (with **Agile PMO Lead** explicitly part of the Portfolio-level blueprint).
     - Governors manage default roles per level directly in **Role Blueprint & Roster › `📐 Default Blueprints`** (add new blueprint roles, edit role names/short labels inline, remove non-PMO roles with a 1-role minimum guard, or reset a level back to factory defaults)—propagating immediately to every team's **Team Roster**, **Ways of Working RACI Grid**, **Playbooks**, and **QBR Section 03 Blueprint Fill Rate**.
     - Teams capture **who fills each blueprint role** (with Filled/Vacant visibility) in **`🏛️ Team Roster`**.
     - Teams can add **Non-Blueprint Roles** as deviations from the Standard Operating Model; deviations automatically route to the parent **Portfolio PMO** for review and **escalation to the COO** for final approval (`Pending PMO Review` → `Escalated to COO` → `Approved (COO)` / `Rejected`) in **`⚖️ Deviation Queue`**.
   - **Configurable High-Level Stage Goals**: Every `(Level × Stage)` pair (`4 Levels × 7 Stages = 28 goals`) has an editable high-level stage goal description surfaced on the RACI Grid, Onboarding Playbooks, and Healthchecks.
   - **Dedicated Organization Structure Configurator (Full CRUD + Cascading Delete)**:
     - Driven directly by the global `Selected Scope` bar (`Display All` shows the full 4-column org; selecting a parent scopes child columns strictly to that parent).
     - Supports creating, editing, re-parenting, and **deleting teams (`deleteOrgUnit`)** at any level with a confirmation warning and cascading cleanup of descendant teams, owned deliverables, healthchecks, quarterly goals, role rosters, and blueprint deviations—while guarding against deleting the last remaining Portfolio.
   - **Quarterly Goals & Alignment Manager (Set Against Every Org Level + Parent Goal Mapping)**:
     - Quarter selector dynamically supports the **current quarter and up to 5 quarters in advance** (6 planning quarters total, e.g., `Q4 2026 (Current)` through `Q1 2028 (+5Q)`) and lives contextually inside the Quarterly Goals screen.
     - Portfolios & Journey Labs always include required built-in **TTM** and **TTE** Goals (protected from accidental deletion), and **every level** (`Portfolio`, `Journey Lab`, `Domain`, `Squad`) defines its own quarterly Goals—each with a **Quarterly Goal (aspirational target)**, **Minimum Expected Value**, direction, unit, optional methodology doc URL, and actual value.
     - Non-built-in Goals can be **deleted (`deleteKpiItem`)** with automatic cleanup of dangling child `parentKpiRef` links and deliverable `primaryKpiId` / `secondaryKpiIds` references.
     - Child-level Goals can be **mapped back to Parent Level Goals** (both when creating a Goal and inline in the table), with parent Goals displaying live **aligned child Goal counts** and an **Orphan Goals** filter for vertical strategic traceability.
     - Deliverables owned by a team in the org structure select their Primary & Secondary Goals **strictly from the Goals defined on that owning team**.
     - Active quarterly TTM/TTE thresholds drive 3-tier attainment badges (*Goal Met / Exceeded* / *Minimum Met* / *Below Minimum*) and Trend Chart reference lines across the application, with QBR and Goals Healthcheck summaries reporting exact counts across those three buckets.
   - **Hierarchical Delivery Rollup Dashboard (Collapsed by Default)**: Starts collapsed at the top **Portfolio** level (never auto-expanded to Squads) so users expand down level-by-level on demand (`▶` per row, plus `Expand All` / `Collapse All`).

1. **Ways of Working (Document, Onboard & Audit)**
   - **Decluttered RACI Role × Stage Grid** (`7 Stages` × `Team Roles`):
     - Each stage column header surfaces the active **Named Procedure / Approach** (`Standard` or `Self-Defined`), its **External Documentation Link**, and its linked in-app **SOP Document**.
     - Each `Role × Stage` square displays a crisp **RACI badge (`A`, `R`, `C`, `I`, or `—`)** plus a short 1-line responsibility note.
     - **Single-Accountable Enforcement**: Strictly enforces **exactly one Accountable (`A`) role per `(Stage, Procedure)`** (assigning `A` to a new role automatically demotes the previous `A` to `R` and blocks saving if `A` count ≠ 1).
   - **Named Approach Versioning (Never Numbered)**: Every time an approach is updated, a new **named version** (e.g., `"Discovery Trio Rollout"`, `"Thin-Slicing Reset"`) is recorded with effective date, author, and change summary—providing a full **Ways of Working History** and feeding key-date markers directly onto the longitudinal trend chart.
   - **Role-Filtered Playbooks View**: Walkthrough for new team members showing their exact responsibilities, active approaches, and linked SOP checklists across all 7 stages (exportable as Markdown).
   - **Stage Success Metrics & Quality Measures Registry**: Define standard success metrics per stage—including built-in **Time to Elaborate (TTE)** (`IDEATE`) and **Time to Market (TTM)** (`IDEATE + READY + IN PROGRESS`)—and weighted **Quality Measures** with High vs. Low quality criteria.

2. **Quality Healthchecks, Flow Trends & Community of Practice (RAG Scoring & Benchmarking)**
   - **Level-Specific Standard + Custom RAG Healthchecks**:
     - Each `(Level × Stage)` includes **3–4 Standard Healthcheck Checks** tailored to Portfolio, Journey Lab, Domain, or Squad teams. **Only Standard Checks** are included in the RAG % Trend Charts, Delivery Rollup, QBR Section 03, and Community of Practice comparisons so metrics remain comparable.
     - Teams at any level can also add **unique Custom Self-Improvement Checks** to any stage (clearly badged as *Custom · Self-Improvement Only — Excluded from Charts*) so teams can track internal improvement habits safely without skewing org charts.
   - **Direct RAG Distribution Model (No Weighted Scoring)**: Calculates Green, Amber, and Red counts directly from standard check ratings with largest-remainder percentage rounding (`greenPct + amberPct + redPct = 100%`).
   - **Longitudinal Improvement Trend Chart (Flagship Visualization)**:
     - Plots the **percentage of Green vs. Amber vs. Red (100% stacked RAG distribution)** with a green top stroke across recorded healthchecks over time so upward improvement is unmistakable.
     - **Overlays `TTM` (Blue) and `TTE` (Teal) actual lines** plus color-matched dashed **Goal** and **Min Expected** reference lines and value labels on a synchronized secondary right Y-axis (Days).
     - **Overlays Staggered Clickable Key Date Markers** for every **Named WoW Version** change (purple pills with vertical dashed lines) and every **Delivered Item** (green on-time / red late pills by Jira `Resolution Date` vs. `Due Date`, with vertical stems and bottom dots linking directly to that item's Delivery Review).
     - Includes a **4-column Chart Key** directly inside the chart card and consistent ADS RAG `%` lozenges along the X-axis.
   - **Community of Practice (Peer Benchmarking)**: Compare multiple teams side-by-side by stage RAG health, TTE/TTM, and active approaches—automatically surfacing:
     - **Approved Approaches to Try**: Where a peer team scores **Green** using an **Approved** approach you haven't adopted yet.
     - **Apply Existing Approach More Successfully**: Where another team uses the **same** approach/SOP as you but achieves **Green** while you are **Amber/Red**, identifying peers to learn from.

3. **Delivery Reviews, Delivery Healthcheck & Jira CSV Import (`Portfolio › Portfolio Epic › Business Epic › Capability › Feature`)**
   - Strictly separates **Delivery** views (`Portfolio › Portfolio Epic › Business Epic › Capability › Feature`) from **Team & Ways of Working** views (`Portfolio › Journey Lab › Domain › Squad`):
     - Root rows are **Portfolios** (collapsed by default), expanding into owned **Portfolio Epics** (1-N), which expand into owned **Business Epics** (1-N), which expand into owned **Capabilities** (1-N), which expand into owned **Features** (1-N).
     - Uses a dedicated **Delivery Scope** bar (`Portfolio › Portfolio Epic › Business Epic › Capability › Feature` + `Display All`) positioned directly underneath the page Title & Description on Delivery screens.
   - **Full Work Item CRUD & Dedicated Admin Page (`Configure & Govern › Deliverables & Jira Import`)**:
     - Creating (`+ New Deliverable`), Editing (`✎`), Deleting (`🗑️` / `deleteWorkItem`), and bulk-importing Jira CSVs live in the dedicated **`Configure & Govern › Deliverables & Jira Import`** (`config_deliverables`) administration screen—keeping **`Review & Insights › Delivery Reviews`** strictly read-first and uncluttered.
     - Deleting a parent deliverable promotes its direct children to top-level (`parentWorkItemId = null`) rather than silently cascading deletion.
   - **Jira CSV Import with Interactive Column Mapping (`src/domain/jiraCsvImport.ts`)**:
     - RFC-4180 compliant CSV parser handling quoted multiline cells, escaped quotes, and UTF-8 BOMs.
     - Slide-over **Import Jira CSV** drawer supporting file upload, paste, or **1-click Sample Jira CSV**, auto-mapping standard Jira column headers (`Issue Key`, `Summary`, `Issue Type`, `Status`, `Owning Team`, `Parent Key`, `Target Start`, `Target End`, `Due Date`, `Resolution Date` / `Resolved`, plus optional `IDEATE`/`READY`/`IN PROGRESS` durations).
     - Live parsed preview table with row-level validation warnings, **Upsert by Reference Key** vs. **Append New** import modes, and automatic 2-pass **1-N Parent Key hierarchy linking** (`Portfolio Epic › Business Epic › Capability › Feature`).
   - Captures **Deliverable Stage Status** (`INTAKE` → `RELEASED`), **Target Start**, **Target End**, **Due Date**, and Jira **`Resolution Date`** (with live schedule variance lozenges: *Delivered On Time* / *Past Target* / *Delivered Late* / *In Flight*), plus **Owning Team** (from the org structure) and **1 Primary Goal + multiple Secondary Goals** restricted strictly to the Goals owned by that deliverable's owning team.
   - **Stage-Gated Delivery Healthcheck Runner**: Accounts for in-flight deliverables that are not yet completed—setting the deliverable's **Current Stage Status** makes only checks and duration fields **up to and including that status editable**, while all remaining future stages remain **visible in read-only locked preview** (`🔒 Upcoming · Locked`). Also captures **Outcome Rating**, **Measured Delivery Outcome**, **Lessons Learnt**, and **Recommended Approach Update**.

4. **Executive Quarterly Business Review (QBR) & Full-Screen Presentation (`src/views/QbrView.tsx`, `src/domain/qbrEngine.ts`)**
   - **Section 01 — Quarterly Goals Attainment (6-Quarter Trajectory)**:
     - Stacked bar chart (`QbrOkrChart.tsx`) showing 3 historical quarters, the shaded **Current Quarter**, and a **2-Quarter Projection** (`pad.top = 56`, `H = 315`), with dedicated non-overlapping `CURRENT` and `2-QUARTER PROJECTION` top header pills placed clearly above `N Goals` totals, paired with matching `.qbr-col-current` and `.qbr-col-proj` scorecard columns.
   - **Section 02 — Business Epics Delivery**:
     - Side-by-side / sequential executive breakdown of (1) **Delivered in Quarter** (`Resolution Date` in quarter) and (2) **Due in Quarter — Undelivered** (`Due Date` in quarter with no `Resolution Date`), both grouped cleanly by `Portfolio › Portfolio Epic`.
   - **Section 03 — Ways of Working Health**:
     - Aggregated strictly from **Journey Lab-level Ways of Working Healthchecks** per Portfolio (direct Green / Amber / Red standard check counts & percentages + 7-stage breakdown).
   - **Executive Visual Tidy-Up**:
     - Removes clutter from both the QBR screen and all 6 presentation slides: no Methodology Docs links, no Goal short codes, and no Jira reference IDs (`PF-12`, `PUR-44`, etc.) on the QBR screen or slides.
   - **True Full-Screen 6-Slide Presentation**:
     - **Present Full-Screen** generates a self-contained 6-slide 16:9 HTML presentation deck via `buildQbrPresentationHtml` and launches it in a dedicated full-screen browser tab via Blob URL (`window.open(..., '_blank')`), with an automatic `100vw × 100vh` full-viewport modal fallback if pop-ups are blocked. Supports keyboard navigation (`←`/`→`/`Space`), native Fullscreen (`F`), Light/Dark toggle, and Print/PDF export.

---

## 3-Pillar Metric Visual System & Official Atlassian Design System (ADS) Color Alignment

> [!NOTE]
> **100% Atlassian Design System (ADS) Compliant**: All UI colors across Light and Dark themes—including surfaces, borders, text, buttons, toasts, RAG lozenges, charts, and the 3-Pillar Metric Visual System—use verbatim official ADS color tokens with WCAG AA/AAA contrast ratios.

To prevent users from accidentally misreading a **Ways of Working** metric as a **Delivery** or **Goals** metric—without clashing with RAG **Green / Amber / Red** or Interactive **Brand Blue (`#0C66E4` / `#579DFF`)**—every metric, view, chart, and table column belongs to one of **three official ADS Accent Pillars** using **solid saturated pills (`#FFFFFF` text)** paired with **rich `200`/`1000` tints** (zero washed-out pastels):

| Metric Pillar | Badge & Icon | Official ADS Light Tokens | Official ADS Dark Tokens | What It Represents |
|---|---|---|---|---|
| **WoW Metric** | `🧭 WoW Metric` | **ADS Purple (`P`)**: Pill `P800 #5E4DB2` / `#FFFFFF` (6.9:1) · Accent `P700 #6E5DC6` · Tint `P200 #DFD8FD` · Text `P1000 #352C63` (9.3:1) | Pill `P700 #6E5DC6` / `#FFFFFF` (5.4:1) · Accent `P400 #9F8FEF` · Border `P300 #B8ACF6` · Tint `P1000 #352C63` · Text `P200 #DFD8FD` | Stage Quality RAG checks, SOP/RACI maturity, Named WoW Versions, Peer Benchmarking |
| **Delivery Metric** | `📦 Delivery Metric` | **ADS Teal (`T`)**: Pill `T800 #206A83` / `#FFFFFF` (6.0:1) · Accent `T700 #227D9B` · Tint `T200 #C6EDFB` · Text `T1000 #164555` (8.7:1) | Pill `T800 #206A83` / `#FFFFFF` (6.0:1) · Accent `T400 #6CC3E0` · Tint `T1000 #164555` · Text `T200 #C6EDFB` | Deliverables (`Portfolio Epic › Business Epic › Capability › Feature`), TTM/TTE flow durations, Delivery schedule (`Delivered On Time` / `Late`), Outcomes & Lessons |
| **Goals Metric** | `🎯 Goals Metric` | **ADS Magenta (`M`)**: Pill `M700 #AE4787` / `#FFFFFF` (5.5:1) · Accent `M700 #AE4787` · Border `M600 #CD519D` · Tint `M200 #FDD0EC` · Text `M1000 #50253F` (9.8:1) | Pill `M700 #AE4787` / `#FFFFFF` (5.5:1) · Accent `M400 #E774BB` · Border `M300 #F797D2` · Tint `M1000 #50253F` · Text `M200 #FDD0EC` | Quarterly Goal targets & actuals (`Goal Met / Exceeded`, `Minimum Met`, `Below Minimum`), Parent Alignment Tree, Orphan Goals |

### Visual Signifiers Across the Application
1. **Sidebar Navigation**: Each navigation item displays a subtle 8px colored dot matching its primary pillar (or multi-pillar dots on combined views like QBR and Delivery Rollup), paired with a persistent **Metric Pillars** legend card in the sidebar footer.
2. **Page Header Badges & Multi-Pillar Legend Strips**:
   - Single-pillar views display their pillar pill (`🧭 WoW Metric`, `📦 Delivery Metric`, or `🎯 Goals Metric`) directly above the page title.
   - Multi-pillar views (**Quarterly Business Review**, **Delivery Rollup**, **Ways of Working Improvement**, **Delivery Reviews**) display a compact **Metric Pillar Legend Strip** at the top of the page explaining each pillar represented on that screen.
3. **KPI Cards & Section Cards**:
   - Top summary KPI cards receive a 3px top accent border (`metric-kpi-wow`, `metric-kpi-delivery`, `metric-kpi-goals`) plus an inline pillar pill in the card header.
   - Major report sections (e.g., QBR Sections 01, 02, 03) receive a matching 4px left accent border (`metric-section-goals`, `metric-section-delivery`, `metric-section-wow`).
4. **Grouped 2-Row Table Headers**:
   - On **Delivery Rollup** and **Delivery Reviews**, multi-pillar tables use a top group header row (`🧭 WoW Metrics` | `📦 Delivery Metrics` | `🎯 Goals Metrics`) visually banding columns so users can tell at a glance which pillar each column measures.
5. **Charts & QBR Slides**:
   - The **Ways of Working Improvement** Chart Key tags each of the 4 legend groups with its pillar pill (`🧭 WoW` for RAG & Versions; `📦 Delivery` for TTM/TTE & Delivered Items).
   - Slides 1–5 of the QBR presentation include pillar pills in slide headers and headline cards.

---

## Light & Dark Theme, ADS Color Audit & Form Control Polish

- Styled strictly using **Atlassian Design System (ADS)** Light & Dark tokens (`#FFFFFF`/`#F7F8F9`/`#172B4D`/`#0C66E4` in Light mode; `#1D2125`/`#161A1D`/`#22272B`/`#DEE4EA`/`#579DFF` in Dark mode).
- **ADS Inverse Contrast Compliance**:
  - Primary buttons (`.btn-primary`) use `--primary-btn-text: #FFFFFF` on `#0C66E4` in Light mode (5.5:1) and `--primary-btn-text: #1D2125` on `#579DFF` in Dark mode (7.1:1 AAA) per ADS `color.text.inverse`.
  - Toast notifications use `--toast-bg: #172B4D` / `#FFFFFF` in Light mode and `--toast-bg: #DEE4EA` / `#1D2125` in Dark mode.
  - Brand emblem uses modern ADS Brand Blue gradient (`#0C66E4 → #1D7AFC`); chart fills use ADS Green `#22A06B`/`#1F845A`, ADS Yellow `#E2B203`/`#CF9F02`, and ADS Red `#E2483D`/`#C9372C`; dark subtle accent surfaces use official ADS `1000` tokens (`#352C63` Purple, `#164555` Teal, `#50253F` Magenta, `#1C2B41` Blue).
- **`System` | `Light` | `Dark`** theme switcher in the sidebar footer defaults to browser/OS `prefers-color-scheme`, listens for live OS theme changes, and persists user overrides in `localStorage`.
- **High-Contrast Dropdown Styling (`src/index.css`)**:
  - Explicit `color-scheme: light` (`:root`) and `color-scheme: dark` (`[data-theme="dark"]`).
  - Dedicated `--select-bg`, `--select-text`, `--select-border`, `--select-option-bg`, `--select-option-text` CSS variables and explicit `select option`, `optgroup`, `option:checked`, and `option:disabled` rules so dark-mode menus render crisp high-contrast `#dee4ea` text on `#22272b` instead of washed-out native grey.

---

## Architecture Overview

```mermaid
flowchart TB
    subgraph Workspaces["Core Workspaces (Review & Insights · Inspect & Adapt · Configure & Govern)"]
        Review["Review & Insights (Quarterly Business Review, Delivery Rollup, Ways of Working Improvement, Community of Practice, Ways of Working, Ways of Working History, Playbooks, Delivery Reviews)"]
        Inspect["Inspect & Adapt (Ways of Working Healthcheck, Delivery Healthcheck, Goals Healthcheck)"]
        Config["Configure & Govern (Organization Structure, Role Blueprint & Roster, Quarterly Goals & Alignment, Ways of Working & Stage Goals, Deliverables & Jira Import)"]
    end

    subgraph Domain["Pure TypeScript Domain & Analytics Engine (src/domain/)"]
        Framework["7 PDLC Stages + 4-Level SOM Blueprints + Standard Checks & SOPs"]
        RAGModel["Direct RAG % Aggregator (ragEngine.ts)"]
        KpiEngine["Quarterly Goals, TTM/TTE Derivation & 3-Tier Evaluator (kpiEngine.ts)"]
        QbrEngine["Executive QBR Aggregator + 6-Slide Full-Screen HTML Deck Builder (qbrEngine.ts)"]
        CompareEngine["Cross-Team Compare & Peer Learning Recommender (compareEngine.ts)"]
        WorkItemEngine["4-Level Delivery Hierarchy, Schedule Variance & Stage-Gated Checks (workItemEngine.ts)"]
        CsvImport["RFC-4180 Jira CSV Parser, Column Mapper & 1-N Parent Linker (jiraCsvImport.ts)"]
        Storage["Validated JSON Replace/Merge + localStorage Persistence (storage.ts)"]
    end

    subgraph Persistence["Client-Side State"]
        Store["WorkspaceContext (useReducer + Auto-Save)"]
        LS["localStorage (pdlc-compass:v4)"]
    end

    Workspaces --> Domain
    Workspaces --> Store
    Store --> Storage
    Store <--> LS
```

---

## Implemented & Planned Modules

### 1. Project Scaffold & Styling
- **`package.json`**: React 19, Vite, TypeScript, Tailwind CSS v4, Lucide icons, Zod, Vitest, jsdom, React Testing Library.
- **`src/index.css`**: Full ADS Light & Dark token system, high-contrast `<select>` / `<option>` theming, QBR `.qbr-col-current` & `.qbr-col-proj` column highlights, ADS RAG lozenges (3px border-radius, subtle fills, no prefix letters), and *(pending app rollout)* 3-Pillar Metric Visual System CSS tokens and utility classes.

### 2. Types, Data & State (`src/types/`, `src/data/`, `src/context/`)
- **`src/types/pdlc.ts`**: Strongly typed models for `OrgLevel`, `StageId`, `RagScore`, `Portfolio`, `JourneyLab`, `Domain`, `Squad`, `StageProcedure`, `SopDocument`, `ApproachVersion`, `HealthcheckRecord`, `QuarterlyKpiSet` / `QuarterlyKpiItem`, `WorkItemAssessment` (with `targetStart`, `targetEnd`, `dueDate`, `resolutionDate`, `currentStage`, `primaryKpiId`, `secondaryKpiIds`), `RoleRosterEntry`, `RoleDeviation`, and `WorkspaceState`.
- **`src/data/framework.ts` & `src/data/seedData.ts`**: 7 canonical stages (`INTAKE` → `RELEASED`), 4-level SOM role blueprints (including Portfolio Agile PMO Lead), level-specific standard quality checks, seeded SOPs, and rich multi-quarter sample organization (2 Portfolios, 4 Journey Labs, Domains, Squads, 4-quarter Goals history, historical Healthchecks, Named WoW Versions, and 4-level Deliverables).
- **`src/context/WorkspaceContext.tsx`**: Central `useReducer` store with `localStorage` auto-save, contextual Team Scope and Delivery Scope selectors, Theme mode (`system` | `light` | `dark`), cascading `deleteOrgUnit`, `deleteKpiItem` with dangling-reference cleanup, `deleteWorkItem` with child promotion, and bulk Jira CSV import upsert/append actions.

### 3. Pure Domain Engines (`src/domain/`)
- **`src/domain/ragEngine.ts`**: Direct Green / Amber / Red counts and largest-remainder percentages strictly from standard checks (excluding custom self-improvement checks).
- **`src/domain/kpiEngine.ts`**: Quarterly Goal management across 6 forward quarters (`Current` through `+5Q`) + 3 historical quarters (`-3Q` through `-1Q`), live TTM/TTE auto-derivation with manual override support, 3-tier evaluation (*Goal Met / Exceeded*, *Minimum Met*, *Below Minimum*), and vertical Parent Goal alignment / Orphan Goal detection.
- **`src/domain/workItemEngine.ts`**: 4-level 1-N delivery hierarchy builder (`Portfolio › Portfolio Epic › Business Epic › Capability › Feature`), TTE/TTM stage-duration calculator, schedule status badge engine (*Delivered On Time*, *Delivered Late*, *Past Target*, *In Flight* from `dueDate` & Jira `resolutionDate`), and stage-gated check reachability.
- **`src/domain/jiraCsvImport.ts`**: RFC-4180 CSV parser, smart Jira column auto-mapper (mapping `Resolution Date` or `Resolved` → `resolutionDate`), row preview & validation, Upsert vs. Append mode, and 2-pass `Parent Key` linking.
- **`src/domain/qbrEngine.ts`**: Reconciled Executive QBR data model (Section 01 6-quarter Goals attainment, Section 02 Delivered & Due-Undelivered Business Epics grouped by Portfolio › Portfolio Epic, Section 03 Portfolio Ways of Working Health aggregated from **Journey Lab** standard healthchecks) + standalone 6-slide 16:9 HTML presentation generator (`buildQbrPresentationHtml`) with clean executive formatting (no methodology links, short codes, or Jira reference IDs).
- **`src/domain/compareEngine.ts`**: Cross-team benchmarking and peer-learning recommendations (*Approved Approaches to Try* vs. *Apply Existing Approach More Successfully*).
- **`src/domain/storage.ts`**: Validated JSON import (Replace / Merge) and export, Markdown exporters, and workspace reset.

### 4. Interactive Visualizations & Layout (`src/components/`)
- **`src/components/charts/RagTrendChart.tsx`**: Flagship dual-axis SVG chart with 100% stacked RAG bars + green top cap stroke, right Y-axis (Days), Blue TTM & Teal TTE actual lines + dashed Goal/Min reference lines + point labels, staggered clickable Purple Named WoW Version top pills with dashed vertical guides, staggered clickable Delivered Item pills (on-time green / late red by `Resolution Date`) with stems & bottom dots linking to Delivery Reviews, and X-axis ADS RAG `%` lozenges.
- **`src/components/charts/QbrOkrChart.tsx`**: 6-quarter stacked Goals Attainment SVG chart (`pad.top = 56`, `H = 315`) with non-overlapping `CURRENT` and `2-QUARTER PROJECTION` top header pills positioned above `N Goals` totals and shaded quarter columns.
- **`src/components/layout/AppShell.tsx`, `Sidebar.tsx`, `ScopeBar.tsx`, `SlideOverDrawer.tsx`, `QuickJumpModal.tsx`**:
  - Left sidebar cleanly divided into **Review & Insights**, **Inspect & Adapt**, and **Configure & Govern**, with `Ctrl/Cmd+K` Quick Jump across views, teams, deliverables, and Goals.
  - Contextual **Selected Scope** bar directly beneath page title & description switching automatically between Team/WoW scope and Delivery scope.
  - Reusable `SlideOverDrawer` plus `100vw × 100vh` full-viewport presentation fallback overlay.
- **`src/components/JiraCsvImportDrawer.tsx`**: Interactive Jira CSV import wizard with file upload, paste, Sample CSV loader, column mapping dropdowns, live preview table, Upsert/Append toggle, and import summary.

### 5. Workspace Views (`src/views/`)
- **Review & Insights**:
  1. `QbrView.tsx` — Executive Quarterly Business Review (Sections 01, 02, 03, clean executive layout without methodology links/short codes/Jira IDs, and one-click **Present Full-Screen** Blob launch + HTML download).
  2. `DeliveryRollupView.tsx` — 4-level Team/WoW hierarchy collapsed by default at Portfolio level, showing rolled-up 7-stage RAG, TTM/TTE, and active Named Versions.
  3. `TrendsView.tsx` — Ways of Working Improvement with flagship `RagTrendChart`, **4-column Chart Key**, Journey Lab vs. Domain RAG level selector, and clickable WoW Version & Delivered Item detail drawers.
  4. `CommunityView.tsx` — Community of Practice peer benchmarking and learning highlights.
  5. `WaysOfWorkingView.tsx` — Read-only `Roles × 7 Stages` RACI matrix with Documentation & SOP links and TTE/TTM span brackets.
  6. `HistoryView.tsx` — Chronological Named Ways of Working Version audit trail with Before/After impact.
  7. `PlaybooksView.tsx` — Role-filtered onboarding playbooks exportable to Markdown.
  8. `DeliveryReviewsView.tsx` — Read-first 4-level Delivery hierarchy (`Portfolio › Portfolio Epic › Business Epic › Capability › Feature`) with quick filters (`In Flight`, `At Risk / Late`, `Missing Outcome`), stage status, schedule dates (`Resolution Date`), owning-team Primary & Secondary Goals, outcomes & lessons, and one-click lesson promotion (Create/Edit/Delete/Import moved cleanly to `Configure & Govern › Deliverables & Jira Import`).
- **Inspect & Adapt**:
  9. `WowHealthcheckView.tsx` — Single-team Standard + Custom Ways of Working Healthcheck runner.
  10. `DeliveryHealthcheckView.tsx` — Stage-gated Delivery Healthcheck runner (editable up to current stage; locked preview for upcoming stages) + owning-team Goal selector.
  11. `ResultsHealthcheckView.tsx` — **Goals Healthcheck** capturing quarterly Goal actuals & commentary across the current quarter and previous 3 quarters (`-3Q` through `Current`), with live telemetry auto-derivation & override support.
- **Configure & Govern**:
  12. `OrgStructureView.tsx` — 4-column cascading org configurator with create, edit, re-parent, and cascading `deleteOrgUnit`.
  13. `RoleBlueprintView.tsx` — Standard Operating Model Role Blueprints & Roster with 3 tabs: **`🏛️ Team Roster`** (per-team assignments & non-blueprint deviation requests), **`📐 Default Blueprints`** (configure default roles per org level — Portfolio, Journey Lab, Domain, Squad — with add/rename/remove/reset propagating live to Rosters, RACI, Playbooks & QBR), and **`⚖️ Deviation Queue`** (`PMO → COO` approval inbox).
  14. `QuarterlyOkrsView.tsx` — **Quarterly Goals & Alignment** manager (6-quarter forward selector, Team Tables & Alignment Tree views, Orphan Goals filter, Parent Goal mapping, methodology doc links, and `deleteKpiItem`).
  15. `ConfigWowView.tsx` — Editable stage procedures, Single-Accountable (`A`) RACI enforcement, Named Approach Version publishing, and per-level Stage Goals.
  16. `DeliverablesAdminView.tsx` — **Deliverables & Jira Import** (`config_deliverables`): dedicated administration workspace for creating (`+ New Deliverable`), editing (`✎`), deleting (`🗑️`), and bulk-importing Jira CSV work items (`📥 Import Jira CSV`) across the 4-tier delivery hierarchy.

---

## 3-Pillar Visual System & ADS Alignment Rollout Checklist (Implemented in `src/`)

1. Align all Light & Dark tokens in [src/index.css](file:///home/productbrett/code/my-projects/pdlc-compass/src/index.css) to official ADS palette tokens (including `--primary-btn-text`, `--toast-bg`, `--pillar-wow*`, `--pillar-delivery*`, `--pillar-goals*`, and `.metric-pill-*`, `.metric-kpi-*`, `.metric-section-*`, `.metric-legend-bar`, `.th-group-*`, `.pillar-dot-*`).
2. Create shared `MetricPillarPill` and `MetricLegendBar` components (`src/components/ui/MetricPillar.tsx`).
3. Add sidebar pillar dots and footer **Metric Pillars** legend card in [src/components/layout/Sidebar.tsx](file:///home/productbrett/code/my-projects/pdlc-compass/src/components/layout/Sidebar.tsx).
4. Apply page header pillar pills, multi-pillar legend strips, KPI card top accents, section card left accents, and grouped 2-row table headers across all views (`QbrView`, `DeliveryRollupView`, `TrendsView`, `DeliveryReviewsView`, `ResultsHealthcheckView`, `QuarterlyOkrsView`, `WowHealthcheckView`, `DeliveryHealthcheckView`, `CommunityView`, `WaysOfWorkingView`, `HistoryView`, `PlaybooksView`, `ConfigureWowView`) and sync 6-slide QBR presentation tokens in `src/domain/qbrEngine.ts` + chart fills in `QbrOkrChart.tsx`.
5. Update Jira stories & Acceptance Criteria in [docs/jira_backlog_breakdown.md](file:///home/productbrett/code/my-projects/pdlc-compass/docs/jira_backlog_breakdown.md) and expand the AC test suite in `tests/`.

---

## Verification Plan

### Automated Tests (`tests/`)
1. **Type-Checking**:
   ```bash
   npm run typecheck
   ```
2. **Unit & Integration AC Test Pack (Vitest + React Testing Library — 36+ tests)**:
   ```bash
   npm run test:run
   ```
   - `tests/domain.ac.test.ts` — Direct RAG distribution (standard vs. custom check exclusion), Quarterly Goals 3-tier evaluation & parent alignment, 4-level Delivery hierarchy & schedule badges (*Delivered On Time* / *Delivered Late* / *Due · Undelivered*), QBR Section 01–03 aggregation (confirming Journey Lab Ways of Working healthchecks in Section 03 and clean executive presentation HTML without short codes/Jira keys/methodology links), and cascading `deleteOrgUnit`, `deleteKpiItem`, and `deleteWorkItem`.
   - `tests/jiraCsvImport.ac.test.ts` — RFC-4180 CSV parsing, smart column mapping (`Resolution Date` / `Resolved`), validation warnings, Upsert vs. Append import, and 1-N `Parent Key` hierarchy linking.
   - `tests/app.ui.ac.test.tsx` — End-to-end UI tests covering navigation across all 3 workspaces, Light/Dark theme switching, `Goals` & `Delivered` terminology, Quick Jump (`Ctrl/Cmd+K`), stage-gated Delivery Healthcheck, QBR full-screen presentation launch, and Ways of Working Improvement chart + 4-column Chart Key.
3. **Production Build**:
   ```bash
   npm run build
   ```
4. **Mockup Syntax Verification**:
   - Validate [mockup/pdlc-compass-mockup.html](file:///home/productbrett/code/my-projects/pdlc-compass/mockup/pdlc-compass-mockup.html) inline JavaScript cleanly via Node `vm.Script`.

### Manual Verification
1. Run `npm run dev` and inspect all workspaces (**Review & Insights**, **Inspect & Adapt**, and **Configure & Govern**) in both **Light** and **Dark** themes, verifying `<select>` dropdown menu readability in Dark mode.
2. **Organization, Goals & Work Items CRUD + Jira CSV**: Create and delete a team (confirming cascading cleanup and last-Portfolio guard), create/delete a non-built-in Goal (confirming built-in TTM/TTE remain protected), and import the Sample Jira CSV via the interactive Column Mapping drawer.
3. **Ways of Working Improvement & Trends**: Verify stacked RAG bars, Blue TTM & Teal TTE lines + dashed Goal/Min reference lines, staggered WoW Version & Delivered Item pills, X-axis RAG lozenges, and the 4-column Chart Key.
4. **Quarterly Business Review**: Verify non-overlapping `CURRENT` & `2-QUARTER PROJECTION` pills in Section 01, Delivered & Due-Undelivered Business Epics in Section 02, Journey Lab WoW Healthchecks in Section 03, absence of methodology links/short codes/Jira reference IDs, and true full-screen 6-slide presentation launch.
5. Verify full persistence across page reload and round-trip JSON Export → Clear → JSON Import.
