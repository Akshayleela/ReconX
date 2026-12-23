# Technical decisions

Java 21 and Spring Boot form a modular monolith with one PostgreSQL database. The React client uses JavaScript. Keep the matcher in pure Java and separate ingestion, reconciliation, review and reporting by package. Introduce service boundaries only if deployment or throughput justifies the operational cost.

| Area | Choice | Reason |
| --- | --- | --- |
| API | Spring Web, Maven | JSON endpoints and repeatable builds |
| UI | React, Vite, Tailwind CSS | Fast local iteration with a same-origin API proxy |
| Storage | PostgreSQL, Spring JDBC, Flyway | Explicit batch SQL, transactions and versioned schema |
| Imports | Apache Commons CSV and Spring JDBC | Cap each file at 16 MiB and use transactional row inserts |
| Testing | JUnit, MockMvc, real PostgreSQL | Verify API responses and SQL together |
| Delivery | System PostgreSQL 17, optional Compose, GitHub Actions and Render planned | Reproducible checks and hosted samples |

## Data flow

~~~text
Local synthetic CSVs → validate and stage → immutable source events
                                                 ↓
                                  snapshot + cutoff + ruleset
                                                 ↓
                               findings → case queue → evidence
                                                 ↑
                                         review history
~~~

The local CLI and opt-in multipart endpoint share CsvImport. Browser uploads run synchronously, with temporary files removed after handling. Process ordered payment groups in bounded batches. Publish a run only after all checks pass. A failed run leaves the previous snapshot available. The hosted demo uses precomputed sample runs and permits scenario selection and isolated review notes only.

## Persistence model

| Table | Responsibility |
| --- | --- |
| imports | Source, content hash, coverage, validation counts and import status |
| events | Immutable normalized rows keyed by source and event ID, indexed by payment ID |
| import_rows | Map each import and line number to an event or rejection reason |
| runs and run_inputs | Pin input files, evaluation cutoff and ruleset version |
| findings | Store run, payment ID, reason, supporting event IDs and nullable amount |
| cases and review_events | Stable case identity and append-only analyst actions scoped to a workspace |

Scope all business keys and reads by workspace. Use database BIGINT and Java long with checked arithmetic for paise, decimal strings at JSON boundaries and localized rupee formatting only for display. Store timestamps as timestamptz. Use explicit sorting for ties and deterministic identifiers for replay.

## Public demo and release safeguards

- Share read-only synthetic fixtures. Keep each visitor’s review actions separate using a server-issued session. Expire temporary notes and include a reset control.
- Disable import routes in hosted mode. Limit local file sizes and row counts, escape spreadsheet formula prefixes in CSV exports and keep raw rows out of logs.
- Store secrets outside Git. Avoid customer identifiers entirely. No external model receives transaction data. Codex assists development, while reproducible rules determine every financial result.
- Before a real pilot, assess access controls, retention, data residency, audit integrity and bank-specific integration requirements. The demo does not establish production readiness.

## Local workflow

The payment_batches view links accepted and identifiable rejected rows to snapshots. The case_history table stores one row per action. The application appends revisions and derives current state from the last action. A local database lock serializes decisions with snapshot publication. Commands include the revision and evidence batch to prevent stale decisions. Shared report evaluation keeps the workflow separate from the RX-1.1 rules.

A new latest snapshot reopens a closed case when it has a review finding and changes the finding, quantified amount or non-intermediate evidence identity relative to the closing batch. Reordered lines and changes to file numbers alone do not count. Pending and cleared outcomes do not trigger reopening. Reports are per-batch snapshots, so include all relevant evidence in a later report. Large-scale concurrency and tamper-resistant audit storage are outside this local design.

## Day 11 delivery

The public demo runs on Sites using a read-only Worker serving a Vite demo build and precomputed Spring API responses. The Worker issues a new random session ID per document. Practice notes live only in the browser tab, keyed by session and payment. Reset and expiry reload the page. No note, login, import or case-write service exists on the public host. The local Node launcher uses the same Worker module. The full Java release bundles the regular React client using the Maven release profile and uses PostgreSQL.

## Day 11.5 walkthrough

The Vite demo mode bundles Manrope, Space Grotesk and Lucide icons locally. Demo routes map payment IDs to snapshot IDs at build time. The exporter builds a separate case exercise from fixtures/day6/initial and fixtures/day6/late only after freezing the dashboard data. The Worker has no mutation endpoints. The browser simulates the decision trail, checks source files locally and clears practice state on reload or expiry. Regular Spring mode continues to open on the operations dashboard.
