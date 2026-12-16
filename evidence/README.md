# Codex evidence pack

This index is a working record. The workshop brief supplied here names Understand and Automate. The six intermediate labels are provisional until checked against the organizer’s material.

| Stage | Evidence available | Still to collect |
| --- | --- | --- |
| 1 Understand | [Problem hypothesis and sources](../docs/BLUEPRINT.md) | Practitioner feedback and spreadsheet baseline |
| 2 Define | [Release boundary and gates](../docs/BLUEPRINT.md) | Accepted scenarios and labelled outcomes |
| 3 Design | [Architecture and decisions](../docs/TECH_STACK.md) | Screen sketches and usability feedback |
| 4 Plan | [Weekly milestones](../docs/BLUEPRINT.md) | Issues linked to commits |
| 5 Build | [Sample API](../backend/src/main/java/in/reconx/SampleController.java) and [React view](../frontend/src/main.jsx) | Reviewed diffs and decision notes |
| 6 Test | [PostgreSQL API test](../backend/src/test/java/in/reconx/SampleTest.java) | Failing examples, fixes and benchmark report |
| 7 Deploy | Pending | Public URL or release tag and clean-start recording |
| 8 Automate | Pending | CI run links and a regression caught by automation |

## Session log

| Date | Task | Tool / model | Effort | Outcome and limits |
| --- | --- | --- | --- | --- |
| 2026-12-16 | Scope reconciliation and draft architecture | Codex, GPT-6 per session description | Setting unavailable | Inspected empty workspace, checked RBI and NPCI references, drafted planning documents. No application tests or user interviews performed. |

## Day 1 · 17 December 2026

Codex (GPT-6 per session description, effort setting unavailable) updated the plan for Java 21 and built the read-only RX-2400 sample. Spring JDBC keeps the two queries explicit. The sample guidance is fixed copy for this scenario. No automated matching yet.

The initial database connection timed out on port 55432. A separate local PostgreSQL 19 cluster on 55433 allowed Flyway V1 and Maven package to pass with one test, zero failures. Vite built after retrying outside the filesystem sandbox. HTTP checks returned 200 for the page and JSX module. The proxied API returned the zero-prefixed RRN, 240000 paise and two ordered events. Compose with PostgreSQL 17 and browser rendering remain unverified.

For later sessions record the visible model and effort, why they fit, task summary, linked artifact, verification result and any correction. Prefer lower effort for routine edits and reserve deeper review for ambiguous matching or financial invariants. Keep a sanitized prompt excerpt and a commit or CI link where available. Do not claim a setting that was only planned.
