# DoomBreak league

[Play on GitHub Pages](https://manavsonani0707.github.io/doombreak/)

Guests can play all 20 games, complete trials, earn local Glow, compete against bots and download backups. A completed day earns 46 XP. The 500-level journey takes 1,095 full days from a new profile plus successful trials. Every fifth level is a guardian. Daily tasks renew at local midnight. Competitive rank renews every two calendar months at midnight in India. Journey level and trophies carry over.

## Owner setup on Cloudflare Free

1. Open [Deploy to Cloudflare](https://deploy.workers.cloudflare.com/?url=https://github.com/manavsonani0707/doombreak) in your own account. The deploy button creates a copy of this public repository. Give it a separate name such as `doombreak-league`. The original GitHub Pages site stays in place.
2. Stay on Workers Free. Use a new D1 database bound to `DB`. Cloudflare should replace the placeholder database ID during setup. Confirm the build command is `npm run build` and the deploy command is `npm run deploy`. The latter applies migrations before deploying.
3. Open the generated HTTPS workers.dev address. In League, choose Online. Register two test players in separate browsers and keep each private key. Check that a Normal match leaves rank unchanged and that a Ranked win appears on the board.
4. To enable online features at the original GitHub Pages address, put just the verified Worker origin, without a trailing slash, in `CLOUD_ORIGIN` in `online.js`. Increment the shell number in `sw.js` and release label in `app.js`. Keep secrets and player keys out of the repository. Deploy future server changes to the same Worker and DB. Sync changes to the separate deployment copy if using the deploy button.

For a local development environment, use Node 22 or later and run `npm install` followed by `npm run dev`. For manual deployment, replace the placeholder database ID with the ID from your own D1 dashboard first.

## Progress and privacy

- Save the private player key outside the app. It signs the player in on other devices. Lost keys cannot be recovered. Each session lasts 30 days. Sign out on shared devices. A player key and a file backup serve different purposes.
- A new account copies existing guest progress. Signing out returns to the guest profile. Clearing site data can remove unsynced changes, device settings and guest saves. Use League, Online, Device backup before switching devices. A file backup includes habit text. Keep it private.
- Signed-in progress syncs after changes when connected. The server rejects stale backups. If two devices change a save, download the local file before restoring the newer cloud copy. Saves do not merge. Play on one device at a time. Chat, custom habit wording and reset triggers stay on the device.
- Online rooms are by invitation. Choose two or four players. Share only the room code. Complete the same seven questions within 24 hours or before the season ends, whichever comes first. Refresh for results. The highest positive scores share first place. The server scores submissions and records at most one award per player per room.
- The public board shows up to 100 Ranked winners for this season, ordered by online rank points, seasonal cups and alias. Journey levels and daily tasks are self-reported. They never add online rank points. Normal rooms earn coins and cups only. Offline league points are separate.
- The account database contains alias, key and session digests, progress snapshots, room entries, awards and short-lived request counters. API requests require a session except for sign-in, registration and leaderboard reads. Request limits are basic abuse controls. These casual competitions have no cash prizes or real-money transactions. They do not prevent collusion.

## Granting online coins

Online coins come from server award records. A backed-up completed day earns 25. A two-player win earns 10 and a four-player win earns 20. Only an account operator with database access can issue a gift. In the D1 console use a real alias, current season start month and a unique gift ID. Repeating the same gift ID for the same player has no effect.

```sql
INSERT OR IGNORE INTO awards(player,source,season,coins)
SELECT alias,'gift-welcome-001','2026-11',50
FROM players WHERE alias='REPLACE_WITH_ALIAS';
```

The game has no preset minting pool. Storage, database operations and requests have real limits. Monitor [Workers usage](https://developers.cloudflare.com/workers/platform/limits/) and [D1 usage](https://developers.cloudflare.com/d1/platform/pricing/). Online features can become unavailable when free quotas run out. Offline play and file backups remain available.
