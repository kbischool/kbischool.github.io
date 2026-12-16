# School calendar

The website calendar (`/calendar.html`, and the "term dates" strip on the home page) shows what is **on now**, what is **next**, and a **timeline** of everything coming up. Dates are compared with the visitor's own date, so nothing needs editing as the session moves on.

## Two places the dates come from

1. **The KBI Portal (the normal way).** Admin → Calendar → *Add a date*, *Edit* or *Delete*. Every change is copied to the school's public record (`publicSchools/{id}.calendar`), and the website reads it on each visit. Opening the Calendar page as an admin also re-copies it, so nothing is missed.
   Once the portal holds the session's terms (for example after pressing *Load 2026/2027 calendar*), the website shows the portal's list only. Until then the website shows the built-in dates below plus anything the admin has added.
2. **`src/calendar/calendar.json` (built-in fallback).** Shown if the portal has no terms yet or cannot be reached. Edit it on GitHub (pencil icon) and commit; the site republishes in 2 to 3 minutes. The build stops with a clear message if a date is invalid or terms overlap.

## Start of each session

1. In the portal: Admin → Calendar → add the new session's terms, open days, breaks and vacations (or load the ministry calendar if the portal offers it).
2. Optional: update `src/calendar/calendar.json` with the same dates so the fallback is current.

## One-time setup

Publish the latest `portal/firestore.rules` (Firebase Console → Firestore → Rules → Publish). Without it the portal still saves events but shows a warning that the website copy could not be updated.
The deploy workflow passes `VITE_FIREBASE_PROJECT_ID`, which the site build uses to find the public record.
