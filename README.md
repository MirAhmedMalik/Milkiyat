# Milkiyat

Own a piece of Pakistan, tile by tile. A fractional real estate platform, built for the DevNetwork [API + Cloud + AI] Hackathon 2026.

> Demonstration only. Listings, balances and payouts are simulated. No real money moves.

## Screenshots, step by step

Taken from a local run with demo data. Property photos appear as placeholders in these images.

### 1. Home page

See the headline numbers, and drag the slider to see projected rent for an amount.

![Home page](docs/screenshots/01-home.png)

### 2. Browse properties

Search, filter and sort the listings.

![Browse properties](docs/screenshots/02-properties.png)

### 3. Open a property

Check the yield, price and funding, then enter how much to invest.

![Open a property](docs/screenshots/03-property.png)

### 4. Create an account

The invite code is optional.

![Create an account](docs/screenshots/04-signup.png)

### 5. Log in

Use your account, or press **Fill in the demo account**.

![Log in](docs/screenshots/05-login.png)

### 6. Verify your identity

Upload a CNIC photo, or type the details by hand. Without verification you can invest up to $500 in total.

![Verify your identity](docs/screenshots/06-verify.png)

### 7. Track your money

See portfolio value, rent received and your wallet.

![Track your money](docs/screenshots/07-dashboard.png)

### 8. Review your portfolio

See how your shares are spread, and sell from the list.

![Review your portfolio](docs/screenshots/08-portfolio.png)

### 9. Project returns

Change the numbers and compare property with a savings account.

![Project returns](docs/screenshots/09-calculator.png)

### 10. Admin overview

Sign in with the admin account to review identity checks, messages and investments.

![Admin overview](docs/screenshots/10-admin.png)

## Run it

You need [Node.js](https://nodejs.org) 20 or newer. Nothing else.

**Windows:** double-click `START.bat`.

**Any system:**

```bash
npm start
```

The first start installs packages, creates a local database, adds demo data and opens http://localhost:5173. Press Ctrl+C to stop.

If you already run PostgreSQL at the address in `server/.env`, it is used instead, and the new tables are added to it. Existing data is kept.

### Demo accounts

| Account | Email |
|---|---|
| Investor with a year of history | `demo@milkiyat.tech` |
| Admin | `admin@milkiyat.tech` |

Their local passwords are at the top of `server/prisma/seed.js`. The login page also has a button that fills in the demo account.

### Optional keys

Set these in `server/.env`. Everything else works without them.

| Key | Used for |
|---|---|
| `SERPAPI_KEY` | Property news |
| `NUTRIENT_DWS_API_KEY` | Reading CNIC photos |
| `RESEND_API_KEY`, `CONTACT_RECEIVER_EMAIL` | Contact form email |

## What is inside

**Invest:** properties with shareable filters, property pages, map explorer, compare, resale market

**Tools:** returns calculator, property matcher, zakat calculator, market insights, property news

**Learn:** how it works, academy with quizzes, help centre, risks, certificate checker

**Dashboard:** overview, portfolio, wallet, income, goals, auto-invest, alerts, favorites, my sales, certificates, reports, activity, notifications, support, invites, profile, settings

**Admin:** overview, properties, identity checks, users, inbox

Also: light and dark themes, dollars or rupees, search with Ctrl+K, and layouts for phones.

## Rules the server enforces

- A property can never be funded past 100%, even when people buy at the same moment.
- Wallets cannot go below zero, and every change has a ledger row.
- Without verification, a person can invest up to $500 in total.
- Verification is automatic only when a document was read clearly and nothing was changed. Otherwise an admin decides.
- Rent is paid once for each full month that shares are held.

## Commands

| Command | Does |
|---|---|
| `npm start` | Starts database, server and website |
| `npm test` | Runs the API tests (start the app first) |
| `npm run build` | Builds the website for production |
| `npm run db:stop` | Stops the bundled database |

## Structure

```text
client/src/
  components/   layout, UI kit, charts, map, mosaic
  context/      account, theme and currency, toasts, compare
  lib/          API client, formatting, risk reading, lessons
  pages/        one file per page; dashboard/ and admin/ inside
server/
  prisma/       schema, migrations, seed
  src/lib/      wallet, investing, payouts and plans, alerts
  src/routes/   one file per feature
  test/         API tests
scripts/        one-command start
```
