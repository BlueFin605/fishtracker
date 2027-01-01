import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addPreviewTags } from './index-html.mjs';

const page = '<html>\n<head>\n  <title>FishTracker</title>\n</head>\n<body></body>\n</html>\n';
const address = 'https://fish.example.com/callback?from=signin';

test('adds the picture with the full address of the site, just before </head>', () => {
  const result = addPreviewTags(page, address);
  assert.match(result, /<meta property="og:image" content="https:\/\/fish\.example\.com\/screens\/preview\.png">\n/);
  assert.match(result, /<meta property="og:image:alt" [^>]+>\n<\/head>/);
  assert.equal(result.replace(/ {2}<meta property="og:image[^\n]*\n/g, ''), page);
});

test('refuses an address that is not a URL', () => {
  assert.throws(() => addPreviewTags(page, 'fish.example.com'), /not a valid URL/);
});

test('refuses an address that is not https', () => {
  assert.throws(() => addPreviewTags(page, 'http://fish.example.com/callback'), /must be an https URL/);
});

test('refuses a page without </head>, with or without an address', () => {
  assert.throws(() => addPreviewTags('<html></html>', address), /<\/head> not found/);
  assert.throws(() => addPreviewTags('<html></html>', undefined), /<\/head> not found/);
});

test('leaves the page as it is when the variable is unset or empty', () => {
  assert.equal(addPreviewTags(page, undefined), page);
  assert.equal(addPreviewTags(page, ''), page);
});

test('keeps the line endings of the page', () => {
  assert.doesNotMatch(addPreviewTags(page, address), /\r/);
  const windows = addPreviewTags(page.replaceAll('\n', '\r\n'), address);
  assert.doesNotMatch(windows, /(?<!\r)\n/);
  assert.equal(windows, addPreviewTags(page, address).replaceAll('\n', '\r\n'));
});
