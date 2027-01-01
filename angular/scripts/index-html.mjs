// The change build-env.mjs makes to src/index.html, kept apart from its file access so that it can be tested.

function siteOrigin(redirectUri) {
  let url;
  try {
    url = new URL(redirectUri);
  } catch {
    throw new Error('NG_APP_COGNITO_REDIRECT_URI is not a valid URL');
  }
  if (url.protocol !== 'https:') throw new Error('NG_APP_COGNITO_REDIRECT_URI must be an https URL');
  return url.origin;
}

/** Gives the page with the preview picture's tags, or the page as it is when there is no sign-in return address. */
export function addPreviewTags(index, redirectUri) {
  if (!index.includes('</head>')) throw new Error('</head> not found in src/index.html');
  if (!redirectUri) return index;

  const eol = index.includes('\r\n') ? '\r\n' : '\n';
  const imageTags = [
    `<meta property="og:image" content="${siteOrigin(redirectUri)}/screens/preview.png">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta property="og:image:alt" content="FishTracker on a phone, with a button for each size of fish">',
  ]
    .map((tag) => `  ${tag}${eol}`)
    .join('');
  return index.replace('</head>', `${imageTags}</head>`);
}
