# Gym Log

A simple, offline-first gym tracker for your phone. Built with Vite, React, TypeScript and vite-plugin-pwa, deployed on Vercel.

## What it does

- **One-tap start**: Home suggests the routine you did longest ago (Push, Pull & shoulders, Legs & biceps). The Workout tab lists every routine, and you can start an empty workout.
- **Fast logging**: every set is pre-filled with last time's weight and reps. Tap ✓ to log it, or type over it first.
- **Warm-up sets**: tap a set number to mark it W, or add one from the ⋯ menu. Warm-ups stay out of volume, bests and weight suggestions.
- **Rest timer** starts on its own after each set and stays visible on every tab, with a beep and a vibration when it ends. Set a different rest for any exercise from its ⋯ menu.
- **Progression hint**: when you hit your target reps on every set, it suggests the next weight (+5 lbs / +2.5 kg). One tap applies it.
- **Less scrolling**: finished exercises fold away and the next set is highlighted. Tap a folded exercise to open it again.
- **Form cues and notes** for each exercise, plus animated illustrations of 300+ exercises.
- **History** you can edit or delete, **Progress** charts per exercise, and gym days per week against your goal.
- **Creatine check-in** with a daily streak.
- **Backup / restore** (JSON) and **CSV export** for Sheets or Excel.

Data lives in the browser's localStorage on each device. It works with no connection after the first visit, and can be installed to the home screen.

Your history from `Beginner_Gym_Tracker.xlsx` is bundled in `src/data/seed.json` and loads on first open. Dates after week 1 were not in the sheet, so they are estimated from the week number and marked "date estimated" in History.

## Develop

```sh
npm install
npm run dev
npm run build && npm run preview   # test the offline service worker
```

## Deploy on Vercel

Import the repo in Vercel. It detects Vite; the defaults are right (build `npm run build`, output `dist`). `vercel.json` sets cache headers so updates to the app reach your phone.

## Credits

Exercise illustrations in `public/exercises/` are from [Workout Guide](https://github.com/bryllim/workout-guide) by Bryl Lim, adapted from [Everkinetic](https://github.com/everkinetic/data), licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). They are used unmodified. App code is MIT.
