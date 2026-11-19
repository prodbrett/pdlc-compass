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
| **Ways of Working Versioning** | Every update publishes a **descriptively Named Version** (numeric-only names like `v1.0` are rejected). Named versions appear in the Version Audit Log and as clickable milestones on Flow & RAG Trends. |
| **Role Blueprint Deviations** | Non-blueprint roles route from the parent **Portfolio Agile PMO Lead** (`Pending PMO`) → **Escalated to COO** → **Approved (COO)** / **Rejected**. |
| **Standard vs. Custom Checks** | Only **Standard Healthcheck Checks** feed RAG % trend charts, rollups, and peer comparisons. **Custom Self-Improvement Checks** remain private to the team and are excluded from all charts. |
| **Stage-Gated Delivery Healthcheck** | Deliverables track their current stage status (`INTAKE` → `RELEASED`). Only stages up to and including the current status are editable; future stages remain visible in read-only locked preview. |
| **Owning-Team OKR Restriction** | Every deliverable is owned by a team in the org structure. Its **1 Primary OKR** and **multiple Secondary OKRs** are restricted strictly to the OKRs defined against that owning team. |
| **Quarter Windows** | **Quarterly OKRs & Alignment** supports the **current quarter + up to 5 quarters in advance** (6 quarters). **Results Healthcheck** supports editing KPI actuals for the **current quarter + previous 3 quarters** (4 quarters). **Quarterly Business Review** plots **previous 3 quarters + current quarter + 2-quarter forward projection** (6 quarters). |

---

## 4. Downstream Success Propagation Model

Each stage's Standard Checks convert RAG ratings (`Green = 100`, `Amber = 55`, `Red = 15`, weighted by check weight `1–3`) into a **Stage Quality %**. Proceeding stages inherit upstream readiness:

- Stage 0 (`INTAKE`): `predictedSuccess = stageQuality`
- Stage $i > 0$:
  $$\text{upstream}_i = 0.65 \cdot \text{predictedSuccess}_{i-1} + 0.35 \cdot \overline{\text{stageQuality}}_{0..i-1}$$
  $$\text{predictedSuccess}_i = 0.55 \cdot \text{stageQuality}_i + 0.45 \cdot \text{upstream}_i$$

This illustrates directly how low upstream quality in `INTAKE`, `IDEATE`, or `READY` drags down build (`IN PROGRESS`) and `RELEASED` outcomes.

---

## 5. Executive QBR & Full-Screen Presentation Export

**Review & Insights › Quarterly Business Review** aggregates:
1. **OKR Delivery & 6-Quarter Trajectory**: `-3Q`, `-2Q`, `-1Q`, `Current`, and momentum-projected `+1Q` / `+2Q` values evaluated against planned OKR Goals.
2. **Completed Business Epics**: Filtered by `resolutionDate` falling inside the selected quarter and grouped cleanly under `Portfolio › Parent Portfolio Epic`.
3. **Ways of Working Healthcheck Overview**: 7-stage average quality, standard RAG distribution, flow timings, recent Named WoW Versions, and Operating Model fill/deviation metrics.

Exporting generates a **zero-dependency, 6-slide 16:9 HTML presentation** supporting keyboard navigation, browser fullscreen (`F`), Light/Dark theme switching, and landscape Print/PDF output.
