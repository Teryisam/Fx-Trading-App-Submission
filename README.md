# FX Trading App (Backend)

This project is an implementation of a backend assessment for an FX trading app using NestJS, TypeORM, and PostgreSQL. The scope includes user registration/verification, wallet management, FX rate integration, currency conversion/trading, and transaction history.

## Features

- User register with email + password
- OTP email verification flow (mocked OTP return currently)
- Multi-currency wallet: NGN, USD, EUR, GBP
- Fund wallet (NGN or other currencies)
- Convert between currencies using live FX rates
- Trade flow (supports trade transaction type)
- FX rate fetch from `https://api.exchangerate.host`
- Transaction history logging (FUND, CONVERT, TRADE)
- Validation + atomic DB transactions
- Swagger API docs at `/api`

## Tech Stack

- NestJS (11)
- TypeORM
- PostgreSQL (recommended, can use MySQL if configured)
- `@nestjs/axios` for FX API calls
- `class-validator`, `class-transformer`

## Setup

1. `git clone ...`
2. `cd fx-trading-app`
3. `npm install`
4. Setup `.env` values

Example `.env` (for PostgreSQL):

```
DB_HOST=localhost
DB_PORT=5432
DB_USER=test
DB_PASS=test
DB_NAME=fx_trading
PORT=3000
```

5. `npm run start:dev`
6. Visit `http://localhost:3000/api` for Swagger UI

## API Endpoints

### Auth
- `POST /auth/register`
  - body: `{ "email": "test@example.com", "password": "password" }`
  - returns OTP in response (mocked)

- `POST /auth/verify`
  - body: `{ "email": "test@example.com", "otp": "123456" }`

### FX
- `GET /fx/rates?base=NGN`
  - returns exchange rates

### Wallet
- `GET /wallet`
  - header: `x-user-id`

- `POST /wallet/fund`
  - header: `x-user-id`
  - body: `{ "currency": "NGN", "amount": 1000 }`

- `POST /wallet/convert`
  - header: `x-user-id`
  - body: `{ "fromCurrency": "NGN", "toCurrency": "USD", "amount": 1000 }`

- `POST /wallet/trade`
  - header: `x-user-id`
  - body: same as convert

### Transactions
- `GET /transactions`
  - header: `x-user-id`

## Assumptions

- `x-user-id` is used for auth context to reduce boilerplate in this assessment.
- Real email provider is not integrated; OTP is returned directly for local testing.
- `wallet/trade` uses conversion internally and logs transaction type `TRADE`.
- FX provider is exchangerate.host; stale cache fallback is in place.

## Running tests

- `npm test`
- `npm run build`

## Production hardening status (implemented)

- JWT auth + Passport strategy with role-based access guard (`@Roles()` + `RolesGuard`)
- Persistent OTP with database lifecycle (expiration, single-use, verified flag)
- `@nestjs/throttler` global rate limit: 100 requests / minute by default
- Redis caching via `ioredis` for FX rates and short TTL (60s) with stale fallback
- Idempotency key support in `POST /wallet/fund`, `POST /wallet/convert`, `POST /wallet/trade`
- Atomic transaction scope with TypeORM `DataSource.transaction()` and row-level updates for balance safety
- Swagger docs at `/api` and JWT bearer support in UI
- Separate migrations with `src/migrations/00000000000000-Init.ts` and production-ready schema
- Health-check invariants enforced in `app.module` and `main.ts` with global pipes

## E2E and local dev prerequisites

- `npm install` now includes `sqlite3` for `test:e2e` environment, using SQLite via TypeORM for fast isolated tests.
- For PostgreSQL development, set env variables in `.env` as shown earlier.
- Run:
  - `npm run build`
  - `npm run test`
  - `npm run test:e2e -- --runInBand`

## Quick fix items applied during this sprint

1. `TransactionModule` now exports `TransactionService` so `WalletService` resolution works in `WalletModule`.
2. `WalletModule` has `TransactionModule` import and `FxModule` import.
3. `DB_SYNC` and `DB_MIGRATE` flags in `app.module.ts` ensure safe auto migration in dev but disable in prod by default.
4. `WalletController` and `TransactionController` now require `x-user-id` for compatibility with current auth bypass as a transitional API shim.
5. `test/app.e2e-spec.ts` is targeted at full flow; run after dependency installation.

## Troubleshooting

- Error `SQLite package has not been found installed`: `npm i sqlite3` and rerun `npm run test:e2e`.
- Error `Cannot resolve dependencies TransactionService`: ensure `TransactionModule` exports service (fixed in code).
- If `x-user-id` is not present, use JWT header `Authorization: Bearer <token>` after login (future integrated guard path in progress).

