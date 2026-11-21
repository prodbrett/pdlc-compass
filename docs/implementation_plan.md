# PDLC Compass — Implementation Plan (Final Architecture)

## Goal Description

Build **PDLC Compass**, a client-side web application (**React + Vite + TypeScript + Tailwind CSS**, browser `localStorage`, **JSON import/export**, and **Jira CSV import**) for Product Development teams, leaders, and Agile coaches to define, audit, measure, and continuously improve delivery across the **7 PDLC stages**:

`INTAKE` → `BACKLOG` → `IDEATE` → `READY` → `IN PROGRESS` → `DONE` → `RELEASED`

The application organizes delivery around **two complementary hierarchies**—a **Team & Ways of Working hierarchy** (`Portfolios › Journey Labs › Domains › Squads`) and a **Delivery ownership hierarchy** (`Portfolio › Portfolio Epic › Business Epic › Capability › Feature`)—structured cleanly across **Review & Insights**, **Inspect & Adapt**, and **Configure & Govern** workspaces, with a unified **3-Pillar Metric Visual System** (`🧭 WoW` · `📦 Delivery` · `🎯 Goals`) so leaders never confuse process health, delivery flow, and goal attainment.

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
     - **Dynamic Quarter Calculation (`getCurrentQuarter`, `buildPlanningQuarters`, `buildResultsQuarters`)**: Dynamically derives the current calendar quarter (`Q1`–`Q4 <year>`), the rolling **4-quarter historical results window (`RESULTS_QUARTERS`: `-3Q` through `Current`)**, and the **6-quarter forward planning window (`QUARTERS`: `Current` through `+5Q`)** directly from the current system date (`new Date()`), rather than static hardcoded quarter arrays.
     - Quarter selector dynamically supports the **current quarter and up to 5 quarters in advance** (6 planning quarters total, e.g., `Q4 2026 (Current)` through `Q1 2028 (+5Q)`) and lives contextually inside the Quarterly Goals screen.
     - Portfolios & Journey Labs always include required built-in **TTM** and **TTE** Goals (protected from accidental deletion), and **every level** (`Portfolio`, `Journey Lab`, `Domain`, `Squad`) defines its own quarterly Goals—each with a **Quarterly Goal (aspirational target)**, **Minimum Expected Value**, direction, unit, optional methodology doc URL, and actual value.
     - Non-built-in Goals can be **deleted (`deleteKpiItem`)** with automatic cleanup of dangling child `parentKpiRef` links and deliverable `primaryKpiId` / `secondaryKpiIds` references.
     - Child-level Goals can be **mapped back to Parent Level Goals** (both when creating a Goal and inline in the table), with parent Goals displaying live **aligned child Goal counts** and an **Orphan Goals** filter for vertical strategic traceability.
     - Deliverables owned by a team in the org structure select their Primary & Secondary Goals **strictly from the Goals defined on that owning team**.
     - **4-Tier Goal Attainment RAG Model (`FEAT-32` — `evaluateGoalStatus`, `hasActiveWorkForGoal`)**: When measuring Goals across **Quarterly Business Review**, **Goals Healthcheck**, and **Quarterly Goals & Alignment**, each measured Goal is assigned: **Blue** (`Goal Met / Exceeded`), **Green** (`Above Minimum`), **Amber** (`Below Min · In Progress` — at least one In-Flight deliverable linked directly or via aligned child Goals), or **Red** (`Below Min · No Active Work` — below minimum with no active In-Flight work). QBR (including the 6-quarter stacked chart and 6-slide presentation) and Goals Healthcheck report exact Goal attainment counts across all 4 buckets.
   - **Hierarchical Delivery Rollup Dashboard (Collapsed by Default)**: Starts collapsed at the top **Portfolio** level (never auto-expanded to Squads) so users expand down level-by-level on demand (`▶` per row, plus `Expand All` / `Collapse All`).

1. **Ways of Working (Document, Onboard & Audit)**
   - **Decluttered RACI Role × Stage Grid** (`7 Stages` × `Team Roles`):
     - Each stage column header surfaces the active **Named Procedure / Approach** (`Standard` or `Self-Defined`), its **External Documentation Link** (`proc.docUrl`), its linked in-app **SOP Document**, and its **Key Agile Event** (`StageProcedure.agileEvent`) with cadence and **separate links** for **Event Documentation** (`agileEvent.docUrl`) and the **Supporting Event Page** (`agileEvent.link`, supporting either an **in-app PDLC Compass page** via `type: 'internal'` or an **external URL** via `type: 'external'`).
     - **Overall All-Stages Retrospective Event**: Every Ways of Working (both per-level `Default Ways of Working` in `state.defaultRetrospectiveEvents` and per-team overrides on `unit.retrospectiveEvent`) includes a configurable **All-Stages Retrospective Event** banner spanning all 7 stages—surfaced on **Ways of Working**, **Ways of Working & Stage Goals** (with an `✎ Edit Retrospective` drawer), and **Playbooks**—with **separate configurable links** for **Retrospective Documentation** (`docUrl`) and the **Supporting Retrospective Page** (`link`: changeable between `None`, any **in-app PDLC Compass page** defaulting to **Ways of Working Healthcheck**, or an **external URL**).
     - Each `Role × Stage` square displays a crisp **RACI badge (`A`, `R`, `C`, `I`, or `—`)** plus a short 1-line responsibility note.
     - **Single-Accountable Enforcement**: Strictly enforces **exactly one Accountable (`A`) role per `(Stage, Procedure)`** (assigning `A` to a new role automatically demotes the previous `A` to `R` and blocks saving if `A` count ≠ 1).
   - **Named Approach Versioning (Never Numbered)**: Every time an approach is updated, a new **named version** (e.g., `"Discovery Trio Rollout"`, `"Thin-Slicing Reset"`) is recorded with effective date, author, and change summary—providing a full **Ways of Working History** and feeding key-date markers directly onto the longitudinal trend chart.
   - **Role-Filtered Playbooks View**: Walkthrough for new team members showing their exact responsibilities, active approaches, and linked SOP checklists across all 7 stages (exportable as Markdown).
   - **Stage Success Metrics & Quality Measures Registry**: Define standard success metrics per stage—including built-in **Time to Elaborate (TTE)** (`IDEATE`) and **Time to Market (TTM)** (`IDEATE + READY + IN PROGRESS`)—and weighted **Quality Measures** with High vs. Low quality criteria.
   - **Simplification Tracking (`analyzeStageProcessWeight`, `computeUnitProcessWeightSummary`, Action WIP Guard & Verified Action Impact)**:
     - **Process Weight & Consultation Bloat Warnings**: Analyzes each stage's RACI and linked SOP weight across **Ways of Working** (`WaysOfWorkingView`) and **Ways of Working & Stage Goals** (`ConfigWowView`), flagging stages with **Consultation Bloat** (`≥ 3 C` roles or `≥ 5 R+C` handoffs) or **Heavy SOP Weight** (`≥ 7` steps/checklist items) so teams continuously *"simplify as they go"*.
     - **Action WIP Guard (`ACTION_WIP_LIMIT = 3`)**: Displays a live `Action WIP: N / 3` badge and warning banner inside **Ways of Working Healthcheck** whenever open + draft improvement actions exceed 3, preventing action-item overload.
     - **Verified Action Impact**: When an Improvement Action is marked `Done` in **Ways of Working Healthcheck** or **Ways of Working Improvement**, teams capture and persist a `verifiedImpact` note (e.g., *"READY turned Green; TTM -3d"*) that surfaces directly in **Ways of Working Improvement** and the Team Actions drawer to prove *"getting better as we go"*.

2. **Quality Healthchecks, Flow Trends & Community of Practice (RAG Scoring & Benchmarking)**
   - **Level-Specific Standard + Custom RAG Healthchecks**:
     - Each `(Level × Stage)` includes **3–4 Standard Healthcheck Checks** tailored to Portfolio, Journey Lab, Domain, or Squad teams. **Only Standard Checks** are included in the RAG % Trend Charts, Delivery Rollup, QBR Section 03, and Community of Practice comparisons so metrics remain comparable.
     - Teams at any level can also add **unique Custom Self-Improvement Checks** to any stage (clearly badged as *Custom · Self-Improvement Only — Excluded from Charts*) so teams can track internal improvement habits safely without skewing org charts.
   - **Direct 4-Tier Healthcheck RAG Distribution Model (`FEAT-33` — No Weighted Scoring)**: Calculates **Blue** (*Exceeded — no longer adding value to measure / candidate to retire*), **Green**, **Amber**, and **Red** counts directly from standard check ratings with largest-remainder percentage rounding (`bluePct + greenPct + amberPct + redPct = 100%`). Both **Ways of Working Healthcheck** and **Delivery Healthcheck** support rating any check `Red`, `Amber`, `Green`, or `Blue`, and downstream rollups, stage causality diagnostics, `Q-GREEN`, QBR Section 03, and the longitudinal RAG trend chart (blue area band below green) treat `Blue` as exceeded/healthy.
   - **Longitudinal Improvement Trend Chart (Flagship Visualization)**:
     - Plots the **percentage of Blue (Exceeded · Retire) vs. Green vs. Amber vs. Red (100% stacked RAG distribution)** with a healthy top stroke across recorded healthchecks over time so upward improvement and measure mastery are unmistakable.
     - **Overlays `TTM` (Blue) and `TTE` (Teal) actual lines** plus color-matched dashed **Goal** and **Min Expected** reference lines and value labels on a synchronized secondary right Y-axis (Days).
     - **Overlays Staggered Clickable Key Date Markers** for every **Named WoW Version** change (purple pills with vertical dashed lines) and every **Delivered Item** (green on-time / red late pills by Jira `Resolution Date` vs. `Due Date`, with vertical stems and bottom dots linking directly to that item's Delivery Review).
     - Includes a **4-column Chart Key** directly inside the chart card and consistent ADS RAG `%` lozenges along the X-axis.
   - **Stage-to-Outcome & Stage-to-TTM Causality Diagnostics (`computeStageCausalityDiagnostics`, `computeItemStageDiagnostic`)**:
     - Surfaces automated empirical causality callouts on **Ways of Working Improvement** (`TrendsView`) and **Delivery Reviews** (`DeliveryReviewsView`) proving how upstream stage quality drives downstream results:
       1. **`IDEATE` Quality → Outcome Success**: Compares the Outcome Hit-Rate (`Exceeded` / `Met`) and average TTE of deliverables with **Green `IDEATE`** quality (`red === 0 && greenPct >= 67`) against those with **Amber/Red `IDEATE`** quality.
       2. **`READY` + `IN PROGRESS` Quality → TTM Speed**: Compares average Time to Market (`TTM`) and on-time delivery rate of deliverables with **Green `READY` & `IN PROGRESS`** execution against those with **Amber/Red** execution, plus per-deliverable stage diagnostic callouts in the Delivery Reviews detail panel.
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
   - **Jira CSV Import & Template Export (`src/domain/jiraCsvImport.ts`, `src/domain/configCsvEngine.ts`)**:
     - RFC-4180 compliant CSV parser and serializer handling quoted multiline cells, escaped quotes, and UTF-8 BOMs.
     - Slide-over **Import Jira CSV** drawer supporting file upload, paste, **📤 Download Current as CSV Template**, **📋 Load Current Data into Editor**, or **1-click Sample Jira CSV**, auto-mapping standard Jira column headers (`Issue Key`, `Summary`, `Issue Type`, `Status`, `Owning Team`, `Parent Key`, `Target Start`, `Target End`, `Due Date`, `Resolution Date` / `Resolved`, `Outcome`, `Lessons`).
     - Live parsed preview table with row-level validation warnings, **Upsert by Reference Key** vs. **Append New** import modes, and automatic 2-pass **1-N Parent Key hierarchy linking** (`Portfolio Epic › Business Epic › Capability › Feature`).
   - **Unified CSV Template Export & Bulk CSV Import Across All Configure & Govern Sections (`src/domain/configCsvEngine.ts`, `src/components/layout/ConfigCsvDrawerContent.tsx`)**:
     - Every section under **Configure & Govern** (`Organization Structure`, `Role Blueprint & Roster` [both **Team Roster & Deviations** and **Default Role Blueprints**], `Quarterly Goals & Alignment`, `Ways of Working & Stage Goals`, and `Deliverables & Jira Import`) provides header **`📤 Export CSV`** (exporting currently stored data as a ready-to-edit RFC-4180 CSV template) and **`📥 Import CSV`** actions.
     - The reusable **Configure & Govern CSV Import Drawer** provides file upload (`.csv`), **📤 Download Current as CSV Template**, **📋 Load Current Data into Editor**, paste-to-edit textarea, auto-mapped editable column dropdowns, **Upsert vs. Append** modes, and a live preview table with `New` / `Update` / `Skip` / `Error` badges.
     - Domain-specific governance invariants are enforced on CSV import: topological top-down parent resolution for `Organization Structure`, PMO flag protection for `Default Role Blueprints`, built-in `TTM`/`TTE` protection + in-batch `Parent Goal Code` resolution for `Quarterly Goals`, and strictly-1-Accountable (`A`) RACI + Named Version (non-numeric) validation + `ApproachVersion` history logging for `Ways of Working & Stage Goals`.
   - Captures **Deliverable Stage Status** (`INTAKE` → `RELEASED`), **Target Start**, **Target End**, **Due Date**, and Jira **`Resolution Date`** (with live schedule variance lozenges: *Delivered On Time* / *Past Target* / *Delivered Late* / *In Flight*), plus **Owning Team** (from the org structure) and **1 Primary Goal + multiple Secondary Goals** restricted strictly to the Goals owned by that deliverable's owning team.
   - **Stage-Gated Delivery Healthcheck Runner**: Accounts for in-flight deliverables that are not yet completed—setting the deliverable's **Current Stage Status** makes only checks and duration fields **up to and including that status editable**, while all remaining future stages remain **visible in read-only locked preview** (`🔒 Upcoming · Locked`). Also captures **Outcome Rating**, **Measured Delivery Outcome**, **Lessons Learnt**, and **Recommended Approach Update**.

4. **Active User Session, Roster Switcher & Team Auto-Filtering (`src/domain/userSession.ts`, `src/components/layout/UserSwitcherModal.tsx`)**
   - **Persistent Logged-In User Display**: Sidebar displays the currently logged-in user (avatar/initials, name, role & team subtitle) on every screen, defaulting to **`🛡️ Administrator`** (`All Teams · Unrestricted`) on startup.
   - **Dynamic Roster User Switcher**: Clicking the logged-in user display opens a searchable modal listing:
     - **`🛡️ Administrator`** (pinned at top — does **not** appear in any team `Role Blueprint & Roster` table or CSV export, and does **not** auto-filter any view to a team).
     - **Roster Members** derived dynamically from all filled `blueprintAssignments` and `nonBlueprintRoles` across `Portfolios`, `Journey Labs`, `Domains`, and `Squads` (automatically excluding placeholders such as `Vacant`, `N/A`, `TBD`, or generic headcount strings like `4 Engineers`).
   - **Automatic Team Filtering Across All Screens**: Selecting a roster user automatically filters all Team/WoW views (`scope` set to the user's org lineage), all Delivery views (`deliveryScope` filtered to the user's team/subtree + ancestor hierarchy), and all Single-Team views (`wowReadTarget`, `wowHealthcheckTeam`, `configWowTeam`, and `onboardingRoleId` for Playbooks) on login and upon view navigation—while still allowing manual exploration via the Scope Bar with a 1-click **`👤 My Team`** reset button.
   - **Persistence & Safety**: Persists `currentUserId` in `localStorage` (`pdlc-compass:state-v1`) and gracefully falls back to `Administrator` if a roster member or their team is deleted.

5. **Executive Quarterly Business Review (QBR) & Full-Screen Presentation (`src/views/QbrView.tsx`, `src/domain/qbrEngine.ts`)**
   - **Section 01 — Quarterly Goals Attainment (6-Quarter Trajectory)**:
     - **Highest-Level Scope-Driven Goals Only**: Automatically displays only the single highest org level of Goals matching the active Scope Selector selection (`All Portfolios` or a specific Portfolio → **Portfolio Goals** only; specific Journey Lab → **Journey Lab Goals** only; specific Domain → **Domain Goals** only; specific Squad → **Squad Goals** only), with no manual `All Org Levels` / `Portfolio & Lab` toggle. Headline KPI cards, the 6-quarter stacked chart, the Goal Scorecard table, and Slides 1–3 of the presentation deck all reconcile 100% to this single highest-level Goal set (`okrScopeLevel` / `okrScopeLabel`).
     - Stacked bar chart (`QbrOkrChart.tsx`) showing 3 historical quarters, the shaded **Current Quarter**, and a **2-Quarter Projection** (`pad.top = 56`, `H = 315`), with dedicated non-overlapping `CURRENT` and `2-QUARTER PROJECTION` top header pills placed clearly above `N Goals` totals, paired with matching `.qbr-col-current` and `.qbr-col-proj` scorecard columns.
   - **Section 02 — Business Epics Delivery**:
     - Side-by-side / sequential executive breakdown of (1) **Delivered in Quarter** (`Resolution Date` in quarter) and (2) **Due in Quarter — Undelivered** (`Due Date` in quarter with no `Resolution Date`), both grouped cleanly by `Portfolio › Portfolio Epic`.
     - **Outcome Hit-Rate & Work Mix (`Strategic` / `Simplification` / `Resilience` / `KTLO` — Configurable & Cascading)**:
       - Categories are configurable in `state.workMixCategories` (managed in **Configure & Govern › Quarterly Goals & Alignment**, defaulting to `Strategic`, `Simplification`, `Resilience`, `KTLO`).
       - Categories are assigned at the highest level—on **Portfolio Goals / KPIs** (`QuarterlyKpiItem.workMixId`) and **Portfolio Epics** (`WorkItem.workMix`)—so lower-level teams do not carry manual tagging overhead.
       - **Option A Resolution Order (`resolveWorkItemWorkMix(state, item)`)**: (1) explicit category on the item itself (set directly on Portfolio Epics; optional override on child deliverables), (2) **Primary Goal (`primaryKpiId`) cascade** walking up `parentKpiRef` to the nearest categorized KPI, (3) **Parent Portfolio Epic (`parentWorkItemId`) chain fallback** if the deliverable has no categorized Primary Goal, and (4) `Unclassified` when neither chain is mapped.
       - Surfaces **Outcome Hit-Rate** (`Exceeded` / `Met` vs. evaluated deliverables) alongside dynamic Work Mix counts and percentages across `Delivery Reviews`, `Deliverables & Jira Import`, and `QBR` Section 02 + Slide 4.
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
| **WoW** | `🧭 WoW` | **ADS Purple (`P`)**: Pill `P800 #5E4DB2` / `#FFFFFF` (6.9:1) · Accent `P700 #6E5DC6` · Tint `P200 #DFD8FD` · Text `P1000 #352C63` (9.3:1) | Pill `P700 #6E5DC6` / `#FFFFFF` (5.4:1) · Accent `P400 #9F8FEF` · Border `P300 #B8ACF6` · Tint `P1000 #352C63` · Text `P200 #DFD8FD` | Stage Quality RAG checks, SOP/RACI maturity, Named WoW Versions, Peer Benchmarking |
| **Delivery** | `📦 Delivery` | **ADS Teal (`T`)**: Pill `T800 #206A83` / `#FFFFFF` (6.0:1) · Accent `T700 #227D9B` · Tint `T200 #C6EDFB` · Text `T1000 #164555` (8.7:1) | Pill `T800 #206A83` / `#FFFFFF` (6.0:1) · Accent `T400 #6CC3E0` · Tint `T1000 #164555` · Text `T200 #C6EDFB` | Deliverables (`Portfolio Epic › Business Epic › Capability › Feature`), TTM/TTE flow durations, Delivery schedule (`Delivered On Time` / `Late`), Outcomes & Lessons |
| **Goals** | `🎯 Goals` | **ADS Magenta (`M`)**: Pill `M700 #AE4787` / `#FFFFFF` (5.5:1) · Accent `M700 #AE4787` · Border `M600 #CD519D` · Tint `M200 #FDD0EC` · Text `M1000 #50253F` (9.8:1) | Pill `M700 #AE4787` / `#FFFFFF` (5.5:1) · Accent `M400 #E774BB` · Border `M300 #F797D2` · Tint `M1000 #50253F` · Text `M200 #FDD0EC` | Quarterly Goal targets & actuals (`Goal Met / Exceeded`, `Minimum Met`, `Below Minimum`), Parent Alignment Tree, Orphan Goals |

### Visual Signifiers Across the Application
1. **Sidebar Navigation**: Each navigation item displays a subtle 8px colored dot matching its primary pillar (or multi-pillar dots on combined views like QBR and Delivery Rollup), paired with a persistent **Metric Pillars** legend card in the sidebar footer.
2. **Page Header Badges & Multi-Pillar Legend Strips**:
   - Single-pillar views display their concise pillar pill (`🧭 WoW`, `📦 Delivery`, or `🎯 Goals` — without the word `Metric`) directly above the page title.
   - Multi-pillar views (**Quarterly Business Review**, **Delivery Rollup**, **Ways of Working Improvement**, **Delivery Reviews**) display a compact **Metric Pillar Legend Strip** at the top of the page explaining each pillar represented on that screen.
3. **KPI Cards & Section Cards (Fixed Leading Pillar Pill + Non-Breaking Large Metric Value Left of Descriptor Badge)**:
   - Top summary KPI cards receive a 4px top accent border (`metric-wow`, `metric-delivery`, `metric-goals`) plus an inline pillar pill (`🧭 WoW`, `📦 Delivery`, `🎯 Goals`) placed in a **fixed leading position before the card title** (`.kpi-card-head` renders the pillar pill first, followed by `.kpi-label`).
   - Major report sections (e.g., QBR Sections 01, 02, 03) and QBR presentation slide headers (Slides 1–5) also place the metric pillar pill **before the section/slide kicker title** so its horizontal position remains fixed regardless of title length.
   - **KPI Card Metric Value Typography & Non-Breaking Pair Standard**: Across all `.kpi-card` summaries (`Quarterly Business Review`, `Ways of Working Improvement`, `Goals Healthcheck`, `Deliverables & Jira Import`, and QBR Slide 1), numeric metric values never appear inside `.badge` lozenges; instead, each metric number/percentage and its color-coded descriptor badge are wrapped together inside a non-breaking `.kpi-pair` container (`display: inline-flex; align-items: center; gap: 6px; white-space: nowrap`) so the large number on the left and its descriptor badge on the right never wrap onto separate lines or lose context.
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
- **High-Contrast Dropdown Styling & Usability/Accessibility Hardening (`src/index.css`, `Sidebar.tsx`, `QuickJumpModal.tsx`, `App.tsx`)**:
  - Explicit `color-scheme: light` (`:root`) and `color-scheme: dark` (`[data-theme="dark"]`), with dedicated `--select-*` CSS variables and `select option` rules for crisp dark-mode menus.
  - **WCAG 2.1 AA Keyboard & Responsive Ergonomics (`FEAT-30`)**: Global `:focus-visible` focus rings across all interactive buttons/links, `ArrowUp`/`ArrowDown`/`Enter`/`Escape` keyboard navigation + `aria-modal="true"` in `QuickJumpModal` and `UserSwitcherModal`, semantic `<button aria-expanded>` headers on collapsible team cards, explicit `Duration (days)` and `aria-label` attributes on numeric inputs, `.force-open` sidebar expansion + tooltips below `1180px`, auto-dismissing (4.5s) + manually dismissible (`✕`) toast notifications, sticky bottom save bars (`.sticky-save-bar`) on long Healthcheck forms, an **Outcome Rating** selector in **Delivery Healthcheck**, and responsive `@media (max-width: 1100px)` / `@media (max-width: 768px)` breakpoints.
  - **Atlassian Design System (ADS) Elevation, Spacing & Interaction Alignment (`FEAT-31`)**: Aligns all spacing to the official ADS 4px/8px spatial grid (`--space-050`..`--space-400`), applies official ADS Light & Dark elevation shadow tokens (`--shadow-raised` on cards, `--shadow-overlay` on drawers/modals/toasts), adds the signature 3px ADS Brand Blue active indicator bar on sidebar navigation items, enforces complete `:hover`/`:active`/`:disabled` states across all button variants, adds subtle row hover and `tabular-nums` alignment on tables and KPI cards, and updates the typography scale to `"Atlassian Sans"` with ADS heading proportions (`24px` page titles, `16px` card titles).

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
- **`src/domain/configCsvEngine.ts`**: RFC-4180 CSV serializer (`escapeCsvCell`, `serializeCsv`, `downloadCsvFile`) and complete export-as-template, column auto-mapping, preview validation, and upsert/append import engines for all 5 **Configure & Govern** domains (`Organization Structure`, `Default Role Blueprints`, `Team Roster & Deviations`, `Quarterly Goals & Alignment`, `Ways of Working & Stage Goals`, plus Jira-compatible `Deliverables` template export).
- **`src/domain/qbrEngine.ts`**: Reconciled Executive QBR data model (Section 01 6-quarter Goals attainment, Section 02 Delivered & Due-Undelivered Business Epics grouped by Portfolio › Portfolio Epic, Section 03 Portfolio Ways of Working Health aggregated from **Journey Lab** standard healthchecks) + standalone 6-slide 16:9 HTML presentation generator (`buildQbrPresentationHtml`) with clean executive formatting (no methodology links, short codes, or Jira reference IDs).
- **`src/domain/compareEngine.ts`**: Cross-team benchmarking and peer-learning recommendations (*Approved Approaches to Try* vs. *Apply Existing Approach More Successfully*).
- **`src/domain/userSession.ts`**: Dynamic roster user discovery (`getRosterUsers`, excluding placeholders and never including `Administrator`), active user resolution (`getActiveUser` with safe fallback to `admin`), and team auto-filter state builder (`applyUserAutoFilter`).
- **`src/domain/storage.ts`**: Validated JSON import (Replace / Merge) and export, `localStorage` persistence (including `currentUserId`), Markdown exporters, and workspace reset.

### 4. Interactive Visualizations & Layout (`src/components/`)
- **`src/components/charts/RagTrendChart.tsx`**: Flagship dual-axis SVG chart with 100% stacked RAG bars + green top cap stroke, right Y-axis (Days), Blue TTM & Teal TTE actual lines + dashed Goal/Min reference lines + point labels, staggered clickable Purple Named WoW Version top pills with dashed vertical guides, staggered clickable Delivered Item pills (on-time green / late red by `Resolution Date`) with stems & bottom dots linking to Delivery Reviews, and X-axis ADS RAG `%` lozenges.
- **`src/components/charts/QbrOkrChart.tsx`**: 6-quarter stacked Goals Attainment SVG chart (`pad.top = 56`, `H = 315`) with non-overlapping `CURRENT` and `2-QUARTER PROJECTION` top header pills positioned above `N Goals` totals and shaded quarter columns.
- **`src/components/layout/Sidebar.tsx`, `ScopeBar.tsx`, `SlideOverDrawer.tsx`, `QuickJumpModal.tsx`, `UserSwitcherModal.tsx`**:
  - Left sidebar cleanly divided into **Review & Insights**, **Inspect & Adapt**, and **Configure & Govern**, featuring the persistent clickable **Active User Session** display (opening `UserSwitcherModal`) and `Ctrl/Cmd+K` Quick Jump across views, teams, deliverables, and Goals.
  - Contextual **Selected Scope** bar directly beneath page title & description switching automatically between Team/WoW scope, Single-Team selector, and Delivery scope, with a 1-click **`👤 My Team`** reset button whenever a roster user is logged in.
  - Reusable `SlideOverDrawer` plus `100vw × 100vh` full-viewport presentation fallback overlay.
- **`src/components/layout/ConfigCsvDrawerContent.tsx` & `SlideOverDrawer.tsx`**: Interactive CSV import & template export wizards across all 5 Configure & Govern sections (file upload, Download Current as CSV Template, Load Current Data into Editor, paste, auto-mapped column dropdowns, live validation preview table, Upsert/Append toggle, dataset switcher for Role Blueprint vs. Roster, and import summary toast).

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
- **Configure & Govern** *(all 5 views include **`📤 Export CSV`** template download and **`📥 Import CSV`** bulk upload with column mapping & live preview)*:
  12. `OrgStructureView.tsx` — 4-column cascading org configurator with create, edit, re-parent, cascading `deleteOrgUnit`, and Organization Structure CSV export/import (including top-down in-batch parent resolution).
  13. `RoleBlueprintView.tsx` — Standard Operating Model Role Blueprints & Roster with 3 tabs: **`🏛️ Team Roster`** (per-team assignments & non-blueprint deviation requests), **`📐 Default Blueprints`** (configure default roles per org level — Portfolio, Journey Lab, Domain, Squad — with add/rename/remove/reset propagating live to Rosters, RACI, Playbooks & QBR), and **`⚖️ Deviation Queue`** (`PMO → COO` approval inbox), plus context-aware CSV export/import supporting both **Team Roster & Deviations** and **Default Role Blueprints**.
  14. `QuarterlyOkrsView.tsx` — **Quarterly Goals & Alignment** manager (6-quarter forward selector, Team Tables & Alignment Tree views, Orphan Goals filter, Parent Goal mapping, methodology doc links, `deleteKpiItem`, and Quarterly Goals CSV export/import with in-batch `Parent Goal Code` resolution).
  15. `ConfigWowView.tsx` — Editable stage procedures, Single-Accountable (`A`) RACI enforcement, Named Approach Version publishing, per-level Stage Goals, and Ways of Working & Stage Goals CSV export/import (available on both the blank-slate picker and selected team/default headers).
  16. `DeliverablesAdminView.tsx` — **Deliverables & Jira Import** (`config_deliverables`): dedicated administration workspace for creating (`+ New Deliverable`), editing (`✎`), deleting (`🗑️`), exporting currently stored deliverables as a Jira-compatible CSV template (`📤 Export CSV`), and bulk-importing Jira CSV work items (`📥 Import Jira CSV`) across the 4-tier delivery hierarchy.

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
2. **Unit & Integration AC Test Pack (Vitest + React Testing Library — 8 test files / 63 tests)**:
   ```bash
   npm test -- --run
   ```
   - `tests/domain.ac.test.ts` — Direct RAG distribution (standard vs. custom check exclusion), Quarterly Goals 3-tier evaluation & parent alignment, 4-level Delivery hierarchy & schedule badges (*Delivered On Time* / *Delivered Late* / *Due · Undelivered*), Dynamic Quarter Calculation (`FEAT-25`), Stage-to-Outcome & Stage-to-TTM causality (`FEAT-26`), Process Weight & Action WIP Guard (`FEAT-27`), Configurable Work Mix Option A Cascade (`FEAT-28`), Stage Agile Events & All-Stages Retrospective resolution (`FEAT-29`), QBR Section 01–03 aggregation, and cascading `deleteOrgUnit`, `deleteKpiItem`, and `deleteWorkItem`.
   - `tests/workitems_and_deletion.ac.test.tsx` — RFC-4180 Jira CSV parsing, smart column mapping (`Resolution Date` / `Resolved`), validation warnings, Upsert vs. Append import, 1-N `Parent Key` hierarchy linking, and full team/goal/work-item CRUD & deletion flows.
   - `tests/config_csv_import_export.ac.test.tsx` — Round-trip CSV Template Export → Edit → Bulk CSV Import domain & end-to-end UI tests across all 5 **Configure & Govern** sections (`Organization Structure`, `Default Role Blueprints`, `Team Roster & Deviations`, `Quarterly Goals & Alignment`, `Ways of Working & Stage Goals`, and `Deliverables & Jira Import`), including single-Accountable RACI validation, numeric-only Named Version rejection, in-batch parent linking, and live UI updates.
   - `tests/user_session_and_autofilter.ac.test.tsx` — Active User display, Roster Switcher dynamic discovery (excluding placeholders & Administrator from team rosters), automatic team filtering across Team/WoW, Delivery, and Single-Team screens on login & navigation, manual Scope Bar exploration + `My Team` reset, switching back to unrestricted `Administrator`, and `localStorage` persistence.
   - `tests/cap01_review_insights.ac.test.tsx`, `tests/cap02_inspect_adapt.ac.test.tsx`, `tests/cap03_configure_govern.ac.test.tsx`, `tests/cap04_platform_and_epic.ac.test.tsx` — Full UI acceptance test packs mapped 1:1 to Business Epic `BE-01`, `CAP-01`..`CAP-04`, and `FEAT-01`..`FEAT-31` (including Usability P0/P1 hardening `FEAT-30` and ADS design alignment `FEAT-31`).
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

---

## Roadmap & Future ToDos

- [ ] **ToDo — Role-Based Access Control (RBAC):** Enforce granular view, edit, and approval permissions based on the active logged-in user's role (e.g., restricting `Configure & Govern` writes, PMO → COO Deviation approvals, and Default Blueprint edits to authorized governance roles or `Administrator`, while scoping team members to their own team's Inspect & Adapt workflows).
- [ ] **ToDo — Inline Help Documentation:** Add contextual in-app help documentation, interactive field & formula explainers, PDLC stage walkthroughs, and a slide-over Help Drawer tailored to the active screen.
- [ ] **ToDo — Dynamic Highlighting of Pages for Current User's Role:** Dynamically highlight and badge sidebar navigation items and workflows that directly support the currently logged-in user's role (e.g., Product Manager, Tech Lead, Agile Coach, Journey Lab Lead, Portfolio Agile PMO Lead).
- [ ] **ToDo — Mapping of Pages to Support Agile Events:** Map and organize PDLC Compass views around standard Agile events and ceremonies (e.g., Quarterly Business Review / Big Room Planning, Iteration / Delivery Review, Team Retrospective & Healthcheck, Three Amigos / Backlog Refinement, Community of Practice Sync, and PMO Governance Review) with guided ceremony checklists.
- [ ] **ToDo — Security Review:** Conduct a formal security review covering CSV/JSON import sanitization, XSS hardening on standalone HTML presentation exports, URL validation on external methodology/SOP links, and dependency vulnerability auditing.
- [ ] **ToDo — Accessibility Review:** Conduct a comprehensive WCAG 2.1 AA/AAA accessibility audit across keyboard navigation, modal/drawer focus management, ARIA live regions and screen-reader labels, and non-color-only indicators across SVG charts and RAG badges.
- [ ] **ToDo — Design Review:** Conduct an end-to-end Atlassian Design System (ADS) design review covering layout density, typography & badge hierarchy, responsive viewport behavior, and chart ergonomics across Light and Dark themes.
- [x] **Done — Dynamic Quarter Calculation:** Dynamically calculate the active quarter (`CURRENT_QUARTER`), rolling 4-quarter historical results window (`RESULTS_QUARTERS`: `-3Q` through `Current`), and 6-quarter forward planning window (`QUARTERS`: `Current` through `+5Q`) from the current system date instead of static quarter definitions.
- [x] **Done — Outcome Hit-Rate & Work Mix (`Strategic` / `Simplification` / `Resilience` / `KTLO`) on Deliverables + QBR:** Classify deliverables by work-mix category (`Strategic`, `Simplification`, `Resilience`, `KTLO`) and compute Outcome Hit-Rate (`Exceeded` / `Met` vs. `Partial` / `Missed`) across Deliverables and QBR to directly answer *"Are we doing the right balance of work, and is it moving KPIs?"*
- [x] **Done — Stage-to-Outcome & Stage-to-TTM Diagnostic Callouts:** Added automated diagnostic callouts on `Delivery Reviews` and `Ways of Working Improvement` that correlate upstream stage quality with downstream results—proving causality between `IDEATE` quality → Outcome success, and `READY` / `IN PROGRESS` quality → TTM speed.
- [x] **Done — Simplification Tracking (Process Weight / Consultation Bloat Warnings + Action WIP Guard + Verified Action Impact):** Flag RACI consultation bloat / heavy procedure steps, enforce an active Improvement Action WIP guard per team (`≤ 3`), and capture verified post-action RAG/flow impact (`verifiedImpact`) so *"simplifying as we go"* and *"getting better as we go"* are embedded directly into periodic healthcheck rituals.
