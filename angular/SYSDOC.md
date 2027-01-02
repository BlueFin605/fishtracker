# Angular frontend — FishTracker

What this is: the FishTracker SPA — trip/catch logging, map views, sharing,
the Settings page, Cognito login.

Built with: Angular 22, Angular Material, `aws-amplify` / Cognito Identity
JS for auth, Google Maps, IndexedDB (`idb`) for offline support.

## Where things are

- `src/app/pages/` — routed screens (trips, trip-catch, new-trip, shared-map,
  my-shares, settings, more, login, callback, setup, debug-display).
- `src/app/features/` — the public pages: `landing` (at `/`) and `faq` (at
  `/faq`).
- `src/app/components/` — shared UI (navigation, sync-status, offline-banner,
  auth-button, species-selector, size-legend, share-watermark, token-display,
  date-format).
- `src/app/services/` — API client and app services; `services/offline/` —
  offline/local-cache support.

## Public pages

`/` and `/faq` are open to everyone and loaded on demand. They sit outside
`AuthGuard` and `SetupGuard`.

- `LandingGuard` (`/`, also the manifest's `start_url`) sends signed-in and
  proxy users to `/trips`. Signed out and offline, a device with known users goes
  to `/offline-user`, so the installed app still opens without a connection.
  Everyone else sees the landing page.
- `features/faq/faq-entries.ts` is the one list of questions. The FAQ page shows
  all of them and the landing page those with `onLanding`. `/faq#<id>` opens one.
- Screenshots: `heroShot` and each feature's `shot` in `landing.component.ts`
  name files in `public/screens`. `e2e/screenshots/capture.mjs` takes them (see
  `e2e/SYSDOC.md`); run it again when a screen it shows changes. No group in
  `ngsw-config.json` matches them, so installed apps do not download them.
- Link preview: the fixed tags are in `src/index.html`. `scripts/build-env.mjs`
  adds the `og:image` tags (the change itself is in `scripts/index-html.mjs`),
  using the origin of `NG_APP_COGNITO_REDIRECT_URI`, and writes `src/index.production.html` (not committed) before `ng build`. So
  build with `npm run build` or `build:prod`, not `ng build` alone. Without the
  variable the build works but a shared link shows no picture.
- A local build signs everyone in. To see the public pages, run
  `sessionStorage.setItem('fishtracker.signedOut', '1')` and reload. The switch is
  in `environment.local.ts`, so no other build has it.
- `styles.css` styles every `section`, `h2`, `div` and `button`; the landing page
  sets these back in its own stylesheet.

## Navigation

`components/navigation` is the app's frame, shown to anyone with a session
(including an offline user) and to nobody else.

- Two main places, Trips and My shares (`places.ts`). "Start trip" is a button on
  the Trips page, not a place.
- From 768px: a sidebar with the places at the top and the More items at the
  bottom. Narrower: bottom tabs, the places and then More, which opens `/more`.
  `/more` on a wide screen goes to `/settings`.
- `places.ts` also holds the one list of More links (Settings, FAQ) and which
  addresses mark which entry as current. `more-items.component` shows them with
  Sign out, the email and the version, in the sidebar and on `/more`.
- `services/sign-out.service.ts` is what Sign out does. Standing in for an
  offline user, it only leaves that user and goes to `/offline-user`.
- During first-time `/setup`, Trips is hidden as it would only lead back there.
- The tabs are fixed to the bottom. `styles.css` gives the page room for them
  (`--tabs-height`) and lifts snack bars above them.
- `components/update-bar` sits below the sync status and offers a new version.
- `components/sync-status` sits at the top of every signed-in page while changes
  are syncing, waiting, or need a new sign-in.

## Settings

One page, `/settings` (`pages/settings`), which opens offline. `/profile`
redirects to it. Its sections:

- **Species** (`species-settings.component`): the default and own species. Read
  from and saved to the API, so it says it needs a connection when offline or
  standing in for an offline user, and loads when the connection returns.
- **Account**: name and email.
- **This device**: how many items wait to sync, and clearing saved data, which
  warns if any would be lost and then restarts the app with a full page load. A
  delete the browser refuses is shown, with no restart.
- **About**: version and build date, "Check for updates", and a link to
  `/debug`.

The version is `<deploy run number> (<app commit>)`, which the deploy workflow
writes over `BUILD_VERSION` in `environments/environment.ts` (a build without it
shows `dev`). It writes `BUILD_DATE` the same way.

## Offline session handling

A device that has signed in before stays usable offline (full local use,
writes queued, sync later). Pieces in `src/app/services/` unless noted:

- `SessionService` — owns "is this device signed in?". State is `valid`
  (unexpired id token), `stale` (id token expired but a refresh token is
  stored — still treated as signed in, so a stored refresh token means signed
  in offline) or `none`. Refreshes a stale session when connectivity returns.
- `ConnectivityService` — source of truth for online/offline: a timed
  reachability probe to the API, re-run on online/offline events, app
  foreground and a timer. Not `navigator.onLine`.
- `AuthenticationService.refreshToken()` — signs out only when Cognito
  explicitly rejects the refresh (`invalid_grant`); a network failure keeps the
  tokens.
- `LocalUsersRegistry` — localStorage list of users who have signed in on this
  device (sub, name, email; never tokens), updated on sign-in and refresh.
- Offline user picker (`pages/offline-user`) and proxy mode — when there is no
  session and the device is offline, the user picks (or is auto-selected as)
  a known user and works against that user's per-user IndexedDB
  (`fishtracker-<sub>`) with no tokens and no sync. Signing in online later
  drains the queue only if the signed-in sub matches the database's sub. The
  picker is not authentication. `components/offline-banner` shows the
  offline-as-user state.
- Guards — `AuthGuard` (via `SessionService`; `none` goes to `/login` online,
  `/offline-user` offline), `SetupGuard` (trusts the cached profile, hits the
  network only on genuine first run; on that first successful fetch it caches
  the profile via `FishTrackerSettingsService.primeCache`, and offline it lets
  any cached profile through, even one with an empty species list),
  `OnlineOnlyGuard` (routes that need a connection show the `/offline` page).
- `pages/offline-notice` — the `/offline` page; resumes to `/trips` only on a
  real offline-to-online transition, not when already online.

## Updates and offline shell

- `services/update.service.ts` — on `VERSION_READY`, `components/update-bar`
  warns that unsaved work is lost and offers Update (activate, then reload via
  the `RELOAD_PAGE` token) and Later. Later keeps it quiet until another version;
  "Check for updates" in Settings offers it again. Checks on app foreground and
  every 4 hours; never reloads unasked. Started from `main.ts`.
- `services/persistent-storage.service.ts` — requests persistent storage at
  startup (`main.ts`) so Android is less likely to evict IndexedDB.
- Fonts and icons (Roboto, Material Icons, Font Awesome) are self-hosted via
  `angular.json` styles, no CDN. The built `/media/*.woff2` files are cached
  lazily by the `fonts` group in `ngsw-config.json`.
- Maps degrade offline: `GoogleMapsLoaderService` rejects with
  `Error('offline')` when offline, and map views (`shared-map`, `trip-catch`)
  show an "Offline: map unavailable" placeholder. Trip-catch geolocation is
  time-bounded and refreshed at save unless the position was set manually.

## Running / using this area

Standard `ng serve` / `ng build` usage is in `README.md`. The `local`
build configuration (used by `npm run start:local`) points API calls at
`localhost:3000` and bypasses auth — see `aspire/SYSDOC.md` for when and
how that's used.
