# Solstice Tech Summit Kiosk — Next.js

## Run

```bash
cp .env.local.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000`.

The kiosk uses a physical QR scanner/keyboard-wedge through the focused registration-code input, plus demo buttons. The browser subscribes to the Express SSE endpoint and changes from `PENDING` to `CHECKED_IN` only after the backend receives the printer webhook.
