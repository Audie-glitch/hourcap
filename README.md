# HourCap

The week ends when the cap does.

A local-first hard weekly project hour budgeter. Freelancers set a hard time-cap per project and place hour blocks on a Mon-Sun grid (8:00-18:00). Adding a block that would overflow a cap is refused and remaining hours are shown. Auto-place fills leftover unscheduled hours into the next empty weekday slots, one hour at a time, then stops.

v1 is a local week planner, not a Google Calendar sync. State lives in this browser under hourcap-v1.

## Port

Vite is bound to 127.0.0.1 port 5192 (strict).

## How to try

Needs Node 20+.
cd /workspace/builds/hourcap
Then install dependencies and start the dev server.

cd /workspace/builds/hourcap, npm install, npm run dev.

1. Open http://127.0.0.1:5192/
2. Sample. Three projects. Client A used 12/20, B 3/8, Side 0/4.
3. Auto-place Side project. Used becomes 4/4. Four new weekday blocks appear. Another Auto-place does nothing (cap full).
4. Try to add a 2h block to Side project. Refused (0 remaining).
5. Reload: persists (hourcap-v1).
6. Two-click Clear. No window.confirm.

Scripts: dev, build, preview (all on 127.0.0.1:5192).

## Sample remaining hours

- Client A cap 20h, 12h placed Mon-Wed mornings (8:00-12:00 each day). Remaining **8h**.
- Client B cap 8h, 3h Thursday morning (8:00-11:00). Remaining **5h**.
- Side project cap 4h, 0 placed. Remaining **4h**.

Auto-place Side project writes four 1h blocks into the first empty weekday slots (Mon 12:00, 13:00, 14:00, 15:00) and stops with the bar full (4/4). A second Auto-place places nothing. A 2h manual block on Side is refused because remaining is 0.

Armed Remove (project or block), Clear, and Sample-over-nonempty buttons show Sure? and auto-disarm after 4 seconds.

## Scope

Local-only Vite + React + TypeScript. Client-side only.
No login, no payments, no cloud, no remotes, no LLM, no deploy, no shop worker, no calendar OAuth.
