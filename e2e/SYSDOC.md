# Landing page screenshots — FishTracker

What this is: a script that takes the pictures on the landing page, and the one
shown when a link is shared, from the real app running locally.

Built with: Playwright, `sharp`, LocalStack (Docker).

## Where things are

- `screenshots/capture.mjs` — adds made-up trips, takes the pictures and writes
  them to `angular/public/screens`.
- `scripts/stack.mjs` — starts and stops LocalStack, the API and the site, on the
  fixed ports 8000, 3000 and 4201. It stops with an error if one is in use, or if
  the API or the site exits while starting. Ctrl-C removes the container.
- `scripts/processes.mjs` — the part of `stack.mjs` that runs the API and the
  site, waits for them and stops everything, once, on request or on a signal.
  `processes.test.mjs` tests it without starting anything.

## How it works

- No picture shows a real person or place. The trips are made up and every
  position is the same point in the open sea.
- Nothing reaches AWS or Google. The API gets made-up credentials and a local AWS
  endpoint, and the browser may only reach this machine. Maps are therefore not
  in the pictures.
- The pictures are written after the site has stopped, because it reloads when a
  file in `public/` changes.
- It does not use `aspire/`, as it starts the API from its bundle: `npm start`
  there fails with the TypeScript version in use.

## Running / using this area

`npm test` runs the tests, with nothing installed. `angular`'s
`npm run test:scripts` runs them too, so CI does (`build` workflow,
`test-angular` job).

For the screenshots:

Docker must be running, and `npm ci` done in `FishTrackerLambdaNode` and
`angular`.

```bash
cd e2e
npm ci
npx playwright install chromium
npm run screenshots
```
