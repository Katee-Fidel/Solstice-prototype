# Solstice Events Co. — Async Badge Check-In

Full-stack reference implementation for the Solstice Tech Summit 2026 kiosk pivot from a synchronous badge-printer API to an asynchronous message-queue + webhook architecture.

## Stack

- **Frontend:** Next.js (App Router), React, TypeScript
- **Backend:** Node.js, Express, TypeScript
- **Database:** MongoDB + Mongoose
- **Queue:** RabbitMQ
- **Realtime UI updates:** Server-Sent Events (SSE)
- **Validation/security:** Zod, Helmet, CORS
- **Local infrastructure:** Docker Compose

## Architecture

```text
Next.js Kiosk
   │ POST /api/check-ins
   ▼
Express API ───────────────► MongoDB
   │
   ├── atomic/idempotent check-in reservation
   │
   ▼
RabbitMQ print.requests
   │
   ▼
Vendor adapter / worker (simulator included)
   │
   │ POST /api/webhooks/printer
   ▼
Express webhook
   │
   ├── ignores stale/out-of-order print jobs
   ├── updates current operation atomically
   └── publishes SSE event
          │
          ▼
       Next.js UI
```

## Prerequisites

- Node.js **20+**
- npm 10+
- Docker Desktop / Docker Engine + Compose
- A MongoDB and RabbitMQ instance can be local Docker or externally hosted.

## 1. Start infrastructure

From the project root:

```bash
docker compose up -d
```

This starts:

- MongoDB on `localhost:27017`
- RabbitMQ AMQP on `localhost:5672`
- RabbitMQ management UI on `http://localhost:15672` (`guest` / `guest`)

## 2. Start the backend

```bash
cd backend
cp .env.example .env
npm install
npm run seed
npm run dev
```

Backend: `http://localhost:4000`

Health check: `http://localhost:4000/health`

The seed creates the three demo attendees:

- Sarah Kim / `SOL-001` / General Admission
- Daniel Mwangi / `SOL-002` / VIP
- Maya Patel / `SOL-003` / Speaker

## 3. Start the frontend

Open a second terminal:

```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev
```

Frontend: `http://localhost:3000`

## 4. Printer simulation

No third server is required for the demo. The backend process starts a small local printer simulator alongside the Express API. It consumes `print.requests`, waits 4.5 seconds, then calls the backend webhook. This represents the vendor-side asynchronous behavior.

By default it succeeds. You can force failure by setting:

```env
PRINTER_SIMULATOR_OUTCOME=failure
```

or use the demo controls in the kiosk to request a simulated failure through the backend.

## 5. Test the required flow

1. Open `http://localhost:3000`.
2. Click **Scan Sarah**.
3. The UI changes from `SCANNING` → `PENDING`.
4. The frontend remains pending while the queue/worker processes the request.
5. The worker calls the webhook.
6. The backend changes the current check-in to `CHECKED_IN`.
7. SSE updates the browser without refreshing.
8. Click **Scan Sarah** again.
9. The API returns `ALREADY_CHECKED_IN` and **does not publish another print request**.

### Test three attendees

Run the same flow for Sarah, Daniel and Maya. Each gets one successful print job.

### Test duplicate concurrency

Open two browser tabs and submit `SOL-001` at nearly the same time. The MongoDB conditional update + unique attendee index ensures only one operation becomes the active print operation. The other request receives an existing/pending or already-completed state instead of publishing a second badge request.

### Test out-of-order callbacks

The webhook accepts a `printJobId`. The backend only applies the callback if its job ID matches the attendee's **current** job. A stale callback for an older retry is ignored, so an old `SUCCESS` cannot incorrectly complete a newer operation.

## Environment variables

### Backend `.env`

```env
PORT=4000
MONGODB_URI=mongodb://127.0.0.1:27017/solstice_checkin
RABBITMQ_URL=amqp://guest:guest@127.0.0.1:5672
RABBITMQ_QUEUE=print.requests
FRONTEND_ORIGIN=http://localhost:3000
PRINTER_WEBHOOK_SECRET=change-me
PRINTER_SIMULATOR_OUTCOME=success
```

### Frontend `.env.local`

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
```

## Production notes

The included printer simulator is intentionally separated from the API. In production, replace it with the vendor's queue consumer/adapter and keep `/api/webhooks/printer` as the callback boundary.

Before production deployment:

- Put the API behind HTTPS.
- Store secrets in a secret manager.
- Authenticate/verify vendor webhook signatures rather than relying on the demo shared secret.
- Use a durable RabbitMQ queue and publisher confirms.
- Add dead-letter queues and retry policies.
- Add structured logging and metrics.
- Persist webhook/event IDs for vendor-level idempotency.
- Lock down CORS to the kiosk origin(s).
- Do not expose demo controls in the live kiosk.
