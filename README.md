# PDLC Compass

**PDLC Compass** is a Product Development Lifecycle (PDLC) governance, continuous improvement, and executive reporting workbench built for Product Development teams, delivery leaders, Agile coaches, and portfolio executives.

It connects **Ways of Working (RACI, SOPs & Named Versions)**, **Delivery Reviews (Portfolio Epics → Features)**, **Quarterly OKRs & KPI Results**, and **Executive Quarterly Business Reviews (QBR)** across the 7 canonical PDLC stages—styled with the **Atlassian Design System (ADS)** in Light, Dark, and System-default themes.

---

## The 7 PDLC Stages & Flow Spans

```text
INTAKE  →  BACKLOG  →  IDEATE  →  READY  →  IN PROGRESS  →  DONE  →  RELEASED
                       └─ TTE ─┘
                       └─────────────── TTM ───────────────┘
```

- **Time to Elaborate (TTE)**: Elapsed time in `IDEATE`
- **Time to Market (TTM)**: Elapsed time across `IDEATE + READY + IN PROGRESS`

---

## Dual Organizational & Delivery Hierarchies

PDLC Compass deliberately separates **Team & Operating Model governance** from **Delivery ownership**, automatically switching the contextual **Selected Scope** bar beneath every page's title and description:

| Context | Hierarchy Construct | Used Across |
| :--- | :--- | :--- |
| **Team & Ways of Working** | `Portfolio › Journey Lab › Domain › Squad` | Quarterly Business Review, Delivery Rollup, Ways of Working Improvement, Community of Practice, Ways of Working, Ways of Working History, Playbooks, Ways of Working Healthcheck, Results Healthcheck, Org & Role Blueprint, Quarterly OKRs |
| **Delivery Ownership** | `Portfolio › Portfolio Epic › Business Epic › Capability › Feature` | Delivery Reviews, Delivery Healthcheck |

> Hovering any level lozenge reveals its mapped Jira Issue Type (`Portfolio Epic`, `Business Epic`, `Capability`, `Feature`), guiding focus, OKR role, and Standard Operating Model governance context.

---

## Key Capabilities

### Review & Insights *(Read-First Visibility & Executive Reporting — Broadest to Narrowest)*
- **Quarterly Business Review (QBR)**: Executive view combining (1) OKR attainment counts (**Goals Met / Exceeded**, **Minimums Met**, and **Below Minimum**) across 3 historical quarters, the current quarter, and 2 projected quarters—with an OKR scope toggle (**Portfolio & Lab OKRs** vs. **All Org Levels**) so the Headline Strip, 6-quarter stacked chart, Scorecard Table, and presentation slides reconcile 100%, (2) Business Epics completed in the quarter (Resolution Date in quarter) alongside Business Epics due in the quarter with no Resolution Date set—both grouped by `Portfolio › Portfolio Epic`, and (3) current quarter Ways of Working Healthcheck overview broken down by **Portfolio** (aggregating Journey Lab level standard checks as direct Green / Amber / Red counts and percentages)—with one-click **Full-Screen PowerPoint-Style HTML Presentation Export** (6 standalone 16:9 slides with keyboard nav, fullscreen mode, Light/Dark toggle, and Print/PDF).
- **Delivery Rollup**: Expandable 4-level guiding team matrix (collapsed by default at the Portfolio level) showing clean 100% stacked RAG bars with exception-first captions per stage (full Green / Amber / Red counts & percentages on hover), clickable open Improvement Action indicators, TTE, and TTM against active quarterly OKR targets.
- **Ways of Working Improvement**: 100% stacked standard healthcheck RAG distribution over time with a **Show RAGs For** level selector (e.g., select a Portfolio or Journey Lab and view either **Journey Lab Level** or **Domain Level** RAG trends—plus Portfolio Level when viewing a Portfolio), a **PDLC Stage drilldown filter** (`All 7 Stages` or any individual stage), an **Active Improvement Actions** panel, color-matched TTM (Blue) and TTE (Teal) flow & target lines, clickable **Named Ways of Working Version** markers (showing Before vs. After impact), optional **Resolved Items** plotted at the active RAG level (linking directly to their Delivery Review), and a built-in Chart Key.
- **Community of Practice (Peer Benchmarking)**: Compares sibling teams within the selected scope (`All Portfolios` → Portfolios; single `Portfolio` → Journey Labs; single `Journey Lab` → Domains; single `Domain` → Squads) using compact stacked RAG bars and Custom vs. Default procedure badges, surfacing automated **Peer Learning Highlights** (**Approved Procedures to Adopt** and **Peer Coaching Matches**) with one-click SOP inspection and **`🎯 Log Adoption / Coaching Action`** buttons.
- **Ways of Working**: Decluttered `Role × Stage` RACI matrix with single-Accountable (`A`) enforcement, Documentation links, and in-app SOP checklists (supporting both Default Ways of Working and individual teams, sharing read context with **Ways of Working History** and **Playbooks**).
- **Ways of Working History**: Chronological history of descriptively named (never numbered) Ways of Working updates for individual teams and Default Ways of Working.
- **Playbooks**: Role-filtered actionable guides across all 7 PDLC stages (`All 7 Stages` or `Active Only · A/R`) with in-app **SOP Checklist** drawers, rostered **Key Stage Collaborators**, **"What Good Looks Like"** quality criteria, stage goals, and RACI responsibilities (supporting both Default Ways of Working and individual teams).
- **Delivery Reviews**: Collapsible 1-N parent-child delivery hierarchy (`Portfolio › Portfolio Epic › Business Epic › Capability › Feature`) with quick status filters (`In Flight`, `At Risk / Late`, `Missing Outcome`), compact stage RAG pipeline bars, Schedule & Resolution dates, owning-team Primary & Secondary OKRs, outcomes, lessons learnt, and one-click promotion of recommended approach changes into Improvement Actions or Ways of Working updates.

### Inspect & Adapt *(Periodic Healthchecks)*
- **Ways of Working Healthcheck**: Enforces explicit **single-team selection** (no default team selected and no multi-team/`All` selection) and assesses strictly that team's level-specific standard checks (charted) plus private team **Custom Self-Improvement Checks** (excluded from charts), without exposing or editing TTM/TTE goals. Captures Check-in Date, Label, Facilitator, previous check-in RAG indicator per check, inline evidence notes on Amber/Red checks, and carried-forward + new **Improvement Actions** (Stage, Owner, Target Date, Open/Done) to close the Inspect → Adapt loop.
- **Delivery Healthcheck**: Stage-gated deliverable assessment accounting for in-flight work—setting the deliverable's stage status makes checks up to that stage editable while future stages remain visible in read-only locked preview. OKR selection is restricted strictly to the owning team's OKRs (preventing duplicate Primary/Secondary selection).
- **Results Healthcheck**: Captures KPI actuals and commentary against team OKRs with live RAG attainment, collapsible team cards, `⚡ Live Telemetry` vs. `✎ Override` (+ one-click reset) transparency, persisted timestamped snapshots, and 4-quarter trajectory across the **current quarter and previous 3 quarters**.

### Configure & Govern *(Setup & Administration)*
- **Organization Structure**: 4-column cascading configurator (`Portfolios › Journey Labs › Domains › Squads`).
- **Role Blueprint & Roster**: Standard Operating Model role blueprints per level (using Agile/SAFe role names) plus a unified **Governance Deviation Queue** for **Non-Blueprint Role Deviations** (`Portfolio Agile PMO → COO` approval workflow).
- **Quarterly OKRs & Alignment**: Set OKRs across every level of the org structure for the **current quarter and up to 5 quarters in advance** (with `Planned` status for future quarters), including a visual **OKR Alignment Tree**, **Orphan OKR** detection, Quarterly Goals, Minimum Expected values, upward parent OKR mapping, and optional **Measurement Methodology & Documentation URLs** surfaced across OKR management, Results Healthcheck, and QBR.
- **Ways of Working & Stage Goals**: Configure procedures, Documentation links, Single-Accountable RACI, Named Approach Versions, and editable per-level Stage Goals.

---

## Repository Structure

```text
pdlc-compass/
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.md
│   │   └── feature_request.md
│   └── pull_request_template.md
├── docs/
│   ├── architecture.md            # Domain model, dual hierarchies & scoring rules
│   └── implementation_plan.md     # Full React + Vite + TypeScript + Tailwind blueprint
├── mockup/
│   └── pdlc-compass-mockup.html   # Zero-dependency interactive prototype
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE
└── README.md
```

---

## Try the Interactive Prototype Now

The interactive prototype is completely self-contained and requires no build step or backend:

1. Clone the repository:
   ```bash
   git clone https://github.com/prodbrett/pdlc-compass.git
   cd pdlc-compass
   ```
2. Open [`mockup/pdlc-compass-mockup.html`](mockup/pdlc-compass-mockup.html) directly in any modern browser (Chrome, Edge, Firefox, or Safari).
3. Explore all views across **Review & Insights**, **Inspect & Adapt**, and **Configure & Govern**, switch between **System / Light / Dark** themes in the sidebar footer, and test **Quarterly Business Review › Export Presentation (HTML)**.

---

## Roadmap

- [x] Domain model, 7-stage PDLC framework, dual hierarchies, Goals alignment, and Atlassian Design System styling
- [x] Full interactive HTML prototype (`mockup/pdlc-compass-mockup.html`) including QBR presentation export
- [x] Production **React + Vite + TypeScript + Tailwind CSS** client-side application with `localStorage` persistence and Zod-validated state hydration (see [`docs/implementation_plan.md`](docs/implementation_plan.md))
- [x] Automated unit & integration Acceptance Criteria test suite (Vitest + React Testing Library)
- [x] Unified CSV template export & bulk CSV import across all Configure & Govern sections (Organization Structure, Role Blueprint & Roster, Quarterly Goals, Ways of Working, and Deliverables)
- [x] Active User session display, Roster User switcher with automatic team filtering across screens, and unrestricted `Administrator` mode
- [ ] **ToDo: Role-Based Access Control (RBAC)** — Enforce granular view, edit, and governance approval permissions (e.g., PMO → COO approvals, Default Blueprint administration, team-scoped healthchecks) based on the active logged-in user's role and Administrator privileges
- [ ] **ToDo: Inline Help Documentation** — Contextual in-app help guides, metric & formula explainers, and a slide-over Help reference drawer for every screen
- [ ] **ToDo: Dynamic Highlighting of Pages for Current User's Role** — Visually highlight and recommend sidebar views and workflows tailored to the currently logged-in user's role
- [x] **Mapping of Pages to Support Agile Events (`FEAT-29`)** — Define a Key Agile Event (with cadence and internal in-app page or external URL deep-linking) alongside each PDLC stage SOP, plus a configurable All-Stages Retrospective Event across Ways of Working, Ways of Working & Stage Goals, and Playbooks
- [ ] **ToDo: Security Review** — Audit CSV/JSON import sanitization, HTML presentation export escaping, external documentation URL validation, and dependency security
- [ ] **ToDo: Accessibility Review** — Conduct a full WCAG 2.1 AA/AAA accessibility audit across keyboard navigation, focus management, ARIA semantics, and SVG chart accessibility
- [x] **Design Review (`FEAT-31`)** — End-to-end Atlassian Design System (ADS) alignment of 4px/8px spacing grid, Light/Dark elevation shadows, typography hierarchy, sidebar active indicator, button hover/active/disabled states, table row hover & `tabular-nums`, and responsive layouts
- [x] Dynamic Quarter Calculation — Dynamically calculate the active quarter, historical results window, and forward planning quarters from the current date instead of static quarter definitions
- [x] Outcome Hit-Rate & Work Mix (`Strategic` / `Simplification` / `Resilience` / `KTLO`) on Deliverables + QBR — Classify deliverables by investment category and surface Outcome Hit-Rate alongside Work Mix distribution on Deliverables and QBR to answer *"Are we doing the right balance of work, and is it moving KPIs?"*
- [x] Stage-to-Outcome & Stage-to-TTM Diagnostic Callouts — Surface automated diagnostic callouts on Delivery Reviews and Ways of Working Improvement proving causality between `IDEATE` quality → Outcome success, and `READY` / `IN PROGRESS` quality → TTM speed
- [x] Simplification Tracking (Process Weight / Consultation Bloat Warnings + Action WIP Guard + Verified Action Impact) — Embed *"simplifying as we go"* and *"getting better as we go"* directly into periodic Ways of Working and healthcheck rituals

---

## Documentation

- [Architecture & Domain Guide](docs/architecture.md)
- [Implementation Plan](docs/implementation_plan.md)
- [Contributing Guidelines](CONTRIBUTING.md)
- [Changelog](CHANGELOG.md)

## License

Released under the [MIT License](LICENSE).
