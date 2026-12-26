# ShopLedger

## Project shape

ShopLedger is a small Node.js and Express application. `server.js` serves the static UI from `public/` and mounts the routers in `routes/` under `/api`. Business logic lives in `lib/`; `data/db.json` is the application's JSON-backed data store.

## Code conventions

- Keep the existing CommonJS module style (`require`, `module.exports`/`exports`) and the existing JavaScript syntax style.
- Keep HTTP request handling in `routes/` and reusable business rules in `lib/`.
- Use `lib/store.js` for database reads, writes, and audit log updates.
- Treat checkout totals as canonical unless a task explicitly changes the intended accounting rules. `lib/pricing.js` and `lib/tax.js` compute checkout totals; `lib/invoice.js` currently recalculates invoice figures separately, so changes to pricing or tax behavior need review across both paths.
- Keep browser UI changes in `public/` and API changes in the relevant router.

## Running and verification

- `npm start` runs `node server.js` and starts the Express server.
- `npm test` is currently a placeholder that exits with an error; there is no configured test suite in `package.json`.
- Do not claim a change was tested unless a real verification command was run and passed.

## Data and security notes

- `data/db.json` is read and rewritten as a whole file by `lib/store.js`; account for that persistence model when changing data behavior.
- `config.js` contains an admin key and shop/tax/coupon configuration. Do not expose secrets or move sensitive values into client-visible code.
- Validate and normalize request data at route boundaries before passing it to business logic.
