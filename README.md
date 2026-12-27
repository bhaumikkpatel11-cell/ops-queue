# Ops Queue
A small request triage and assignment app: Next.js, TypeScript and SQLite (Node's built-in `node:sqlite`).

## Setup and run
You need Node.js 22.13 or newer.

    npm install
    npm run dev        # open http://localhost:3000
    npm test
    npm run build && npm start   # production mode

Data is stored in `data/queue.db` and survives restarts. To start again from the seed data, stop the server and delete the `data` folder.

## API
| Method | Route | Purpose |
|---|---|---|
| GET | /api/agents | List agents |
| GET | /api/requests | List requests with assignment and unassigned reason |
| POST | /api/requests | Create: `{ "title", "priority", "skill", "effortPoints" }` (201, or 400 with `errors`) |
| POST | /api/assignments/run | Run assignment: `assignedCount`, `unassignedIds`, `unassigned` |


**Algorithm.** Greedy: sort unassigned requests by priority, createdAt, ID. For each, keep agents with the skill and enough capacity, then pick the most remaining capacity (ties: lowest agent ID). The run is one database transaction. The logic is in `lib/assign.ts`, separate from the database.


## Screenshot
![Queue](docs/screenshot.png)

## Incomplete items and time spent
- Incomplete items:NA
- Time spent:4 Hours 15 Minutes
