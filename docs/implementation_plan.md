# PDLC Compass — Implementation Plan (Final Architecture)

## Goal Description

Build **PDLC Compass**, a client-side web application (**React + Vite + TypeScript + Tailwind CSS**, browser `localStorage`, and **JSON import/export**) for Product Development teams, leaders, and Agile coaches to define, audit, measure, and continuously improve delivery across the **7 PDLC stages**:

`INTAKE` → `BACKLOG` → `IDEATE` → `READY` → `IN PROGRESS` → `DONE` → `RELEASED`

The application organizes delivery around **two complementary hierarchies**—a **Team & Ways of Working hierarchy** (`Portfolios › Journey Labs › Domains › Squads`) and a **Delivery ownership hierarchy** (`Portfolio › Portfolio Epic › Business Epic › Capability › Feature`)—structured cleanly across **Review & Insights**, **Inspect & Adapt**, and **Configure & Govern** workspaces:

0. **Standard Operating Model (SOM), Multi-Level Teams, Jira Mapping & Quarterly OKRs (`Portfolios › Journey Labs › Domains › Squads`)**
   - **Contextual `Selected Scope` Bar (Placed Under Page Title & Description)**: Uses `Portfolio › Journey Lab › Domain › Squad` on Team & Ways of Working screens and `Portfolio › Portfolio Epic › Business Epic › Capability › Feature` on Delivery screens (each offering `All` options + `Display All`).
   - **Clean Level Labels with Contextual Hover Tooltips (No Inline Jira Chip Clutter)**: Every `Portfolio`, `Journey Lab`, `Domain`, and `Squad` badge displays a rich hover tooltip revealing its **Jira Issue Type** (`Portfolio Epic`, `Business Epic`, `Capability`, `Feature`), **guiding focus**, **OKR role**, and **Standard Operating Model blueprint & PMO→COO governance context**.
   - **Standard Operating Model — Role Blueprints & Deviation Governance (`PMO → COO`)**:
     - Each of the 4 levels has a **Standard Blueprint of roles** (with **Agile PMO Lead** explicitly part of the Portfolio-level team).
     - Teams capture **who fills each blueprint role** (with Filled/Vacant visibility).
     - Teams can add **Non-Blueprint Roles** as deviations from the Standard Operating Model; deviations automatically route to the parent **Portfolio PMO** for review and **escalation to the COO** for final approval (`Pending PMO Review` → `Escalated to COO` → `Approved (COO)` / `Rejected`).
   - **Configurable High-Level Stage Goals**: Every `(Level × Stage)` pair (`4 Levels × 7 Stages = 28 goals`) has an editable high-level stage goal description surfaced on the RACI Grid, Onboarding Guide, and Healthchecks.
   - Dedicated **Org Hierarchy & Teams Configurator** driven directly by the global `Selected Scope` bar (`Display All` shows the full 4-column org; selecting a parent scopes child columns strictly to that parent).
   - **Quarterly OKRs & Alignment Manager (Set Against Every Org Level + Parent OKR Mapping)**:
     - Quarter selector dynamically supports the **current quarter and up to 5 quarters in advance** (6 planning quarters total, e.g., `Q4 2026 (Current)` through `Q1 2028 (+5Q)`) and lives contextually inside the Quarterly OKRs screen (not cluttering unrelated screens like Rollup).
     - Portfolios & Journey Labs always include required **TTM** and **TTE** OKRs, and **every level** (`Portfolio`, `Journey Lab`, `Domain`, `Squad`) defines its own quarterly OKRs—each with a **Quarterly Goal (aspirational target)**, **Minimum Expected Value**, direction, unit, and actual value.
     - Child-level OKRs can be **mapped back to Parent Level OKRs** (both when creating an OKR and inline in the table), with parent OKRs displaying live **aligned child OKR counts** for top-down/bottom-up strategic traceability.
     - Deliverables owned by a team in the org structure select their Primary & Secondary OKRs **strictly from the OKRs defined on that owning team**.
     - Active quarterly TTM/TTE thresholds drive 3-tier attainment badges (*Goal Met / Exceeded* / *Minimum Met* / *Below Minimum*) and Trend Chart reference lines across the application, with executive and Results Healthcheck summaries reporting exact counts across those three buckets.
   - **Hierarchical Rollup Dashboard (Collapsed by Default)**: Starts collapsed at the top **Portfolio** level (never auto-expanded to Squads) so users expand down level-by-level on demand (`▶` per row, plus `Expand All` / `Collapse All`).

1. **Ways of Working (Document, Onboard & Audit)**
   - **Decluttered RACI Role × Stage Grid** (`7 Stages` × `Team Roles`):
     - Each stage column header surfaces the active **Named Procedure / Approach** (`Standard` or `Self-Defined`), its **External Documentation Link**, and its linked in-app **SOP Document**.
     - Each `Role × Stage` square displays a crisp **RACI badge (`A`, `R`, `C`, `I`, or `—`)** plus a short 1-line responsibility note.
     - **Single-Accountable Enforcement**: Strictly enforces **exactly one Accountable (`A`) role per `(Stage, Procedure)`** (assigning `A` to a new role automatically demotes the previous `A` to `R` and blocks saving if `A` count ≠ 1).
   - **Named Approach Versioning (Never Numbered)**: Every time an approach is updated, a new **named version** (e.g., `"Discovery Trio Rollout"`, `"Thin-Slicing Reset"`) is recorded with effective date, author, and change summary—providing a full **Audit Log** and feeding key-date markers directly onto the longitudinal trend chart.
   - **Team Onboarding View**: Role-filtered walkthrough for new team members showing their exact responsibilities, active approaches, and linked SOP checklists across all 7 stages (exportable as Markdown).
   - **Stage Success Metrics & Quality Measures Registry**: Define standard success metrics per stage—including built-in **Time to Elaborate (TTE)** (`IDEATE`) and **Time to Market (TTM)** (`IDEATE + READY + IN PROGRESS`)—and weighted **Quality Measures** with High vs. Low quality criteria.

2. **Quality Healthchecks, Flow Trends & Community of Practice (RAG Scoring & Benchmarking)**
   - **Level-Specific Standard + Custom RAG Healthchecks**:
     - Each `(Level × Stage)` includes **3–4 Standard Healthcheck Checks** tailored to Portfolio, Journey Lab, Domain, or Squad teams. **Only Standard Checks** are included in the RAG % Trend Charts, Rollup Matrix, and Cross-Team Comparisons so metrics remain comparable.
     - Teams at any level can also add **unique Custom Self-Improvement Checks** to any stage (clearly badged as *Custom · Self-Improvement Only — Excluded from Charts*) so teams can track internal improvement habits safely without skewing org charts.
   - **Downstream Success Impact Model**: Translates each stage's RAG quality score into predicted success likelihood for proceeding stages (demonstrating how higher upstream quality increases downstream success, complete with an interactive **What-If Simulator**).
   - **Longitudinal Improvement Trend Chart (Flagship Visualization)**:
     - Plots the **percentage of Green vs. Amber vs. Red (100% stacked RAG distribution)** across recorded healthchecks over time to visualize upward improvement.
     - **Overlays `TTM` and `TTE` scores** on a synchronized secondary Y-axis.
     - **Overlays Key Date Markers** for every **Named Approach Version** change so teams can correlate approach updates directly with RAG and TTE/TTM improvements.
   - **Compare & Contrast (Peer Learning Workbench)**: Compare multiple teams side-by-side by stage RAG health, TTE/TTM, and active approaches—automatically surfacing:
     - **Approved Approaches to Try**: Where a peer team scores **Green** using an **Approved** approach you haven't adopted yet.
     - **Apply Existing Approach More Successfully**: Where another team uses the **same** approach/SOP as you but achieves **Green** while you are **Amber/Red**, identifying peers to learn from.

3. **Delivery Reviews & Delivery Healthcheck — Delivery Ownership Hierarchy (`Portfolio › Portfolio Epic › Business Epic › Capability › Feature`)**
   - Strictly separates **Delivery** views (`Portfolio › Portfolio Epic › Business Epic › Capability › Feature`) from **Team & Ways of Working** views (`Portfolio › Journey Lab › Domain › Squad`):
     - Root rows are **Portfolios** (collapsed by default), expanding into owned **Portfolio Epics** (1-N), which expand into owned **Business Epics** (1-N), which expand into owned **Capabilities** (1-N), which expand into owned **Features** (1-N).
     - Uses a dedicated **Delivery Scope** bar (`Portfolio › Portfolio Epic › Business Epic › Capability › Feature` + `Display All`) positioned directly underneath the page Title & Description on Delivery screens.
   - Captures **Deliverable Stage Status** (`INTAKE` → `RELEASED`), **Target Start**, **Target End**, **Due Date**, and **Resolution Date** (with live schedule variance lozenges: *Resolved On Time* / *Past Target* / *Resolved Late* / *In Flight*), plus **Owning Team** (from the org structure) and **1 Primary OKR + multiple Secondary OKRs** restricted strictly to the OKRs owned by that deliverable's owning team.
   - **Stage-Gated Delivery Healthcheck Runner**: Accounts for in-flight deliverables that are not yet completed—setting the deliverable's **Current Stage Status** makes only checks and duration fields **up to and including that status editable**, while all remaining future stages remain **visible in read-only locked preview** (`🔒 Upcoming · Locked`) so teams can see upcoming criteria without prematurely scoring them. Also captures **Outcome Rating**, **Measured Delivery Outcome**, **Lessons Learnt**, and **Recommended Approach Update**.

---

## User Review Required

> [!NOTE]
> **Environment Verified**
> `node v22.23.5` and `npm 12.2.3` are verified working in the workspace.

> [!IMPORTANT]
> **Key Design Decisions to Confirm**
> 1. **Named Approach Versioning UX**: Whenever a user updates a team's approach in the PDLC Grid or updates a linked SOP for a team, the save drawer prompts for a **Named Version** (e.g., `"Trio Discovery Alignment"`) and an effective date (defaulting to today). Numeric-only version names (like `1.0` or `v2`) show a gentle validation hint encouraging descriptive names.
> 2. **Trend Chart Visual Design**: Uses a custom interactive dual-axis SVG chart with **Green % anchored at the bottom** (followed by Amber % and Red % to 100%) so upward improvement is immediately visible, overlaid with **TTM** and **TTE** trend lines (right Y-axis in days) and labeled vertical **Key Date Markers** for Named Approach Versions.
> 3. **Sample Portfolio Option**: Starts cleanly with **"Create Your First Team"** and **"Load Sample Portfolio (3 Teams)"** — the sample portfolio includes 3 realistic teams across 5 historical healthcheck dates, 3 named approach version milestones, pre-linked Approved SOPs, and 4 assessed large work items so every mode (including the RAG + TTM/TTE + Approach Change chart and Compare & Contrast) can be explored immediately if desired.

---

## Architecture Overview

```mermaid
flowchart TB
    subgraph Workspaces["Core Workspaces (Review & Insights · Inspect & Adapt · Configure & Govern)"]
        Review["Review & Insights (Delivery Rollup, Executive QBR, Ways of Working Improvement, Community of Practice, RACI, Onboarding, Delivery Reviews, Ways of Working History)"]
        Inspect["Inspect & Adapt (Ways of Working Healthcheck, Delivery Healthcheck, Results Healthcheck)"]
        Config["Configure & Govern (Organization Structure, Role Blueprint & Roster, Quarterly OKRs & Alignment, Ways of Working & Goals, Data Import/Export)"]
    end

    subgraph Domain["Pure TypeScript Domain & Analytics Engine"]
        Framework["7 PDLC Stages + 6 Default Roles + 42 Standard Cell Approaches + Seeded SOPs"]
        RAGModel["RAG % Aggregator + Downstream Stage Success Propagation Engine"]
        FlowEngine["TTE (IDEATE) & TTM (IDEATE+READY+IN PROGRESS) Calculator"]
        CompareEngine["Cross-Team Compare & Peer Learning Recommender"]
        VersionEngine["Named Approach Version Diff & Timeline Event Mapper"]
        Validator["Zod Schema Validation + JSON Replace/Merge + Markdown Exporters"]
    end

    subgraph Persistence["Client-Side Storage"]
        Store["WorkspaceContext (useReducer + Auto-Save)"]
        LS["localStorage (pdlc-compass:v3)"]
    end

    Workspaces --> Domain
    Workspaces --> Store
    Store --> Validator
    Store <--> LS
```

---

## Proposed Changes

### 1. Project Scaffold & Tooling

#### [NEW] package.json
- **Dependencies**: `react`, `react-dom`, `react-router-dom`, `lucide-react`, `zod`
- **Dev Dependencies**: `vite`, `@vitejs/plugin-react`, `typescript`, `tailwindcss`, `@tailwindcss/vite`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `@types/react`, `@types/react-dom`
- **Scripts**: `dev`, `build`, `preview`, `typecheck`, `test`, `test:run`

#### [NEW] vite.config.ts, tsconfig.json, index.html, .gitignore
Strict TypeScript (`@/*` alias), Tailwind CSS v4 via `@tailwindcss/vite`, Vitest configured with `jsdom` and `@testing-library/jest-dom`.

---

### 2. Domain Schema & Seeded Content

#### [NEW] src/types/pdlc.ts
Complete strongly typed data model:
```ts
export const PDLC_STAGE_IDS = [
  'intake',
  'backlog',
  'ideate',
  'ready',
  'in_progress',
  'done',
  'released',
] as const;

export type StageId = (typeof PDLC_STAGE_IDS)[number];
export type RagScore = 'red' | 'amber' | 'green';
export type ApprovalStatus = 'approved' | 'experimental' | 'draft';
export type RaciValue = 'R' | 'A' | 'C' | 'I' | '';
export type JiraIssueType = 'Portfolio Epic' | 'Business Epic' | 'Capability' | 'Feature';

export interface StageProcedure {
  id: string;
  stageId: StageId;
  name: string;
  sopId: string;
  docUrl?: string; // e.g., external Documentation page URL
  approvalStatus: ApprovalStatus;
  isStandard: boolean;
  /** Keyed by roleId; strictly enforces exactly ONE 'A' (Accountable) per procedure */
  raci: Record<string, RaciValue>;
  roleNotes: Record<string, string>;
}

export interface QuarterlyKpiItem {
  id: string;
  code: string; // Always includes 'TTM' and 'TTE'
  name: string;
  unit: string;
  direction: 'lower_is_better' | 'higher_is_better';
  goal: number;         // Quarterly aspirational target
  minExpected: number;  // Minimum expected threshold
  docUrl?: string;      // Optional link to measurement methodology & OKR documentation
  isBuiltIn?: boolean;
}

export interface QuarterlyKpiSet {
  id: string;
  ownerType: 'portfolio' | 'journey_lab';
  ownerId: string;
  quarter: string; // e.g., 'Q4 2026'
  items: QuarterlyKpiItem[];
}

export interface StageDefinition {
  id: StageId;
  code: string; // INTAKE | BACKLOG | IDEATE | READY | IN PROGRESS | DONE | RELEASED
  order: number;
  purpose: string;
  exitGoal: string;
  accentColor: string;
}

export interface RoleDefinition {
  id: string;
  name: string;
  shortName: string;
  description: string;
  order: number;
}

export interface SopDocument {
  id: string;
  title: string;
  code: string;
  approvalStatus: ApprovalStatus;
  summary: string;
  purpose: string;
  prerequisites: string[];
  steps: string[];
  outputs: string[];
  qualityChecklist: string[];
  antiPatterns: string[];
  externalUrl?: string;
  owner?: string;
  isStandard: boolean;
  updatedAt: string;
}

export interface CellApproach {
  id: string;
  name: string;
  summary: string;
  sopId: string;
  approvalStatus: ApprovalStatus;
  isStandard: boolean;
}

export interface TeamGridCellConfig {
  roleId: string;
  stageId: StageId;
  activeApproachId: string;
  customApproaches: CellApproach[];
}

/** Named (never numbered) version record created whenever a team updates its approach */
export interface ApproachVersion {
  id: string;
  teamId: string;
  name: string; // e.g. "Discovery Trio Rollout", "Thin-Slice Ready Gate"
  effectiveDate: string; // ISO YYYY-MM-DD (plotted as Key Date Marker on trend chart)
  author: string;
  summary: string;
  changedAreas: Array<{
    stageId: StageId;
    roleId?: string;
    previousApproachName?: string;
    newApproachName: string;
    sopId?: string;
  }>;
  createdAt: string;
}

export interface StageMetricDefinition {
  id: string;
  stageId: StageId | 'span_tte' | 'span_ttm';
  spanStages?: StageId[]; // ['ideate'] for TTE, ['ideate', 'ready', 'in_progress'] for TTM
  name: string;
  shortCode?: string; // 'TTE' | 'TTM'
  description: string;
  formula: string;
  unit: string;
  targetValue: number;
  direction: 'lower_is_better' | 'higher_is_better';
  isBuiltInStandard?: boolean;
}

export interface QualityMeasureDefinition {
  id: string;
  stageId: StageId;
  name: string;
  description: string;
  weight: 1 | 2 | 3;
  greenCriteria: string; // High quality definition
  amberCriteria: string; // Partial / inconsistent quality definition
  redCriteria: string;   // Low quality definition
  downstreamImpactNote: string;
}

/** Periodic Team Ways of Working Healthcheck (RAG + TTE/TTM + Stage Metrics) */
export interface HealthcheckRecord {
  id: string;
  teamId: string;
  label: string; // e.g. "Oct 2026 Healthcheck"
  recordedAt: string; // ISO YYYY-MM-DD (X-axis date on trend chart)
  approachVersionId?: string; // Active named approach version at time of check
  facilitator?: string;
  notes: string;
  /** Keyed by QualityMeasureDefinition.id */
  measureRatings: Record<string, { rag: RagScore | null; evidence: string }>;
  /** Keyed by StageMetricDefinition.id */
  metricValues: Record<string, number | null>;
  /** Explicit or stage-derived flow scores for trend overlay */
  tteDays: number | null; // Time in IDEATE
  ttmDays: number | null; // Time through IDEATE + READY + IN PROGRESS
}

/** Delivery Review Item (4-Level 1-N Hierarchy: Portfolio Epic › Business Epic › Capability › Feature) */
export interface WorkItemAssessment {
  id: string;
  level: 'portfolio' | 'lab' | 'domain' | 'squad';
  unitId: string;
  parentWorkItemId: string | null; // 1-N parent-child link up the delivery hierarchy
  title: string;
  referenceKey: string; // e.g. "PF-12", "PUR-44", "PAY-204", "CHK-512"
  status: 'in_flight' | 'completed';
  approachVersionId?: string;
  targetStart?: string;    // ISO YYYY-MM-DD
  targetEnd?: string;      // ISO YYYY-MM-DD
  dueDate?: string;        // ISO YYYY-MM-DD
  resolutionDate?: string; // ISO YYYY-MM-DD (plotted on Ways of Working Improvement when set)
  primaryKpiId: string | null;
  secondaryKpiIds: string[];
  /** Actual stage durations (days) — IDEATE = TTE; IDEATE+READY+IN_PROGRESS = TTM */
  stageDurationsDays: Partial<Record<StageId, number | null>>;
  /** Keyed by QualityMeasureDefinition.id */
  measureRatings: Record<string, { rag: RagScore | null; notes: string }>;
  outcomeRating: 'exceeded' | 'met' | 'on_track' | 'partial' | 'missed';
  outcomeSummary: string;
  lessonsLearned: string;
  recommendedApproachChange?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Portfolio {
  id: string;
  name: string;
  sponsor?: string;
  description?: string;
  createdAt: string;
}

export interface JourneyLab {
  id: string;
  portfolioId: string;
  name: string;
  lead?: string;
  mission?: string;
  createdAt: string;
}

export interface Domain {
  id: string;
  journeyLabId: string;
  name: string;
  lead?: string;
  description?: string;
  createdAt: string;
}

export interface Squad {
  id: string;
  domainId: string;
  name: string;
  leadNames?: string;
  size?: number;
  tags: string[];
  activeVersionId?: string;
  cellConfigs: Record<string, TeamGridCellConfig>;
  createdAt: string;
}

export interface WorkspaceData {
  schemaVersion: 4;
  exportedAt?: string;
  roles: RoleDefinition[];
  sops: SopDocument[];
  metricDefinitions: StageMetricDefinition[];
  qualityMeasures: QualityMeasureDefinition[];
  portfolios: Portfolio[];
  journeyLabs: JourneyLab[];
  domains: Domain[];
  squads: Squad[];
  approachVersions: ApproachVersion[];
  healthchecks: HealthcheckRecord[];
  workItems: WorkItemAssessment[];
}
```

#### [NEW] src/data/stages.ts, src/data/standardGrid.ts, src/data/standardSops.ts, src/data/defaultMetricsAndQuality.ts
- 7 canonical stages (`INTAKE` → `RELEASED`) with TTE (`IDEATE`) and TTM (`IDEATE + READY + IN PROGRESS`) span definitions.
- 6 default roles × 7 stages = **42 pre-populated Standard Approaches**, each linked to a detailed, editable **Standard SOP** (marked `approved`).
- 21+ concrete **Stage Quality Measures** (3 per stage) with explicit **Green (High)**, **Amber (Medium)**, and **Red (Low)** criteria and downstream impact notes.
- Built-in **TTE** and **TTM** definitions plus 14 stage-level success metrics.

#### [NEW] src/data/sampleWorkspace.ts
Rich 1-click **Sample Portfolio (3 Teams)** (*Checkout Squad*, *Growth & Onboarding*, *Platform Core*):
- 5 historical dated healthchecks per team showing clear RAG % upward trajectories and TTM/TTE reductions.
- 3 named Approach Versions per team (e.g., `"Baseline PDLC"`, `"Discovery Trio Rollout"`, `"Thin-Slice Ready Gate"`, `"Trunk-Based Release Shift"`) whose dates align between healthchecks so the Trend Chart's Key Date Markers tell an unmistakable before/after story.
- Overlapping & distinct approaches across teams so **Compare & Contrast** immediately showcases both *"Approved approaches to try"* and *"Same approach applied more successfully by a peer team"*.
- 4 assessed large work items across teams showing upstream RAG → downstream delivery correlation.

---

### 3. Pure Analytics, RAG Trend, Downstream Impact & Compare Engines

#### [NEW] src/lib/qualityModel.ts
- **Direct RAG Distribution Aggregator (No Weighted Scoring)**:
  - `computeRagDistFromCounts(green, amber, red)`: counts Green, Amber, and Red statuses directly and returns exact percentages of total (`greenPct + amberPct + redPct = 100%` via largest-remainder rounding).
  - `computeStandardRagDist(level, ratings)` & `computeStageRagMap(level, ratings)`: calculates overall and per-stage Green / Amber / Red counts and percentages strictly from standard checks (excluding private team custom checks).

#### [NEW] src/lib/trendEngine.ts
- `buildTeamTrendSeries(healthchecks, approachVersions)`:
  - Chronologically merges recorded **Healthchecks** (with `greenPct`, `amberPct`, `redPct`, `tteDays`, `ttmDays`) and **Named Approach Versions** (as date-positioned timeline event markers), computing period-over-period improvement deltas (e.g., `+28% Green`, `-9d TTM`, `-3d TTE`).

#### [NEW] src/lib/compareEngine.ts
- `compareTeams(teams, healthchecks, sops, roles, qualityMeasures)`:
  - Builds a side-by-side matrix of teams across all 7 stages (RAG %, Stage Quality %, TTE, TTM, Active Named Version).
  - Generates **Peer Learning Insights**:
    - **Approved Approaches to Try**: Finds stages where Team A is Amber/Red and Team B is Green using a different **Approved** approach/SOP.
    - **Learn Successful Application**: Finds stages/cells where Team A and Team B share the **same** approach/SOP, yet Team B scores Green while Team A scores Amber/Red.

#### [NEW] src/lib/workItemEngine.ts
- Computes work-item **TTE** (`stageDurationsDays.ideate`) and **TTM** (`ideate + ready + in_progress`), per-stage RAG breakdown, upstream-vs-downstream quality correlation badge, and comparison against the team's average TTE/TTM targets.

#### [NEW] src/lib/storage.ts & src/lib/markdownExport.ts
- Zod schema validation (`schemaVersion: 3`), `localStorage` persistence, JSON export, validated JSON import (**Replace** or **Merge**).
- Markdown exporters for: **SOP Document**, **Role Onboarding Guide**, **Team Audit & Healthcheck Report**, and **Work Item Quality Review**.

---

### 4. Interactive Visualizations & UI Components

#### [NEW] src/components/charts/RagTrendChart.tsx (Flagship Chart)
Custom responsive dual-axis interactive SVG chart styled with ADS palette tokens:
- **Stacked 100% Bar Series (Left Y-Axis: 0–100%)**: Green % at bottom, Amber % middle, Red % top — making upward Green growth unmistakable over time.
- **Color-Matched Overlaid Flow & Target Lines (Right Y-Axis: Days)**:
  - No separate "KPI Lines" toggle—instead, selecting **TTM & Targets** shows the subtle ADS **Blue** actual TTM line together with matching **Blue** dotted/dashed **TTM Goal** & **TTM Min** target lines; selecting **TTE & Targets** shows the subtle ADS **Teal** actual TTE line together with matching **Teal** dotted/dashed **TTE Goal** & **TTE Min** target lines.
- **Optional Resolved Items Overlay (Current Level → Direct Link to Delivery Review)**:
  - Toggleable checkbox (`Resolved Items (N)`) plots every resolved item at the currently focused `(Level, Unit)` by its **Resolution Date** directly along the chart timeline (green dot = resolved on/before Due Date, red dot = resolved past Due Date) and as clickable chips beneath the chart; clicking any marker or chip navigates **directly to that item's Delivery Review** (auto-expanding its parent chain in the Delivery Reviews tree and scrolling to its review details).
- **Clickable Named WoW Version Markers (Vertical Dashed Lines + Interactive Pills)**:
  - Positioned accurately along the time axis for every **Named Ways of Working Version** change (e.g., `📍 Discovery Trio Rollout`). Clicking any chart marker (or milestone pill below the chart) opens a **Version Details Drawer** showing effective date, author, changed stage, change summary, **Before vs. After RAG / TTM / TTE impact** across surrounding healthchecks, and a direct link to **Ways of Working History**.
- **Chart Key / Legend & Consistent ADS RAG Lozenges**:
  - Dedicated **Chart Key** block inside the chart card explaining the RAG bands, Blue TTM + Goal/Min, Teal TTE + Goal/Min, Purple WoW Version markers, and Resolved Item pins.
  - Strictly uniform **Atlassian Design System (ADS) Lozenges** across every screen and inside the Trends chart (3px border-radius, subtle semantic fills + bold uppercase text, no extra dot, and no `R`/`A`/`G` single-letter prefixes—just crisp percentages like `86%`, `10%`, `4%` with accessible tooltips).

#### [NEW] src/components/charts/DownstreamFlowChart.tsx
Horizontal 7-stage pipeline (`INTAKE` → `RELEASED`) showing each stage's RAG badge, weighted Quality %, Predicted Downstream Success %, and Upstream Drag indicators, paired with interactive What-If sliders.

#### [NEW] src/components/layout/AppShell.tsx
Styled strictly using **Atlassian Design System (ADS)** Light & Dark tokens (`#FFFFFF`/`#F7F8F9`/`#172B4D`/`#0C66E4` in Light mode; `#1D2125`/`#161A1D`/`#22272B`/`#B6C2CF`/`#579DFF` in Dark mode), with a **`System` | `Light` | `Dark`** theme switcher in the sidebar footer that **defaults to browser/OS `prefers-color-scheme`** (listening for live OS theme changes and persisting overrides in `localStorage`). Directly underneath each page's Title and Description sits the contextual **`Selected Scope`** bar—automatically displaying **`Portfolio › Journey Lab › Domain › Squad`** on Team & Ways of Working screens and **`Portfolio › Portfolio Epic › Business Epic › Capability › Feature`** on Delivery screens—paired with a left sidebar cleanly split between **Review & Insights**, **Inspect & Adapt**, and **Configure & Govern**:
- **Review & Insights** *(read-first visibility & governance review — ordered broadest to narrowest)*
  - Quarterly Business Review (`/qbr`) — Executive QBR combining (1) OKR attainment counts (**Goals Met / Exceeded**, **Minimums Met**, **Below Minimum**) with 3-quarter historical trends, current quarter & 2-quarter forward projections, (2) Business Epics completed in the quarter (Resolution Date in quarter) alongside Business Epics due in the quarter with no Resolution Date set—both grouped by Portfolio › Portfolio Epic, (3) current quarter Ways of Working Healthcheck overview broken down by **Portfolio** aggregating **Journey Lab** level standard checks as direct Green / Amber / Red counts & percentages, plus one-click **Full-Screen Presentation HTML Export** (standalone 6-slide 16:9 PowerPoint-style deck with keyboard nav, Fullscreen, Light/Dark toggle & Print/PDF)
  - Delivery Rollup (`/`) — Team/WoW hierarchy, collapsed by default at Portfolio level
  - Ways of Working Improvement (`/trends`) — Team/WoW hierarchy with Portfolio/Journey Lab scope + Journey Lab vs. Domain RAG level selector
  - Community of Practice — Peer Benchmarking (`/community`) — Cascading peer comparison across levels
  - Ways of Working (`/ways-of-working`) — Single-target selector (`Level › Default/Team`), read-only review grid with Documentation & SOP links
  - Ways of Working History (`/audit`) — Team/WoW hierarchy
  - Playbooks (`/onboarding`) — Single-target selector (`Level › Default/Team › Role`)
  - Delivery Reviews (`/reviews`) — Delivery hierarchy (`Portfolio › Portfolio Epic › Business Epic › Capability › Feature`) with deliverable stage status, schedule dates, owning-team Primary & Secondary OKRs, outcomes & lessons
- **Inspect & Adapt** *(running periodic healthchecks)*
  - Ways of Working Healthcheck (`/inspect/wow-healthcheck`) — Team/WoW hierarchy (`Portfolio › Journey Lab › Domain › Squad`)
  - Delivery Healthcheck (`/inspect/delivery-healthcheck`) — Delivery hierarchy (`Portfolio › Portfolio Epic › Business Epic › Capability › Feature`) with stage-gated checks
  - Results Healthcheck (`/inspect/results-healthcheck`) — Team/Org hierarchy (`Portfolio › Journey Lab › Domain › Squad`) capturing current KPI values & commentary against team OKRs, with live attainment RAG lozenges, 4-quarter trajectory, and editing across the **current quarter and last 3 quarters**
- **Configure & Govern** *(setup & administration)*
  - Organization Structure (`/configure/organization`)
  - Role Blueprint & Roster (`/configure/blueprint`) — Standard Operating Model blueprints + PMO → COO deviations
  - Quarterly OKRs & Alignment (`/configure/okrs`) — Contextual Quarter selector + TTM/TTE & team OKRs across all org levels + Parent OKR mapping
  - Ways of Working & Stage Goals (`/configure/ways-of-working`) — Editable procedures, Documentation links, Single-Accountable RACI, Named Version publishing, and per-level Stage Goals
  - Data Import / Export (`/configure/data`)

---

### 5. Page-by-Page Capabilities

1. **PortfolioRollupPage (`/`)**: Hierarchical 7-stage RAG rollup matrix (**Portfolios › Journey Labs › Domains › Squads**) with cascading Portfolio/Lab/Domain filters, expandable tree rows, rolled-up TTE/TTM & predicted release success, and clean onboarding (Configure Org / Create First Squad or Load Sample Organization).
2. **OrgHierarchyPage (`/organization`)**: 4-column cascading configurator (`Portfolios` | `Journey Labs` | `Domains` | `Squads`) with full create, edit, re-parent/move, and delete workflows (plus cascading cleanup warnings).
2. **WaysOfWorkingGridPage (`/ways-of-working`)**:
   - Top **TTE (`IDEATE`)** and **TTM (`IDEATE + READY + IN PROGRESS`)** span brackets aligned directly over the 7 stage columns.
   - Interactive `Roles × 7 Stages` grid showing Standard vs. Self-Defined approach name, Approval badge, and direct clickable **SOP link**.
   - Cell Drawer to inspect Standard Approach, create/select a **Self-Defined Named Approach**, link/author an **SOP**, and save under a **Named Approach Version** (never numbered, with effective date & summary).
3. **OnboardingPage (`/ways-of-working/onboarding`)**: Select a Role (e.g., *Software Engineer* or *Product Manager*) to render a clean, printable/Markdown-exportable **New Team Member Onboarding Guide** walking left-to-right from `INTAKE` to `RELEASED` with every active approach, SOP checklist, and stage quality expectations.
4. **AuditHistoryPage (`/ways-of-working/audit`)**: Chronological audit trail of every **Named Approach Version** for the team (or across all teams), showing exact changes, author, effective date, and linked SOPs.
5. **HealthcheckDashboardPage (`/healthcheck`)**:
   - Features the **RAG % + TTM/TTE + Named Approach Version Markers Trend Chart** front and center.
   - Latest Healthcheck RAG summary cards + historical check-in table (click to view/edit/delete any check-in).
6. **RunHealthcheckPage (`/healthcheck/new`)**:
   - Guided 7-stage facilitator flow: click **Red / Amber / Green** buttons against each stage's Quality Measures (with visible Green/Amber/Red criteria + evidence notes), enter **TTE**, **TTM**, and stage success metrics, preview live RAG % & downstream impact, and save as a dated Healthcheck Record.
7. **CompareTeamsPage (`/healthcheck/compare`)**:
   - Pick 2–4 teams to compare side-by-side across all 7 stages (RAG bars, TTE/TTM, active Named Version).
   - **Peer Learning Recommendations**: Automatically separates **"Approved Approaches to Try"** from **"Teams Applying Your Same Approach More Successfully"** with direct links to inspect SOPs or adopt approaches.
8. **WorkItemsPage & WorkItemDetailPage (`/work-items`)**:
   - Log and assess each **Large Piece of Work** processed through a team's named approach version.
   - Enter stage durations (`IDEATE` → auto TTE; `IDEATE + READY + IN PROGRESS` → auto TTM), rate every stage's Quality Measures (**Red / Amber / Green**), visualize how upstream stage RAG impacted downstream stages for that initiative, capture lessons learned, and optionally launch an approach update from lessons learned.
9. **FrameworkSettingsPage (`/framework`)**: Customize the **Stage Success Metrics** (with built-in TTE & TTM definitions), edit/add **Stage Quality Measures** (Green/Amber/Red criteria & weights), and manage **Team Roles**.
10. **DataSettingsPage (`/data`)**: Zod-validated JSON Import/Export (Replace or Merge), Markdown exports, Sample Portfolio loader, and Workspace reset.

---

## Verification Plan

### Automated Tests
1. **Type-Checking**:
   ```bash
   npm run typecheck
   ```
2. **Unit & Integration Test Suite (Vitest + React Testing Library)**:
   ```bash
   npm run test:run
   ```
   - `src/lib/__tests__/qualityModel.test.ts` — RAG percentage calculations, weighted stage quality scores, monotonic downstream success propagation, and What-If simulation.
   - `src/lib/__tests__/trendEngine.test.ts` — longitudinal RAG % series, TTE/TTM alignment, and Named Approach Version date marker placement + improvement deltas.
   - `src/lib/__tests__/compareEngine.test.ts` — multi-team comparison and peer-learning detection (*Approved approaches to try* vs. *Same approach applied more successfully*).
   - `src/lib/__tests__/workItemEngine.test.ts` — work-item TTE (`IDEATE`) and TTM (`IDEATE + READY + IN PROGRESS`) calculations and RAG stage summaries.
   - `src/lib/__tests__/storage.test.ts` — Zod validation, named-version constraint checks, `localStorage` persistence, and Replace vs. Merge import.
   - `src/__tests__/App.integration.test.tsx` — end-to-end UI tests covering all 3 modes:
     1. Ways of Working: Role × Stage grid → self-define named approach → link SOP → publish Named Approach Version → verify Audit Log & Onboarding Guide.
     2. Quality Healthcheck: Run RAG healthcheck with TTE/TTM → verify Trend Chart updates with RAG %, TTE/TTM, and Approach Version date markers → verify Compare & Contrast insights.
     3. Work Item Assessment: Assess a large piece of work across the 7 stages → verify derived TTE/TTM & RAG summary.
3. **Production Build**:
   ```bash
   npm run build
   ```

### Manual Verification
1. Run `npm run dev` and inspect all workspaces (**Review & Insights**, **Inspect & Adapt**, and **Configure & Govern**) in both Light and Dark themes.
2. **Ways of Working**: Update a stage procedure with a Documentation link & SOP, save as a **Named Version** (e.g., `"Discovery Trio Refresh"`), verify it appears in Ways of Working History, Playbooks, and as a clickable milestone marker on Ways of Working Improvement.
3. **Healthchecks & Trends**: Run a **Ways of Working Healthcheck** and a **Results Healthcheck** (across current and previous 3 quarters), verify the **Ways of Working Improvement** chart and **Quarterly Business Review** update cleanly, and export the standalone 6-slide HTML presentation deck.
4. **Delivery Reviews & Healthcheck**: Create and run a stage-gated **Delivery Healthcheck** on an in-flight deliverable, verify future stages remain visible but locked, owning-team OKR restriction holds, and resolved items plot on Ways of Working Improvement and group under **Portfolio › Portfolio Epic › Business Epic** in QBR.
5. Verify full persistence across page reload and round-trip JSON Export → Clear → JSON Import.
