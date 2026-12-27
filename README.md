# Ecomtech

A clickable prototype of the full Ecomtech journey, in plain HTML, CSS and JavaScript. It needs no backend: everything a visitor enters stays in their own browser. The AI chat can also use live Gemini answers through one small Vercel Function.

## The journey

1. **Register or log in.** Any details work. The password is never saved.
2. **Choose a customer type.**
   - Existing brand: brand and data audit, then AI brand intelligence.
   - New entrepreneur: budget and preferences, AI market research, category and products, supplier and packaging.
   - Dropshipper: a short path of its own. Budget, market research, products, profit check, supplier, then store and test ads. It skips packaging, the sales call and the proposal.
3. **AI business report**, sales consultation, service proposal, brand building.
4. **Dashboard:** `dashboard.html` for brands and `dropship.html` for dropshippers. Both have the same tabs with different data: competitor analysis, beat competitors, store, logistics, finance, ads, SEO, analytics, creator pool, AI growth engine and scaling. Its sample data follows the customer's brand, category and sales.

To show it quickly, choose "Fill every step" in the setup menu. "Start again" clears that account's answers. The admin dashboard shows the same customers, calls and proposals in the same browser.

## Mira, the AI manager

Mira sits in the corner of both dashboards. Ask for any figure, such as "how is my business doing?", or give it work, such as "ship all orders", "pause weak ads" or "raise the price of the mug set to 1,099". Mira shows the cost and the profit first, and changes the dashboard only after you press Approve. Every change can be undone and is listed under AI growth engine, AI action log. A switch at the top of the chat stops all changes.

Mira follows set rules on sample data. No real order, ad, price or message changes.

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
| `index.html`, `account.html`, `journey.html`, `chat.html`, `dashboard.html`, `dropship.html`, `admin.html` | The pages |
| `js/store.js` | Accounts and answers saved in the browser, the list of steps, services and sample prices |
| `js/catalog.js` | Sample categories, products, suppliers and creators |
| `js/journey.js`, `css/journey.css` | Every setup step |
| `js/market.js` | Competitor analysis and Beat competitors tabs |
| `js/assistant.js`, `css/assistant.css` | Mira, the AI manager: the avatar, the chat and the words it understands |
| `js/actions.js` | Everything Mira can change, with its profit check and its undo |
| `js/more.js` | Finance, creator pool, growth engine and scaling tabs |
| `js/demo-chat.js` | Prepared chat answers, used when Gemini is not connected |
| `api/chat.js` | Talks to Gemini. The advisor's instructions are at the top |
| `js/home.js`, `css/home.css` | The start page |
| `js/config.js` | Your WhatsApp number for contact requests |
| `js/tabs.js` | What each client dashboard tab shows |
| `js/admin.js` | The admin dashboard: tabs and sample data |
| `js/shell.js` | The menu, tables and side panel both dashboards share |
| `js/data.js` | The sample data to replace with real accounts |

## What is real and what is sample

Only the chat can be real, and only when `GEMINI_API_KEY` is set. Without it, the chat gives prepared answers marked as demo answers.

The other "AI" steps don't use AI. They are sums and simple rules over what the visitor entered and sample data. No website is opened, no account is connected, nobody is called and no payment is taken. Prices, suppliers, creators and market figures are samples.

There is no real login. Anyone with the link can open every page, including the admin dashboard, but they see only what was entered in their own browser. Add a login and a database before it holds real customers.
