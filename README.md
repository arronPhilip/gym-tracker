# Torsa

Torsa was called GymTrack until December 2026. The repository, the web address and the names used inside the code (cookies, database models, saved drafts and the export format) keep the old name, so nothing already saved is lost.

A Google-authenticated, multi-user workout website built with React + Vite, Express and MongoDB. Every weight is drawn on the equipment it belongs to: barbell lifts show the plates to load on each side, in standard plate colours. Works on phone, tablet and desktop, and follows the device's light or dark setting.

## Live app

**Open Torsa:** https://gymtrack-arron.onrender.com/

The free hosted service may sleep between visits and take a short time to wake up. The landing page and health check are online, but Google sign-in is not yet working on the hosted domain: the configured Google OAuth client must authorize `https://gymtrack-arron.onrender.com` before users can sign in and access their private workouts.

## Start on this computer

Open PowerShell and run:

```powershell
cd C:\Users\Lenovo\gym-tracker
npm run dev
```

Keep that terminal open. Open **http://127.0.0.1:5173** in your browser. Press **Ctrl+C** in the terminal to stop both the website and backend.

The assistant-run preview is temporary and may stop when its execution environment closes or times out. For normal use, run the command in your own PowerShell terminal. Stop any existing assistant preview first (ask Strawberry to stop it), otherwise the ports will already be in use.

The existing `server/.env` file is used. It must contain `MONGO_URI`, a dedicated `GOOGLE_CLIENT_ID`, and `LEGACY_OWNER_EMAIL` for access to pre-existing records. Google sign-in must be configured before you can access workouts; there is no unauthenticated local bypass. Never put that connection string in frontend code, screenshots, chat, or Git. A template is available in `server/.env.example`.

Dependencies are already installed on this computer. On a fresh checkout:

```powershell
npm install
npm --prefix server install
```

Then privately create `server/.env` from the example before starting.

## Features

- Full workout sessions: name, date, multiple exercises, individual-set reps/weight/completion, notes and duration.
- Recoverable, per-account encrypted active workout draft in this browser's local storage. Refresh and choose Resume your workout.
- Exercise suggestions and custom exercise names; add/remove sets and exercises.
- Planks, carries, stretches and other timed exercises are logged in seconds instead of reps, and cardio machines, runs and walks in minutes. They have no volume or one-rep-max estimate, and cardio machines and stretches have no weight to fill in. In the data and the JSON export the seconds or minutes are in the `reps` field; the CSV export has its own column that gives all of them in seconds.
- Reusable routines with target sets, reps and weights; create/edit/delete/start a routine.
- Exercise library with 564 exercises by muscle group and by equipment, 141 of them with nothing but the floor or a wall: barbell, dumbbell, kettlebell, machine, cable, band and bodyweight exercises, Olympic lifts, jumps and throws, carries, cardio machines and stretches. Each has a short demonstration video from PureGym, Renaissance Periodization or another public fitness channel, played by YouTube's embedded player. The list is in `src/exercises.js`; a video its owner removes stops playing, and its YouTube link can be replaced there.
- Every muscle group also lists the exercises of other groups that work it, as a main or a helping muscle, so the close-grip bench press is under arms, chest and shoulders. The search looks at names, muscles and equipment, puts misspelt words right ("dumbell", "sqaut"), knows short forms ("db", "rdl") and joined or split words ("benchpress", "dead lift"), and offers the closest exercises when nothing fits every word.
- Overview opens with a 3D body, front and back, coloured by the completed sets each muscle got in the last 7 or 30 days. A main muscle counts a whole set, a helping one half, and one that only holds the body steady nothing; ten sets a week is full red. Tapping a muscle says which exercises trained it and which only held it steady. Only library exercises count, and stretches do not. It breathes and shifts its weight until it is paused, and stands still when the device asks for less motion. The figure has the same head everywhere, with the muscles of the face laid bare. `npm run head` carves that head and saves it in `src/mannequin/head.bin`, and `npm run limbs` does the same for its hands and feet in `src/mannequin/limbs.bin`.
- Animated 3D mannequin for every one of those exercises, with pause, slow motion, turning and its muscles modelled one by one. The main muscles of each exercise are red, the helping ones a lighter shade and the ones that only hold the body steady the palest, like the hamstrings and glutes in a barbell row. In a stretch the muscles that are stretched are red. The movements are described in the `src/mannequin/moves*.js` files and worked out in `src/mannequin/poses.js`, the muscles in `src/mannequin/anatomy.js`, and what the hands hold and how in `src/mannequin/grips.js`. The fingers close around bars and handles, lie flat on the floor and hang loose when they are empty, and the toes bend when a heel lifts. All of it is drawn with three.js, which is downloaded only when a mannequin is opened. The library's pictures in `public/exercises` are stills of the same scene; `npm run pictures` takes them again and needs Playwright. The movements were written for this project, simplified from real anatomy, and have not been checked by a trainer.
- What each exercise works is listed in `src/works.js`. The lists were put together from the exercise guides of [StrengthLog](https://www.strengthlog.com/exercise-directory/) and [PureGym](https://one.puregym.com/exercises/back/rows/barbell-bent-over-row) and from studies of muscle activity in [rows](https://pubmed.ncbi.nlm.nih.gov/19197209/), [deadlifts](https://pmc.ncbi.nlm.nih.gov/articles/PMC7046193), [squats and planks](https://pmc.ncbi.nlm.nih.gov/articles/PMC7241624), [bench presses](https://pmc.ncbi.nlm.nih.gov/articles/PMC7579505), [lateral raises](https://pmc.ncbi.nlm.nih.gov/articles/PMC7503819), [standing and seated presses](https://doi.org/10.1007/s00421-011-2141-7), [hip thrusts](https://pmc.ncbi.nlm.nih.gov/articles/PMC6544005), [single-leg squats](https://pubmed.ncbi.nlm.nih.gov/29870422/), [lunges](https://pmc.ncbi.nlm.nih.gov/articles/PMC8136561/), [Nordic curls](https://pmc.ncbi.nlm.nih.gov/articles/PMC10909307) and [carries](https://pmc.ncbi.nlm.nih.gov/articles/PMC11042841). Where they disagree or say nothing, the choice is this project's own. They have not been checked by a trainer.
- Plate breakdown for barbell exercises, assuming a 20 kg bar and plates from 25 kg down to 1.25 kg. Dumbbell, machine and unrecognised exercises get a simple drawing with no plate advice, and exercises without a weight show their picture.
- While logging: last time's sets for each exercise, a rest timer that can start by itself after each set (60, 90 or 120 seconds), a notice when a set beats your best, reordering, and a summary of the muscles worked after saving.
- Training calendar in the history, repeating an earlier workout, and starter routines for the gym and for home to add and edit.
- Can be added to a phone's home screen. It still needs an internet connection. The logo is drawn in `src/mark.js`, and `npm run icons` makes the browser tab and phone icons from it.
- Session history with the same forgiving search, detailed set breakdown, editing, and confirmed deletion.
- Charts of the heaviest set, estimated one-rep max or volume over 3 months, a year or all time, heaviest-set personal records and approximate Epley one-rep-max estimates.
- Bodyweight entry, date selection, edit/delete, chart and history.
- Daily calorie and macro calculator that follows the latest bodyweight and logged training days, with macros that are dragged as portions on a dinner plate. Its details are encrypted in this browser and are not exported.
- Full JSON export of sessions, routines, bodyweight and original earlier logs; workout CSV export.
- Clear loading, offline/error and empty states; strict API input validation; text-safe React rendering.

All weights are in **kg**. Only completed sets count towards training volume and strength progress. Zero weight means unweighted/bodyweight exercise; its volume is zero. Exercise grouping ignores case and leading/trailing spaces, but does not merge aliases such as `Bench press` and `Barbell bench press`.

## Existing MongoDB records

The original `workouts` collection remains in its original format; no automatic migration or edits are made. Its records appear in history as **Earlier log** and contribute to volume, exercise progress and records, but not the count of full sessions. The verified legacy owner can permanently delete an individual earlier log from history after confirmation. This removes it from the original collection, exports and progress calculations. New data uses `workoutsessions`, `workoutroutines` and `bodyweights` collections.

The old `client/` files are retained for reference, including the user's uncommitted changes. The active website is now in `src/`. Old `/workouts` endpoints are retired; the new website uses `/api/` routes. No automatic database migration runs at startup.

## Privacy and authentication

Google sign-in is verified on the server. Public signup accepts verified Gmail and Google Workspace identities, but each account can only access its own sessions, routines, bodyweight and exports. The configured verified legacy-owner email alone can access the original earlier workouts and pre-existing unowned records. Startup does not migrate, edit or automatically delete old data; an earlier workout is removed only when the owner explicitly confirms its deletion. Other third-party email Google accounts are currently not accepted.

Opaque session cookies are HttpOnly; production cookies require HTTPS and use Secure, SameSite=Strict and the __Host- prefix. Account headers prevent stale-tab access after an account switch. Writes require anti-forgery tokens and allowed origins. Sessions expire after seven days and logout revokes them in MongoDB. Sign-in attempts are rate-limited in memory, which resets on restart; this is not a distributed abuse prevention system.

Both processes bind to 127.0.0.1 locally. Production binds to the platform port and requires an HTTPS origin and legacy-owner configuration. Missing login-client configuration leaves data locked. Render, Google and MongoDB setup plus live sign-in testing are still required before calling the hosted release ready.

Unfinished drafts are encrypted with AES-GCM, stored separately for each account on the device, and unavailable through the signed-out interface. Their keys are held with the account in MongoDB; encryption is not protection against malicious software, an unlocked active account or a compromised database. Old v1 drafts are not imported. Drafts are not cloud-synced or included in exports; clearing browser storage removes them. Routine-editor changes and the timer are not recovered. JSON export is a download, not an automatic backup; import and automatic account deletion are not included. Privacy information is available at /privacy.

On this machine the default MongoDB SRV DNS lookup was refused. A narrow fallback retries **only** an `ECONNREFUSED` `querySrv`/`queryTxt` failure using DNS servers `1.1.1.1` and `8.8.8.8` in the backend's Node process. This does not change Windows DNS settings or transmit database credentials to DNS. Set `MONGO_DNS_FALLBACK=0` in `server/.env` if you prefer to disable this fallback.

## Tests and production bundle

```powershell
npm test
npm run lint
npm run build
```

The tests also run every mannequin exercise from start to finish and fail when a bar, weight, handle or machine part goes into the body, or an arm goes into the trunk or a leg. `src/mannequin/form.test.mjs` checks coaching points on the joints, such as elbows that stay by the ribs in a curl, knees that follow the toes in a squat and a straight body in a push-up, and `src/mannequin/limbs.test.mjs` checks that no forearm twists further than it can and that hands and feet rest on the floor.

To run a safe, empty, isolated test preview **instead of** the real server:

```powershell
npm run test:demo
```

This uses in-memory test storage and shows a warning banner. Its saved data disappears when the test server stops. Do not run real and test servers simultaneously on the same ports.

For a local bundled build:

```powershell
npm run build
npm start
```

Open **http://127.0.0.1:5000**. The backend serves the generated `dist` website directly. `npm run preview` is not used because it would not provide the MongoDB API proxy.

See `VALIDATION.md` for the checks actually performed and remaining limitations.

## Render Free deployment

See `DEPLOYMENT.md` for the protected release configuration and verification checklist. Never deploy an earlier unprotected commit. No paid plan or payment method is required by this project configuration; inspect the provider account and plan before creating the service.
