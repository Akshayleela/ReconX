# ReconX product blueprint

## The job

At daily reconciliation, a bank operations analyst needs to answer three questions. Which payments need attention? What evidence supports each finding? Which cases can be cleared when late records arrive?

**Hypothesis to validate** — analysts spend substantial time distinguishing incomplete reports from actual posting discrepancies. Before expanding scope, walk two payment operations practitioners through a synthetic case. Ask how they establish file completeness, identify a retry and authorize closure. Record anonymized feedback with consent. If access is unavailable, document that gap and label peer testing separately.

The first commercial buyer to test is a bank’s payment operations lead. Measure minutes per correctly investigated case against a spreadsheet using comparable case sets. Estimate monthly labour value from measured time saved × monthly case count × hourly cost ÷ 60. Get volume and cost assumptions from the buyer. Report accuracy alongside speed.

## Release boundary

One institution, INR, domestic UPI, daily batch files. Match transaction-level records only. A network success record alone cannot prove that a merchant received a settlement payout. Net settlement, merchant fees, partial refunds, chargeback filing, other payment rails and bank connectivity are future work.

NPCI describes three-way reconciliation in [UPI Circular 17](https://www.npci.org.in/uploads/Circular_17_Debit_Reversals_and_Deemed_Approval_0_0214cdcdb9.pdf). The formats below are our own test fixtures. Access to production specifications and independent validation would be prerequisites for a bank pilot.

## Analyst journey

| Screen | Main decision | Required evidence |
| --- | --- | --- |
| Import | Can I trust this batch? | Per-file time range, completeness declaration, row counts, rejects and totals by event type |
| Review queue | Where should I start? | Overdue cases, amount, age, finding, evidence gaps and filters |
| Case detail | What happened? | Three aligned source columns, event timeline, original row numbers, reason and next check |
| Replay | What changed? | Previous and current findings, added evidence, unresolved items and review history |
| Export | Can a colleague reproduce this? | Case ID, redacted rows, calculation, snapshot hashes, rule version, cutoff and notes |

Allow open → investigating → resolved or dismissed. Require a reason for closure. Reopen on new conflicting evidence and retain prior decisions. Keep computed findings separate from analyst decisions.

## Synthetic input contract

Each CSV uses UTF-8, a header and one event per row. Each batch declares a source, inclusive start, exclusive end, completeness and an evaluation cutoff. A file hash identifies identical uploads. Coverage is a claim from the fixture producer and must be visible in the UI.

Common fields are event_id, payment_id, rrn, occurred_at, amount_paise and currency. Preserve identifiers as strings including leading zeros. Use offset-aware ISO timestamps, positive integer amounts and INR only. Event IDs are unique within a source. A payment ID identifies one attempt across our fixtures.

| File | Additional fields | Example values |
| --- | --- | --- |
| ledger.csv | entry_type, original_event_id | DEBIT, REVERSAL with original debit reference |
| switch.csv | kind, status | TRANSFER or MERCHANT, SUCCESS, FAILED or TIMEOUT |
| network.csv | outcome, failure_reason | CREDIT_CONFIRMED, FAILED, PENDING, with explicit reason when known |

Reject invalid headers or missing files. Quarantine malformed rows with line numbers and mark affected coverage incomplete. Do not infer failure from absence. Ignore events after the cutoff. Show rejected and repeated rows separately.

## Matching and triage

1. Collapse identical source events on replay. Quarantine conflicting versions of the same event ID. Two different debit IDs remain distinct even when their amounts match.
2. Group by payment ID and check the reference number. Route inconsistent references or ambiguous attempts to review. Never match on amount and time alone.
3. Compare amounts, event order and outcomes. Link a reversal to its original debit once. A mismatch or conflicting final status requires review. A timeout is an intermediate observation.
4. A consistent debit, switch event and confirmed credit can clear even if another payment caused a partial file. Show identifiable rejected payments under review and exclude rejected rows from financial totals. When evidence is missing and coverage is incomplete, or the network outcome is pending, show awaiting evidence. With complete coverage and a missing counterpart, flag a missing record. Neither establishes failed payment eligibility.
5. A single consistent debit and confirmed credit can reconcile after a timeout. Explicit failure with an unreversed debit opens a reversal investigation. A full linked reversal clears the outstanding principal while retaining any delay history.
6. Keep every finding under one case per attempt. Count each outstanding debit once, excluding fully reversed entries. For a confirmed single credit with two equal debits, flag only the extra debit as potentially excess. Leave ambiguous exposure unpriced. Never add compensation to principal.

### Illustrative delay rules

Use [RBI’s 20 September 2019 circular, annex 4(a) and 4(b)](https://rbi.org.in/commonman/Upload/English/Notification/PDFs/NT6720092019.pdf) as a versioned demonstration baseline. T is the transaction calendar date. Use Asia/Kolkata for the fixture calendar.

| Confirmed scenario | Baseline deadline | Estimated delay amount |
| --- | --- | --- |
| UPI transfer debited, beneficiary uncredited and unable to be credited | T + 1 calendar day | ₹100 per day beyond deadline |
| UPI merchant payment debited, merchant confirmation not received | T + 5 calendar days | ₹100 per day beyond deadline |

Require explicit incident evidence and a failure outside the customer’s control. Otherwise show eligibility unknown. Use the qualifying reversal date or the snapshot date while open. Clamp negative day differences to zero. For a qualifying transfer on 10 March reversed on 13 March, the deadline is 11 March and the illustrative amount is ₹200. The merchant scenario on the same dates yields ₹0.

Before any operational use, verify current amendments, evidence requirements and the applicable reversal event with a qualified payments specialist. The demo estimates are for review only.

## 12-day delivery plan

Build one Java 21 Spring Boot application with PostgreSQL and a React JavaScript client. Each day ends with a demonstrable result and an evidence entry.

| Day | Exit check |
| --- | --- |
| 1 | Start PostgreSQL, apply Flyway migrations and display a synthetic payment from the Spring API in React |
| 2 | Generate labelled fixtures and validate three CSV imports with rejects and provenance |
| 3 | Test three-way matching, repeated rows, conflicts and idempotent replay |
| 4 | Browse a paginated dashboard and reconcile counts to the source batch |
| 5 | Filter the exception queue and inspect source rows side by side |
| 6 | Record analyst notes and demonstrate reopening after a late report |
| 7 | Test reversal deadlines and calendar boundaries |
| 8 | Verify exposure totals and export reproducible case evidence |
| 9 | Run integration, accessibility and end-to-end checks in CI |
| 10 | Benchmark 100,000 attempts, review privacy and fix regressions |
| 11 | Deploy an isolated sample demo and test the packaged local release |
| 12 | Record demo, verify release links and complete the evidence pack |

## Release gates

- Hand-label at least 30 cases independently of the matcher. Include missing files, repeated rows, duplicate debits, amount conflicts, delayed credit, late reversal, conflicting references and midnight boundaries.
- Require correct expected outcomes and totals on all curated cases. Publish false positives and missed cases on a separate seeded dataset. Never present synthetic accuracy as bank accuracy.
- Replay the ₹2,400 README case both ways. Verify no premature loss claim, preserved history and no duplicate exposure after reimport.
- Target 100,000 payment attempts in under 60 seconds locally. Publish hardware, row counts, peak memory and actual timing even if the target is missed.
- Verify keyboard navigation, safe exports, session isolation, demo reset and a clean local start. Keep a runnable local release available if hosting fails.
