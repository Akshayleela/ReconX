# Working on ReconX

Read README.md, docs/BLUEPRINT.md and docs/TECH_STACK.md before changing behaviour. During planning, keep changes documentation-only.

- Use synthetic fixtures exclusively. Never commit bank exports, credentials, customer identifiers or private transcripts.
- Store INR as integer paise. Preserve string references. Use explicit cutoffs and India calendar dates for delay rules.
- Every finding must cite source events and the rule version. Missing evidence cannot establish a loss or compensation entitlement.
- Add a failing example for each rule change, then test replay, input reordering and totals. Keep analyst decisions separate from computed findings.
- Document runnable commands in README.md when scaffolding. Run Maven verify against a dedicated PostgreSQL database and build the frontend as documented.
- Record meaningful decisions, tests, failures and corrections in evidence/README.md. Record only observed model and effort settings. Never infer hidden settings.
- Keep commits focused. Review diffs for secrets and sensitive data before publication.

