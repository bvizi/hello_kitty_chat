# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A Hello Kitty terminal-themed chat landing page that fronts an n8n chatbot workflow. Static frontend + one Vercel serverless function acting as a proxy so the n8n webhook URL is never exposed to the browser.

## Architecture

```
Browser (index.html/script.js) --POST /api/chat--> api/chat.js --GET--> n8n webhook --> { text } back up the chain
```

- `index.html`, `styles.css`, `script.js` — static chat UI. No build step, no framework, no npm dependencies.
- `api/chat.js` — Vercel Node.js serverless function. Holds `N8N_WEBHOOK_URL` server-side (env var, never committed), does per-IP rate limiting (in-memory, best-effort), and applies a request timeout on the upstream n8n call.
- The browser calls `/api/chat` with `POST { message }`; `api/chat.js` calls n8n with `GET ?chatInput=<message>` (n8n's webhook only accepts GET). n8n responds with either `{ text }` or `[{ text }]` — both shapes are handled.

## Local development

This app cannot be tested by just opening `index.html` via `file://` — `/api/chat` needs the Vercel serverless runtime. Use:

```
npx vercel dev
```

This requires `N8N_WEBHOOK_URL` to be set locally (Vercel CLI will prompt to pull env vars from the linked project, or set it in `.env.local`, which is gitignored).

## Deployment

Pushing to `main` on GitHub auto-deploys to Vercel (Git integration is connected). Environment variables (`N8N_WEBHOOK_URL`) are set per-environment in the Vercel project settings, not in any committed file.

## Conventions worth knowing

- Client-side rendering always uses `textContent`, never `innerHTML`, when inserting chat messages (XSS prevention).
- `api/chat.js` is the only place that should ever reference `N8N_WEBHOOK_URL` — do not reintroduce it client-side.
- CSS design tokens (colors, etc.) live as custom properties in `:root` in `styles.css` — reuse them rather than hardcoding new colors. The `.claude/agents/ui-designer.md` subagent has more detail on the visual design system.
