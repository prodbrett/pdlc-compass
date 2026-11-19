# Contributing to PDLC Compass

Thank you for your interest in contributing to **PDLC Compass**.

## Development Principles

1. **Preserve the 7 Canonical PDLC Stages**: `INTAKE`, `BACKLOG`, `IDEATE`, `READY`, `IN PROGRESS`, `DONE`, `RELEASED`.
2. **Respect Dual Hierarchies**:
   - **Team & Ways of Working views** operate on `Portfolio › Journey Lab › Domain › Squad`.
   - **Delivery views** (`Delivery Reviews`, `Delivery Healthcheck`) operate on `Portfolio › Portfolio Epic › Business Epic › Capability › Feature`.
3. **Protect Chart & Rollup Integrity**:
   - **Standard Healthcheck Checks** drive RAG % trends, downstream impact predictions, and rollups.
   - **Custom Self-Improvement Checks** must remain private to the team and excluded from charts and rollups.
4. **Enforce Core Governance Invariants**:
   - Strictly **one Accountable (`A`)** role per `(Stage, Procedure)`.
   - Ways of Working updates always create **Named Versions** (descriptive names, never numeric-only like `v1.0`).
   - Non-blueprint role deviations route from the parent **Portfolio Agile PMO** to the **COO** for final approval.
   - Deliverables may only link Primary and Secondary OKRs belonging to their **owning team**.
   - In-flight Delivery Healthchecks lock stages beyond the deliverable's current stage status while keeping them visible.
5. **Atlassian Design System (ADS) Consistency**:
   - Maintain Light, Dark, and System (`prefers-color-scheme`) parity with semantic CSS tokens—avoid hardcoded light colors.
   - Keep RAG lozenges consistent in both style (`3px` radius, semantic subtle background + high-contrast text, no status dot) and content (clean percentages/labels without `R`/`A`/`G` prefixes).

## Submitting Changes

1. Fork the repository and create a descriptive feature branch (`git checkout -b feat/your-feature`).
2. Keep changes focused and well-documented.
3. Verify the interactive prototype (or, once scaffolded, run `npm run typecheck`, `npm run test:run`, and `npm run build`).
4. Open a Pull Request using the repository PR template describing the change and how it was verified.
