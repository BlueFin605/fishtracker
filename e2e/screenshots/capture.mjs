// Takes the landing page's pictures, and the one shown when a link is shared, from the local stack.
//   npm ci && npx playwright install chromium && npm run screenshots      (Docker must be running)
// It starts the stack and stops it again. The trips are made up, and their position is open sea.
import { chromium, devices } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { API, SITE, startStack } from '../scripts/stack.mjs';

const angular = resolve(dirname(fileURLToPath(import.meta.url)), '../../angular');
const outDir = join(angular, 'public/screens');
const PHONE = { width: 430, height: 860 };
/** The features sit side by side, so theirs are shorter. */
const FEATURE = { width: 430, height: 640 };
const PREVIEW = { width: 1200, height: 630 };
const timeZone = 'Pacific/Auckland';
const SEA = { latitude: -38, longitude: 169 };
const year = new Date().getFullYear();

async function send(method, path, data) {
  const reply = await fetch(`${API}${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!reply.ok) throw new Error(`${method} ${path} answered ${reply.status}: ${await reply.text()}`);
  return reply.json();
}

/** The same days each year, about now, so the seasonal list shows them all. */
const at = (yearsAgo, daysAgo, hour, minute = 0) => {
  const now = new Date();
  return new Date(year - yearsAgo, now.getMonth(), now.getDate() - daysAgo, hour, minute).toISOString();
};

const species = ['Snapper', 'Kahawai', 'Gurnard'];

async function addTrip({ yearsAgo, daysAgo, start, end, notes, rating, catches }) {
  const trip = await send('POST', '/trip', { startTime: at(yearsAgo, daysAgo, start), timeZone, notes: '', tags: [], species, defaultSpecies: 'Snapper' });
  for (const [hour, minute, speciesId, caughtSize, caughtLength] of catches) {
    await send('POST', `/trip/${trip.tripId}/catch`, {
      speciesId, caughtSize, caughtLength, timeZone, caughtLocation: SEA, caughtWhen: at(yearsAgo, daysAgo, hour, minute),
    });
  }
  if (end) await send('POST', `/trip/${trip.tripId}/endtrip`, { endTime: at(yearsAgo, daysAgo, end), timeZone, notes, rating });
  return trip.tripId;
}

/** Brings a table's column to its left edge, as a swipe would. */
const swipeTo = (page, heading) =>
  page.getByRole('columnheader', { name: heading, exact: true }).evaluate((cell) => {
    cell.closest('table').scrollLeft += cell.getBoundingClientRect().left - cell.closest('table').getBoundingClientRect().left;
  });

/** Puts an element near the top, leaving room for the sync status that can show there. */
const toTop = (locator) => locator.evaluate((element) => window.scrollBy(0, element.getBoundingClientRect().top - 48));

const shots = new Map();
async function take(page, name) {
  await page.waitForTimeout(600); // the switches and buttons slide and fade
  const shot = await page.screenshot();
  shots.set(name, shot);
  return shot;
}

const stop = await startStack();
let browser;
try {
  await send('PATCH', '/profile', { species, defaultSpecies: 'Snapper', timeZone });
  const best = await addTrip({
    yearsAgo: 1, daysAgo: 3, start: 6, end: 11, notes: 'Soft baits on the drift. Best hour was just after sunrise.', rating: 'Fantastic',
    catches: [
      [6, 20, 'Snapper', 'Medium', 41],
      [6, 50, 'Snapper', 'Large', 58],
      [7, 35, 'Kahawai', 'Medium', 46],
      [8, 15, 'Snapper', 'Small', 32],
      [9, 40, 'Gurnard', 'Medium', 38],
      [10, 30, 'Snapper', 'VeryLarge', 71],
    ],
  });
  await addTrip({ yearsAgo: 1, daysAgo: 12, start: 17, end: 20, notes: 'Too much wind. Home early.', rating: 'Bust', catches: [] });
  await addTrip({ yearsAgo: 2, daysAgo: 7, start: 6, end: 10, notes: 'Slow start, then steady on cut bait.', rating: 'Good', catches: [[7, 10, 'Snapper', 'Medium', 40], [8, 25, 'Kahawai', 'Large', 55]] });
  await addTrip({ yearsAgo: 2, daysAgo: 15, start: 16, end: 20, notes: 'Evening bite as the tide turned.', rating: 'Good', catches: [[18, 30, 'Snapper', 'Large', 54]] });
  await addTrip({ yearsAgo: 3, daysAgo: 5, start: 5, end: 9, notes: 'Calm. Gurnard over sand.', rating: 'Okay', catches: [[6, 45, 'Gurnard', 'Medium', 36]] });
  const open = await addTrip({ yearsAgo: 0, daysAgo: 1, start: 6, catches: [] });

  browser = await chromium.launch();
  const context = await browser.newContext({
    ...devices['Pixel 7'],
    viewport: PHONE,
    deviceScaleFactor: 2,
    timezoneId: timeZone,
    locale: 'en-NZ',
    geolocation: SEA,
    permissions: ['geolocation'],
    serviceWorkers: 'block',
    baseURL: SITE,
  });
  // Only this machine is reached. Sharing would send an email, so that is stopped too.
  await context.route((url) => url.hostname !== 'localhost' || url.pathname.startsWith('/api/share'), (route) => route.abort());
  const page = await context.newPage();

  await page.goto(`/trip/${encodeURIComponent(open)}`);
  await page.getByRole('button', { name: 'Very Large Snapper' }).waitFor();
  await page.waitForLoadState('networkidle'); // the trip is shown from the device first, then again from the API
  // From the species buttons down, so every size button is clear of the bottom tabs.
  await page.locator('.species-buttons').evaluate((row) => window.scrollBy(0, row.getBoundingClientRect().top - 4));
  const log = await take(page, 'log');

  await page.setViewportSize(FEATURE);
  await page.locator('.left-section .switch').click();
  await page.locator('#caughtWhen').fill(`${at(0, 1, 12).slice(0, 10)}T07:15`);
  await page.locator('#size').selectOption('Large');
  await page.locator('#length').fill('56');
  await page.locator('#length').blur();
  await toTop(page.getByRole('heading', { name: 'New Catch' }));
  await take(page, 'details');

  await page.goto('/trips');
  await page.getByText('Soft baits on the drift').waitFor();
  await swipeTo(page, 'Notes');
  await take(page, 'trips');

  await page.goto(`/trip/${encodeURIComponent(best)}`);
  await page.getByText('VeryLarge').waitFor();
  await page.waitForLoadState('networkidle');
  await swipeTo(page, 'Species');
  await toTop(page.getByRole('heading', { name: 'Catch History' }));
  await take(page, 'catches');

  await page.getByRole('button', { name: 'Share this trip' }).click();
  await page.locator('#recipient').fill('friend@example.com');
  await page.locator('#recipient').blur();
  await take(page, 'share');

  await page.goto('/newtrip');
  await page.locator('#notes').waitFor();
  await page.evaluate(() => document.fonts.load('900 16px "Font Awesome 6 Free"')); // for the "waiting to sync" icon
  await context.setOffline(true);
  await page.locator('#notes').fill('Out past the last bar of signal.');
  await page.getByRole('button', { name: 'Create Trip' }).click();
  await page.getByRole('button', { name: 'Back' }).click();
  await page.locator('.sync-pending-icon').waitFor();
  await take(page, 'offline');

  const picture = await browser.newPage({ viewport: PREVIEW });
  const icon = readFileSync(join(angular, 'public/icons/icon-192x192.png')).toString('base64');
  await picture.setContent(`
    <style>
      body { margin: 0; height: 630px; display: flex; gap: 80px; padding: 0 90px; box-sizing: border-box; overflow: hidden;
        background: linear-gradient(135deg, #1a3a5c 0%, #2e7d32 100%); color: #fff; font-family: system-ui, sans-serif; }
      div { flex: 1; align-self: center; }
      .icon { width: 110px; border-radius: 20px; }
      h1 { margin: 16px 0; font-size: 84px; }
      p { margin: 0; font-size: 40px; line-height: 1.35; }
      .phone { width: 380px; height: 760px; margin-top: 70px; border-radius: 28px; box-shadow: 0 12px 60px #0008; }
    </style>
    <div><img class="icon" alt="" src="data:image/png;base64,${icon}"><h1>FishTracker</h1><p>Log your catches.<br>Remember what worked.</p></div>
    <img class="phone" alt="" src="data:image/png;base64,${log.toString('base64')}">`);
  await take(picture, 'preview');
} finally {
  await browser?.close();
  stop();
}

// Written last: the running site reloads when a file in public/ changes, which would undo what was typed.
mkdirSync(outDir, { recursive: true });
for (const [name, shot] of shots) {
  const { width, height, size } = await sharp(shot).png({ palette: true, quality: 90, effort: 10 }).toFile(join(outDir, `${name}.png`));
  console.log(`${name}.png ${width}x${height}, ${Math.round(size / 1024)} kB`);
}
