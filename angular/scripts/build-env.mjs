// Writes src/index.production.html: src/index.html plus the preview picture's tags. Runs before every production build.
// The picture needs a full address, which this public repo does not hold, so it is taken from the sign-in return
// address in NG_APP_COGNITO_REDIRECT_URI. Without that, as in CI, the page is built with no picture.
// Nothing may change index.html after the build: the service worker checks its checksum.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { addPreviewTags } from './index-html.mjs';

const source = resolve(dirname(fileURLToPath(import.meta.url)), '../src');
const index = readFileSync(resolve(source, 'index.html'), 'utf8');
const redirectUri = process.env.NG_APP_COGNITO_REDIRECT_URI;

let page;
try {
  page = addPreviewTags(index, redirectUri);
} catch (error) {
  console.error(`build-env: ${error.message}`);
  process.exit(1);
}
if (!redirectUri) console.warn('build-env: NG_APP_COGNITO_REDIRECT_URI is not set, so a shared link will show no picture.');

const output = resolve(source, 'index.production.html');
writeFileSync(output, page);
console.log(`build-env: wrote ${output}`);
