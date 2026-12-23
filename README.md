# ReconX

**Trace a UPI payment across three records and explain where they disagree.**

ReconX is a proposed investigation workspace for a bank’s payment operations team. It compares a core banking ledger, a payment switch log and a network transaction report. An analyst can follow a flagged payment back to individual source rows, document a decision and see what changes when a late report arrives.

[Open the live synthetic demo](https://reconx-upi-demo.starrybike32.chatgpt.site) · **Day 11.5** — The dashboard reconciles linked batches of synthetic ledger, switch and network events.

### Three-minute walkthrough

1. Choose **Take guided tour**. Compare two ₹250 debits against one confirmed credit in RX-7, then inspect the overdue transfer RG-1. Download the investigation JSON.
2. In **Verification playground**, try the Excel sample and the modified debit. Both fingerprints change. Only the second edit changes the amount.
3. In **Case simulation**, start CASE-601, add a note, dismiss or resolve with a reason, then introduce late evidence. Review the reopened case and its decision history.

The public demo and packaged Node demo use precomputed synthetic reports. Practice actions are simulated in tab memory and cleared on reset, reload or expiry. The full local Spring application supports persistent work and actual file imports.

## Run locally on Windows

Use system Java 21, Maven 3.9, PostgreSQL 17 on localhost port 5432 and Node.js 22.12+ with npm. Run from the repository root in a fresh PowerShell 7 window. Use synthetic data only.

On a new machine, create the non-admin login reconx and databases reconx and reconx_test owned by it. Save the login once using the following command. Skip this step if already configured. The credential is encrypted for your Windows account. An explicit RECONX_DB_PASSWORD overrides it.

```powershell
Get-Credential -UserName reconx -Message "Application login" | Export-Clixml "$env:LOCALAPPDATA\ReconX-db.xml"
```

Flyway migrates reconx_test during verification and reconx during import or startup. Reserve the test database for automated tests.

```powershell
./reconx.ps1 verify
./reconx.ps1 import fixtures/day3
./reconx.ps1 serve
```

To generate an additional deterministic batch, run these commands after verification. Choose a new output directory for each generation. Every fifth attempt is pending. The expected.csv labels stay separate from the importer.

```powershell
./generate-fixtures.ps1 -Count 10 -Folder synthetic-batch
./reconx.ps1 import synthetic-batch
```

The importer reads coverage.properties and three CSVs as a single transaction. Missing files, malformed CSV syntax or incorrect headers abort the batch. Invalid values are recorded in import_rows and mark coverage incomplete. Matching file hashes and coverage declarations skip replay. Limits are 16 MiB and 100,000 rows per CSV. Use one physical line per event. The Day 2 example should yield six events, one repeat and one reject.

In a second terminal run

```powershell
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run build
npm.cmd --prefix frontend run dev
```

Open [ReconX](http://127.0.0.1:5173) or the URL Vite prints. Open Import files and select ledger.csv, switch.csv, network.csv and coverage.properties together. Replaying the same batch adds no rows. In Import history, click a file number for line-level reasons. Transactions searches payment IDs, event IDs and RRNs across accepted events. Counts describe imported rows, not financial discrepancies. Refresh after CLI imports. The [dashboard API](http://127.0.0.1:8080/api/dashboard) shows source counts. Stop the servers with Ctrl+C. Optional Compose users can override RECONX_DB_URL for runtime. Tests use the system database on 5432.

## Read the dashboard

Overview opens the latest cutoff. Select a trend bar or use the batch selector to inspect another snapshot. Each bar compares the proportions cleared, under review and pending. Cleared includes matched and fully reversed payments. Partial files can depress this rate. Overlapping batches are never added together.

Gross debits include extra postings. Recorded reversals include invalid links. Principal to investigate counts only quantifiable findings. A dash means an amount is unknown. Click an exception type to open its filtered investigation queue. Import operations below the analytics always covers all files.

GET /api/reconciliation/analytics?page=0 returns up to six summaries in descending cutoff order with X-Has-More indicating another page. The endpoint recomputes each report in memory. The [100,000-attempt benchmark](docs/DAY10.md) measures one batch. Multi-batch HTTP latency remains unmeasured.

## Investigate exceptions

Choose Exceptions and select a batch. Combine payment, event or RRN search with status, finding, source, first event date in IST, and review amount filters. Amount ranges apply to quantified principal only. The total covers all filtered pages. Age runs from the earliest verified event to the batch cutoff. It does not imply a missed deadline.

Open RX-7 to compare separate ledger debits with the switch and network. Use Next or Previous to stay within the filtered list. Back to queue preserves the current filters. Rejected rows appear in evidence without a guessed timestamp. Cleared payments remain accessible under Reconciliation. Open the case panel below the evidence to record your decision.

Run `node --test frontend/test/queue.test.js` from the repository root to verify queue filtering, sorting, date boundaries and amount parsing.

## Monitor reversals

After verification run `./reconx.ps1 import fixtures/day7` and open ReversalGuard. Select the batch with the 13 April 2026 midnight IST cutoff. Click a payment to inspect the deadline, evidence and rule. Filters affect the table only. Estimates use the batch cutoff or linked return date and remain separate from principal. Escalations are visual prompts only.

RG-1.0 models [RBI 2019 annex 4](https://rbi.org.in/commonman/Upload/English/Notification/PDFs/NT6720092019.pdf#page=4) for synthetic domestic UPI. Our test codes UNCREDITABLE_EXTERNAL and MERCHANT_NO_CONFIRMATION_EXTERNAL assert qualifying failures outside customer control for transfers and merchant payments respectively. These are local test conventions. Unsupported incidents, uncertain eligibility and insufficient coverage receive no estimate. Verify current rules before operational use. A late return estimate does not establish unpaid compensation.

## Manage a case

In the local preview, open Exceptions, pick a payment and scroll below its timeline. Start an investigation, add notes, then choose Resolve or Dismiss and supply a reason. Filter the queue by case status. The payment finding and financial metrics stay unchanged. Each action adds an audit entry with the actor, timestamp, evidence batch, rule version and finding. History is shared across batches by payment ID. Only the latest batch containing that payment accepts changes, ordered by cutoff then batch number. Reload if another tab has changed the case.

To demonstrate reopening in a fresh development database, import the four files in fixtures/day6/initial. Start CASE-601, add a note and dismiss it with a synthetic reason. Import fixtures/day6/late. The network now reports ₹1,350 against a ₹1,250 debit. Open the newer batch to see the system reopen the case. Reimporting that exact report adds no actions. This example uses immutable batches, so start with fresh IDs to repeat the full sequence.

Case actions require local mode (reconx.upload=true). This single-user demo labels actions Local analyst or System. It has no authenticated user attribution. Use synthetic notes only. Earlier batches display the current case status alongside historical evidence.

## Partial files and rejected payments

RX-1.1 separates file coverage from individual payment evidence. In fixtures/day2, P1 matches, P2 awaits a final network result and P3 appears under Needs review with a rejected ledger row. All payments includes rejected IDs. Transactions and monetary totals exclude rejected rows. Rows without payment IDs remain in Import history.

For pre-V4 data, run `./reconx.ps1 import fixtures/day2` or replay the exact original files with their original coverage. This restores missing rejection IDs without adding a new batch.

## Review a batch

Run `./reconx.ps1 import fixtures/day3` after verification or upload the three source CSVs and coverage.properties. Keep expected.csv separate for tests. Open Reconciliation and choose the batch. Filter by Needs review, then click RX-7 to compare two ledger debits with one confirmed credit. RX-10 shows a timeout followed by a confirmed credit. The eleven examples yield seven reviews, one pending and three cleared. The ₹500 review total includes one ₹250 excess debit and one ₹250 failed payment with no linked reversal. It is not a confirmed loss.

Imports made before migration V3 need one replay to link the files. Replaying an existing batch keeps its original number. Use the selector to revisit it. The lower import operations section counts events across imports. Reconciliation counts distinct payment IDs within one batch.

GET /api/reconciliation lists snapshots. GET /api/reconciliation/{id} evaluates the pinned inputs under the current rules, with event IDs, file numbers and CSV lines. This version computes one primary finding per payment in memory and paginates in the browser. See the [benchmark and privacy review](docs/DAY10.md) for scope and limits.

## Planned late-report demo

A customer reports a ₹2,400 debit. The switch timed out and the network file stops five minutes before the payment. A missing row tells the analyst very little. When the next report confirms a successful credit, the analyst can explain the timeout without recommending a second payment. If it instead confirms failure, ReconX checks for a linked reversal.

The demo will replay both outcomes from the same starting point. The key question is **what evidence changed the decision?**

## Planned workflow

1. Load a sample day or import three local CSV exports with their coverage windows.
2. Check data quality and review unmatched, conflicting or repeated entries.
3. Open a case to compare the timeline, amounts, source rows and matching rule.
4. Add a review note, export the evidence and replay with a later snapshot.

The dashboard will separate disputed principal, possible delay compensation and unresolved data gaps. A flagged amount is neither a verified loss nor a saving.

## Project guide

| Document | What it covers |
| --- | --- |
| [Blueprint](docs/BLUEPRINT.md) | User, data contracts, matching rules, screens, milestones and release tests |
| [Tech stack](docs/TECH_STACK.md) | Architecture, storage, deployment and tradeoffs |
| [Codex evidence log](evidence/README.md) | Lifecycle artifacts, model choices and evidence still needed |
| [Contributor instructions](AGENTS.md) | Engineering and data handling rules |

The public demo uses precomputed scenarios with tab-local practice notes. The local serve command enables browser imports. Leave reconx.upload disabled in hosted environments. No banking credentials, payment initiation, automated refunds or live NPCI integration are planned.
## Day 8 · Financial exposure and reporting

Open Reports and select one batch. Download CSV for counts by finding and the batch total. Amounts are integer INR paise. Import monetary columns as text in spreadsheet software to preserve large values. Blank amounts mean unquantified or inapplicable. The total includes only quantified principal. Never add the separate delay estimate to principal or sum overlapping batches.

Choose a payment and download investigation JSON. Compare the file SHA-256 values against the original synthetic CSVs and check coverage, cutoff, rule versions and cited lines. Retrieval references are replaced with per-report labels. Local case actions span batches and can postdate the cutoff. Free text is excluded unless explicitly selected. Refresh to pick up new actions.

Run `Get-FileHash -Algorithm SHA256 -LiteralPath .\reconx-5-investigation.json` with your downloaded filename and compare with the displayed report digest. Identical inputs, database IDs, rules, action revisions and note settings reproduce the same export in this build. The digest checks file integrity against a saved value. It provides no signature or proof of origin.

Run `node --test frontend/test/*.test.js` and `npm.cmd --prefix frontend run build` alongside `./reconx.ps1 verify`.

### Verify a source CSV

In Reports, select the batch and scroll to Source manifest. Click Verify Evidence beside the corresponding source and choose the CSV (maximum 16 MiB). For the Day 7 batch, try fixtures/day7/ledger.csv beside ledger. The browser compares raw bytes using SHA-256 without sending or importing the selected file. A renamed copy matches. A space or different line ending changes the fingerprint. A mismatch alone cannot identify changed transactions.

### Compare transaction fields

When the bytes differ, Verify Evidence compares the selected CSV with stored source events. If the report omits rows, collapses repeats or contains rejections, choose the original CSV when prompted. Its fingerprint must match the manifest. Both files stay local. A comparison covers only the supplied snapshot, including when the coverage is partial.

Use the source-specific header and UTF-8 with one physical line per event. The comparison ignores blank lines, surrounding spaces in unquoted fields, equivalent timestamp offsets and padding on positive integer amounts. It preserves reference leading zeros, quoted spaces, repeated occurrences and internal spaces. It reports row reordering separately. This comparison does not validate import eligibility.

To try it, copy fixtures/day7/ledger.csv and append a blank line. Verify the copy against the Day 7 ledger. The fingerprint differs while transaction fields match. Then change GL71 from 25000 to 25001 paise. Verify again to see both amounts and line numbers. Identical occurrences pair first, then remaining records pair by event ID. A changed event ID appears as missing and added. Pairing multiple different rows under the same ID can be ambiguous.

Verify Evidence flags a possible Excel formatting issue when a numeric RRN loses only leading zeros, such as 00701 becoming 701. The row remains Changed. Check the original CSV as plain text and import the RRN column as Text. The warning cannot identify which software edited the file.

## Day 9 · Automated checks

GitHub Actions runs [ReconX checks](.github/workflows/checks.yml) on pushes, pull requests and manual dispatch. It uses Java 21, PostgreSQL 17, Node 24 and Chromium. The workflow builds the jar, runs Maven integration and Node tests, builds React and runs Playwright against the production bundle.

For Windows with Edge installed, start PostgreSQL and use the saved local credentials described above. Install the locked frontend dependencies once after checkout or a lockfile change. From the project root run

```powershell
npm.cmd --prefix frontend ci
$env:RECONX_BROWSER = 'msedge'
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\reconx.ps1 check
```

For bundled Chromium instead, leave RECONX_BROWSER unset and run `npx playwright install chromium` inside frontend first. The browser suite starts its own Spring API on 18080 and Vite preview on 14173. Leave those ports free. It uses only the reconx_browser schema in reconx_test, created by Flyway, and replays the same synthetic Day 7 batch on subsequent runs. Reserve that schema for the suite.

The test exercises upload, replay, investigation, keyboard navigation, financial CSV totals, redacted JSON and its digest, exact source verification and the RRN warning. Axe checks seven page states using WCAG 2.0 and 2.1 A/AA tags. Automated checks cover a subset of accessibility requirements. Screen reader and manual keyboard testing remain separate.

## Day 10 · Benchmark and privacy review

With PostgreSQL running and the test credentials configured, run this from the project root.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\reconx.ps1 benchmark
```

The [benchmark](backend/src/test/java/in/reconx/AttemptBenchmark.java) generates 100,000 synthetic attempts in a temporary directory, imports three files into reconx_test.reconx_bench, checks every outcome and replays the batch. Flyway creates the benchmark schema. The test transaction rolls back. Reserve this schema for one benchmark at a time. The BENCH line reports elapsed seconds and sampled Java heap. See [Day 10 measurements](docs/DAY10.md) for exclusions.

Only use synthetic data. Investigation downloads omit payment IDs from filenames, mask retrieval references, suppress free-form network reasons and exclude notes by default. Payment and event IDs remain in the JSON. API responses request no-store. Treat downloaded evidence as sensitive.

## Day 11 · Demo and runnable package

The [release guide](release/README.md) covers both launch options. From an extracted ZIP, run `node start-demo.mjs` with Node 24 or newer for the standalone demo. For the full local product, run the embedded React and Spring Boot JAR with Java 21 and a dedicated PostgreSQL database. Keep synthetic inputs separate from real records.

To build and test the ZIP on Windows, first install the locked frontend dependencies and configure reconx_test as above. Stop any development process using backend/target before packaging. From the project root run

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\release\package.ps1
$env:RECONX_BROWSER = 'msedge'
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\release\verify.ps1
```

Packaging writes releases/ReconX-0.1.0.zip and a SHA-256 sidecar. Verification checks that digest, extracts a new copy under .tools, starts both servers on loopback ports 14174 and 18081 and exercises the extracted files in Edge. The reconx_release schema retains its synthetic sample for repeat checks. The reconx_demo_export schema must remain empty. Its generator imports only fixtures/day3 and fixtures/day7 in a rollback-only transaction. Neither schema uses the development database. Generated archives stay outside source control.
