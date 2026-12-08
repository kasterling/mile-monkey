# Mile Monkey LLC

An AI-driven OTR trucking command center and interactive family road-trip journal built for **Mile Monkey LLC (Prime Inc. Reefer Division)**.

[![Deploy on Railway](https://railway.com/button.svg)](https://railway.com/new/github?repo=https://github.com/kasterling/mile-monkey)
[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/kasterling/mile-monkey)

## Features

- **Interactive Family & Friends Map & Road Log (`/family` or `?mode=family`)**
  - Live rig tracker (*Freightliner Cascadia Unit #663122* + *53' Prime Eco Reefer #232097* & Co-Pilot *Miles*) with current highway, milepost, cargo, setpoint temperature, and ETA.
  - Interactive Leaflet road atlas with interstate route history, clickable vlog stop pins, Prime Inc. terminals, and **Trip Replay** truck animation.
  - **Lower-48 States Driven Passport** tracking states visited across America.
  - Editorial road-trip blog & vlog feed with tag filtering, search, instant reactions (`❤️`, `🚚 Honk`, `☕`, `👋`), full postcard reader modal, and persistent Family & Friends Guestbook.
  - **AI Vlog & Blog Studio**: Turn quick cab notes into polished family postcards, road-trip vlog scripts, and camera hooks.
- **Mile Monkey LLC Business KPIs Dashboard**
  - Executive KPI ribbon: Net Business Profit, Prime Owner Settlement (configurable split % + 100% FSC + accessorials), Net $/mi vs. Break-Even CPM, Total Miles & Deadhead %, Tractor MPG & Fuel/mi, On-Time Delivery %, and Quarterly Tax Reserve.
  - Interactive SVG visualizations: *Weekly Settlement vs. Operating Cost & Net Profit* and *Where Every Settlement Dollar Goes*.
  - **AI Business KPI & Profit Coach**: Grounded in live fleet data to analyze MPG savings, deadhead leaks, quarterly tax reserves, and top/bottom lanes.
  - Load & Settlement Ledger with **+ Log Load** and **LLC & Prime Split Settings**.
- **FMCSA HOS & Reefer Trip Planner + AI Load Strategist**
  - **AI Dispatch Offer Quick-Parser**: Paste dispatch offer text to extract lane, miles, deadhead, linehaul, FSC, commodity, reefer temp, and available cycle hours.
  - Full **FMCSA Hours of Service (11/14/70)** multi-day schedule builder (including mandatory 30-min breaks, 10-hr sleeper resets, and automatic 34-hr restart warnings).
  - Prime Inc. Reefer economics: Tractor diesel + Continuous/Cycle-Sentry reefer fuel burn, pro-rata fixed overhead, tolls/scales, Load Grade (`A+` to `PASS`), mini corridor map, Mountain Pass advisories, and 1-tap **Dispatch to Active Loads**.

## Privacy & Optional AI Keys

| Environment Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | HTTP server port |
| `DATA_DIR` | `./data` | Directory for atomic `state.json` persistence |
| `OWNER_PASSCODE` | *(empty)* | Optional passcode locking Business KPIs, Trip Planner & owner mutations while keeping `/family` and `/?mode=family` public |
| `GEMINI_API_KEY` | *(empty)* | Optional Google Gemini 2.5 Flash API key for AI Coach, Strategist & Vlog Writer |
| `OPENAI_API_KEY` | *(empty)* | Optional OpenAI GPT-4o Mini API key (used if `GEMINI_API_KEY` is unset) |

When neither `GEMINI_API_KEY` nor `OPENAI_API_KEY` is configured, Mile Monkey LLC runs on its **Built-in OTR Smart Engine** with zero external API keys required.

## Quick Start

```bash
npm install
npm start
```

Open `http://localhost:3000` for the full Owner View or `http://localhost:3000/family` for the public Family & Friends view.

## Cloud Deployment

### Railway (Recommended — supports persistent volumes)
1. Deploy `kasterling/mile-monkey` on [Railway](https://railway.com).
2. Attach a persistent Volume mounted at `/app/data` so your loads, check-ins, vlog posts, and guestbook notes persist across redeploys.
3. Set `OWNER_PASSCODE` in Variables so you can safely share your public `/?mode=family` URL while keeping business KPIs private.
4. *(Optional)* Add `GEMINI_API_KEY` or `OPENAI_API_KEY` for live LLM responses.

### Render
1. Deploy via `render.yaml` (`npm ci --omit=dev` -> `npm start`).
2. Set `OWNER_PASSCODE` (and optional AI keys) in Environment Variables.

### Docker
```bash
docker build -t mile-monkey .
docker run -d -p 3000:3000 -v mile_monkey_data:/app/data -e OWNER_PASSCODE=your-secret mile-monkey
```
