# Ecomtech

A start page with two modules: an AI advisor chat powered by Gemini, and an ecommerce dashboard. Plain HTML, CSS and JavaScript, plus one small Vercel Function that keeps the Gemini key private.

## Put it on Vercel

1. Go to https://vercel.com/new and import this repository. Keep the framework as "Other" and leave the build settings empty.
2. Under Environment Variables, add `GEMINI_API_KEY` with your key. Don't put the key in any file.
3. Press Deploy. If you add or change the key later, redeploy.

Anyone with the site's address can use the chat, and that uses your key. Set a spending limit on the key before you share the address.

## Run it on your computer

Needs Node.js 22.9 or later. Copy `.env.example` to `.env`, add your key, then run `npm run dev` and open http://localhost:3000.

## Where things are

| File | What it does |
|---|---|
| `index.html`, `chat.html`, `dashboard.html` | The three pages |
| `api/chat.js` | Talks to Gemini. The advisor's instructions are at the top |
| `js/config.js` | Your WhatsApp number for contact requests |
| `js/tabs.js` | What each dashboard tab shows |
| `js/data.js` | The sample data to replace with real accounts |

## What is real and what is sample

The chat gives live Gemini answers. Everything in the dashboard is sample data, and its buttons change only what is on the screen. Contact requests stay in the visitor's browser until a WhatsApp number is set.
