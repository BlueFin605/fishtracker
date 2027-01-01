// Writes src/index.production.html: src/index.html plus the preview picture's tags. Runs before every production build.
// The picture needs a full address, which this public repo does not hold, so it is taken from the sign-in return
// address in NG_APP_COGNITO_REDIRECT_URI. Without that, as in CI, the page is built with no picture.
// Nothing may change index.html after the build: the service worker checks its checksum.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

function fail(message) {
  console.error(`build-env: ${message}`);
  process.exit(1);
}

function siteOrigin(redirectUri) {
  let url;
  try {
    url = new URL(redirectUri);
  } catch {
    fail('NG_APP_COGNITO_REDIRECT_URI is not a valid URL');
  }
  if (url.protocol !== 'https:') fail('NG_APP_COGNITO_REDIRECT_URI must be an https URL');
  return url.origin;
}

const source = resolve(dirname(fileURLToPath(import.meta.url)), '../src');
const index = readFileSync(resolve(source, 'index.html'), 'utf8');
if (!index.includes('</head>')) fail('</head> not found in src/index.html');

const redirectUri = process.env.NG_APP_COGNITO_REDIRECT_URI;
let imageTags = '';
if (redirectUri) {
  const eol = index.includes('\r\n') ? '\r\n' : '\n';
  imageTags = [
    `<meta property="og:image" content="${siteOrigin(redirectUri)}/screens/preview.png">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta property="og:image:alt" content="FishTracker on a phone, with a button for each size of fish">',
  ]
    .map((tag) => `  ${tag}${eol}`)
    .join('');
} else {
  console.warn('build-env: NG_APP_COGNITO_REDIRECT_URI is not set, so a shared link will show no picture.');
}

const output = resolve(source, 'index.production.html');
writeFileSync(output, index.replace('</head>', `${imageTags}</head>`));
console.log(`build-env: wrote ${output}`);
