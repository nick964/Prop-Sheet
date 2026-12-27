# PropSheet

Super Bowl prop pools: make picks, play in groups, and follow the scores live.
Next.js on Vercel, with Firebase Auth and Firestore. There is no separate backend.

## Run it locally

Needs Node 22.18+, Java 17+, and the Firebase CLI (`npm i -g firebase-tools`).

```bash
npm install
firebase setup:emulators:firestore   # once
npm run emulators                    # terminal 1: local Auth + Firestore with sample data
npm run dev                          # terminal 2: http://localhost:3000
```

Log in as `admin@example.test` or `player@example.test`, password `password`.
Local development never touches real data.

| Command | What it does |
|---|---|
| `npm test` | API, permissions, and scoring tests against emulators |
| `npm run test:load` | Kickoff and scoring with 10,000 entries |
| `npm run typecheck`, `npm run lint`, `npm run build` | The usual checks |

## Set up production

1. **Firebase console:** create a project and a web app. Under Authentication, turn on
   Email/Password (including Email link) and Google, and add your domain to the authorized domains. Create a
   Firestore database in a US East region, to sit close to Vercel's default region.
2. **Rules:** `firebase deploy --only firestore --project YOUR_PROJECT_ID`
3. **Vercel:** set the variables listed in `.env.example`, then deploy.
4. **Admin:** sign up on the site, put `FIREBASE_SERVICE_ACCOUNT` in `.env.local`, and run
   `npm run make-admin -- you@example.com`. Log out and back in.
5. **Billing:** switch to the Blaze (pay-as-you-go) plan and set a budget alert before inviting
   anyone. The free plan sends only 5 login-link emails a day, and won't cover game-day reads.

## Running a game

1. `/admin/questions`: write the props before sharing invite links.
2. `/admin`: turn on **Game started** at kickoff. This locks every pick.
3. Enter official answers as they happen. Turn on **Game over**, then **Results are final**.

## How it handles a crowd

- An official answer is one write to `live/game`. Browsers listen to that document and work
  out scores themselves (`src/lib/game.ts`). Nothing polls.
- Kickoff packs every pick into compressed snapshots, so a group page is about two reads
  however many people are in the group.
- Players only write to their own documents, so nothing becomes a bottleneck.
- Pages are static and served from the CDN.

| Firestore path | Contents | Browser access |
|---|---|---|
| `live/game`, `live/questions` | Game state, official answers, prop sheet | Anyone can read |
| `live/leaderboard` | Global top 100 and score counts | Logged-in users can read |
| `users/{uid}` | Profile and group ids | None |
| `groups/{id}/members/{uid}` | Membership and picks | None |
| `boards/{id}`, `snapshots/{lockId}` | Picks frozen at kickoff | None |

Everything marked "None" goes through the API routes in `src/app/api`, which check permissions.
