# Hello Kitty Terminal Chat

A Hello Kitty terminal-themed landing page that fronts an n8n chatbot workflow.

Live: https://claudecodetest-self.vercel.app

## How it works

The browser never talks to n8n directly. It calls a same-origin `/api/chat` endpoint (a Vercel serverless function), which holds the real n8n webhook URL server-side and forwards the message.

```
Browser --POST /api/chat {message}--> api/chat.js --GET ?chatInput=...--> n8n webhook
```

## Local development

Opening `index.html` directly won't work — `/api/chat` needs the Vercel serverless runtime. Instead:

```bash
npm i -g vercel   # or use npx vercel dev
vercel link       # first time only, links this directory to the Vercel project
vercel env pull .env.local   # pulls N8N_WEBHOOK_URL from Vercel
vercel dev
```

Then open the URL `vercel dev` prints (typically `http://localhost:3000`).

## Deployment

Push to `main` — GitHub is connected to Vercel for automatic deployment. Environment variables are managed in the Vercel project settings (Settings → Environment Variables), not in any committed file.

## Project structure

| File | Purpose |
|------|---------|
| `index.html`, `styles.css`, `script.js` | Static chat UI, no build step |
| `api/chat.js` | Serverless proxy: hides the n8n webhook URL, rate-limits by IP, times out slow upstream calls |
| `.env.example` | Documents the required `N8N_WEBHOOK_URL` env var (no real value committed) |
