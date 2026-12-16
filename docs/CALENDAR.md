# School calendar

The calendar page (`calendar.html`), the "term dates" strip on the home page and the menu and footer links all come from one file:

`src/calendar/calendar.json`

## Each new session

1. Open `src/calendar/calendar.json` on GitHub and press the pencil icon.
2. Change `session`, `title`, `source` and every date (format `YYYY-MM-DD`) to match the new Ministry circular. Keep the same shape: three terms, each with resumption, open day, mid-term break and vacation.
3. Update `next` (when the following session begins) and `notes` if the circular changed them.
4. Commit. The site rebuilds and publishes by itself.

`pair: true` on a row shows two consecutive days ("Thursday 29th & Friday 30th October"). `duration` is shown exactly as written. The build stops with a clear message if a date is not a real date, a row ends before it starts, or a term starts before the last one ended.

The page marks "On now" and "Next" using the visitor's own date, so nothing else needs editing during the session. The KBI Portal has its own calendar (Admin → Calendar) that is seeded separately.
