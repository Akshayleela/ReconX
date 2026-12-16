# ReconX

**Trace a UPI payment across three records and explain where they disagree.**

ReconX is a proposed investigation workspace for a bank’s payment operations team. It compares a core banking ledger, a payment switch log and a network transaction report. An analyst can follow a flagged payment back to individual source rows, document a decision and see what changes when a late report arrives.

**Day 1 of 12** — Java 21, Spring Boot, React (JavaScript) and PostgreSQL. The initial read-only sample checks database connectivity and displays payment events. Matching and CSV imports are planned for days 2–3. The first release will run on synthetic INR transactions. Never upload bank or customer data to the demo.

## Run Day 1 locally

Use JDK 21, Maven 3.9, Node.js 22.12+ with npm and Docker Compose v2. Start in the repo root. Use a dedicated development database. Flyway creates and seeds two demo tables on startup, including during integration tests.

In PowerShell, set a local password and keep this terminal open. Reuse the same password with the existing database volume.

```powershell
$env:RECONX_DB_PASSWORD = Read-Host "Local database password" -MaskInput
docker compose up -d --wait db
mvn -f backend/pom.xml verify
mvn -f backend/pom.xml spring-boot:run
```

In a second terminal from the repo root run

```powershell
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run build
npm.cmd --prefix frontend run dev
```

Open [ReconX](http://127.0.0.1:5173) or the URL printed by Vite. The [sample API](http://127.0.0.1:8080/api/sample) should return two events and 240000 paise. Vite proxies /api to port 8080. Stop each app with Ctrl+C and run `docker compose stop` from the first terminal.

With an existing PostgreSQL installation, skip Compose and set RECONX_DB_URL to a dedicated JDBC database URL. The login is reconx. The default URL is jdbc:postgresql://127.0.0.1:55432/reconx.

## The first case to try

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

The proposed public demo uses preloaded scenarios. A downloadable local release will support synthetic CSV imports. No banking credentials, payment initiation, automated refunds or live NPCI integration are planned.

