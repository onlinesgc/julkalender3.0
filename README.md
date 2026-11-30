# julkalender3.0

Discord advent-calendar bot (TypeScript + discord.js + mongoose/MongoDB).

## Run with Docker Compose (recommended)

Everything (bot + a local MongoDB database) in one command:

```bash
cp .env.example .env        # then set DISCORD_BOT_TOKEN in .env
docker compose up --build
```

What you get:

- The bot app built from `Dockerfile` and run in its own container.
- A **MongoDB** container (`mongo:8.0`), with data persisted in a named volume.
- The database **published to your computer** on port `27017`.

### Accessing MongoDB from your computer

Connect with any MongoDB client (MongoDB Compass, mongosh, VS Code, etc.) using:

```
mongodb://localhost:27017/julkalender
```

For example:

```bash
mongosh mongodb://localhost:27017/julkalender
```

### Local MongoDB vs. online MongoDB Atlas

The app works with **both**:

- **Local (default in docker-compose):** `MONGODB_URI=mongodb://mongo:27017/julkalender`
  inside compose, or `mongodb://localhost:27017/julkalender` when the app runs on
  your machine. If `MONGODB_URI` is unset/blank the app falls back to
  `mongodb://127.0.0.1:27017/julkalender`.
- **Online MongoDB Atlas from the MongoDB team:** set `MONGODB_URI` in `.env` to
  your Atlas string, e.g.
  `mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/julkalender?retryWrites=true&w=majority`.

> Note: when `MONGODB_URI` is set in `.env`, docker-compose uses it for the app.
> To use the local MongoDB container, leave `MONGODB_URI` unset (or remove it).

## Run the app without Docker

```bash
npm ci
# provide a MongoDB (local `mongod`, or `docker run -p 27017:27017 mongo:8.0`)
# and set DISCORD_BOT_TOKEN + MONGODB_URI (see .env.example)
npm run dev        # or: npm run build && npm start
```

## Build just the app image

```bash
docker build -t julkalender3.0 .
docker run --rm -e DISCORD_BOT_TOKEN=... -e MONGODB_URI=mongodb://host.docker.internal:27017/julkalender julkalender3.0
```
