# Queue matchmaking

## Play flow

Open Online, choose a fighter, and select 1v1 or 3v3 to enter its pool. 1v1 starts when two players are waiting; 3v3 starts at six. Teams fight simultaneously with friendly fire disabled. Eliminated players watch until their team is out. A match ends on team elimination or after three minutes; remaining proportional team health breaks a timeout, with exact ties drawn. Results display for five seconds, then players can requeue.

The first version is FIFO casual matchmaking. It does not pretend to provide League-style ranks, MMR, parties, regions, or account persistence. A short disconnect pauses the match while the player reconnects to the same slot. Each player has a cumulative 15-second grace budget per match. Explicit leave or expiry cancels the match. Online matches use all five fighters and their kits; random loose-weapon pickups remain a local-mode feature.

## Local development

Run `npm install`, then in separate terminals:

```
npm run server
npm run dev -- --port 5199
```

Open the game in two browser sessions for 1v1, or six for 3v3. Local browser previews connect to port 8787 automatically. Each browser connection is a player. Test clients are used only by the explicit smoke-test script, never by the live queue.

```
npm run check
npm test
npm run server:build
node tools/smoke-online.mjs
```

The server accepts inputs only and owns positions, health, energy, hit detection, teams, match clocks, and results. Simulation runs at 60 ticks/second; snapshots are sent at 20/second. It bounds message size and connection count, validates intents, rate-limits messages, expires held input, and heartbeats dead connections.

## Public Android/iOS and browser access

A public server has NOT been deployed. The game must be rebuilt with the SAME `VITE_MATCHMAKING_URL=wss://your-server.example` value for every player. Native bundles intentionally have no localhost fallback. Without a configured endpoint they show matchmaking unavailable, while offline play remains usable.

1. Deploy this Node service to a host with persistent WebSocket support. Build with `npm ci && npm run server:build`, run `node server-dist/index.mjs` (or use the supplied Dockerfile).
2. Set `PORT` as required by the host. Terminate TLS at its reverse proxy, supporting WebSocket upgrades. `/health` is a health check.
3. Set `ALLOWED_ORIGINS` to a comma-separated list of your browser URL and native origins (`capacitor://localhost` on iOS; check the actual configured Android origin, typically `https://localhost`). An unset value allows origins for local development; origin filtering is not player authentication.
4. Set `VITE_MATCHMAKING_URL` at frontend build time, then run `npm run native:sync` and rebuild both apps.
5. Test real devices across different networks before distribution.

Queues and matches live in memory in one service process. Keep one replica; independent replicas do not share a pool. Restarts cancel queued/active sessions. Account authentication, shared persistence, regional routing, horizontal scaling and recovery across server restarts are future work; do not market this as ranked matchmaking.

## Files

- `server/lobby.ts`: separate FIFO pools, cancellation, team assignment.
- `server/match.ts`: six-player simulation and combat.
- `server/index.ts`: WebSocket lifecycle, validation, heartbeat, status and match dispatch.
- `src/matchmaking.ts`: connection, queue state and cancellation.
- `src/online-hud.ts`: all-player portraits, team health, clock and result status.
- `src/combat.ts`: shared overlap-safe melee volume used locally and online.

## Verified locally

September 19, 2026: client/server type checks, 15 regression tests, eight real WebSocket test clients across isolated 1v1/3v3 pools, six-player browser rendering at 844×390, Android debug build, and unsigned iOS simulator build passed. Internet latency and physical-device multiplayer remain unverified until a public endpoint is configured.

## Production preparation update

See [PRODUCTION-TR.md](PRODUCTION-TR.md) for deployment and store steps. `npm run test:online` exercises reconnect, expiry, queue isolation and origin filtering. `npm run test:load` runs a local 30-player synthetic smoke. Client presentation uses 50 ms position interpolation, not prediction/rollback. Resume tokens are memory-only; killing the app or restarting the server cannot restore a match. Production requires ALLOWED_ORIGINS. Docker Compose and Caddy files are prepared but not executed on this machine.
