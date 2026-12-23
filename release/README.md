# ReconX local release

Extract the full ZIP to an empty folder. Use synthetic data only.

## Sample demo

With Node.js 24 or newer installed, run `node start-demo.mjs` and open http://127.0.0.1:14174/. No npm install or database is required. The demo shows two precomputed samples. Practice notes stay in tab memory until reset, reload or 30 minutes. Stop with Ctrl+C.

## Full application

With Java 21 and PostgreSQL 17, use an empty local database named reconx owned by the non-admin login reconx. Set RECONX_DB_PASSWORD in the process environment before starting. Optionally set RECONX_DB_URL for another dedicated database. Run `java -jar reconx.jar --reconx.upload=true` and open http://127.0.0.1:8080/. The React client is embedded. Flyway migrates the selected database on startup. Import the four files in fixtures/day7. This mode persists changes and has no authentication. Keep it on loopback and stop with Ctrl+C.
