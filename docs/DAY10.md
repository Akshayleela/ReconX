# Day 10 · Performance and privacy

## Local measurements

The blueprint target was under 60 seconds for 100,000 attempts. The same machine ran all three measurements with Windows, an Intel Core i7-11800H at 2.30 GHz, 16 logical processors, 15.74 GiB of visible RAM, Java 21.0.13, a 1,536 MiB Java heap limit and local PostgreSQL 17.

| Run | Import | Reconcile and summarize | Total | Sampled peak Java heap |
| --- | ---: | ---: | ---: | ---: |
| Original per-row writes | 57.078 s | 7.305 s | 64.383 s | 363 MiB |
| Batched writes | 18.009 s | 5.503 s | 23.512 s | 334 MiB |
| Batched writes, repeat | 18.448 s | 4.569 s | 23.017 s | 341 MiB |

The import now binds up to 512 rows per statement for events and provenance. Each inserted ID is consumed once in source order. When PostgreSQL reports an existing ID, the importer still checks all fields to distinguish a replay from conflicting evidence. Batches with many existing IDs may take longer.

## Measurement protocol

Run the [README command](../README.md#day-10--benchmark-and-privacy-review). The [test](../backend/src/test/java/in/reconx/AttemptBenchmark.java) writes 100,000 rows per source, 300,000 events in total. Every fifth attempt times out and remains pending. Assertions cover every label, 80,000 matched, 20,000 pending, 500,005,000,000 debit paise, zero review principal, no delay candidates and one snapshot after exact replay.

A monotonic timer starts before CSV reading, hashing, validation and PostgreSQL writes. It ends after loading evidence, reconciliation, aggregation and reversal evaluation. The test samples used Java heap every 10 ms. This can miss short peaks and excludes native memory and PostgreSQL. Test setup, fixture generation, assertions, replay, commit or rollback, HTTP transfer and browser rendering are outside the timer. The schema is logically empty at the start. Database caches and competing machine load were uncontrolled. These are synthetic service timings for one workload. No production throughput or bank accuracy claim follows.

## Privacy review

| Surface | Control and remaining exposure |
| --- | --- |
| API | API responses request no-store. Event and reconciliation endpoints still return original identifiers to the browser. Search terms and case IDs can appear in query strings. Avoid logging request URLs or bodies. |
| Read-only mode | Regression tests check that uploads are forbidden and analyst history is unavailable when uploads are disabled. Read-only data must be synthetic. Local case actions have no authenticated identity. |
| Evidence | Downloads replace RRNs with reference labels and omit payment IDs from filenames. CSV summaries contain aggregate fields. JSON retains synthetic payment and event IDs, linked debit IDs and evidence lines for tracing. Unknown network reasons are suppressed. Explicitly included notes may contain arbitrary text. |
| Browser and logs | Source verification runs locally. Downloads persist independently of browser caching. Import progress logs contain source names and counts. Exclude logs, credentials, test outputs and local exports from publication. Diagnostic failures may expose sensitive data. |
| Storage | Upload scratch files are cleaned up by the controller. PostgreSQL retains imported events and audit history. Rollback is logical isolation, not secure erasure. |

Before a public demo, isolate visitors and use a fresh synthetic dataset. Before any real data pilot, review authentication, authorization, retention, logging and deletion with the data owner.
