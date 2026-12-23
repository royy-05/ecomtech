# Ecomtech

A start page with three modules: an AI advisor chat powered by Gemini, a dashboard for each client, and an admin dashboard for the Ecomtech team. Plain HTML, CSS and JavaScript, plus one small Vercel Function that keeps the Gemini key private.

## Put it on Vercel

1. Go to https://vercel.com/new and import this repository. Keep the framework as "Other" and leave the build settings empty.
2. Under Environment Variables, add `GEMINI_API_KEY` with your key. Don't put the key in any file.
   Once the key has billing, you can also add `GEMINI_SEARCH` with the value `on` for answers that use live Google Search.
3. Press Deploy. If you add or change the key later, redeploy.

Anyone with the site's address can use the chat, and that uses your key. Set a spending limit on the key before you share the address.

## Run it on your computer

Needs Node.js 22.9 or later. Copy `.env.example` to `.env`, add your key, then run `npm run dev` and open http://localhost:3000.

## Where things are

| File | What it does |
|---|---|
| `index.html`, `chat.html`, `dashboard.html`, `admin.html` | The pages |
| `api/chat.js` | Talks to Gemini. The advisor's instructions are at the top |
| `js/home.js`, `css/home.css` | The start page |
| `js/config.js` | Your WhatsApp number for contact requests |
| `js/tabs.js` | What each client dashboard tab shows |
| `js/admin.js` | The admin dashboard: tabs and sample data |
| `js/shell.js` | The menu, tables and side panel both dashboards share |
| `js/data.js` | The sample data to replace with real accounts |

## What is real and what is sample

The chat gives live Gemini answers. Both dashboards use sample data, and their buttons change only what is on the screen. Contact requests stay in the visitor's browser, so the admin dashboard shows only requests made in the same browser. The admin dashboard has no login yet: add one, and a database, before it holds real leads.
