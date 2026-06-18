# BarberSync

BarberSync is a web application for managing barbershop bookings, customer queues, schedules, payments, users, and barber availability.

## Technology

- Node.js with ES modules
- Express 5 and EJS
- SQLite through `sql.js`
- JWT authentication using an HttpOnly cookie
- Tailwind CSS, DaisyUI, and Alpine.js from CDN
- No frontend build step

## Requirements

- Node.js 20 or newer
- npm

## Local setup

```bash
cp .env.example .env
npm install
npm run dev
```

The application runs at `http://localhost:3000` unless `PORT` is changed in `.env`.

The development environment seeds three demo roles. Their passwords follow the values configured in `.env`:

| Role | Username | Environment variable |
|---|---|---|
| Administrator | `admin` | `ADMIN_PASSWORD` |
| Customer | `user` | `USER_PASSWORD` |
| Operator | `operator` | `OPERATOR_PASSWORD` |

## Available scripts

```bash
npm run dev     # Start with Node.js watch mode
npm start       # Start the application normally
npm test        # Run the smoke test suite
```

## Project structure

```text
server.js                  Application entry point
scripts/                   Smoke tests
src/
  controllers/             HTTP request handlers
  db/                      Database schema and seed resources
  lib/                     Configuration, database, authentication, and validation
  middleware/              Authentication, security, and error middleware
  routes/                  Page and API route registration
  services/                Domain and business logic
  views/                   EJS templates and layouts
```

## Main features

- Customer registration and authentication
- Booking creation and cancellation
- Queue status and booking history
- Barber and schedule management
- Admin dashboard and queue controls
- Payment records linked to bookings
- Customer profile and password updates
- Configurable interface themes
- Health endpoint at `/healthz`

## Access roles

| Role | Access |
|---|---|
| `admin` | Administration pages and management APIs |
| `user` | Booking, queue status, dashboard, and profile pages |
| `barber` | Public landing page in the current version |

## Configuration

Copy `.env.example` to `.env` and configure these values:

| Variable | Purpose |
|---|---|
| `JWT_SECRET` | Secret used to sign authentication tokens |
| `ADMIN_PASSWORD` | Development administrator password |
| `USER_PASSWORD` | Development customer password |
| `OPERATOR_PASSWORD` | Development operator password |
| `PORT` | HTTP server port |
| `NODE_ENV` | Runtime environment |
| `BARBERSYNC_DEMO_MODE` | Optional override for demo account information |

Do not commit `.env`, runtime database files, logs, or `node_modules`.

## Notes

The forgot-password page is currently a user-interface flow only. The barber role does not yet have a dedicated operational dashboard.

## License

ISC
