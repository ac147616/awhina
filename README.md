# Āwhina — carry less, live more

A prototype that reduces the invisible mental load of working mothers. It takes everything on her mind — work deadlines, household admin, family logistics, health and cycle data — and builds one humane, adaptive daily plan.

*Āwhina* is te reo Māori for "to help, to support." To rename the app, change `APP_NAME` at the top of `src/App.jsx`.

## Run locally
```bash
npm install
npm run dev
```

## Deploy to Vercel (~2 minutes)
1. Push this folder to a GitHub repo (or drag-and-drop at vercel.com/new).
2. Import the repo on vercel.com — Vite is auto-detected, no config needed.
3. Deploy. Done.

**Optional real AI:** add `ANTHROPIC_API_KEY` in Vercel → Settings → Environment Variables and the `/api/plan.js` endpoint becomes a live Claude-powered planner. The app works fully without it — the built-in engine in `src/planner.js` handles planning, cycle phases, and wellbeing-based rearranging.

## Deploy to Render
New → Static Site → connect repo → Build command `npm run build`, Publish directory `dist`.

## Demo script (the judges' wow moment)
1. **Today tab** — show the load meter and the full day already arranged: work blocks, school run, lunch, protected personal time.
2. **Trackers** — add a task live ("Book Mia's dentist", high priority, deadline tomorrow) → it slots into today automatically.
3. **Check-in** — drag Energy down to "Running on empty", tap "Fatigue" + "Anxious", press **Adapt my day**.
4. Back on Today: the schedule visibly reshuffles — low-priority tasks move to **Carried for you**, a breathing break appears before work, the workout becomes a gentle walk, wind-down moves earlier. Point at the load meter: *"She's holding less, and nothing got dropped."*
5. **Health** — show the cycle phase strip and how it shapes workout intensity and meal suggestions.
6. **Learn** — the stereotypes/education page with the graphic novel QR code, tying the tech back to culture change.

## What's real vs. mocked
- Real: planning engine, wellbeing-adaptive rearranging, cycle phase logic, persistence (localStorage), all UI.
- Mocked for the demo: Google Calendar sync, notifications, QR code (replace `.qr` block in `LearnView` with a real QR image of your book link).
