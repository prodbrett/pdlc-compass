# PDLC Compass — Architecture & Domain Guide

This document summarizes the core domain constructs, governance invariants, and analytical models powering **PDLC Compass**. For the full TypeScript schema, component breakdown, and test strategy for the upcoming React + Vite build, see [implementation_plan.md](implementation_plan.md).

---

## 1. Dual Hierarchies & Contextual Scope

PDLC Compass separates **organizational governance** from **work delivery ownership**:

```mermaid
flowchart LR
    subgraph Org["Team & Ways of Working Hierarchy"]
        P["Portfolio"] --> JL["Journey Lab"] --> D["Domain"] --> S["Squad"]
    end

    subgraph Del["Delivery Ownership Hierarchy (1-N)"]
        DP["Portfolio"] --> PE["Portfolio Epics"] --> BE["Business Epics"] --> C["Capabilities"] --> F["Features"]
    end

    P -. owns .-> PE
    JL -. owns .-> BE
    D -. owns .-> C
    S -. owns .-> F
```

- Every page renders a contextual **Selected Scope** bar directly beneath its Title & Description:
  - **Team & Ways of Working views** cascade through `Portfolio › Journey Lab › Domain › Squad` (+ `Display All`).
  - **Delivery views** (`Delivery Reviews` and `Delivery Healthcheck`) cascade through `Portfolio › Portfolio Epic › Business Epic › Capability › Feature` (+ `Display All`).
- Expandable trees (**Delivery Rollup**, **Delivery Reviews**, **Delivery Healthcheck**) start **collapsed at the Portfolio level** by default and auto-expand only when the user drills down or narrows the scope.

---

## 2. The 7 PDLC Stages & Flow Metrics

All 4 organizational levels share the same 7-stage lifecycle with level-specific **High-Level Stage Goals** and **3–4 Standard Healthcheck Checks per stage**:

1. `INTAKE`
2. `BACKLOG`
3. `IDEATE` *(Time to Elaborate — **TTE**)*
4. `READY`
5. `IN PROGRESS` *(IDEATE + READY + IN PROGRESS = Time to Market — **TTM**)*
6. `DONE`
7. `RELEASED`

---

## 3. Core Governance & Scoring Invariants

| Domain Area | Enforced Rule |
| :--- | :--- |
| **RACI Accountability** | Strictly **1 Accountable (`A`)** role per `(Stage, Procedure)`. Reassigning `A` automatically shifts the previous `A` to `R`. |
| **Ways of Working Versioning** | Every update publishes a **descriptively Named Version** (numeric-only names like `v1.0` are rejected). Named versions appear in Ways of Working History and as clickable milestones on Ways of Working Improvement. |
| **Role Blueprint Deviations** | Non-blueprint roles route from the parent **Portfolio Agile PMO Lead** (`Pending PMO`) → **Escalated to COO** → **Approved (COO)** / **Rejected**. |
| **Standard vs. Custom Checks** | Only **Standard Healthcheck Checks** feed RAG % trend charts, rollups, and peer comparisons. **Custom Self-Improvement Checks** remain private to the team and are excluded from all charts. |
| **Strict Team-Level Scoping (No Child Leak)** | Across Ways of Working screens, selecting a Portfolio, Journey Lab, Domain, or Squad displays strictly that team's own level-specific checks (excluding child teams). Write/assessment screens (**Ways of Working Healthcheck** and **Ways of Working & Stage Goals**) enforce a strict blank-slate single-target reset on every visit (no `All`, no pre-selected default team); read screens (**Ways of Working**, **Ways of Working History**, and **Playbooks**) share a persistent single-target selection (including each level's **Default Ways of Working**) so switching between them preserves context. TTM/TTE goals are hidden/non-editable on Ways of Working Healthcheck. |
| **Stage-Gated Delivery Healthcheck** | Deliverables track their current stage status (`INTAKE` → `RELEASED`). Only stages up to and including the current status are editable; future stages remain visible in read-only locked preview. |
| **Owning-Team OKR Restriction** | Every deliverable is owned by a team in the org structure. Its **1 Primary OKR** and **multiple Secondary OKRs** are restricted strictly to the OKRs defined against that owning team. |
| **Quarter Windows** | **Quarterly OKRs & Alignment** supports the **current quarter + up to 5 quarters in advance** (6 quarters). **Results Healthcheck** supports editing KPI actuals for the **current quarter + previous 3 quarters** (4 quarters). **Quarterly Business Review** plots **previous 3 quarters + current quarter + 2-quarter forward projection** (6 quarters). |

---

## 4. Direct RAG Distribution & Measurement Model

PDLC Compass deliberately avoids opaque weighted scores in favor of transparent, directly verifiable counts and percentages:

- **Ways of Working Healthchecks**: For any team, stage, or rolled-up scope, standard checks are counted directly as **Green**, **Amber**, and **Red** statuses and expressed as percentages of the total statuses between them (`Green % + Amber % + Red % = 100%` via largest-remainder rounding). Custom team self-improvement checks are excluded from charts and rollups.
- **OKR Attainment**: Each measured OKR is classified into one of three clear buckets and reported by exact count across quarters:
  - **Goals Met / Exceeded** (Green)
  - **Minimums Met** (Amber — met Minimum Expected threshold, below Goal)
  - **Below Minimum** (Red — missed Minimum Expected threshold)
- **Quarter Business Epics Delivery**: Reported as two explicit counts grouped by `Portfolio › Parent Portfolio Epic`:
  1. **Completed in Quarter**: Business Epics whose `resolutionDate` falls inside the selected quarter.
  2. **Due in Quarter (Unresolved)**: Business Epics whose `dueDate` falls inside the selected quarter with no `resolutionDate` set.

---

## 5. Executive QBR & Full-Screen Presentation Export

**Review & Insights › Quarterly Business Review** aggregates:
1. **OKR Attainment Counts & 6-Quarter Trajectory**: Stacked OKR count chart (`Goals Met / Exceeded`, `Minimums Met`, `Below Minimum`) across `-3Q`, `-2Q`, `-1Q`, `Current`, and momentum-projected `+1Q` / `+2Q` quarters.
2. **Quarter Business Epics (Completed vs. Due & Unresolved)**: Counts and grouped tables (`Portfolio › Parent Portfolio Epic`) for Business Epics with `resolutionDate` in the selected quarter alongside Business Epics with `dueDate` in the selected quarter and no `resolutionDate` set.
3. **Ways of Working Healthcheck Overview (By Portfolio)**: Broken down by **Portfolio**, aggregating only the **Journey Lab** level standard checks under each Portfolio (7-stage and overall direct Green / Amber / Red counts & percentages, average Journey Lab flow timings, recent Named WoW Versions, and Operating Model fill/deviation metrics).

Exporting generates a **zero-dependency, 6-slide 16:9 HTML presentation** supporting keyboard navigation, browser fullscreen (`F`), Light/Dark theme switching, and landscape Print/PDF output.
