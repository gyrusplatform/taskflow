# Taskflow

A to-do app built with Next.js. It needs no database, external service or configuration: tasks are saved in the browser's local storage.

## Run it

Requires Node.js 20.9 or newer.

```bash
npm ci
npm run build
npm start          # http://localhost:3000, or set PORT
```

For development, use `npm run dev`. `npm run lint` checks the code and `npm test` runs the unit tests (tests need Node.js 22.18 or newer).

## Deployment

| Setting | Value |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Start | `npm start` |
| Port | `PORT`, default 3000 |
| Health check | `GET /api/health` |

Both environment variables are optional. They are read at run time, so a change needs a restart but not a rebuild.

| Variable | Default | Purpose |
|---|---|---|
| `APP_VERSION` | version in `package.json` | Shown in Settings and the health check |
| `APP_ENV` | `NODE_ENV` | Environment name, such as `staging` |

The health check returns:

```json
{ "status": "ok", "version": "1.0.0", "environment": "production", "uptimeSeconds": 42, "startedAt": "2026-12-16T10:00:00.000Z" }
```

## Two-minute demo

1. Open the app and choose **Load sample data**.
2. On Today, type `Submit report tomorrow 5pm #FYP p1` and watch the details appear as you type.
3. Complete a task, then press **Undo**.
4. Drag a card across the **Board**, then drag a task to another day in **Calendar**.
5. Press `Ctrl K` and search for a task.
6. Show **Insights**, then switch to the dark theme in **Settings**.
7. Redeploy with a new `APP_VERSION` and refresh **Settings** to show the new version.

## Good to know

- Tasks belong to one browser and one address. Use Export and Import in Settings to move them.
- Put text in "double quotes" when adding a task to stop words like Friday being read as a date.
