# SupportDesk

A customer support ticket management application built with MongoDB, Express, React and Node.js.

**Status:** Phase 3 of 6 is complete. The REST API is finished, with login, tickets, comments, assignment,
user management and dashboard statistics. The website screens for these come next.

## Structure

| Folder | Contents |
|---|---|
| `backend/` | Express REST API and Mongoose models |
| `frontend/` | React application built with Vite |
| `docs/` | Explanation of every phase. Start with [docs/README.md](docs/README.md) |

## Run it locally

You need Node.js 22.22 or later and a MongoDB database (Atlas or local).

```bash
# Terminal 1: API on http://localhost:5001
cd backend
npm install
cp .env.example .env    # then fill in MONGODB_URI and JWT_SECRET
npm run seed            # sample data, development only
npm run dev

# Terminal 2: website on http://localhost:5173
cd frontend
npm install
npm run dev
```

## API

The endpoint table, roles and examples are in [docs/phase-3-backend.md](docs/phase-3-backend.md).

## Checks

Run these in either folder: `npm test` and `npm run lint`. The frontend also has `npm run build`.
