# PropSheet project notes

## Design direction

The owner liked the mobile-first redesign. Prioritize how quickly players can fill out a sheet on a phone. Keep large answer targets, sticky mobile progress and navigation, automatic drafts, Quick Pick with undo, and review before locking in picks. The desktop layout uses a progress sidebar. The visual style pairs violet, mint, and coral with Anton headings, Inter body text, and custom football illustrations.

## How the sheet works

- The homepage explains the game and previews sample props. `/practice` uses 24 practice props from `src/app/components/practice.ts` based on Super Bowl LIX. Practice picks stay on the device and never count toward group scores.
- Real entries start at `/profile` → `/submit/[groupId]`. Both experiences use `SubmitForm.tsx`, `PickOptions.tsx`, and `Sheet.module.css`. Real drafts are scoped to the player and group in local storage.
- Keep the original answer codes (`Y`, `N`, `O`, `U`) when saving picks. Players follow results at `/track/[groupId]`. Admins enter official answers at `/admin` and edit props at `/admin/questions`.

## Data

Firebase replaced the Java API and next-auth. See the README for the data layout.

- Thousands of people use this at the same moment. Never add polling, a per-player write to a shared document, or a query that reads one document per group member after kickoff.
- `src/lib/game.ts` holds shared types and scoring. `useLive` follows the public live documents, and `api`/`useApi` call the API routes. Components never query Firestore directly.
- All writes and permission checks live in `src/lib/server/pool.ts`. `firestore.rules` denies everything except reading `live/*`.
- Picks close inside the submit transaction. Other people's picks stay hidden until kickoff.

## Logging in

Email links are the main way in, with Google and passwords as alternatives. A link lands on `/welcome`, which finishes the login and asks new players for a name. `src/lib/next.ts` lists the pages a login may return to, so add new destinations there.

## Dependencies

Keep the `jose` 5 override in `package.json`. Vercel can't `require()` ES modules, so `jwks-rsa` with `jose` 6 makes every API route return an empty 500 there, even though it works locally.

## Verification

Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`. Run `npm run test:load` after touching kickoff, scoring, or snapshots. `npm run emulators` with `npm run dev` gives a full local game, including an admin account.
