# PDLC Compass — Engineering & Update Workflow Rules

For **all updates** to the PDLC Compass application, strictly follow this 5-step sequence in order:

1. **Update the Mockup first**
   - Update `mockup/pdlc-compass-mockup.html` so the interactive reference prototype reflects the new UX, layout, and flows.
2. **Update the Implementation Plan**
   - Update `docs/implementation_plan.md` with the architectural, data model, UI, and behavioral changes.
3. **Update the Jira Stories**
   - Update `docs/jira_backlog_breakdown.md` with the corresponding Business Epic / Capability / Feature stories.
4. **Update the Acceptance Criteria & Test Plan**
   - Add or update machine-testable acceptance criteria in `docs/jira_backlog_breakdown.md` and the automated test plan/specs under `tests/`.
5. **Update the Application**
   - Implement the changes in `src/` and verify with `npx tsc --noEmit`, `npm test -- --run`, and `npm run build`.
