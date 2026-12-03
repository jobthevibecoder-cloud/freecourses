# freeCourses

Structured, free learning paths built from the best open YouTube courses.
Streaks, progress tracking and verifiable certificates keep learners going.

- `backend/`  Express 5 + Neon Postgres API, YouTube seeder
- `frontend/` React + Vite app

## Quick start
1. `cd backend; cp .env.example .env` and fill it in (Neon URL, JWT secret, YouTube key)
2. `npm run migrate; npm run seed; npm run dev`
3. `cd ../frontend; npm run dev` then open http://localhost:5173

## Adding courses
Add a tag entry to `backend/seeds/catalog.json` (`query` or `playlistId`) and run `npm run seed`.
PRs welcome.