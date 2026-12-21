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

## Day 2 · 17 December 2026

Codex (GPT-6 per session description, effort setting unavailable) switched to system Java 21, Maven 3.9.11 and PostgreSQL 17.12. A separate application role owns development and test databases. Windows stores its encrypted credential outside Git.

The first ingestion test failed compilation before CsvImport existed. A malformed header then exposed three staged import records inside an enclosing test transaction. A savepoint fixed that failure. Maven verify passed against reconx_test with replay, reordered input, rollback, provenance counts and paise totals. Vite production build passed. The CLI accepted six events, identified one repeat and rejected one negative amount in the curated fixture. The generated ten-attempt batch added thirty events. These results measure ingestion only. Matching and throughput tests remain pending.

## Day 2 frontend · 18 December 2026

Codex (GPT-6 per session description, effort setting unavailable) connected React to the same importer used by the CLI. Fixed multipart builder chaining after a test compile failure. Four Maven tests passed, including upload, replay, malformed submission and filtered search. Vite built successfully. The old API returned 404 before restart. The browser then showed 38 rows, 36 accepted, one repeated and one rejected. Verified file coverage in history and adjusted the narrow table container to scroll internally.

## Day 3 · Three-way reconciliation

Codex (GPT-6 per session description, effort unavailable) added [eleven labelled scenarios](../fixtures/day3/expected.csv) and a [PostgreSQL integration test](../backend/src/test/java/in/reconx/ReconciliationTest.java). The initial endpoint check failed with 404. Migration V3 pins exact file triples, avoiding accidental joins between unrelated imports. The matcher evaluates those inputs on demand under RX-1.0.

Maven verify passed five tests. Exact replay retained one snapshot. Reordered and repeated rows preserved all eleven classifications and 50000 paise under review. Partial network coverage changed RX-3 from missing to pending. Conflicting event IDs triggered review. Vite built successfully. Verified the live API and opened RX-7 in the browser to check DL7 and DL7B on ledger lines 8 and 9 against DN7 on network line 7. Results are synthetic and limited to the tested cases.

## Day 4 · Dashboard analytics

Codex (GPT-6 per session description, effort unavailable) added [batch summaries](../backend/src/main/java/in/reconx/BatchAnalytics.java) and [interactive trends](../frontend/src/Analytics.jsx). The initial API test returned 400. After implementation five Maven tests passed, including totals, replay, partial coverage and pagination across seven snapshots. Windows locked the running JAR during packaging. Stopping the old backend and serving a separate preview copy allowed Maven verify to finish. Vite production build passed.

In the browser, Batch 2 showed 3 cleared, 7 for review and 1 pending across 35 events. The duplicate debit link filtered to RX-7. Batch 1 showed incomplete coverage. These two synthetic snapshots illustrate the controls and cannot establish an operational improvement.

## RX-1.1 · Partial coverage regression

Codex (GPT-6 per session description, effort unavailable) reproduced P1 pending despite three agreeing records. Separated direct credit evidence from absence checks. Migration V4 retains rejected payment IDs and exact-file replay restores legacy links. Fixed a SQL line number alias discovered during verification. Maven verify and the Vite build passed. The live Batch 1 API returned P1 matched, P2 pending and P3 rejected at ledger line 5. Tests cover legacy replay, six valid events and zero review principal.

## Day 5 · Investigation center

Codex (GPT-6 per session description, effort unavailable) reused the RX-1.1 report for a read-only [queue](../frontend/src/Exceptions.jsx) and [shared evidence view](../frontend/src/Evidence.jsx). The first test run failed on the missing queue module. Both Node tests subsequently passed, including reordered timeline inputs, IST midnight, exact paise and unknown amounts. Maven verify passed all six tests against reconx_test. The production frontend built successfully.

Browser checks followed the duplicate-debit dashboard link to RX-7, verified ledger lines 8 and 9 and network line 7, then returned to the filtered result. Batch 1 showed rejected P3 at ledger line 5 with no verified time. No analyst decisions or overdue calculations are inferred from the queue.

## Day 6 · Case decisions and automatic reopening

Codex (GPT-6 per session description, effort unavailable) added the [case workflow](../backend/src/main/java/in/reconx/CaseWorkflow.java) and [integration test](../backend/src/test/java/in/reconx/CaseTest.java). The initial test reached a missing endpoint. Extraction of shared reporting left a controller annotation, which was removed. Flyway detected edits to the applied V5 migration. Restored V5 and split the view into V6. Isolated failed commands with nested transactions after an expected invalid command marked the parent test transaction for rollback.

Seven Maven tests and two Node tests passed. Vite built successfully. The live API received the [initial](../fixtures/day6/initial) and [late](../fixtures/day6/late) synthetic files. CASE-601 recorded START, NOTE, DISMISS and system REOPEN. The late report changed PENDING to AMOUNT_MISMATCH. Exact replay retained four revisions. The local actor label is not authentication.

## Day 7 · ReversalGuard

Codex (GPT-6 per session description, effort unavailable) checked the 2019 RBI annex and added [six synthetic cases](../fixtures/day7) and [calendar tests](../backend/src/test/java/in/reconx/GuardTest.java). The first test expected six assessments and received zero. Maven verification then passed eight tests, including replay, reordered inputs, midnight IST, separate principal and unknown eligibility. Two existing Node queue tests and the Vite build passed. The local Vite proxy returned two overdue items, one late return, one due at cutoff, one upcoming and one unknown. Estimated delay amount was ₹400. Browser rendering was not verified.
