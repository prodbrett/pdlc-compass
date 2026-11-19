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
| **Team & Ways of Working** | `Portfolio › Journey Lab › Domain › Squad` | Delivery Rollup, Quarterly Business Review, Flow & RAG Trends, Community of Practice, Ways of Working (RACI), Onboarding Playbook, Version Audit Log, Ways of Working Healthcheck, Results Healthcheck, Org & Role Blueprint, Quarterly OKRs |
| **Delivery Ownership** | `Portfolio › Portfolio Epic › Business Epic › Capability › Feature` | Delivery Reviews, Delivery Healthcheck |

> Hovering any level lozenge reveals its mapped Jira Issue Type (`Portfolio Epic`, `Business Epic`, `Capability`, `Feature`), guiding focus, OKR role, and Standard Operating Model governance context.

---

## Key Capabilities

### Review & Insights *(Read-First Visibility & Executive Reporting)*
- **Delivery Rollup**: Expandable 4-level guiding team matrix (collapsed by default at the Portfolio level) showing stage RAG scores, TTE, and TTM against active quarterly OKR targets.
- **Quarterly Business Review (QBR)**: Executive view combining (1) OKR delivery with 3-quarter historical trends, current quarter attainment, and 2-quarter forward projections, (2) Business Epics completed in the quarter by Resolution Date grouped by `Portfolio › Portfolio Epic`, and (3) current quarter Ways of Working Healthcheck overview—with one-click **Full-Screen PowerPoint-Style HTML Presentation Export** (6 standalone 16:9 slides with keyboard nav, fullscreen mode, Light/Dark toggle, and Print/PDF).
- **Flow & RAG Trends**: 100% stacked standard healthcheck RAG distribution over time with color-matched TTM (Blue) and TTE (Teal) flow & target lines, clickable **Named Ways of Working Version** markers (showing Before vs. After impact), optional **Resolved Items** plotted at the current level (linking directly to their Delivery Review), and a built-in Chart Key.
- **Community of Practice (Peer Benchmarking)**: Compares sibling teams within the selected scope to surface approved procedures worth adopting or peers achieving stronger outcomes with the same procedure.
- **Ways of Working (RACI) & Onboarding Playbook**: Decluttered `Role × Stage` RACI matrix with single-Accountable (`A`) enforcement, Documentation links, in-app SOP checklists, and role-filtered onboarding guides.
- **Delivery Reviews**: Collapsible 1-N parent-child delivery hierarchy (`Portfolio › Portfolio Epic › Business Epic › Capability › Feature`) tracking Stage Status, Target Start/End, Due Date, Resolution Date, owning-team Primary & Secondary OKRs, stage RAG quality, outcomes, and lessons learnt.
- **Version Audit Log**: Chronological audit trail of descriptively named (never numbered) Ways of Working updates.

### Inspect & Adapt *(Periodic Healthchecks)*
- **Ways of Working Healthcheck**: 3–4 level-specific standard checks per stage (charted & rolled up) plus private team **Custom Self-Improvement Checks** (explicitly excluded from charts and rollups).
- **Delivery Healthcheck**: Stage-gated deliverable assessment accounting for in-flight work—setting the deliverable's stage status makes checks up to that stage editable while future stages remain visible in read-only locked preview. OKR selection is restricted strictly to the owning team's OKRs.
- **Results Healthcheck**: Captures current KPI values and commentary against team OKRs with live RAG attainment and 4-quarter trajectory, editable across the **current quarter and previous 3 quarters**.

### Configure & Govern *(Setup & Administration)*
- **Organization Structure**: 4-column cascading configurator (`Portfolios › Journey Labs › Domains › Squads`).
- **Role Blueprint & Roster**: Standard Operating Model role blueprints per level (using Agile/SAFe role names) plus **Non-Blueprint Role Deviations** governed via `Portfolio Agile PMO → COO` approval workflow.
- **Quarterly OKRs & Alignment**: Set OKRs across every level of the org structure for the **current quarter and up to 5 quarters in advance**, with Quarterly Goals, Minimum Expected values, and upward parent OKR mapping.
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

- [x] Domain model, 7-stage PDLC framework, dual hierarchies, OKR/KPI alignment, and Atlassian Design System styling
- [x] Full interactive HTML prototype (`mockup/pdlc-compass-mockup.html`) including QBR presentation export
- [ ] Production **React + Vite + TypeScript + Tailwind CSS** client-side application with `localStorage` persistence and Zod-validated JSON import/export (see [`docs/implementation_plan.md`](docs/implementation_plan.md))
- [ ] Automated unit & integration test suite (Vitest + React Testing Library)

---

## Documentation

- [Architecture & Domain Guide](docs/architecture.md)
- [Implementation Plan](docs/implementation_plan.md)
- [Contributing Guidelines](CONTRIBUTING.md)
- [Changelog](CHANGELOG.md)

## License

Released under the [MIT License](LICENSE).
